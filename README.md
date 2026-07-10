# Smart Society Management System

A complete, production-ready full-stack web application that digitizes and simplifies apartment and residential society management. The system provides a secure, modern, responsive platform for three types of users: **Administrator, Resident, and Security Guard**.

## Features

### Authentication & Security
- JWT-based authentication with bcrypt password hashing
- Role-based authorization (Admin, Resident, Security Guard)
- Login, Logout, Change Password, Forgot Password (demo)
- Session management with persistent tokens
- Protected API routes with middleware

### Admin Dashboard
- Comprehensive statistics: Total Residents, Flats (Occupied/Vacant), Today's Visitors, Pending/Resolved Complaints, Monthly Collection, Pending Payments, Staff
- Interactive charts (visitor trends, complaint statistics, maintenance collections, resident growth, payment methods)
- Recent activity feeds (visitors, complaints)

### Resident Management
- Full CRUD operations (Create, Read, Update, Delete)
- Search by name, email, phone, resident ID, vehicle number
- Filter by tower and occupancy status
- Profile image upload via Multer-equivalent API
- Family members management
- Vehicle, emergency contact, date of birth tracking
- Detailed resident view dialog

### Flat Management
- Add, edit, delete, search flats
- Filter by tower, status, flat type
- Track flat type (1BHK/2BHK/3BHK/4BHK), area, maintenance charges
- Auto-assign/release flats on resident changes
- Occupancy status tracking

### Maintenance Management
- Auto-generate monthly maintenance bills for all occupied flats
- Late payment penalty calculation (2% per day, capped at 20%)
- View pending, paid, and overdue bills
- Download printable PDF invoices
- Payment history per bill
- Monthly financial reports

### Payment Module
- Demo online payment gateway supporting UPI, Debit/Credit Card, Net Banking
- Receipt generation with unique receipt numbers
- Transaction reference tracking
- Payment history with filters

### Complaint Management
- 8 categories: Electrical, Plumbing, Water Supply, Cleaning, Security, Lift, Parking, Other
- Status workflow: Pending → In Progress → Resolved/Rejected
- Image upload support
- Admin can assign complaints to staff and add remarks
- Residents get notified on status changes
- Search and filter complaints

### Notice Board
- 4 notice categories: General, Important, Emergency, Event
- Pin important notices to top
- Activate/deactivate notices
- Auto-notify residents on new notices
- Search and filter

### Visitor Management System
- Residents pre-approve visitors with full details (name, mobile, purpose, flat, expected arrival, vehicle, count)
- Auto-generated unique QR code + 6-digit OTP for each visitor pass
- Security guards verify via OTP or QR code
- Track visitor entry/exit times
- Maintain complete visitor history
- Cancel pre-approved visitors

### Staff Management
- Manage security guards, housekeeping, electricians, plumbers, gardeners, maintenance workers
- Track department, position, salary, join date, active status
- Add, edit, delete staff records
- Search and filter by department

### Resident Dashboard
- Personalized welcome with flat info
- Quick stats (pending bills, paid bills, complaints, visitors, notices)
- Quick action shortcuts
- Recent payments and complaints
- Payment trend chart
- Full self-service: pay bills, file complaints, pre-approve visitors, view notices, manage family

### Security Guard Dashboard
- Today's stats (checked-in, pending approvals, total visitors, completed)
- Currently inside the society list with one-click checkout
- 7-day visitor activity chart
- Recent visitors list
- QR/OTP verification page with tabs (OTP, QR Code, Search)
- Check-in/check-out workflow

### Reports & Analytics
- 6 report types: Maintenance Collection, Visitor History, Complaints, Payment Records, Staff Performance, Occupancy
- Export to PDF (printable format)
- Export to Excel/CSV
- Summary statistics for each report
- Detailed records table

### Additional Features
- 🔔 Notification system (per-user, with unread counts)
- 🌓 Dark/Light theme toggle with persistence
- 📱 Fully responsive design (mobile, tablet, desktop)
- 🎨 Material UI-inspired design with white & blue color scheme
- 🔍 Global search functionality
- 📊 Advanced filtering, sorting
- ⚡ Loading indicators, toast notifications
- 🎯 Modal forms, responsive tables
- 👤 Profile dropdown menu with quick actions
- 🏢 Professional sidebar navigation per role

