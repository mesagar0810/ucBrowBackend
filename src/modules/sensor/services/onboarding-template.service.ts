import {
    Injectable,
    ConflictException,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { OnboardingTemplate } from '../entities/onboarding-template.entity';
import { OnboardingTemplateRepository } from '../repositories/onboarding-template.repository';
import { AssetTypeRepository } from '../repositories/asset-type.repository';
import { DataSourceTypeRepository } from '../repositories/data-source-type.repository';
import { CreateOnboardingTemplateDto } from '../dto/create-onboarding-template.dto';
import { UpdateOnboardingTemplateDto } from '../dto/update-onboarding-template.dto';

@Injectable()
export class OnboardingTemplateService {
    constructor(
        @InjectRepository(OnboardingTemplate)
        private readonly templateRepo: OnboardingTemplateRepository,
        @InjectRepository('AssetType')
        private readonly assetTypeRepo: AssetTypeRepository,
        @InjectRepository('DataSourceType')
        private readonly dataSourceTypeRepo: DataSourceTypeRepository,
        private readonly em: EntityManager,
    ) { }

    async create(
        dto: CreateOnboardingTemplateDto,
    ): Promise<OnboardingTemplate> {
        const assetType = await this.assetTypeRepo.findOne({ id: dto.assetTypeId });
        if (!assetType) throw new NotFoundException('Asset type not found');

        const dataSourceType = await this.dataSourceTypeRepo.findOne({ id: dto.dataSourceTypeId });
        if (!dataSourceType) throw new NotFoundException('Data source type not found');

        // Check for duplicate name
        const existing = await this.templateRepo.findOne({ name: dto.name });
        if (existing)
            throw new ConflictException('Template name already exists');

        const template = new OnboardingTemplate({
            name: dto.name,
            assetType,
            dataSourceType,
            description: dto.description,
            defaultConnectionConfig: dto.defaultConnectionConfig,
            defaultDataMapping: dto.defaultDataMapping,
            defaultPollingInterval: dto.defaultPollingInterval,
            dataStreamTemplates: dto.dataStreamTemplates,
        });

        if (dto.isActive != null) template.isActive = dto.isActive;

        await this.em.persistAndFlush(template);
        return template;
    }

    async findAll(assetTypeId?: string): Promise<OnboardingTemplate[]> {
        if (assetTypeId) {
            return this.templateRepo.find(
                { assetType: { id: assetTypeId } },
                { populate: ['assetType', 'dataSourceType'] },
            );
        }
        return this.templateRepo.findAll({ populate: ['assetType', 'dataSourceType'] });
    }

    async findOne(id: string): Promise<OnboardingTemplate> {
        const template = await this.templateRepo.findOne(
            { id },
            { populate: ['assetType', 'dataSourceType'] },
        );
        if (!template) throw new NotFoundException('Onboarding template not found');
        return template;
    }

    async update(
        id: string,
        dto: UpdateOnboardingTemplateDto,
    ): Promise<OnboardingTemplate> {
        const template = await this.findOne(id);

        if (dto.name != null) {
            // Check for duplicate name if changing
            if (dto.name !== template.name) {
                const existing = await this.templateRepo.findOne({ name: dto.name });
                if (existing)
                    throw new ConflictException('Template name already exists');
            }
            template.name = dto.name;
        }

        if (dto.description !== undefined) template.description = dto.description;
        if (dto.defaultConnectionConfig !== undefined)
            template.defaultConnectionConfig = dto.defaultConnectionConfig;
        if (dto.defaultDataMapping !== undefined)
            template.defaultDataMapping = dto.defaultDataMapping;
        if (dto.defaultPollingInterval !== undefined)
            template.defaultPollingInterval = dto.defaultPollingInterval;
        if (dto.dataStreamTemplates !== undefined)
            template.dataStreamTemplates = dto.dataStreamTemplates;
        if (dto.isActive != null) template.isActive = dto.isActive;

        if (dto.assetTypeId != null) {
            const assetType = await this.assetTypeRepo.findOne({
                id: dto.assetTypeId,
            });
            if (!assetType) throw new NotFoundException('Asset type not found');
            template.assetType = assetType;
        }

        if (dto.dataSourceTypeId != null) {
            const dataSourceType = await this.dataSourceTypeRepo.findOne({
                id: dto.dataSourceTypeId,
            });
            if (!dataSourceType) throw new NotFoundException('Data source type not found');
            template.dataSourceType = dataSourceType;
        }

        await this.em.flush();
        return template;
    }

    async remove(id: string): Promise<void> {
        const template = await this.findOne(id);
        await this.em.removeAndFlush(template);
    }
}
