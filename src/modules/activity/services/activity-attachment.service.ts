import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { ActivityAttachmentRepository } from '../repositories/activity-attachment.repository';
import { ActivityAttachment, AttachmentType } from '../entities/activity-attachment.entity';
import { Activity } from '../entities/activity.entity';
import { User } from '../../user/entities/user.entity';
import { CreateActivityAttachmentDto } from '../dto/create-activity-attachment.dto';
import { UploadService } from '../../upload/upload.service';

@Injectable()
export class ActivityAttachmentService {
  constructor(
    @InjectRepository(ActivityAttachment)
    private readonly attachmentRepository: ActivityAttachmentRepository,
    private readonly em: EntityManager,
    private readonly uploadService: UploadService,
  ) {}

  async create(
    activityId: string,
    createDto: CreateActivityAttachmentDto,
    userId?: string,
  ): Promise<ActivityAttachment> {
    // Find activity
    const activity = await this.em.findOne(Activity, { id: activityId });
    if (!activity) {
      throw new NotFoundException(`Activity with ID ${activityId} not found`);
    }

    // Find user if userId provided
    let uploadedBy: User | undefined;
    if (userId) {
      const user = await this.em.findOne(User, { id: userId });
      uploadedBy = user || undefined;
      // Don't throw error if user not found, just leave it undefined
    }

    // Create attachment
    const attachment = new ActivityAttachment({
      activity,
      fileUrl: createDto.fileUrl,
      fileType: createDto.fileType,
      fileKey: createDto.fileKey,
      uploadedBy,
      metadata: createDto.metadata,
    });

    await this.em.persistAndFlush(attachment);

    return attachment;
  }

  async remove(attachmentId: string, userId?: string): Promise<void> {
    const attachment = await this.em.findOne(ActivityAttachment, { id: attachmentId });
    if (!attachment) {
      throw new NotFoundException(`Attachment with ID ${attachmentId} not found`);
    }

    // Delete file from S3 if fileKey exists
    if (attachment.fileKey) {
      try {
        await this.uploadService.deleteFile(attachment.fileKey);
      } catch (error) {
        // Log error but don't fail the request
        console.error(`Failed to delete file from S3: ${error.message}`);
      }
    }

    // Remove attachment record
    await this.em.removeAndFlush(attachment);
  }

  async findByActivity(activityId: string): Promise<ActivityAttachment[]> {
    const activity = await this.em.findOne(Activity, { id: activityId });
    if (!activity) {
      throw new NotFoundException(`Activity with ID ${activityId} not found`);
    }

    return this.attachmentRepository.find({
      activity: { id: activityId },
    });
  }

  async findOne(attachmentId: string): Promise<ActivityAttachment> {
    const attachment = await this.em.findOne(ActivityAttachment, { id: attachmentId });
    if (!attachment) {
      throw new NotFoundException(`Attachment with ID ${attachmentId} not found`);
    }

    return attachment;
  }
}

