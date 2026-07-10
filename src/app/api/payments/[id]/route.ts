import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { id } = await params
  const payment = await db.payment.findUnique({
    where: { id },
    include: {
      bill: {
        include: {
          flat: {
            select: {
              flatNumber: true, tower: true, floor: true, flatType: true, area: true,
              resident: { select: { name: true, residentId: true, email: true, phone: true } }
            }
          }
        }
      },
      resident: { select: { name: true, residentId: true } },
      paidBy: { select: { name: true, email: true } },
    }
  })

  if (!payment) return errorResponse('Payment not found', 404)

  // Residents can only see their own payments
  if (authUser.role === 'RESIDENT') {
    const resident = await db.resident.findUnique({ where: { userId: authUser.id } })
    if (payment.residentId !== resident?.id) return forbiddenResponse()
  }

  return successResponse(payment)
}
