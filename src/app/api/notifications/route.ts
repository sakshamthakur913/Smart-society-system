import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, errorResponse } from '@/lib/auth-middleware'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const unreadOnly = searchParams.get('unread') === 'true'

  const where: Record<string, unknown> = { userId: authUser.id }
  if (unreadOnly) where.read = false

  const notifications = await db.notification.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  const unreadCount = await db.notification.count({
    where: { userId: authUser.id, read: false }
  })

  return successResponse({ notifications, unreadCount })
}