## Tech Stack

### Frontend
- **Framework**: Next.js 16 (App Router) with React 19
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4 with shadcn/ui component library
- **State Management**: Zustand (auth) + React hooks
- **Charts**: Recharts
- **Forms**: React Hook Form + Zod
- **Icons**: Lucide React
- **Notifications**: Sonner + Radix UI Toast
- **QR Codes**: qrcode library
- **PDF/Print**: Custom print-window-based invoice generation
- **Excel/CSV**: Client-side CSV generation

### Backend
- **Runtime**: Next.js API Routes (Node.js)
- **Database ORM**: Prisma 6
- **Database**: SQLite (dev) — easily switchable to MySQL/PostgreSQL via Prisma
- **Authentication**: JWT (jsonwebtoken) + bcryptjs
- **File Upload**: Native FormData processing
- **Validation**: Schema-level + input validation

### Architecture
- **Pattern**: MVC-inspired (Models via Prisma, Views via React components, Controllers via API routes)
- **API Style**: RESTful with consistent response format
- **Error Handling**: Centralized error responses with proper HTTP status codes
- **Security**: JWT tokens, password hashing, role-based access control, input validation

## Database Schema

The system uses 11 normalized tables with proper foreign keys:
- **User** — base authentication table
- **Resident** — extends User with resident-specific fields
- **Flat** — physical apartments
- **Visitor** — pre-approved visitor passes
- **VisitorLog** — entry/exit audit trail
- **Complaint** — resident complaints
- **Notice** — society announcements
- **MaintenanceBill** — monthly bills
- **Payment** — payment transactions
- **Staff** — staff members
- **StaffAttendance** — daily attendance
- **Notification** — user notifications

## Installation & Setup

### Prerequisites
- Node.js 18+ or Bun
- npm/bun package manager

### Quick Start
```bash
# Install dependencies
bun install

# Set up environment
cp .env.example .env
# Edit .env with your settings

# Push database schema
bun run db:push

# Seed sample data
bun run scripts/seed.ts

# Start development server
bun run dev
```

### Environment Variables (.env)
```
DATABASE_URL="file:./db/custom.db"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
```

## Demo Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Administrator | admin@society.com | admin123 |
| Resident | priya@society.com | resident123 |
| Security Guard | suresh@society.com | guard123 |

Additional residents: amit@society.com, sneha@society.com, vikram@society.com, anita@society.com, rohan@society.com, kavya@society.com, arjun@society.com (all use `resident123`)

Additional guard: mahesh@society.com (password: `guard123`)

## API Documentation

All endpoints are RESTful and require JWT Bearer token authentication (except `/auth/login` and `/auth/forgot-password`).

### Authentication
- `POST /api/auth/login` — Login with email/password
- `GET /api/auth/me` — Get current user
- `POST /api/auth/change-password` — Change password
- `POST /api/auth/forgot-password` — Request password reset (demo)
- `PUT /api/auth/forgot-password` — Reset password (demo)

### Dashboard
- `GET /api/dashboard/admin` — Admin stats and charts (Admin only)
- `GET /api/dashboard/resident` — Resident dashboard data (Resident only)
- `GET /api/dashboard/guard` — Guard dashboard data (Guard only)

### Residents (Admin, Guard can view; Admin can edit)
- `GET /api/residents` — List with search, pagination
- `POST /api/residents` — Create resident (Admin)
- `GET /api/residents/[id]` — Get resident details
- `PUT /api/residents/[id]` — Update resident
- `DELETE /api/residents/[id]` — Delete resident (Admin)

### Flats
- `GET /api/flats` — List with search, filters
- `POST /api/flats` — Create (Admin)
- `GET /api/flats/[id]` — Get details
- `PUT /api/flats/[id]` — Update (Admin)
- `DELETE /api/flats/[id]` — Delete (Admin, if vacant)

### Maintenance Bills
- `GET /api/maintenance` — List bills (Residents see only their own)
- `POST /api/maintenance/generate` — Auto-generate monthly bills (Admin)
- `GET /api/maintenance/[id]` — Bill details with payments
- `PUT /api/maintenance/[id]` — Update bill (Admin)
- `DELETE /api/maintenance/[id]` — Delete bill (Admin, if no payments)

