import { Navigate } from 'react-router-dom'
import { getToken } from '../lib/session'

// Sends visitors without a session to the login page
function ProtectedRoute({ children }) {
  return getToken() ? children : <Navigate to="/" replace />
}

export default ProtectedRoute
