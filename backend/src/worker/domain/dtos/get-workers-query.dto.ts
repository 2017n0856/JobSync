import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../../common/dtos/pagination-query.dto';
import { ActiveFilter, ActiveQuery, OptionalBoolQuery } from '../../../common/dtos/query-transforms';

export class GetWorkerQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Name contains (case-insensitive)' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ description: 'Country contains (case-insensitive)' })
  @IsString()
  @IsOptional()
  country?: string;

  @ApiPropertyOptional({ description: 'Specialty contains (case-insensitive)' })
  @IsString()
  @IsOptional()
  specialty?: string;

  @ApiPropertyOptional({ description: 'Domain contains (case-insensitive), e.g. Finance' })
  @IsString()
  @IsOptional()
  domain?: string;

  @ApiPropertyOptional({ description: 'Qualification contains (case-insensitive), e.g. ACCA' })
  @IsString()
  @IsOptional()
  qualification?: string;

  @OptionalBoolQuery('true = workers with at least one unpaid, non-cancelled task')
  hasUnpaid?: 'true' | 'false';

  @ActiveQuery()
  active?: ActiveFilter;
}
