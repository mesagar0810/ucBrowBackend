import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { AssetType } from '../entities/asset-type.entity';
import { AssetTypeRepository } from '../repositories/asset-type.repository';
import { CreateAssetTypeDto } from '../dto/create-asset-type.dto';
import { UpdateAssetTypeDto } from '../dto/update-asset-type.dto';

@Injectable()
export class AssetTypeService {
  constructor(
    @InjectRepository(AssetType)
    private readonly assetTypeRepo: AssetTypeRepository,
    private readonly em: EntityManager,
  ) {}

  async create(dto: CreateAssetTypeDto): Promise<AssetType> {
    const exists = await this.assetTypeRepo.findOne({ name: dto.name });
    if (exists) throw new ConflictException('Asset type name already exists');
    const entity = new AssetType(dto.name);
    if (dto.isDynamic != null) entity.isDynamic = dto.isDynamic;
    if (dto.isActive != null) entity.isActive = dto.isActive;
    entity.description = dto.description;
    await this.em.persistAndFlush(entity);
    return entity;
  }

  async findAll(): Promise<AssetType[]> {
    return this.assetTypeRepo.findAll();
  }

  async findOne(id: string): Promise<AssetType> {
    const entity = await this.assetTypeRepo.findOne({ id });
    if (!entity) throw new NotFoundException('Asset type not found');
    return entity;
  }

  async update(id: string, dto: UpdateAssetTypeDto): Promise<AssetType> {
    const entity = await this.findOne(id);
    if (dto.name && dto.name !== entity.name) {
      const exists = await this.assetTypeRepo.findOne({ name: dto.name });
      if (exists) throw new ConflictException('Asset type name already exists');
      entity.name = dto.name;
    }
    if (dto.isDynamic != null) entity.isDynamic = dto.isDynamic;
    if (dto.isActive != null) entity.isActive = dto.isActive;
    if (dto.description != null) entity.description = dto.description;
    await this.em.flush();
    return entity;
  }

  async remove(id: string): Promise<void> {
    const entity = await this.findOne(id);
    await this.em.removeAndFlush(entity);
  }
}
