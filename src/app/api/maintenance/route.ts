import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'
import { calculateLatePenalty, getMonthName } from '@/lib/helpers'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const status = searchParams.get('status') || ''
  const flatId = searchParams.get('flatId') || ''
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '50')

  const where: Record<string, unknown> = {}
  if (status) where.status = status
  if (flatId) where.flatId = flatId
  if (search) {
    where.OR = [
      { billNumber: { contains: search } },
      { flat: { flatNumber: { contains: search } } },
    ]
  }

  // Residents only see bills for their flat
  if (authUser.role === 'RESIDENT') {
    const resident = await db.resident.findUnique({ where: { userId: authUser.id } })
    if (resident) where.flatId = resident.flatId
  }

  const [bills, total] = await Promise.all([
    db.maintenanceBill.findMany({
      where,
      include: {
        flat: { select: { flatNumber: true, tower: true, resident: { select: { name: true, residentId: true } } } },
        payments: { select: { id: true, amount: true, paymentMethod: true, createdAt: true, receiptNumber: true } }
      },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.maintenanceBill.count({ where }),
  ])

  // Recalculate penalties for unpaid bills
  for (const bill of bills) {
    if (bill.status === 'PENDING' && new Date() > bill.dueDate) {
      const penalty = calculateLatePenalty(bill.baseAmount, bill.dueDate)
      if (penalty !== bill.penalty) {
        await db.maintenanceBill.update({
          where: { id: bill.id },
          data: { penalty, totalAmount: bill.baseAmount + penalty, status: 'OVERDUE' }
        })
        bill.penalty = penalty
        bill.totalAmount = bill.baseAmount + penalty
        bill.status = 'OVERDUE'
      }
    }
  }

  return successResponse({
    bills: bills.map(b => ({ ...b, monthName: getMonthName(b.month) })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  })
}
