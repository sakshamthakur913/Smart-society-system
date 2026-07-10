import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const category = searchParams.get('category') || ''
  const activeOnly = searchParams.get('active') === 'true'
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '50')

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { content: { contains: search } },
    ]
  }
  if (category) where.category = category
  if (activeOnly) where.active = true

  const [notices, total] = await Promise.all([
    db.notice.findMany({
      where,
      include: {
        createdBy: { select: { name: true, role: true } }
      },
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.notice.count({ where }),
  ])

  return successResponse({
    notices,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  })
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  try {
    const body = await req.json()
    const { title, content, category, pinned, active } = body

    if (!title || !content) {
      return errorResponse('Title and content are required')
    }

    const notice = await db.notice.create({
      data: {
        title,
        content,
        category: category || 'GENERAL',
        createdById: authUser.id,
        pinned: pinned || false,
        active: active !== false,
      },
      include: { createdBy: { select: { name: true, role: true } } }
    })

    // Notify all residents
    const residents = await db.user.findMany({
      where: { role: 'RESIDENT', active: true },
      select: { id: true }
    })

    if (residents.length > 0) {
      await db.notification.createMany({
        data: residents.map(r => ({
          userId: r.id,
          title: `New Notice: ${title}`,
          message: content.substring(0, 100) + (content.length > 100 ? '...' : ''),
          type: category === 'EMERGENCY' ? 'ERROR' : (category === 'IMPORTANT' ? 'WARNING' : 'INFO'),
          read: false,
        }))
      })
    }

    return successResponse(notice, 201)
  } catch (err) {
    console.error('Create notice error:', err)
    return errorResponse('Failed to create notice', 500)
  }
}
