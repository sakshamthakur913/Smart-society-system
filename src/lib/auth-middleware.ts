import { NextRequest } from 'next/server'
import { verifyToken } from './auth'
import { db } from './db'

export interface AuthUser {
  id: string
  email: string
  name: string
  role: string
  phone?: string | null
  avatar?: string | null
  residentId?: string | null
  staffId?: string | null
}

export async function getAuthUser(req: NextRequest): Promise<AuthUser | null> {
  try {
    const authHeader = req.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) return null
    const token = authHeader.substring(7)
    const decoded = verifyToken(token)
    if (!decoded) return null

    const user = await db.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true, email: true, name: true, role: true, phone: true, avatar: true, active: true,
        resident: { select: { id: true, residentId: true } },
        staff: { select: { id: true, staffId: true } },
      }
    })
    if (!user || !user.active) return null

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      phone: user.phone,
      avatar: user.avatar,
      residentId: user.resident?.residentId ?? null,
      staffId: user.staff?.staffId ?? null,
    }
  } catch {
    return null
  }
}

export function unauthorizedResponse(message = 'Unauthorized') {
  return Response.json({ error: message }, { status: 401 })
}

export function forbiddenResponse(message = 'Forbidden') {
  return Response.json({ error: message }, { status: 403 })
}

export function errorResponse(message: string, status = 400) {
  return Response.json({ error: message }, { status })
}

export function successResponse(data: unknown, status = 200) {
  return Response.json(data, { status })
}
