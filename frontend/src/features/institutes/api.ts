import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { apiClient } from '../../shared/utils/apiClient'
import { API_ENDPOINTS } from '../../shared/constants/api'
import type { TaskSummary } from '../../shared/types/task'
import type {
  Institute,
  InstituteFilters,
  InstituteInput,
  InstituteListResponse,
} from '../../shared/types/institute'

const BASE = API_ENDPOINTS.INSTITUTES.BASE

export const instituteKeys = {
  all: ['institutes'] as const,
  list: (filters: InstituteFilters) => ['institutes', 'list', filters] as const,
  summary: (id: number) => ['institutes', 'summary', id] as const,
  detail: (id: number) => ['institutes', 'detail', id] as const,
}

export function useInstitutes(filters: InstituteFilters, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: instituteKeys.list(filters),
    queryFn: () => apiClient.get<InstituteListResponse>(BASE, filters),
    placeholderData: keepPreviousData,
    ...options,
  })
}

export function useInstitute(id: number) {
  return useQuery({
    queryKey: instituteKeys.detail(id),
    queryFn: () => apiClient.get<Institute>(`${BASE}/${id}`),
    enabled: Number.isFinite(id),
  })
}

export function useSaveInstitute() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: Partial<InstituteInput> }) =>
      id ? apiClient.put<Institute>(`${BASE}/${id}`, data) : apiClient.post<Institute>(BASE, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: instituteKeys.all })
      qc.invalidateQueries({ queryKey: ['clients'] }) // clients embed the institute name
    },
  })
}

export function useDeleteInstitute() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => apiClient.delete(`${BASE}/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: instituteKeys.all })
      qc.invalidateQueries({ queryKey: ['clients'] })
    },
  })
}

export function useInstituteSummary(id: number) {
  return useQuery({
    queryKey: instituteKeys.summary(id),
    queryFn: () => apiClient.get<TaskSummary>(`${BASE}/${id}/summary`),
    enabled: Number.isFinite(id),
  })
}
