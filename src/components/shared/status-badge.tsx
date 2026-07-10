'use client'

import { cn } from '@/lib/utils'

interface StatusBadgeProps {
  status: string
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  className?: string
}

const statusMap: Record<string, { variant: StatusBadgeProps['variant']; label?: string }> = {
  // Visitor statuses
  PRE_APPROVED: { variant: 'info', label: 'Pre-Approved' },
  CHECKED_IN: { variant: 'success', label: 'Checked In' },
  CHECKED_OUT: { variant: 'neutral', label: 'Checked Out' },
  REJECTED: { variant: 'danger', label: 'Rejected' },
  EXPIRED: { variant: 'warning', label: 'Expired' },

  // Complaint statuses
  PENDING: { variant: 'warning', label: 'Pending' },
  IN_PROGRESS: { variant: 'info', label: 'In Progress' },
  RESOLVED: { variant: 'success', label: 'Resolved' },

  // Bill statuses
  PAID: { variant: 'success', label: 'Paid' },
  OVERDUE: { variant: 'danger', label: 'Overdue' },

  // Payment statuses
  COMPLETED: { variant: 'success', label: 'Completed' },
  FAILED: { variant: 'danger', label: 'Failed' },

  // Flat occupancy
  OCCUPIED: { variant: 'success', label: 'Occupied' },
  VACANT: { variant: 'neutral', label: 'Vacant' },

  // Active
  ACTIVE: { variant: 'success', label: 'Active' },
  INACTIVE: { variant: 'neutral', label: 'Inactive' },
}

const variantStyles: Record<NonNullable<StatusBadgeProps['variant']>, string> = {
  default: 'bg-secondary text-secondary-foreground',
  success: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  warning: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  danger: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  info: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  neutral: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
}

export function StatusBadge({ status, variant, className }: StatusBadgeProps) {
  const mapping = statusMap[status]
  const effectiveVariant = variant || mapping?.variant || 'default'
  const label = mapping?.label || status

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap',
        variantStyles[effectiveVariant],
        className
      )}
    >
      {label}
    </span>
  )
}
