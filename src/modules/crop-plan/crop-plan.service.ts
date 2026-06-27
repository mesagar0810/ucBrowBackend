import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { CropPlanRepository } from './repositories/crop-plan.repository';
import { CropPlan } from './entities/crop-plan.entity';
import { CreateCropPlanDto } from './dto/create-crop-plan.dto';
import { UpdateCropPlanDto } from './dto/update-crop-plan.dto';
import { Farm } from '../farm/entities/farm.entity';
import { SortOrder } from '../../common/constants/sort-order.enum';

@Injectable()
export class CropPlanService {
  constructor(
    @InjectRepository(CropPlan)
    private readonly cropPlanRepository: CropPlanRepository,
    private readonly em: EntityManager,
  ) { }

  async create(createCropPlanDto: CreateCropPlanDto): Promise<CropPlan> {
    const farm = await this.em.findOne(Farm, { id: createCropPlanDto.farmId });
    if (!farm) {
      throw new NotFoundException(
        `Farm with ID ${createCropPlanDto.farmId} not found`,
      );
    }

    const cropPlan = new CropPlan(createCropPlanDto.name, farm);

    Object.assign(cropPlan, {
      type: createCropPlanDto.type,
      notes: createCropPlanDto.notes,
    });

    await this.em.persistAndFlush(cropPlan);
    return cropPlan;
  }

  async findAll(
    farmId?: string | string[],
    page: number = 1,
    limit: number = 10,
    sort?: string,
    order?: SortOrder,
  ): Promise<{ data: CropPlan[]; total: number; page: number; limit: number }> {
    const where: any = {};
    if (farmId) {
      if (Array.isArray(farmId)) {
        where.farm = { id: { $in: farmId } };
      } else {
        where.farm = { id: farmId };
      }
    }

    const [data, total] = await this.cropPlanRepository.findAndCount(where, {
      populate: ['farm'],
      limit,
      offset: (page - 1) * limit,
      orderBy: sort && order ? { [sort]: order } : { createdAt: 'DESC' },
    });

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<CropPlan> {
    const cropPlan = await this.cropPlanRepository.findOne(
      { id },
      { populate: ['farm'] },
    );

    if (!cropPlan) {
      throw new NotFoundException(`Crop Plan with ID ${id} not found`);
    }

    return cropPlan;
  }

  async update(
    id: string,
    updateCropPlanDto: UpdateCropPlanDto,
  ): Promise<CropPlan> {
    const cropPlan = await this.findOne(id);

    if (updateCropPlanDto.startedAt) {
      cropPlan.startedAt = new Date(updateCropPlanDto.startedAt);
    }

    if (updateCropPlanDto.endedAt) {
      cropPlan.endedAt = new Date(updateCropPlanDto.endedAt);
    }

    Object.assign(cropPlan, {
      name: updateCropPlanDto.name,
      status: updateCropPlanDto.status,
      notes: updateCropPlanDto.notes,
    });

    await this.em.flush();
    return cropPlan;
  }

  async remove(id: string): Promise<void> {
    const cropPlan = await this.findOne(id);
    await this.em.removeAndFlush(cropPlan);
  }
}
