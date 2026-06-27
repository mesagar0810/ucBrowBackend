import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RowError {
  @ApiProperty({ description: 'Row number with error', example: 5 })
  row: number;

  @ApiProperty({ description: 'List of error messages', example: ['Invalid date format', 'Missing required field'] })
  errors: string[];
}

export class UploadCsvResponseDto {
  @ApiProperty({ description: 'Unique upload ID for tracking', example: '123e4567-e89b-12d3-a456-426614174000' })
  uploadId: string;

  @ApiProperty({ description: 'Upload status message', example: 'CSV upload is being processed' })
  message: string;

  @ApiProperty({ description: 'Total number of valid records', example: 150 })
  totalRecords: number;

  @ApiPropertyOptional({ description: 'Validation errors found in CSV', type: [RowError] })
  validationErrors?: RowError[];

  @ApiPropertyOptional({ description: 'S3 key for uploaded file (audit trail)', example: 'uploads/tasks/2024-01-01/file.csv' })
  s3Key?: string | null;
}

export class UploadStatusDto {
  @ApiProperty({ description: 'Upload ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  uploadId: string;

  @ApiProperty({ description: 'Progress percentage (0-100)', example: 75 })
  progress: number;

  @ApiProperty({ description: 'Total records to process', example: 200 })
  totalRecords: number;

  @ApiProperty({ description: 'Number of processed records', example: 150 })
  processedRecords: number;

  @ApiProperty({ description: 'Processing errors', type: [RowError] })
  errors: RowError[];

  @ApiProperty({ description: 'Upload status', enum: ['processing', 'completed', 'failed'], example: 'processing' })
  status: 'processing' | 'completed' | 'failed';

  @ApiPropertyOptional({ description: 'Original file name', example: 'tasks.csv' })
  fileName?: string;

  @ApiPropertyOptional({ description: 'User ID who uploaded', example: '123e4567-e89b-12d3-a456-426614174000' })
  userId?: string;
}
