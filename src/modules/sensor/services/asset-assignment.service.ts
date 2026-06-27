import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { AssetAssignment } from '../entities/asset-assignment.entity';
import { AssetAssignmentRepository } from '../repositories/asset-assignment.repository';
import { AssetRepository } from '../repositories/asset.repository';

@Injectable()
export class AssetAssignmentService {
  constructor(
    @InjectRepository(AssetAssignment)
    private readonly assignmentRepo: AssetAssignmentRepository,
    @InjectRepository('Asset')
    private readonly assetRepo: AssetRepository,
    private readonly em: EntityManager,
  ) {}

  async assign(params: {
    assetId: string;
    entityType: string;
    entityId: string;
    entityName?: string;
    assignedFrom?: Date;
  }): Promise<AssetAssignment> {
    const asset = await this.assetRepo.findOne({ id: params.assetId });
    if (!asset) throw new NotFoundException('Asset not found');

    // ensure no active assignment overlaps for same asset-entity pair
    const existingActive = await this.assignmentRepo.findOne({
      asset,
      entityType: params.entityType,
      entityId: params.entityId,
      assignedTo: null,
    });
    if (existingActive)
      throw new BadRequestException(
        'Active assignment already exists for this entity',
      );

    const assignment = new AssetAssignment({
      asset,
      entityType: params.entityType,
      entityId: params.entityId,
      entityName: params.entityName,
      assignedFrom: params.assignedFrom ?? new Date(),
    });
    await this.em.persistAndFlush(assignment);
    return assignment;
  }

  async endAssignment(
    assignmentId: string,
    assignedTo: Date = new Date(),
  ): Promise<AssetAssignment> {
    const assignment = await this.assignmentRepo.findOne({ id: assignmentId });
    if (!assignment) throw new NotFoundException('Assignment not found');
    if (assignment.assignedTo != null)
      throw new BadRequestException('Assignment already ended');
    assignment.assignedTo = assignedTo;
    await this.em.flush();
    return assignment;
  }

  async getActiveAssignments(assetId: string): Promise<AssetAssignment[]> {
    return this.assignmentRepo.find({
      asset: { id: assetId },
      assignedTo: null,
    });
  }
}
