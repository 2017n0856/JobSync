const API_ORIGIN = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
const API_PREFIX = import.meta.env.VITE_API_PREFIX ?? '/api/v1'

export const API_BASE_URL = `${API_ORIGIN.replace(/\/$/, '')}${API_PREFIX}`

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
  },
  USERS: {
    BASE: '/user',
  },
  CLIENTS: {
    BASE: '/client',
  },
  WORKERS: {
    BASE: '/worker',
  },
  TASKS: {
    BASE: '/task',
  },
  INSTITUTES: {
    BASE: '/institute',
  },
  SETTINGS: '/settings',
  DASHBOARD: '/dashboard',
} as const

export const getApiUrl = (endpoint: string): string => `${API_BASE_URL}${endpoint}`
