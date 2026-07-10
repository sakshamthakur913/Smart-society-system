import { LucideIcon, LayoutDashboard, Users, Building2, Wrench, CreditCard, MessageSquare, Bell, UserCheck, FileText, QrCode, ClipboardList, Receipt } from 'lucide-react'

export type SectionKey =
  | 'dashboard'
  | 'residents'
  | 'flats'
  | 'maintenance'
  | 'payments'
  | 'complaints'
  | 'notices'
  | 'visitors'
  | 'staff'
  | 'reports'
  | 'profile'
  | 'notifications'
  | 'scan'
  | 'logs'
  | 'myBills'
  | 'myComplaints'
  | 'myVisitors'
  | 'myPayments'
  | 'family'
  | 'security'

export interface NavItem {
  key: SectionKey
  label: string
  icon: LucideIcon
  badge?: string
}

export const ADMIN_NAV: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'residents', label: 'Residents', icon: Users },
  { key: 'flats', label: 'Flats', icon: Building2 },
  { key: 'maintenance', label: 'Maintenance', icon: Wrench },
  { key: 'payments', label: 'Payments', icon: CreditCard },
  { key: 'complaints', label: 'Complaints', icon: MessageSquare },
  { key: 'notices', label: 'Notice Board', icon: Bell },
  { key: 'visitors', label: 'Visitors', icon: UserCheck },
  { key: 'staff', label: 'Staff', icon: ClipboardList },
  { key: 'reports', label: 'Reports', icon: FileText },
]

export const RESIDENT_NAV: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'myBills', label: 'My Bills', icon: Receipt },
  { key: 'myPayments', label: 'Payment History', icon: CreditCard },
  { key: 'myComplaints', label: 'My Complaints', icon: MessageSquare },
  { key: 'notices', label: 'Notice Board', icon: Bell },
  { key: 'myVisitors', label: 'Pre-Approve Visitors', icon: UserCheck },
  { key: 'family', label: 'Family & Profile', icon: Users },
]

export const GUARD_NAV: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'scan', label: 'Verify / Scan QR', icon: QrCode },
  { key: 'visitors', label: 'Visitor Logs', icon: UserCheck },
  { key: 'logs', label: 'Activity Logs', icon: ClipboardList },
  { key: 'notices', label: 'Notice Board', icon: Bell },
]
