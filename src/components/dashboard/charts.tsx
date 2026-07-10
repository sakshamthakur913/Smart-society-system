'use client'

import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

interface ChartCardProps {
  title: string
  description?: string
  children: React.ReactNode
  className?: string
}

export function ChartCard({ title, description, children, className }: ChartCardProps) {
  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          {children as React.ReactElement}
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

interface TrendChartProps {
  data: { date: string; count: number }[]
  title?: string
  description?: string
  color?: string
}

export function VisitorTrendChart({ data, title = 'Visitor Trend', description = 'Last 7 days', color = '#2563eb' }: TrendChartProps) {
  return (
    <ChartCard title={title} description={description}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.3} />
            <stop offset="95%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#9ca3af" />
        <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" allowDecimals={false} />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '12px',
          }}
        />
        <Area type="monotone" dataKey="count" stroke={color} fillOpacity={1} fill="url(#colorVisitors)" strokeWidth={2} name="Visitors" />
      </AreaChart>
    </ChartCard>
  )
}

interface CollectionChartProps {
  data: { month: string; amount: number }[]
  title?: string
  description?: string
}

export function CollectionChart({ data, title = 'Monthly Collection', description = 'Last 6 months' }: CollectionChartProps) {
  return (
    <ChartCard title={title} description={description}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
        <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9ca3af" />
        <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '12px',
          }}
          formatter={(value: number) => [`₹${value.toLocaleString('en-IN')}`, 'Collected']}
        />
        <Bar dataKey="amount" fill="#2563eb" radius={[4, 4, 0, 0]} name="Amount" />
      </BarChart>
    </ChartCard>
  )
}

interface CategoryChartProps {
  data: { category: string; count: number }[]
  title?: string
  description?: string
}

export function ComplaintCategoryChart({ data, title = 'Complaints by Category', description = 'Distribution' }: CategoryChartProps) {
  const formatted = data.map(d => ({ ...d, category: d.category.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) }))
  return (
    <ChartCard title={title} description={description}>
      <PieChart>
        <Pie
          data={formatted}
          dataKey="count"
          nameKey="category"
          cx="50%"
          cy="50%"
          outerRadius={80}
          innerRadius={40}
          paddingAngle={2}
        >
          {formatted.map((_, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '12px',
          }}
        />
        <Legend wrapperStyle={{ fontSize: '11px' }} />
      </PieChart>
    </ChartCard>
  )
}

interface StatusChartProps {
  data: { status: string; count: number }[]
  title?: string
  description?: string
}

export function ComplaintStatusChart({ data, title = 'Complaint Status', description = 'Distribution' }: StatusChartProps) {
  const formatted = data.map(d => ({ ...d, status: d.status.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) }))
  const statusColors: Record<string, string> = {
    Pending: '#f59e0b',
    'In Progress': '#3b82f6',
    Resolved: '#10b981',
    Rejected: '#ef4444',
  }
  return (
    <ChartCard title={title} description={description}>
      <BarChart data={formatted} layout="vertical" margin={{ top: 10, right: 10, left: 30, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 12 }} stroke="#9ca3af" allowDecimals={false} />
        <YAxis dataKey="status" type="category" tick={{ fontSize: 12 }} stroke="#9ca3af" width={80} />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '12px',
          }}
        />
        <Bar dataKey="count" radius={[0, 4, 4, 0]}>
          {formatted.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={statusColors[entry.status] || '#2563eb'} />
          ))}
        </Bar>
      </BarChart>
    </ChartCard>
  )
}

interface GrowthChartProps {
  data: { month: string; count: number }[]
  title?: string
  description?: string
}

export function ResidentGrowthChart({ data, title = 'Resident Growth', description = 'Cumulative (last 6 months)' }: GrowthChartProps) {
  return (
    <ChartCard title={title} description={description}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
        <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9ca3af" />
        <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" allowDecimals={false} />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '12px',
          }}
        />
        <Line type="monotone" dataKey="count" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} name="Residents" />
      </LineChart>
    </ChartCard>
  )
}

interface PaymentMethodChartProps {
  data: { method: string; amount: number; count: number }[]
  title?: string
  description?: string
}

export function PaymentMethodChart({ data, title = 'Payment Methods', description = 'Breakdown' }: PaymentMethodChartProps) {
  const formatted = data.map(d => ({
    ...d,
    method: d.method.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase())
  }))
  return (
    <ChartCard title={title} description={description}>
      <PieChart>
        <Pie
          data={formatted}
          dataKey="amount"
          nameKey="method"
          cx="50%"
          cy="50%"
          outerRadius={80}
          paddingAngle={2}
        >
          {formatted.map((_, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '12px',
          }}
          formatter={(value: number) => [`₹${value.toLocaleString('en-IN')}`, 'Amount']}
        />
        <Legend wrapperStyle={{ fontSize: '11px' }} />
      </PieChart>
    </ChartCard>
  )
}
