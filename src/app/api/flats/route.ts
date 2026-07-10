import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const tower = searchParams.get('tower') || ''
  const status = searchParams.get('status') || ''
  const flatType = searchParams.get('flatType') || ''
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '50')

  const where: Record<string, unknown> = {}
  if (search) where.flatNumber = { contains: search }
  if (tower) where.tower = tower
  if (status) where.occupancyStatus = status
  if (flatType) where.flatType = flatType

  const [flats, total] = await Promise.all([
    db.flat.findMany({
      where,
      include: {
        resident: {
          include: { user: { select: { email: true, phone: true } } }
        }
      },
      orderBy: [{ tower: 'asc' }, { floor: 'asc' }, { flatNumber: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.flat.count({ where }),
  ])

  return successResponse({
    flats,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  })
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  try {
    const body = await req.json()
    const { flatNumber, tower, floor, flatType, area, maintenanceCharge, ownerName, occupancyStatus } = body

    if (!flatNumber || !tower || floor === undefined) {
      return errorResponse('Flat number, tower, and floor are required')
    }

    const existing = await db.flat.findUnique({ where: { flatNumber } })
    if (existing) return errorResponse('Flat number already exists', 409)

    const flat = await db.flat.create({
      data: {
        flatNumber,
        tower,
        floor: parseInt(floor),
        flatType: flatType || '2BHK',
        area: parseFloat(area) || 0,
        maintenanceCharge: parseFloat(maintenanceCharge) || 0,
        ownerName: ownerName || null,
        occupancyStatus: occupancyStatus || 'VACANT',
      }
    })

    return successResponse(flat, 201)
  } catch (err) {
    console.error('Create flat error:', err)
    return errorResponse('Failed to create flat', 500)
  }
}
