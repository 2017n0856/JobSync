import { ApiProperty } from '@nestjs/swagger';
import { Task } from '../task/domain/entities/task.entity';

export class DashboardCardsDto {
  @ApiProperty({ description: 'Open tasks due today … +7 days' }) dueThisWeek: number;
  @ApiProperty({ description: 'Open tasks past their deadline' }) overdue: number;
  @ApiProperty({ description: 'Open tasks with no worker' }) unassigned: number;
  @ApiProperty({ description: 'Not yet received from clients (PKR, non-cancelled)' }) receivablePkr: number;
  @ApiProperty({ description: 'Not yet paid to workers (PKR, non-cancelled)' }) payablePkr: number;
}

export class MonthlyPointDto {
  @ApiProperty({ example: '2026-11' }) month: string;
  @ApiProperty({ description: 'Charged to clients (PKR), by deadline month' }) revenuePkr: number;
  @ApiProperty({ description: 'Revenue minus worker budgets (PKR)' }) profitPkr: number;
  @ApiProperty() taskCount: number;
}

export class DashboardDto {
  @ApiProperty({ type: DashboardCardsDto }) cards: DashboardCardsDto;
  @ApiProperty({ type: [Task], description: 'Next 10 open tasks due within 7 days' }) upcoming: Task[];
  @ApiProperty({ type: [MonthlyPointDto], description: 'Last 6 months, oldest first' }) monthly: MonthlyPointDto[];
}
