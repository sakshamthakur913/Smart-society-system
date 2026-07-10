import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse } from '@/lib/auth-middleware'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'GUARD') return forbiddenResponse()

  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  const [
    checkedInToday,
    pendingApprovals,
    totalVisitorsToday,
    completedToday,
    recentVisitorLogs,
    activeVisitors,
    visitorsTrend,
  ] = await Promise.all([
    db.visitor.count({ where: { status: 'CHECKED_IN', entryTime: { gte: startOfToday } } }),
    db.visitor.count({ where: { status: 'PRE_APPROVED' } }),
    db.visitor.count({ where: { createdAt: { gte: startOfToday } } }),
    db.visitor.count({ where: { status: 'CHECKED_OUT', exitTime: { gte: startOfToday } } }),
    db.visitor.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        flat: { select: { flatNumber: true, tower: true } },
        resident: { select: { name: true } },
      }
    }),
    db.visitor.findMany({
      where: { status: 'CHECKED_IN' },
      include: {
        flat: { select: { flatNumber: true, tower: true } },
        resident: { select: { name: true, phone: true } },
      },
      orderBy: { entryTime: 'desc' }
    }),
    db.visitor.findMany({
      where: { createdAt: { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } },
      select: { createdAt: true, status: true }
    }),
  ])

  // Process visitors trend (last 7 days)
  const visitorTrendData: { date: string; entries: number; exits: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
    const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000)
    const dayVisitors = visitorsTrend.filter(v => v.createdAt >= dayStart && v.createdAt < dayEnd)
    visitorTrendData.push({
      date: dayStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      entries: dayVisitors.filter(v => v.status === 'CHECKED_IN' || v.status === 'CHECKED_OUT').length,
      exits: dayVisitors.filter(v => v.status === 'CHECKED_OUT').length,
    })
  }

  return successResponse({
    stats: {
      checkedInToday,
      pendingApprovals,
      totalVisitorsToday,
      completedToday,
    },
    charts: {
      visitorTrend: visitorTrendData,
    },
    recent: {
      visitors: recentVisitorLogs,
      activeVisitors,
    }
  })
}
