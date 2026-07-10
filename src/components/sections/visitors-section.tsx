'use client'

import { useEffect, useState } from 'react'
import { UserCheck, Plus, Search, Eye, QrCode, Trash2, Clock, LogIn, LogOut, CheckCircle2, X, Calendar, Car, Phone } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader } from '@/components/shared/page-header'
import { Loading } from '@/components/shared/loading'
import { EmptyState } from '@/components/shared/empty-state'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { formatDateTime, formatTime } from '@/lib/helpers'
import { useAuthStore } from '@/lib/store'

interface Visitor {
  id: string
  visitorName: string
  mobileNumber: string
  purposeOfVisit: string
  expectedArrivalTime: string
  vehicleNumber: string | null
  numberOfVisitors: number
  qrCode: string
  otpCode: string
  status: string
  entryTime: string | null
  exitTime: string | null
  createdAt: string
  flat: { flatNumber: string; tower: string }
  resident: { name: string; phone: string }
  approvedBy: { name: string } | null
  qrCodeImage: string | null
}

export function VisitorsSection({ residentView = false }: { residentView?: boolean }) {
  const { user } = useAuthStore()
  const [visitors, setVisitors] = useState<Visitor[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [viewing, setViewing] = useState<Visitor | null>(null)
  const [checkingIn, setCheckingIn] = useState<Visitor | null>(null)

  const fetchVisitors = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      const res = await api.get<{ visitors: Visitor[] }>(`/visitors?${params.toString()}`)
      setVisitors(res.visitors)
    } catch (err) {
      console.error(err)
      toast.error('Failed to load visitors')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchVisitors() }, [search, statusFilter])

  if (loading) return <Loading fullScreen message="Loading visitors..." />

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={residentView ? 'Pre-Approve Visitors' : 'Visitor Management'}
        description={residentView ? 'Pre-approve guests and generate QR passes' : 'Track all visitors to the society'}
        icon={UserCheck}
        action={
          (residentView || user?.role === 'ADMIN') && (
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-2" />Pre-Approve Visitor
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by name, mobile, vehicle..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <select
              className="w-full sm:w-40 px-3 py-2 rounded-md border border-input bg-background text-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Status</option>
              <option value="PRE_APPROVED">Pre-Approved</option>
              <option value="CHECKED_IN">Checked In</option>
              <option value="CHECKED_OUT">Checked Out</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {visitors.length === 0 ? (
            <EmptyState icon={UserCheck} title="No visitors found" description={search ? 'Try adjusting filters' : 'Pre-approve visitors to generate QR passes'} />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Visitor</TableHead>
                    <TableHead className="hidden md:table-cell">Mobile</TableHead>
                    <TableHead className="hidden lg:table-cell">Purpose</TableHead>
                    <TableHead>Flat</TableHead>
                    <TableHead className="hidden xl:table-cell">Expected</TableHead>
                    <TableHead className="hidden xl:table-cell">Entry / Exit</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visitors.map(v => (
                    <TableRow key={v.id}>
                      <TableCell>
                        <p className="text-sm font-medium">{v.visitorName}</p>
                        <p className="text-xs text-muted-foreground">{v.numberOfVisitors} visitor(s)</p>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">{v.mobileNumber}</TableCell>
                      <TableCell className="hidden lg:table-cell text-sm max-w-[160px] truncate">{v.purposeOfVisit}</TableCell>
                      <TableCell>
                        <p className="text-sm font-medium">{v.flat.flatNumber}</p>
                        <p className="text-xs text-muted-foreground">{v.resident.name}</p>
                      </TableCell>
                      <TableCell className="hidden xl:table-cell text-xs text-muted-foreground">{formatDateTime(v.expectedArrivalTime)}</TableCell>
                      <TableCell className="hidden xl:table-cell text-xs text-muted-foreground">
                        {v.entryTime ? formatTime(v.entryTime) : '-'} / {v.exitTime ? formatTime(v.exitTime) : '-'}
                      </TableCell>
                      <TableCell><StatusBadge status={v.status} /></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setViewing(v)} title="View"><Eye className="h-4 w-4" /></Button>
                          {user?.role === 'GUARD' && v.status === 'PRE_APPROVED' && (
                            <Button variant="ghost" size="icon" onClick={() => setCheckingIn(v)} title="Check-in" className="text-emerald-600">
                              <LogIn className="h-4 w-4" />
                            </Button>
                          )}
                          {user?.role === 'GUARD' && v.status === 'CHECKED_IN' && (
                            <Button variant="ghost" size="icon" onClick={() => handleCheckout(v)} title="Check-out" className="text-blue-600">
                              <LogOut className="h-4 w-4" />
                            </Button>
                          )}
                          {user?.role === 'RESIDENT' && v.status === 'PRE_APPROVED' && (
                            <Button variant="ghost" size="icon" onClick={() => handleCancel(v.id, fetchVisitors)} title="Cancel" className="text-red-600">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {showForm && <VisitorForm onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); fetchVisitors() }} />}
      {viewing && <VisitorViewDialog visitor={viewing} onClose={() => setViewing(null)} />}
      {checkingIn && <CheckInDialog visitor={checkingIn} onClose={() => setCheckingIn(null)} onDone={() => { setCheckingIn(null); fetchVisitors() }} />}
    </div>
  )
}

async function handleCheckout(visitorId: string, refresh: () => void) {
  try {
    await api.put(`/visitors/${visitorId}/checkout`, {})
    toast.success('Visitor checked out successfully')
    refresh()
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Failed to checkout visitor')
  }
}

async function handleCancel(visitorId: string, refresh: () => void) {
  try {
    await api.put(`/visitors/${visitorId}`, { status: 'REJECTED', remarks: 'Cancelled by resident' })
    toast.success('Visitor pass cancelled')
    refresh()
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Failed to cancel')
  }
}

function VisitorForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { user } = useAuthStore()
  const [saving, setSaving] = useState(false)
  const [flats, setFlats] = useState<{ id: string; flatNumber: string; tower: string }[]>([])
  const [form, setForm] = useState({
    visitorName: '',
    mobileNumber: '',
    purposeOfVisit: '',
    flatId: '',
    expectedArrivalTime: '',
    vehicleNumber: '',
    numberOfVisitors: '1',
  })

  useEffect(() => {
    api.get<{ flats: { id: string; flatNumber: string; tower: string; resident: { userId: string } | null }[] }>('/flats?limit=100')
      .then(res => {
        if (user?.role === 'RESIDENT') {
          // Resident can only pre-approve for their own flat - filter by resident.userId
          const ownFlats = res.flats.filter(f => f.resident?.userId === user.id)
          setFlats(ownFlats)
          if (ownFlats[0]) setForm(f => ({ ...f, flatId: ownFlats[0].id }))
        } else {
          setFlats(res.flats.filter(f => f.resident))
        }
      })
      .catch(console.error)
  }, [user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        expectedArrivalTime: new Date(form.expectedArrivalTime).toISOString(),
        numberOfVisitors: parseInt(form.numberOfVisitors),
      }
      await api.post('/visitors', payload)
      toast.success('Visitor pre-approved! QR pass generated.')
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create visitor pass')
    } finally {
      setSaving(false)
    }
  }

  // Default arrival time: now + 1 hour
  useEffect(() => {
    if (!form.expectedArrivalTime) {
      const d = new Date(Date.now() + 60 * 60 * 1000)
      const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
      setForm(f => ({ ...f, expectedArrivalTime: local }))
    }
  }, [form.expectedArrivalTime])

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Pre-Approve Visitor</DialogTitle>
          <DialogDescription>Generate a QR pass with OTP for your visitor</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Visitor Name *</Label>
              <Input id="name" value={form.visitorName} onChange={(e) => setForm({ ...form, visitorName: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mobile">Mobile Number *</Label>
              <Input id="mobile" value={form.mobileNumber} onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })} required placeholder="+91..." />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="purpose">Purpose of Visit *</Label>
              <Input id="purpose" value={form.purposeOfVisit} onChange={(e) => setForm({ ...form, purposeOfVisit: e.target.value })} required placeholder="e.g. Family Visit, Delivery" />
            </div>
            {user?.role !== 'RESIDENT' && (
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="flat">Flat *</Label>
                <select className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm" value={form.flatId} onChange={(e) => setForm({ ...form, flatId: e.target.value })} required>
                  <option value="">Select flat</option>
                  {flats.map(f => <option key={f.id} value={f.id}>{f.flatNumber} - Tower {f.tower}</option>)}
                </select>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="arrival">Expected Arrival *</Label>
              <Input id="arrival" type="datetime-local" value={form.expectedArrivalTime} onChange={(e) => setForm({ ...form, expectedArrivalTime: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="count">Number of Visitors</Label>
              <Input id="count" type="number" min="1" value={form.numberOfVisitors} onChange={(e) => setForm({ ...form, numberOfVisitors: e.target.value })} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="vehicle">Vehicle Number</Label>
              <Input id="vehicle" value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} placeholder="Optional" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Generating...' : 'Generate Pass'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function VisitorViewDialog({ visitor, onClose }: { visitor: Visitor; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Visitor Details</DialogTitle></DialogHeader>
        <div className="space-y-4">
          {/* QR Code section */}
          {visitor.qrCodeImage && visitor.status === 'PRE_APPROVED' && (
            <div className="flex flex-col items-center p-4 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground mb-2">Scan this QR at the gate</p>
              <img src={visitor.qrCodeImage} alt="QR Code" className="w-40 h-40 rounded-lg bg-white p-2" />
              <div className="mt-3 text-center">
                <p className="text-xs text-muted-foreground">OTP</p>
                <p className="text-2xl font-mono font-bold tracking-widest text-primary">{visitor.otpCode}</p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Row icon={UserCheck} label="Visitor" value={visitor.visitorName} />
            <Row icon={Phone} label="Mobile" value={visitor.mobileNumber} />
            <Row icon={Calendar} label="Purpose" value={visitor.purposeOfVisit} />
            <Row icon={UserCheck} label="Flat" value={`${visitor.flat.flatNumber} (Tower ${visitor.flat.tower})`} />
            <Row icon={UserCheck} label="Resident" value={visitor.resident.name} />
            <Row icon={Calendar} label="Expected Arrival" value={formatDateTime(visitor.expectedArrivalTime)} />
            {visitor.vehicleNumber && <Row icon={Car} label="Vehicle" value={visitor.vehicleNumber} />}
            <Row icon={UserCheck} label="Visitors Count" value={String(visitor.numberOfVisitors)} />
            {visitor.entryTime && <Row icon={LogIn} label="Entry Time" value={formatDateTime(visitor.entryTime)} />}
            {visitor.exitTime && <Row icon={LogOut} label="Exit Time" value={formatDateTime(visitor.exitTime)} />}
            <div className="flex items-center justify-between text-sm pt-2">
              <span className="text-muted-foreground">Status</span>
              <StatusBadge status={visitor.status} />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function CheckInDialog({ visitor, onClose, onDone }: { visitor: Visitor; onClose: () => void; onDone: () => void }) {
  const [processing, setProcessing] = useState(false)

  const handleCheckIn = async () => {
    setProcessing(true)
    try {
      await api.post(`/visitors/${visitor.id}/checkout`, {})
      toast.success('Visitor checked in successfully')
      onDone()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to check in')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Confirm Visitor Entry</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-lg border">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <p className="font-medium text-sm">{visitor.visitorName}</p>
              <p className="text-xs text-muted-foreground">Visiting {visitor.flat.flatNumber} • {visitor.resident.name}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-muted-foreground">Mobile:</span> {visitor.mobileNumber}</div>
            <div><span className="text-muted-foreground">Visitors:</span> {visitor.numberOfVisitors}</div>
            <div className="col-span-2"><span className="text-muted-foreground">Purpose:</span> {visitor.purposeOfVisit}</div>
            {visitor.vehicleNumber && <div className="col-span-2"><span className="text-muted-foreground">Vehicle:</span> {visitor.vehicleNumber}</div>}
          </div>
          <Button onClick={handleCheckIn} disabled={processing} className="w-full">
            {processing ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Processing...
              </span>
            ) : (
              <><LogIn className="h-4 w-4 mr-2" /> Confirm Check-In</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Row({ icon: Icon, label, value }: { icon: typeof Phone; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground flex items-center gap-2">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </span>
      <span className="font-medium text-right">{value}</span>
    </div>
  )
}
