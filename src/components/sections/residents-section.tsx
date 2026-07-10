'use client'

import { useEffect, useState } from 'react'
import { Users, Plus, Search, Edit, Trash2, Eye, Phone, Mail, Car, Calendar, Upload } from 'lucide-react'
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { formatDate, safeJsonParse } from '@/lib/helpers'

interface Resident {
  id: string
  residentId: string
  name: string
  email: string
  phone: string
  dateOfBirth: string | null
  gender: string | null
  vehicleNumber: string | null
  familyMembers: string
  emergencyContact: string | null
  occupancyStatus: string
  profileImage: string | null
  flatId: string | null
  flat: { id: string; flatNumber: string; tower: string; floor: number; flatType: string } | null
  user: { email: string; phone: string | null; avatar: string | null; active: boolean; lastLogin: string | null }
}

interface Flat {
  id: string
  flatNumber: string
  tower: string
  floor: number
  occupancyStatus: string
}

export function ResidentsSection() {
  const [residents, setResidents] = useState<Resident[]>([])
  const [flats, setFlats] = useState<Flat[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [towerFilter, setTowerFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Resident | null>(null)
  const [viewing, setViewing] = useState<Resident | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const fetchData = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (towerFilter) params.set('tower', towerFilter)
      const [residentsRes, flatsRes] = await Promise.all([
        api.get<{ residents: Resident[] }>(`/residents?${params.toString()}`),
        api.get<{ flats: Flat[] }>('/flats?limit=100'),
      ])
      setResidents(residentsRes.residents)
      setFlats(flatsRes.flats)
    } catch (err) {
      console.error(err)
      toast.error('Failed to load residents')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [search, towerFilter])

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await api.delete(`/residents/${deleteId}`)
      toast.success('Resident deleted successfully')
      setDeleteId(null)
      fetchData()
    } catch (err) {
      toast.error('Failed to delete resident')
    }
  }

  if (loading) return <Loading fullScreen message="Loading residents..." />

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Resident Management"
        description="Add, edit, search, and manage all residents"
        icon={Users}
        action={
          <Button onClick={() => { setEditing(null); setShowForm(true) }}>
            <Plus className="h-4 w-4 mr-2" />
            Add Resident
          </Button>
        }
      />

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, phone, ID, vehicle..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={towerFilter || 'ALL'} onValueChange={(v) => setTowerFilter(v === 'ALL' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="All Towers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Towers</SelectItem>
                <SelectItem value="A">Tower A</SelectItem>
                <SelectItem value="B">Tower B</SelectItem>
                <SelectItem value="C">Tower C</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {residents.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No residents found"
              description={search ? 'Try adjusting your search filters' : 'Get started by adding your first resident'}
              action={!search && <Button onClick={() => setShowForm(true)}><Plus className="h-4 w-4 mr-2" />Add Resident</Button>}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Resident</TableHead>
                    <TableHead>Resident ID</TableHead>
                    <TableHead>Flat</TableHead>
                    <TableHead className="hidden md:table-cell">Phone</TableHead>
                    <TableHead className="hidden lg:table-cell">Vehicle</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {residents.map(r => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarImage src={r.profileImage || undefined} alt={r.name} />
                            <AvatarFallback className="bg-primary/10 text-primary text-xs">
                              {r.name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{r.name}</p>
                            <p className="text-xs text-muted-foreground truncate">{r.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs">{r.residentId}</Badge>
                      </TableCell>
                      <TableCell>
                        {r.flat ? (
                          <div>
                            <p className="text-sm font-medium">{r.flat.flatNumber}</p>
                            <p className="text-xs text-muted-foreground">Tower {r.flat.tower} • {r.flat.flatType}</p>
                          </div>
                        ) : <span className="text-muted-foreground text-sm">Not assigned</span>}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">{r.phone}</TableCell>
                      <TableCell className="hidden lg:table-cell text-sm">{r.vehicleNumber || '-'}</TableCell>
                      <TableCell><StatusBadge status={r.occupancyStatus} /></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setViewing(r)} title="View">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => { setEditing(r); setShowForm(true) }} title="Edit">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setDeleteId(r.id)} title="Delete" className="text-red-600 hover:text-red-700">
                            <Trash2 className="h-4 w-4" />
                          </Button>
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

      {/* Form Dialog */}
      {showForm && (
        <ResidentForm
          resident={editing}
          flats={flats}
          onClose={() => { setShowForm(false); setEditing(null) }}
          onSaved={() => { setShowForm(false); setEditing(null); fetchData() }}
        />
      )}

      {/* View Dialog */}
      {viewing && (
        <ResidentViewDialog resident={viewing} onClose={() => setViewing(null)} />
      )}

      {/* Delete Confirmation */}
      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Resident</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this resident? This action cannot be undone.
              The associated flat will be marked as vacant.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete Resident</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ResidentForm({ resident, flats, onClose, onSaved }: {
  resident: Resident | null
  flats: Flat[]
  onClose: () => void
  onSaved: () => void
}) {
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [form, setForm] = useState({
    name: resident?.name || '',
    email: resident?.email || '',
    phone: resident?.phone || '',
    password: '',
    dateOfBirth: resident?.dateOfBirth ? new Date(resident.dateOfBirth).toISOString().split('T')[0] : '',
    gender: resident?.gender || '',
    flatId: resident?.flatId || '',
    vehicleNumber: resident?.vehicleNumber || '',
    emergencyContact: resident?.emergencyContact || '',
    occupancyStatus: resident?.occupancyStatus || 'OCCUPIED',
    profileImage: resident?.profileImage || '',
    familyMembers: safeJsonParse(resident?.familyMembers || '[]', [] as Array<{ name: string; relation: string; age: number }>),
  })

  const availableFlats = flats.filter(f =>
    f.occupancyStatus === 'VACANT' || f.id === resident?.flatId
  )

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingImage(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const result = await api.upload<{ url: string }>('/upload', formData)
      setForm({ ...form, profileImage: result.url })
      toast.success('Image uploaded')
    } catch (err) {
      toast.error('Failed to upload image')
    } finally {
      setUploadingImage(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form }
      if (resident && !payload.password) delete (payload as Record<string, unknown>).password

      if (resident) {
        await api.put(`/residents/${resident.id}`, payload)
        toast.success('Resident updated successfully')
      } else {
        await api.post('/residents', payload)
        toast.success('Resident added successfully')
      }
      onSaved()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save resident'
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{resident ? 'Edit Resident' : 'Add New Resident'}</DialogTitle>
          <DialogDescription>
            {resident ? 'Update resident information' : 'Fill in the details to add a new resident'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Profile Image */}
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={form.profileImage || undefined} alt="Profile" />
              <AvatarFallback className="bg-primary/10 text-primary text-2xl">
                {form.name.charAt(0).toUpperCase() || 'R'}
              </AvatarFallback>
            </Avatar>
            <div>
              <Label htmlFor="image-upload" className="cursor-pointer">
                <Button type="button" variant="outline" size="sm" asChild disabled={uploadingImage}>
                  <span>
                    <Upload className="h-4 w-4 mr-2" />
                    {uploadingImage ? 'Uploading...' : 'Upload Photo'}
                  </span>
                </Button>
              </Label>
              <input id="image-upload" type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              <p className="text-xs text-muted-foreground mt-1">JPG, PNG up to 5MB</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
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
              <Label htmlFor="password">{resident ? 'New Password (leave blank to keep)' : 'Password *'}</Label>
              <Input id="password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!resident} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dob">Date of Birth</Label>
              <Input id="dob" type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gender">Gender</Label>
              <Select value={form.gender || 'NONE'} onValueChange={(v) => setForm({ ...form, gender: v === 'NONE' ? '' : v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Not specified</SelectItem>
                  <SelectItem value="MALE">Male</SelectItem>
                  <SelectItem value="FEMALE">Female</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="flat">Assign Flat</Label>
              <Select value={form.flatId || 'NONE'} onValueChange={(v) => setForm({ ...form, flatId: v === 'NONE' ? '' : v })}>
                <SelectTrigger><SelectValue placeholder="Select flat" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">No flat assigned</SelectItem>
                  {availableFlats.map(f => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.flatNumber} - Tower {f.tower}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="vehicle">Vehicle Number</Label>
              <Input id="vehicle" value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} placeholder="e.g. DL01 AB 1234" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emergency">Emergency Contact</Label>
              <Input id="emergency" value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} placeholder="Phone number" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Occupancy Status</Label>
              <Select value={form.occupancyStatus} onValueChange={(v) => setForm({ ...form, occupancyStatus: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="OCCUPIED">Occupied</SelectItem>
                  <SelectItem value="VACANT">Vacant</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Family Members */}
          <div className="space-y-2">
            <Label>Family Members</Label>
            {form.familyMembers.map((fm, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <Input placeholder="Name" value={fm.name} onChange={(e) => {
                  const updated = [...form.familyMembers]
                  updated[idx] = { ...fm, name: e.target.value }
                  setForm({ ...form, familyMembers: updated })
                }} />
                <Input placeholder="Relation" value={fm.relation} className="w-32" onChange={(e) => {
                  const updated = [...form.familyMembers]
                  updated[idx] = { ...fm, relation: e.target.value }
                  setForm({ ...form, familyMembers: updated })
                }} />
                <Input type="number" placeholder="Age" value={fm.age} className="w-20" onChange={(e) => {
                  const updated = [...form.familyMembers]
                  updated[idx] = { ...fm, age: parseInt(e.target.value) || 0 }
                  setForm({ ...form, familyMembers: updated })
                }} />
                <Button type="button" variant="ghost" size="icon" onClick={() => {
                  setForm({ ...form, familyMembers: form.familyMembers.filter((_, i) => i !== idx) })
                }}>
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => {
              setForm({ ...form, familyMembers: [...form.familyMembers, { name: '', relation: '', age: 0 }] })
            }}>
              <Plus className="h-4 w-4 mr-1" /> Add Family Member
            </Button>
          </div>

          <DialogFooter className="sticky bottom-0 bg-card pt-4">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : (resident ? 'Update Resident' : 'Add Resident')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ResidentViewDialog({ resident, onClose }: { resident: Resident; onClose: () => void }) {
  const familyMembers = safeJsonParse(resident.familyMembers, [] as Array<{ name: string; relation: string; age: number }>)

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Resident Details</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={resident.profileImage || undefined} alt={resident.name} />
              <AvatarFallback className="bg-primary/10 text-primary text-2xl">
                {resident.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="text-xl font-bold">{resident.name}</h3>
              <p className="text-sm text-muted-foreground">{resident.residentId}</p>
              <div className="flex items-center gap-2 mt-1">
                <StatusBadge status={resident.occupancyStatus} />
                {resident.user.active ? <Badge variant="outline">Active</Badge> : <Badge variant="outline" className="text-red-600">Inactive</Badge>}
              </div>
            </div>
          </div>

          {/* Contact Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InfoRow icon={Mail} label="Email" value={resident.email} />
            <InfoRow icon={Phone} label="Phone" value={resident.phone} />
            <InfoRow icon={Calendar} label="Date of Birth" value={resident.dateOfBirth ? formatDate(resident.dateOfBirth) : '-'} />
            <InfoRow icon={Car} label="Vehicle" value={resident.vehicleNumber || '-'} />
            <InfoRow icon={Phone} label="Emergency Contact" value={resident.emergencyContact || '-'} />
            <InfoRow icon={Users} label="Flat" value={resident.flat ? `${resident.flat.flatNumber} (Tower ${resident.flat.tower}, ${resident.flat.flatType})` : 'Not assigned'} />
          </div>

          {/* Family Members */}
          <div>
            <h4 className="text-sm font-semibold mb-2">Family Members ({familyMembers.length})</h4>
            {familyMembers.length === 0 ? (
              <p className="text-sm text-muted-foreground">No family members added</p>
            ) : (
              <div className="space-y-2">
                {familyMembers.map((fm, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-lg border">
                    <span className="text-sm font-medium">{fm.name}</span>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{fm.relation}</span>
                      <span>{fm.age} years</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Login Info */}
          <div className="p-3 rounded-lg bg-muted/50">
            <h4 className="text-sm font-semibold mb-2">Account Info</h4>
            <div className="text-xs space-y-1 text-muted-foreground">
              <p>Last login: {resident.user.lastLogin ? formatDateTime(resident.user.lastLogin) : 'Never'}</p>
              <p>Account status: {resident.user.active ? 'Active' : 'Inactive'}</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-lg border">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium truncate">{value}</p>
      </div>
    </div>
  )
}
