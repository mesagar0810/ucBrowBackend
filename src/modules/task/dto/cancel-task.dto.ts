import { IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CancelTaskDto {
    @ApiPropertyOptional({
        description: 'Reason for cancelling the task',
        example: 'Weather conditions not suitable',
        maxLength: 500,
    })
    @IsOptional()
    @IsString()
    @MaxLength(500)
    cancellationReason?: string;
}
