import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { vehiclesApi, Vehicle } from '../services/api'
import { MapPin, Battery, Clock, ChevronRight } from 'lucide-react'

export default function Home() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    vehiclesApi.list()
      .then((res) => setVehicles(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <HeroSection />
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '48px 24px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '8px' }}>
          利用可能な車両
        </h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>
          最高のEV体験をシェアしよう
        </p>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px', color: 'var(--text-muted)' }}>
            読み込み中...
          </div>
        ) : vehicles.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px', color: 'var(--text-muted)' }}>
            現在利用可能な車両はありません
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '20px',
          }}>
            {vehicles.map((v) => (
              <VehicleCard key={v.id} vehicle={v} onClick={() => navigate(`/vehicles/${v.id}`)} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function HeroSection() {
  return (
    <div style={{
      background: 'linear-gradient(135deg, #0d0d0d 0%, #1a0505 50%, #0d0d0d 100%)',
      borderBottom: '1px solid var(--border)',
      padding: '80px 24px',
      textAlign: 'center',
    }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div style={{
          display: 'inline-block',
          background: 'rgba(227,25,55,0.1)',
          border: '1px solid rgba(227,25,55,0.3)',
          borderRadius: '20px',
          padding: '6px 16px',
          fontSize: '13px',
          color: 'var(--accent)',
          marginBottom: '24px',
        }}>
          Tesla Fleet API 搭載
        </div>
        <h1 style={{ fontSize: '52px', fontWeight: 800, lineHeight: 1.1, marginBottom: '20px', letterSpacing: '-2px' }}>
          テスラを、<br />
          <span style={{ color: 'var(--accent)' }}>シェアしよう</span>
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '18px', marginBottom: '36px' }}>
          最先端のEVをシェアリングで。<br />
          スマートフォンからドアの開閉まで完全制御。
        </p>
        <a href="#vehicles" style={{
          display: 'inline-block',
          background: 'var(--accent)',
          color: 'white',
          padding: '14px 32px',
          borderRadius: '10px',
          fontWeight: 600,
          fontSize: '16px',
        }}>
          車両を探す
        </a>
      </div>
    </div>
  )
}

function VehicleCard({ vehicle, onClick }: { vehicle: Vehicle; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        overflow: 'hidden',
        cursor: 'pointer',
        transition: 'border-color 0.2s, transform 0.2s',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--accent)'
        ;(e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)'
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border)'
        ;(e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'
      }}
    >
      <div style={{
        height: '180px',
        background: 'linear-gradient(135deg, #1a1a1a, #2a2a2a)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '64px',
        position: 'relative',
      }}>
        {vehicle.thumbnail_url ? (
          <img src={vehicle.thumbnail_url} alt={vehicle.display_name} style={{ maxHeight: '160px', objectFit: 'contain' }} />
        ) : (
          <span>🚗</span>
        )}
        <div style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          background: vehicle.is_available ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
          border: `1px solid ${vehicle.is_available ? 'rgba(34,197,94,0.4)' : 'rgba(239,68,68,0.4)'}`,
          borderRadius: '20px',
          padding: '4px 10px',
          fontSize: '12px',
          color: vehicle.is_available ? 'var(--success)' : 'var(--error)',
        }}>
          {vehicle.is_available ? '利用可能' : '利用不可'}
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '4px' }}>
          {vehicle.display_name}
        </h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '16px' }}>
          {vehicle.model || 'Tesla'}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
          {vehicle.location_name && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-muted)' }}>
              <MapPin size={14} />
              {vehicle.location_name}
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-muted)' }}>
            <Clock size={14} />
            ¥{vehicle.daily_rate.toLocaleString()} / 日
            {vehicle.hourly_rate && ` · ¥${vehicle.hourly_rate.toLocaleString()} / 時間`}
          </div>
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '16px',
          borderTop: '1px solid var(--border)',
        }}>
          <span style={{ fontSize: '20px', fontWeight: 700, color: 'var(--accent)' }}>
            ¥{vehicle.daily_rate.toLocaleString()}
            <span style={{ fontSize: '13px', fontWeight: 400, color: 'var(--text-muted)' }}>/日</span>
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)', fontSize: '13px' }}>
            詳細を見る <ChevronRight size={14} />
          </div>
        </div>
      </div>
    </div>
  )
}
