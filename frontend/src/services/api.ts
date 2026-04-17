import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  },
)

export default api

export interface User {
  id: number
  email: string
  full_name: string
  phone?: string
  is_admin: boolean
  has_tesla_auth: boolean
  created_at: string
}

export interface Vehicle {
  id: number
  tesla_vehicle_id: string
  vin?: string
  display_name: string
  model?: string
  color?: string
  daily_rate: number
  hourly_rate?: number
  location_name?: string
  latitude?: number
  longitude?: number
  is_available: boolean
  thumbnail_url?: string
  created_at: string
}

export interface VehicleStatus {
  vehicle_id: string
  state: string
  locked?: boolean
  battery_level?: number
  battery_range?: number
  charging_state?: string
  latitude?: number
  longitude?: number
  odometer?: number
  inside_temp?: number
  outside_temp?: number
}

export interface Booking {
  id: number
  user_id: number
  vehicle_id: number
  start_time: string
  end_time: string
  actual_end_time?: string
  status: 'pending' | 'active' | 'completed' | 'cancelled'
  total_cost?: number
  notes?: string
  created_at: string
  vehicle: Vehicle
}

export const authApi = {
  register: (data: { email: string; password: string; full_name: string; phone?: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  me: () => api.get<User>('/auth/me'),
}

export const vehiclesApi = {
  list: () => api.get<Vehicle[]>('/vehicles'),
  available: (start?: string, end?: string) =>
    api.get<Vehicle[]>('/vehicles/available', { params: { start_time: start, end_time: end } }),
  get: (id: number) => api.get<Vehicle>(`/vehicles/${id}`),
}

export const bookingsApi = {
  create: (data: { vehicle_id: number; start_time: string; end_time: string; notes?: string }) =>
    api.post<Booking>('/bookings', data),
  list: () => api.get<Booking[]>('/bookings'),
  get: (id: number) => api.get<Booking>(`/bookings/${id}`),
  cancel: (id: number) => api.post<Booking>(`/bookings/${id}/cancel`),
  start: (id: number) => api.post<Booking>(`/bookings/${id}/start`),
  complete: (id: number) => api.post<Booking>(`/bookings/${id}/complete`),
}

export const teslaApi = {
  authorize: () => api.get<{ authorization_url: string }>('/tesla/authorize'),
  vehicles: () => api.get('/tesla/vehicles'),
  status: (vehicleId: string) => api.get<VehicleStatus>(`/tesla/vehicles/${vehicleId}/status`),
  wake: (vehicleId: string) => api.post(`/tesla/vehicles/${vehicleId}/wake`),
  unlock: (vehicleId: string) => api.post(`/tesla/vehicles/${vehicleId}/unlock`),
  lock: (vehicleId: string) => api.post(`/tesla/vehicles/${vehicleId}/lock`),
  startClimate: (vehicleId: string) => api.post(`/tesla/vehicles/${vehicleId}/climate/start`),
}
