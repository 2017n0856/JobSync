import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TaskStatus } from '../../../common/enums/task-status.enum';

export class CurrencyAmountDto {
  @ApiProperty() currency: string;
  @ApiProperty() amount: number;
}

export class TypeCountDto {
  @ApiProperty() taskType: string;
  @ApiProperty() count: number;
}

/**
 * Totals over a set of tasks (one client, worker or institute).
 * All money is PKR unless stated. Cancelled tasks are excluded from money totals.
 */
export class TaskSummaryDto {
  @ApiProperty() taskCount: number;

  @ApiProperty({ description: 'Task count per status', example: { pending: 1, submitted: 4 } })
  byStatus: Record<TaskStatus, number>;

  @ApiProperty({ description: 'Open tasks whose deadline has passed' })
  overdueCount: number;

  @ApiProperty({ description: 'Open tasks due in the next 7 days' })
  dueSoonCount: number;

  @ApiProperty({ description: 'Charged to client (PKR)' }) billedPkr: number;
  @ApiProperty({ description: 'Received from client (PKR)' }) receivedPkr: number;
  @ApiProperty({ description: 'billed - received (PKR)' }) outstandingPkr: number;

  @ApiProperty({ description: 'Worker budgets on assigned tasks (PKR)' }) workerBudgetPkr: number;
  @ApiProperty({ description: 'Paid to workers (PKR)' }) workerPaidPkr: number;
  @ApiProperty({ description: 'Still owed to workers (PKR)' }) workerUnpaidPkr: number;

  @ApiProperty({ description: 'billed - worker budget (PKR)' }) profitPkr: number;

  @ApiProperty({ type: [CurrencyAmountDto], description: 'Charged per original currency' })
  billedByCurrency: CurrencyAmountDto[];

  @ApiProperty({ type: [TypeCountDto] }) byType: TypeCountDto[];

  @ApiPropertyOptional({
    description: 'Share of submitted tasks delivered on or before the deadline (0-1). Null when unknown.',
    nullable: true,
  })
  onTimeRate: number | null;

  @ApiPropertyOptional({ nullable: true }) firstDeadline: string | null;
  @ApiPropertyOptional({ nullable: true }) lastDeadline: string | null;

  @ApiPropertyOptional({ description: 'Institute summaries only' }) clientCount?: number;
}
