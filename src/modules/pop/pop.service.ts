import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { Pop } from './entities/pop.entity';
import { PopVersion } from './entities/pop-version.entity';
import { PopStatus } from './entities/pop-status.enum';
import { PopRepository } from './repositories/pop.repository';
import { PopVersionRepository } from './repositories/pop-version.repository';
import { Crop } from '../crop/entities/crop.entity';
import { Variety } from '../crop/entities/variety.entity';
import { User } from '../user/entities/user.entity';
import { CreatePopDto } from './dto/create-pop.dto';
import { UpdatePopDto } from './dto/update-pop.dto';
import { PopUserDto } from './dto/pop-user.dto';

/** Bump integer version: 1 → 2 → 3 … */
function bumpVersion(current: number): number {
  return current + 1;
}

// ---------------------------------------------------------------------------
// Response DTOs
// ---------------------------------------------------------------------------

export interface PopVersionDto {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
  pop: string; // POP UUID only — avoids circular serialisation
  version: number | null; // null while in DRAFT
  data: Record<string, any>;
  isCurrent: boolean;
  status: PopStatus;
  author: PopUserDto | null;
  reviewer: PopUserDto | null;
  reviewedAt?: Date | null;
}

export interface PopWithVersion {
  id: string;
  code: string;
  name: string;
  description?: string;
  crop?: Crop;
  variety?: Variety;
  /** Latest PUBLISHED version — null until first publish */
  currentVersion: PopVersionDto | null;
  /** Work-in-progress DRAFT — null when no draft exists */
  draftVersion: PopVersionDto | null;
  createdAt: Date;
  updatedAt: Date;
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

@Injectable()
export class PopService {
  constructor(
    @InjectRepository(Pop)
    private readonly popRepository: PopRepository,
    @InjectRepository(PopVersion)
    private readonly popVersionRepository: PopVersionRepository,
    private readonly em: EntityManager,
  ) {}

  // -------------------------------------------------------------------------
  // CREATE — always starts as DRAFT, no version number yet
  // -------------------------------------------------------------------------
  async create(dto: CreatePopDto, currentUser: User): Promise<PopWithVersion> {
    const existing = await this.popRepository.findOne({ code: dto.code });
    if (existing) {
      throw new ConflictException('POP with this code already exists');
    }

    let crop: Crop | undefined;
    if (dto.cropId) {
      const found = await this.em.findOne(Crop, { id: dto.cropId });
      if (!found) {
        throw new NotFoundException(`Crop with ID ${dto.cropId} not found`);
      }
      crop = found;
    }

    let variety: Variety | undefined;
    if (dto.varietyId) {
      const found = await this.em.findOne(Variety, { id: dto.varietyId });
      if (!found) {
        throw new NotFoundException(`Variety with ID ${dto.varietyId} not found`);
      }
      variety = found;
    }

    const pop = new Pop({
      code: dto.code,
      name: dto.name,
      crop,
      variety,
      description: dto.description,
    });
    this.em.persist(pop);

    // Create the initial draft — version is null until published
    const draft = new PopVersion({
      pop,
      version: null,
      data: dto.data,
      isCurrent: false,
      status: PopStatus.DRAFT,
      author: currentUser,
    });
    this.em.persist(draft);

    await this.em.flush();

    return this.buildResponse(pop, null, draft);
  }

  // -------------------------------------------------------------------------
  // LIST
  // -------------------------------------------------------------------------
  async findAll(
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: PopWithVersion[]; total: number; page: number; limit: number }> {
    const [pops, total] = await this.popRepository.findAndCount(
      { deletedAt: null },
      {
        limit,
        offset: (page - 1) * limit,
        orderBy: { createdAt: 'DESC' },
        populate: ['crop', 'variety'],
      },
    );

    const popIds = pops.map((p) => p.id);

    const [currentVersions, draftVersions] = popIds.length
      ? await Promise.all([
          this.popVersionRepository.find(
            { pop: { $in: popIds }, isCurrent: true },
            { populate: ['author', 'reviewer'] },
          ),
          this.popVersionRepository.find(
            { pop: { $in: popIds }, status: PopStatus.DRAFT },
            { populate: ['author', 'reviewer'] },
          ),
        ])
      : [[], []];

    const publishedMap = new Map(currentVersions.map((v) => [v.pop.id, v]));
    const draftMap = new Map(draftVersions.map((v) => [v.pop.id, v]));

    const data = pops.map((pop) =>
      this.buildResponse(
        pop,
        publishedMap.get(pop.id) ?? null,
        draftMap.get(pop.id) ?? null,
      ),
    );

    return { data, total, page, limit };
  }

