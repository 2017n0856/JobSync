import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../shared/utils/apiClient'
import { API_ENDPOINTS } from '../../shared/constants/api'
import type { Task } from '../../shared/types/task'
import type { MonthlyPoint } from './components/MonthlyChart'

export interface Dashboard {
  cards: {
    dueThisWeek: number
    overdue: number
    unassigned: number
    receivablePkr: number
    payablePkr: number
  }
  upcoming: Task[]
  monthly: MonthlyPoint[]
}

export function useDashboard() {
  return useQuery({
    // under 'tasks' so any task change refreshes it
    queryKey: ['tasks', 'dashboard'],
    queryFn: () => apiClient.get<Dashboard>(API_ENDPOINTS.DASHBOARD),
  })
}
