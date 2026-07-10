'use client'

import { useEffect, useState } from 'react'
import { QrCode, KeyRound, Search, LogIn, Camera, CheckCircle2, XCircle, User, Phone, Building2, Calendar } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader } from '@/components/shared/page-header'
import { Loading } from '@/components/shared/loading'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { StatusBadge } from '@/components/shared/status-badge'
import { toast } from 'sonner'
import { formatDateTime } from '@/lib/helpers'

interface Visitor {
  id: string
  visitorName: string
  mobileNumber: string
  purposeOfVisit: string
  expectedArrivalTime: string
  vehicleNumber: string | null
  numberOfVisitors: number
  otpCode: string
  status: string
  entryTime: string | null
  exitTime: string | null
  flat: { flatNumber: string; tower: string }
  resident: { name: string; phone: string }
}

export function ScanSection() {
  const [tab, setTab] = useState('otp')
  const [otp, setOtp] = useState('')
  const [qrCode, setQrCode] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Visitor[]>([])
  const [verifying, setVerifying] = useState(false)
  const [verifiedVisitor, setVerifiedVisitor] = useState<Visitor | null>(null)
  const [searching, setSearching] = useState(false)

  const handleVerify = async () => {
    if (tab === 'otp' && !otp) {
      toast.error('Please enter OTP')
      return
    }
    if (tab === 'qr' && !qrCode) {
      toast.error('Please enter QR code')
      return
    }
    setVerifying(true)
    setVerifiedVisitor(null)
    try {
      const payload: Record<string, unknown> = {}
      if (tab === 'otp') payload.otp = otp
      else payload.qrCode = qrCode

      const res = await api.post<{ verified: boolean; visitor: Visitor; message: string }>('/visitors/verify', payload)
      setVerifiedVisitor(res.visitor)
      toast.success(res.message)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Verification failed')
    } finally {
      setVerifying(false)
    }
  }

  const handleCheckIn = async () => {
    if (!verifiedVisitor) return
    try {
      await api.post(`/visitors/${verifiedVisitor.id}/checkout`, {})
      toast.success('Visitor checked in successfully')
      setVerifiedVisitor(null)
      setOtp('')
      setQrCode('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Check-in failed')
    }
  }

  const handleSearch = async () => {
    if (!searchQuery) return
    setSearching(true)
    try {
      const res = await api.get<{ visitors: Visitor[] }>(`/visitors?search=${encodeURIComponent(searchQuery)}`)
      setSearchResults(res.visitors)
    } catch {
      toast.error('Search failed')
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Visitor Verification"
        description="Verify visitor passes via OTP or QR code"
        icon={QrCode}
      />

      <Tabs value={tab} onValueChange={(v) => { setTab(v); setVerifiedVisitor(null) }}>
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="otp"><KeyRound className="h-3.5 w-3.5 mr-1.5" />OTP</TabsTrigger>
          <TabsTrigger value="qr"><QrCode className="h-3.5 w-3.5 mr-1.5" />QR Code</TabsTrigger>
          <TabsTrigger value="search"><Search className="h-3.5 w-3.5 mr-1.5" />Search</TabsTrigger>
        </TabsList>

        {/* OTP Verification */}
        <TabsContent value="otp">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-primary" />
                OTP Verification
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="otp">Enter 6-digit OTP</Label>
                <Input
                  id="otp"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="text-2xl font-mono text-center tracking-widest"
                  maxLength={6}
                  onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                />
                <p className="text-xs text-muted-foreground">Ask the visitor for the OTP sent during pre-approval</p>
              </div>
              <Button onClick={handleVerify} disabled={verifying || otp.length !== 6} className="w-full">
                {verifying ? 'Verifying...' : 'Verify OTP'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* QR Code Verification */}
        <TabsContent value="qr">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <QrCode className="h-4 w-4 text-primary" />
                QR Code Verification
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col items-center p-6 rounded-lg border-2 border-dashed border-border">
                <Camera className="h-12 w-12 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground text-center mb-4">Camera-based QR scanning would appear here</p>
                <p className="text-xs text-muted-foreground text-center">For demo, paste the QR payload below</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="qr">QR Code Payload</Label>
                <Input
                  id="qr"
                  value={qrCode}
                  onChange={(e) => setQrCode(e.target.value)}
                  placeholder='Paste QR payload here'
                  onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                />
              </div>
              <Button onClick={handleVerify} disabled={verifying || !qrCode} className="w-full">
                {verifying ? 'Verifying...' : 'Verify QR Code'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Search */}
        <TabsContent value="search">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Search className="h-4 w-4 text-primary" />
                Search Visitors
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Search by name, mobile, vehicle..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
                <Button onClick={handleSearch} disabled={searching}>
                  {searching ? 'Searching...' : 'Search'}
                </Button>
              </div>
              {searchResults.length > 0 && (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {searchResults.map(v => (
                    <div key={v.id} className="p-3 rounded-lg border hover:bg-accent cursor-pointer" onClick={() => setVerifiedVisitor(v)}>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">{v.visitorName}</p>
                          <p className="text-xs text-muted-foreground">{v.mobileNumber} • {v.flat.flatNumber}</p>
                        </div>
                        <StatusBadge status={v.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Verified Visitor Display */}
      {verifiedVisitor && (
        <Card className="border-emerald-500">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <CardTitle className="text-base text-emerald-700 dark:text-emerald-400">Visitor Verified</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InfoRow icon={User} label="Visitor" value={verifiedVisitor.visitorName} />
              <InfoRow icon={Phone} label="Mobile" value={verifiedVisitor.mobileNumber} />
              <InfoRow icon={Building2} label="Flat" value={`${verifiedVisitor.flat.flatNumber} (Tower ${verifiedVisitor.flat.tower})`} />
              <InfoRow icon={User} label="Resident" value={verifiedVisitor.resident.name} />
              <InfoRow icon={Calendar} label="Purpose" value={verifiedVisitor.purposeOfVisit} />
              <InfoRow icon={Calendar} label="Expected" value={formatDateTime(verifiedVisitor.expectedArrivalTime)} />
              {verifiedVisitor.vehicleNumber && <InfoRow icon={User} label="Vehicle" value={verifiedVisitor.vehicleNumber} />}
              <InfoRow icon={User} label="Visitors" value={String(verifiedVisitor.numberOfVisitors)} />
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
              <span className="text-sm font-medium">Current Status</span>
              <StatusBadge status={verifiedVisitor.status} />
            </div>
            {verifiedVisitor.status === 'PRE_APPROVED' && (
              <Button onClick={handleCheckIn} size="lg" className="w-full bg-emerald-600 hover:bg-emerald-700">
                <LogIn className="h-4 w-4 mr-2" /> Confirm Entry / Check In
              </Button>
            )}
            {verifiedVisitor.status === 'CHECKED_IN' && (
              <Button
                onClick={async () => {
                  try {
                    await api.put(`/visitors/${verifiedVisitor.id}/checkout`, {})
                    toast.success('Visitor checked out')
                    setVerifiedVisitor(null)
                  } catch (err) {
                    toast.error('Failed to checkout')
                  }
                }}
                size="lg"
                variant="outline"
                className="w-full"
              >
                Confirm Exit / Check Out
              </Button>
            )}
            <Button variant="ghost" onClick={() => setVerifiedVisitor(null)} className="w-full">
              <XCircle className="h-4 w-4 mr-2" /> Cancel
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof User; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 p-2 rounded-lg border">
      <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium truncate">{value}</p>
      </div>
    </div>
  )
}
