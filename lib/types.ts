// Mock Prisma types until we can generate the client
export interface User {
  id: string
  email: string
  username?: string | null
  passwordHash: string
  firstName?: string | null
  lastName?: string | null
  role: 'USER' | 'ADMIN' | 'SUPPORT'
  balance: number
  isActive: boolean
  isEmailVerified: boolean
  createdAt: Date
  updatedAt: Date
  lastLogin?: Date | null
  lastPasswordChange?: Date | null
}

export interface Session {
  id: string
  userId: string
  token: string
  expiresAt: Date
  createdAt: Date
  ipAddress?: string | null
  userAgent?: string | null
}

export interface Ticket {
  id: string
  userId: string
  assignedTo?: string | null
  title: string
  description: string
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  category?: string | null
  createdAt: Date
  updatedAt: Date
  closedAt?: Date | null
}

export interface Service {
  id: string
  userId: string
  productId: string
  name: string
  type: 'VPS' | 'DEDICATED' | 'DOMAIN' | 'SSL'
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED'
  configuration: string
  autoRenew: boolean
  expiresAt: Date
  createdAt: Date
  updatedAt: Date
}

export interface Product {
  id: string
  name: string
  type: 'VPS' | 'DEDICATED' | 'ADDON'
  category: string
  description: string
  status: 'ACTIVE' | 'INACTIVE' | 'SOLD_OUT'
  basePrice: number
  configuration: string
  features: string[] // Frontend receives parsed arrays
  createdAt: Date
  updatedAt: Date
}

export interface Invoice {
  id: string
  userId: string
  number: string
  amount: number
  status: 'UNPAID' | 'PAID' | 'OVERDUE' | 'CANCELLED'
  dueDate: Date
  paidAt?: Date | null
  description: string
  items: string
  createdAt: Date
  updatedAt: Date
}

export interface Discount {
  id: string
  code: string
  type: 'PERCENTAGE' | 'FIXED_AMOUNT'
  value: number
  description?: string | null
  maxUses?: number | null
  usedCount: number
  minAmount?: number | null
  maxDiscount?: number | null
  validFrom: Date
  validUntil?: Date | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}