import {
  IsDateString,
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentDirection } from './payment.entity';
import { PaginationQueryDto } from '../../common/dtos/pagination-query.dto';
import { OptionalIdQuery } from '../../common/dtos/query-transforms';

export class CreatePaymentDto {
  @ApiProperty({ enum: PaymentDirection, description: 'in = from client, out = to worker' })
  @IsEnum(PaymentDirection)
  direction: PaymentDirection;

  @ApiProperty({
    example: 20,
    description: "In the task's currency for that side: client currency for 'in', worker currency for 'out'",
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @ApiProperty({ example: '2026-11-27' })
  @IsDateString()
  paidOn: string;

  @ApiPropertyOptional({ example: 'Bank transfer' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  method?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class GetPaymentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: PaymentDirection })
  @IsOptional()
  @IsIn(Object.values(PaymentDirection))
  direction?: PaymentDirection;

  @OptionalIdQuery('Payments on tasks of this client')
  clientId?: number;

  @OptionalIdQuery('Payments on tasks of this worker')
  workerId?: number;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsOptional()
  @IsDateString()
  to?: string;
}

export class OutstandingRowDto {
  @ApiProperty() id: number;
  @ApiProperty() name: string;
  @ApiProperty({ description: 'Unpaid, non-cancelled tasks' }) taskCount: number;
  @ApiProperty({ description: 'Still to be received / paid (PKR), net of partial payments' }) outstandingPkr: number;
  @ApiProperty({ nullable: true }) oldestDeadline: string | null;
}

export class OutstandingDto {
  @ApiProperty({ type: [OutstandingRowDto], description: 'Clients who owe you' }) clients: OutstandingRowDto[];
  @ApiProperty({ type: [OutstandingRowDto], description: 'Workers you owe' }) workers: OutstandingRowDto[];
}
