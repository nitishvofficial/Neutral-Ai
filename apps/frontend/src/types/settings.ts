export type ThemeDensity = 'comfortable' | 'compact'
export type AccentPreference = 'navy' | 'blue' | 'slate'
export type DateFormatOption = 'DD MMM YYYY' | 'YYYY-MM-DD' | 'MM/DD/YYYY'
export type CurrencyDisplayOption = 'INR (₹)' | 'USD ($)' | 'EUR (€)'

export interface UserProfileSettings {
  fullName: string
  email: string
  phone: string
  employeeId: string
  jobTitle: string
  location: string
  department: string
  costCenter: string
  reportingManager: string
  approvalTier: string
}

export interface NotificationSettings {
  approvalRequests: boolean
  inventoryShortages: boolean
  sapSyncAlerts: boolean
  weeklyDigest: boolean
  aiPolicyUpdates: boolean
}

export interface ApplicationSettings {
  defaultLandingPage: string
  dateFormat: DateFormatOption
  currencyDisplay: CurrencyDisplayOption
  autoRefreshInterval: string
  confirmBeforeApproval: boolean
}

export interface AppearanceSettings {
  themeMode: 'light'
  density: ThemeDensity
  accent: AccentPreference
  sidebarCollapsedByDefault: boolean
  showDemoBadges: boolean
}

export interface SettingsState {
  profile: UserProfileSettings
  notifications: NotificationSettings
  application: ApplicationSettings
  appearance: AppearanceSettings
}
