import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../shared/utils/apiClient'
import { API_ENDPOINTS } from '../../shared/constants/api'
import { TaskType } from '../../shared/types/enums'

export interface Settings {
  taskTypes: string[]
  /** Fallback rates (PKR for 1 unit), used only when live rates can't be fetched */
  exchangeRates: Record<string, number>
}

export interface LiveRates {
  /** PKR for 1 unit of each currency */
  rates: Record<string, number>
  fetchedAt: string | null
  providerUpdatedAt: string | null
  error?: string
}

export interface SettingsUpdate {
  taskTypes?: string[]
  exchangeRates?: Record<string, number | null>
}

const KEY = ['settings'] as const

export function useSettings() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => apiClient.get<Settings>(API_ENDPOINTS.SETTINGS),
    staleTime: 5 * 60_000,
  })
}

/** Task types from Settings, falling back to the built-in list while loading. */
export function useTaskTypes(): string[] {
  const { data } = useSettings()
  return data?.taskTypes ?? Object.values(TaskType)
}

export function useSaveSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: SettingsUpdate) => apiClient.put<Settings>(API_ENDPOINTS.SETTINGS, data),
    onSuccess: (settings) => qc.setQueryData(KEY, settings),
  })
}

/** Today's live rates to PKR (what a new task would use). */
export function useLiveRates() {
  return useQuery({
    queryKey: ['settings', 'live-rates'],
    queryFn: () => apiClient.get<LiveRates>(`${API_ENDPOINTS.SETTINGS}/live-rates`),
    staleTime: 10 * 60_000,
  })
}
