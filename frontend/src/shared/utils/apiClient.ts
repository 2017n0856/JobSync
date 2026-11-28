import { tokenManager } from './tokenManager'
import { formatQueryParams } from './queryParams'
import { API_BASE_URL } from '../constants/api'
import { useAuthStore } from '../../app/store/authStore'

/** Error thrown for any non-2xx response. Mirrors the backend error shape. */
export class ApiError extends Error {
  status: number
  errors?: string[]

  constructor(status: number, message: string, errors?: string[]) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

function redirectToLogin() {
  useAuthStore.getState().logout()
  const path = window.location.pathname + window.location.search
  if (!window.location.pathname.startsWith('/login')) {
    window.location.href = `/login?redirect=${encodeURIComponent(path)}`
  }
}

class ApiClient {
  constructor(private baseURL: string) {}

  private async request<T>(
    method: string,
    endpoint: string,
    { params, body }: { params?: Record<string, unknown>; body?: unknown } = {},
  ): Promise<T> {
    let url = `${this.baseURL}${endpoint}`
    if (params) {
      const query = new URLSearchParams(
        Object.entries(formatQueryParams(params)).map(([k, v]) => [k, String(v)]),
      ).toString()
      if (query) url += `?${query}`
    }

    const token = tokenManager.getToken()
    let response: Response
    try {
      response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      throw new ApiError(0, 'Cannot reach the server. Is the backend running?')
    }

    if (response.status === 401 && !endpoint.startsWith('/auth/')) {
      redirectToLogin()
    }

    if (!response.ok) {
      const data = await response.json().catch(() => ({}))
      throw new ApiError(
        response.status,
        data.message || `Request failed (${response.status})`,
        data.errors,
      )
    }

    if (response.status === 204) return undefined as T
    const text = await response.text()
    return (text ? JSON.parse(text) : undefined) as T
  }

  get<T = unknown>(endpoint: string, params?: object) {
    return this.request<T>('GET', endpoint, { params: params as Record<string, unknown> })
  }

  post<T = unknown>(endpoint: string, body?: unknown) {
    return this.request<T>('POST', endpoint, { body })
  }

  put<T = unknown>(endpoint: string, body?: unknown) {
    return this.request<T>('PUT', endpoint, { body })
  }

  delete<T = void>(endpoint: string) {
    return this.request<T>('DELETE', endpoint)
  }

  /** Download a file (e.g. CSV export) with the auth header, then save it. */
  async download(endpoint: string, params: object, fallbackName: string) {
    const query = new URLSearchParams(
      Object.entries(formatQueryParams(params as Record<string, unknown>)).map(([k, v]) => [k, String(v)]),
    ).toString()
    const token = tokenManager.getToken()
    const res = await fetch(`${this.baseURL}${endpoint}${query ? `?${query}` : ''}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (res.status === 401) redirectToLogin()
    if (!res.ok) throw new ApiError(res.status, `Download failed (${res.status})`)
    const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? fallbackName
    const url = URL.createObjectURL(await res.blob())
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
  }
}

export const apiClient = new ApiClient(API_BASE_URL)

/** Human-readable message for any error thrown by the API client. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return 'You do not have permission to do this.'
    if (error.errors?.length) return error.errors.join('\n')
    return error.message
  }
  return error instanceof Error ? error.message : 'Something went wrong'
}
