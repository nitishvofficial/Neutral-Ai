import {
  Boxes,
  Database,
  FileText,
  GitPullRequest,
  LayoutDashboard,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import type { NavItem, NavSection } from '../types/navigation'

export const NAV_SECTIONS: ReadonlyArray<NavSection> = [
  { id: 'overview', label: 'Overview' },
  { id: 'sourcing', label: 'Sourcing & Procurement' },
  { id: 'governance', label: 'Governance & ERP' },
  { id: 'system', label: 'System' },
]

export const NAV_ITEMS: ReadonlyArray<NavItem> = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
    section: 'overview',
    eyebrow: 'Overview',
    description:
      'Executive view of enterprise sourcing activity, spend KPIs, and pending procurement actions.',
  },
  {
    id: 'procurement-requests',
    label: 'Procurement Requests',
    path: '/procurement-requests',
    icon: FileText,
    section: 'sourcing',
    eyebrow: 'Sourcing & Procurement',
    description:
      'Create, track, and manage purchase requisitions across departments and cost centers.',
  },
  {
    id: 'inventory-management',
    label: 'Inventory Management',
    path: '/inventory-management',
    icon: Boxes,
    section: 'sourcing',
    eyebrow: 'Sourcing & Procurement',
    description:
      'Monitor stock levels, reorder thresholds, warehouse allocations, and material availability.',
  },
  {
    id: 'ai-policy-assistant',
    label: 'AI Policy Assistant',
    path: '/ai-policy-assistant',
    icon: Sparkles,
    section: 'sourcing',
    eyebrow: 'Sourcing & Procurement',
    description:
      'Query corporate procurement policies, compliance thresholds, and sourcing guidelines.',
  },
  {
    id: 'supplier-comparison',
    label: 'Supplier Comparison',
    path: '/supplier-comparison',
    icon: Scale,
    section: 'sourcing',
    eyebrow: 'Sourcing & Procurement',
    description:
      'Evaluate vendor quotes side by side on pricing, lead time, quality ratings, and risk.',
  },
  {
    id: 'approval-workflow',
    label: 'Approval Workflow',
    path: '/approval-workflow',
    icon: GitPullRequest,
    section: 'governance',
    eyebrow: 'Governance & ERP',
    description:
      'Review multi-stage procurement approvals, escalations, and budget authorizations.',
  },
  {
    id: 'sap-transactions',
    label: 'SAP Transactions',
    path: '/sap-transactions',
    icon: Database,
    section: 'governance',
    eyebrow: 'Governance & ERP',
    description:
      'Track ERP purchase order synchronization, posting statuses, and SAP document references.',
  },
  {
    id: 'audit-logs',
    label: 'Audit Logs',
    path: '/audit-logs',
    icon: ShieldCheck,
    section: 'governance',
    eyebrow: 'Governance & ERP',
    description:
      'Inspect chronological compliance events, user actions, and automated policy decisions.',
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    icon: Settings,
    section: 'system',
    eyebrow: 'System',
    description:
      'Manage workspace preferences, notification rules, access controls, and integration settings.',
  },
]

export function getNavItemByPath(pathname: string): NavItem {
  const exact = NAV_ITEMS.find((item) => item.path === pathname)
  if (exact) return exact

  const nested = NAV_ITEMS.find(
    (item) => item.path !== '/' && pathname.startsWith(`${item.path}/`),
  )
  return nested ?? NAV_ITEMS[0]
}
