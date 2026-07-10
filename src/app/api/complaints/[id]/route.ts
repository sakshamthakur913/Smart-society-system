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
  const complaint = await db.complaint.findUnique({
    where: { id },
    include: {
      resident: { select: { name: true, residentId: true, flat: { select: { flatNumber: true } } } },
      raisedBy: { select: { name: true, email: true } },
      assignedTo: { select: { name: true, email: true } },
    }
  })

  if (!complaint) return errorResponse('Complaint not found', 404)
  return successResponse(complaint)
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { id } = await params
  const body = await req.json()
  const { status, assignedToId, remarks, title, description, category } = body

  const complaint = await db.complaint.findUnique({ where: { id } })
  if (!complaint) return errorResponse('Complaint not found', 404)

  // Resident can only update their own complaint's title/desc if still PENDING
  if (authUser.role === 'RESIDENT') {
    const resident = await db.resident.findUnique({ where: { userId: authUser.id } })
    if (complaint.residentId !== resident?.id) return forbiddenResponse()
    if (complaint.status !== 'PENDING') return errorResponse('Cannot modify complaint that is already being processed', 400)

    const updated = await db.complaint.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description && { description }),
        ...(category && { category }),
      }
    })
    return successResponse(updated)
  }

  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  const updateData: Record<string, unknown> = {}
  if (status) {
    updateData.status = status
    if (status === 'RESOLVED') updateData.resolvedAt = new Date()
    if (status !== 'RESOLVED' && status !== 'REJECTED') updateData.resolvedAt = null
  }
  if (assignedToId !== undefined) updateData.assignedToId = assignedToId || null
  if (remarks !== undefined) updateData.remarks = remarks
  if (title) updateData.title = title
  if (description) updateData.description = description
  if (category) updateData.category = category

  const updated = await db.complaint.update({
    where: { id },
    data: updateData,
    include: {
      resident: { select: { name: true, userId: true, residentId: true, flat: { select: { flatNumber: true } } } },
      assignedTo: { select: { name: true } },
    }
  })

  // Notify resident about status change
  if (status && updated.resident) {
    await db.notification.create({
      data: {
        userId: updated.resident.userId,
        title: `Complaint ${complaint.complaintId} - ${status}`,
        message: remarks || `Your complaint status has been updated to: ${status}`,
        type: status === 'RESOLVED' ? 'SUCCESS' : (status === 'REJECTED' ? 'ERROR' : 'INFO'),
        read: false,
      }
    })
  }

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
  await db.complaint.delete({ where: { id } })
  return successResponse({ message: 'Complaint deleted successfully' })
}
