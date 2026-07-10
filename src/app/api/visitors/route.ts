import { NextRequest } from 'next/server'
import QRCode from 'qrcode'
import { db } from '@/lib/db'
import { getAuthUser, successResponse, unauthorizedResponse, forbiddenResponse, errorResponse } from '@/lib/auth-middleware'
import { generateOtp, generateQrPayload } from '@/lib/helpers'

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const status = searchParams.get('status') || ''
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '50')

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { visitorName: { contains: search } },
      { mobileNumber: { contains: search } },
      { vehicleNumber: { contains: search } },
      { purposeOfVisit: { contains: search } },
    ]
  }
  if (status) where.status = status

  // Residents only see visitors they approved
  if (authUser.role === 'RESIDENT') {
    const resident = await db.resident.findUnique({ where: { userId: authUser.id } })
    if (resident) where.residentId = resident.id
  }

  const [visitors, total] = await Promise.all([
    db.visitor.findMany({
      where,
      include: {
        flat: { select: { flatNumber: true, tower: true } },
        resident: { select: { name: true, phone: true } },
        approvedBy: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.visitor.count({ where }),
  ])

  // Generate QR code data URLs for active visitors
  const visitorsWithQr = await Promise.all(
    visitors.map(async (v) => {
      if (v.status === 'PRE_APPROVED') {
        try {
          const qrDataUrl = await QRCode.toDataURL(v.qrCode, { width: 200, margin: 1 })
          return { ...v, qrCodeImage: qrDataUrl }
        } catch {
          return { ...v, qrCodeImage: null }
        }
      }
      return { ...v, qrCodeImage: null }
    })
  )

  return successResponse({
    visitors: visitorsWithQr,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  })
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()
  if (!['RESIDENT', 'ADMIN', 'GUARD'].includes(authUser.role)) return forbiddenResponse()

  try {
    const body = await req.json()
    const {
      visitorName, mobileNumber, purposeOfVisit, flatId,
      expectedArrivalTime, vehicleNumber, numberOfVisitors
    } = body

    if (!visitorName || !mobileNumber || !purposeOfVisit || !flatId || !expectedArrivalTime) {
      return errorResponse('Visitor name, mobile, purpose, flat, and arrival time are required')
    }

    // Determine the resident
    let residentId: string
    let approvedById: string

    if (authUser.role === 'RESIDENT') {
      const resident = await db.resident.findUnique({
        where: { userId: authUser.id },
        include: { flat: true }
      })
      if (!resident) return errorResponse('Resident profile not found', 404)
      residentId = resident.id
      approvedById = authUser.id

      // Verify the flat belongs to the resident (or use the resident's flat)
      if (resident.flatId !== flatId) {
        return errorResponse('You can only pre-approve visitors for your own flat', 403)
      }
    } else {
      // Admin/Guard creating on behalf of a resident
      const flat = await db.flat.findUnique({
        where: { id: flatId },
        include: { resident: true }
      })
      if (!flat) return errorResponse('Flat not found', 404)
      if (!flat.resident) return errorResponse('No resident assigned to this flat', 400)
      residentId = flat.resident.id
      approvedById = authUser.id
    }

    const otp = generateOtp()
    const tempId = `tmp-${Date.now()}`
    const qrPayload = generateQrPayload(tempId, otp)

    const visitor = await db.visitor.create({
      data: {
        visitorName,
        mobileNumber,
        purposeOfVisit,
        flatId,
        residentId,
        approvedById,
        expectedArrivalTime: new Date(expectedArrivalTime),
        vehicleNumber: vehicleNumber || null,
        numberOfVisitors: parseInt(numberOfVisitors) || 1,
        qrCode: qrPayload,
        otpCode: otp,
        status: 'PRE_APPROVED',
      },
      include: {
        flat: { select: { flatNumber: true, tower: true } },
        resident: { select: { name: true, phone: true } },
      }
    })

    // Update QR payload with actual visitor ID
    const finalQrPayload = generateQrPayload(visitor.id, otp)
    await db.visitor.update({
      where: { id: visitor.id },
      data: { qrCode: finalQrPayload }
    })

    // Generate QR code image
    let qrCodeImage: string | null = null
    try {
      qrCodeImage = await QRCode.toDataURL(finalQrPayload, { width: 300, margin: 2 })
    } catch (e) {
      console.error('QR generation error:', e)
    }

    return successResponse({ ...visitor, qrCode: finalQrPayload, qrCodeImage }, 201)
  } catch (err) {
    console.error('Create visitor error:', err)
    return errorResponse('Failed to create visitor pass', 500)
  }
}
