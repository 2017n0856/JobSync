import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { apiClient } from '../../shared/utils/apiClient'
import type { Currency } from '../../shared/types/enums'
import type { Task } from '../../shared/types/task'

export type PaymentDirection = 'in' | 'out'

export interface Payment {
  id: number
  taskId: number
  task?: Task
  direction: PaymentDirection
  amount: number
  currency: Currency
  amountPkr: number
  paidOn: string
  method?: string | null
  note?: string | null
  createdAt: string
}

/** Amount is in the task's currency for that side (client's for "in", worker's for "out"). */
export interface NewPayment {
  direction: PaymentDirection
  amount: number
  paidOn: string
  method?: string
  note?: string
}

export interface PaymentFilters {
  direction?: PaymentDirection
  clientId?: number
  workerId?: number
  from?: string
  to?: string
  page?: number
  limit?: number
}

export interface OutstandingRow {
  id: number
  name: string
  taskCount: number
  outstandingPkr: number
  oldestDeadline: string | null
}

const keys = {
  all: ['payments'] as const,
  task: (taskId: number) => ['payments', 'task', taskId] as const,
  list: (f: PaymentFilters) => ['payments', 'list', f] as const,
  outstanding: ['payments', 'outstanding'] as const,
}

export function useTaskPayments(taskId: number) {
  return useQuery({
    queryKey: keys.task(taskId),
    queryFn: () => apiClient.get<Payment[]>(`/task/${taskId}/payments`),
    enabled: Number.isFinite(taskId),
  })
}

export function usePayments(filters: PaymentFilters) {
  return useQuery({
    queryKey: keys.list(filters),
    queryFn: () =>
      apiClient.get<{ payments: Payment[]; total: number; page: number; limit: number }>('/payment', filters),
    placeholderData: keepPreviousData,
  })
}

export function useOutstanding() {
  return useQuery({
    queryKey: keys.outstanding,
    queryFn: () => apiClient.get<{ clients: OutstandingRow[]; workers: OutstandingRow[] }>('/payment/outstanding'),
  })
}

/** A payment changes the task's paid flags and every balance shown in the app. */
function useInvalidateMoney() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: keys.all })
    qc.invalidateQueries({ queryKey: ['tasks'] })
    qc.invalidateQueries({ queryKey: ['clients'] })
    qc.invalidateQueries({ queryKey: ['workers'] })
    qc.invalidateQueries({ queryKey: ['institutes', 'summary'] })
  }
}

export function useCreatePayment(taskId: number) {
  const invalidate = useInvalidateMoney()
  return useMutation({
    mutationFn: (data: NewPayment) => apiClient.post<Payment>(`/task/${taskId}/payments`, data),
    onSuccess: invalidate,
  })
}

export function useDeletePayment() {
  const invalidate = useInvalidateMoney()
  return useMutation({
    mutationFn: (id: number) => apiClient.delete(`/payment/${id}`),
    onSuccess: invalidate,
  })
}
