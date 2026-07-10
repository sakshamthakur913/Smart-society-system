import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'

// Generate monthly bills for all occupied flats
export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  try {
    const body = await req.json().catch(() => ({}))
    const { month, year } = body

    const now = new Date()
    const billMonth = month ? parseInt(month) : now.getMonth() + 1
    const billYear = year ? parseInt(year) : now.getFullYear()

    // Get all occupied flats
    const flats = await db.flat.findMany({
      where: { occupancyStatus: 'OCCUPIED' },
      include: { resident: true }
    })

    let generatedCount = 0
    let skippedCount = 0

    for (const flat of flats) {
      // Check if bill already exists for this flat/month/year
      const existing = await db.maintenanceBill.findUnique({
        where: { flatId_month_year: { flatId: flat.id, month: billMonth, year: billYear } }
      })

      if (existing) {
        skippedCount++
        continue
      }

      const billNumber = `BIL-${billYear}-${String(billMonth).padStart(2, '0')}-${flat.flatNumber}`
      const dueDate = new Date(billYear, billMonth - 1, 10)

      await db.maintenanceBill.create({
        data: {
          billNumber,
          flatId: flat.id,
          month: billMonth,
          year: billYear,
          baseAmount: flat.maintenanceCharge,
          penalty: 0,
          totalAmount: flat.maintenanceCharge,
          dueDate,
          status: 'PENDING',
        }
      })

      // Notify resident
      if (flat.resident) {
        await db.notification.create({
          data: {
            userId: flat.resident.userId,
            title: 'Maintenance Bill Generated',
            message: `Bill ${billNumber} for ${billMonth}/${billYear} - ₹${flat.maintenanceCharge}. Due: ${dueDate.toLocaleDateString('en-IN')}`,
            type: 'INFO',
            read: false,
          }
        })
      }

      generatedCount++
    }

    return successResponse({
      message: `Bills generated successfully`,
      generated: generatedCount,
      skipped: skippedCount,
      total: flats.length,
    })
  } catch (err) {
    console.error('Generate bills error:', err)
    return errorResponse('Failed to generate bills', 500)
  }
}
