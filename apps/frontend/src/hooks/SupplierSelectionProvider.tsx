import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { SOURCING_SCENARIO } from '../data/suppliers'
import type { SupplierQuote, SupplierSelectionRecord } from '../types/supplier'
import { SupplierSelectionContext } from './useSupplierSelection'

const STORAGE_KEY = 'neutral-ai.selected-supplier'

function loadInitialSelection(): SupplierSelectionRecord | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as SupplierSelectionRecord
  } catch {
    return null
  }
}

export interface SupplierSelectionProviderProps {
  children: ReactNode
}

export function SupplierSelectionProvider({
  children,
}: SupplierSelectionProviderProps) {
  const [selection, setSelection] = useState<SupplierSelectionRecord | null>(
    loadInitialSelection,
  )

  const selectSupplier = useCallback((supplier: SupplierQuote) => {
    const record: SupplierSelectionRecord = {
      requestId: SOURCING_SCENARIO.requestId,
      materialName: SOURCING_SCENARIO.materialName,
      quantity: supplier.quantity,
      supplier,
      selectedAt: new Date().toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
    }
    setSelection(record)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record))
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
  }, [])

  const clearSelection = useCallback(() => {
    setSelection(null)
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore storage errors.
    }
  }, [])

  const value = useMemo(
    () => ({ selection, selectSupplier, clearSelection }),
    [selection, selectSupplier, clearSelection],
  )

  return (
    <SupplierSelectionContext.Provider value={value}>
      {children}
    </SupplierSelectionContext.Provider>
  )
}
