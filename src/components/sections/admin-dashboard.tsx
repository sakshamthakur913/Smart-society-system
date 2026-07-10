'use client'

import { useEffect, useState } from 'react'
import { Users, Building2, Home, UserCheck, MessageSquare, CheckCircle2, IndianRupee, Receipt, Briefcase, TrendingUp, Activity } from 'lucide-react'
import { api } from '@/lib/api-client'
import { StatCard } from '@/components/shared/stat-card'
import { PageHeader } from '@/components/shared/page-header'
import { Loading } from '@/components/shared/loading'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  VisitorTrendChart, CollectionChart, ComplaintCategoryChart,
  ComplaintStatusChart, ResidentGrowthChart, PaymentMethodChart
} from '@/components/dashboard/charts'
import { formatCurrency, formatDateTime } from '@/lib/helpers'

interface AdminDashboardData {
  stats: {
    totalResidents: number
    totalFlats: number
    occupiedFlats: number
    vacantFlats: number
    todaysVisitors: number
    pendingComplaints: number
    resolvedComplaints: number
    inProgressComplaints: number
    monthlyCollection: number
    pendingPayments: number
    totalStaff: number
    activeStaff: number
  }
  charts: {
    visitorTrend: { date: string; count: number }[]
    complaintsByCategory: { category: string; count: number }[]
    complaintsByStatus: { status: string; count: number }[]
    monthlyCollection: { month: string; amount: number }[]
    residentGrowth: { month: string; count: number }[]
    paymentMethods: { method: string; amount: number; count: number }[]
  }
  recent: {
    visitors: Array<{ id: string; visitorName: string; status: string; createdAt: string; flat: { flatNumber: string } }>
    complaints: Array<{ id: string; complaintId: string; title: string; status: string; createdAt: string; resident: { name: string } | null }>
  }
}

export function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<AdminDashboardData>('/dashboard/admin')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading || !data) return <Loading fullScreen message="Loading admin dashboard..." />

  const { stats, charts, recent } = data

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Admin Dashboard"
        description="Complete overview of society operations"
        icon={Building2}
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard title="Total Residents" value={stats.totalResidents} icon={Users} color="blue" />
        <StatCard title="Total Flats" value={stats.totalFlats} icon={Building2} color="purple" />
        <StatCard title="Occupied" value={stats.occupiedFlats} icon={Home} color="green" description={`${stats.vacantFlats} vacant`} />
        <StatCard title="Today's Visitors" value={stats.todaysVisitors} icon={UserCheck} color="teal" />
        <StatCard title="Pending Complaints" value={stats.pendingComplaints} icon={MessageSquare} color="amber" />
        <StatCard title="Resolved" value={stats.resolvedComplaints} icon={CheckCircle2} color="green" description={`${stats.inProgressComplaints} in progress`} />
        <StatCard title="Monthly Collection" value={formatCurrency(stats.monthlyCollection)} icon={IndianRupee} color="teal" />
        <StatCard title="Pending Payments" value={stats.pendingPayments} icon={Receipt} color="red" />
        <StatCard title="Total Staff" value={stats.totalStaff} icon={Briefcase} color="purple" description={`${stats.activeStaff} active`} />
        <StatCard title="Occupancy Rate" value={`${((stats.occupiedFlats / stats.totalFlats) * 100).toFixed(0)}%`} icon={TrendingUp} color="blue" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <VisitorTrendChart data={charts.visitorTrend} />
        <CollectionChart data={charts.monthlyCollection} />
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ComplaintCategoryChart data={charts.complaintsByCategory} />
        <ComplaintStatusChart data={charts.complaintsByStatus} />
        <ResidentGrowthChart data={charts.residentGrowth} />
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-primary" />
              Recent Visitors
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {recent.visitors.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No recent visitors</p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {recent.visitors.map(v => (
                  <div key={v.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{v.visitorName}</p>
                      <p className="text-xs text-muted-foreground">Flat {v.flat.flatNumber} • {formatDateTime(v.createdAt)}</p>
                    </div>
                    <StatusBadge status={v.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              Recent Complaints
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {recent.complaints.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No recent complaints</p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {recent.complaints.map(c => (
                  <div key={c.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{c.title}</p>
                      <p className="text-xs text-muted-foreground">{c.complaintId} • {c.resident?.name || 'Unknown'} • {formatDateTime(c.createdAt)}</p>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment Methods */}
      <PaymentMethodChart data={charts.paymentMethods} />
    </div>
  )
}
