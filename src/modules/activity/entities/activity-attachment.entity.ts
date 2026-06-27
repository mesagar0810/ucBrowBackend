import { Entity, Property, ManyToOne, Enum } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { Activity } from './activity.entity';
import { User } from '../../user/entities/user.entity';
import { ActivityAttachmentRepository } from '../repositories/activity-attachment.repository';

export enum AttachmentType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  DOCUMENT = 'DOCUMENT',
  AUDIO = 'AUDIO',
  OTHER = 'OTHER',
}

@Entity({ tableName: 'activity_attachments', repository: () => ActivityAttachmentRepository })
export class ActivityAttachment extends BaseEntity {
  @ManyToOne(() => Activity, {
    fieldName: 'activity_id',
    deleteRule: 'cascade',
  })
  activity: Activity;

  @Property({ length: 500, fieldName: 'file_url' })
  fileUrl: string;

  @Property({ length: 255, nullable: true, fieldName: 'file_key' })
  fileKey?: string;

  @Enum(() => AttachmentType)
  @Property({ fieldName: 'file_type' })
  fileType: AttachmentType;

  @ManyToOne(() => User, {
    nullable: true,
    fieldName: 'uploaded_by_id',
    deleteRule: 'set null',
  })
  uploadedBy?: User;

  @Property({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  constructor(params: {
    activity: Activity;
    fileUrl: string;
    fileType: AttachmentType;
    fileKey?: string;
    uploadedBy?: User;
    metadata?: Record<string, any>;
  }) {
    super();
    this.activity = params.activity;
    this.fileUrl = params.fileUrl;
    this.fileType = params.fileType;
    this.fileKey = params.fileKey;
    this.uploadedBy = params.uploadedBy;
    this.metadata = params.metadata;
  }
}

