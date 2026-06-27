import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsObject,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttachmentType } from '../entities/activity-attachment.entity';

export class CreateActivityAttachmentDto {
  @ApiProperty({
    description: 'File URL (S3 URL or any valid URL)',
    example: 'https://s3.amazonaws.com/bucket/activity-attachments/uuid.jpg',
  })
  @IsString()
  @IsNotEmpty()
  fileUrl: string;

  @ApiProperty({
    description: 'File type',
    enum: AttachmentType,
    example: AttachmentType.IMAGE,
  })
  @IsEnum(AttachmentType)
  @IsNotEmpty()
  fileType: AttachmentType;

  @ApiPropertyOptional({
    description: 'S3 file key (optional, for S3 file management)',
    example: 'activity-attachments/uuid.jpg',
  })
  @IsString()
  @IsOptional()
  fileKey?: string;

  @ApiPropertyOptional({
    description: 'Attachment-specific context/metadata (e.g. caption, context, custom keys)',
    example: { context: 'before irrigation', caption: 'Field view' },
  })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

