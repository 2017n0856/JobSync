import { useAuthStore } from '../../app/store/authStore'
import { Role } from '../types/enums'

/**
 * Mirrors the backend rules (RolesGuard + HttpMethodGuard):
 * admin: everything · editor: view + edit · viewer: view only.
 * The backend still enforces these; this only hides buttons that would fail.
 */
export function usePermissions() {
  const role = useAuthStore((s) => s.user?.role) as Role | undefined
  const isAdmin = role === Role.ADMIN
  return {
    role,
    isAdmin,
    canCreate: isAdmin,
    canEdit: isAdmin || role === Role.EDITOR,
    canDelete: isAdmin,
    canViewSecrets: isAdmin,
  }
}
