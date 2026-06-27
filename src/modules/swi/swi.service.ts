import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { Swi } from './entities/swi.entity';
import { SwiRepository } from './repositories/swi.repository';
import { CreateSwiDto } from './dto/create-swi.dto';
import { UpdateSwiDto } from './dto/update-swi.dto';

@Injectable()
export class SwiService {
  constructor(
    @InjectRepository(Swi)
    private readonly swiRepository: SwiRepository,
    private readonly em: EntityManager,
  ) {}

  async create(createSwiDto: CreateSwiDto): Promise<Swi> {
    const existing = await this.swiRepository.findOne({
      code: createSwiDto.code,
    });
    if (existing) {
      throw new ConflictException('SWI with this code already exists');
    }

    const swi = new Swi({
      code: createSwiDto.code,
      title: createSwiDto.title,
      version: createSwiDto.version || '1.0',
      shortDescription: createSwiDto.shortDescription,
      category: createSwiDto.category,
      status: createSwiDto.status,
    });

    // Set JSONB fields
    if (createSwiDto.personnelRequiredPerAcre !== undefined) {
      swi.personnelRequiredPerAcre = createSwiDto.personnelRequiredPerAcre;
    }
    if (createSwiDto.estimatedTimePerAcre !== undefined) {
      swi.estimatedTimePerAcre = createSwiDto.estimatedTimePerAcre;
    }
    if (createSwiDto.prerequisiteSwis !== undefined) {
      swi.prerequisiteSwis = createSwiDto.prerequisiteSwis;
    }
    if (createSwiDto.alternativeSwis !== undefined) {
      swi.alternativeSwis = createSwiDto.alternativeSwis;
    }
    if (createSwiDto.equipmentRequired !== undefined) {
      swi.equipmentRequired = createSwiDto.equipmentRequired;
    }
    if (createSwiDto.inputsRequired !== undefined) {
      swi.inputsRequired = createSwiDto.inputsRequired;
    }
    if (createSwiDto.consumablesRequired !== undefined) {
      swi.consumablesRequired = createSwiDto.consumablesRequired;
    }
    if (createSwiDto.competenciesRequired !== undefined) {
      swi.competenciesRequired = createSwiDto.competenciesRequired;
    }
    if (createSwiDto.steps !== undefined) {
      swi.steps = createSwiDto.steps;
    }
    if (createSwiDto.operationalNotes !== undefined) {
      swi.operationalNotes = createSwiDto.operationalNotes;
    }
    if (createSwiDto.safetyWarnings !== undefined) {
      swi.safetyWarnings = createSwiDto.safetyWarnings;
    }
    if (createSwiDto.videoUrl !== undefined) {
      swi.videoUrl = createSwiDto.videoUrl;
    }
    if (createSwiDto.videoThumbnail !== undefined) {
      swi.videoThumbnail = createSwiDto.videoThumbnail;
    }

    await this.em.persistAndFlush(swi);
    return swi;
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: Swi[]; total: number; page: number; limit: number }> {
    const [data, total] = await this.swiRepository.findAndCount(
      {},
      {
        limit,
        offset: (page - 1) * limit,
        orderBy: { createdAt: 'DESC' },
      },
    );

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Swi> {
    const swi = await this.swiRepository.findOne({ id });
    if (!swi) {
      throw new NotFoundException(`SWI with ID ${id} not found`);
    }
    return swi;
  }

  async update(id: string, updateSwiDto: UpdateSwiDto): Promise<Swi> {
    const swi = await this.findOne(id);

    if (updateSwiDto.code) {
      const existing = await this.swiRepository.findOne({
        code: updateSwiDto.code,
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('SWI with this code already exists');
      }
      swi.code = updateSwiDto.code;
    }

    if (updateSwiDto.title !== undefined) {
      swi.title = updateSwiDto.title;
    }
    if (updateSwiDto.shortDescription !== undefined) {
      swi.shortDescription = updateSwiDto.shortDescription;
    }
    if (updateSwiDto.version !== undefined) {
      swi.version = updateSwiDto.version;
    }
    if (updateSwiDto.isCurrentVersion !== undefined) {
      swi.isCurrentVersion = updateSwiDto.isCurrentVersion;
    }
    if (updateSwiDto.category !== undefined) {
      swi.category = updateSwiDto.category;
    }
    if (updateSwiDto.status !== undefined) {
      swi.status = updateSwiDto.status;
    }
    if (updateSwiDto.author !== undefined) {
      swi.author = updateSwiDto.author;
    }
    if (updateSwiDto.reviewer !== undefined) {
      swi.reviewer = updateSwiDto.reviewer;
    }
    if (updateSwiDto.personnelRequiredPerAcre !== undefined) {
      swi.personnelRequiredPerAcre = updateSwiDto.personnelRequiredPerAcre;
    }
    if (updateSwiDto.estimatedTimePerAcre !== undefined) {
      swi.estimatedTimePerAcre = updateSwiDto.estimatedTimePerAcre;
    }
    if (updateSwiDto.prerequisiteSwis !== undefined) {
      swi.prerequisiteSwis = updateSwiDto.prerequisiteSwis;
    }
    if (updateSwiDto.alternativeSwis !== undefined) {
      swi.alternativeSwis = updateSwiDto.alternativeSwis;
    }
    if (updateSwiDto.equipmentRequired !== undefined) {
      swi.equipmentRequired = updateSwiDto.equipmentRequired;
    }
    if (updateSwiDto.inputsRequired !== undefined) {
      swi.inputsRequired = updateSwiDto.inputsRequired;
    }
    if (updateSwiDto.consumablesRequired !== undefined) {
      swi.consumablesRequired = updateSwiDto.consumablesRequired;
    }
    if (updateSwiDto.competenciesRequired !== undefined) {
      swi.competenciesRequired = updateSwiDto.competenciesRequired;
    }
    if (updateSwiDto.steps !== undefined) {
      swi.steps = updateSwiDto.steps;
    }
    if (updateSwiDto.operationalNotes !== undefined) {
      swi.operationalNotes = updateSwiDto.operationalNotes;
    }
    if (updateSwiDto.safetyWarnings !== undefined) {
      swi.safetyWarnings = updateSwiDto.safetyWarnings;
    }
    if (updateSwiDto.videoUrl !== undefined) {
      swi.videoUrl = updateSwiDto.videoUrl;
    }
    if (updateSwiDto.videoThumbnail !== undefined) {
      swi.videoThumbnail = updateSwiDto.videoThumbnail;
    }

    await this.em.flush();
    return swi;
  }

  async remove(id: string): Promise<void> {
    const swi = await this.findOne(id);
    await this.em.removeAndFlush(swi);
  }
}