### Payments
- `GET /api/payments` — List payments (Residents see only their own)
- `POST /api/payments` — Process demo payment
- `GET /api/payments/[id]` — Payment receipt details

### Complaints
- `GET /api/complaints` — List with filters (Residents see only their own)
- `POST /api/complaints` — File new complaint
- `GET /api/complaints/[id]` — Get details
- `PUT /api/complaints/[id]` — Update (Admin: status, assign, remarks; Resident: edit if Pending)
- `DELETE /api/complaints/[id]` — Delete (Admin)

### Notices
- `GET /api/notices` — List with filters
- `POST /api/notices` — Create (Admin)
- `GET /api/notices/[id]` — Get details
- `PUT /api/notices/[id]` — Update (Admin)
- `DELETE /api/notices/[id]` — Delete (Admin)

### Visitors
- `GET /api/visitors` — List with filters (Residents see only their own)
- `POST /api/visitors` — Pre-approve visitor (generates QR + OTP)
- `GET /api/visitors/[id]` — Get details with logs
- `PUT /api/visitors/[id]` — Update status
- `DELETE /api/visitors/[id]` — Delete (Admin, or Resident if pre-approved)
- `POST /api/visitors/verify` — Verify visitor by OTP or QR (Guard/Admin)
- `POST /api/visitors/[id]/checkout` — Check-in visitor
- `PUT /api/visitors/[id]/checkout` — Check-out visitor

### Staff
- `GET /api/staff` — List with filters
- `POST /api/staff` — Create (Admin)
- `GET /api/staff/[id]` — Get details with attendance
- `PUT /api/staff/[id]` — Update (Admin)
- `DELETE /api/staff/[id]` — Delete (Admin)

### Notifications
- `GET /api/notifications` — List user notifications
- `PUT /api/notifications/[id]/read` — Mark as read

### Reports (Admin only)
- `GET /api/reports?type=maintenance` — Maintenance collection report
- `GET /api/reports?type=visitors` — Visitor history report
- `GET /api/reports?type=complaints` — Complaints report
- `GET /api/reports?type=payments` — Payment records report
- `GET /api/reports?type=staff` — Staff performance report
- `GET /api/reports?type=occupancy` — Occupancy report

### File Upload
- `POST /api/upload` — Upload image (JPEG/PNG/WebP/GIF, max 5MB)

## Project Structure

```
├── prisma/
│   └── schema.prisma              # Database schema (11 models)
├── scripts/
│   └── seed.ts                    # Database seeding script
├── src/
│   ├── app/
│   │   ├── api/                   # RESTful API routes
│   │   │   ├── auth/              # Authentication endpoints
│   │   │   ├── dashboard/         # Role-specific dashboard data
│   │   │   ├── residents/         # Resident CRUD
│   │   │   ├── flats/             # Flat CRUD
│   │   │   ├── maintenance/       # Bills & generation
│   │   │   ├── payments/          # Payment processing
│   │   │   ├── complaints/        # Complaint management
│   │   │   ├── notices/           # Notice board
│   │   │   ├── visitors/          # Visitor passes + verification
│   │   │   ├── staff/             # Staff management
│   │   │   ├── notifications/     # User notifications
│   │   │   ├── reports/           # Report generation
│   │   │   └── upload/            # File upload
│   │   ├── globals.css            # Tailwind + theme variables
│   │   ├── layout.tsx             # Root layout with providers
│   │   └── page.tsx               # Main app entry (auth + dashboard router)
│   ├── components/
│   │   ├── ui/                    # shadcn/ui base components
│   │   ├── shared/                # Reusable components (StatCard, PageHeader, etc.)
│   │   ├── dashboard/             # Dashboard shell, sidebar, charts
│   │   ├── sections/              # Feature sections (one per module)
│   │   └── theme-provider.tsx     # Theme provider wrapper
│   └── lib/
│       ├── auth.ts                # JWT & bcrypt utilities
│       ├── auth-middleware.ts     # Auth middleware & helpers
│       ├── api-client.ts          # Frontend API client
│       ├── db.ts                  # Prisma client
│       ├── helpers.ts             # Utility functions
│       ├── navigation.ts          # Navigation config per role
│       ├── store.ts               # Zustand auth store
│       └── utils.ts               # shadcn utility
└── package.json
```

## License

This project is built for educational purposes as a final-year major project.
