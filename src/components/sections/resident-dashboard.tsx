'use client'

import { useEffect, useState } from 'react'
import { Home, Receipt, CheckCircle2, AlertCircle, UserCheck, Bell, CreditCard, MessageSquare, TrendingUp } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader } from '@/components/shared/page-header'
import { Loading } from '@/components/shared/loading'
import { StatCard } from '@/components/shared/stat-card'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/status-badge'
import { CollectionChart } from '@/components/dashboard/charts'
import { formatCurrency, formatDateTime, getMonthName } from '@/lib/helpers'
import { useAuthStore } from '@/lib/store'
import { SectionKey } from '@/lib/navigation'
import Link from 'next/link'

interface ResidentData {
  resident: {
    id: string
    residentId: string
    name: string
    email: string
    phone: string
    flat: { flatNumber: string; tower: string; flatType: string; area: number } | null
  }
  stats: {
    pendingBills: number
    paidBills: number
    totalPaid: number
    activeComplaints: number
    resolvedComplaints: number
    upcomingVisitors: number
    activeNotices: number
  }
  charts: {
    paymentTrend: { month: string; amount: number }[]
  }
  recent: {
    payments: Array<{ id: string; amount: number; paymentMethod: string; createdAt: string; bill: { billNumber: string; month: number; year: number } | null }>
    complaints: Array<{ id: string; complaintId: string; title: string; status: string; createdAt: string }>
  }
}

export function ResidentDashboard({ onNavigate }: { onNavigate: (section: SectionKey) => void }) {
  const { user } = useAuthStore()
  const [data, setData] = useState<ResidentData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<ResidentData>('/dashboard/resident')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading || !data) return <Loading fullScreen message="Loading your dashboard..." />

  const { resident, stats, charts, recent } = data

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={`Welcome, ${user?.name?.split(' ')[0] || 'Resident'}!`}
        description={`Resident of ${resident.flat ? `Flat ${resident.flat.flatNumber}, Tower ${resident.flat.tower}` : 'unassigned flat'}`}
        icon={Home}
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard title="Pending Bills" value={stats.pendingBills} icon={Receipt} color="amber" />
        <StatCard title="Paid Bills" value={stats.paidBills} icon={CheckCircle2} color="green" />
        <StatCard title="Total Paid" value={formatCurrency(stats.totalPaid)} icon={CreditCard} color="blue" />
        <StatCard title="Active Complaints" value={stats.activeComplaints} icon={MessageSquare} color="red" />
        <StatCard title="Resolved" value={stats.resolvedComplaints} icon={CheckCircle2} color="green" />
        <StatCard title="Upcoming Visitors" value={stats.upcomingVisitors} icon={UserCheck} color="teal" />
        <StatCard title="Active Notices" value={stats.activeNotices} icon={Bell} color="purple" />
        <StatCard title="Flat" value={resident.flat?.flatNumber || '-'} icon={Home} color="blue" description={resident.flat?.flatType} />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <QuickAction icon={Receipt} label="Pay Bills" onClick={() => onNavigate('myBills')} color="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" />
        <QuickAction icon={MessageSquare} label="File Complaint" onClick={() => onNavigate('myComplaints')} color="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" />
        <QuickAction icon={UserCheck} label="Pre-Approve Visitor" onClick={() => onNavigate('myVisitors')} color="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" />
        <QuickAction icon={Bell} label="View Notices" onClick={() => onNavigate('notices')} color="bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Payments */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Payments</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('myPayments')}>View All</Button>
          </CardHeader>
          <CardContent className="pt-0">
            {recent.payments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No payments yet</p>
            ) : (
              <div className="space-y-3">
                {recent.payments.map(p => (
                  <div key={p.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{p.bill ? `${getMonthName(p.bill.month).substring(0, 3)} ${p.bill.year}` : 'Payment'}</p>
                      <p className="text-xs text-muted-foreground">{p.paymentMethod} • {formatDateTime(p.createdAt)}</p>
                    </div>
                    <span className="text-sm font-bold text-emerald-600">{formatCurrency(p.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Complaints */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Complaints</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('myComplaints')}>View All</Button>
          </CardHeader>
          <CardContent className="pt-0">
            {recent.complaints.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No complaints filed</p>
            ) : (
              <div className="space-y-3">
                {recent.complaints.map(c => (
                  <div key={c.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{c.title}</p>
                      <p className="text-xs text-muted-foreground">{c.complaintId} • {formatDateTime(c.createdAt)}</p>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment Trend */}
      {charts.paymentTrend.some(p => p.amount > 0) && (
        <CollectionChart data={charts.paymentTrend} title="Your Payment History" description="Last 6 months" />
      )}

      {/* Flat Info */}
      {resident.flat && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Your Flat Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <InfoItem label="Flat Number" value={resident.flat.flatNumber} />
              <InfoItem label="Tower" value={resident.flat.tower} />
              <InfoItem label="Type" value={resident.flat.flatType} />
              <InfoItem label="Area" value={`${resident.flat.area} sq ft`} />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function QuickAction({ icon: Icon, label, onClick, color }: {
  icon: typeof Receipt
  label: string
  onClick: () => void
  color: string
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border bg-card hover:border-primary hover:shadow-md transition-all"
    >
      <div className={`p-2.5 rounded-lg ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <span className="text-xs font-medium text-center">{label}</span>
    </button>
  )
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-lg border">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-bold mt-0.5">{value}</p>
    </div>
  )
}
