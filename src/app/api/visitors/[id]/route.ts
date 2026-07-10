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
  const visitor = await db.visitor.findUnique({
    where: { id },
    include: {
      flat: { select: { flatNumber: true, tower: true } },
      resident: { select: { name: true, phone: true } },
      approvedBy: { select: { name: true } },
      visitorLogs: { orderBy: { timestamp: 'desc' } },
    }
  })

  if (!visitor) return errorResponse('Visitor not found', 404)
  return successResponse(visitor)
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { id } = await params
  const body = await req.json()
  const { status, remarks } = body

  const visitor = await db.visitor.findUnique({ where: { id } })
  if (!visitor) return errorResponse('Visitor not found', 404)

  // Only admin/guard can change visitor status directly
  if (!['ADMIN', 'GUARD'].includes(authUser.role)) {
    // Residents can cancel/reject their own pre-approved visitors
    if (authUser.role === 'RESIDENT') {
      const resident = await db.resident.findUnique({ where: { userId: authUser.id } })
      if (visitor.residentId !== resident?.id) return forbiddenResponse()
      if (status === 'REJECTED') {
        const updated = await db.visitor.update({
          where: { id },
          data: { status: 'REJECTED', remarks: remarks || 'Cancelled by resident' }
        })
        return successResponse(updated)
      }
    }
    return forbiddenResponse()
  }

  const updateData: Record<string, unknown> = {}
  if (status) updateData.status = status
  if (remarks !== undefined) updateData.remarks = remarks

  const updated = await db.visitor.update({
    where: { id },
    data: updateData,
    include: {
      flat: { select: { flatNumber: true, tower: true } },
      resident: { select: { name: true, phone: true } },
    }
  })

  return successResponse(updated)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (!['ADMIN', 'RESIDENT'].includes(authUser.role)) return forbiddenResponse()

  const { id } = await params
  const visitor = await db.visitor.findUnique({ where: { id } })
  if (!visitor) return errorResponse('Visitor not found', 404)

  if (authUser.role === 'RESIDENT') {
    const resident = await db.resident.findUnique({ where: { userId: authUser.id } })
    if (visitor.residentId !== resident?.id) return forbiddenResponse()
    if (visitor.status !== 'PRE_APPROVED') {
      return errorResponse('Cannot delete visitor that has already been processed', 400)
    }
  }

  await db.visitor.delete({ where: { id } })
  return successResponse({ message: 'Visitor pass deleted successfully' })
}
