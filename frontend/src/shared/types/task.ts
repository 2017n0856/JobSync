import { Currency, TaskStatus } from './enums'
import { Client } from './client'
import { Worker } from './worker'

export interface Task {
  id: number
  name: string
  description?: string | null
  /** One of the task types in Settings */
  taskType: string
  status: TaskStatus
  deadlineDate?: string | null
  deadlineTime?: string | null
  submittedOnDate?: string | null
  /** Charge, in the client's currency (`currency`) */
  amount: number
  /** Client's currency, frozen when the task was created */
  currency?: Currency | null
  /** PKR for 1 unit of `currency`, frozen on this task */
  exchangeRate?: number | null
  /** amount x exchangeRate */
  amountPkr: number
  /** Received from the client so far, in `currency` */
  receivedAmount: number
  receivedPkr: number
  /** Fully received (receivedAmount >= amount) */
  clientPaid: boolean
  /** Worker budget, in `workerCurrency` */
  workerBudget: number
  workerCurrency?: Currency | null
  /** PKR for 1 unit of `workerCurrency`, frozen on this task */
  workerExchangeRate?: number | null
  workerBudgetPkr: number
  /** Paid to the worker so far, in `workerCurrency` */
  workerPaidAmount: number
  workerPaidPkr: number
  /** Fully paid (workerPaidAmount >= workerBudget) */
  workerPaid: boolean
  /** amountPkr - workerBudgetPkr */
  profit: number
  clientId?: number | null
  client?: Client | null
  workerId?: number | null
  worker?: Worker | null
  metadata?: Record<string, unknown> | null
  createdAt: string
  updatedAt: string
}

export interface TaskListResponse {
  tasks: Task[]
  total: number
  page: number
  limit: number
}

export type TaskSortField = 'deadlineDate' | 'createdAt' | 'amountPkr' | 'name'

export interface TaskFilters {
  search?: string
  name?: string
  clientId?: number
  workerId?: number
  instituteId?: number
  dueWithinDays?: number
  overdue?: 'true' | 'false'
  currency?: Currency
  deadlineDateFrom?: string
  deadlineDateTo?: string
  clientName?: string
  workerName?: string
  status?: TaskStatus
  taskType?: string
  clientPaid?: 'true' | 'false'
  workerPaid?: 'true' | 'false'
  sortBy?: TaskSortField
  sortOrder?: 'ASC' | 'DESC'
  page?: number
  limit?: number
}

export interface TaskInput {
  name: string
  description?: string | null
  /** One of the task types in Settings */
  taskType: string
  status?: TaskStatus
  deadlineDate?: string | null
  deadlineTime?: string | null
  submittedOnDate?: string | null
  /** In the client's currency */
  amount?: number
  receivedAmount?: number
  /** In the worker's currency */
  workerBudget?: number
  workerPaidAmount?: number
  clientId?: number | null
  workerId?: number | null
  metadata?: Record<string, unknown>
}

/** Totals for one client / worker / institute (GET /:entity/:id/summary). Money in PKR. */
export interface TaskSummary {
  taskCount: number
  byStatus: Record<TaskStatus, number>
  overdueCount: number
  dueSoonCount: number
  billedPkr: number
  receivedPkr: number
  outstandingPkr: number
  workerBudgetPkr: number
  workerPaidPkr: number
  workerUnpaidPkr: number
  profitPkr: number
  billedByCurrency: { currency: string; amount: number }[]
  byType: { taskType: string; count: number }[]
  onTimeRate: number | null
  firstDeadline: string | null
  lastDeadline: string | null
  clientCount?: number
}
