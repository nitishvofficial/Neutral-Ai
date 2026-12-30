import axios, { AxiosError, type AxiosInstance } from 'axios'
import type { ApiErrorShape } from '../types/common'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || '/api'

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    return Promise.reject(normalizeApiError(error))
  },
)

export function normalizeApiError(error: unknown): ApiErrorShape {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{
      message?: string
      code?: string
      details?: Record<string, string[]>
    }>
    const status = axiosError.response?.status
    const payload = axiosError.response?.data

    return {
      message:
        payload?.message ||
        axiosError.message ||
        'An unexpected network error occurred.',
      code: payload?.code ?? axiosError.code,
      status,
      details: payload?.details,
    }
  }

  if (error instanceof Error) {
    return { message: error.message }
  }

  return { message: 'An unexpected error occurred.' }
}
