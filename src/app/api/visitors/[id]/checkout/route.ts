import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'

// Check-in visitor (entry)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (!['GUARD', 'ADMIN'].includes(authUser.role)) return forbiddenResponse()

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const { remarks } = body

  const visitor = await db.visitor.findUnique({ where: { id } })
  if (!visitor) return errorResponse('Visitor not found', 404)

  if (visitor.status !== 'PRE_APPROVED') {
    return errorResponse(`Cannot check-in visitor with status: ${visitor.status}`, 400)
  }

  const now = new Date()
  const updated = await db.visitor.update({
    where: { id },
    data: {
      status: 'CHECKED_IN',
      entryTime: now,
    },
    include: {
      flat: { select: { flatNumber: true, tower: true } },
      resident: { select: { name: true, phone: true } },
    }
  })

  await db.visitorLog.create({
    data: {
      visitorId: id,
      action: 'ENTRY',
      verifiedById: authUser.id,
      remarks: remarks || 'Entry verified by security',
    }
  })

  return successResponse({ ...updated, message: 'Visitor checked in successfully' })
}

// Check-out visitor (exit) - via PUT
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (!['GUARD', 'ADMIN'].includes(authUser.role)) return forbiddenResponse()

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const { remarks } = body

  const visitor = await db.visitor.findUnique({ where: { id } })
  if (!visitor) return errorResponse('Visitor not found', 404)

  if (visitor.status !== 'CHECKED_IN') {
    return errorResponse(`Cannot check-out visitor with status: ${visitor.status}`, 400)
  }

  const now = new Date()
  const updated = await db.visitor.update({
    where: { id },
    data: {
      status: 'CHECKED_OUT',
      exitTime: now,
    },
    include: {
      flat: { select: { flatNumber: true, tower: true } },
      resident: { select: { name: true, phone: true } },
    }
  })

  await db.visitorLog.create({
    data: {
      visitorId: id,
      action: 'EXIT',
      verifiedById: authUser.id,
      remarks: remarks || 'Exit verified by security',
    }
  })

  return successResponse({ ...updated, message: 'Visitor checked out successfully' })
}
