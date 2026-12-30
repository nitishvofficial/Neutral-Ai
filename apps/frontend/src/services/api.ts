import axios, { AxiosError, type AxiosInstance } from 'axios'
import type { ApiErrorShape } from '../types/common'

const AUTH_TOKEN_STORAGE_KEY = 'neutral-ai.auth-token'

export function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim()
  if (!configured) return '/api/v1'

  const stripped = configured.replace(/\/+$/, '')
  return stripped.endsWith('/api/v1') ? stripped : `${stripped}/api/v1`
}

export function getStoredAuthToken(): string {
  try {
    return (
      window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) ||
      'dev-employee-token'
    )
  } catch {
    return 'dev-employee-token'
  }
}

export function setStoredAuthToken(token: string): void {
  try {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token)
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 20_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = getStoredAuthToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(normalizeApiError(error)),
)

export function normalizeApiError(error: unknown): ApiErrorShape {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{
      detail?: string | Array<{ msg?: string; loc?: Array<string | number> }>
      message?: string
      code?: string
    }>
    const status = axiosError.response?.status
    const data = axiosError.response?.data

    let message =
      data?.message ||
      axiosError.message ||
      'Unable to reach the procurement backend.'

    if (typeof data?.detail === 'string' && data.detail.trim()) {
      message = data.detail
    } else if (Array.isArray(data?.detail) && data.detail.length > 0) {
      message = data.detail
        .map((item) => {
          const field = item.loc?.slice(1).join('.')
          return field ? `${field}: ${item.msg}` : item.msg
        })
        .filter(Boolean)
        .join('; ')
    }

    if (!axiosError.response) {
      message =
        'Backend API is unreachable. Ensure the FastAPI server is running on port 8000.'
    }

    return {
      message,
      code: data?.code ?? axiosError.code,
      status,
    }
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  ) {
    return error as ApiErrorShape
  }

  return { message: 'An unexpected error occurred.' }
}
