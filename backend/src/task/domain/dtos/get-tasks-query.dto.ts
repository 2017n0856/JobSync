import { IsOptional, IsString, IsEnum, IsDateString, IsIn, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { TaskStatus } from '../../../common/enums/task-status.enum';
import { Currency } from '../../../common/enums/currency.enum';
import { PaginationQueryDto } from '../../../common/dtos/pagination-query.dto';
import { OptionalBoolQuery, OptionalIdQuery } from '../../../common/dtos/query-transforms';

export const TASK_SORT_FIELDS = ['deadlineDate', 'createdAt', 'amountPkr', 'name'] as const;
export type TaskSortField = (typeof TASK_SORT_FIELDS)[number];

export class GetTaskQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Matches task, client or worker name (case-insensitive)' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ description: 'Task name contains (case-insensitive)' })
  @IsString()
  @IsOptional()
  name?: string;

  @OptionalIdQuery('Only tasks of this client')
  clientId?: number;

  @OptionalIdQuery('Only tasks of this worker')
  workerId?: number;

  @OptionalIdQuery("Only tasks whose client belongs to this institute")
  instituteId?: number;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsDateString()
  @IsOptional()
  deadlineDateFrom?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsDateString()
  @IsOptional()
  deadlineDateTo?: string;

  @ApiPropertyOptional({
    description: 'Open tasks (not submitted/cancelled) due between today and today + N days',
    minimum: 0,
    maximum: 365,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(365)
  dueWithinDays?: number;

  @OptionalBoolQuery('true = open tasks whose deadline has passed')
  overdue?: 'true' | 'false';

  @ApiPropertyOptional({ description: 'Client name contains (case-insensitive)' })
  @IsString()
  @IsOptional()
  clientName?: string;

  @ApiPropertyOptional({ description: 'Worker name contains (case-insensitive)' })
  @IsString()
  @IsOptional()
  workerName?: string;

  @ApiPropertyOptional({ enum: TaskStatus })
  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;

  @ApiPropertyOptional({ example: 'Quiz' })
  @IsString()
  @IsOptional()
  taskType?: string;

  @ApiPropertyOptional({ enum: Currency })
  @IsEnum(Currency)
  @IsOptional()
  currency?: Currency;

  @OptionalBoolQuery('Received from client')
  clientPaid?: 'true' | 'false';

  @OptionalBoolQuery('Paid to worker (tasks with no worker are excluded when set)')
  workerPaid?: 'true' | 'false';

  @ApiPropertyOptional({ enum: TASK_SORT_FIELDS, default: 'deadlineDate' })
  @IsIn(TASK_SORT_FIELDS)
  @IsOptional()
  sortBy?: TaskSortField;

  @ApiPropertyOptional({ enum: ['ASC', 'DESC'], default: 'DESC' })
  @IsIn(['ASC', 'DESC'])
  @IsOptional()
  sortOrder?: 'ASC' | 'DESC';
}
