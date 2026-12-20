import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Alert from '../components/Alert'
import { apiFetch, formatDate } from '../lib/api'

function History() {
  const [conversations, setConversations] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    apiFetch('/conversations')
      .then((data) => setConversations(data.conversations))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const deleteConversation = async (conv) => {
    if (!window.confirm('Delete this conversation? This cannot be undone.')) return
    try {
      await apiFetch(`/conversations/${conv.conversationId}`, { method: 'DELETE' })
      setConversations((prev) => prev.filter((c) => c.conversationId !== conv.conversationId))
    } catch (err) {
      setError(err.message)
    }
  }

  const search = query.trim().toLowerCase()
  const visibleConversations = conversations.filter((conv) =>
    `${conv.firstQuestion} ${conv.fileName || ''}`.toLowerCase().includes(search)
  )

  return (
    <>
      <PageHeader eyebrow="Past conversations" title="Chat History" description="Pick up any conversation where you left off." />

      <Alert type="error" onClose={() => setError('')}>{error}</Alert>

      <section className="card">
        {loading ? (
          <p className="muted">Loading...</p>
        ) : conversations.length === 0 ? (
          <div className="empty-state">
            <p>No conversations yet.</p>
            <Link to="/chat">Start a chat</Link>
          </div>
        ) : (
          <>
            <div className="card-header">
              <h2>Conversations <span className="muted small">({conversations.length})</span></h2>
              <input className="search-input" type="search" placeholder="Search questions or files…"
                aria-label="Search conversations" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>

            {visibleConversations.length === 0 ? (
              <div className="empty-state">
                <p>No conversations match “{query.trim()}”.</p>
              </div>
            ) : (
              <ul className="list">
                {visibleConversations.map((conv) => (
                  <li key={conv.conversationId} className="list-item">
                    <div className="grow">
                      <strong>{conv.firstQuestion}</strong>
                      <small>
                        {conv.fileName || 'Document'} · {conv.messageCount} {conv.messageCount === 1 ? 'message' : 'messages'} · {formatDate(conv.lastActivity)}
                      </small>
                    </div>
                    <div className="row-actions">
                      <Link className="ghost-button small" to={`/chat/${conv.conversationId}`}>Open</Link>
                      <button className="danger-button small" onClick={() => deleteConversation(conv)}>Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </>
  )
}

export default History
