import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { apiClient } from '../../shared/utils/apiClient'
import { API_ENDPOINTS } from '../../shared/constants/api'
import type { TaskSummary } from '../../shared/types/task'
import type { Worker, WorkerFilters, WorkerInput, WorkerListResponse } from '../../shared/types/worker'

const BASE = API_ENDPOINTS.WORKERS.BASE

export const workerKeys = {
  all: ['workers'] as const,
  list: (filters: WorkerFilters) => ['workers', 'list', filters] as const,
  summary: (id: number) => ['workers', 'summary', id] as const,
  detail: (id: number) => ['workers', 'detail', id] as const,
  bankDetails: (id: number) => ['workers', 'bank-details', id] as const,
}

export function useWorkers(filters: WorkerFilters, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: workerKeys.list(filters),
    queryFn: () => apiClient.get<WorkerListResponse>(BASE, filters),
    placeholderData: keepPreviousData,
    ...options,
  })
}

export function useWorker(id: number) {
  return useQuery({
    queryKey: workerKeys.detail(id),
    queryFn: () => apiClient.get<Worker>(`${BASE}/${id}`),
    enabled: Number.isFinite(id),
  })
}

export function useWorkerBankDetails(id: number, enabled: boolean) {
  return useQuery({
    queryKey: workerKeys.bankDetails(id),
    queryFn: () => apiClient.get<{ bankDetails?: string }>(`${BASE}/${id}/bank-details`),
    enabled,
    staleTime: 0,
    gcTime: 0,
  })
}

export function useSaveWorker() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: Partial<WorkerInput> }) =>
      id ? apiClient.put<Worker>(`${BASE}/${id}`, data) : apiClient.post<Worker>(BASE, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: workerKeys.all }),
  })
}

export function useDeleteWorker() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => apiClient.delete(`${BASE}/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: workerKeys.all }),
  })
}

export function useWorkerSummary(id: number) {
  return useQuery({
    queryKey: workerKeys.summary(id),
    queryFn: () => apiClient.get<TaskSummary>(`${BASE}/${id}/summary`),
    enabled: Number.isFinite(id),
  })
}
