import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { vehiclesApi, bookingsApi, Vehicle } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { MapPin, Clock, Battery, Calendar, ChevronLeft } from 'lucide-react'
import { format, addDays } from 'date-fns'

export default function VehicleDetail() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [vehicle, setVehicle] = useState<Vehicle | null>(null)
  const [loading, setLoading] = useState(true)
  const [booking, setBooking] = useState({
    start_time: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    end_time: format(addDays(new Date(), 1), "yyyy-MM-dd'T'HH:mm"),
    notes: '',
  })
  const [bookingLoading, setBookingLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    vehiclesApi.get(Number(id))
      .then((res) => setVehicle(res.data))
      .catch(() => navigate('/'))
      .finally(() => setLoading(false))
  }, [id, navigate])

  if (loading) return <div style={{ textAlign: 'center', padding: '80px', color: 'var(--text-muted)' }}>読み込み中...</div>
  if (!vehicle) return null

  const estimateCost = () => {
    const start = new Date(booking.start_time)
    const end = new Date(booking.end_time)
    if (end <= start) return null
    const hours = (end.getTime() - start.getTime()) / 3600000
    if (vehicle.hourly_rate && hours < 24) return Math.round(hours * vehicle.hourly_rate)
    const days = hours / 24
    return Math.round(days * vehicle.daily_rate)
  }

  const handleBook = async () => {
    if (!user) { navigate('/login'); return }
    setError('')
    setBookingLoading(true)
    try {
      await bookingsApi.create({
        vehicle_id: vehicle.id,
        start_time: new Date(booking.start_time).toISOString(),
        end_time: new Date(booking.end_time).toISOString(),
        notes: booking.notes || undefined,
      })
      navigate('/dashboard')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg || '予約に失敗しました')
    } finally {
      setBookingLoading(false)
    }
  }

  const cost = estimateCost()

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 24px' }}>
      <button
        onClick={() => navigate('/')}
        style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', color: 'var(--text-muted)', marginBottom: '24px', fontSize: '14px' }}
      >
        <ChevronLeft size={16} /> 一覧に戻る
      </button>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '32px' }}>
        <div>
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            height: '280px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '96px',
            marginBottom: '24px',
          }}>
            {vehicle.thumbnail_url ? (
              <img src={vehicle.thumbnail_url} alt={vehicle.display_name} style={{ maxHeight: '240px', objectFit: 'contain' }} />
            ) : '🚗'}
          </div>

          <h1 style={{ fontSize: '32px', fontWeight: 800, marginBottom: '8px' }}>{vehicle.display_name}</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>{vehicle.model || 'Tesla'} {vehicle.color && `· ${vehicle.color}`}</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {vehicle.location_name && (
              <InfoRow icon={<MapPin size={16} />} label="場所" value={vehicle.location_name} />
            )}
            <InfoRow icon={<Clock size={16} />} label="料金" value={`¥${vehicle.daily_rate.toLocaleString()}/日${vehicle.hourly_rate ? ` · ¥${vehicle.hourly_rate.toLocaleString()}/時間` : ''}`} />
            <InfoRow icon={<Battery size={16} />} label="VIN" value={vehicle.vin || '未設定'} />
          </div>
        </div>

        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          padding: '24px',
          alignSelf: 'start',
          position: 'sticky',
          top: '80px',
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={18} color="var(--accent)" /> 予約する
          </h2>

          {error && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', padding: '10px', color: 'var(--error)', fontSize: '13px', marginBottom: '16px' }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
            <div>
              <label style={labelStyle}>開始日時</label>
              <input
                type="datetime-local"
                value={booking.start_time}
                onChange={(e) => setBooking((b) => ({ ...b, start_time: e.target.value }))}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>終了日時</label>
              <input
                type="datetime-local"
                value={booking.end_time}
                onChange={(e) => setBooking((b) => ({ ...b, end_time: e.target.value }))}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>備考（任意）</label>
              <input
                type="text"
                value={booking.notes}
                onChange={(e) => setBooking((b) => ({ ...b, notes: e.target.value }))}
                style={inputStyle}
                placeholder="特記事項があれば"
              />
            </div>
          </div>

          {cost !== null && (
            <div style={{
              background: 'rgba(227,25,55,0.08)',
              border: '1px solid rgba(227,25,55,0.2)',
              borderRadius: '8px',
              padding: '14px',
              marginBottom: '16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>推定料金</span>
              <span style={{ fontSize: '22px', fontWeight: 700, color: 'var(--accent)' }}>¥{cost.toLocaleString()}</span>
            </div>
          )}

          <button
            onClick={handleBook}
            disabled={bookingLoading || !vehicle.is_available}
            style={{
              width: '100%',
              background: vehicle.is_available ? 'var(--accent)' : 'var(--border)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              padding: '13px',
              fontSize: '15px',
              fontWeight: 600,
            }}
          >
            {!vehicle.is_available ? '現在利用不可' : bookingLoading ? '予約中...' : user ? '予約する' : 'ログインして予約'}
          </button>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', background: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border)' }}>
      <span style={{ color: 'var(--text-muted)' }}>{icon}</span>
      <span style={{ color: 'var(--text-muted)', fontSize: '13px', width: '60px' }}>{label}</span>
      <span style={{ fontSize: '14px', fontWeight: 500 }}>{value}</span>
    </div>
  )
}

const labelStyle: React.CSSProperties = { display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '6px', color: 'var(--text-muted)' }
const inputStyle: React.CSSProperties = { width: '100%', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '8px', padding: '10px 12px', color: 'var(--text)', fontSize: '14px', outline: 'none' }
