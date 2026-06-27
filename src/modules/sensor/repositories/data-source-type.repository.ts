import { EntityRepository } from '@mikro-orm/postgresql';
import { DataSourceType } from '../entities/data-source-type.entity';

export class DataSourceTypeRepository extends EntityRepository<DataSourceType> { }
