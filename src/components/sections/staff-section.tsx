'use client'

import { useEffect, useState } from 'react'
import { ClipboardList, Plus, Search, Edit, Trash2, Shield, Brush, Zap, Droplets, Flower2, Wrench, Briefcase } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader } from '@/components/shared/page-header'
import { Loading } from '@/components/shared/loading'
import { EmptyState } from '@/components/shared/empty-state'
import { StatCard } from '@/components/shared/stat-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { formatCurrency, formatDate } from '@/lib/helpers'

interface Staff {
  id: string
  staffId: string
  name: string
  email: string
  phone: string
  department: string
  position: string
  salary: number
  joinDate: string
  active: boolean
  user: { email: string; phone: string | null; avatar: string | null; lastLogin: string | null } | null
}

const DEPARTMENTS = {
  SECURITY: { label: 'Security', icon: Shield, color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  HOUSEKEEPING: { label: 'Housekeeping', icon: Brush, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  ELECTRICAL: { label: 'Electrical', icon: Zap, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  PLUMBING: { label: 'Plumbing', icon: Droplets, color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400' },
  GARDENING: { label: 'Gardening', icon: Flower2, color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
  MAINTENANCE: { label: 'Maintenance', icon: Wrench, color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
} as const

export function StaffSection() {
  const [staff, setStaff] = useState<Staff[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [deptFilter, setDeptFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Staff | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const fetchStaff = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (deptFilter) params.set('department', deptFilter)
      const res = await api.get<{ staff: Staff[] }>(`/staff?${params.toString()}`)
      setStaff(res.staff)
    } catch (err) {
      console.error(err)
      toast.error('Failed to load staff')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchStaff() }, [search, deptFilter])

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await api.delete(`/staff/${deleteId}`)
      toast.success('Staff deleted')
      setDeleteId(null)
      fetchStaff()
    } catch (err) {
      toast.error('Failed to delete staff')
    }
  }

  if (loading) return <Loading fullScreen message="Loading staff..." />

  const totalSalary = staff.filter(s => s.active).reduce((sum, s) => sum + s.salary, 0)
  const activeCount = staff.filter(s => s.active).length

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Staff Management"
        description="Manage security, housekeeping, and maintenance staff"
        icon={ClipboardList}
        action={<Button onClick={() => { setEditing(null); setShowForm(true) }}><Plus className="h-4 w-4 mr-2" />Add Staff</Button>}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Total Staff" value={staff.length} icon={Briefcase} color="blue" />
        <StatCard title="Active" value={activeCount} icon={Shield} color="green" />
        <StatCard title="Monthly Salary" value={formatCurrency(totalSalary)} icon={Briefcase} color="purple" />
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search staff..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={deptFilter || 'ALL'} onValueChange={(v) => setDeptFilter(v === 'ALL' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="All Departments" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Departments</SelectItem>
                {Object.entries(DEPARTMENTS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {staff.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No staff found" description="Add staff members to get started" />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Staff ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead className="hidden md:table-cell">Position</TableHead>
                    <TableHead className="hidden lg:table-cell">Phone</TableHead>
                    <TableHead className="hidden lg:table-cell">Salary</TableHead>
                    <TableHead className="hidden xl:table-cell">Join Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staff.map(s => {
                    const dept = DEPARTMENTS[s.department as keyof typeof DEPARTMENTS] || DEPARTMENTS.MAINTENANCE
                    const Icon = dept.icon
                    return (
                      <TableRow key={s.id}>
                        <TableCell className="font-mono text-xs">{s.staffId}</TableCell>
                        <TableCell>
                          <p className="text-sm font-medium">{s.name}</p>
                          <p className="text-xs text-muted-foreground">{s.email}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`gap-1 ${dept.color}`}>
                            <Icon className="h-3 w-3" />
                            {dept.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm">{s.position}</TableCell>
                        <TableCell className="hidden lg:table-cell text-sm">{s.phone}</TableCell>
                        <TableCell className="hidden lg:table-cell text-sm">{formatCurrency(s.salary)}</TableCell>
                        <TableCell className="hidden xl:table-cell text-sm">{formatDate(s.joinDate)}</TableCell>
                        <TableCell>
                          {s.active ? <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">Active</Badge> : <Badge variant="secondary">Inactive</Badge>}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" onClick={() => { setEditing(s); setShowForm(true) }}><Edit className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" onClick={() => setDeleteId(s.id)} className="text-red-600"><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {showForm && <StaffForm staff={editing} onClose={() => { setShowForm(false); setEditing(null) }} onSaved={() => { setShowForm(false); setEditing(null); fetchStaff() }} />}

      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Staff</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Are you sure you want to delete this staff member?</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function StaffForm({ staff, onClose, onSaved }: { staff: Staff | null; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: staff?.name || '',
    email: staff?.email || '',
    phone: staff?.phone || '',
    department: staff?.department || 'SECURITY',
    position: staff?.position || '',
    salary: staff?.salary?.toString() || '0',
    joinDate: staff?.joinDate ? new Date(staff.joinDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    active: staff?.active ?? true,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (staff) {
        await api.put(`/staff/${staff.id}`, form)
        toast.success('Staff updated')
      } else {
        await api.post('/staff', form)
        toast.success('Staff added')
      }
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save staff')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{staff ? 'Edit Staff' : 'Add Staff Member'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone *</Label>
              <Input id="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="position">Position *</Label>
              <Input id="position" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} required placeholder="e.g. Security Guard" />
            </div>
            <div className="space-y-2">
              <Label>Department</Label>
              <Select value={form.department} onValueChange={(v) => setForm({ ...form, department: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(DEPARTMENTS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="salary">Salary (₹)</Label>
              <Input id="salary" type="number" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="joinDate">Join Date</Label>
              <Input id="joinDate" type="date" value={form.joinDate} onChange={(e) => setForm({ ...form, joinDate: e.target.value })} />
            </div>
            <div className="space-y-2 flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="rounded" />
                <span className="text-sm">Active</span>
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : (staff ? 'Update' : 'Add Staff')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
