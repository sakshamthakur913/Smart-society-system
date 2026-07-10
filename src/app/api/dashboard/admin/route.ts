import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse } from '@/lib/auth-middleware'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const [
    totalResidents,
    totalFlats,
    occupiedFlats,
    todaysVisitors,
    pendingComplaints,
    resolvedComplaints,
    inProgressComplaints,
    monthlyCollectionAggregate,
    pendingBills,
    totalStaff,
    activeStaff,
    visitorsTrend,
    complaintsByCategory,
    complaintsByStatus,
    monthlyPayments,
    residentGrowth,
    recentVisitors,
    recentComplaints,
    paymentMethodsBreakdown,
  ] = await Promise.all([
    db.resident.count(),
    db.flat.count(),
    db.flat.count({ where: { occupancyStatus: 'OCCUPIED' } }),
    db.visitor.count({ where: { createdAt: { gte: startOfToday } } }),
    db.complaint.count({ where: { status: 'PENDING' } }),
    db.complaint.count({ where: { status: 'RESOLVED' } }),
    db.complaint.count({ where: { status: 'IN_PROGRESS' } }),
    db.payment.aggregate({ _sum: { amount: true }, where: { createdAt: { gte: startOfMonth } } }),
    db.maintenanceBill.count({ where: { status: { in: ['PENDING', 'OVERDUE'] } } }),
    db.staff.count(),
    db.staff.count({ where: { active: true } }),
    // Visitors last 7 days
    db.visitor.findMany({
      where: { createdAt: { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } },
      select: { createdAt: true, status: true }
    }),
    db.complaint.groupBy({ by: ['category'], _count: true }),
    db.complaint.groupBy({ by: ['status'], _count: true }),
    db.payment.findMany({
      where: { createdAt: { gte: new Date(now.getFullYear(), now.getMonth() - 5, 1) } },
      select: { amount: true, createdAt: true }
    }),
    db.resident.findMany({
      select: { createdAt: true },
      orderBy: { createdAt: 'asc' }
    }),
    db.visitor.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { flat: { select: { flatNumber: true } }, resident: { select: { name: true } } }
    }),
    db.complaint.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { resident: { select: { name: true } } }
    }),
    db.payment.groupBy({ by: ['paymentMethod'], _sum: { amount: true }, _count: true }),
  ])

  // Process visitors trend (last 7 days)
  const visitorTrendData: { date: string; count: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
    const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000)
    const count = visitorsTrend.filter(v => v.createdAt >= dayStart && v.createdAt < dayEnd).length
    visitorTrendData.push({
      date: dayStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      count,
    })
  }

  // Process monthly collection (last 6 months)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const collectionData: { month: string; amount: number }[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const monthStart = new Date(d.getFullYear(), d.getMonth(), 1)
    const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 1)
    const amount = monthlyPayments
      .filter(p => p.createdAt >= monthStart && p.createdAt < monthEnd)
      .reduce((sum, p) => sum + p.amount, 0)
    collectionData.push({ month: monthNames[d.getMonth()], amount })
  }

  // Process resident growth (cumulative, last 6 months)
  const residentGrowthData: { month: string; count: number }[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 1)
    const count = residentGrowth.filter(r => r.createdAt < monthEnd).length
    residentGrowthData.push({ month: monthNames[d.getMonth()], count })
  }

  return successResponse({
    stats: {
      totalResidents,
      totalFlats,
      occupiedFlats,
      vacantFlats: totalFlats - occupiedFlats,
      todaysVisitors,
      pendingComplaints,
      resolvedComplaints,
      inProgressComplaints,
      monthlyCollection: monthlyCollectionAggregate._sum.amount || 0,
      pendingPayments: pendingBills,
      totalStaff,
      activeStaff,
    },
    charts: {
      visitorTrend: visitorTrendData,
      complaintsByCategory: complaintsByCategory.map(c => ({ category: c.category, count: c._count })),
      complaintsByStatus: complaintsByStatus.map(c => ({ status: c.status, count: c._count })),
      monthlyCollection: collectionData,
      residentGrowth: residentGrowthData,
      paymentMethods: paymentMethodsBreakdown.map(p => ({
        method: p.paymentMethod,
        amount: p._sum.amount || 0,
        count: p._count,
      })),
    },
    recent: {
      visitors: recentVisitors,
      complaints: recentComplaints,
    }
  })
}
