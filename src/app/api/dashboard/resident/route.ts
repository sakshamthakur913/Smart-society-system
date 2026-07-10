import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'RESIDENT') return forbiddenResponse()

  const resident = await db.resident.findUnique({
    where: { userId: authUser.id },
    include: { flat: true }
  })

  if (!resident) return errorResponse('Resident profile not found', 404)

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const [
    pendingBills,
    paidBillsCount,
    totalPaidAmount,
    activeComplaints,
    resolvedComplaintsCount,
    upcomingVisitors,
    activeNotices,
    recentPayments,
    recentComplaints,
    paymentHistory,
  ] = await Promise.all([
    db.maintenanceBill.count({
      where: { flatId: resident.flatId, status: { in: ['PENDING', 'OVERDUE'] } }
    }),
    db.maintenanceBill.count({
      where: { flatId: resident.flatId, status: 'PAID' }
    }),
    db.payment.aggregate({
      _sum: { amount: true },
      where: { residentId: resident.id }
    }),
    db.complaint.count({
      where: { residentId: resident.id, status: { in: ['PENDING', 'IN_PROGRESS'] } }
    }),
    db.complaint.count({
      where: { residentId: resident.id, status: 'RESOLVED' }
    }),
    db.visitor.count({
      where: { residentId: resident.id, status: 'PRE_APPROVED' }
    }),
    db.notice.count({ where: { active: true } }),
    db.payment.findMany({
      where: { residentId: resident.id },
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { bill: { select: { billNumber: true, month: true, year: true } } }
    }),
    db.complaint.findMany({
      where: { residentId: resident.id },
      take: 5,
      orderBy: { createdAt: 'desc' }
    }),
    db.payment.findMany({
      where: { residentId: resident.id, createdAt: { gte: new Date(now.getFullYear(), now.getMonth() - 5, 1) } },
      orderBy: { createdAt: 'asc' },
      select: { amount: true, createdAt: true }
    }),
  ])

  // Monthly payment trend
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const paymentTrend: { month: string; amount: number }[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const monthStart = new Date(d.getFullYear(), d.getMonth(), 1)
    const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 1)
    const amount = paymentHistory
      .filter(p => p.createdAt >= monthStart && p.createdAt < monthEnd)
      .reduce((sum, p) => sum + p.amount, 0)
    paymentTrend.push({ month: monthNames[d.getMonth()], amount })
  }

  return successResponse({
    resident,
    stats: {
      pendingBills,
      paidBills: paidBillsCount,
      totalPaid: totalPaidAmount._sum.amount || 0,
      activeComplaints,
      resolvedComplaints: resolvedComplaintsCount,
      upcomingVisitors,
      activeNotices,
    },
    charts: {
      paymentTrend,
    },
    recent: {
      payments: recentPayments,
      complaints: recentComplaints,
    }
  })
}
