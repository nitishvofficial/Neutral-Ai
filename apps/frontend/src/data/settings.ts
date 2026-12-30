import type { SelectOption } from '../types/common'
import type { SettingsState } from '../types/settings'

export const DEFAULT_SETTINGS_STATE: SettingsState = {
  profile: {
    fullName: 'Alex Morgan',
    email: 'alex.morgan@neutral-ai.example',
    phone: '+91 98450 11204',
    employeeId: 'EMP-1042',
    jobTitle: 'Procurement Lead',
    location: 'HQ Campus — Bengaluru',
    department: 'IT & Enterprise Sourcing',
    costCenter: 'CC-1104 (Global Sourcing)',
    reportingManager: 'Sarah Jenkins (VP Operations)',
    approvalTier: 'Tier 2 · Up to ₹25,00,000',
  },
  notifications: {
    approvalRequests: true,
    inventoryShortages: true,
    sapSyncAlerts: true,
    weeklyDigest: false,
    aiPolicyUpdates: true,
  },
  application: {
    defaultLandingPage: '/',
    dateFormat: 'DD MMM YYYY',
    currencyDisplay: 'INR (₹)',
    autoRefreshInterval: '5m',
    confirmBeforeApproval: true,
  },
  appearance: {
    themeMode: 'light',
    density: 'comfortable',
    accent: 'navy',
    sidebarCollapsedByDefault: false,
    showDemoBadges: true,
  },
}

export const LANDING_PAGE_OPTIONS: ReadonlyArray<SelectOption> = [
  { label: 'Dashboard', value: '/' },
  { label: 'Procurement Requests', value: '/procurement-requests' },
  { label: 'Inventory Management', value: '/inventory-management' },
  { label: 'Supplier Comparison', value: '/supplier-comparison' },
  { label: 'Approval Workflow', value: '/approval-workflow' },
]

export const DATE_FORMAT_OPTIONS: ReadonlyArray<SelectOption> = [
  { label: '30 Dec 2026 (DD MMM YYYY)', value: 'DD MMM YYYY' },
  { label: '2026-12-30 (YYYY-MM-DD)', value: 'YYYY-MM-DD' },
  { label: '12/30/2026 (MM/DD/YYYY)', value: 'MM/DD/YYYY' },
]

export const CURRENCY_DISPLAY_OPTIONS: ReadonlyArray<SelectOption> = [
  { label: 'INR (₹) — Indian Rupee', value: 'INR (₹)' },
  { label: 'USD ($) — US Dollar', value: 'USD ($)' },
  { label: 'EUR (€) — Euro', value: 'EUR (€)' },
]

export const REFRESH_INTERVAL_OPTIONS: ReadonlyArray<SelectOption> = [
  { label: 'Manual only', value: 'manual' },
  { label: 'Every 5 minutes', value: '5m' },
  { label: 'Every 15 minutes', value: '15m' },
  { label: 'Every 30 minutes', value: '30m' },
]
