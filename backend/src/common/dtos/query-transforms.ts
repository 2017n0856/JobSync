import { applyDecorators } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

/** Optional positive integer ID in a query string, e.g. ?clientId=12 */
export function OptionalIdQuery(description: string) {
  return applyDecorators(
    ApiPropertyOptional({ type: Number, description }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
  );
}

/** Optional 'true' | 'false' flag in a query string. */
export function OptionalBoolQuery(description: string) {
  return applyDecorators(
    ApiPropertyOptional({ enum: ['true', 'false'], description }),
    IsOptional(),
    IsIn(['true', 'false']),
  );
}

export const ACTIVE_FILTER = ['true', 'false', 'all'] as const;
export type ActiveFilter = (typeof ACTIVE_FILTER)[number];

/** ?active=true (default) | false | all */
export function ActiveQuery() {
  return applyDecorators(
    ApiPropertyOptional({
      enum: ACTIVE_FILTER,
      default: 'true',
      description: 'true = active only (default), false = archived only, all = both',
    }),
    IsOptional(),
    IsIn(ACTIVE_FILTER),
  );
}
