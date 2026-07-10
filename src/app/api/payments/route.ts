import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'
import { generateTransactionRef, generateReceiptNumber } from '@/lib/helpers'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const method = searchParams.get('method') || ''
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '50')

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { paymentId: { contains: search } },
      { receiptNumber: { contains: search } },
      { transactionRef: { contains: search } },
    ]
  }
  if (method) where.paymentMethod = method

  // Residents only see their own payments
  if (authUser.role === 'RESIDENT') {
    const resident = await db.resident.findUnique({ where: { userId: authUser.id } })
    if (resident) where.residentId = resident.id
  }

  const [payments, total] = await Promise.all([
    db.payment.findMany({
      where,
      include: {
        bill: { select: { billNumber: true, month: true, year: true, flat: { select: { flatNumber: true } } } },
        resident: { select: { name: true, residentId: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.payment.count({ where }),
  ])

  return successResponse({
    payments,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  })
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (!['RESIDENT', 'ADMIN'].includes(authUser.role)) return forbiddenResponse()

  try {
    const body = await req.json()
    const { billId, paymentMethod, amount } = body

    if (!billId || !paymentMethod) {
      return errorResponse('Bill ID and payment method are required')
    }

    const bill = await db.maintenanceBill.findUnique({
      where: { id: billId },
      include: { flat: { include: { resident: true } } }
    })

    if (!bill) return errorResponse('Bill not found', 404)
    if (bill.status === 'PAID') return errorResponse('Bill is already paid', 400)

    // Determine resident
    let residentId: string
    if (authUser.role === 'RESIDENT') {
      const resident = await db.resident.findUnique({ where: { userId: authUser.id } })
      if (!resident) return errorResponse('Resident profile not found', 404)
      if (bill.flat.resident?.id !== resident.id) {
        return forbiddenResponse('You can only pay your own bills')
      }
      residentId = resident.id
    } else {
      if (!bill.flat.resident) return errorResponse('No resident assigned to this flat', 400)
      residentId = bill.flat.resident.id
    }

    const paymentAmount = amount ? parseFloat(amount) : bill.totalAmount
    const txnRef = generateTransactionRef()
    const receipt = generateReceiptNumber()
    const paymentCount = await db.payment.count()
    const paymentId = `PAY-${String(paymentCount + 1).padStart(6, '0')}`

    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 800))

    const payment = await db.payment.create({
      data: {
        paymentId,
        billId: bill.id,
        residentId,
        amount: paymentAmount,
        paymentMethod,
        transactionRef: txnRef,
        status: 'COMPLETED',
        paidById: authUser.id,
        receiptNumber: receipt,
      },
      include: {
        bill: { select: { billNumber: true, month: true, year: true, flat: { select: { flatNumber: true } } } },
        resident: { select: { name: true, residentId: true } },
      }
    })

    // Mark bill as paid
    await db.maintenanceBill.update({
      where: { id: bill.id },
      data: { status: 'PAID' }
    })

    // Notify user
    await db.notification.create({
      data: {
        userId: authUser.id,
        title: 'Payment Successful',
        message: `Payment of ₹${paymentAmount} for bill ${bill.billNumber} completed. Receipt: ${receipt}`,
        type: 'SUCCESS',
        read: false,
      }
    })

    return successResponse(payment, 201)
  } catch (err) {
    console.error('Payment error:', err)
    return errorResponse('Payment processing failed', 500)
  }
}
