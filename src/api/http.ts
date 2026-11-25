import axios, { AxiosError } from 'axios'

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'SESSION_EXPIRED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UNAVAILABLE'
  | 'TRANSIENT'
  | 'NETWORK'
  | 'TIMEOUT'
  | 'UNKNOWN'

export interface ApiErrorBody {
  code: ApiErrorCode
  message: string
  fieldErrors?: Record<string, string>
  details?: unknown
}

export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode
  readonly fieldErrors?: Record<string, string>
  readonly details?: unknown

  constructor(status: number, body: ApiErrorBody) {
    super(body.message)
    this.name = 'ApiError'
    this.status = status
    this.code = body.code
    this.fieldErrors = body.fieldErrors
    this.details = body.details
  }
}

let accessToken: string | null = null
let onSessionExpired: (() => void) | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler
}

export const http = axios.create({
  baseURL: '/api',
  timeout: 8000,
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorBody>) => {
    if (axios.isCancel(error)) return Promise.reject(error)

    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return Promise.reject(new ApiError(0, { code: 'TIMEOUT', message: 'Tempo de resposta excedido' }))
    }
    if (!error.response) {
      return Promise.reject(new ApiError(0, { code: 'NETWORK', message: 'Falha de conexao' }))
    }

    const { status, data } = error.response
    const body: ApiErrorBody =
      data && typeof data === 'object' && 'code' in data
        ? data
        : { code: 'UNKNOWN', message: 'Erro inesperado' }

    if (body.code === 'SESSION_EXPIRED') onSessionExpired?.()
    return Promise.reject(new ApiError(status, body))
  },
)

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError
}
