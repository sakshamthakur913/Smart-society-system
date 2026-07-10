import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { id } = await params

  const resident = await db.resident.findUnique({
    where: { id },
    include: {
      flat: true,
      user: { select: { email: true, phone: true, avatar: true, active: true, lastLogin: true } },
      complaints: { take: 10, orderBy: { createdAt: 'desc' } },
      payments: { take: 10, orderBy: { createdAt: 'desc' } },
      visitors: { take: 10, orderBy: { createdAt: 'desc' } },
    }
  })

  if (!resident) return errorResponse('Resident not found', 404)

  // Residents can only view their own profile
  if (authUser.role === 'RESIDENT' && resident.userId !== authUser.id) {
    return forbiddenResponse()
  }

  return successResponse(resident)
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { id } = await params
  const body = await req.json()

  const resident = await db.resident.findUnique({ where: { id } })
  if (!resident) return errorResponse('Resident not found', 404)

  // Residents can only update their own profile; Admin can update any
  if (authUser.role === 'RESIDENT' && resident.userId !== authUser.id) {
    return forbiddenResponse()
  }
  if (authUser.role === 'GUARD') return forbiddenResponse()

  const {
    name, phone, dateOfBirth, gender, flatId,
    vehicleNumber, familyMembers, emergencyContact, profileImage,
    occupancyStatus, password, active
  } = body

  // If flat is being changed, validate
  if (flatId && flatId !== resident.flatId) {
    const flat = await db.flat.findUnique({ where: { id: flatId } })
    if (!flat) return errorResponse('Flat not found', 404)
    const existingResident = await db.resident.findUnique({ where: { flatId } })
    if (existingResident && existingResident.id !== id) {
      return errorResponse('Flat is already occupied by another resident', 409)
    }

    // Free old flat
    if (resident.flatId) {
      await db.flat.update({
        where: { id: resident.flatId },
        data: { occupancyStatus: 'VACANT', ownerName: null }
      })
    }
    // Occupy new flat
    await db.flat.update({
      where: { id: flatId },
      data: { occupancyStatus: 'OCCUPIED', ownerName: name || resident.name }
    })
  }

  const updated = await db.resident.update({
    where: { id },
    data: {
      ...(name && { name }),
      ...(phone && { phone }),
      ...(dateOfBirth !== undefined && { dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null }),
      ...(gender !== undefined && { gender }),
      ...(flatId !== undefined && { flatId: flatId || null }),
      ...(vehicleNumber !== undefined && { vehicleNumber }),
      ...(familyMembers !== undefined && { familyMembers: JSON.stringify(familyMembers || []) }),
      ...(emergencyContact !== undefined && { emergencyContact }),
      ...(profileImage !== undefined && { profileImage }),
      ...(occupancyStatus && { occupancyStatus }),
    },
    include: { flat: true, user: { select: { email: true, phone: true, avatar: true, active: true } } }
  })

  // Update user info too
  if (name || phone || profileImage !== undefined || active !== undefined) {
    const userUpdate: Record<string, unknown> = {}
    if (name) userUpdate.name = name
    if (phone) userUpdate.phone = phone
    if (profileImage !== undefined) userUpdate.avatar = profileImage
    if (active !== undefined) userUpdate.active = active
    if (password) {
      userUpdate.passwordHash = await hashPassword(password)
    }
    await db.user.update({ where: { id: resident.userId }, data: userUpdate })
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
  const resident = await db.resident.findUnique({ where: { id } })
  if (!resident) return errorResponse('Resident not found', 404)

  // Free the flat
  if (resident.flatId) {
    await db.flat.update({
      where: { id: resident.flatId },
      data: { occupancyStatus: 'VACANT', ownerName: null }
    })
  }

  await db.resident.delete({ where: { id } })
  await db.user.delete({ where: { id: resident.userId } })

  return successResponse({ message: 'Resident deleted successfully' })
}
