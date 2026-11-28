import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../shared/utils/apiClient'
import { API_ENDPOINTS } from '../../shared/constants/api'
import type { Role } from '../../shared/types/enums'

export interface AppUser {
  id: number
  name: string
  username: string
  email?: string | null
  phoneNumber?: string | null
  role: Role
}

export interface NewUser {
  name: string
  username: string
  password: string
  email?: string
  phoneNumber?: string
  role: Role
}

const BASE = API_ENDPOINTS.USERS.BASE
const KEY = ['users'] as const

export function useUsers(enabled = true) {
  return useQuery({ queryKey: KEY, queryFn: () => apiClient.get<AppUser[]>(BASE), enabled })
}

export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: NewUser) => apiClient.post<AppUser>(BASE, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useUpdateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Pick<AppUser, 'name' | 'email' | 'phoneNumber' | 'role'>> }) =>
      apiClient.put<AppUser>(`${BASE}/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: ({ id, newPassword }: { id: number; newPassword: string }) =>
      apiClient.put(`${BASE}/${id}/reset-password`, { newPassword }),
  })
}

export function useDeleteUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => apiClient.delete(`${BASE}/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

/** The signed-in user changes their own password. */
export function useChangeOwnPassword() {
  return useMutation({
    mutationFn: ({ id, currentPassword, newPassword }: { id: number; currentPassword: string; newPassword: string }) =>
      apiClient.put(`${BASE}/${id}/password`, { currentPassword, newPassword }),
  })
}
