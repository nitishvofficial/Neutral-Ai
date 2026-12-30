import { useEffect, useState } from 'react'
import {
  Bell,
  Building2,
  Check,
  Info,
  Palette,
  RotateCcw,
  Save,
  Sliders,
  User,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  PageHeader,
  Select,
  Toast,
} from '../components/common'
import { cn } from '../components/common/cn'
import {
  CURRENCY_DISPLAY_OPTIONS,
  DATE_FORMAT_OPTIONS,
  DEFAULT_SETTINGS_STATE,
  LANDING_PAGE_OPTIONS,
  REFRESH_INTERVAL_OPTIONS,
} from '../data'
import type {
  AccentPreference,
  CurrencyDisplayOption,
  DateFormatOption,
  NotificationSettings,
  SettingsState,
  ThemeDensity,
} from '../types'

interface ToggleRowProps {
  id: string
  title: string
  description: string
  checked: boolean
  onChange: (next: boolean) => void
}

function ToggleRow({
  id,
  title,
  description,
  checked,
  onChange,
}: ToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div className="min-w-0 space-y-0.5">
        <label
          htmlFor={id}
          className="cursor-pointer text-sm font-medium text-ink-primary"
        >
          {title}
        </label>
        <p className="text-xs leading-relaxed text-ink-muted">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'focus-ring relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150',
          checked
            ? 'border-navy-800 bg-navy-800'
            : 'border-border-strong bg-surface-muted',
        )}
      >
        <span
          className={cn(
            'inline-block h-4.5 w-4.5 rounded-full bg-white shadow-[var(--shadow-xs)] transition-transform duration-150',
            checked ? 'translate-x-5.5' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  )
}

