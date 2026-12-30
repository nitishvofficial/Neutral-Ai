import { createContext, useContext } from 'react'
import type { SupplierQuote, SupplierSelectionRecord } from '../types/supplier'

export interface SupplierSelectionContextValue {
  selection: SupplierSelectionRecord | null
  selectSupplier: (supplier: SupplierQuote) => void
  clearSelection: () => void
}

export const SupplierSelectionContext =
  createContext<SupplierSelectionContextValue | null>(null)

/**
 * Shared hook to read or update the selected supplier across Neutral AI pages.
 */
export function useSupplierSelection(): SupplierSelectionContextValue {
  const context = useContext(SupplierSelectionContext)
  if (!context) {
    throw new Error(
      'useSupplierSelection must be used inside a SupplierSelectionProvider.',
    )
  }
  return context
}
