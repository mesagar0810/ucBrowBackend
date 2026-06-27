import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { FarmRepository } from './repositories/farm.repository';
import { Farm } from './entities/farm.entity';
import { CreateFarmDto } from './dto/create-farm.dto';
import { UpdateFarmDto } from './dto/update-farm.dto';
import { User } from '../user/entities/user.entity';
import { SortOrder } from '../../common/constants/sort-order.enum';

@Injectable()
export class FarmService {
  constructor(
    @InjectRepository(Farm)
    private readonly farmRepository: FarmRepository,
    private readonly em: EntityManager,
  ) { }

  async create(createFarmDto: CreateFarmDto): Promise<Farm> {
    const farm = new Farm(createFarmDto.name);

    if (createFarmDto.ownerId) {
      const owner = await this.em.findOne(User, { id: createFarmDto.ownerId });
      if (!owner) {
        throw new NotFoundException(
          `Owner with ID ${createFarmDto.ownerId} not found`,
        );
      }
      farm.owner = owner;
    }

    Object.assign(farm, {
      odooId: createFarmDto.odooId,
      locationAddress: createFarmDto.locationAddress,
      area: createFarmDto.area,
      boundary: createFarmDto.boundary,
      metadata: createFarmDto.metadata,
    });

    if (createFarmDto.areaUnit) {
      farm.areaUnit = createFarmDto.areaUnit;
    }

    await this.em.persistAndFlush(farm);
    return farm;
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    sort?: string,
    order?: SortOrder,
    q?: string,
  ): Promise<{ data: Farm[]; total: number; page: number; limit: number }> {
    const where: any = {};
    if (q) {
      where.$or = [
        { name: { $ilike: `%${q}%` } },
        { code: { $ilike: `%${q}%` } },
        { locationAddress: { $ilike: `%${q}%` } },
      ];
    }

    const [data, total] = await this.farmRepository.findAndCountWithOptions(
      where,
      {
        populate: ['owner', 'plots'],
        limit,
        offset: (page - 1) * limit,
      },
      sort && order ? { sort, order } : undefined,
    );

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Farm> {
    const farm = await this.farmRepository.findOne(
      { id },
      { populate: ['owner', 'plots'] },
    );

    if (!farm) {
      throw new NotFoundException(`Farm with ID ${id} not found`);
    }

    return farm;
  }

  async update(id: string, updateFarmDto: UpdateFarmDto): Promise<Farm> {
    const farm = await this.findOne(id);

    if (updateFarmDto.name !== undefined) {
      farm.name = updateFarmDto.name;
    }
    if (updateFarmDto.odooId !== undefined) {
      farm.odooId = updateFarmDto.odooId;
    }
    if (updateFarmDto.locationAddress !== undefined) {
      farm.locationAddress = updateFarmDto.locationAddress;
    }
    if (updateFarmDto.area !== undefined) {
      farm.area = updateFarmDto.area;
    }
    if (updateFarmDto.areaUnit !== undefined) {
      farm.areaUnit = updateFarmDto.areaUnit;
    }
    if (updateFarmDto.boundary !== undefined) {
      farm.boundary = updateFarmDto.boundary;
    }
    if (updateFarmDto.metadata !== undefined) {
      farm.metadata = updateFarmDto.metadata;
    }

    await this.em.flush();
    return farm;
  }

  async remove(id: string): Promise<void> {
    const farm = await this.findOne(id);
    await this.em.removeAndFlush(farm);
  }
}
