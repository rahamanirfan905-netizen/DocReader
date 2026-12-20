import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import './Login.css'
import { apiFetch } from '../lib/api'
import { getToken, saveSession } from '../lib/session'
import Alert from '../components/Alert'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Already signed in: skip the login form
  if (getToken()) return <Navigate to="/dashboard" replace />

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await apiFetch('/auth/login', { method: 'POST', body: { email, password } })
      saveSession(data.token, data.user)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <span className="hero-eyebrow">AI document assistant</span>
        <h1>
          Chat with your documents <span>in seconds.</span>
        </h1>
        <p>Upload a PDF and ask anything. Every answer points you to the page it came from.</p>

        <div className="hero-visual" aria-hidden="true">
          <div className="float-card card-chat">
            <div className="bubble user">What is the refund policy?</div>
            <div className="bubble ai">Refunds are issued within 14 days of purchase.</div>
          </div>
          <div className="float-card card-source">
            <span className="dot" />
            <div>
              <strong>policy.pdf</strong>
              <small>Page 4 · matched</small>
            </div>
          </div>
          <div className="float-card card-stats">
            <small>Indexed documents</small>
            <strong>12</strong>
            <div className="bars">
              <i style={{ height: '40%' }} />
              <i style={{ height: '70%' }} />
              <i style={{ height: '55%' }} />
              <i style={{ height: '90%' }} />
            </div>
          </div>
        </div>
      </section>

      <main className="login-panel">
        <div className="auth-card">
          <div className="auth-brand">
            <h1>DocChat<span>RAG</span></h1>
            <p>Your intelligent document assistant</p>
          </div>

          <div className="auth-heading">
            <h2>Welcome back 👋</h2>
            <p>Sign in to continue to your workspace.</p>
          </div>

          <Alert type="success">{location.state?.message}</Alert>
          <Alert type="error" onClose={() => setError('')}>{error}</Alert>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="login-email">Email Address</label>
              <input id="login-email" type="email" placeholder="Enter your email" autoComplete="email"
                value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <input id="login-password" type="password" placeholder="Enter your password" autoComplete="current-password"
                value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>

            <button type="submit" className="auth-button" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account? <Link to="/register">Create account</Link>
          </p>
          <p className="auth-footer">Secure access to your personal document workspace.</p>
        </div>
      </main>
    </div>
  )
}

export default Login
