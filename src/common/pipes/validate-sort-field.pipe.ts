import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';

/**
 * Pipe to validate sort field against an allowlist
 * Prevents SQL injection and invalid field errors
 */
@Injectable()
export class ValidateSortFieldPipe implements PipeTransform {
    constructor(private readonly allowedFields: readonly string[]) { }

    transform(value: any): string | undefined {
        // If no sort field provided, return undefined (will use default)
        if (!value) {
            return undefined;
        }

        // Validate the sort field is in the allowlist
        if (!this.allowedFields.includes(value)) {
            throw new BadRequestException({
                errorCode: 'ERR_1003',
                message: `Invalid sort field: '${value}'`,
                allowedFields: this.allowedFields,
            });
        }

        return value;
    }
}
