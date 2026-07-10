'use client'

import { useEffect, useState } from 'react'
import { Shield, UserCheck, LogIn, LogOut, QrCode, KeyRound, CheckCircle2, Activity } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader } from '@/components/shared/page-header'
import { Loading } from '@/components/shared/loading'
import { StatCard } from '@/components/shared/stat-card'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { StatusBadge } from '@/components/shared/status-badge'
import { VisitorTrendChart } from '@/components/dashboard/charts'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { formatDateTime, formatTime } from '@/lib/helpers'

interface GuardData {
  stats: {
    checkedInToday: number
    pendingApprovals: number
    totalVisitorsToday: number
    completedToday: number
  }
  charts: {
    visitorTrend: { date: string; entries: number; exits: number }[]
  }
  recent: {
    visitors: Array<{
      id: string
      visitorName: string
      mobileNumber: string
      purposeOfVisit: string
      status: string
      entryTime: string | null
      exitTime: string | null
      createdAt: string
      flat: { flatNumber: string; tower: string }
      resident: { name: string; phone: string }
    }>
    activeVisitors: Array<{
      id: string
      visitorName: string
      mobileNumber: string
      purposeOfVisit: string
      entryTime: string | null
      flat: { flatNumber: string; tower: string }
      resident: { name: string; phone: string }
    }>
  }
}

export function GuardDashboard({ onNavigate }: { onNavigate: (section: string) => void }) {
  const [data, setData] = useState<GuardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<GuardData>('/dashboard/guard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading || !data) return <Loading fullScreen message="Loading security dashboard..." />

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Security Guard Dashboard"
        description="Manage visitor entry, exit, and verification"
        icon={Shield}
        action={
          <Button onClick={() => onNavigate('scan')}>
            <QrCode className="h-4 w-4 mr-2" />Verify / Scan
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard title="Checked In Today" value={data.stats.checkedInToday} icon={LogIn} color="green" />
        <StatCard title="Pending Approvals" value={data.stats.pendingApprovals} icon={UserCheck} color="amber" />
        <StatCard title="Today's Visitors" value={data.stats.totalVisitorsToday} icon={Activity} color="blue" />
        <StatCard title="Completed Today" value={data.stats.completedToday} icon={LogOut} color="purple" />
      </div>

      {/* Active Visitors */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Currently Inside ({data.recent.activeVisitors.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {data.recent.activeVisitors.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No visitors currently inside</p>
          ) : (
            <div className="space-y-2">
              {data.recent.activeVisitors.map(v => (
                <div key={v.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-emerald-50/50 dark:bg-emerald-950/20">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{v.visitorName}</p>
                    <p className="text-xs text-muted-foreground">Visiting {v.flat.flatNumber} ({v.resident.name})</p>
                    <p className="text-xs text-muted-foreground">Entered: {v.entryTime ? formatTime(v.entryTime) : '-'}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      try {
                        await api.put(`/visitors/${v.id}/checkout`, {})
                        toast.success('Visitor checked out')
                        window.location.reload()
                      } catch (err) {
                        toast.error('Failed to checkout')
                      }
                    }}
                  >
                    <LogOut className="h-3.5 w-3.5 mr-1" /> Check Out
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Visitor Trend */}
      <VisitorTrendChart
        data={data.charts.visitorTrend}
        title="Visitor Activity (7 days)"
        description="Entries and exits"
      />

      {/* Recent Visitors */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-base">Recent Visitors</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => onNavigate('visitors')}>View All</Button>
        </CardHeader>
        <CardContent className="pt-0">
          {data.recent.visitors.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No recent visitors</p>
          ) : (
            <div className="space-y-2">
              {data.recent.visitors.map(v => (
                <div key={v.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{v.visitorName}</p>
                    <p className="text-xs text-muted-foreground">
                      {v.flat.flatNumber} • {v.purposeOfVisit} • {formatDateTime(v.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={v.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
