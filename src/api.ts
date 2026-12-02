export type Role = 'ADMIN' | 'CUSTOMER'

export interface AuthUser {
  token: string
  id: number
  fullName: string
  email: string
  role: Role
  profileImage?: string
}

export interface Medicine {
  id: number
  name: string
  genericName: string
  category?: { id: number; name: string }
  purchasePrice?: number
  sellingPrice: number
  batchNumber?: string
  manufacturingDate?: string
  expiryDate?: string
  stockQuantity: number
  imageUrl?: string
  prescriptionRequired: boolean
}

export interface CartItem {
  id: number
  medicine: Medicine
  quantity: number
}

export type OrderStatus = 'PLACED' | 'CONFIRMED' | 'PACKED' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED'

export interface Order {
  id: number
  customerName: string
  customerEmail: string
  deliveryAddress: string
  status: OrderStatus
  paymentStatus: string
  paymentReference: string
  totalAmount: number
  createdAt: string
  items: Array<{ medicineId: number; medicineName: string; quantity: number; unitPrice: number }>
  statusHistory: Array<{ status: OrderStatus; changedAt: string }>
}

const configuredApi = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '')
const API = configuredApi || (import.meta.env.DEV ? 'http://localhost:8080' : '')

export const apiConfigured = Boolean(API)

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!API) {
    throw new ApiError(
      'Account services are not connected. The site owner must set VITE_API_URL to the deployed API address in Vercel, then redeploy.',
      0,
    )
  }
  const stored = localStorage.getItem('medishop_auth')
  const auth = stored ? JSON.parse(stored) as AuthUser : null
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && options.body) headers.set('Content-Type', 'application/json')
  if (auth?.token) headers.set('Authorization', `Bearer ${auth.token}`)
  let response: Response
  try {
    response = await fetch(`${API}${path}`, { ...options, headers })
  } catch {
    throw new ApiError('Cannot reach MediShop account services. Please try again in a moment.', 0)
  }
  if (!response.ok) {
    let message = 'The request could not be completed.'
    try {
      const data = await response.json()
      message = data.message || 'The request could not be completed.'
    } catch {}
    if (response.status === 401) {
      throw new ApiError(message || 'Your session has expired. Please log in again.', response.status)
    }
    throw new ApiError(message, response.status)
  }
  if (response.status === 204) return undefined as T
  return response.json()
}
