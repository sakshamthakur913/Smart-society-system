'use client'

import { useState } from 'react'
import { User, Lock, Mail, Phone, Calendar, Car, Home, Upload, Save, Shield, Key } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader } from '@/components/shared/page-header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuthStore } from '@/lib/store'
import { toast } from 'sonner'
import { formatDate } from '@/lib/helpers'

export function ProfileSection() {
  const { user, updateUser } = useAuthStore()
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)

  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    avatar: user?.avatar || '',
  })

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  if (!user) return null

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingImage(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const result = await api.upload<{ url: string }>('/upload', formData)
      setProfile({ ...profile, avatar: result.url })
      updateUser({ ...user, avatar: result.url })
      toast.success('Profile photo updated')
    } catch {
      toast.error('Failed to upload photo')
    } finally {
      setUploadingImage(false)
    }
  }

  const handleSaveProfile = async () => {
    setSaving(true)
    try {
      // Update via residents endpoint if resident
      if (user.role === 'RESIDENT' && user.residentId) {
        // First get the resident record
        const residentsRes = await api.get<{ residents: { id: string; residentId: string }[] }>('/residents')
        const myResident = residentsRes.residents.find(r => r.residentId === user.residentId)
        if (myResident) {
          await api.put(`/residents/${myResident.id}`, {
            name: profile.name,
            phone: profile.phone,
            profileImage: profile.avatar,
          })
        }
      } else if (user.role === 'ADMIN') {
        // For admin/staff, we'd need a separate endpoint, but for demo we'll just update locally
        updateUser({ ...user, name: profile.name, phone: profile.phone, avatar: profile.avatar })
      }
      toast.success('Profile updated successfully')
    } catch (err) {
      toast.error('Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match')
      return
    }
    if (passwords.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    setSaving(true)
    try {
      await api.post('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      })
      toast.success('Password changed successfully')
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to change password')
    } finally {
      setSaving(false)
    }
  }

  const roleLabel = user.role === 'ADMIN' ? 'Administrator' : user.role === 'RESIDENT' ? 'Resident' : 'Security Guard'
  const roleColor = user.role === 'ADMIN' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
    : user.role === 'RESIDENT' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="My Profile"
        description="Manage your account and security settings"
        icon={User}
      />

      {/* Profile Header Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="relative">
              <Avatar className="h-24 w-24">
                <AvatarImage src={profile.avatar || undefined} alt={user.name} />
                <AvatarFallback className="bg-primary/10 text-primary text-3xl font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <Label htmlFor="profile-image" className="absolute bottom-0 right-0 cursor-pointer">
                <div className="p-1.5 rounded-full bg-primary text-primary-foreground shadow-md">
                  <Upload className="h-3 w-3" />
                </div>
              </Label>
              <input id="profile-image" type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploadingImage} />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-2xl font-bold">{user.name}</h2>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <div className="flex items-center gap-2 mt-2 justify-center sm:justify-start">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${roleColor}`}>{roleLabel}</span>
                {user.residentId && <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground font-mono">{user.residentId}</span>}
                {user.staffId && <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground font-mono">{user.staffId}</span>}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile"><User className="h-4 w-4 mr-1.5" />Personal Info</TabsTrigger>
          <TabsTrigger value="security"><Shield className="h-4 w-4 mr-1.5" />Security</TabsTrigger>
        </TabsList>

        {/* Personal Info */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Personal Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name"><User className="h-3.5 w-3.5 inline mr-1" />Full Name</Label>
                  <Input id="name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email"><Mail className="h-3.5 w-3.5 inline mr-1" />Email (read-only)</Label>
                  <Input id="email" value={user.email} disabled className="bg-muted/50" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone"><Phone className="h-3.5 w-3.5 inline mr-1" />Phone</Label>
                  <Input id="phone" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label><Shield className="h-3.5 w-3.5 inline mr-1" />Role</Label>
                  <Input value={roleLabel} disabled className="bg-muted/50" />
                </div>
              </div>
              <Button onClick={handleSaveProfile} disabled={saving}>
                <Save className="h-4 w-4 mr-2" />
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security */}
        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" />
                Change Password
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                <div className="space-y-2">
                  <Label htmlFor="current"><Key className="h-3.5 w-3.5 inline mr-1" />Current Password</Label>
                  <Input
                    id="current"
                    type="password"
                    value={passwords.currentPassword}
                    onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new">New Password</Label>
                  <Input
                    id="new"
                    type="password"
                    value={passwords.newPassword}
                    onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                    required
                    minLength={6}
                  />
                  <p className="text-xs text-muted-foreground">Minimum 6 characters</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm">Confirm New Password</Label>
                  <Input
                    id="confirm"
                    type="password"
                    value={passwords.confirmPassword}
                    onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                    required
                  />
                </div>
                <Button type="submit" disabled={saving}>
                  <Lock className="h-4 w-4 mr-2" />
                  {saving ? 'Updating...' : 'Update Password'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
