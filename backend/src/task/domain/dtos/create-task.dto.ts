import {
  IsOptional,
  IsString,
  IsEnum,
  IsNumber,
  IsInt,
  IsDateString,
  IsObject,
  Matches,
  Min,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TaskStatus } from '../../../common/enums/task-status.enum';

export class CreateTaskDto {
  @ApiProperty({ example: 'Quiz Leading Innovation and Change' })
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'Assignment', description: 'Must be one of the task types in Settings' })
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  taskType: string;

  @ApiPropertyOptional({
    enum: TaskStatus,
    description: 'Defaults to "assigned" if a worker is set, otherwise "pending"',
  })
  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsDateString()
  @IsOptional()
  deadlineDate?: string | null;

  @ApiPropertyOptional({ example: '23:59' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, { message: 'deadlineTime must be HH:mm' })
  @IsOptional()
  deadlineTime?: string | null;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsDateString()
  @IsOptional()
  submittedOnDate?: string | null;

  @ApiPropertyOptional({ description: "Charge, in the client's currency", example: 20 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  amount?: number;

  @ApiPropertyOptional({
    description: "Received from the client so far, in the client's currency (0 or empty = nothing yet)",
    example: 10,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  receivedAmount?: number;

  @ApiPropertyOptional({ description: "Worker budget, in the worker's currency", example: 3500 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  workerBudget?: number;

  @ApiPropertyOptional({
    description: "Paid to the worker so far, in the worker's currency (0 or empty = nothing yet)",
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  workerPaidAmount?: number;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  clientId?: number | null;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  workerId?: number | null;

  @ApiPropertyOptional({ type: Object })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
