'use client'

import { useEffect, useState } from 'react'
import { Bell, Plus, Search, Edit, Trash2, Pin, AlertTriangle, Calendar, Megaphone, Info } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader } from '@/components/shared/page-header'
import { Loading } from '@/components/shared/loading'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { formatDateTime } from '@/lib/helpers'
import { useAuthStore } from '@/lib/store'
import { cn } from '@/lib/utils'

interface Notice {
  id: string
  title: string
  content: string
  category: string
  active: boolean
  pinned: boolean
  createdAt: string
  createdBy: { name: string; role: string }
}

const CATEGORY_CONFIG = {
  GENERAL: { label: 'General', icon: Info, color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', badgeColor: 'default' },
  IMPORTANT: { label: 'Important', icon: AlertTriangle, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', badgeColor: 'default' },
  EMERGENCY: { label: 'Emergency', icon: AlertTriangle, color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', badgeColor: 'destructive' },
  EVENT: { label: 'Event', icon: Calendar, color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400', badgeColor: 'default' },
} as const

export function NoticesSection() {
  const { user } = useAuthStore()
  const [notices, setNotices] = useState<Notice[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Notice | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const isAdmin = user?.role === 'ADMIN'

  const fetchNotices = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (categoryFilter) params.set('category', categoryFilter)
      params.set('active', 'true')
      if (isAdmin) params.delete('active')
      const res = await api.get<{ notices: Notice[] }>(`/notices?${params.toString()}`)
      setNotices(res.notices)
    } catch (err) {
      console.error(err)
      toast.error('Failed to load notices')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchNotices() }, [search, categoryFilter, isAdmin])

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await api.delete(`/notices/${deleteId}`)
      toast.success('Notice deleted')
      setDeleteId(null)
      fetchNotices()
    } catch (err) {
      toast.error('Failed to delete notice')
    }
  }

  if (loading) return <Loading fullScreen message="Loading notices..." />

  const pinned = notices.filter(n => n.pinned)
  const unpinned = notices.filter(n => !n.pinned)

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Notice Board"
        description="Society announcements and important updates"
        icon={Bell}
        action={isAdmin && (
          <Button onClick={() => { setEditing(null); setShowForm(true) }}>
            <Plus className="h-4 w-4 mr-2" />New Notice
          </Button>
        )}
      />

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search notices..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={categoryFilter || 'ALL'} onValueChange={(v) => setCategoryFilter(v === 'ALL' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="All Categories" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                <SelectItem value="GENERAL">General</SelectItem>
                <SelectItem value="IMPORTANT">Important</SelectItem>
                <SelectItem value="EMERGENCY">Emergency</SelectItem>
                <SelectItem value="EVENT">Event</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Notices List */}
      {notices.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState icon={Bell} title="No notices found" description={search ? 'Try adjusting filters' : 'No notices published yet'} />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {/* Pinned notices */}
          {pinned.length > 0 && (
            <div className="space-y-3">
              {pinned.map(notice => <NoticeCard key={notice.id} notice={notice} isAdmin={isAdmin} onEdit={() => { setEditing(notice); setShowForm(true) }} onDelete={() => setDeleteId(notice.id)} />)}
            </div>
          )}
          {/* Regular notices */}
          {unpinned.length > 0 && (
            <div className="space-y-3">
              {unpinned.map(notice => <NoticeCard key={notice.id} notice={notice} isAdmin={isAdmin} onEdit={() => { setEditing(notice); setShowForm(true) }} onDelete={() => setDeleteId(notice.id)} />)}
            </div>
          )}
        </div>
      )}

      {showForm && (
        <NoticeForm notice={editing} onClose={() => { setShowForm(false); setEditing(null) }} onSaved={() => { setShowForm(false); setEditing(null); fetchNotices() }} />
      )}

      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Notice</DialogTitle>
            <DialogDescription>This action cannot be undone.</DialogDescription>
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

function NoticeCard({ notice, isAdmin, onEdit, onDelete }: {
  notice: Notice
  isAdmin: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const config = CATEGORY_CONFIG[notice.category as keyof typeof CATEGORY_CONFIG] || CATEGORY_CONFIG.GENERAL
  const Icon = config.icon

  return (
    <Card className={cn('overflow-hidden', notice.pinned && 'border-l-4 border-l-amber-500', notice.category === 'EMERGENCY' && 'border-l-red-500')}>
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <div className={cn('p-2 rounded-lg shrink-0', config.color)}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {notice.pinned && <Pin className="h-3.5 w-3.5 text-amber-500" />}
                  <h3 className="font-semibold text-base">{notice.title}</h3>
                  <Badge variant="outline" className={config.color}>{config.label}</Badge>
                </div>
              </div>
              {isAdmin && (
                <div className="flex gap-1 shrink-0">
                  <Button variant="ghost" size="icon" onClick={onEdit}><Edit className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={onDelete} className="text-red-600"><Trash2 className="h-4 w-4" /></Button>
                </div>
              )}
            </div>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{notice.content}</p>
            <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
              <span>By {notice.createdBy.name}</span>
              <span>•</span>
              <span>{formatDateTime(notice.createdAt)}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function NoticeForm({ notice, onClose, onSaved }: { notice: Notice | null; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: notice?.title || '',
    content: notice?.content || '',
    category: notice?.category || 'GENERAL',
    pinned: notice?.pinned || false,
    active: notice?.active ?? true,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (notice) {
        await api.put(`/notices/${notice.id}`, form)
        toast.success('Notice updated')
      } else {
        await api.post('/notices', form)
        toast.success('Notice published')
      }
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save notice')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{notice ? 'Edit Notice' : 'New Notice'}</DialogTitle>
          <DialogDescription>{notice ? 'Update notice content' : 'Publish a new notice for residents'}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input id="title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="GENERAL">General</SelectItem>
                <SelectItem value="IMPORTANT">Important</SelectItem>
                <SelectItem value="EMERGENCY">Emergency</SelectItem>
                <SelectItem value="EVENT">Event</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="content">Content *</Label>
            <Textarea id="content" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required rows={5} />
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Switch checked={form.pinned} onCheckedChange={(v) => setForm({ ...form, pinned: v })} id="pinned" />
              <Label htmlFor="pinned" className="cursor-pointer">Pin to top</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} id="active" />
              <Label htmlFor="active" className="cursor-pointer">Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : (notice ? 'Update' : 'Publish')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
