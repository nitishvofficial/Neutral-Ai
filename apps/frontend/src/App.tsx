import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, SupplierSelectionProvider } from './hooks'
import { MainLayout } from './layouts'
import {
  AiPolicyAssistantPage,
  ApprovalWorkflowPage,
  AuditLogsPage,
  DashboardPage,
  InventoryManagementPage,
  ProcurementRequestsPage,
  SapTransactionsPage,
  SettingsPage,
  SupplierComparisonPage,
} from './pages'

function App() {
  return (
    <AuthProvider>
      <SupplierSelectionProvider>
        <Routes>
          <Route element={<MainLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="dashboard" element={<Navigate to="/" replace />} />
            <Route
              path="procurement-requests"
              element={<ProcurementRequestsPage />}
            />
            <Route
              path="inventory-management"
              element={<InventoryManagementPage />}
            />
            <Route
              path="ai-policy-assistant"
              element={<AiPolicyAssistantPage />}
            />
            <Route
              path="supplier-comparison"
              element={<SupplierComparisonPage />}
            />
            <Route
              path="approval-workflow"
              element={<ApprovalWorkflowPage />}
            />
            <Route
              path="sap-transactions"
              element={<SapTransactionsPage />}
            />
            <Route path="audit-logs" element={<AuditLogsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </SupplierSelectionProvider>
    </AuthProvider>
  )
}

export default App
