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
  const bill = await db.maintenanceBill.findUnique({
    where: { id },
    include: {
      flat: {
        select: {
          flatNumber: true, tower: true, floor: true, flatType: true, area: true,
          resident: { select: { name: true, residentId: true, email: true, phone: true, vehicleNumber: true } }
        }
      },
      payments: { orderBy: { createdAt: 'desc' } }
    }
  })

  if (!bill) return errorResponse('Bill not found', 404)

  // Residents can only see their own bills
  if (authUser.role === 'RESIDENT') {
    const resident = await db.resident.findUnique({ where: { userId: authUser.id } })
    if (bill.flat.resident?.residentId !== resident?.residentId) return forbiddenResponse()
  }

  return successResponse(bill)
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  const { id } = await params
  const body = await req.json()
  const { baseAmount, penalty, totalAmount, dueDate, status } = body

  const bill = await db.maintenanceBill.findUnique({ where: { id } })
  if (!bill) return errorResponse('Bill not found', 404)

  const updated = await db.maintenanceBill.update({
    where: { id },
    data: {
      ...(baseAmount !== undefined && { baseAmount: parseFloat(baseAmount) }),
      ...(penalty !== undefined && { penalty: parseFloat(penalty) }),
      ...(totalAmount !== undefined && { totalAmount: parseFloat(totalAmount) }),
      ...(dueDate && { dueDate: new Date(dueDate) }),
      ...(status && { status }),
    }
  })

  return successResponse(updated)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  const { id } = await params
  const bill = await db.maintenanceBill.findUnique({ where: { id }, include: { payments: true } })
  if (!bill) return errorResponse('Bill not found', 404)

  if (bill.payments.length > 0) {
    return errorResponse('Cannot delete bill with associated payments', 400)
  }

  await db.maintenanceBill.delete({ where: { id } })
  return successResponse({ message: 'Bill deleted successfully' })
}
