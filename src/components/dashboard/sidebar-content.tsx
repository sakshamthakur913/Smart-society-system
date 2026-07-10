'use client'

import { Building2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ADMIN_NAV, RESIDENT_NAV, GUARD_NAV, NavItem, SectionKey } from '@/lib/navigation'

interface SidebarContentProps {
  activeSection: SectionKey
  onSectionChange: (section: SectionKey) => void
}

function SidebarLink({ item, activeSection, onSectionChange }: { item: NavItem } & SidebarContentProps) {
  const Icon = item.icon
  const isActive = activeSection === item.key

  return (
    <button
      onClick={() => onSectionChange(item.key)}
      className={cn(
        'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors w-full text-left',
        isActive
          ? 'bg-primary text-primary-foreground shadow-sm'
          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{item.label}</span>
      {item.badge && (
        <span className="ml-auto text-xs bg-primary-foreground/20 px-1.5 py-0.5 rounded">
          {item.badge}
        </span>
      )}
    </button>
  )
}

function SidebarLayout({ children, role }: { children: React.ReactNode; role: string }) {
  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
            SS
          </div>
          <div>
            <p className="text-sm font-bold text-foreground leading-tight">Smart Society</p>
            <p className="text-[11px] text-muted-foreground leading-tight capitalize">{role} Portal</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {children}
      </nav>
      <div className="p-4 border-t">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Building2 className="h-4 w-4" />
          <span>Green Valley Residency</span>
        </div>
      </div>
    </div>
  )
}

export function AdminSidebar(props: SidebarContentProps) {
  return (
    <SidebarLayout role="Admin">
      {ADMIN_NAV.map(item => (
        <SidebarLink key={item.key} item={item} {...props} />
      ))}
    </SidebarLayout>
  )
}

export function ResidentSidebar(props: SidebarContentProps) {
  return (
    <SidebarLayout role="Resident">
      {RESIDENT_NAV.map(item => (
        <SidebarLink key={item.key} item={item} {...props} />
      ))}
    </SidebarLayout>
  )
}

export function GuardSidebar(props: SidebarContentProps) {
  return (
    <SidebarLayout role="Guard">
      {GUARD_NAV.map(item => (
        <SidebarLink key={item.key} item={item} {...props} />
      ))}
    </SidebarLayout>
  )
}
