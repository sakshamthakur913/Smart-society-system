import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'
import { formatCurrency, formatDate, getMonthName } from '@/lib/helpers'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (authUser.role !== 'ADMIN') return forbiddenResponse()

  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') || 'overview'
  const format = searchParams.get('format') || 'json'
  const startDate = searchParams.get('startDate')
  const endDate = searchParams.get('endDate')

  const where: Record<string, unknown> = {}
  if (startDate && endDate) {
    where.createdAt = { gte: new Date(startDate), lte: new Date(endDate) }
  }

  let data: Record<string, unknown> = {}

  switch (type) {
    case 'maintenance': {
      const bills = await db.maintenanceBill.findMany({
        where,
        include: {
          flat: { select: { flatNumber: true, tower: true } },
          payments: true,
        },
        orderBy: { createdAt: 'desc' },
      })
      const totalCollected = bills.reduce((sum, b) => sum + b.payments.reduce((s, p) => s + p.amount, 0), 0)
      const totalPending = bills.filter(b => b.status !== 'PAID').reduce((sum, b) => sum + b.totalAmount, 0)
      data = {
        title: 'Maintenance Collection Report',
        generatedAt: new Date().toISOString(),
        summary: { totalBills: bills.length, totalCollected, totalPending },
        records: bills.map(b => ({
          billNumber: b.billNumber,
          flatNumber: b.flat.flatNumber,
          month: getMonthName(b.month),
          year: b.year,
          baseAmount: b.baseAmount,
          penalty: b.penalty,
          totalAmount: b.totalAmount,
          status: b.status,
          dueDate: formatDate(b.dueDate),
        })),
      }
      break
    }

    case 'visitors': {
      const visitors = await db.visitor.findMany({
        where,
        include: {
          flat: { select: { flatNumber: true } },
          resident: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
      })
      const totalVisits = visitors.length
      const checkedIn = visitors.filter(v => v.status === 'CHECKED_IN').length
      const checkedOut = visitors.filter(v => v.status === 'CHECKED_OUT').length
      const preApproved = visitors.filter(v => v.status === 'PRE_APPROVED').length
      data = {
        title: 'Visitor History Report',
        generatedAt: new Date().toISOString(),
        summary: { totalVisits, checkedIn, checkedOut, preApproved },
        records: visitors.map(v => ({
          visitorName: v.visitorName,
          mobile: v.mobileNumber,
          purpose: v.purposeOfVisit,
          flat: v.flat.flatNumber,
          resident: v.resident.name,
          expectedArrival: v.expectedArrivalTime ? formatDate(v.expectedArrivalTime) : '-',
          entryTime: v.entryTime ? formatDate(v.entryTime) : '-',
          exitTime: v.exitTime ? formatDate(v.exitTime) : '-',
          status: v.status,
        })),
      }
      break
    }

    case 'complaints': {
      const complaints = await db.complaint.findMany({
        where,
        include: {
          resident: { select: { name: true, flat: { select: { flatNumber: true } } } },
        },
        orderBy: { createdAt: 'desc' },
      })
      data = {
        title: 'Complaints Report',
        generatedAt: new Date().toISOString(),
        summary: {
          total: complaints.length,
          pending: complaints.filter(c => c.status === 'PENDING').length,
          inProgress: complaints.filter(c => c.status === 'IN_PROGRESS').length,
          resolved: complaints.filter(c => c.status === 'RESOLVED').length,
          rejected: complaints.filter(c => c.status === 'REJECTED').length,
        },
        records: complaints.map(c => ({
          complaintId: c.complaintId,
          title: c.title,
          category: c.category,
          resident: c.resident?.name || '-',
          flat: c.resident?.flat?.flatNumber || '-',
          status: c.status,
          createdAt: formatDate(c.createdAt),
          resolvedAt: c.resolvedAt ? formatDate(c.resolvedAt) : '-',
        })),
      }
      break
    }

    case 'payments': {
      const payments = await db.payment.findMany({
        where,
        include: {
          bill: { select: { billNumber: true, flat: { select: { flatNumber: true } } } },
          resident: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
      })
      const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0)
      data = {
        title: 'Payment Records Report',
        generatedAt: new Date().toISOString(),
        summary: { totalPayments: payments.length, totalAmount, formattedTotal: formatCurrency(totalAmount) },
        records: payments.map(p => ({
          paymentId: p.paymentId,
          receiptNumber: p.receiptNumber,
          billNumber: p.bill?.billNumber || '-',
          flatNumber: p.bill?.flat?.flatNumber || '-',
          resident: p.resident?.name || '-',
          amount: p.amount,
          method: p.paymentMethod,
          txnRef: p.transactionRef,
          date: formatDate(p.createdAt),
        })),
      }
      break
    }

    case 'staff': {
      const staff = await db.staff.findMany({
        include: { user: { select: { lastLogin: true } } },
        orderBy: { createdAt: 'desc' },
      })
      const totalSalary = staff.filter(s => s.active).reduce((sum, s) => sum + s.salary, 0)
      data = {
        title: 'Staff Performance Report',
        generatedAt: new Date().toISOString(),
        summary: { totalStaff: staff.length, activeStaff: staff.filter(s => s.active).length, totalSalaryPayout: totalSalary },
        records: staff.map(s => ({
          staffId: s.staffId,
          name: s.name,
          email: s.email,
          phone: s.phone,
          department: s.department,
          position: s.position,
          salary: s.salary,
          joinDate: formatDate(s.joinDate),
          active: s.active,
        })),
      }
      break
    }

    case 'occupancy': {
      const flats = await db.flat.findMany({
        include: { resident: { select: { name: true, residentId: true, email: true, phone: true } } },
        orderBy: [{ tower: 'asc' }, { floor: 'asc' }, { flatNumber: 'asc' }],
      })
      const occupied = flats.filter(f => f.occupancyStatus === 'OCCUPIED').length
      const vacant = flats.filter(f => f.occupancyStatus === 'VACANT').length
      data = {
        title: 'Occupancy Report',
        generatedAt: new Date().toISOString(),
        summary: { totalFlats: flats.length, occupied, vacant, occupancyRate: `${((occupied / flats.length) * 100).toFixed(1)}%` },
        records: flats.map(f => ({
          flatNumber: f.flatNumber,
          tower: f.tower,
          floor: f.floor,
          flatType: f.flatType,
          area: f.area,
          maintenanceCharge: f.maintenanceCharge,
          status: f.occupancyStatus,
          ownerName: f.ownerName || '-',
          residentName: f.resident?.name || '-',
          residentId: f.resident?.residentId || '-',
        })),
      }
      break
    }

    default:
      return errorResponse('Invalid report type', 400)
  }

  if (format === 'csv') {
    // Return CSV-formatted text
    const records = (data.records as Array<Record<string, unknown>>) || []
    if (records.length === 0) {
      return successResponse({ ...data, csv: '' })
    }
    const headers = Object.keys(records[0])
    const csvRows = [
      headers.join(','),
      ...records.map(r => headers.map(h => {
        const val = String(r[h] ?? '')
        return val.includes(',') ? `"${val}"` : val
      }).join(','))
    ]
    return successResponse({ ...data, csv: csvRows.join('\n') })
  }

  return successResponse(data)
}
