import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword, comparePassword } from '@/lib/auth'
import { getAuthUser, successResponse, unauthorizedResponse, errorResponse } from '@/lib/auth-middleware'

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req)
    if (!authUser) return unauthorizedResponse()

    const { currentPassword, newPassword } = await req.json()

    if (!currentPassword || !newPassword) {
      return errorResponse('Current password and new password are required')
    }

    if (newPassword.length < 6) {
      return errorResponse('New password must be at least 6 characters long')
    }

    const user = await db.user.findUnique({ where: { id: authUser.id } })
    if (!user) return unauthorizedResponse()

    const isValid = await comparePassword(currentPassword, user.passwordHash)
    if (!isValid) {
      return errorResponse('Current password is incorrect', 400)
    }

    const newHash = await hashPassword(newPassword)
    await db.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash }
    })

    return successResponse({ message: 'Password changed successfully' })
  } catch (err) {
    console.error('Change password error:', err)
    return errorResponse('Failed to change password', 500)
  }
}
