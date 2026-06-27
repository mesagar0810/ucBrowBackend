import {
  Controller,
  Post,
  Get,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  BadRequestException,
  Query,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { UploadService } from './upload.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/permissions.decorator';

@ApiTags('Upload')
@Controller('upload')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UploadController {
  constructor(private readonly uploadService: UploadService) { }

  @Post('file')
  @RequirePermission('uploads:create')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Upload single file',
    description: 'Upload a single file to S3 with optional folder and type validation',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'File to upload',
        },
      },
    },
  })
  @ApiQuery({ name: 'folder', required: false, description: 'S3 folder path', example: 'uploads' })
  @ApiQuery({ name: 'type', required: false, enum: ['image', 'video', 'document', 'all'], description: 'File type validation' })
  @ApiResponse({ status: 201, description: 'File uploaded successfully', schema: { example: { message: 'File uploaded successfully', file: { key: 'uploads/file.jpg', url: 'https://s3.amazonaws.com/bucket/uploads/file.jpg' } } } })
  @ApiResponse({ status: 400, description: 'No file uploaded or invalid file type' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Query('folder') folder?: string,
    @Query('type') type?: 'image' | 'video' | 'document' | 'all',
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    // Validate file type if specified
    if (type && type !== 'all') {
      const allowedTypes = this.uploadService.getAllowedMimeTypes(type);
      if (!this.uploadService.validateFileType(file, allowedTypes)) {
        throw new BadRequestException(
          `Invalid file type. Allowed types: ${allowedTypes.join(', ')}`,
        );
      }
    }

    const uploadedFile = await this.uploadService.uploadFile(
      file,
      folder || 'uploads',
    );

    return {
      message: 'File uploaded successfully',
      file: uploadedFile,
    };
  }

  @Post('files')
  @RequirePermission('uploads:create')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Upload multiple files',
    description: 'Upload up to 10 files to S3 in a single request',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
          description: 'Files to upload (max 10)',
        },
      },
    },
  })
  @ApiQuery({ name: 'folder', required: false, description: 'S3 folder path' })
  @ApiQuery({ name: 'type', required: false, enum: ['image', 'video', 'document', 'all'] })
  @ApiResponse({ status: 201, description: 'Files uploaded successfully' })
  @ApiResponse({ status: 400, description: 'No files uploaded or invalid file type' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseInterceptors(FilesInterceptor('files', 10)) // Max 10 files at once
  async uploadFiles(
    @UploadedFiles() files: Express.Multer.File[],
    @Query('folder') folder?: string,
    @Query('type') type?: 'image' | 'video' | 'document' | 'all',
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files uploaded');
    }

    // Validate file types if specified
    if (type && type !== 'all') {
      const allowedTypes = this.uploadService.getAllowedMimeTypes(type);
      for (const file of files) {
        if (!this.uploadService.validateFileType(file, allowedTypes)) {
          throw new BadRequestException(
            `Invalid file type for ${file.originalname}. Allowed types: ${allowedTypes.join(', ')}`,
          );
        }
      }
    }

    const uploadedFiles = await this.uploadService.uploadFiles(
      files,
      folder || 'uploads',
    );

    return {
      message: 'Files uploaded successfully',
      files: uploadedFiles,
    };
  }

  @Get('presigned-url')
  @RequirePermission('uploads:create')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get presigned upload URL',
    description: 'Generate a presigned S3 URL for direct client-side file upload (max 7 days expiration)',
  })
  @ApiQuery({ name: 'fileName', required: true, description: 'File name', example: 'photo.jpg' })
  @ApiQuery({ name: 'contentType', required: true, description: 'MIME type', example: 'image/jpeg' })
  @ApiQuery({ name: 'folder', required: false, description: 'S3 folder path', example: 'uploads' })
  @ApiQuery({ name: 'expiresIn', required: false, description: 'Expiration time in seconds (max 604800)', example: 3600 })
  @ApiResponse({ status: 200, description: 'Presigned URL generated successfully', schema: { example: { message: 'Pre-signed upload URL generated successfully', data: { url: 'https://s3.amazonaws.com/...', key: 'uploads/photo.jpg', expiresIn: 3600 } } } })
  @ApiResponse({ status: 400, description: 'Missing required parameters or invalid expiresIn value' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getPresignedUploadUrl(
    @Query('fileName') fileName: string,
    @Query('contentType') contentType: string,
    @Query('folder') folder?: string,
    @Query('expiresIn') expiresIn?: string,
  ) {
    if (!fileName) {
      throw new BadRequestException('fileName is required');
    }

    if (!contentType) {
      throw new BadRequestException('contentType is required');
    }

    const expiresInSeconds = expiresIn ? parseInt(expiresIn, 10) : 3600;

    if (isNaN(expiresInSeconds) || expiresInSeconds <= 0) {
      throw new BadRequestException('expiresIn must be a positive number');
    }

    // Maximum expiration time: 7 days (604800 seconds)
    const maxExpiresIn = 7 * 24 * 60 * 60;
    const finalExpiresIn = Math.min(expiresInSeconds, maxExpiresIn);

    const presignedUrl = await this.uploadService.getPresignedUploadUrl(
      fileName,
      contentType,
      folder || 'uploads',
      finalExpiresIn,
    );

 
    return {
      message: 'Pre-signed upload URL generated successfully',
      ...presignedUrl,
    };
  }
}
