import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { Input } from './entities/input.entity';
import { InputRepository } from './repositories/input.repository';
import { CreateInputDto } from './dto/create-input.dto';
import { UpdateInputDto } from './dto/update-input.dto';

@Injectable()
export class InputService {
  constructor(
    @InjectRepository(Input)
    private readonly inputRepository: InputRepository,
    private readonly em: EntityManager,
  ) {}

  async create(createInputDto: CreateInputDto): Promise<Input> {
    const existing = await this.inputRepository.findOne({
      code: createInputDto.code,
    });
    if (existing) {
      throw new ConflictException('Input with this code already exists');
    }

    const input = new Input(createInputDto);
    await this.em.persistAndFlush(input);
    return input;
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: Input[]; total: number; page: number; limit: number }> {
    const [data, total] = await this.inputRepository.findAndCount(
      {},
      {
        limit,
        offset: (page - 1) * limit,
        orderBy: { createdAt: 'DESC' },
      },
    );

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Input> {
    const input = await this.inputRepository.findOne({ id });
    if (!input) {
      throw new NotFoundException(`Input with ID ${id} not found`);
    }
    return input;
  }

  async update(id: string, updateInputDto: UpdateInputDto): Promise<Input> {
    const input = await this.findOne(id);

    if (updateInputDto.code) {
      const existing = await this.inputRepository.findOne({
        code: updateInputDto.code,
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('Input with this code already exists');
      }
      input.code = updateInputDto.code;
    }

    if (updateInputDto.name !== undefined) {
      input.name = updateInputDto.name;
    }
    if (updateInputDto.type !== undefined) {
      input.type = updateInputDto.type;
    }
    if (updateInputDto.defaultUom !== undefined) {
      input.defaultUom = updateInputDto.defaultUom;
    }
    if (updateInputDto.referenceCostPerUnit !== undefined) {
      input.referenceCostPerUnit = updateInputDto.referenceCostPerUnit;
    }
    if (updateInputDto.description !== undefined) {
      input.description = updateInputDto.description;
    }
    if (updateInputDto.isActive !== undefined) {
      input.isActive = updateInputDto.isActive;
    }

    await this.em.flush();
    return input;
  }

  async remove(id: string): Promise<void> {
    const input = await this.findOne(id);
    await this.em.removeAndFlush(input);
  }
}

