import type { LucideIcon } from 'lucide-react'

export type NavSectionId =
  | 'overview'
  | 'sourcing'
  | 'governance'
  | 'system'

export interface NavItem {
  id: string
  label: string
  path: string
  icon: LucideIcon
  section: NavSectionId
  description: string
  eyebrow: string
}

export interface NavSection {
  id: NavSectionId
  label: string
}
