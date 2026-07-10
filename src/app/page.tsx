'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/lib/store'
import { setToken } from '@/lib/api-client'
import { FullPageLoading } from '@/components/shared/loading'
import { LoginPage } from '@/components/dashboard/login-page'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { AdminDashboard } from '@/components/sections/admin-dashboard'
import { ResidentDashboard } from '@/components/sections/resident-dashboard'
import { GuardDashboard } from '@/components/sections/guard-dashboard'
import { ResidentsSection } from '@/components/sections/residents-section'
import { FlatsSection } from '@/components/sections/flats-section'
import { MaintenanceSection } from '@/components/sections/maintenance-section'
import { PaymentsSection } from '@/components/sections/payments-section'
import { ComplaintsSection } from '@/components/sections/complaints-section'
import { NoticesSection } from '@/components/sections/notices-section'
import { VisitorsSection } from '@/components/sections/visitors-section'
import { StaffSection } from '@/components/sections/staff-section'
import { ReportsSection } from '@/components/sections/reports-section'
import { ScanSection } from '@/components/sections/scan-section'
import { ProfileSection } from '@/components/sections/profile-section'
import { NotificationsSection } from '@/components/sections/notifications-section'
import { FamilySection } from '@/components/sections/family-section'
import { SectionKey } from '@/lib/navigation'

export default function Home() {
  const { user, token, isAuthenticated, fetchUser, isLoading } = useAuthStore()
  const [activeSection, setActiveSection] = useState<SectionKey>('dashboard')
  const [initLoading, setInitLoading] = useState(true)

  // On mount, if we have a token in localStorage but no user, fetch user
  useEffect(() => {
    const init = async () => {
      // Check for stored token
      if (typeof window !== 'undefined') {
        const storedToken = localStorage.getItem('auth_token')
        const stored = localStorage.getItem('auth-storage')
        if (storedToken && stored) {
          try {
            const parsed = JSON.parse(stored)
            if (parsed?.state?.token && parsed?.state?.user) {
              setToken(parsed.state.token)
              if (!isAuthenticated) {
                await fetchUser()
              }
            } else {
              setToken(null)
            }
          } catch {
            setToken(null)
          }
        }
      }
      setInitLoading(false)
    }
    init()
  }, [])

  // Track previous role to reset section on role change
  const [prevRole, setPrevRole] = useState<string | undefined>(undefined)
  if (user?.role !== prevRole) {
    setPrevRole(user?.role)
    if (activeSection !== 'dashboard') setActiveSection('dashboard')
  }

  if (initLoading || isLoading) return <FullPageLoading />

  if (!isAuthenticated || !user) {
    return <LoginPage />
  }

  const renderSection = () => {
    // Admin sections
    if (user.role === 'ADMIN') {
      switch (activeSection) {
        case 'dashboard': return <AdminDashboard />
        case 'residents': return <ResidentsSection />
        case 'flats': return <FlatsSection />
        case 'maintenance': return <MaintenanceSection />
        case 'payments': return <PaymentsSection />
        case 'complaints': return <ComplaintsSection />
        case 'notices': return <NoticesSection />
        case 'visitors': return <VisitorsSection />
        case 'staff': return <StaffSection />
        case 'reports': return <ReportsSection />
        case 'profile': return <ProfileSection />
        case 'notifications': return <NotificationsSection />
        default: return <AdminDashboard />
      }
    }

    // Resident sections
    if (user.role === 'RESIDENT') {
      switch (activeSection) {
        case 'dashboard': return <ResidentDashboard onNavigate={setActiveSection} />
        case 'myBills': return <MaintenanceSection />
        case 'myPayments': return <PaymentsSection residentView />
        case 'myComplaints': return <ComplaintsSection residentView />
        case 'notices': return <NoticesSection />
        case 'myVisitors': return <VisitorsSection residentView />
        case 'family': return <FamilySection />
        case 'profile': return <ProfileSection />
        case 'notifications': return <NotificationsSection />
        default: return <ResidentDashboard onNavigate={setActiveSection} />
      }
    }

    // Guard sections
    if (user.role === 'GUARD') {
      switch (activeSection) {
        case 'dashboard': return <GuardDashboard onNavigate={setActiveSection} />
        case 'scan': return <ScanSection />
        case 'visitors': return <VisitorsSection />
        case 'logs': return <VisitorsSection />
        case 'notices': return <NoticesSection />
        case 'profile': return <ProfileSection />
        case 'notifications': return <NotificationsSection />
        default: return <GuardDashboard onNavigate={setActiveSection} />
      }
    }

    return null
  }

  return (
    <DashboardShell activeSection={activeSection} onSectionChange={setActiveSection}>
      {renderSection()}
    </DashboardShell>
  )
}
