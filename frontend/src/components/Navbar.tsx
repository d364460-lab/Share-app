import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Car, LogOut, User, CalendarDays } from 'lucide-react'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <nav style={{
      background: '#0d0d0d',
      borderBottom: '1px solid var(--border)',
      padding: '0 24px',
      height: '60px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Car size={24} color="var(--accent)" />
        <span style={{ fontWeight: 700, fontSize: '18px', letterSpacing: '-0.5px' }}>
          Tesla Share
        </span>
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {user ? (
          <>
            <Link to="/dashboard" style={navLinkStyle}>
              <CalendarDays size={16} />
              予約一覧
            </Link>
            <Link to="/profile" style={navLinkStyle}>
              <User size={16} />
              {user.full_name}
            </Link>
            <button onClick={handleLogout} style={iconBtnStyle}>
              <LogOut size={16} />
            </button>
          </>
        ) : (
          <>
            <Link to="/login" style={navLinkStyle}>ログイン</Link>
            <Link to="/register" style={{
              ...navLinkStyle,
              background: 'var(--accent)',
              padding: '8px 16px',
              borderRadius: '8px',
            }}>新規登録</Link>
          </>
        )}
      </div>
    </nav>
  )
}

const navLinkStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  padding: '8px 12px',
  borderRadius: '8px',
  color: 'var(--text)',
  fontSize: '14px',
  transition: 'background 0.15s',
}

const iconBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  padding: '8px',
  borderRadius: '8px',
  border: 'none',
  background: 'transparent',
  color: 'var(--text-muted)',
  transition: 'background 0.15s',
}
