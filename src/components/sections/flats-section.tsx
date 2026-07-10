'use client'

import { useEffect, useState } from 'react'
import { Building2, Plus, Search, Edit, Trash2, Eye, Home, Layers, Maximize, IndianRupee } from 'lucide-react'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { formatCurrency } from '@/lib/helpers'

interface Flat {
  id: string
  flatNumber: string
  tower: string
  floor: number
  flatType: string
  area: number
  maintenanceCharge: number
  occupancyStatus: string
  ownerName: string | null
  resident: { id: string; name: string; residentId: string; user: { email: string; phone: string | null } } | null
}

export function FlatsSection() {
  const [flats, setFlats] = useState<Flat[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [towerFilter, setTowerFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Flat | null>(null)
  const [viewing, setViewing] = useState<Flat | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const fetchFlats = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (towerFilter) params.set('tower', towerFilter)
      if (statusFilter) params.set('status', statusFilter)
      const res = await api.get<{ flats: Flat[] }>(`/flats?${params.toString()}`)
      setFlats(res.flats)
    } catch (err) {
      console.error(err)
      toast.error('Failed to load flats')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchFlats() }, [search, towerFilter, statusFilter])

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await api.delete(`/flats/${deleteId}`)
      toast.success('Flat deleted successfully')
      setDeleteId(null)
      fetchFlats()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete flat')
    }
  }

  if (loading) return <Loading fullScreen message="Loading flats..." />

  const occupied = flats.filter(f => f.occupancyStatus === 'OCCUPIED').length
  const vacant = flats.filter(f => f.occupancyStatus === 'VACANT').length

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Flat Management"
        description={`${flats.length} flats • ${occupied} occupied • ${vacant} vacant`}
        icon={Building2}
        action={
          <Button onClick={() => { setEditing(null); setShowForm(true) }}>
            <Plus className="h-4 w-4 mr-2" />
            Add Flat
          </Button>
        }
      />

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by flat number..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={towerFilter || 'ALL'} onValueChange={(v) => setTowerFilter(v === 'ALL' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="All Towers" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Towers</SelectItem>
                <SelectItem value="A">Tower A</SelectItem>
                <SelectItem value="B">Tower B</SelectItem>
                <SelectItem value="C">Tower C</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter || 'ALL'} onValueChange={(v) => setStatusFilter(v === 'ALL' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="All Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value="OCCUPIED">Occupied</SelectItem>
                <SelectItem value="VACANT">Vacant</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {flats.length === 0 ? (
            <EmptyState icon={Building2} title="No flats found" description="Try adjusting filters or add a new flat" />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Flat Number</TableHead>
                    <TableHead>Tower / Floor</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="hidden md:table-cell">Area</TableHead>
                    <TableHead className="hidden lg:table-cell">Maintenance</TableHead>
                    <TableHead>Resident</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {flats.map(f => (
                    <TableRow key={f.id}>
                      <TableCell className="font-medium">{f.flatNumber}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{f.tower}</Badge> <span className="text-sm text-muted-foreground">Floor {f.floor}</span>
                      </TableCell>
                      <TableCell><Badge variant="secondary">{f.flatType}</Badge></TableCell>
                      <TableCell className="hidden md:table-cell text-sm">{f.area} sq ft</TableCell>
                      <TableCell className="hidden lg:table-cell text-sm">{formatCurrency(f.maintenanceCharge)}</TableCell>
                      <TableCell>
                        {f.resident ? (
                          <div>
                            <p className="text-sm font-medium">{f.resident.name}</p>
                            <p className="text-xs text-muted-foreground">{f.resident.residentId}</p>
                          </div>
                        ) : <span className="text-muted-foreground text-sm">-</span>}
                      </TableCell>
                      <TableCell><StatusBadge status={f.occupancyStatus} /></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setViewing(f)}><Eye className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => { setEditing(f); setShowForm(true) }}><Edit className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => setDeleteId(f.id)} className="text-red-600"><Trash2 className="h-4 w-4" /></Button>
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

      {showForm && <FlatForm flat={editing} onClose={() => { setShowForm(false); setEditing(null) }} onSaved={() => { setShowForm(false); setEditing(null); fetchFlats() }} />}

      {viewing && <FlatViewDialog flat={viewing} onClose={() => setViewing(null)} />}

      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Flat</DialogTitle>
            <DialogDescription>Are you sure you want to delete this flat? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function FlatForm({ flat, onClose, onSaved }: { flat: Flat | null; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    flatNumber: flat?.flatNumber || '',
    tower: flat?.tower || 'A',
    floor: flat?.floor?.toString() || '1',
    flatType: flat?.flatType || '2BHK',
    area: flat?.area?.toString() || '1000',
    maintenanceCharge: flat?.maintenanceCharge?.toString() || '4000',
    ownerName: flat?.ownerName || '',
    occupancyStatus: flat?.occupancyStatus || 'VACANT',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (flat) {
        await api.put(`/flats/${flat.id}`, form)
        toast.success('Flat updated successfully')
      } else {
        await api.post('/flats', form)
        toast.success('Flat added successfully')
      }
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save flat')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{flat ? 'Edit Flat' : 'Add New Flat'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="flatNumber">Flat Number *</Label>
              <Input id="flatNumber" value={form.flatNumber} onChange={(e) => setForm({ ...form, flatNumber: e.target.value })} required placeholder="e.g. A101" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tower">Tower *</Label>
              <Select value={form.tower} onValueChange={(v) => setForm({ ...form, tower: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="A">Tower A</SelectItem>
                  <SelectItem value="B">Tower B</SelectItem>
                  <SelectItem value="C">Tower C</SelectItem>
                  <SelectItem value="D">Tower D</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="floor">Floor *</Label>
              <Input id="floor" type="number" min="0" value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="flatType">Flat Type</Label>
              <Select value={form.flatType} onValueChange={(v) => setForm({ ...form, flatType: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1BHK">1 BHK</SelectItem>
                  <SelectItem value="2BHK">2 BHK</SelectItem>
                  <SelectItem value="3BHK">3 BHK</SelectItem>
                  <SelectItem value="4BHK">4 BHK</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="area">Area (sq ft)</Label>
              <Input id="area" type="number" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="charge">Maintenance Charge (₹)</Label>
              <Input id="charge" type="number" value={form.maintenanceCharge} onChange={(e) => setForm({ ...form, maintenanceCharge: e.target.value })} />
            </div>
            <div className="space-y-2 col-span-2">
              <Label htmlFor="owner">Owner Name</Label>
              <Input id="owner" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Occupancy Status</Label>
              <Select value={form.occupancyStatus} onValueChange={(v) => setForm({ ...form, occupancyStatus: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="VACANT">Vacant</SelectItem>
                  <SelectItem value="OCCUPIED">Occupied</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : (flat ? 'Update' : 'Add Flat')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function FlatViewDialog({ flat, onClose }: { flat: Flat; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>Flat Details</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-primary/10">
              <Home className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h3 className="text-2xl font-bold">{flat.flatNumber}</h3>
              <StatusBadge status={flat.occupancyStatus} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <InfoBox icon={Building2} label="Tower" value={flat.tower} />
            <InfoBox icon={Layers} label="Floor" value={String(flat.floor)} />
            <InfoBox icon={Home} label="Type" value={flat.flatType} />
            <InfoBox icon={Maximize} label="Area" value={`${flat.area} sq ft`} />
            <InfoBox icon={IndianRupee} label="Maintenance" value={formatCurrency(flat.maintenanceCharge)} />
            <InfoBox icon={Building2} label="Owner" value={flat.ownerName || '-'} />
          </div>

          {flat.resident && (
            <div className="p-4 rounded-lg bg-muted/50">
              <h4 className="text-sm font-semibold mb-2">Assigned Resident</h4>
              <div className="space-y-1 text-sm">
                <p><span className="text-muted-foreground">Name:</span> {flat.resident.name}</p>
                <p><span className="text-muted-foreground">ID:</span> {flat.resident.residentId}</p>
                <p><span className="text-muted-foreground">Email:</span> {flat.resident.user.email}</p>
                <p><span className="text-muted-foreground">Phone:</span> {flat.resident.user.phone || '-'}</p>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function InfoBox({ icon: Icon, label, value }: { icon: typeof Home; label: string; value: string }) {
  return (
    <div className="p-3 rounded-lg border">
      <div className="flex items-center gap-2 mb-1">
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <p className="text-sm font-medium">{value}</p>
    </div>
  )
}
