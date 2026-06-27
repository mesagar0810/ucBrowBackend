import { applyDecorators } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import { SortOrder } from '../constants/sort-order.enum';

export function ApiSorting(sortFields: string[] = []) {
    const decorators = [
        ApiQuery({
            name: 'sort',
            required: false,
            description: 'Field to sort by',
            enum: sortFields.length > 0 ? sortFields : undefined,
        }),
        ApiQuery({
            name: 'order',
            required: false,
            enum: SortOrder,
            default: SortOrder.DESC,
            description: 'Sort order (ASC or DESC)',
        }),
    ];

    return applyDecorators(...decorators);
}
