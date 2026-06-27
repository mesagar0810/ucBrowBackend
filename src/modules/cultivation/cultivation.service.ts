import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { CultivationRepository } from './repositories/cultivation.repository';
import { Cultivation } from './entities/cultivation.entity';
import { CreateCultivationDto } from './dto/create-cultivation.dto';
import { UpdateCultivationDto } from './dto/update-cultivation.dto';
import { CropPlan } from '../crop-plan/entities/crop-plan.entity';
import { Variety } from '../crop/entities/variety.entity';
import { Plot } from '../plot/entities/plot.entity';
import { SortOrder } from '../../common/constants/sort-order.enum';

@Injectable()
export class CultivationService {
  constructor(
    @InjectRepository(Cultivation)
    private readonly cultivationRepository: CultivationRepository,
    private readonly em: EntityManager,
  ) { }

  async create(
    createCultivationDto: CreateCultivationDto,
  ): Promise<Cultivation> {
    const cropPlan = await this.em.findOne(CropPlan, {
      id: createCultivationDto.cropPlanId,
    });
    if (!cropPlan) {
      throw new NotFoundException(
        `Crop Plan with ID ${createCultivationDto.cropPlanId} not found`,
      );
    }

    const cropVariety = await this.em.findOne(Variety, {
      id: createCultivationDto.cropVarietyId,
    });
    if (!cropVariety) {
      throw new NotFoundException(
        `Crop Variety with ID ${createCultivationDto.cropVarietyId} not found`,
      );
    }

    const plot = await this.em.findOne(Plot, {
      id: createCultivationDto.plotId,
    });
    if (!plot) {
      throw new NotFoundException(
        `Plot with ID ${createCultivationDto.plotId} not found`,
      );
    }

    const cultivation = new Cultivation(
      cropPlan,
      cropVariety,
      plot,
      new Date(createCultivationDto.startDate),
    );

    Object.assign(cultivation, {
      stage: createCultivationDto.stage,
      endDate: createCultivationDto.endDate
        ? new Date(createCultivationDto.endDate)
        : undefined,
      notes: createCultivationDto.notes,
    });

    await this.em.persistAndFlush(cultivation);
    return cultivation;
  }

  async findAll(
    cropPlanId?: string | string[],
    plotId?: string | string[],
    farmId?: string | string[],
    page: number = 1,
    limit: number = 10,
    sort?: string,
    order?: SortOrder,
  ): Promise<{
    data: Cultivation[];
    total: number;
    page: number;
    limit: number;
  }> {
    const where: any = {};

    // Handle cropPlanId (single or array)
    if (cropPlanId) {
      if (Array.isArray(cropPlanId)) {
        where.cropPlan = { id: { $in: cropPlanId } };
      } else {
        where.cropPlan = { id: cropPlanId };
      }
    }

    // Handle plotId (single or array)
    if (plotId) {
      if (Array.isArray(plotId)) {
        where.plot = { id: { $in: plotId } };
      } else {
        where.plot = { id: plotId };
      }
    }

    // Handle farmId (single or array)
    if (farmId) {
      const farmIds = Array.isArray(farmId) ? farmId : [farmId];
      // If plotId is also provided, we need to ensure the plot belongs to one of the farms
      if (plotId) {
        const plotIds = Array.isArray(plotId) ? plotId : [plotId];
        where.plot = {
          id: Array.isArray(plotId) ? { $in: plotIds } : plotIds[0],
          farm: { id: { $in: farmIds } }
        };
      } else {
        where.plot = { farm: { id: { $in: farmIds } } };
      }
    }

    const [data, total] = await this.cultivationRepository.findAndCount(where, {
      populate: [
        'cropPlan',
        'cropVariety',
        'cropVariety.crop',
        'plot',
        'plot.farm',
      ],
      limit,
      offset: (page - 1) * limit,
      orderBy: sort && order ? { [sort]: order } : { createdAt: 'DESC' },
    });

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Cultivation> {
    const cultivation = await this.cultivationRepository.findOne(
      { id },
      {
        populate: [
          'cropPlan',
          'cropVariety',
          'cropVariety.crop',
          'plot',
          'plot.farm',
        ],
      },
    );

    if (!cultivation) {
      throw new NotFoundException(`Cultivation with ID ${id} not found`);
    }

    return cultivation;
  }

  async update(
    id: string,
    updateCultivationDto: UpdateCultivationDto,
  ): Promise<Cultivation> {
    const cultivation = await this.findOne(id);

    if (updateCultivationDto.cropVarietyId) {
      const cropVariety = await this.em.findOne(Variety, {
        id: updateCultivationDto.cropVarietyId,
      });
      if (!cropVariety) {
        throw new NotFoundException(
          `Crop Variety with ID ${updateCultivationDto.cropVarietyId} not found`,
        );
      }
      cultivation.cropVariety = cropVariety;
    }

    if (updateCultivationDto.plotId) {
      const plot = await this.em.findOne(Plot, {
        id: updateCultivationDto.plotId,
      });
      if (!plot) {
        throw new NotFoundException(
          `Plot with ID ${updateCultivationDto.plotId} not found`,
        );
      }
      cultivation.plot = plot;
    }

    if (updateCultivationDto.startDate) {
      cultivation.startDate = new Date(updateCultivationDto.startDate);
    }

    if (updateCultivationDto.endDate) {
      cultivation.endDate = new Date(updateCultivationDto.endDate);
    }

    Object.assign(cultivation, {
      stage: updateCultivationDto.stage,
      notes: updateCultivationDto.notes,
    });

    await this.em.flush();
    return cultivation;
  }

  async remove(id: string): Promise<void> {
    const cultivation = await this.findOne(id);
    await this.em.removeAndFlush(cultivation);
  }
}
