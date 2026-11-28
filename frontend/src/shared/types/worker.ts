import { Country, Currency } from './enums'

export interface Worker {
  id: number
  name: string
  country?: Country | null
  phoneNumber?: string | null
  email?: string | null
  currency?: Currency | null
  qualification?: string | null
  domains: string[]
  specialties: string[]
  isSelf: boolean
  hasBankDetails: boolean
  isActive: boolean
  metadata?: Record<string, unknown> | null
  createdAt: string
  updatedAt: string
}

export interface WorkerListResponse {
  workers: Worker[]
  total: number
  page: number
  limit: number
}

export interface WorkerFilters {
  name?: string
  country?: string
  specialty?: string
  domain?: string
  qualification?: string
  hasUnpaid?: 'true' | 'false'
  active?: 'true' | 'false' | 'all'
  page?: number
  limit?: number
}

export interface WorkerInput {
  name: string
  country?: Country | null
  phoneNumber?: string | null
  email?: string | null
  currency?: Currency | null
  qualification?: string | null
  domains?: string[]
  specialties?: string[]
  bankDetails?: string | null
  isSelf?: boolean
  isActive?: boolean
  metadata?: Record<string, unknown>
}

export { Country, Currency }
