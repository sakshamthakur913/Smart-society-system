'use client'

import { useEffect, useState } from 'react'
import { MessageSquare, Plus, Search, Eye, Edit, Trash2, Zap, Droplets, Waves, Brush, Shield, ArrowUp, Car, MoreHorizontal, UserCog } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader } from '@/components/shared/page-header'
import { Loading } from '@/components/shared/loading'
import { EmptyState } from '@/components/shared/empty-state'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { formatDateTime } from '@/lib/helpers'
import { useAuthStore } from '@/lib/store'

interface Complaint {
  id: string
  complaintId: string
  category: string
  title: string
  description: string
  imageUrl: string | null
  status: string
  remarks: string | null
  resolvedAt: string | null
  createdAt: string
  resident: { name: string; residentId: string; flat: { flatNumber: string } | null } | null
  raisedBy: { name: string } | null
  assignedTo: { id: string; name: string } | null
}

const CATEGORIES = [
  { value: 'ELECTRICAL', label: 'Electrical', icon: Zap },
  { value: 'PLUMBING', label: 'Plumbing', icon: Droplets },
  { value: 'WATER_SUPPLY', label: 'Water Supply', icon: Waves },
  { value: 'CLEANING', label: 'Cleaning', icon: Brush },
  { value: 'SECURITY', label: 'Security', icon: Shield },
  { value: 'LIFT', label: 'Lift', icon: ArrowUp },
  { value: 'PARKING', label: 'Parking', icon: Car },
  { value: 'OTHER', label: 'Other', icon: MoreHorizontal },
]

