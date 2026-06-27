import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { VarietyRepository } from './repositories/variety.repository';
import { CropRepository } from './repositories/crop.repository';
import { Variety } from './entities/variety.entity';
import { Crop } from './entities/crop.entity';
import { CreateVarietyDto } from './dto/create-variety.dto';
import { UpdateVarietyDto } from './dto/update-variety.dto';
import { SortOrder } from '../../common/constants/sort-order.enum';

@Injectable()
export class VarietyService {
  constructor(
    @InjectRepository(Variety)
    private readonly varietyRepository: VarietyRepository,
    @InjectRepository(Crop)
    private readonly cropRepository: CropRepository,
    private readonly em: EntityManager,
  ) { }

  async create(createVarietyDto: CreateVarietyDto): Promise<Variety> {
    // Find the crop
    const crop = await this.cropRepository.findOne({
      id: createVarietyDto.cropId,
    });
    if (!crop) {
      throw new NotFoundException(
        `Crop with ID ${createVarietyDto.cropId} not found`,
      );
    }

    // Check if variety with same name already exists for this crop
    const existing = await this.varietyRepository.findOne({
      crop: crop.id,
      name: createVarietyDto.name,
    });
    if (existing) {
      throw new ConflictException(
        `Variety with name "${createVarietyDto.name}" already exists for this crop`,
      );
    }

    // Check if variety code is unique (if provided)
    if (createVarietyDto.code) {
      const existingByCode = await this.varietyRepository.findOne({
        code: createVarietyDto.code.trim(),
        crop: crop.id,
      });
      if (existingByCode) {
        throw new ConflictException(
          `Variety with code "${createVarietyDto.code}" already exists for this crop`,
        );
      }
    }

    const variety = new Variety(
      crop,
      createVarietyDto.name,
      createVarietyDto.harvestType,
      createVarietyDto.description,
    );

    if (createVarietyDto.code) {
      variety.code = createVarietyDto.code.trim();
    }

    if (createVarietyDto.cycles) {
      variety.cycles = createVarietyDto.cycles;
    }

    await this.em.persistAndFlush(variety);
    return variety;
  }

  async findAll(
    cropId?: string | string[],
    page: number = 1,
    limit: number = 10,
    sort?: string,
    order?: SortOrder,
    q?: string,
  ): Promise<{ data: Variety[]; total: number; page: number; limit: number }> {
    const where: any = {};
    if (cropId) {
      if (Array.isArray(cropId)) {
        where.crop = { id: { $in: cropId } };
      } else {
        where.crop = { id: cropId };
      }
    }
    if (q) {
      where.$or = [{ name: { $ilike: `%${q}%` } }];
    }

    const [data, total] = await this.varietyRepository.findAndCountWithOptions(
      where,
      {
        limit,
        offset: (page - 1) * limit,
        populate: ['crop'],
      },
      sort && order ? { sort, order } : undefined,
      'name',
    );

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Variety> {
    const variety = await this.varietyRepository.findOne(
      { id },
      { populate: ['crop'] },
    );
    if (!variety) {
      throw new NotFoundException(`Variety with ID ${id} not found`);
    }
    return variety;
  }

  async update(
    id: string,
    updateVarietyDto: UpdateVarietyDto,
  ): Promise<Variety> {
    const variety = await this.findOne(id);

    // If variety name is being updated, check for conflicts
    if (
      updateVarietyDto.name &&
      updateVarietyDto.name !== variety.name
    ) {
      const existing = await this.varietyRepository.findOne({
        crop: variety.crop.id,
        name: updateVarietyDto.name,
      });
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `Variety with name "${updateVarietyDto.name}" already exists for this crop`,
        );
      }
      variety.name = updateVarietyDto.name;
    }

    // If variety code is being updated, check for conflicts
    if (updateVarietyDto.code !== undefined) {
      const trimmedCode = updateVarietyDto.code?.trim() || null;
      if (trimmedCode && trimmedCode !== variety.code) {
        const existingByCode = await this.varietyRepository.findOne({
          code: trimmedCode,
          crop: variety.crop.id,
        });
        if (existingByCode && existingByCode.id !== id) {
          throw new ConflictException(
            `Variety with code "${trimmedCode}" already exists for this crop`,
          );
        }
      }
      variety.code = trimmedCode || undefined;
    }

    if (updateVarietyDto.harvestType !== undefined) {
      variety.harvestType = updateVarietyDto.harvestType;
    }

    if (updateVarietyDto.description !== undefined) {
      variety.description = updateVarietyDto.description;
    }

    if (updateVarietyDto.cycles !== undefined) {
      variety.cycles = updateVarietyDto.cycles;
    }

    await this.em.flush();
    return variety;
  }

  async remove(id: string): Promise<void> {
    const variety = await this.findOne(id);
    await this.em.removeAndFlush(variety);
  }
}
