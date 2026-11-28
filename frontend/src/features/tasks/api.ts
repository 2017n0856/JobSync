import { useMutation, useQuery, useQueryClient, keepPreviousData, QueryClient } from '@tanstack/react-query'
import { apiClient } from '../../shared/utils/apiClient'
import { API_ENDPOINTS } from '../../shared/constants/api'
import type { Task, TaskFilters, TaskInput, TaskListResponse } from '../../shared/types/task'

const BASE = API_ENDPOINTS.TASKS.BASE

export const taskKeys = {
  all: ['tasks'] as const,
  list: (filters: TaskFilters) => ['tasks', 'list', filters] as const,
  detail: (id: number) => ['tasks', 'detail', id] as const,
}

/** Tasks feed into client/worker/institute summaries and lists (e.g. "owes money"). */
function invalidateTaskViews(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: taskKeys.all })
  qc.invalidateQueries({ queryKey: ['clients'] })
  qc.invalidateQueries({ queryKey: ['workers'] })
  qc.invalidateQueries({ queryKey: ['institutes', 'summary'] })
}

export function useTasks(filters: TaskFilters, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: taskKeys.list(filters),
    queryFn: () => apiClient.get<TaskListResponse>(BASE, filters),
    placeholderData: keepPreviousData,
    ...options,
  })
}

export function useTask(id: number) {
  return useQuery({
    queryKey: taskKeys.detail(id),
    queryFn: () => apiClient.get<Task>(`${BASE}/${id}`),
    enabled: Number.isFinite(id),
  })
}

export function useSaveTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: Partial<TaskInput> }) =>
      id ? apiClient.put<Task>(`${BASE}/${id}`, data) : apiClient.post<Task>(BASE, data),
    onSuccess: (task) => {
      qc.setQueryData(taskKeys.detail(task.id), task)
      invalidateTaskViews(qc)
    },
  })
}

export function useDeleteTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => apiClient.delete(`${BASE}/${id}`),
    onSuccess: () => invalidateTaskViews(qc),
  })
}
