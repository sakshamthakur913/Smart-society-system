import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  const { id } = await params
  const staff = await db.staff.findUnique({
    where: { id },
    include: {
      user: { select: { email: true, phone: true, avatar: true, lastLogin: true } },
      attendanceRecords: { orderBy: { date: 'desc' }, take: 30 }
    }
  })

  if (!staff) return errorResponse('Staff not found', 404)
  return successResponse(staff)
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
  const { name, email, phone, department, position, salary, joinDate, active } = body

  const staff = await db.staff.findUnique({ where: { id } })
  if (!staff) return errorResponse('Staff not found', 404)

  if (email && email !== staff.email) {
    const existing = await db.staff.findUnique({ where: { email: email.toLowerCase() } })
    if (existing) return errorResponse('Email already in use', 409)
  }

  const updated = await db.staff.update({
    where: { id },
    data: {
      ...(name && { name }),
      ...(email && { email: email.toLowerCase() }),
      ...(phone && { phone }),
      ...(department && { department }),
      ...(position && { position }),
      ...(salary !== undefined && { salary: parseFloat(salary) }),
      ...(joinDate && { joinDate: new Date(joinDate) }),
      ...(active !== undefined && { active }),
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
  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  const { id } = await params
  await db.staff.delete({ where: { id } })
  return successResponse({ message: 'Staff deleted successfully' })
}