export function ComplaintsSection({ residentView = false }: { residentView?: boolean }) {
  const { user } = useAuthStore()
  const [complaints, setComplaints] = useState<Complaint[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Complaint | null>(null)
  const [viewing, setViewing] = useState<Complaint | null>(null)
  const [assigning, setAssigning] = useState<Complaint | null>(null)
  const [staffList, setStaffList] = useState<{ id: string; name: string; staffId: string; position: string }[]>([])

  const fetchComplaints = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (categoryFilter) params.set('category', categoryFilter)
      if (statusFilter) params.set('status', statusFilter)
      const res = await api.get<{ complaints: Complaint[] }>(`/complaints?${params.toString()}`)
      setComplaints(res.complaints)
    } catch (err) {
      console.error(err)
      toast.error('Failed to load complaints')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchComplaints() }, [search, categoryFilter, statusFilter])

  const fetchStaff = async () => {
    try {
      const res = await api.get<{ staff: { id: string; name: string; staffId: string; position: string }[] }>('/staff?active=true')
      setStaffList(res.staff)
    } catch (err) { console.error(err) }
  }

  useEffect(() => { if (user?.role === 'ADMIN') fetchStaff() }, [user])

  if (loading) return <Loading fullScreen message="Loading complaints..." />

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={residentView ? 'My Complaints' : 'Complaint Management'}
        description={residentView ? 'Track and raise complaints' : 'Manage all resident complaints'}
        icon={MessageSquare}
        action={
          <Button onClick={() => { setEditing(null); setShowForm(true) }}>
            <Plus className="h-4 w-4 mr-2" />
            New Complaint
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search complaints..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={categoryFilter || 'ALL'} onValueChange={(v) => setCategoryFilter(v === 'ALL' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={statusFilter || 'ALL'} onValueChange={(v) => setStatusFilter(v === 'ALL' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {complaints.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No complaints found"
              description={search ? 'Try adjusting filters' : 'Be the first to file a complaint'}
              action={!search && <Button onClick={() => setShowForm(true)}><Plus className="h-4 w-4 mr-2" />New Complaint</Button>}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="hidden md:table-cell">Resident</TableHead>
                    <TableHead className="hidden lg:table-cell">Raised</TableHead>
                    <TableHead className="hidden xl:table-cell">Assigned To</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {complaints.map(c => {
                    const cat = CATEGORIES.find(x => x.value === c.category)
                    const Icon = cat?.icon || MoreHorizontal
                    return (
                      <TableRow key={c.id}>
                        <TableCell className="font-mono text-xs">{c.complaintId}</TableCell>
                        <TableCell>
                          <p className="text-sm font-medium truncate max-w-xs">{c.title}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-xs">{c.description}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="gap-1">
                            <Icon className="h-3 w-3" />
                            {cat?.label || c.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm">
                          {c.resident ? (
                            <div>
                              <p className="font-medium">{c.resident.name}</p>
                              <p className="text-xs text-muted-foreground">{c.resident.flat?.flatNumber || '-'}</p>
                            </div>
                          ) : '-'}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">{formatDateTime(c.createdAt)}</TableCell>
                        <TableCell className="hidden xl:table-cell text-sm">{c.assignedTo?.name || '-'}</TableCell>
                        <TableCell><StatusBadge status={c.status} /></TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" onClick={() => setViewing(c)} title="View"><Eye className="h-4 w-4" /></Button>
                            {user?.role === 'ADMIN' && (
                              <Button variant="ghost" size="icon" onClick={() => setAssigning(c)} title="Manage"><UserCog className="h-4 w-4" /></Button>
                            )}
                            {user?.role === 'RESIDENT' && c.status === 'PENDING' && (
                              <Button variant="ghost" size="icon" onClick={() => { setEditing(c); setShowForm(true) }} title="Edit"><Edit className="h-4 w-4" /></Button>
                            )}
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

      {showForm && (
        <ComplaintForm complaint={editing} onClose={() => { setShowForm(false); setEditing(null) }} onSaved={() => { setShowForm(false); setEditing(null); fetchComplaints() }} />
      )}

      {viewing && <ComplaintViewDialog complaint={viewing} onClose={() => setViewing(null)} />}

      {assigning && (
        <AssignComplaintDialog
          complaint={assigning}
          staff={staffList}
          onClose={() => setAssigning(null)}
          onSaved={() => { setAssigning(null); fetchComplaints() }}
        />
      )}
    </div>
  )
}

function ComplaintForm({ complaint, onClose, onSaved }: { complaint: Complaint | null; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    category: complaint?.category || 'ELECTRICAL',
    title: complaint?.title || '',
    description: complaint?.description || '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (complaint) {
        await api.put(`/complaints/${complaint.id}`, form)
        toast.success('Complaint updated successfully')
      } else {
        await api.post('/complaints', form)
        toast.success('Complaint filed successfully')
      }
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save complaint')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{complaint ? 'Edit Complaint' : 'File New Complaint'}</DialogTitle>
          <DialogDescription>{complaint ? 'Update your complaint details' : 'Choose a category and describe your issue'}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Category</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map(c => {
                const Icon = c.icon
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setForm({ ...form, category: c.value })}
                    className={`flex flex-col items-center gap-1 p-3 rounded-lg border-2 transition-colors ${
                      form.category === c.value ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-xs font-medium">{c.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input id="title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required placeholder="Brief title for your complaint" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="desc">Description *</Label>
            <Textarea id="desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required rows={4} placeholder="Describe the issue in detail" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : (complaint ? 'Update' : 'File Complaint')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ComplaintViewDialog({ complaint, onClose }: { complaint: Complaint; onClose: () => void }) {
  const cat = CATEGORIES.find(c => c.value === complaint.category)
  const Icon = cat?.icon || MoreHorizontal
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>{complaint.title}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1"><Icon className="h-3 w-3" />{cat?.label}</Badge>
            <StatusBadge status={complaint.status} />
            <Badge variant="outline" className="font-mono text-xs">{complaint.complaintId}</Badge>
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-1">Description</h4>
            <p className="text-sm text-muted-foreground">{complaint.description}</p>
          </div>
          {complaint.remarks && (
            <div className="p-3 rounded-lg bg-muted/50">
              <h4 className="text-sm font-semibold mb-1">Admin Remarks</h4>
              <p className="text-sm text-muted-foreground">{complaint.remarks}</p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-muted-foreground">Resident:</span> <span className="font-medium">{complaint.resident?.name || '-'}</span></div>
            <div><span className="text-muted-foreground">Flat:</span> <span className="font-medium">{complaint.resident?.flat?.flatNumber || '-'}</span></div>
            <div><span className="text-muted-foreground">Raised:</span> <span className="font-medium">{formatDateTime(complaint.createdAt)}</span></div>
            <div><span className="text-muted-foreground">Assigned:</span> <span className="font-medium">{complaint.assignedTo?.name || '-'}</span></div>
            {complaint.resolvedAt && (
              <div><span className="text-muted-foreground">Resolved:</span> <span className="font-medium">{formatDateTime(complaint.resolvedAt)}</span></div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function AssignComplaintDialog({ complaint, staff, onClose, onSaved }: {
  complaint: Complaint
  staff: { id: string; name: string; staffId: string; position: string }[]
  onClose: () => void
  onSaved: () => void
}) {
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState(complaint.status)
  const [assignedToId, setAssignedToId] = useState(complaint.assignedTo?.id || 'NONE')
  const [remarks, setRemarks] = useState(complaint.remarks || '')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put(`/complaints/${complaint.id}`, {
        status,
        assignedToId: assignedToId === 'NONE' ? null : assignedToId,
        remarks,
      })
      toast.success('Complaint updated successfully')
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update complaint')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Manage Complaint</DialogTitle>
          <DialogDescription>{complaint.complaintId} - {complaint.title}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Assign To</Label>
            <Select value={assignedToId} onValueChange={setAssignedToId}>
              <SelectTrigger><SelectValue placeholder="Select staff" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">Unassigned</SelectItem>
                {staff.map(s => (
                  <SelectItem key={s.id} value={s.id}>{s.name} ({s.position})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="remarks">Remarks</Label>
            <Textarea id="remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} placeholder="Add remarks for resident..." />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Update'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
