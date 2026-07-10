import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword, comparePassword, generateToken } from '@/lib/auth'
import { successResponse, errorResponse } from '@/lib/auth-middleware'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { email, password } = body

    if (!email || !password) {
      return errorResponse('Email and password are required')
    }

    const user = await db.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: {
        resident: { select: { id: true, residentId: true, name: true } },
        staff: { select: { id: true, staffId: true, name: true } },
      }
    })

    if (!user) {
      return errorResponse('Invalid email or password', 401)
    }

    if (!user.active) {
      return errorResponse('Your account has been deactivated. Please contact admin.', 403)
    }

    const isValid = await comparePassword(password, user.passwordHash)
    if (!isValid) {
      return errorResponse('Invalid email or password', 401)
    }

    await db.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() }
    })

    const token = generateToken({
      userId: user.id,
      role: user.role,
      email: user.email,
    })

    return successResponse({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar,
        residentId: user.resident?.residentId ?? null,
        staffId: user.staff?.staffId ?? null,
      }
    })
  } catch (err) {
    console.error('Login error:', err)
    return errorResponse('Login failed. Please try again.', 500)
  }
}
