import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { Crop } from './entities/crop.entity';
import { Variety } from './entities/variety.entity';
import { HarvestType } from './entities/harvest-type.enum';
import { CropRepository } from './repositories/crop.repository';
import { CreateCropDto } from './dto/create-crop.dto';
import { UpdateCropDto } from './dto/update-crop.dto';
import { SortOrder } from '../../common/constants/sort-order.enum';

@Injectable()
export class CropService {
  constructor(
    @InjectRepository(Crop)
    private readonly cropRepository: CropRepository,
    private readonly em: EntityManager,
  ) { }

  async create(createCropDto: CreateCropDto): Promise<Crop> {
    // Check if crop with same name already exists
    const existing = await this.cropRepository.findOne({
      name: createCropDto.name,
    });
    if (existing) {
      throw new ConflictException('Crop with this name already exists');
    }

    const crop = new Crop(createCropDto.name);
    await this.em.persistAndFlush(crop);
    return crop;
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    sort?: string,
    order?: SortOrder,
    q?: string,
  ): Promise<{ data: Crop[]; total: number; page: number; limit: number }> {
    const where: any = {};
    if (q) {
      where.$or = [{ name: { $ilike: `%${q}%` } }];
    }

    const [data, total] = await this.cropRepository.findAndCountWithOptions(
      where,
      {
        limit,
        offset: (page - 1) * limit,
        populate: ['varieties'],
      },
      sort && order ? { sort, order } : undefined,
      'name',
    );

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Crop> {
    const crop = await this.cropRepository.findOne(
      { id },
      { populate: ['varieties'] },
    );
    if (!crop) {
      throw new NotFoundException(`Crop with ID ${id} not found`);
    }
    return crop;
  }

  async update(id: string, updateCropDto: UpdateCropDto): Promise<Crop> {
    const crop = await this.findOne(id);

    if (updateCropDto.name) {
      const existing = await this.cropRepository.findOne({
        name: updateCropDto.name,
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('Crop with this name already exists');
      }
      crop.name = updateCropDto.name;
    }

    await this.em.flush();
    return crop;
  }

  async remove(id: string): Promise<void> {
    const crop = await this.findOne(id);
    await this.em.removeAndFlush(crop);
  }

  async importFromCsv(fileBuffer: Buffer): Promise<{
    created: number;
    updated: number;
    skipped: number;
    total: number;
  }> {
    const content = fileBuffer.toString('utf-8');
    const lines = content.split('\n').filter((line) => line.trim());

    if (lines.length === 0) {
      throw new BadRequestException('CSV file is empty');
    }

    // Skip header row - same as script: lines.slice(1)
    const dataLines = lines.slice(1);
    const rows = this.parseCsvRows(dataLines);

    if (rows.length === 0) {
      throw new BadRequestException(
        'No valid data rows found in CSV file after parsing',
      );
    }

    const processedRows = this.preprocessRows(rows);

    if (processedRows.length === 0) {
      throw new BadRequestException(
        'No valid data rows found in CSV file after preprocessing',
      );
    }

    let created = 0;
    let updated = 0;
    let skipped = 0;

    await this.em.transactional(async (transactionalEm) => {
      for (let i = 0; i < processedRows.length; i++) {
        const row = processedRows[i];

        try {
          // Validate required fields - check if crop and variety exist and are not empty
          const cropValue = row.crop?.trim();
          const varietyValue = row.variety?.trim();

          if (!cropValue || !varietyValue) {
            skipped++;
            continue;
          }

          const crop = await this.findOrCreateCrop(
            transactionalEm,
            row.crop,
            row.cropCodeOdoo || undefined, // Note: CSV column name stays the same, but entity property is odooId
          );

          const harvestType = this.normalizeHarvestType(
            row.cropType || 'Single-Harvest',
          );
          const cycles = this.parseCycles(row);

          const existingVariety = await transactionalEm.findOne(Variety, {
            crop: crop.id,
            name: row.variety,
          });

          if (existingVariety) {
            let wasUpdated = false;
            if (
              row.cropVarietyCode &&
              row.cropVarietyCode.trim() &&
              existingVariety.code !== row.cropVarietyCode.trim()
            ) {
              existingVariety.code = row.cropVarietyCode.trim();
              wasUpdated = true;
            }
            if (existingVariety.harvestType !== harvestType) {
              existingVariety.harvestType = harvestType;
              wasUpdated = true;
            }
            // Use normalized comparison to avoid false positives due to key ordering
            const existingCyclesNormalized = this.normalizeCyclesForComparison(
              existingVariety.cycles,
            );
            const newCyclesNormalized =
              this.normalizeCyclesForComparison(cycles);
            if (
              newCyclesNormalized &&
              existingCyclesNormalized !== newCyclesNormalized
            ) {
              existingVariety.cycles = cycles;
              wasUpdated = true;
            } else if (newCyclesNormalized && !existingCyclesNormalized) {
              // New cycles data provided but existing is null/undefined
              existingVariety.cycles = cycles;
              wasUpdated = true;
            }
            if (wasUpdated) {
              await transactionalEm.persistAndFlush(existingVariety);
              updated++;
            } else {
              skipped++;
            }
          } else {
            await this.findOrCreateVariety(
              transactionalEm,
              crop,
              row.variety,
              row.cropVarietyCode || undefined,
              harvestType,
              cycles,
            );
            created++;
          }
        } catch (error) {
          skipped++;
        }
      }
    });

    return { created, updated, skipped, total: processedRows.length };
  }

  private parseCsvRows(lines: string[]): any[] {
    const rows: any[] = [];
    for (const line of lines) {
      if (!line.trim()) continue;
      const columns = this.parseCsvLine(line);
      // Same as script: require at least 6 columns
      if (columns.length < 6) continue;
      rows.push({
        cropCodeOdoo: columns[0]?.trim() || '',
        cropVarietyCode: columns[1]?.trim() || '',
        crop: columns[2]?.trim() || '',
        variety: columns[3]?.trim() || '',
        cropVariety: columns[4]?.trim() || '',
        cropType: columns[5]?.trim() || '',
        totalCycle: columns[6]?.trim(),
        cropCycle: columns[7]?.trim(),
        maturityCycleDays: columns[8]?.trim(),
        growthCycleDays: columns[9]?.trim(),
        harvestCycleDays: columns[10]?.trim(),
        numberOfCropCycle: columns[11]?.trim(),
      });
    }
    return rows;
  }

  private parseCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      const nextChar = line[i + 1];
      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  }

  private normalizeHarvestType(cropType: string): HarvestType {
    const normalized = cropType.toLowerCase().trim();
    if (normalized.includes('multi') || normalized === 'multi-harvest') {
      return HarvestType.MULTI_HARVEST;
    }
    return HarvestType.SINGLE_HARVEST;
  }

  private isGenericVarietyName(varietyName: string, cropName: string): boolean {
    const normalizedVariety = varietyName.toLowerCase().trim();
    const normalizedCrop = cropName.toLowerCase().trim();
    const escapedCrop = normalizedCrop.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const fullPattern = new RegExp(`^${escapedCrop}\\s*\\d+$`);
    if (fullPattern.test(normalizedVariety)) {
      return true;
    }
    const firstWord = normalizedCrop.split(/\s+/)[0];
    if (firstWord && firstWord.length > 2) {
      const escapedFirstWord = firstWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const firstWordPattern = new RegExp(`^${escapedFirstWord}\\s*\\d+$`);
      if (firstWordPattern.test(normalizedVariety)) {
        return true;
      }
    }
    return false;
  }

  private preprocessRows(rows: any[]): any[] {
    const cropGroups = new Map<string, any[]>();
    for (const row of rows) {
      if (!row.crop || !row.crop.trim()) continue;
      const cropKey = row.crop.toLowerCase().trim();
      if (!cropGroups.has(cropKey)) {
        cropGroups.set(cropKey, []);
      }
      cropGroups.get(cropKey)!.push(row);
    }
    const processedRows: any[] = [];
    for (const [cropKey, cropRows] of cropGroups.entries()) {
      if (cropRows.length === 1) {
        const row = cropRows[0];
        if (row.variety && this.isGenericVarietyName(row.variety, row.crop)) {
          row.variety = 'generic';
        }
      }
      processedRows.push(...cropRows);
    }
    return processedRows;
  }

  private parseCycles(row: any): Variety['cycles'] | undefined {
    const cycles: Variety['cycles'] = {};
    let hasData = false;
    if (row.totalCycle && row.totalCycle.trim()) {
      const val = parseInt(row.totalCycle.trim(), 10);
      if (!isNaN(val)) {
        cycles.totalCycle = val;
        hasData = true;
      }
    }
    if (row.cropCycle && row.cropCycle.trim()) {
      const val = parseInt(row.cropCycle.trim(), 10);
      if (!isNaN(val)) {
        cycles.cropCycle = val;
        hasData = true;
      }
    }
    if (row.maturityCycleDays && row.maturityCycleDays.trim()) {
      const val = parseInt(row.maturityCycleDays.trim(), 10);
      if (!isNaN(val)) {
        cycles.maturityCycleDays = val;
        hasData = true;
      }
    }
    if (row.growthCycleDays && row.growthCycleDays.trim()) {
      const val = parseInt(row.growthCycleDays.trim(), 10);
      if (!isNaN(val)) {
        cycles.growthCycleDays = val;
        hasData = true;
      }
    }
    if (row.harvestCycleDays && row.harvestCycleDays.trim()) {
      const val = parseInt(row.harvestCycleDays.trim(), 10);
      if (!isNaN(val)) {
        cycles.harvestCycleDays = val;
        hasData = true;
      }
    }
    if (row.numberOfCropCycle && row.numberOfCropCycle.trim()) {
      const val = parseInt(row.numberOfCropCycle.trim(), 10);
      if (!isNaN(val)) {
        cycles.numberOfCropCycle = val;
        hasData = true;
      }
    }
    return hasData ? cycles : undefined;
  }

  /**
   * Normalizes JSON objects for comparison by sorting keys
   * This ensures consistent comparison regardless of key order
   */
  private normalizeCyclesForComparison(cycles: any): string | null {
    if (!cycles) return null;
    // Sort keys and stringify to ensure consistent comparison
    const sorted = Object.keys(cycles)
      .sort()
      .reduce((acc, key) => {
        acc[key] = cycles[key];
        return acc;
      }, {} as any);
    return JSON.stringify(sorted);
  }

  private async findOrCreateCrop(
    em: EntityManager,
    cropName: string,
    odooId?: string,
  ): Promise<Crop> {
    const cropByName = await em.findOne(Crop, { name: cropName });
    if (cropByName) {
      if (odooId && odooId.trim() && cropByName.odooId !== odooId.trim()) {
        const existingCropsWithId = await em.find(Crop, {
          odooId: odooId.trim(),
        });
        const conflictingCrop = existingCropsWithId.find(
          (c) => c.name !== cropName,
        );
        if (!conflictingCrop) {
          cropByName.odooId = odooId.trim();
          await em.persistAndFlush(cropByName);
        }
      }
      return cropByName;
    }
    if (odooId && odooId.trim()) {
      const cropsById = await em.find(Crop, { odooId: odooId.trim() });
      if (cropsById.length > 0) {
        const newCrop = new Crop(cropName);
        await em.persistAndFlush(newCrop);
        return newCrop;
      }
    }
    const newCrop = new Crop(cropName);
    if (odooId && odooId.trim()) {
      newCrop.odooId = odooId.trim();
    }
    await em.persistAndFlush(newCrop);
    return newCrop;
  }

  private async findOrCreateVariety(
    em: EntityManager,
    crop: Crop,
    varietyName: string,
    code?: string,
    harvestType: HarvestType = HarvestType.SINGLE_HARVEST,
    cycles?: Variety['cycles'],
  ): Promise<Variety> {
    if (code && code.trim()) {
      const varietyByCode = await em.findOne(Variety, {
        code: code.trim(),
        crop: crop.id,
      });
      if (varietyByCode) {
        let updated = false;
        if (varietyByCode.name !== varietyName) {
          varietyByCode.name = varietyName;
          updated = true;
        }
        if (varietyByCode.harvestType !== harvestType) {
          varietyByCode.harvestType = harvestType;
          updated = true;
        }
        // Use normalized comparison to avoid false positives due to key ordering
        const existingCyclesNormalized = this.normalizeCyclesForComparison(
          varietyByCode.cycles,
        );
        const newCyclesNormalized = this.normalizeCyclesForComparison(cycles);
        if (
          newCyclesNormalized &&
          existingCyclesNormalized !== newCyclesNormalized
        ) {
          varietyByCode.cycles = cycles;
          updated = true;
        } else if (newCyclesNormalized && !existingCyclesNormalized) {
          varietyByCode.cycles = cycles;
          updated = true;
        }
        if (updated) {
          await em.persistAndFlush(varietyByCode);
        }
        return varietyByCode;
      }
    }
    const varietyByName = await em.findOne(Variety, {
      crop: crop.id,
      name: varietyName,
    });
    if (varietyByName) {
      let updated = false;
      if (
        code &&
        code.trim() &&
        varietyByName.code !== code.trim()
      ) {
        varietyByName.code = code.trim();
        updated = true;
      }
      if (varietyByName.harvestType !== harvestType) {
        varietyByName.harvestType = harvestType;
        updated = true;
      }
      // Use normalized comparison to avoid false positives due to key ordering
      const existingCyclesNormalized = this.normalizeCyclesForComparison(
        varietyByName.cycles,
      );
      const newCyclesNormalized = this.normalizeCyclesForComparison(cycles);
      if (
        newCyclesNormalized &&
        existingCyclesNormalized !== newCyclesNormalized
      ) {
        varietyByName.cycles = cycles;
        updated = true;
      } else if (newCyclesNormalized && !existingCyclesNormalized) {
        varietyByName.cycles = cycles;
        updated = true;
      }
      if (updated) {
        await em.persistAndFlush(varietyByName);
      }
      return varietyByName;
    }
    const newVariety = new Variety(crop, varietyName, harvestType);
    if (code && code.trim()) {
      newVariety.code = code.trim();
    }
    if (cycles) {
      newVariety.cycles = cycles;
    }
    await em.persistAndFlush(newVariety);
    return newVariety;
  }
}
