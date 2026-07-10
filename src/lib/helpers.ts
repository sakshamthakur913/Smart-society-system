// Utility helpers for generating IDs, formatting currency, dates, etc.

export function generateId(prefix: string, count: number, padLength = 4): string {
  return `${prefix}-${String(count + 1).padStart(padLength, '0')}`
}

export function generateOtp(length = 6): string {
  const digits = '0123456789'
  let otp = ''
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * digits.length)]
  }
  return otp
}

export function generateQrPayload(visitorId: string, otp: string): string {
  return JSON.stringify({ visitorId, otp, app: 'SMART_SOCIETY', generatedAt: Date.now() })
}

export function generateTransactionRef(): string {
  return `TXN${Date.now()}${Math.floor(Math.random() * 10000)}`
}

export function generateReceiptNumber(): string {
  return `RCP${Date.now()}${Math.floor(Math.random() * 1000)}`
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '-'
  const d = new Date(date)
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return '-'
  const d = new Date(date)
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatTime(date: Date | string | null | undefined): string {
  if (!date) return '-'
  const d = new Date(date)
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function getMonthName(month: number): string {
  const months = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December']
  return months[month - 1] || ''
}

export function safeJsonParse<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback
  try {
    return JSON.parse(value) as T
  } catch {
    return fallback
  }
}

export function calculateLatePenalty(baseAmount: number, dueDate: Date, penaltyRate = 0.02): number {
  const now = new Date()
  if (now <= dueDate) return 0
  const daysLate = Math.ceil((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24))
  // Cap penalty at 20% of base amount
  const penalty = baseAmount * penaltyRate * Math.min(daysLate, 10)
  return Math.round(penalty * 100) / 100
}
