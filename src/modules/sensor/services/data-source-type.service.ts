import {
    Injectable,
    ConflictException,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { DataSourceType } from '../entities/data-source-type.entity';
import { DataSourceTypeRepository } from '../repositories/data-source-type.repository';
import { CreateDataSourceTypeDto } from '../dto/create-data-source-type.dto';
import { UpdateDataSourceTypeDto } from '../dto/update-data-source-type.dto';

@Injectable()
export class DataSourceTypeService {
    constructor(
        @InjectRepository(DataSourceType)
        private readonly dataSourceTypeRepo: DataSourceTypeRepository,
        private readonly em: EntityManager,
    ) { }

    async create(dto: CreateDataSourceTypeDto): Promise<DataSourceType> {
        // Check for duplicate name
        const existing = await this.dataSourceTypeRepo.findOne({ name: dto.name });
        if (existing)
            throw new ConflictException('Data source type name already exists');

        const dataSourceType = new DataSourceType(dto.name);
        if (dto.description !== undefined)
            dataSourceType.description = dto.description;
        if (dto.protocol !== undefined) dataSourceType.protocol = dto.protocol;
        if (dto.configSchema !== undefined)
            dataSourceType.configSchema = dto.configSchema;
        if (dto.isActive != null) dataSourceType.isActive = dto.isActive;

        await this.em.persistAndFlush(dataSourceType);
        return dataSourceType;
    }

    async findAll(): Promise<DataSourceType[]> {
        return this.dataSourceTypeRepo.findAll();
    }

    async findOne(id: string): Promise<DataSourceType> {
        const dataSourceType = await this.dataSourceTypeRepo.findOne({ id });
        if (!dataSourceType)
            throw new NotFoundException('Data source type not found');
        return dataSourceType;
    }

    async update(
        id: string,
        dto: UpdateDataSourceTypeDto,
    ): Promise<DataSourceType> {
        const dataSourceType = await this.findOne(id);

        if (dto.name != null) {
            // Check for duplicate name if changing
            if (dto.name !== dataSourceType.name) {
                const existing = await this.dataSourceTypeRepo.findOne({
                    name: dto.name,
                });
                if (existing)
                    throw new ConflictException('Data source type name already exists');
            }
            dataSourceType.name = dto.name;
        }

        if (dto.description !== undefined)
            dataSourceType.description = dto.description;
        if (dto.protocol !== undefined) dataSourceType.protocol = dto.protocol;
        if (dto.configSchema !== undefined)
            dataSourceType.configSchema = dto.configSchema;
        if (dto.isActive != null) dataSourceType.isActive = dto.isActive;

        await this.em.flush();
        return dataSourceType;
    }

    async remove(id: string): Promise<void> {
        const dataSourceType = await this.findOne(id);
        await this.em.removeAndFlush(dataSourceType);
    }
}
