import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../../common/dtos/pagination-query.dto';
import {
  ActiveFilter,
  ActiveQuery,
  OptionalBoolQuery,
  OptionalIdQuery,
} from '../../../common/dtos/query-transforms';

export class GetClientQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Name contains (case-insensitive)' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ description: 'Country contains (case-insensitive)' })
  @IsString()
  @IsOptional()
  country?: string;

  @OptionalIdQuery('Only clients of this institute')
  instituteId?: number;

  @ApiPropertyOptional({ description: 'Institute name contains (case-insensitive)' })
  @IsString()
  @IsOptional()
  instituteName?: string;

  @OptionalBoolQuery('true = clients with at least one unpaid, non-cancelled task')
  hasPendingPayment?: 'true' | 'false';

  @ActiveQuery()
  active?: ActiveFilter;
}
