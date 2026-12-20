import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Alert from '../components/Alert'
import { apiFetch, formatDate } from '../lib/api'

const SUGGESTIONS = ['Summarize this document', 'What are the key terms?', 'List the main conclusions']

// The RAG service answers with this sentence when the PDF doesn't contain the answer
const NOT_FOUND_TEXT = 'could not find this in the document'
const isNotFound = (answer = '') => answer.toLowerCase().includes(NOT_FOUND_TEXT)

function Chat() {
  const { conversationId: routeConversationId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const [documents, setDocuments] = useState([])
  const [docsLoaded, setDocsLoaded] = useState(false)
  const [selectedDocId, setSelectedDocId] = useState(searchParams.get('doc') || '')
  const [conversationId, setConversationId] = useState(() => routeConversationId || crypto.randomUUID())
  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState('')
  const [asking, setAsking] = useState(false)
  const [loadingChat, setLoadingChat] = useState(false)
  const [error, setError] = useState('')
  const [copiedId, setCopiedId] = useState(null)
  const listRef = useRef(null)

  // Load the user's documents once
  useEffect(() => {
    apiFetch('/documents')
      .then((data) => {
        setDocuments(data.documents)
        setSelectedDocId((current) => current || data.documents[0]?._id || '')
      })
      .catch((err) => setError(err.message))
      .finally(() => setDocsLoaded(true))
  }, [])

  // Switching between a saved chat and a new one
  useEffect(() => {
    if (!routeConversationId) {
      setConversationId(crypto.randomUUID())
      setMessages([])
      return
    }
    setConversationId(routeConversationId)
    setLoadingChat(true)
    apiFetch(`/conversations/${routeConversationId}`)
      .then((data) => {
        setMessages(data.messages.map((m) => ({ ...m, id: m._id })))
        if (data.documentId) setSelectedDocId(data.documentId)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingChat(false))
  }, [routeConversationId])

  // Keep the newest message in view
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  const selectedDocument = documents.find((d) => d._id === selectedDocId)

  const sendQuestion = async (text) => {
    const trimmed = text.trim()
    if (!trimmed || asking || !selectedDocId) return

    const pendingId = `pending-${crypto.randomUUID()}`
    setMessages((prev) => [...prev, { id: pendingId, question: trimmed, pending: true }])
    setQuestion('')
    setAsking(true)
    setError('')

    try {
      const data = await apiFetch('/ask', {
        method: 'POST',
        body: { documentId: selectedDocId, question: trimmed, conversationId }
      })
      setMessages((prev) =>
        prev.map((m) => (m.id === pendingId
          ? { id: data.messageId, question: trimmed, answer: data.answer, sources: data.sources, createdAt: data.createdAt }
          : m))
      )
      // A brand-new chat gets its own URL, so it shows up in history and survives a refresh
      if (!routeConversationId) navigate(`/chat/${conversationId}`, { replace: true })
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== pendingId))
      setQuestion(trimmed)
      setError(err.message)
    } finally {
      setAsking(false)
    }
  }

  const copyAnswer = async (message) => {
    try {
      await navigator.clipboard.writeText(message.answer)
      setCopiedId(message.id)
      setTimeout(() => setCopiedId((current) => (current === message.id ? null : current)), 1500)
    } catch {
      setError('Could not copy to the clipboard.')
    }
  }

  const onSubmit = (event) => {
    event.preventDefault()
    sendQuestion(question)
  }

  const onKeyDown = (event) => {
    // Enter sends; Shift+Enter adds a new line
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendQuestion(question)
    }
  }

  const startNewChat = () => navigate('/chat')

  const chooseDocument = (docId) => {
    if (messages.length && !window.confirm('Switch document? This starts a new chat.')) return
    setSelectedDocId(docId)
    if (routeConversationId) navigate('/chat')
    else setMessages([])
  }

  const noDocuments = docsLoaded && documents.length === 0

  return (
    <>
      <PageHeader
        eyebrow="Ask your documents"
        title="Chat"
        actions={<button className="ghost-button" onClick={startNewChat}>+ New chat</button>}
      />

      <div className="chat-toolbar">
        <label htmlFor="doc-select">Document</label>
        <select id="doc-select" value={selectedDocId} disabled={!documents.length || asking}
          onChange={(e) => chooseDocument(e.target.value)}>
          {documents.length === 0 && <option value="">No documents</option>}
          {documents.map((doc) => (
            <option key={doc._id} value={doc._id}>{doc.fileName}</option>
          ))}
        </select>
        {selectedDocument && <span className="muted small">{selectedDocument.pages} pages</span>}
      </div>

      <Alert type="error" onClose={() => setError('')}>{error}</Alert>

      <section className="chat-panel">
        <div className="chat-messages" ref={listRef}>
          {noDocuments && (
            <div className="empty-state big">
              <h3>Upload a PDF to start chatting</h3>
              <p>Your answers will come only from the document you choose.</p>
              <Link className="primary-button" to="/documents">Go to My Documents</Link>
            </div>
          )}

          {!noDocuments && messages.length === 0 && !loadingChat && (
            <div className="chat-welcome">
              <h3>{selectedDocument ? `Ask about "${selectedDocument.fileName}"` : 'Pick a document to begin'}</h3>
              <p className="muted">Answers are based only on the document, with page references.</p>
              {selectedDocId && (
                <div className="suggestions">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} className="suggestion" onClick={() => sendQuestion(s)}>{s}</button>
                  ))}
                </div>
              )}
            </div>
          )}

          {loadingChat && <p className="muted center">Loading conversation...</p>}

          {messages.map((m) => (
            <div key={m.id} className="message-group">
              <div className="bubble user">
                <p>{m.question}</p>
              </div>
              <div className="bubble bot">
                {m.pending ? (
                  <p className="typing" aria-label="Thinking"><span /><span /><span /></p>
                ) : (
                  <>
                    {isNotFound(m.answer) && <span className="badge">Not found in this document</span>}
                    <p className="answer">{m.answer}</p>
                    {m.sources?.length > 0 && (
                      <div className="sources">
                        <small>Sources:</small>
                        {m.sources.map((s) => <span key={s.page} className="chip">Page {s.page}</span>)}
                      </div>
                    )}
                    <div className="bubble-footer">
                      <small>{m.createdAt ? formatDate(m.createdAt) : ''}</small>
                      <button className="copy-button" onClick={() => copyAnswer(m)}>
                        {copiedId === m.id ? 'Copied ✓' : 'Copy answer'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        <form className="chat-input" onSubmit={onSubmit}>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={selectedDocId ? 'Ask a question about this document… (Enter to send)' : 'Select a document first'}
            disabled={!selectedDocId || asking || noDocuments}
            maxLength={1000}
            rows={2}
          />
          <button className="primary-button" type="submit" disabled={!selectedDocId || asking || !question.trim()}>
            {asking ? 'Thinking…' : 'Send'}
          </button>
        </form>
      </section>
    </>
  )
}

export default Chat
