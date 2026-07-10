import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const department = searchParams.get('department') || ''
  const activeOnly = searchParams.get('active') === 'true'
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '50')

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
      { phone: { contains: search } },
      { staffId: { contains: search } },
      { position: { contains: search } },
    ]
  }
  if (department) where.department = department
  if (activeOnly) where.active = true

  const [staff, total] = await Promise.all([
    db.staff.findMany({
      where,
      include: { user: { select: { email: true, phone: true, avatar: true, lastLogin: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.staff.count({ where }),
  ])

  return successResponse({
    staff,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  })
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  try {
    const body = await req.json()
    const { name, email, phone, department, position, salary, joinDate, active } = body

    if (!name || !email || !phone || !department || !position) {
      return errorResponse('Name, email, phone, department, and position are required')
    }

    const existing = await db.staff.findUnique({ where: { email: email.toLowerCase() } })
    if (existing) return errorResponse('Email already in use', 409)

    const staffCount = await db.staff.count()
    const staffId = `STF-${String(staffCount + 1).padStart(4, '0')}`

    const staff = await db.staff.create({
      data: {
        staffId,
        name,
        email: email.toLowerCase(),
        phone,
        department,
        position,
        salary: parseFloat(salary) || 0,
        joinDate: joinDate ? new Date(joinDate) : new Date(),
        active: active !== false,
      }
    })

    return successResponse(staff, 201)
  } catch (err) {
    console.error('Create staff error:', err)
    return errorResponse('Failed to create staff', 500)
  }
}
