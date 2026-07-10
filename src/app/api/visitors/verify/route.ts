import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'

// Verify visitor by QR code or OTP
export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (!['GUARD', 'ADMIN'].includes(authUser.role)) return forbiddenResponse()

  try {
    const body = await req.json()
    const { qrCode, otp, visitorId } = body

    let visitor = null

    // Find visitor by QR code payload or OTP
    if (qrCode) {
      visitor = await db.visitor.findUnique({
        where: { qrCode },
        include: {
          flat: { select: { flatNumber: true, tower: true } },
          resident: { select: { name: true, phone: true } },
        }
      })
    } else if (otp) {
      // Search by OTP - might have multiple, narrow by visitorId if provided
      if (visitorId) {
        visitor = await db.visitor.findUnique({
          where: { id: visitorId },
          include: {
            flat: { select: { flatNumber: true, tower: true } },
            resident: { select: { name: true, phone: true } },
          }
        })
        if (visitor && visitor.otpCode !== otp) {
          return errorResponse('Invalid OTP for this visitor', 400)
        }
      } else {
        // Find by OTP only (less secure but useful)
        visitor = await db.visitor.findFirst({
          where: { otpCode: otp, status: 'PRE_APPROVED' },
          include: {
            flat: { select: { flatNumber: true, tower: true } },
            resident: { select: { name: true, phone: true } },
          }
        })
      }
    } else if (visitorId) {
      visitor = await db.visitor.findUnique({
        where: { id: visitorId },
        include: {
          flat: { select: { flatNumber: true, tower: true } },
          resident: { select: { name: true, phone: true } },
        }
      })
    }

    if (!visitor) {
      // Log failed attempt
      await db.visitorLog.create({
        data: {
          visitorId: 'unknown',
          action: 'VERIFICATION_ATTEMPT',
          verifiedById: authUser.id,
          remarks: `Failed verification: ${qrCode ? 'QR' : 'OTP'} mismatch`,
        }
      }).catch(() => {}) // ignore error if visitorId FK fails
      return errorResponse('Visitor not found or invalid verification code', 404)
    }

    // Check status
    if (visitor.status === 'CHECKED_IN') {
      return errorResponse('Visitor is already checked in', 400)
    }
    if (visitor.status === 'CHECKED_OUT') {
      return errorResponse('Visitor has already checked out', 400)
    }
    if (visitor.status === 'REJECTED' || visitor.status === 'EXPIRED') {
      return errorResponse(`Visitor pass is ${visitor.status.toLowerCase()}`, 400)
    }

    return successResponse({
      verified: true,
      visitor,
      message: 'Verification successful. Proceed with entry check-in.',
    })
  } catch (err) {
    console.error('Verify visitor error:', err)
    return errorResponse('Verification failed', 500)
  }
}
