import { Country, Currency } from './enums'

export interface Client {
  id: number
  name: string
  country?: Country | null
  phoneNumber?: string | null
  email?: string | null
  currency?: Currency | null
  instituteId?: number | null
  institute?: { id: number; name: string } | null
  portalUrl?: string | null
  hasPortalCredentials: boolean
  isActive: boolean
  metadata?: Record<string, unknown> | null
  createdAt: string
  updatedAt: string
}

export interface ClientCredentials {
  portalUsername?: string
  portalPassword?: string
  portalUrl?: string
}

export interface ClientListResponse {
  clients: Client[]
  total: number
  page: number
  limit: number
}

export type ActiveFilter = 'true' | 'false' | 'all'

export interface ClientFilters {
  name?: string
  country?: string
  instituteId?: number
  instituteName?: string
  hasPendingPayment?: 'true' | 'false'
  active?: ActiveFilter
  page?: number
  limit?: number
}

export interface ClientInput {
  name: string
  country?: Country | null
  phoneNumber?: string | null
  email?: string | null
  currency?: Currency | null
  instituteId?: number | null
  portalUsername?: string | null
  portalPassword?: string | null
  portalUrl?: string | null
  isActive?: boolean
  metadata?: Record<string, unknown>
}

export { Country, Currency }
