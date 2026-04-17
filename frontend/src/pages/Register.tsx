import { useState, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Car } from 'lucide-react'

export default function Register() {
  const [form, setForm] = useState({ email: '', password: '', full_name: '', phone: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register({ ...form, phone: form.phone || undefined })
      navigate('/dashboard')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg || '登録に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <div style={{ minHeight: 'calc(100vh - 60px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '420px' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <Car size={40} color="var(--accent)" style={{ marginBottom: '12px' }} />
          <h1 style={{ fontSize: '24px', fontWeight: 700 }}>新規登録</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>Tesla Shareへようこそ</p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {error && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', padding: '12px', color: 'var(--error)', fontSize: '14px' }}>
              {error}
            </div>
          )}

          <div>
            <label style={labelStyle}>お名前</label>
            <input type="text" value={form.full_name} onChange={set('full_name')} required style={inputStyle} placeholder="山田 太郎" />
          </div>

          <div>
            <label style={labelStyle}>メールアドレス</label>
            <input type="email" value={form.email} onChange={set('email')} required style={inputStyle} placeholder="you@example.com" />
          </div>

          <div>
            <label style={labelStyle}>電話番号（任意）</label>
            <input type="tel" value={form.phone} onChange={set('phone')} style={inputStyle} placeholder="090-1234-5678" />
          </div>

          <div>
            <label style={labelStyle}>パスワード</label>
            <input type="password" value={form.password} onChange={set('password')} required minLength={8} style={inputStyle} placeholder="8文字以上" />
          </div>

          <button type="submit" disabled={loading} style={btnStyle}>
            {loading ? '登録中...' : 'アカウントを作成'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '24px', color: 'var(--text-muted)', fontSize: '14px' }}>
          すでにアカウントをお持ちの方は{' '}
          <Link to="/login" style={{ color: 'var(--accent)' }}>ログイン</Link>
        </p>
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '6px', color: 'var(--text-muted)',
}
const inputStyle: React.CSSProperties = {
  width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px',
  padding: '12px 14px', color: 'var(--text)', fontSize: '15px', outline: 'none',
}
const btnStyle: React.CSSProperties = {
  background: 'var(--accent)', color: 'white', border: 'none', borderRadius: '8px',
  padding: '13px', fontSize: '15px', fontWeight: 600, marginTop: '8px',
}
