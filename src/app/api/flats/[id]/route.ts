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
  const flat = await db.flat.findUnique({
    where: { id },
    include: {
      resident: { include: { user: { select: { email: true, phone: true, avatar: true } } } },
      maintenanceBills: { take: 12, orderBy: { createdAt: 'desc' } },
      visitors: { take: 10, orderBy: { createdAt: 'desc' } },
    }
  })

  if (!flat) return errorResponse('Flat not found', 404)
  return successResponse(flat)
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

  const flat = await db.flat.findUnique({ where: { id } })
  if (!flat) return errorResponse('Flat not found', 404)

  const { flatNumber, tower, floor, flatType, area, maintenanceCharge, ownerName, occupancyStatus } = body

  if (flatNumber && flatNumber !== flat.flatNumber) {
    const existing = await db.flat.findUnique({ where: { flatNumber } })
    if (existing) return errorResponse('Flat number already in use', 409)
  }

  const updated = await db.flat.update({
    where: { id },
    data: {
      ...(flatNumber && { flatNumber }),
      ...(tower && { tower }),
      ...(floor !== undefined && { floor: parseInt(floor) }),
      ...(flatType && { flatType }),
      ...(area !== undefined && { area: parseFloat(area) }),
      ...(maintenanceCharge !== undefined && { maintenanceCharge: parseFloat(maintenanceCharge) }),
      ...(ownerName !== undefined && { ownerName }),
      ...(occupancyStatus && { occupancyStatus }),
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
  const flat = await db.flat.findUnique({ where: { id }, include: { resident: true } })
  if (!flat) return errorResponse('Flat not found', 404)

  if (flat.resident) {
    return errorResponse('Cannot delete flat that is currently occupied', 400)
  }

  await db.flat.delete({ where: { id } })
  return successResponse({ message: 'Flat deleted successfully' })
}
