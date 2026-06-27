import { Entity, Property, Enum, Index } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { SwiRepository } from '../repositories/swi.repository';
import { SwiCategory } from './swi-category.enum';
import { SwiStatus } from './swi-status.enum';

export interface SwiStepImage {
  url: string;
  caption?: string;
  order: number;
}

export interface SwiStepVideo {
  url: string;
  thumbnail?: string;
  duration?: number;
  caption?: string;
}

export interface SwiStep {
  stepOrder: number;
  title: string;
  description: string;
  images?: SwiStepImage[];
  videos?: SwiStepVideo[];
}

export interface SwiEquipmentRequired {
  equipmentCode: string;
  name: string;
  quantity: number;
}

export interface SwiInputRequired {
  inputCode: string;
  name: string;
  quantity: number;
  uom: string;
}

export interface SwiConsumableRequired {
  name: string;
  quantity: number;
  uom: string;
  description?: string;
}

export interface SwiCompetencyRequired {
  competencyCode: string;
  name: string;
  competencyLevel: string;
}

export interface SwiPrerequisiteSwi {
  code: string;
  title: string;
}

@Entity({ tableName: 'swi', repository: () => SwiRepository })
export class Swi extends BaseEntity {
  @Property({ length: 50, unique: true, fieldName: 'code' })
  @Index()
  code: string;

  @Property({ length: 20, default: '1.0' })
  version: string = '1.0';

  @Property({ default: true, fieldName: 'is_current_version' })
  isCurrentVersion: boolean = true;

  @Property({ length: 255 })
  title: string;

  @Property({ type: 'text', nullable: true, fieldName: 'short_description' })
  shortDescription?: string;

  @Enum(() => SwiCategory)
  @Property({ nullable: true })
  category?: SwiCategory;

  @Enum(() => SwiStatus)
  @Property({ default: SwiStatus.DRAFT })
  status: SwiStatus = SwiStatus.DRAFT;

  @Property({ nullable: true })
  author?: string;

  @Property({ nullable: true })
  reviewer?: string;

  @Property({ type: 'timestamptz', nullable: true, fieldName: 'reviewed_at' })
  reviewedAt?: Date;

  @Property({ type: 'decimal', precision: 5, scale: 2, nullable: true, fieldName: 'personnel_required_per_acre' })
  personnelRequiredPerAcre?: number;

  @Property({ type: 'time', nullable: true, fieldName: 'estimated_time_per_acre' })
  estimatedTimePerAcre?: string;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'prerequisite_swis' })
  prerequisiteSwis?: SwiPrerequisiteSwi[];

  @Property({ type: 'jsonb', nullable: true, fieldName: 'alternative_swis' })
  alternativeSwis?: SwiPrerequisiteSwi[];

  @Property({ type: 'jsonb', nullable: true, fieldName: 'equipment_required' })
  equipmentRequired?: SwiEquipmentRequired[];

  @Property({ type: 'jsonb', nullable: true, fieldName: 'inputs_required' })
  inputsRequired?: SwiInputRequired[];

  @Property({ type: 'jsonb', nullable: true, fieldName: 'consumables_required' })
  consumablesRequired?: SwiConsumableRequired[];

  @Property({ type: 'jsonb', nullable: true, fieldName: 'competencies_required' })
  competenciesRequired?: SwiCompetencyRequired[];

  @Property({ type: 'jsonb', nullable: true })
  steps?: SwiStep[];

  @Property({ type: 'text', nullable: true, fieldName: 'operational_notes' })
  operationalNotes?: string;

  @Property({ type: 'text', nullable: true, fieldName: 'safety_warnings' })
  safetyWarnings?: string;

  @Property({ type: 'text', nullable: true, fieldName: 'video_url' })
  videoUrl?: string;

  @Property({ type: 'text', nullable: true, fieldName: 'video_thumbnail' })
  videoThumbnail?: string;

  constructor(params: {
    code: string;
    title: string;
    version?: string;
    shortDescription?: string;
    category?: SwiCategory;
    status?: SwiStatus;
  }) {
    super();
    this.code = params.code;
    this.title = params.title;
    if (params.version) {
      this.version = params.version;
    }
    if (params.shortDescription) {
      this.shortDescription = params.shortDescription;
    }
    if (params.category) {
      this.category = params.category;
    }
    if (params.status) {
      this.status = params.status;
    }
  }
}

