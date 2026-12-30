export interface SupplierQuote {
  id: string
  code: 'Supplier A' | 'Supplier B' | 'Supplier C'
  name: string
  location: string
  unitPrice: number
  quantity: number
  totalPrice: number
  deliveryDays: number
  warrantyYears: number
  warrantyDetails: string
  rating: number
  onTimeRate: number
  paymentTerms: string
  supportSla: string
  complianceStatus: 'Verified' | 'Preferred'
  highlights: ReadonlyArray<string>
  isLowestPrice?: boolean
  isFastestDelivery?: boolean
  isDemoRecommended?: boolean
}

export interface SupplierSelectionRecord {
  requestId: string
  materialName: string
  quantity: number
  supplier: SupplierQuote
  selectedAt: string
}
