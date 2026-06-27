import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { Competency } from './entities/competency.entity';
import { CompetencyRepository } from './repositories/competency.repository';
import { CreateCompetencyDto } from './dto/create-competency.dto';
import { UpdateCompetencyDto } from './dto/update-competency.dto';

@Injectable()
export class CompetencyService {
  constructor(
    @InjectRepository(Competency)
    private readonly competencyRepository: CompetencyRepository,
    private readonly em: EntityManager,
  ) {}

  async create(createCompetencyDto: CreateCompetencyDto): Promise<Competency> {
    const existing = await this.competencyRepository.findOne({
      code: createCompetencyDto.code,
    });
    if (existing) {
      throw new ConflictException('Competency with this code already exists');
    }

    const competency = new Competency(createCompetencyDto);
    await this.em.persistAndFlush(competency);
    return competency;
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: Competency[]; total: number; page: number; limit: number }> {
    const [data, total] = await this.competencyRepository.findAndCount(
      {},
      {
        limit,
        offset: (page - 1) * limit,
        orderBy: { createdAt: 'DESC' },
      },
    );

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Competency> {
    const competency = await this.competencyRepository.findOne({ id });
    if (!competency) {
      throw new NotFoundException(`Competency with ID ${id} not found`);
    }
    return competency;
  }

  async update(id: string, updateCompetencyDto: UpdateCompetencyDto): Promise<Competency> {
    const competency = await this.findOne(id);

    if (updateCompetencyDto.code) {
      const existing = await this.competencyRepository.findOne({
        code: updateCompetencyDto.code,
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('Competency with this code already exists');
      }
      competency.code = updateCompetencyDto.code;
    }

    if (updateCompetencyDto.name !== undefined) {
      competency.name = updateCompetencyDto.name;
    }
    if (updateCompetencyDto.level !== undefined) {
      competency.level = updateCompetencyDto.level;
    }
    if (updateCompetencyDto.description !== undefined) {
      competency.description = updateCompetencyDto.description;
    }
    if (updateCompetencyDto.isActive !== undefined) {
      competency.isActive = updateCompetencyDto.isActive;
    }

    await this.em.flush();
    return competency;
  }

  async remove(id: string): Promise<void> {
    const competency = await this.findOne(id);
    await this.em.removeAndFlush(competency);
  }
}

