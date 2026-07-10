// Seed script for Smart Society Management System
// Run with: bun run scripts/seed.ts

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { generateOtp, generateQrPayload } from '../src/lib/helpers'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Clear existing data (in dependency-safe order)
  console.log('  → Cleaning existing data...')
  await prisma.notification.deleteMany()
  await prisma.staffAttendance.deleteMany()
  await prisma.payment.deleteMany()
  await prisma.maintenanceBill.deleteMany()
  await prisma.visitorLog.deleteMany()
  await prisma.visitor.deleteMany()
  await prisma.complaint.deleteMany()
  await prisma.notice.deleteMany()
  await prisma.resident.deleteMany()
  await prisma.staff.deleteMany()
  await prisma.flat.deleteMany()
  await prisma.user.deleteMany()

  // ============ USERS ============
  console.log('  → Creating users...')
  const adminPass = await bcrypt.hash('admin123', 10)
  const residentPass = await bcrypt.hash('resident123', 10)
  const guardPass = await bcrypt.hash('guard123', 10)

  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@society.com',
      passwordHash: adminPass,
      name: 'Rajesh Kumar',
      role: 'ADMIN',
      phone: '+91 98765 43210',
    }
  })

  // Create residents
  const residentUsers = []
  const residentData = [
    { name: 'Priya Sharma', email: 'priya@society.com', phone: '+91 98111 22233', dob: '1990-05-15', gender: 'FEMALE', vehicle: 'DL01 AB 1234' },
    { name: 'Amit Patel', email: 'amit@society.com', phone: '+91 98222 33344', dob: '1985-08-22', gender: 'MALE', vehicle: 'DL02 CD 5678' },
    { name: 'Sneha Reddy', email: 'sneha@society.com', phone: '+91 98333 44455', dob: '1992-12-03', gender: 'FEMALE', vehicle: 'DL03 EF 9012' },
    { name: 'Vikram Singh', email: 'vikram@society.com', phone: '+91 98444 55566', dob: '1988-03-18', gender: 'MALE', vehicle: 'DL04 GH 3456' },
    { name: 'Anita Desai', email: 'anita@society.com', phone: '+91 98555 66677', dob: '1995-07-30', gender: 'FEMALE', vehicle: 'DL05 IJ 7890' },
    { name: 'Rohan Mehta', email: 'rohan@society.com', phone: '+91 98666 77788', dob: '1983-11-12', gender: 'MALE', vehicle: 'DL06 KL 1234' },
    { name: 'Kavya Nair', email: 'kavya@society.com', phone: '+91 98777 88899', dob: '1991-09-25', gender: 'FEMALE', vehicle: 'DL07 MN 5678' },
    { name: 'Arjun Gupta', email: 'arjun@society.com', phone: '+91 98888 99900', dob: '1987-04-08', gender: 'MALE', vehicle: 'DL08 OP 9012' },
  ]

  for (const r of residentData) {
    const u = await prisma.user.create({
      data: {
        email: r.email,
        passwordHash: residentPass,
        name: r.name,
        role: 'RESIDENT',
        phone: r.phone,
      }
    })
    residentUsers.push({ ...u, ...r })
  }

  // Create security guards
  const guardUsers = []
  const guardData = [
    { name: 'Suresh Yadav', email: 'suresh@society.com', phone: '+91 97000 11111' },
    { name: 'Mahesh Verma', email: 'mahesh@society.com', phone: '+91 97000 22222' },
  ]
  for (const g of guardData) {
    const u = await prisma.user.create({
      data: {
        email: g.email,
        passwordHash: guardPass,
        name: g.name,
        role: 'GUARD',
        phone: g.phone,
      }
    })
    guardUsers.push({ ...u, ...g })
  }

  // ============ FLATS ============
  console.log('  → Creating flats...')
  const towers = ['A', 'B', 'C']
  const flatTypes = [
    { type: '1BHK', area: 650, charge: 2500 },
    { type: '2BHK', area: 1100, charge: 4000 },
    { type: '3BHK', area: 1600, charge: 5500 },
    { type: '4BHK', area: 2200, charge: 7000 },
  ]

  const flats = []
  for (const tower of towers) {
    for (let floor = 1; floor <= 4; floor++) {
      for (let unit = 1; unit <= 2; unit++) {
        const flatNumber = `${tower}${floor}0${unit}`
        const ft = flatTypes[(floor + unit) % flatTypes.length]
        const f = await prisma.flat.create({
          data: {
            flatNumber,
            tower,
            floor,
            flatType: ft.type,
            area: ft.area,
            maintenanceCharge: ft.charge,
            occupancyStatus: 'VACANT',
          }
        })
        flats.push(f)
      }
    }
  }

  // Assign first 8 flats to residents
  console.log('  → Assigning residents to flats...')
  const residentRecords = []
  for (let i = 0; i < residentUsers.length; i++) {
    const ru = residentUsers[i]
    const flat = flats[i]
    const residentIdStr = `RES-${String(i + 1).padStart(4, '0')}`
    const resident = await prisma.resident.create({
      data: {
        residentId: residentIdStr,
        userId: ru.id,
        flatId: flat.id,
        name: ru.name,
        email: ru.email,
        phone: ru.phone,
        dateOfBirth: new Date(ru.dob),
        gender: ru.gender,
        vehicleNumber: ru.vehicle,
        familyMembers: JSON.stringify([
          { name: 'Spouse', relation: 'Spouse', age: 35 },
          { name: 'Child', relation: 'Son', age: 8 },
        ]),
        emergencyContact: '+91 99000 00000',
        occupancyStatus: 'OCCUPIED',
      }
    })
    await prisma.flat.update({
      where: { id: flat.id },
      data: { occupancyStatus: 'OCCUPIED', ownerName: ru.name },
    })
    residentRecords.push(resident)
  }

  // ============ STAFF ============
  console.log('  → Creating staff records...')
  const staffList = [
    { name: 'Suresh Yadav', email: 'suresh@society.com', phone: '+91 97000 11111', dept: 'SECURITY', position: 'Security Guard', salary: 18000, userId: guardUsers[0].id },
    { name: 'Mahesh Verma', email: 'mahesh@society.com', phone: '+91 97000 22222', dept: 'SECURITY', position: 'Security Guard', salary: 18000, userId: guardUsers[1].id },
    { name: 'Lakshmi Devi', email: 'lakshmi@society.com', phone: '+91 97000 33333', dept: 'HOUSEKEEPING', position: 'Housekeeping Lead', salary: 15000 },
    { name: 'Ramesh Kumar', email: 'ramesh@society.com', phone: '+91 97000 44444', dept: 'ELECTRICAL', position: 'Electrician', salary: 22000 },
    { name: 'Ganesh Rao', email: 'ganesh@society.com', phone: '+91 97000 55555', dept: 'PLUMBING', position: 'Plumber', salary: 20000 },
    { name: 'Mohan Lal', email: 'mohan@society.com', phone: '+91 97000 66666', dept: 'GARDENING', position: 'Gardener', salary: 14000 },
    { name: 'Deepak Sharma', email: 'deepak@society.com', phone: '+91 97000 77777', dept: 'MAINTENANCE', position: 'Maintenance Worker', salary: 18000 },
  ]

  for (let i = 0; i < staffList.length; i++) {
    const s = staffList[i]
    await prisma.staff.create({
      data: {
        staffId: `STF-${String(i + 1).padStart(4, '0')}`,
        userId: s.userId || null,
        name: s.name,
        email: s.email,
        phone: s.phone,
        department: s.dept,
        position: s.position,
        salary: s.salary,
        joinDate: new Date(2023, 0, 1 + i),
        active: true,
      }
    })
  }

  // ============ MAINTENANCE BILLS ============
  console.log('  → Generating maintenance bills...')
  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const currentYear = now.getFullYear()

  for (const resident of residentRecords) {
    for (let m = 0; m < 3; m++) {
      const billDate = new Date(currentYear, currentMonth - 1 - m, 1)
      const month = billDate.getMonth() + 1
      const year = billDate.getFullYear()
      const flat = flats.find(f => f.id === resident.flatId)!
      const billNumber = `BIL-${year}-${String(month).padStart(2, '0')}-${resident.residentId.replace('RES-', '')}`
      const dueDate = new Date(year, month - 1, 10)
      const isPaid = m > 0
      const isOverdue = m === 0 && now.getDate() > 10
      const penalty = isOverdue ? flat.maintenanceCharge * 0.05 : 0

      const bill = await prisma.maintenanceBill.create({
        data: {
          billNumber,
          flatId: flat.id,
          month,
          year,
          baseAmount: flat.maintenanceCharge,
          penalty,
          totalAmount: flat.maintenanceCharge + penalty,
          dueDate,
          status: isPaid ? 'PAID' : (isOverdue ? 'OVERDUE' : 'PENDING'),
        }
      })

      if (isPaid) {
        const txnRef = `TXN${Date.now()}${Math.floor(Math.random() * 10000)}`
        const receipt = `RCP${Date.now()}${Math.floor(Math.random() * 1000)}`
        await prisma.payment.create({
          data: {
            paymentId: `PAY-${billNumber.split('-').pop()}-${m}`,
            billId: bill.id,
            residentId: resident.id,
            amount: bill.totalAmount,
            paymentMethod: ['UPI', 'CARD', 'NET_BANKING'][m % 3],
            transactionRef: txnRef,
            status: 'COMPLETED',
            paidById: resident.userId,
            receiptNumber: receipt,
            createdAt: new Date(year, month - 1, 15),
          }
        })
      }
    }
  }

  // ============ COMPLAINTS ============
  console.log('  → Creating complaints...')
  const complaintData = [
    { resident: 0, category: 'ELECTRICAL', title: 'Light not working in bedroom', desc: 'The main light in the master bedroom has stopped working since yesterday. Need urgent repair.', status: 'PENDING' },
    { resident: 1, category: 'PLUMBING', title: 'Leaking kitchen tap', desc: 'Kitchen tap is continuously leaking, water wastage issue.', status: 'IN_PROGRESS' },
    { resident: 2, category: 'WATER_SUPPLY', title: 'No water supply in morning', desc: 'Water supply is irregular between 6-8 AM for past 3 days.', status: 'RESOLVED' },
    { resident: 3, category: 'CLEANING', title: 'Common corridor not cleaned', desc: 'The 3rd floor corridor has not been cleaned for 2 days.', status: 'PENDING' },
    { resident: 4, category: 'LIFT', title: 'Lift making noise', desc: 'Tower B lift is making unusual noise while moving.', status: 'IN_PROGRESS' },
    { resident: 5, category: 'SECURITY', title: 'Visitor gate issue', desc: 'Main gate security camera not working properly.', status: 'RESOLVED' },
    { resident: 6, category: 'PARKING', title: 'Wrong parking', desc: 'Someone is parking in my designated spot regularly.', status: 'REJECTED' },
    { resident: 7, category: 'OTHER', title: 'Cable TV issue', desc: 'Cable connection in society premise needs attention.', status: 'PENDING' },
  ]

  for (let i = 0; i < complaintData.length; i++) {
    const c = complaintData[i]
    const resident = residentRecords[c.resident]
    await prisma.complaint.create({
      data: {
        complaintId: `CMP-${String(i + 1).padStart(4, '0')}`,
        raisedById: resident.userId,
        residentId: resident.id,
        category: c.category,
        title: c.title,
        description: c.desc,
        status: c.status,
        assignedToId: c.status !== 'PENDING' ? guardUsers[0].id : null,
        remarks: c.status === 'RESOLVED' ? 'Issue has been fixed and verified.' : (c.status === 'IN_PROGRESS' ? 'Technician assigned, work in progress.' : (c.status === 'REJECTED' ? 'Invalid complaint, no action needed.' : null)),
        resolvedAt: c.status === 'RESOLVED' ? new Date(Date.now() - 86400000 * 2) : null,
        createdAt: new Date(Date.now() - 86400000 * (i + 1)),
      }
    })
  }

  // ============ NOTICES ============
  console.log('  → Creating notices...')
  const notices = [
    { title: 'Holi Celebration Event', content: 'Dear Residents, we are organizing Holi celebration on 25th March at the community hall. All are invited to participate and make it memorable.', category: 'EVENT', pinned: true },
    { title: 'Water Supply Maintenance', content: 'Water supply will be temporarily interrupted on 15th from 10 AM to 2 PM due to tank cleaning. Please store water in advance.', category: 'IMPORTANT', pinned: true },
    { title: 'Annual General Meeting', content: 'AGM scheduled for 30th March at 6 PM in the community hall. All flat owners are requested to attend.', category: 'GENERAL', pinned: false },
    { title: 'Fire Safety Drill', content: 'Mandatory fire safety drill on 20th March at 11 AM. Please cooperate with the safety team.', category: 'EMERGENCY', pinned: false },
    { title: 'New Gym Timings', content: 'Society gym will now operate from 5 AM to 11 PM effective immediately.', category: 'GENERAL', pinned: false },
  ]

  for (const n of notices) {
    await prisma.notice.create({
      data: {
        title: n.title,
        content: n.content,
        category: n.category,
        createdById: adminUser.id,
        pinned: n.pinned,
      }
    })
  }

  // ============ VISITORS ============
  console.log('  → Creating visitors...')
  const visitorData = [
    { name: 'Rakesh (Amazon Delivery)', mobile: '+91 99111 22334', purpose: 'Package Delivery', flatIdx: 0, vehicle: 'KA01 AB 1122', count: 1 },
    { name: 'Anjali Mehra', mobile: '+91 99222 33445', purpose: 'Family Visit', flatIdx: 1, vehicle: 'DL01 XY 5566', count: 2 },
    { name: 'Dr. Suresh', mobile: '+91 99333 44556', purpose: 'Medical Checkup', flatIdx: 2, vehicle: '', count: 1 },
    { name: 'Cab Driver - Uber', mobile: '+91 99444 55667', purpose: 'Cab Pickup', flatIdx: 3, vehicle: 'DL02 ZZ 7788', count: 1 },
    { name: "Priya's Mother", mobile: '+91 99555 66778', purpose: 'Family Visit', flatIdx: 4, vehicle: 'DL03 PQ 9900', count: 1 },
    { name: 'Plumber Service', mobile: '+91 99666 77889', purpose: 'Service Visit', flatIdx: 5, vehicle: '', count: 1 },
  ]

  for (let i = 0; i < visitorData.length; i++) {
    const v = visitorData[i]
    const resident = residentRecords[v.flatIdx]
    const flat = flats.find(f => f.id === resident.flatId)!
    const otp = generateOtp()
    const qrPayload = generateQrPayload(`temp-${i}`, otp)
    const expectedArrival = new Date(Date.now() + (i - 2) * 3600000)
    const isCheckedIn = i < 2
    const isCheckedOut = i === 0

    await prisma.visitor.create({
      data: {
        visitorName: v.name,
        mobileNumber: v.mobile,
        purposeOfVisit: v.purpose,
        flatId: flat.id,
        residentId: resident.id,
        approvedById: resident.userId,
        expectedArrivalTime: expectedArrival,
        vehicleNumber: v.vehicle || null,
        numberOfVisitors: v.count,
        qrCode: qrPayload,
        otpCode: otp,
        status: isCheckedOut ? 'CHECKED_OUT' : (isCheckedIn ? 'CHECKED_IN' : 'PRE_APPROVED'),
        entryTime: isCheckedIn ? new Date(Date.now() - 3600000 * (3 - i)) : null,
        exitTime: isCheckedOut ? new Date(Date.now() - 1800000) : null,
        createdAt: new Date(Date.now() - 3600000 * (i + 1)),
      }
    })
  }

  // ============ NOTIFICATIONS ============
  console.log('  → Creating notifications...')
  for (const ru of residentUsers) {
    await prisma.notification.create({
      data: {
        userId: ru.id,
        title: 'Maintenance Bill Generated',
        message: 'Your maintenance bill for this month has been generated. Please pay before the due date.',
        type: 'INFO',
        read: false,
      }
    })
    await prisma.notification.create({
      data: {
        userId: ru.id,
        title: 'New Notice Published',
        message: 'A new notice has been published. Check the notice board for details.',
        type: 'INFO',
        read: false,
      }
    })
  }

  await prisma.notification.create({
    data: {
      userId: adminUser.id,
      title: 'Welcome to Smart Society',
      message: 'System has been set up successfully. Use the admin dashboard to manage everything.',
      type: 'SUCCESS',
      read: false,
    }
  })

  console.log('\n✅ Seeding completed successfully!')
  console.log('\n📋 Login Credentials:')
  console.log('   Admin:    admin@society.com    / admin123')
  console.log('   Resident: priya@society.com   / resident123')
  console.log('   Guard:    suresh@society.com  / guard123')
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
