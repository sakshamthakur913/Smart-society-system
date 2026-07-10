'use client'

import { useEffect, useState } from 'react'
import { Bell, CheckCircle2, Info, AlertTriangle, XCircle, Check } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader } from '@/components/shared/page-header'
import { Loading } from '@/components/shared/loading'
import { EmptyState } from '@/components/shared/empty-state'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/helpers'
import { cn } from '@/lib/utils'

interface Notification {
  id: string
  title: string
  message: string
  type: string
  read: boolean
  link: string | null
  createdAt: string
}

const typeConfig = {
  INFO: { icon: Info, color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  SUCCESS: { icon: CheckCircle2, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  WARNING: { icon: AlertTriangle, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  ERROR: { icon: XCircle, color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
} as const

export function NotificationsSection() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  const fetchNotifications = async () => {
    setLoading(true)
    try {
      const res = await api.get<{ notifications: Notification[] }>('/notifications')
      setNotifications(res.notifications)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchNotifications() }, [])

  const markAsRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`, {})
      setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n))
    } catch (err) {
      console.error(err)
    }
  }

  const markAllAsRead = async () => {
    const unread = notifications.filter(n => !n.read)
    await Promise.all(unread.map(n => api.put(`/notifications/${n.id}/read`, {})))
    setNotifications(notifications.map(n => ({ ...n, read: true })))
  }

  if (loading) return <Loading fullScreen message="Loading notifications..." />

  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Notifications"
        description={`${unreadCount} unread of ${notifications.length} total`}
        icon={Bell}
        action={unreadCount > 0 && (
          <Button variant="outline" onClick={markAllAsRead}>
            <Check className="h-4 w-4 mr-2" />Mark all as read
          </Button>
        )}
      />

      {notifications.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState icon={Bell} title="No notifications" description="You're all caught up!" />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => {
            const config = typeConfig[n.type as keyof typeof typeConfig] || typeConfig.INFO
            const Icon = config.icon
            return (
              <Card key={n.id} className={cn('card-hover', !n.read && 'border-l-4 border-l-primary')}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={cn('p-2 rounded-lg shrink-0', config.color)}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className={cn('text-sm font-medium', !n.read && 'font-bold')}>{n.title}</p>
                          <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                          <p className="text-xs text-muted-foreground mt-1">{formatDateTime(n.createdAt)}</p>
                        </div>
                        {!n.read && (
                          <Button variant="ghost" size="sm" onClick={() => markAsRead(n.id)} className="shrink-0">
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
