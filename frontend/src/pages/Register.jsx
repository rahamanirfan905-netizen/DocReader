import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import './Login.css'
import { apiFetch } from '../lib/api'
import { getToken } from '../lib/session'
import Alert from '../components/Alert'

function Register() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (getToken()) return <Navigate to="/dashboard" replace />

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await apiFetch('/auth/register', { method: 'POST', body: { name, email, password } })
      navigate('/', { replace: true, state: { message: 'Account created. Please sign in.' } })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-brand">
          <h1>DocChat<span>RAG</span></h1>
          <p>Your intelligent document assistant</p>
        </div>

        <div className="auth-heading">
          <h2>Create your account</h2>
          <p>Start chatting with your documents using AI.</p>
        </div>

        <Alert type="error" onClose={() => setError('')}>{error}</Alert>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="register-name">Full Name</label>
            <input id="register-name" type="text" placeholder="Enter your name" autoComplete="name"
              value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="form-group">
            <label htmlFor="register-email">Email Address</label>
            <input id="register-email" type="email" placeholder="Enter your email" autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>

          <div className="form-group">
            <label htmlFor="register-password">Password</label>
            <input id="register-password" type="password" placeholder="Create a password (min 6 characters)"
              autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)}
              minLength={6} required />
          </div>

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/">Sign in</Link>
        </p>
        <p className="auth-footer">Your documents deserve an intelligent workspace.</p>
      </div>
    </div>
  )
}

export default Register
