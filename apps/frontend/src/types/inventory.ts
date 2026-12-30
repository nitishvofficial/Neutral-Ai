export type StockStatus = 'In Stock' | 'Low Stock' | 'Shortage'

export interface StockMovement {
  id: string
  date: string
  type: 'Inbound' | 'Allocation' | 'Adjustment'
  quantity: string
  reference: string
  note: string
}

export interface InventoryItem {
  id: string
  materialName: string
  category: string
  plant: string
  storageBin: string
  unit: string
  availableQty: number
  requestedQty: number
  shortageQty: number
  reorderPoint: number
  status: StockStatus
  lastUpdated: string
  description: string
  recentMovements: ReadonlyArray<StockMovement>
}
