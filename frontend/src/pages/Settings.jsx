import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Alert from '../components/Alert'
import { apiFetch, formatDate } from '../lib/api'
import { clearSession, getUser } from '../lib/session'

function Settings() {
  const navigate = useNavigate()
  const [account, setAccount] = useState(getUser())
  const [createdAt, setCreatedAt] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    apiFetch('/auth/me')
      .then((data) => {
        setAccount({ name: data.user.name, email: data.user.email })
        setCreatedAt(data.user.createdAt)
      })
      .catch((err) => setError(err.message))
  }, [])

  const signOut = () => {
    clearSession()
    navigate('/', { replace: true })
  }

  return (
    <>
      <PageHeader eyebrow="Account" title="Settings" />

      <Alert type="error" onClose={() => setError('')}>{error}</Alert>

      <section className="card narrow">
        <h2>Profile</h2>
        <dl className="details">
          <dt>Name</dt>
          <dd>{account?.name || '–'}</dd>
          <dt>Email</dt>
          <dd>{account?.email || '–'}</dd>
          <dt>Member since</dt>
          <dd>{createdAt ? formatDate(createdAt) : '–'}</dd>
        </dl>
      </section>

      <section className="card narrow">
        <h2>Session</h2>
        <p className="muted">You stay signed in for this browser tab. Signing out clears your session on this device.</p>
        <button className="danger-button" onClick={signOut}>Sign out</button>
      </section>
    </>
  )
}

export default Settings
