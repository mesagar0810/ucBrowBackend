import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager, wrap } from '@mikro-orm/core';
import { Asset } from '../entities/asset.entity';
import { AssetRepository } from '../repositories/asset.repository';
import { AssetTypeRepository } from '../repositories/asset-type.repository';
import { CreateAssetDto } from '../dto/create-asset.dto';
import { UpdateAssetDto } from '../dto/update-asset.dto';
import { AssetAssignmentRepository } from '../repositories/asset-assignment.repository';

@Injectable()
export class AssetService {
  constructor(
    @InjectRepository(Asset)
    private readonly assetRepo: AssetRepository,
    @InjectRepository('AssetType')
    private readonly assetTypeRepo: AssetTypeRepository,
    @InjectRepository('AssetAssignment')
    private readonly assignmentRepo: AssetAssignmentRepository,
    private readonly em: EntityManager,
  ) { }

  async create(dto: CreateAssetDto): Promise<Asset> {
    const assetType = await this.assetTypeRepo.findOne({ id: dto.assetTypeId });
    if (!assetType) throw new NotFoundException('Asset type not found');

    if (dto.externalId) {
      const dup = await this.assetRepo.findOne({
        assetType,
        externalId: dto.externalId,
      });
      if (dup)
        throw new ConflictException(
          'externalId already exists for this asset type',
        );
    }

    const entity = new Asset({
      assetType,
      name: dto.name,
      externalId: dto.externalId,
    });
    entity.location = dto.location as any;
    if (dto.isActive != null) entity.isActive = dto.isActive;
    await this.em.persistAndFlush(entity);
    return entity;
  }

  async findAllByType(assetTypeId?: string): Promise<Asset[]> {
    if (assetTypeId)
      return this.assetRepo.find(
        { assetType: { id: assetTypeId } },
        { populate: ['assetType'] },
      );
    return this.assetRepo.findAll({ populate: ['assetType'] });
  }

  async findOne(id: string): Promise<Asset> {
    const entity = await this.assetRepo.findOne(
      { id },
      { populate: ['assetType'] },
    );
    if (!entity) throw new NotFoundException('Asset not found');
    return entity;
  }

  async findByExternalId(
    externalId: string,
    assetTypeId: string,
  ): Promise<Asset | null> {
    return this.assetRepo.findOne(
      { externalId, assetType: { id: assetTypeId } },
      { populate: ['assetType'] },
    );
  }

  async update(id: string, dto: UpdateAssetDto): Promise<Asset> {
    const entity = await this.findOne(id);
    if (dto.name != null) entity.name = dto.name;
    if (dto.externalId != null) entity.externalId = dto.externalId;
    if (dto.location != null) entity.location = dto.location as any;
    if (dto.isActive != null) entity.isActive = dto.isActive;
    await this.em.flush();
    return entity;
  }

  async remove(id: string): Promise<void> {
    const entity = await this.findOne(id);
    await this.em.removeAndFlush(entity);
  }

  async findAssetsWithStreamsByEntity(
    entityType: string,
    entityId: string | string[],
  ): Promise<Asset[]> {
    const entityIds = Array.isArray(entityId) ? entityId : [entityId];

    // Find active assignments (assignedTo is null OR in the future)
    const allAssignments = await this.assignmentRepo.find(
      { entityType, entityId: { $in: entityIds } },
      { populate: ['asset'] },
    );

    // Filter for active assignments
    const now = new Date();
    const activeAssignments = allAssignments.filter(
      (assignment) => !assignment.assignedTo || assignment.assignedTo > now,
    );

    if (activeAssignments.length === 0) {
      return [];
    }
    // TODO CHECK LATER
    const assetIds = activeAssignments.map((a) => a.asset.id);
    const assets = await this.assetRepo.find(
      { id: { $in: assetIds } },
      { populate: ['assetType', 'dataStreams'] },
    );
    return assets;
  }
}