  // -------------------------------------------------------------------------
  // FIND ONE
  // -------------------------------------------------------------------------
  async findOne(id: string): Promise<PopWithVersion> {
    const pop = await this.popRepository.findOne(
      { id, deletedAt: null },
      { populate: ['crop', 'variety'] },
    );
    if (!pop) throw new NotFoundException(`POP with ID ${id} not found`);

    const [currentVersion, draftVersion] = await Promise.all([
      this.popVersionRepository.findOne(
        { pop: { id }, isCurrent: true },
        { populate: ['author', 'reviewer'] },
      ),
      this.popVersionRepository.findOne(
        { pop: { id }, status: PopStatus.DRAFT },
        { populate: ['author', 'reviewer'] },
      ),
    ]);

    return this.buildResponse(pop, currentVersion, draftVersion);
  }

  // -------------------------------------------------------------------------
  // UPDATE — identity fields and/or draft data
  //   • Identity-only (no `data`) → updates pop row, draft untouched
  //   • With `data`:
  //       - existing DRAFT → update in place (no new row)
  //       - no DRAFT       → create a new DRAFT row
  // -------------------------------------------------------------------------
  async update(
    id: string,
    dto: UpdatePopDto,
    currentUser: User,
  ): Promise<PopWithVersion> {
    const pop = await this.popRepository.findOne(
      { id, deletedAt: null },
      { populate: ['crop', 'variety'] },
    );
    if (!pop) throw new NotFoundException(`POP with ID ${id} not found`);

    // --- Identity fields ---
    if (dto.code && dto.code !== pop.code) {
      const duplicate = await this.popRepository.findOne({ code: dto.code });
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException('POP with this code already exists');
      }
      pop.code = dto.code;
    }
    if (dto.name !== undefined) pop.name = dto.name;
    if (dto.description !== undefined) pop.description = dto.description;

    if (dto.cropId) {
      const crop = await this.em.findOne(Crop, { id: dto.cropId });
      if (!crop) throw new NotFoundException(`Crop with ID ${dto.cropId} not found`);
      pop.crop = crop;
    }
    if (dto.varietyId !== undefined) {
      if (dto.varietyId) {
        const variety = await this.em.findOne(Variety, { id: dto.varietyId });
        if (!variety) throw new NotFoundException(`Variety with ID ${dto.varietyId} not found`);
        pop.variety = variety;
      } else {
        pop.variety = undefined;
      }
    }

    // --- Draft data ---
    let draftVersion: PopVersion | null = null;

    if (dto.data !== undefined) {
      // Look for an existing draft to update in place
      const existingDraft = await this.popVersionRepository.findOne(
        { pop: { id }, status: PopStatus.DRAFT },
        { populate: ['author', 'reviewer'] },
      );

      if (existingDraft) {
        // Update the draft row in place — no version bump
        existingDraft.data = dto.data;
        existingDraft.author = currentUser;
        draftVersion = existingDraft;
      } else {
        // No draft yet — create one
        draftVersion = new PopVersion({
          pop,
          version: null,
          data: dto.data,
          isCurrent: false,
          status: PopStatus.DRAFT,
          author: currentUser,
        });
        this.em.persist(draftVersion);
      }
    } else {
      // No data change — just fetch existing draft for response
      draftVersion = await this.popVersionRepository.findOne(
        { pop: { id }, status: PopStatus.DRAFT },
        { populate: ['author', 'reviewer'] },
      );
    }

    const currentVersion = await this.popVersionRepository.findOne(
      { pop: { id }, isCurrent: true },
      { populate: ['author', 'reviewer'] },
    );

    await this.em.flush();
    return this.buildResponse(pop, currentVersion, draftVersion);
  }

  // -------------------------------------------------------------------------
  // PUBLISH — assigns version number, makes draft the current published version
  // -------------------------------------------------------------------------
  async publish(id: string, currentUser: User): Promise<PopWithVersion> {
    const pop = await this.popRepository.findOne(
      { id, deletedAt: null },
      { populate: ['crop', 'variety'] },
    );
    if (!pop) throw new NotFoundException(`POP with ID ${id} not found`);

    const draft = await this.popVersionRepository.findOne(
      { pop: { id }, status: PopStatus.DRAFT },
      { populate: ['author', 'reviewer'] },
    );
    if (!draft) {
      throw new BadRequestException(
        'No draft to publish. Update the POP with `data` first.',
      );
    }

    // Determine next version number
    const lastPublished = await this.popVersionRepository.findOne(
      { pop: { id }, isCurrent: true },
      { orderBy: { createdAt: 'DESC' } },
    );

    const nextVersion = lastPublished ? bumpVersion(lastPublished.version!) : 1;

    // Archive the current published version
    if (lastPublished) {
      lastPublished.isCurrent = false;
    }

    // Promote draft → published
    draft.version = nextVersion;
    draft.status = PopStatus.PUBLISHED;
    draft.isCurrent = true;
    draft.author = currentUser; // record who hit publish

    await this.em.flush();
    return this.buildResponse(pop, draft, null);
  }

