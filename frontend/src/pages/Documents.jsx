import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Alert from '../components/Alert'
import { apiFetch, formatBytes, formatDate } from '../lib/api'

const MAX_SIZE = 10 * 1024 * 1024

function Documents() {
  const inputRef = useRef(null)
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState({ type: 'info', text: '' })

  const loadDocuments = () =>
    apiFetch('/documents')
      .then((data) => setDocuments(data.documents))
      .catch((err) => setMessage({ type: 'error', text: err.message }))
      .finally(() => setLoading(false))

  useEffect(() => {
    loadDocuments()
  }, [])

  const uploadFile = async (file) => {
    if (!file) return
    if (file.type !== 'application/pdf') {
      setMessage({ type: 'error', text: 'Please choose a PDF file.' })
      return
    }
    if (file.size > MAX_SIZE) {
      setMessage({ type: 'error', text: 'PDF must be smaller than 10 MB.' })
      return
    }

    setUploading(true)
    setMessage({ type: 'info', text: `Processing "${file.name}"... this can take a moment.` })
    try {
      const form = new FormData()
      form.append('file', file)
      await apiFetch('/upload', { method: 'POST', form })
      setMessage({ type: 'success', text: `"${file.name}" is ready. You can start asking questions.` })
      await loadDocuments()
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const deleteDocument = async (doc) => {
    if (!window.confirm(`Delete "${doc.fileName}" and all its chats? This cannot be undone.`)) return
    try {
      await apiFetch(`/documents/${doc._id}`, { method: 'DELETE' })
      setMessage({ type: 'success', text: `"${doc.fileName}" was deleted.` })
      setDocuments((prev) => prev.filter((d) => d._id !== doc._id))
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    }
  }

  const onDrop = (event) => {
    event.preventDefault()
    setDragging(false)
    if (!uploading) uploadFile(event.dataTransfer.files[0])
  }

  const search = query.trim().toLowerCase()
  const visibleDocuments = documents.filter((doc) => doc.fileName.toLowerCase().includes(search))

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="My Documents"
        description="Upload PDFs (up to 10 MB). Scanned PDFs without selectable text can't be read."
      />

      <div
        className={`upload-zone${dragging ? ' dragging' : ''}${uploading ? ' busy' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <div className="upload-icon">↑</div>
        <h3>{uploading ? 'Uploading...' : 'Drag a PDF here'}</h3>
        <p>or pick one from your computer</p>
        <input ref={inputRef} type="file" accept="application/pdf" hidden
          onChange={(e) => uploadFile(e.target.files[0])} />
        <button className="primary-button" onClick={() => inputRef.current?.click()} disabled={uploading}>
          {uploading ? 'Processing…' : 'Choose PDF'}
        </button>
      </div>

      <Alert type={message.type} onClose={() => setMessage({ type: 'info', text: '' })}>{message.text}</Alert>

      <section className="card">
        <div className="card-header">
          <h2>Uploaded documents <span className="muted small">({documents.length})</span></h2>
          {documents.length > 0 && (
            <input className="search-input" type="search" placeholder="Search by file name…"
              aria-label="Search documents" value={query} onChange={(e) => setQuery(e.target.value)} />
          )}
        </div>

        {loading ? (
          <p className="muted">Loading...</p>
        ) : documents.length === 0 ? (
          <div className="empty-state">
            <p>No documents yet. Upload a PDF to get started.</p>
          </div>
        ) : visibleDocuments.length === 0 ? (
          <div className="empty-state">
            <p>No documents match “{query.trim()}”.</p>
          </div>
        ) : (
          <div className="doc-grid">
            {visibleDocuments.map((doc) => (
              <article key={doc._id} className="doc-card">
                <h3 title={doc.fileName}>{doc.fileName}</h3>
                <p className="muted">{doc.pages} pages · {doc.chunks} chunks · {formatBytes(doc.fileSize)}</p>
                <p className="muted small">Uploaded {formatDate(doc.createdAt)}</p>
                <div className="doc-actions">
                  <Link className="primary-button small" to={`/chat?doc=${doc._id}`}>Ask questions</Link>
                  <button className="danger-button small" onClick={() => deleteDocument(doc)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  )
}

export default Documents
