import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { apiClient } from '../../shared/utils/apiClient'
import { API_ENDPOINTS } from '../../shared/constants/api'
import type { TaskSummary } from '../../shared/types/task'
import type {
  Client,
  ClientCredentials,
  ClientFilters,
  ClientInput,
  ClientListResponse,
} from '../../shared/types/client'

const BASE = API_ENDPOINTS.CLIENTS.BASE

export const clientKeys = {
  all: ['clients'] as const,
  list: (filters: ClientFilters) => ['clients', 'list', filters] as const,
  summary: (id: number) => ['clients', 'summary', id] as const,
  detail: (id: number) => ['clients', 'detail', id] as const,
  credentials: (id: number) => ['clients', 'credentials', id] as const,
}

export function useClients(filters: ClientFilters, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: clientKeys.list(filters),
    queryFn: () => apiClient.get<ClientListResponse>(BASE, filters),
    placeholderData: keepPreviousData,
    ...options,
  })
}

export function useClient(id: number) {
  return useQuery({
    queryKey: clientKeys.detail(id),
    queryFn: () => apiClient.get<Client>(`${BASE}/${id}`),
    enabled: Number.isFinite(id),
  })
}

export function useClientCredentials(id: number, enabled: boolean) {
  return useQuery({
    queryKey: clientKeys.credentials(id),
    queryFn: () => apiClient.get<ClientCredentials>(`${BASE}/${id}/credentials`),
    enabled,
    staleTime: 0,
    gcTime: 0, // don't keep secrets in the cache
  })
}

export function useSaveClient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: Partial<ClientInput> }) =>
      id ? apiClient.put<Client>(`${BASE}/${id}`, data) : apiClient.post<Client>(BASE, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: clientKeys.all }),
  })
}

export function useDeleteClient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => apiClient.delete(`${BASE}/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: clientKeys.all }),
  })
}

export function useClientSummary(id: number) {
  return useQuery({
    queryKey: clientKeys.summary(id),
    queryFn: () => apiClient.get<TaskSummary>(`${BASE}/${id}/summary`),
    enabled: Number.isFinite(id),
  })
}