  // -------------------------------------------------------------------------
  // DISCARD DRAFT — delete the draft row; published version unaffected
  // -------------------------------------------------------------------------
  async discardDraft(id: string): Promise<PopWithVersion> {
    const pop = await this.popRepository.findOne(
      { id, deletedAt: null },
      { populate: ['crop', 'variety'] },
    );
    if (!pop) throw new NotFoundException(`POP with ID ${id} not found`);

    const draft = await this.popVersionRepository.findOne({
      pop: { id },
      status: PopStatus.DRAFT,
    });
    if (!draft) {
      throw new BadRequestException('No draft exists for this POP.');
    }

    await this.em.removeAndFlush(draft);

    const currentVersion = await this.popVersionRepository.findOne(
      { pop: { id }, isCurrent: true },
      { populate: ['author', 'reviewer'] },
    );

    return this.buildResponse(pop, currentVersion, null);
  }

  // -------------------------------------------------------------------------
  // SOFT DELETE
  // -------------------------------------------------------------------------
  async remove(id: string): Promise<void> {
    const pop = await this.popRepository.findOne({ id, deletedAt: null });
    if (!pop) throw new NotFoundException(`POP with ID ${id} not found`);
    pop.deletedAt = new Date();
    await this.em.flush();
  }

  // -------------------------------------------------------------------------
  // VERSION HISTORY — published versions only, newest first
  // -------------------------------------------------------------------------
  async findVersionHistory(
    id: string,
  ): Promise<{ pop: Pop; versions: PopVersionDto[] }> {
    const pop = await this.popRepository.findOne(
      { id, deletedAt: null },
      { populate: ['crop', 'variety'] },
    );
    if (!pop) throw new NotFoundException(`POP with ID ${id} not found`);

    // Drafts are excluded from public version history
    const versions = await this.popVersionRepository.find(
      { pop: { id }, status: { $ne: PopStatus.DRAFT } },
      {
        populate: ['author', 'reviewer'],
        orderBy: { createdAt: 'DESC' },
      },
    );

    return { pop, versions: versions.map((v) => this.mapVersion(v)) };
  }

  // -------------------------------------------------------------------------
  // SPECIFIC VERSION (published only)
  // -------------------------------------------------------------------------
  async findSpecificVersion(id: string, versionParam: string): Promise<PopWithVersion> {
    const versionNum = parseInt(versionParam, 10);
    if (isNaN(versionNum)) {
      throw new NotFoundException(`Version "${versionParam}" not found for POP ${id}`);
    }

    const pop = await this.popRepository.findOne(
      { id, deletedAt: null },
      { populate: ['crop', 'variety'] },
    );
    if (!pop) throw new NotFoundException(`POP with ID ${id} not found`);

    const popVersion = await this.popVersionRepository.findOne(
      { pop: { id }, version: versionNum, status: { $ne: PopStatus.DRAFT } },
      { populate: ['author', 'reviewer'] },
    );
    if (!popVersion) {
      throw new NotFoundException(`Version ${versionNum} not found for POP ${id}`);
    }

    return this.buildResponse(pop, popVersion, null);
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  private mapVersion(v: PopVersion): PopVersionDto {
    return {
      id: v.id,
      createdAt: v.createdAt,
      updatedAt: v.updatedAt,
      deletedAt: v.deletedAt ?? null,
      pop: v.pop?.id ?? (v.pop as any),
      version: v.version,
      data: v.data,
      isCurrent: v.isCurrent,
      status: v.status,
      author: v.author ? new PopUserDto(v.author) : null,
      reviewer: v.reviewer ? new PopUserDto(v.reviewer) : null,
      reviewedAt: v.reviewedAt ?? null,
    };
  }

  private buildResponse(
    pop: Pop,
    currentVersion: PopVersion | null,
    draftVersion: PopVersion | null,
  ): PopWithVersion {
    return {
      id: pop.id,
      code: pop.code,
      name: pop.name,
      description: pop.description,
      crop: pop.crop,
      variety: pop.variety,
      currentVersion: currentVersion ? this.mapVersion(currentVersion) : null,
      draftVersion: draftVersion ? this.mapVersion(draftVersion) : null,
      createdAt: pop.createdAt,
      updatedAt: pop.updatedAt,
    };
  }
}
