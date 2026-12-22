import axios from 'axios'

export type User = {
  id: number
  name: string
  email: string
  role: string
  is_active: boolean
}

export type WaterBody = {
  id: number
  name: string
  location: string
  state: string
  latitude: number | null
  longitude: number | null
  area_hectares: number | null
  description: string | null
  created_at: string
}

export type Observation = {
  id: number
  water_body_id: number
  parameter: string
  value: number
  unit: string
  observation_date: string
  source_type: ObservationSource
  source_name: string | null
  sampling_location: string | null
  measurement_method: string | null
  notes: string | null
  recorded_by: number | null
  created_at: string
}

export type ObservationSource =
  | 'laboratory'
  | 'field_measurement'
  | 'satellite_derived'
  | 'other'

export type ObservationPayload = Omit<
  Observation,
  'id' | 'recorded_by' | 'created_at'
>

export type RestorationActivity = {
  id: number
  water_body_id: number
  activity_type: string
  description: string
  start_date: string
  end_date: string | null
  status: 'planned' | 'ongoing' | 'completed'
  evidence_file: string | null
  reported_by: number | null
  created_at: string
}

export type RestorationPayload = Omit<
  RestorationActivity,
  'id' | 'reported_by' | 'created_at'
>

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL
const baseURL = (configuredBaseUrl || 'http://localhost:8000/api').replace(
  /\/$/,
  '',
)

export const api = axios.create({ baseURL, timeout: 20_000 })

const TOKEN_KEY = 'aquarestore_access_token'

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export function saveAccessToken(token: string) {
  sessionStorage.setItem(TOKEN_KEY, token)
}

export function clearAccessToken() {
  sessionStorage.removeItem(TOKEN_KEY)
}

export function hasAccessToken() {
  return sessionStorage.getItem(TOKEN_KEY) !== null
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback
  const detail: unknown = error.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    const messages = detail.map((issue) => {
      if (!issue || typeof issue !== 'object') return ''
      const item = issue as Record<string, unknown>
      const location = Array.isArray(item.loc)
        ? item.loc.map(String).join('.')
        : ''
      const message =
        typeof item.msg === 'string'
          ? item.msg
          : typeof item.message === 'string'
            ? item.message
            : ''
      return [location, message].filter(Boolean).join(': ')
    })
    return messages.filter(Boolean).join(' · ') || fallback
  }
  if (detail && typeof detail === 'object') {
    const objectDetail = detail as Record<string, unknown>
    const rows = objectDetail.rows
    if (Array.isArray(rows)) {
      return rows
        .map((row) => {
          if (!row || typeof row !== 'object') return ''
          const rowDetail = row as Record<string, unknown>
          const rowNumber =
            typeof rowDetail.row === 'number' ? rowDetail.row : '?'
          const rowMessage =
            typeof rowDetail.error === 'string'
              ? rowDetail.error
              : Array.isArray(rowDetail.errors)
                ? rowDetail.errors
                    .map((issue) => {
                      if (!issue || typeof issue !== 'object') return ''
                      const item = issue as Record<string, unknown>
                      const field =
                        typeof item.field === 'string' ? item.field : ''
                      const message =
                        typeof item.message === 'string' ? item.message : ''
                      return [field, message].filter(Boolean).join(': ')
                    })
                    .filter(Boolean)
                    .join(', ')
                : 'Invalid row'
          return `Row ${rowNumber}: ${rowMessage}`
        })
        .filter(Boolean)
        .join(' · ')
    }
    const missing = objectDetail.missing_columns
    if (Array.isArray(missing)) {
      return `Missing CSV columns: ${missing.join(', ')}`
    }
  }
  if (error.code === 'ERR_NETWORK') {
    return 'The API could not be reached. Check that the backend is running and VITE_API_BASE_URL is correct.'
  }
  return fallback
}