function cloneDefaultSettings(): SettingsState {
  return {
    profile: { ...DEFAULT_SETTINGS_STATE.profile },
    notifications: { ...DEFAULT_SETTINGS_STATE.notifications },
    application: { ...DEFAULT_SETTINGS_STATE.application },
    appearance: { ...DEFAULT_SETTINGS_STATE.appearance },
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'NA'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function SettingsPage() {
  const [settings, setSettings] = useState<SettingsState>(cloneDefaultSettings)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [saveToastVisible, setSaveToastVisible] = useState(false)

  useEffect(() => {
    if (!saveToastVisible) return
    const timer = window.setTimeout(() => setSaveToastVisible(false), 5000)
    return () => window.clearTimeout(timer)
  }, [saveToastVisible])

  const updateProfile = (
    field: keyof SettingsState['profile'],
    value: string,
  ) => {
    setSettings((prev) => ({
      ...prev,
      profile: { ...prev.profile, [field]: value },
    }))
    setHasUnsavedChanges(true)
  }

  const updateNotification = (
    field: keyof NotificationSettings,
    value: boolean,
  ) => {
    setSettings((prev) => ({
      ...prev,
      notifications: { ...prev.notifications, [field]: value },
    }))
    setHasUnsavedChanges(true)
  }

  const updateApplication = <K extends keyof SettingsState['application']>(
    field: K,
    value: SettingsState['application'][K],
  ) => {
    setSettings((prev) => ({
      ...prev,
      application: { ...prev.application, [field]: value },
    }))
    setHasUnsavedChanges(true)
  }

  const updateAppearance = <K extends keyof SettingsState['appearance']>(
    field: K,
    value: SettingsState['appearance'][K],
  ) => {
    setSettings((prev) => ({
      ...prev,
      appearance: { ...prev.appearance, [field]: value },
    }))
    setHasUnsavedChanges(true)
  }

  const handleSave = () => {
    setHasUnsavedChanges(false)
    setSaveToastVisible(true)
  }

  const handleReset = () => {
    setSettings(cloneDefaultSettings())
    setHasUnsavedChanges(false)
    setSaveToastVisible(false)
  }

  const accentOptions: ReadonlyArray<{
    id: AccentPreference
    label: string
    swatchClass: string
  }> = [
    { id: 'navy', label: 'Enterprise Navy', swatchClass: 'bg-navy-800' },
    { id: 'blue', label: 'Cobalt Blue', swatchClass: 'bg-accent-600' },
    { id: 'slate', label: 'Graphite Slate', swatchClass: 'bg-ink-secondary' },
  ]

  const densityOptions: ReadonlyArray<{
    id: ThemeDensity
    label: string
    description: string
  }> = [
    {
      id: 'comfortable',
      label: 'Comfortable',
      description: 'Standard enterprise spacing',
    },
    {
      id: 'compact',
      label: 'Compact',
      description: 'Denser tables and cards',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        eyebrow="System"
        title="Settings"
        description="Manage profile details, department context, notification preferences, and workspace display options."
        divider={false}
        badge={
          <Badge variant={hasUnsavedChanges ? 'warning' : 'neutral'} size="sm">
            {hasUnsavedChanges ? 'Unsaved local changes' : 'Demo Profile'}
          </Badge>
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={handleReset}
            >
              Reset Defaults
            </Button>
            <Button
              variant="primary"
              size="md"
              leftIcon={<Save className="h-4 w-4" />}
              onClick={handleSave}
            >
              Save Preferences
            </Button>
          </>
        }
      />

      {/* Demo mode disclaimer */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-info-200 bg-info-50/70 px-4 py-3 text-xs text-info-800"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-info-700" />
        <p className="leading-relaxed">
          <span className="font-semibold">Frontend Demonstration:</span>{' '}
          Settings are managed locally in React state with sample profile
          data. No authentication service or user directory backend is
          connected.
        </p>
      </div>

      {/* Save confirmation toast */}
      {saveToastVisible && (
        <Toast
          variant="success"
          title="Settings saved locally"
          description="Your workspace preferences have been updated in local React state for this session."
          onDismiss={() => setSaveToastVisible(false)}
        />
      )}

      {/* 1. User Profile Overview */}
      <Card padding="md">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-lg font-semibold tracking-wide text-white shadow-[var(--shadow-card)] ring-4 ring-navy-50">
              {getInitials(settings.profile.fullName)}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-ink-primary">
                  {settings.profile.fullName || 'User Profile'}
                </h2>
                <Badge variant="navy" size="sm">
                  {settings.profile.employeeId}
                </Badge>
              </div>
              <p className="text-sm text-ink-secondary">
                {settings.profile.jobTitle} · {settings.profile.department}
              </p>
              <p className="text-xs text-ink-muted">
                {settings.profile.email} · {settings.profile.location}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-1 rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle px-4 py-2.5 sm:items-end">
            <span className="text-[10px] font-semibold tracking-wide text-ink-muted uppercase">
              Approval Authority
            </span>
            <span className="text-xs font-semibold text-navy-800">
              {settings.profile.approvalTier}
            </span>
          </div>
        </div>
      </Card>

      {/* Two-Column Settings Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left column: Personal + Department Information */}
        <div className="space-y-5 lg:col-span-7">
          {/* 2. Personal Information */}
          <Card padding="md">
            <CardHeader border>
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-navy-800" />
                <CardTitle>Personal Information</CardTitle>
              </div>
              <CardDescription>
                Contact details and role identity displayed across procurement
                workflows.
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={settings.profile.fullName}
                onChange={(event) =>
                  updateProfile('fullName', event.target.value)
                }
              />
              <Input
                label="Work Email"
                type="email"
                value={settings.profile.email}
                onChange={(event) => updateProfile('email', event.target.value)}
              />
              <Input
                label="Job Title"
                value={settings.profile.jobTitle}
                onChange={(event) =>
                  updateProfile('jobTitle', event.target.value)
                }
              />
              <Input
                label="Phone Number"
                value={settings.profile.phone}
                onChange={(event) => updateProfile('phone', event.target.value)}
              />
              <Input
                label="Employee ID"
                value={settings.profile.employeeId}
                disabled
                helperText="Managed by enterprise directory (demo)"
              />
              <Input
                label="Primary Location"
                value={settings.profile.location}
                onChange={(event) =>
                  updateProfile('location', event.target.value)
                }
              />
            </div>
          </Card>

          {/* 3. Department Information */}
          <Card padding="md">
            <CardHeader border>
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-navy-800" />
                <CardTitle>Department Information</CardTitle>
              </div>
              <CardDescription>
                Organizational unit, cost center, and approval hierarchy
                details.
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Department"
                value={settings.profile.department}
                onChange={(event) =>
                  updateProfile('department', event.target.value)
                }
              />
              <Input
                label="Default Cost Center"
                value={settings.profile.costCenter}
                onChange={(event) =>
                  updateProfile('costCenter', event.target.value)
                }
              />
              <Input
                label="Reporting Manager"
                value={settings.profile.reportingManager}
                onChange={(event) =>
                  updateProfile('reportingManager', event.target.value)
                }
              />
              <Input
                label="Approval Authority Tier"
                value={settings.profile.approvalTier}
                disabled
                helperText="Configured by Finance Governance"
              />
            </div>
          </Card>
        </div>

        {/* Right column: Notifications, Application, Appearance */}
        <div className="space-y-5 lg:col-span-5">
          {/* 4. Notification Preferences */}
          <Card padding="md">
            <CardHeader border>
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-navy-800" />
                <CardTitle>Notification Preferences</CardTitle>
              </div>
              <CardDescription>
                Choose which procurement alerts appear in your workspace.
              </CardDescription>
            </CardHeader>

            <div className="divide-y divide-border-subtle">
              <ToggleRow
                id="notif-approvals"
                title="Approval workflow alerts"
                description="Notify when Finance or Management sign-off is required."
                checked={settings.notifications.approvalRequests}
                onChange={(val) => updateNotification('approvalRequests', val)}
              />
              <ToggleRow
                id="notif-shortages"
                title="Inventory shortage warnings"
                description="Alert when requested materials exceed warehouse stock."
                checked={settings.notifications.inventoryShortages}
                onChange={(val) =>
                  updateNotification('inventoryShortages', val)
                }
              />
              <ToggleRow
                id="notif-sap"
                title="SAP transaction status updates"
                description="Surface mock ERP posting successes and error codes."
                checked={settings.notifications.sapSyncAlerts}
                onChange={(val) => updateNotification('sapSyncAlerts', val)}
              />
              <ToggleRow
                id="notif-policy"
                title="Policy compliance updates"
                description="Highlight revisions to corporate procurement thresholds."
                checked={settings.notifications.aiPolicyUpdates}
                onChange={(val) => updateNotification('aiPolicyUpdates', val)}
              />
              <ToggleRow
                id="notif-digest"
                title="Weekly spend summary digest"
                description="Receive a Monday summary of completed requisitions."
                checked={settings.notifications.weeklyDigest}
                onChange={(val) => updateNotification('weeklyDigest', val)}
              />
            </div>
          </Card>

          {/* 5. Application Preferences */}
          <Card padding="md">
            <CardHeader border>
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-navy-800" />
                <CardTitle>Application Preferences</CardTitle>
              </div>
              <CardDescription>
                Regional formatting, default route, and confirmation behavior.
              </CardDescription>
            </CardHeader>

            <div className="space-y-4">
              <Select
                label="Default Landing Page"
                options={LANDING_PAGE_OPTIONS}
                value={settings.application.defaultLandingPage}
                onChange={(event) =>
                  updateApplication('defaultLandingPage', event.target.value)
                }
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label="Date Format"
                  options={DATE_FORMAT_OPTIONS}
                  value={settings.application.dateFormat}
                  onChange={(event) =>
                    updateApplication(
                      'dateFormat',
                      event.target.value as DateFormatOption,
                    )
                  }
                />
                <Select
                  label="Currency Display"
                  options={CURRENCY_DISPLAY_OPTIONS}
                  value={settings.application.currencyDisplay}
                  onChange={(event) =>
                    updateApplication(
                      'currencyDisplay',
                      event.target.value as CurrencyDisplayOption,
                    )
                  }
                />
              </div>
              <Select
                label="Dashboard Auto-Refresh"
                options={REFRESH_INTERVAL_OPTIONS}
                value={settings.application.autoRefreshInterval}
                onChange={(event) =>
                  updateApplication('autoRefreshInterval', event.target.value)
                }
              />
              <div className="border-t border-border-subtle pt-3">
                <ToggleRow
                  id="app-confirm-approval"
                  title="Require confirmation dialog for approvals"
                  description="Prompt for confirmation before approving or rejecting requests."
                  checked={settings.application.confirmBeforeApproval}
                  onChange={(val) =>
                    updateApplication('confirmBeforeApproval', val)
                  }
                />
              </div>
            </div>
          </Card>

          {/* 6. Appearance Settings */}
          <Card padding="md">
            <CardHeader border>
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-navy-800" />
                <CardTitle>Appearance Settings</CardTitle>
              </div>
              <CardDescription>
                Enterprise light theme, layout density, and accent preferences.
              </CardDescription>
            </CardHeader>

            <div className="space-y-4">
              {/* Theme Mode */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-ink-primary">
                  Theme Mode
                </span>
                <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-navy-200 bg-navy-50/50 px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-navy-900">
                      Enterprise Light Theme
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      Standard Neutral AI light surface palette
                    </p>
                  </div>
                  <Badge variant="navy" size="sm">
                    Active
                  </Badge>
                </div>
              </div>

              {/* Layout Density */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-ink-primary">
                  Interface Density
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {densityOptions.map((option) => {
                    const active = settings.appearance.density === option.id
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => updateAppearance('density', option.id)}
                        className={cn(
                          'focus-ring rounded-[var(--radius-control)] border p-2.5 text-left transition-colors',
                          active
                            ? 'border-navy-800 bg-navy-50/60'
                            : 'border-border bg-surface hover:border-border-strong',
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-ink-primary">
                            {option.label}
                          </span>
                          {active && (
                            <Check className="h-3.5 w-3.5 text-navy-800" />
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {option.description}
                        </p>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Accent Preference */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-ink-primary">
                  Primary Accent
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {accentOptions.map((option) => {
                    const active = settings.appearance.accent === option.id
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => updateAppearance('accent', option.id)}
                        className={cn(
                          'focus-ring flex items-center gap-2 rounded-[var(--radius-control)] border px-2.5 py-2 text-left transition-colors',
                          active
                            ? 'border-navy-800 bg-navy-50/60'
                            : 'border-border bg-surface hover:border-border-strong',
                        )}
                      >
                        <span
                          className={cn(
                            'h-3.5 w-3.5 shrink-0 rounded-full',
                            option.swatchClass,
                          )}
                        />
                        <span className="truncate text-[11px] font-medium text-ink-primary">
                          {option.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="divide-y divide-border-subtle border-t border-border-subtle pt-3">
                <ToggleRow
                  id="appear-sidebar"
                  title="Collapse sidebar by default"
                  description="Start desktop sessions with a compact icon rail."
                  checked={settings.appearance.sidebarCollapsedByDefault}
                  onChange={(val) =>
                    updateAppearance('sidebarCollapsedByDefault', val)
                  }
                />
                <ToggleRow
                  id="appear-demo-badges"
                  title="Show demonstration badges"
                  description="Keep frontend preview indicators visible across pages."
                  checked={settings.appearance.showDemoBadges}
                  onChange={(val) => updateAppearance('showDemoBadges', val)}
                />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
