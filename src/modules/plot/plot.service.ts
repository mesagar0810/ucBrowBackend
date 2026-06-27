import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { PlotRepository } from './repositories/plot.repository';
import { Plot } from './entities/plot.entity';
import { CreatePlotDto } from './dto/create-plot.dto';
import { UpdatePlotDto } from './dto/update-plot.dto';
import { Farm } from '../farm/entities/farm.entity';
import { SortOrder } from '../../common/constants/sort-order.enum';

@Injectable()
export class PlotService {
  constructor(
    @InjectRepository(Plot)
    private readonly plotRepository: PlotRepository,
    private readonly em: EntityManager,
  ) { }

  async create(createPlotDto: CreatePlotDto): Promise<Plot> {
    const farm = await this.em.findOne(Farm, { id: createPlotDto.farmId });
    if (!farm) {
      throw new NotFoundException(
        `Farm with ID ${createPlotDto.farmId} not found`,
      );
    }

    const plot = new Plot(farm, createPlotDto.code);

    Object.assign(plot, {
      name: createPlotDto.name,
      alias: createPlotDto.alias,
      area: createPlotDto.area,
      cultivatedArea: createPlotDto.cultivatedArea,
      areaUnit: createPlotDto.areaUnit,
      boundary: createPlotDto.boundary,
      metadata: createPlotDto.metadata,
    });

    await this.em.persistAndFlush(plot);
    return plot;
  }

  async findAll(
    farmId?: string | string[],
    page: number = 1,
    limit: number = 10,
    sort?: string,
    order?: SortOrder,
    q?: string,
  ): Promise<{ data: Plot[]; total: number; page: number; limit: number }> {
    const where: any = {};
    if (farmId) {
      if (Array.isArray(farmId)) {
        where.farm = { id: { $in: farmId } };
      } else {
        where.farm = { id: farmId };
      }
    }
    if (q) {
      where.$or = [
        { name: { $ilike: `%${q}%` } },
        { code: { $ilike: `%${q}%` } },
        { alias: { $ilike: `%${q}%` } },
      ];
    }

    const [data, total] = await this.plotRepository.findAndCountWithOptions(
      where,
      {
        populate: ['farm'],
        limit,
        offset: (page - 1) * limit,
      },
      sort && order ? { sort, order } : undefined,
    );

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Plot> {
    const plot = await this.plotRepository.findOne(
      { id },
      { populate: ['farm'] },
    );

    if (!plot) {
      throw new NotFoundException(`Plot with ID ${id} not found`);
    }

    return plot;
  }

  async update(id: string, updatePlotDto: UpdatePlotDto): Promise<Plot> {
    const plot = await this.findOne(id);

    if (updatePlotDto.code !== undefined) {
      plot.code = updatePlotDto.code;
    }
    if (updatePlotDto.name !== undefined) {
      plot.name = updatePlotDto.name;
    }
    if (updatePlotDto.alias !== undefined) {
      plot.alias = updatePlotDto.alias;
    }
    if (updatePlotDto.area !== undefined) {
      plot.area = updatePlotDto.area;
    }
    if (updatePlotDto.cultivatedArea !== undefined) {
      plot.cultivatedArea = updatePlotDto.cultivatedArea;
    }
    if (updatePlotDto.areaUnit !== undefined) {
      plot.areaUnit = updatePlotDto.areaUnit;
    }
    if (updatePlotDto.boundary !== undefined) {
      plot.boundary = updatePlotDto.boundary;
    }
    if (updatePlotDto.metadata !== undefined) {
      plot.metadata = updatePlotDto.metadata;
    }

    await this.em.flush();
    return plot;
  }

  async remove(id: string): Promise<void> {
    const plot = await this.findOne(id);
    await this.em.removeAndFlush(plot);
  }
}
