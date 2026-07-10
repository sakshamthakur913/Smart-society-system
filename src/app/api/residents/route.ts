import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (!['ADMIN', 'GUARD'].includes(authUser.role)) return forbiddenResponse()

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const tower = searchParams.get('tower') || ''
  const status = searchParams.get('status') || ''
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '50')

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
      { phone: { contains: search } },
      { residentId: { contains: search } },
      { vehicleNumber: { contains: search } },
    ]
  }
  if (tower) where.flat = { tower }
  if (status) where.occupancyStatus = status

  const [residents, total] = await Promise.all([
    db.resident.findMany({
      where,
      include: {
        flat: true,
        user: { select: { email: true, phone: true, avatar: true, active: true, lastLogin: true } }
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.resident.count({ where }),
  ])

  return successResponse({
    residents,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  })
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  try {
    const body = await req.json()

    const {
      name, email, phone, password, dateOfBirth, gender, flatId,
      vehicleNumber, familyMembers, emergencyContact, profileImage, occupancyStatus
    } = body

    if (!name || !email || !phone || !password) {
      return errorResponse('Name, email, phone and password are required')
    }

    // Check uniqueness
    const existingUser = await db.user.findUnique({ where: { email: email.toLowerCase() } })
    if (existingUser) return errorResponse('Email already in use', 409)

    // Check flat availability
    if (flatId) {
      const flat = await db.flat.findUnique({ where: { id: flatId } })
      if (!flat) return errorResponse('Flat not found', 404)
      const existingResident = await db.resident.findUnique({ where: { flatId } })
      if (existingResident) return errorResponse('Flat is already occupied', 409)
    }

    const passwordHash = await hashPassword(password)
    const user = await db.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        name,
        role: 'RESIDENT',
        phone,
        avatar: profileImage || null,
      }
    })

    // Generate resident ID
    const residentCount = await db.resident.count()
    const residentId = `RES-${String(residentCount + 1).padStart(4, '0')}`

    const resident = await db.resident.create({
      data: {
        residentId,
        userId: user.id,
        flatId: flatId || null,
        name,
        email: email.toLowerCase(),
        phone,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        gender: gender || null,
        vehicleNumber: vehicleNumber || null,
        familyMembers: JSON.stringify(familyMembers || []),
        emergencyContact: emergencyContact || null,
        profileImage: profileImage || null,
        occupancyStatus: occupancyStatus || 'OCCUPIED',
      },
      include: { flat: true, user: { select: { email: true, phone: true, avatar: true, active: true } } }
    })

    if (flatId) {
      await db.flat.update({
        where: { id: flatId },
        data: { occupancyStatus: 'OCCUPIED', ownerName: name }
      })
    }

    return successResponse(resident, 201)
  } catch (err) {
    console.error('Create resident error:', err)
    return errorResponse('Failed to create resident', 500)
  }
}
