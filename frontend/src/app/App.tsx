import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { useAuthStore } from './store/authStore'
import { queryClient } from '../shared/api/queryClient'
import { GuestRoute, LoginScreen, ProtectedRoute, useTokenValidation } from '../features/auth'
import { DashboardLayout, ErrorBoundary } from '../shared'
import { DashboardHome } from '../features/dashboard'
import { ClientsPage, ClientDetailPage } from '../features/clients'
import { WorkersPage, WorkerDetailPage } from '../features/workers'
import { TasksPage, TaskDetailPage } from '../features/tasks'
import { InstitutesPage, InstituteDetailPage } from '../features/institutes'
import { SettingsPage } from '../features/settings'
import { UsersPage } from '../features/users'
import PaymentsPage from '../features/payments/components/PaymentsPage'

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  useTokenValidation()

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <Router>
          <Routes>
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <LoginScreen />
                </GuestRoute>
              }
            />
            <Route
              path="/"
              element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />}
            />

            {/* All app pages share the protected layout */}
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardHome />} />
              <Route path="/clients" element={<ClientsPage />} />
              <Route path="/clients/:id" element={<ClientDetailPage />} />
              <Route path="/workers" element={<WorkersPage />} />
              <Route path="/workers/:id" element={<WorkerDetailPage />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/tasks/:id" element={<TaskDetailPage />} />
              <Route path="/institutes" element={<InstitutesPage />} />
              <Route path="/institutes/:id" element={<InstituteDetailPage />} />
              <Route path="/payments" element={<PaymentsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/users" element={<UsersPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}

export default App
