import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';

export interface UploadedFile {
  key: string;
  url: string;
  bucket: string;
  size: number;
  mimeType: string;
}

export interface PresignedUploadUrl {
  key: string;
  uploadUrl: string;
  expiresIn: number;
  bucket: string;
}

@Injectable()
export class UploadService {
  private s3Client: S3Client;
  private bucket: string;
  private region: string;

  constructor(private readonly configService: ConfigService) {
    this.region = this.configService.get<string>('AWS_REGION') || 'us-east-1';
    this.bucket = this.configService.get<string>('AWS_S3_BUCKET') || '';

    const accessKeyId = this.configService.get<string>('AWS_ACCESS_KEY_ID') || '';
    const secretAccessKey = this.configService.get<string>('AWS_SECRET_ACCESS_KEY') || '';

    this.s3Client = new S3Client({
      region: this.region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }

  /**
   * Upload a file to S3
   */
  async uploadFile(
    file: Express.Multer.File,
    folder: string = 'uploads',
  ): Promise<UploadedFile> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    // Validate file size (max 50MB)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      throw new BadRequestException('File size exceeds 50MB limit');
    }

    // Generate unique file name
    const fileExtension = path.extname(file.originalname);
    const fileName = `${uuidv4()}${fileExtension}`;
    const key = `${folder}/${fileName}`;

    try {
      const command = new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        ACL: 'public-read',
      });

      await this.s3Client.send(command);

      // Generate the S3 URL
      const url = `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;

      return {
        key,
        url,
        bucket: this.bucket,
        size: file.size,
        mimeType: file.mimetype,
      };
    } catch (error) {
      throw new BadRequestException(`Failed to upload file: ${error.message}`);
    }
  }

  /**
   * Upload multiple files to S3
   */
  async uploadFiles(
    files: Express.Multer.File[],
    folder: string = 'uploads',
  ): Promise<UploadedFile[]> {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files provided');
    }

    const uploadPromises = files.map((file) => this.uploadFile(file, folder));
    return Promise.all(uploadPromises);
  }

  /**
   * Delete a file from S3
   */
  async deleteFile(key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });

      await this.s3Client.send(command);
    } catch (error) {
      throw new BadRequestException(`Failed to delete file: ${error.message}`);
    }
  }

  /**
   * Generate a pre-signed URL for private file access (GET - downloading)
   * @param key S3 object key
   * @param expiresIn Expiration time in seconds (default: 1 hour)
   */
  async getSignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });

      const signedUrl = await getSignedUrl(this.s3Client, command, {
        expiresIn,
      });

      return signedUrl;
    } catch (error) {
      throw new BadRequestException(
        `Failed to generate signed URL: ${error.message}`,
      );
    }
  }

  /**
   * Generate a pre-signed URL for uploading files directly from frontend (PUT)
   * @param fileName Original file name
   * @param contentType MIME type of the file
   * @param folder Folder path in S3 (default: 'uploads')
   * @param expiresIn Expiration time in seconds (default: 1 hour)
   * @param maxSize Maximum file size in bytes (default: 50MB)
   */
  async getPresignedUploadUrl(
    fileName: string,
    contentType: string,
    folder: string = 'uploads',
    expiresIn: number = 3600,
    maxSize?: number,
  ): Promise<PresignedUploadUrl> {
    try {
      // Validate content type
      const allowedTypes = [
        ...this.getAllowedMimeTypes('image'),
        ...this.getAllowedMimeTypes('video'),
        ...this.getAllowedMimeTypes('document'),
      ];

      if (!allowedTypes.includes(contentType)) {
        throw new BadRequestException(
          `Invalid content type: ${contentType}. Allowed types: ${allowedTypes.join(', ')}`,
        );
      }

      // Generate unique file name
      const fileExtension = path.extname(fileName);
      const uniqueFileName = `${uuidv4()}${fileExtension}`;
      const key = `${folder}/${uniqueFileName}`;

      // Default max size is 50MB
      const maxFileSize = maxSize || 50 * 1024 * 1024;

      // Create PutObjectCommand with conditions
      const command = new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: contentType,
        ACL: 'public-read',
      });

      // Generate pre-signed URL
      const uploadUrl = await getSignedUrl(this.s3Client, command, {
        expiresIn,
      });

      return {
        key,
        uploadUrl,
        expiresIn,
        bucket: this.bucket,
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(
        `Failed to generate pre-signed upload URL: ${error.message}`,
      );
    }
  }

  /**
   * Extract S3 key from full URL
   */
  extractKeyFromUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      // Remove leading slash
      return urlObj.pathname.substring(1);
    } catch (error) {
      // If it's not a full URL, assume it's already a key
      return url;
    }
  }

  /**
   * Validate file type
   */
  validateFileType(file: Express.Multer.File, allowedTypes: string[]): boolean {
    return allowedTypes.includes(file.mimetype);
  }

  /**
   * Get allowed MIME types for different categories
   */
  getAllowedMimeTypes(
    category: 'image' | 'video' | 'document' | 'all',
  ): string[] {
    const mimeTypes = {
      image: [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'image/webp',
      ],
      video: ['video/mp4', 'video/mpeg', 'video/quicktime', 'video/webm'],
      document: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/plain',
        'text/csv',
      ],
      all: [],
    };

    if (category === 'all') {
      return [...mimeTypes.image, ...mimeTypes.video, ...mimeTypes.document];
    }

    return mimeTypes[category] || [];
  }
}
