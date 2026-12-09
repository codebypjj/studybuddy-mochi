import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './useAuth.js'

export default function ProtectedRoute() {
  const { session, loading } = useAuth()

  if (loading) {
    return <p className="muted" style={{ padding: 'var(--space-4)' }}>Loading...</p>
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
