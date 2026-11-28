import { Navigate, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '../../../app/store/authStore'
import { safeRedirect } from '../redirect'

/** For pages like /login: once signed in, go to ?redirect= (or the dashboard). */
export default function GuestRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const [params] = useSearchParams()
  if (isAuthenticated) return <Navigate to={safeRedirect(params.get('redirect'))} replace />
  return <>{children}</>
}
