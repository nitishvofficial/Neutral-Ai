import { useState } from 'react'
import { KeyRound, RefreshCw, Shield, User } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  PageHeader,
  Toast,
} from '../components/common'
import { DEV_ROLE_PRESETS, useAuth } from '../hooks'
import { resolveApiBaseUrl } from '../services'

export function SettingsPage() {
  const {
    user,
    token,
    backendOnline,
    authError,
    setToken,
    switchDevRole,
    refreshSession,
  } = useAuth()

  const [customToken, setCustomToken] = useState(token)
  const [savedToast, setSavedToast] = useState(false)

  const handleApplyToken = () => {
    setToken(customToken)
    setSavedToast(true)
    window.setTimeout(() => setSavedToast(false), 4000)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System"
        title="Settings & Session"
        description="Inspect current backend connection, switch local development roles, or configure a Bearer JWT."
        divider={false}
        badge={
          <Badge variant={backendOnline ? 'success' : 'danger'} size="sm" dot>
            {backendOnline ? 'Backend Online' : 'Backend Offline'}
          </Badge>
        }
        actions={
          <Button
            variant="secondary"
            size="md"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void refreshSession()}
          >
            Check Connection
          </Button>
        }
      />

      {savedToast && (
        <Toast
          variant="success"
          title="Authorization token updated"
          description="Session refreshed against GET /api/v1/me."
          onDismiss={() => setSavedToast(false)}
        />
      )}

      {authError && (
        <div
          role="alert"
          className="rounded-[var(--radius-card)] border border-danger-200 bg-danger-50 px-4 py-3 text-xs text-danger-800"
        >
          {authError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card padding="md" className="space-y-4">
          <CardHeader border>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-navy-800" />
              <CardTitle>Authenticated Profile (/api/v1/me)</CardTitle>
            </div>
            <CardDescription>
              Endpoint base: <code className="font-mono">{resolveApiBaseUrl()}</code>
            </CardDescription>
          </CardHeader>

          {user ? (
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded border border-border-subtle p-3">
                <span className="text-ink-muted">Full Name</span>
                <p className="mt-0.5 text-sm font-semibold text-ink-primary">
                  {user.full_name}
                </p>
              </div>
              <div className="rounded border border-border-subtle p-3">
                <span className="text-ink-muted">Role</span>
                <p className="mt-0.5 font-semibold uppercase text-navy-800">
                  {user.role}
                </p>
              </div>
              <div className="rounded border border-border-subtle p-3">
                <span className="text-ink-muted">Email</span>
                <p className="mt-0.5 text-ink-primary">{user.email}</p>
              </div>
              <div className="rounded border border-border-subtle p-3">
                <span className="text-ink-muted">User ID</span>
                <p className="mt-0.5 font-mono text-[11px] text-ink-secondary">
                  {user.id}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-ink-muted">
              No authenticated user loaded. Ensure FastAPI is running with{' '}
              <code className="font-mono">ALLOW_DEV_AUTH_BYPASS=true</code> or
              supply a valid JWT.
            </p>
          )}
        </Card>

        <Card padding="md" className="space-y-4">
          <CardHeader border>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-navy-800" />
              <CardTitle>Development Role Switcher</CardTitle>
            </div>
            <CardDescription>
              Switch between backend dev-bypass roles to test role-based
              approvals and audit access.
            </CardDescription>
          </CardHeader>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {DEV_ROLE_PRESETS.map((preset) => {
              const active = token === preset.token
              return (
                <button
                  key={preset.role}
                  type="button"
                  onClick={() => {
                    switchDevRole(preset.role)
                    setCustomToken(preset.token)
                  }}
                  className={`focus-ring rounded-[var(--radius-control)] border p-3 text-left transition-colors ${
                    active
                      ? 'border-navy-800 bg-navy-50/60'
                      : 'border-border bg-surface hover:border-border-strong'
                  }`}
                >
                  <p className="text-xs font-semibold text-ink-primary">
                    {preset.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {preset.description}
                  </p>
                </button>
              )
            })}
          </div>

          <div className="flex items-end gap-2 border-t border-border-subtle pt-4">
            <Input
              label="Custom Bearer Token"
              value={customToken}
              onChange={(e) => setCustomToken(e.target.value)}
              leftIcon={<KeyRound className="h-4 w-4" />}
            />
            <Button variant="primary" size="md" onClick={handleApplyToken}>
              Apply
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
