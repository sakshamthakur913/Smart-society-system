import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, errorResponse } from '@/lib/auth-middleware'

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { id } = await params
  const notification = await db.notification.findUnique({ where: { id } })

  if (!notification) return errorResponse('Notification not found', 404)
  if (notification.userId !== authUser.id) return errorResponse('Unauthorized', 403)

  const updated = await db.notification.update({
    where: { id },
    data: { read: true }
  })

  return successResponse(updated)
}
