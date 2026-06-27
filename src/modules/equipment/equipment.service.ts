import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { Equipment } from './entities/equipment.entity';
import { EquipmentRepository } from './repositories/equipment.repository';
import { CreateEquipmentDto } from './dto/create-equipment.dto';
import { UpdateEquipmentDto } from './dto/update-equipment.dto';

@Injectable()
export class EquipmentService {
  constructor(
    @InjectRepository(Equipment)
    private readonly equipmentRepository: EquipmentRepository,
    private readonly em: EntityManager,
  ) {}

  async create(createEquipmentDto: CreateEquipmentDto): Promise<Equipment> {
    const existing = await this.equipmentRepository.findOne({
      code: createEquipmentDto.code,
    });
    if (existing) {
      throw new ConflictException('Equipment with this code already exists');
    }

    const equipment = new Equipment(createEquipmentDto);
    await this.em.persistAndFlush(equipment);
    return equipment;
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: Equipment[]; total: number; page: number; limit: number }> {
    const [data, total] = await this.equipmentRepository.findAndCount(
      {},
      {
        limit,
        offset: (page - 1) * limit,
        orderBy: { createdAt: 'DESC' },
      },
    );

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Equipment> {
    const equipment = await this.equipmentRepository.findOne({ id });
    if (!equipment) {
      throw new NotFoundException(`Equipment with ID ${id} not found`);
    }
    return equipment;
  }

  async update(id: string, updateEquipmentDto: UpdateEquipmentDto): Promise<Equipment> {
    const equipment = await this.findOne(id);

    if (updateEquipmentDto.code) {
      const existing = await this.equipmentRepository.findOne({
        code: updateEquipmentDto.code,
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('Equipment with this code already exists');
      }
      equipment.code = updateEquipmentDto.code;
    }

    if (updateEquipmentDto.name !== undefined) {
      equipment.name = updateEquipmentDto.name;
    }
    if (updateEquipmentDto.category !== undefined) {
      equipment.category = updateEquipmentDto.category;
    }
    if (updateEquipmentDto.description !== undefined) {
      equipment.description = updateEquipmentDto.description;
    }
    if (updateEquipmentDto.specifications !== undefined) {
      equipment.specifications = updateEquipmentDto.specifications;
    }
    if (updateEquipmentDto.isActive !== undefined) {
      equipment.isActive = updateEquipmentDto.isActive;
    }

    await this.em.flush();
    return equipment;
  }

  async remove(id: string): Promise<void> {
    const equipment = await this.findOne(id);
    await this.em.removeAndFlush(equipment);
  }
}

