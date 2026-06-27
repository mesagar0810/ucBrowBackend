import { PartialType } from '@nestjs/swagger';
import { CreateDataSourceTypeDto } from './create-data-source-type.dto';

export class UpdateDataSourceTypeDto extends PartialType(
    CreateDataSourceTypeDto,
) { }
