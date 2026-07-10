import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { id } = await params
  const notice = await db.notice.findUnique({
    where: { id },
    include: { createdBy: { select: { name: true, role: true } } }
  })

  if (!notice) return errorResponse('Notice not found', 404)
  return successResponse(notice)
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  const { id } = await params
  const body = await req.json()
  const { title, content, category, pinned, active } = body

  const notice = await db.notice.findUnique({ where: { id } })
  if (!notice) return errorResponse('Notice not found', 404)

  const updated = await db.notice.update({
    where: { id },
    data: {
      ...(title && { title }),
      ...(content && { content }),
      ...(category && { category }),
      ...(pinned !== undefined && { pinned }),
      ...(active !== undefined && { active }),
    },
    include: { createdBy: { select: { name: true, role: true } } }
  })

  return successResponse(updated)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  const { id } = await params
  await db.notice.delete({ where: { id } })
  return successResponse({ message: 'Notice deleted successfully' })
}
