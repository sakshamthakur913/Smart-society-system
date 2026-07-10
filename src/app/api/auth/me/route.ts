import { NextRequest } from 'next/server'
import { getAuthUser, successResponse, unauthorizedResponse } from '@/lib/auth-middleware'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const user = await db.user.findUnique({
    where: { id: authUser.id },
    include: {
      resident: { select: { id: true, residentId: true, name: true, flatId: true, flat: true } },
      staff: { select: { id: true, staffId: true, name: true, department: true, position: true } },
    }
  })

  if (!user) return unauthorizedResponse('User not found')

  return successResponse({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    phone: user.phone,
    avatar: user.avatar,
    residentId: user.resident?.residentId ?? null,
    staffId: user.staff?.staffId ?? null,
    resident: user.resident,
    staff: user.staff,
    lastLogin: user.lastLogin,
  })
}
