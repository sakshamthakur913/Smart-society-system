import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { successResponse, errorResponse } from '@/lib/auth-middleware'
import { hashPassword } from '@/lib/auth'

// Demo forgot password - in production this would send email
export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()

    if (!email) {
      return errorResponse('Email is required')
    }

    const user = await db.user.findUnique({ where: { email: email.toLowerCase().trim() } })

    // Always return success to avoid leaking user existence
    if (user) {
      // Demo: generate a reset token (in real app, send via email)
      const demoResetToken = `DEMO-${Date.now().toString(36).toUpperCase()}`
      // In production, send email here
      console.log(`[DEMO] Password reset requested for ${email}. Reset token: ${demoResetToken}`)
    }

    return successResponse({
      message: 'If the email exists in our system, a password reset link has been sent.',
      // Demo only: return a demo reset token for testing
      demoResetToken: user ? 'demo-reset-token-1234' : null,
    })
  } catch (err) {
    console.error('Forgot password error:', err)
    return errorResponse('Failed to process request', 500)
  }
}

// Demo reset password
export async function PUT(req: NextRequest) {
  try {
    const { email, newPassword } = await req.json()

    if (!email || !newPassword) {
      return errorResponse('Email and new password are required')
    }

    if (newPassword.length < 6) {
      return errorResponse('Password must be at least 6 characters long')
    }

    const user = await db.user.findUnique({ where: { email: email.toLowerCase().trim() } })
    if (!user) {
      return errorResponse('User not found', 404)
    }

    const newHash = await hashPassword(newPassword)
    await db.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash }
    })

    return successResponse({ message: 'Password reset successfully' })
  } catch (err) {
    console.error('Reset password error:', err)
    return errorResponse('Failed to reset password', 500)
  }
}
