import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { clearSession, getUser } from '../lib/session'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: '⌂' },
  { to: '/documents', label: 'My Documents', icon: '▤' },
  { to: '/chat', label: 'Chat', icon: '✦' },
  { to: '/history', label: 'Chat History', icon: '◷' },
  { to: '/settings', label: 'Settings', icon: '⚙' }
]

function Layout() {
  const navigate = useNavigate()
  const user = getUser()
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  const signOut = () => {
    clearSession()
    navigate('/', { replace: true })
  }

  return (
    <div className="app">
      {/* Mobile top bar: opens the slide-out menu */}
      <header className="topbar">
        <button className="icon-button" onClick={() => setMenuOpen(true)} aria-label="Open menu">☰</button>
        <div className="logo">Doc<span className="logo-chat">Chat</span><span className="logo-rag">RAG</span></div>
      </header>

      {menuOpen && <div className="scrim" onClick={closeMenu} aria-hidden="true" />}

      <aside className={`sidebar${menuOpen ? ' open' : ''}`}>
        <div className="logo">Doc<span className="logo-chat">Chat</span><span className="logo-rag">RAG</span></div>

        <nav className="menu">
          <p className="menu-title">Workspace</p>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={closeMenu}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">{(user?.name || 'U').charAt(0).toUpperCase()}</div>
            <div className="profile-text">
              <strong>{user?.name || 'Your account'}</strong>
              <small>{user?.email || ''}</small>
            </div>
          </div>
          <button className="ghost-button full" onClick={signOut}>Sign out</button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
