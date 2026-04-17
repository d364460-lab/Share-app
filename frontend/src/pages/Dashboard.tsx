import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { bookingsApi, teslaApi, Booking, VehicleStatus } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { format } from 'date-fns'
import { ja } from 'date-fns/locale'
import { Lock, Unlock, Wind, Zap, MapPin, Battery, Car } from 'lucide-react'

const STATUS_LABEL: Record<Booking['status'], string> = {
  pending: '予約済み',
  active: '使用中',
  completed: '完了',
  cancelled: 'キャンセル',
}
const STATUS_COLOR: Record<Booking['status'], string> = {
  pending: 'var(--warning)',
  active: 'var(--success)',
  completed: 'var(--text-muted)',
  cancelled: 'var(--error)',
}

export default function Dashboard() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null)
  const [vehicleStatus, setVehicleStatus] = useState<VehicleStatus | null>(null)
  const [statusLoading, setStatusLoading] = useState(false)
  const [cmdMessage, setCmdMessage] = useState('')
  const teslaConnected = searchParams.get('tesla') === 'connected'

  useEffect(() => {
    bookingsApi.list()
      .then((res) => {
        setBookings(res.data)
        const active = res.data.find((b) => b.status === 'active')
        setActiveBooking(active || null)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const fetchVehicleStatus = async (vehicleId: string) => {
    setStatusLoading(true)
    try {
      const res = await teslaApi.status(vehicleId)
      setVehicleStatus(res.data)
    } catch {
      setCmdMessage('車両ステータスの取得に失敗しました')
    } finally {
      setStatusLoading(false)
    }
  }

  const sendCommand = async (cmd: () => Promise<unknown>, msg: string) => {
    setCmdMessage('')
    try {
      await cmd()
      setCmdMessage(msg)
      if (activeBooking) setTimeout(() => fetchVehicleStatus(activeBooking.vehicle.tesla_vehicle_id), 2000)
    } catch {
      setCmdMessage('コマンドの実行に失敗しました')
    }
  }

  const handleStart = async (booking: Booking) => {
    try {
      const res = await bookingsApi.start(booking.id)
      setBookings((bs) => bs.map((b) => (b.id === booking.id ? res.data : b)))
      setActiveBooking(res.data)
      fetchVehicleStatus(booking.vehicle.tesla_vehicle_id)
    } catch {
      setCmdMessage('利用開始に失敗しました')
    }
  }

  const handleComplete = async (booking: Booking) => {
    try {
      const res = await bookingsApi.complete(booking.id)
      setBookings((bs) => bs.map((b) => (b.id === booking.id ? res.data : b)))
      setActiveBooking(null)
      setVehicleStatus(null)
    } catch {
      setCmdMessage('返却に失敗しました')
    }
  }

  const handleCancel = async (booking: Booking) => {
    try {
      const res = await bookingsApi.cancel(booking.id)
      setBookings((bs) => bs.map((b) => (b.id === booking.id ? res.data : b)))
    } catch {
      setCmdMessage('キャンセルに失敗しました')
    }
  }

  const connectTesla = async () => {
    try {
      const res = await teslaApi.authorize()
      window.location.href = res.data.authorization_url
    } catch {
      setCmdMessage('Tesla認証の開始に失敗しました')
    }
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 800 }}>マイダッシュボード</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>こんにちは、{user?.full_name}さん</p>
        </div>
        {!user?.has_tesla_auth && (
          <button onClick={connectTesla} style={{
            background: 'transparent',
            border: '1px solid var(--accent)',
            color: 'var(--accent)',
            borderRadius: '8px',
            padding: '10px 18px',
            fontSize: '14px',
            fontWeight: 600,
          }}>
            Tesla アカウント連携
          </button>
        )}
      </div>

      {teslaConnected && (
        <div style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: '8px', padding: '12px 16px', marginBottom: '24px', color: 'var(--success)', fontSize: '14px' }}>
          ✓ Tesla アカウントが正常に連携されました
        </div>
      )}

      {cmdMessage && (
        <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '8px', padding: '12px 16px', marginBottom: '24px', color: 'var(--warning)', fontSize: '14px' }}>
          {cmdMessage}
        </div>
      )}

      {activeBooking && (
        <ActiveVehiclePanel
          booking={activeBooking}
          status={vehicleStatus}
          statusLoading={statusLoading}
          onUnlock={() => sendCommand(() => teslaApi.unlock(activeBooking.vehicle.tesla_vehicle_id), 'ドアのロックを解除しました')}
          onLock={() => sendCommand(() => teslaApi.lock(activeBooking.vehicle.tesla_vehicle_id), 'ドアをロックしました')}
          onClimate={() => sendCommand(() => teslaApi.startClimate(activeBooking.vehicle.tesla_vehicle_id), 'エアコンを開始しました')}
          onWake={() => sendCommand(() => teslaApi.wake(activeBooking.vehicle.tesla_vehicle_id), '車両をウェイクアップしました')}
          onComplete={() => handleComplete(activeBooking)}
        />
      )}

      <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px', marginTop: activeBooking ? '32px' : '0' }}>
        予約履歴
      </h2>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>読み込み中...</div>
      ) : bookings.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
          <Car size={40} style={{ marginBottom: '16px', opacity: 0.3 }} />
          <p>予約履歴がありません</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {bookings.map((b) => (
            <BookingRow
              key={b.id}
              booking={b}
              onStart={() => handleStart(b)}
              onCancel={() => handleCancel(b)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function ActiveVehiclePanel({
  booking, status, statusLoading, onUnlock, onLock, onClimate, onWake, onComplete,
}: {
  booking: Booking
  status: VehicleStatus | null
  statusLoading: boolean
  onUnlock: () => void
  onLock: () => void
  onClimate: () => void
  onWake: () => void
  onComplete: () => void
}) {
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--accent)', borderRadius: 'var(--radius)', padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <div style={{ fontSize: '12px', color: 'var(--accent)', fontWeight: 600, marginBottom: '4px' }}>使用中</div>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>{booking.vehicle.display_name}</h2>
        </div>
        <button onClick={onComplete} style={{
          background: 'transparent',
          border: '1px solid var(--border)',
          color: 'var(--text-muted)',
          borderRadius: '8px',
          padding: '8px 14px',
          fontSize: '13px',
        }}>
          返却する
        </button>
      </div>

      {status && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' }}>
          <StatCard icon={<Battery size={16} />} label="バッテリー" value={`${status.battery_level ?? '--'}%`} sub={`${status.battery_range?.toFixed(0) ?? '--'} km`} />
          <StatCard icon={<Lock size={16} />} label="ロック" value={status.locked === undefined ? '--' : status.locked ? 'ロック中' : '解錠中'} />
          <StatCard icon={<MapPin size={16} />} label="状態" value={status.state === 'online' ? 'オンライン' : status.state === 'asleep' ? 'スリープ' : status.state} />
        </div>
      )}

      {statusLoading && <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '16px' }}>ステータス取得中...</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
        <CmdButton icon={<Unlock size={18} />} label="解錠" onClick={onUnlock} />
        <CmdButton icon={<Lock size={18} />} label="施錠" onClick={onLock} />
        <CmdButton icon={<Wind size={18} />} label="エアコン" onClick={onClimate} />
        <CmdButton icon={<Zap size={18} />} label="起動" onClick={onWake} />
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div style={{ background: 'var(--bg)', borderRadius: '8px', padding: '14px', border: '1px solid var(--border)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '12px', marginBottom: '8px' }}>
        {icon} {label}
      </div>
      <div style={{ fontSize: '18px', fontWeight: 700 }}>{value}</div>
      {sub && <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{sub}</div>}
    </div>
  )
}

function CmdButton({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px',
      background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '10px',
      padding: '14px 8px', color: 'var(--text)', fontSize: '12px', fontWeight: 500,
      transition: 'border-color 0.15s',
    }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
    >
      {icon} {label}
    </button>
  )
}

function BookingRow({ booking, onStart, onCancel }: { booking: Booking; onStart: () => void; onCancel: () => void }) {
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '10px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{
          width: '40px', height: '40px', borderRadius: '10px',
          background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px',
        }}>🚗</div>
        <div>
          <div style={{ fontWeight: 600, marginBottom: '2px' }}>{booking.vehicle.display_name}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {format(new Date(booking.start_time), 'M月d日 HH:mm', { locale: ja })} →{' '}
            {format(new Date(booking.end_time), 'M月d日 HH:mm', { locale: ja })}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {booking.total_cost && (
          <span style={{ fontWeight: 700, color: 'var(--accent)' }}>¥{booking.total_cost.toLocaleString()}</span>
        )}
        <span style={{
          fontSize: '12px', fontWeight: 600, padding: '4px 10px', borderRadius: '20px',
          background: `${STATUS_COLOR[booking.status]}20`, color: STATUS_COLOR[booking.status],
        }}>
          {STATUS_LABEL[booking.status]}
        </span>
        {booking.status === 'pending' && (
          <>
            <button onClick={onStart} style={{ background: 'var(--success)', color: 'white', border: 'none', borderRadius: '6px', padding: '6px 12px', fontSize: '12px', fontWeight: 600 }}>
              利用開始
            </button>
            <button onClick={onCancel} style={{ background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border)', borderRadius: '6px', padding: '6px 12px', fontSize: '12px' }}>
              キャンセル
            </button>
          </>
        )}
      </div>
    </div>
  )
}
