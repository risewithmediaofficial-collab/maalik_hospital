import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function RequireAuth({ children, allowedRoles = null, redirectTo = '/login' }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#F9FBFC]">
        <div className="text-sm font-bold text-[#007C88]">Checking your session...</div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to={redirectTo} state={{ from: location.pathname }} replace />
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return children
}
