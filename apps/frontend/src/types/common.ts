export type StatusVariant =
  | 'neutral'
  | 'navy'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'

export type ControlSize = 'sm' | 'md' | 'lg'

export type SortDirection = 'asc' | 'desc'

export interface SelectOption<T extends string = string> {
  label: string
  value: T
  disabled?: boolean
}

export interface ApiResponse<T> {
  data: T
  message?: string
  success: boolean
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface ApiErrorShape {
  message: string
  code?: string
  status?: number
  details?: Record<string, string[]>
}
