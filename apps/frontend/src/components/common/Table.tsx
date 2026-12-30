import type { ReactNode } from 'react'
import { cn } from './cn'
import { EmptyState } from './EmptyState'
import { LoadingState } from './LoadingState'

export type TableAlign = 'left' | 'center' | 'right'

export interface TableColumn<T> {
  key: string
  header: ReactNode
  render?: (row: T, index: number) => ReactNode
  accessor?: keyof T
  align?: TableAlign
  width?: string
  headerClassName?: string
  cellClassName?: string
}

export interface TableProps<T> {
  columns: ReadonlyArray<TableColumn<T>>
  data: ReadonlyArray<T>
  getRowKey: (row: T, index: number) => string | number
  isLoading?: boolean
  loadingMessage?: string
  emptyState?: ReactNode
  emptyTitle?: string
  emptyDescription?: string
  onRowClick?: (row: T, index: number) => void
  striped?: boolean
  compact?: boolean
  caption?: string
  className?: string
}

const alignClasses: Record<TableAlign, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
}

export function Table<T>({
  columns,
  data,
  getRowKey,
  isLoading = false,
  loadingMessage = 'Loading records...',
  emptyState,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items matching your current criteria.',
  onRowClick,
  striped = false,
  compact = false,
  caption,
  className,
}: TableProps<T>) {
  const cellPadding = compact ? 'px-4 py-2.5' : 'px-4 py-3.5'
  const headerPadding = compact ? 'px-4 py-2.5' : 'px-4 py-3'

  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface shadow-[var(--shadow-card)]',
        className,
      )}
    >
      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="border-b border-border bg-surface-subtle">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  style={column.width ? { width: column.width } : undefined}
                  className={cn(
                    headerPadding,
                    'text-[11px] font-semibold tracking-wider text-ink-muted uppercase whitespace-nowrap',
                    alignClasses[column.align ?? 'left'],
                    column.headerClassName,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} className="p-0">
                  <LoadingState
                    title={loadingMessage}
                    className="min-h-[180px]"
                  />
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-4">
                  {emptyState ?? (
                    <EmptyState
                      title={emptyTitle}
                      description={emptyDescription}
                      compact
                      bordered={false}
                    />
                  )}
                </td>
              </tr>
            ) : (
              data.map((row, rowIndex) => {
                const key = getRowKey(row, rowIndex)
                const isClickable = Boolean(onRowClick)

                return (
                  <tr
                    key={key}
                    onClick={
                      onRowClick ? () => onRowClick(row, rowIndex) : undefined
                    }
                    className={cn(
                      'transition-colors duration-100',
                      striped && rowIndex % 2 === 1 && 'bg-surface-subtle/60',
                      isClickable
                        ? 'cursor-pointer hover:bg-navy-50/60'
                        : 'hover:bg-surface-subtle',
                    )}
                  >
                    {columns.map((column) => {
                      const rawValue = column.accessor
                        ? row[column.accessor]
                        : undefined
                      const content = column.render
                        ? column.render(row, rowIndex)
                        : (rawValue as ReactNode)

                      return (
                        <td
                          key={column.key}
                          className={cn(
                            cellPadding,
                            'align-middle text-ink-secondary',
                            alignClasses[column.align ?? 'left'],
                            column.cellClassName,
                          )}
                        >
                          {content ?? (
                            <span className="text-ink-subtle">—</span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
