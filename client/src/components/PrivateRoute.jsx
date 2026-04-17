import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { fetchCurrentUser, getStoredAuthToken } from '../api/users.js'

function PrivateRoute({ children, adminOnly = false }) {
  const location = useLocation()
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let cancelled = false
    const check = async () => {
      const token = getStoredAuthToken()
      if (!token) {
        if (!cancelled) setStatus('no-auth')
        return
      }
      try {
        const user = await fetchCurrentUser(token)
        if (!cancelled) {
          if (adminOnly && user?.user_type !== 'admin') {
            setStatus('no-admin')
          } else {
            setStatus('ok')
          }
        }
      } catch {
        if (!cancelled) setStatus('no-auth')
      }
    }
    check()
    return () => { cancelled = true }
  }, [adminOnly, location.pathname])

  if (status === 'loading') return null

  if (status === 'no-auth') {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (status === 'no-admin') {
    return <Navigate to="/" replace />
  }

  return children
}

export default PrivateRoute
