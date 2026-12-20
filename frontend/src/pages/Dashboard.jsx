import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Alert from '../components/Alert'
import { apiFetch, formatDate } from '../lib/api'
import { getUser } from '../lib/session'

const QUICK_ACTIONS = [
  { to: '/documents', title: 'Upload a PDF', text: 'Add a document to your library', icon: '▤' },
  { to: '/chat', title: 'Start a chat', text: 'Ask a question about any document', icon: '✦' },
  { to: '/history', title: 'Review history', text: 'Pick up where you left off', icon: '◷' }
]

function Dashboard() {
  const user = getUser()
  const [stats, setStats] = useState(null)
  const [documents, setDocuments] = useState([])
  const [conversations, setConversations] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([apiFetch('/stats'), apiFetch('/documents'), apiFetch('/conversations')])
      .then(([statsData, docsData, convData]) => {
        setStats(statsData)
        setDocuments(docsData.documents.slice(0, 4))
        setConversations(convData.conversations.slice(0, 4))
      })
      .catch((err) => setError(err.message))
  }, [])

  return (
    <>
      <PageHeader
        eyebrow="Your AI document assistant"
        title={`Welcome back${user?.name ? `, ${user.name.split(' ')[0]}` : ''} 👋`}
        description="Upload a PDF, then ask questions and get answers with the page they came from."
        actions={<Link className="primary-button" to="/documents">Upload a PDF</Link>}
      />

      <Alert type="error">{error}</Alert>

      <section className="quick-actions" aria-label="Quick actions">
        {QUICK_ACTIONS.map((action) => (
          <Link key={action.to} to={action.to} className="quick-card">
            <span className="quick-icon" aria-hidden="true">{action.icon}</span>
            <div>
              <strong>{action.title}</strong>
              <small>{action.text}</small>
            </div>
          </Link>
        ))}
      </section>

      <section className="stats">
        <StatCard icon="▤" label="Documents" value={stats?.totalDocuments} hint="PDFs you've uploaded" />
        <StatCard icon="◷" label="Conversations" value={stats?.totalConversations} hint="Chat sessions" />
        <StatCard icon="✦" label="Questions asked" value={stats?.totalQuestions} hint="Answered by the AI" />
      </section>

      <div className="two-column">
        <section className="card">
          <div className="card-header">
            <h2>Recent documents</h2>
            <Link to="/documents">View all</Link>
          </div>
          {documents.length ? (
            <ul className="list">
              {documents.map((doc) => (
                <li key={doc._id} className="list-item">
                  <div>
                    <strong>{doc.fileName}</strong>
                    <small>{doc.pages} pages · {formatDate(doc.createdAt)}</small>
                  </div>
                  <Link className="ghost-button small" to={`/chat?doc=${doc._id}`}>Ask</Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState text="No documents yet." linkTo="/documents" linkText="Upload your first PDF" />
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Recent conversations</h2>
            <Link to="/history">View all</Link>
          </div>
          {conversations.length ? (
            <ul className="list">
              {conversations.map((conv) => (
                <li key={conv.conversationId} className="list-item">
                  <div>
                    <strong>{conv.firstQuestion}</strong>
                    <small>{conv.fileName || 'Document'} · {formatDate(conv.lastActivity)}</small>
                  </div>
                  <Link className="ghost-button small" to={`/chat/${conv.conversationId}`}>Open</Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState text="No conversations yet." linkTo="/chat" linkText="Start a chat" />
          )}
        </section>
      </div>
    </>
  )
}

function StatCard({ icon, label, value, hint }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="quick-icon small" aria-hidden="true">{icon}</span>
      </div>
      <h2>{value ?? '–'}</h2>
      <small>{hint}</small>
    </div>
  )
}

function EmptyState({ text, linkTo, linkText }) {
  return (
    <div className="empty-state">
      <p>{text}</p>
      <Link to={linkTo}>{linkText}</Link>
    </div>
  )
}

export default Dashboard
