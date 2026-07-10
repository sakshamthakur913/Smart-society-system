import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const category = searchParams.get('category') || ''
  const status = searchParams.get('status') || ''
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '50')

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { description: { contains: search } },
      { complaintId: { contains: search } },
    ]
  }
  if (category) where.category = category
  if (status) where.status = status

  // Residents only see their own complaints
  if (authUser.role === 'RESIDENT') {
    const resident = await db.resident.findUnique({ where: { userId: authUser.id } })
    if (resident) where.residentId = resident.id
  }

  const [complaints, total] = await Promise.all([
    db.complaint.findMany({
      where,
      include: {
        resident: { select: { name: true, residentId: true, flat: { select: { flatNumber: true } } } },
        raisedBy: { select: { name: true } },
        assignedTo: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.complaint.count({ where }),
  ])

  return successResponse({
    complaints,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  })
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (!['RESIDENT', 'ADMIN'].includes(authUser.role)) return forbiddenResponse()

  try {
    const body = await req.json()
    const { category, title, description, imageUrl } = body

    if (!category || !title || !description) {
      return errorResponse('Category, title, and description are required')
    }

    let residentId: string | null = null
    if (authUser.role === 'RESIDENT') {
      const resident = await db.resident.findUnique({ where: { userId: authUser.id } })
      if (!resident) return errorResponse('Resident profile not found', 404)
      residentId = resident.id
    } else {
      residentId = body.residentId || null
    }

    const complaintCount = await db.complaint.count()
    const complaintId = `CMP-${String(complaintCount + 1).padStart(4, '0')}`

    const complaint = await db.complaint.create({
      data: {
        complaintId,
        raisedById: authUser.id,
        residentId,
        category,
        title,
        description,
        imageUrl: imageUrl || null,
        status: 'PENDING',
      },
      include: {
        resident: { select: { name: true, residentId: true } },
      }
    })

    // Notify admin
    const admin = await db.user.findFirst({ where: { role: 'ADMIN' } })
    if (admin) {
      await db.notification.create({
        data: {
          userId: admin.id,
          title: 'New Complaint Filed',
          message: `${complaint.complaintId}: ${title}`,
          type: 'WARNING',
          read: false,
        }
      })
    }

    return successResponse(complaint, 201)
  } catch (err) {
    console.error('Create complaint error:', err)
    return errorResponse('Failed to create complaint', 500)
  }
}
