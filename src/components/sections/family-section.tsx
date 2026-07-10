'use client'

import { useEffect, useState } from 'react'
import { Users, Plus, Trash2, Edit, Save, X, Phone, Calendar, Car, Home, User as UserIcon } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader } from '@/components/shared/page-header'
import { Loading } from '@/components/shared/loading'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '@/lib/store'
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
  profileImage: string | null
  flat: { flatNumber: string; tower: string; flatType: string; floor: number; area: number } | null
}

interface FamilyMember {
  name: string
  relation: string
  age: number
}

export function FamilySection() {
  const { user } = useAuthStore()
  const [resident, setResident] = useState<Resident | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingFamily, setEditingFamily] = useState(false)
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])

  useEffect(() => {
    if (!user?.residentId) {
      setLoading(false)
      return
    }
    api.get<{ residents: Resident[] }>('/residents')
      .then(res => {
        const myResident = res.residents.find(r => r.residentId === user.residentId)
        if (myResident) {
          setResident(myResident)
          setFamilyMembers(safeJsonParse(myResident.familyMembers, [] as FamilyMember[]))
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [user])

  const handleSaveFamily = async () => {
    if (!resident) return
    setSaving(true)
    try {
      await api.put(`/residents/${resident.id}`, { familyMembers })
      setResident({ ...resident, familyMembers: JSON.stringify(familyMembers) })
      setEditingFamily(false)
      toast.success('Family members updated')
    } catch (err) {
      toast.error('Failed to save family members')
    } finally {
      setSaving(false)
    }
  }

  const updateEmergencyContact = async (value: string) => {
    if (!resident) return
    setSaving(true)
    try {
      await api.put(`/residents/${resident.id}`, { emergencyContact: value })
      setResident({ ...resident, emergencyContact: value })
      toast.success('Emergency contact updated')
    } catch (err) {
      toast.error('Failed to update')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading fullScreen message="Loading family info..." />
  if (!resident) return <div>Resident profile not found</div>

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Family & Profile"
        description="Manage your family members and personal details"
        icon={Users}
      />

      {/* Personal Info */}
      <Card>
        <CardHeader><CardTitle className="text-base">Personal Information</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-6">
            <Avatar className="h-20 w-20">
              <AvatarImage src={resident.profileImage || undefined} alt={resident.name} />
              <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold">
                {resident.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="text-xl font-bold">{resident.name}</h2>
              <Badge variant="outline" className="font-mono">{resident.residentId}</Badge>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InfoItem icon={UserIcon} label="Full Name" value={resident.name} />
            <InfoItem icon={Calendar} label="Date of Birth" value={resident.dateOfBirth ? formatDate(resident.dateOfBirth) : '-'} />
            <InfoItem icon={UserIcon} label="Gender" value={resident.gender || '-'} />
            <InfoItem icon={Phone} label="Phone" value={resident.phone} />
            <InfoItem icon={Car} label="Vehicle" value={resident.vehicleNumber || '-'} />
            <InfoItem icon={Home} label="Flat" value={resident.flat ? `${resident.flat.flatNumber} (${resident.flat.flatType})` : '-'} />
          </div>
        </CardContent>
      </Card>

      {/* Emergency Contact */}
      <Card>
        <CardHeader><CardTitle className="text-base">Emergency Contact</CardTitle></CardHeader>
        <CardContent>
          <EditableField
            icon={Phone}
            label="Emergency Contact Number"
            value={resident.emergencyContact || ''}
            onSave={updateEmergencyContact}
            saving={saving}
            placeholder="Add an emergency contact"
          />
        </CardContent>
      </Card>

      {/* Family Members */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Family Members ({familyMembers.length})</CardTitle>
          {!editingFamily ? (
            <Button variant="outline" size="sm" onClick={() => setEditingFamily(true)}>
              <Edit className="h-3.5 w-3.5 mr-1.5" />Edit
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSaveFamily} disabled={saving}>
                <Save className="h-3.5 w-3.5 mr-1.5" />{saving ? 'Saving...' : 'Save'}
              </Button>
              <Button size="sm" variant="outline" onClick={() => {
                setEditingFamily(false)
                setFamilyMembers(safeJsonParse(resident.familyMembers, [] as FamilyMember[]))
              }}>
                <X className="h-3.5 w-3.5 mr-1.5" />Cancel
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {familyMembers.length === 0 && !editingFamily ? (
            <p className="text-sm text-muted-foreground text-center py-6">No family members added yet</p>
          ) : (
            <div className="space-y-2">
              {familyMembers.map((fm, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-lg border">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {fm.name.charAt(0).toUpperCase() || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {editingFamily ? (
                      <>
                        <Input placeholder="Name" value={fm.name} onChange={(e) => {
                          const updated = [...familyMembers]
                          updated[idx] = { ...fm, name: e.target.value }
                          setFamilyMembers(updated)
                        }} />
                        <Input placeholder="Relation" value={fm.relation} onChange={(e) => {
                          const updated = [...familyMembers]
                          updated[idx] = { ...fm, relation: e.target.value }
                          setFamilyMembers(updated)
                        }} />
                        <Input type="number" placeholder="Age" value={fm.age} onChange={(e) => {
                          const updated = [...familyMembers]
                          updated[idx] = { ...fm, age: parseInt(e.target.value) || 0 }
                          setFamilyMembers(updated)
                        }} />
                      </>
                    ) : (
                      <>
                        <div>
                          <p className="text-sm font-medium">{fm.name}</p>
                          <p className="text-xs text-muted-foreground">{fm.relation}</p>
                        </div>
                        <div className="text-sm text-muted-foreground">{fm.age} years</div>
                      </>
                    )}
                  </div>
                  {editingFamily && (
                    <Button variant="ghost" size="icon" onClick={() => setFamilyMembers(familyMembers.filter((_, i) => i !== idx))} className="text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              {editingFamily && (
                <Button variant="outline" size="sm" onClick={() => setFamilyMembers([...familyMembers, { name: '', relation: '', age: 0 }])}>
                  <Plus className="h-3.5 w-3.5 mr-1.5" />Add Family Member
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function InfoItem({ icon: Icon, label, value }: { icon: typeof UserIcon; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border">
      <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium truncate">{value}</p>
      </div>
    </div>
  )
}

function EditableField({ icon: Icon, label, value, onSave, saving, placeholder }: {
  icon: typeof Phone
  label: string
  value: string
  onSave: (v: string) => void
  saving: boolean
  placeholder?: string
}) {
  const [editing, setEditing] = useState(false)
  const [tempValue, setTempValue] = useState(value)

  if (!editing) {
    return (
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Icon className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-sm font-medium">{value || placeholder}</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => { setTempValue(value); setEditing(true) }}>
          <Edit className="h-3.5 w-3.5" />
        </Button>
      </div>
    )
  }
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Input value={tempValue} onChange={(e) => setTempValue(e.target.value)} placeholder={placeholder} />
        <Button size="sm" onClick={() => { onSave(tempValue); setEditing(false) }} disabled={saving}>
          <Save className="h-3.5 w-3.5" />
        </Button>
        <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}
