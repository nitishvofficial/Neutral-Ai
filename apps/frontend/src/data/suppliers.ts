import type { SupplierQuote } from '../types/supplier'

export const SOURCING_SCENARIO = {
  requestId: 'PR-2026-0148',
  materialId: 'MAT-1001',
  materialName: 'Business Laptop',
  department: 'IT Operations',
  plantLocation: 'HQ Campus — Bengaluru',
  totalRequested: 100,
  availableInventory: 20,
  quantityToSource: 80,
} as const

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

/**
 * Demonstration supplier quotations for 80 Business Laptops (shortfall from PR-2026-0148).
 */
export const SUPPLIER_QUOTES: ReadonlyArray<SupplierQuote> = [
  {
    id: 'sup-a',
    code: 'Supplier A',
    name: 'Vertex Tech Systems',
    location: 'Bengaluru, KA',
    unitPrice: 55_000,
    quantity: 80,
    totalPrice: 4_400_000,
    deliveryDays: 15,
    warrantyYears: 2,
    warrantyDetails: '2-year standard carry-in & remote support',
    rating: 4.4,
    onTimeRate: 93,
    paymentTerms: 'Net 30',
    supportSla: 'Next business day (remote)',
    complianceStatus: 'Verified',
    highlights: [
      'Balanced pricing & mid-range delivery',
      'Established regional distributor',
      'Standard 2-year hardware warranty',
    ],
  },
  {
    id: 'sup-b',
    code: 'Supplier B',
    name: 'Apex Enterprise Computing',
    location: 'Pune, MH',
    unitPrice: 52_000,
    quantity: 80,
    totalPrice: 4_160_000,
    deliveryDays: 25,
    warrantyYears: 3,
    warrantyDetails: '3-year comprehensive on-site OEM warranty',
    rating: 4.7,
    onTimeRate: 91,
    paymentTerms: 'Net 45',
    supportSla: '24/7 enterprise desk + on-site',
    complianceStatus: 'Preferred',
    highlights: [
      'Lowest total cost (saves ₹4,80,000 vs C)',
      'Extended 3-year on-site warranty',
      'Favorable Net 45 payment terms',
    ],
    isLowestPrice: true,
    isDemoRecommended: true,
  },
  {
    id: 'sup-c',
    code: 'Supplier C',
    name: 'Horizon Digital Solutions',
    location: 'Hyderabad, TS',
    unitPrice: 58_000,
    quantity: 80,
    totalPrice: 4_640_000,
    deliveryDays: 10,
    warrantyYears: 3,
    warrantyDetails: '3-year priority on-site swap warranty',
    rating: 4.6,
    onTimeRate: 98,
    paymentTerms: 'Net 30',
    supportSla: '4-hour priority response SLA',
    complianceStatus: 'Preferred',
    highlights: [
      'Fastest delivery (15 days ahead of B)',
      'Highest on-time fulfillment rate (98%)',
      'Priority 3-year swap warranty included',
    ],
    isFastestDelivery: true,
  },
]

export const DEMO_AI_RECOMMENDATION = {
  recommendedSupplierId: 'sup-b',
  summary:
    'Supplier B (Apex Enterprise Computing) offers the strongest overall value for 80 Business Laptops at ₹41,60,000 total — saving ₹2,40,000 (5.5%) vs. Supplier A and ₹4,80,000 (10.3%) vs. Supplier C — while including a 3-year on-site warranty and Net 45 payment terms.',
  alternativeNote:
    'If the onboarding cohort requires delivery inside 15 days and cannot accommodate a 25-day lead time, Supplier C (Horizon Digital Solutions) is the recommended fast-track alternative at ₹46,40,000 with 10-day delivery and 98% on-time fulfillment.',
  criteria: [
    { label: 'Total Cost Savings', value: '₹4,80,000 vs. highest quote' },
    { label: 'Warranty Coverage', value: '3 years on-site OEM' },
    { label: 'Lead Time Trade-off', value: '25 days (15 days slower than C)' },
    { label: 'Payment Terms', value: 'Net 45 (best cash flow)' },
  ],
} as const
