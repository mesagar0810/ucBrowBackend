import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { DataStream, DataStreamType } from '../entities/data-stream.entity';
import { DataStreamRepository } from '../repositories/data-stream.repository';
import { AssetRepository } from '../repositories/asset.repository';
import { CreateDataStreamDto } from '../dto/create-data-stream.dto';
import { UpdateDataStreamDto } from '../dto/update-data-stream.dto';

@Injectable()
export class DataStreamService {
  constructor(
    @InjectRepository(DataStream)
    private readonly streamRepo: DataStreamRepository,
    @InjectRepository('Asset')
    private readonly assetRepo: AssetRepository,
    private readonly em: EntityManager,
  ) { }

  async create(dto: CreateDataStreamDto): Promise<DataStream> {
    const asset = await this.assetRepo.findOne({ id: dto.assetId });
    if (!asset) throw new NotFoundException('Asset not found');

    const dup = await this.streamRepo.findOne({ asset, name: dto.name });
    if (dup)
      throw new ConflictException('Stream name must be unique per asset');

    const stream = new DataStream({
      asset,
      name: dto.name,
      unit: dto.unit,
      dataType: dto.dataType,
      isForecast: dto.isForecast,
    });
    await this.em.persistAndFlush(stream);
    return stream;
  }

  async findByAsset(assetId: string): Promise<DataStream[]> {
    return this.streamRepo.find({ asset: { id: assetId } });
  }

  async findOrCreate(
    assetId: string,
    name: string,
    unit?: string,
    dataType?: DataStreamType,
  ): Promise<DataStream> {
    const existing = await this.streamRepo.findOne({
      asset: { id: assetId },
      name,
    });
    if (existing) return existing;

    const asset = await this.assetRepo.findOneOrFail({ id: assetId });
    const stream = new DataStream({ asset, name, unit, dataType });
    await this.em.persistAndFlush(stream);
    return stream;
  }

  async findOne(id: string): Promise<DataStream> {
    const stream = await this.streamRepo.findOne(
      { id },
      { populate: ['asset'] },
    );
    if (!stream) throw new NotFoundException('Data stream not found');
    return stream;
  }

  async update(id: string, dto: UpdateDataStreamDto): Promise<DataStream> {
    const stream = await this.findOne(id);
    if (dto.name != null) stream.name = dto.name;
    if (dto.unit != null) stream.unit = dto.unit;
    if (dto.dataType != null) stream.dataType = dto.dataType;
    if (dto.isForecast != null) stream.isForecast = dto.isForecast;
    if (dto.isActive != null) stream.isActive = dto.isActive;
    await this.em.flush();
    return stream;
  }

  async findByName(
    streamName: string,
    isForecast?: boolean,
  ): Promise<DataStream[]> {
    const where: any = { name: streamName };
    if (isForecast !== undefined) {
      where.isForecast = isForecast;
    }
    return this.streamRepo.find(where, { populate: ['asset'] });
  }

  async getAllUniqueStreamNames(): Promise<
    Array<{ name: string; unit: string | null; dataType: string }>
  > {
    const streams = await this.streamRepo.find(
      {},
      { fields: ['name', 'unit', 'dataType'] },
    );
    const uniqueMap = new Map<
      string,
      { name: string; unit: string | null; dataType: string }
    >();

    streams.forEach((stream) => {
      if (!uniqueMap.has(stream.name)) {
        uniqueMap.set(stream.name, {
          name: stream.name,
          unit: stream.unit ?? null,
          dataType: stream.dataType,
        });
      }
    });

    return Array.from(uniqueMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }

  /**
   * Find data streams by entity type and entity IDs
   * Supports multiple entity IDs
   */
  async findByEntity(
    entityType: string,
    entityIds: string[],
  ): Promise<DataStream[]> {
    // Query streams that have observations or forecasts for these entities
    const result = await this.em
      .getConnection()
      .execute<{ id: string; name: string; unit: string | null; data_type: string }[]>(
        `
        SELECT DISTINCT ds.id, ds.name, ds.unit, ds.data_type
        FROM data_streams ds
        WHERE ds.id IN (
          SELECT DISTINCT data_stream_id FROM observations 
          WHERE entity_type = ? AND entity_id = ANY(?)
          UNION
          SELECT DISTINCT data_stream_id FROM forecast_values
          WHERE entity_type = ? AND entity_id = ANY(?)
        )
        AND ds.deleted_at IS NULL
        ORDER BY ds.name ASC
      `,
        [entityType, entityIds, entityType, entityIds],
      );

    // Fetch full DataStream entities
    if (result.length === 0) {
      return [];
    }

    const streamIds = result.map((row) => row.id);
    return this.streamRepo.find(
      { id: { $in: streamIds } },
      { populate: ['asset'] },
    );
  }
}
