import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateGroupDto {
  @ApiProperty({ example: 'North Pune Cluster' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    example: 'CLUSTER',
    description: 'Free-text group type (e.g. CLUSTER, ZONE, REGION)',
  })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  type?: string;
}
