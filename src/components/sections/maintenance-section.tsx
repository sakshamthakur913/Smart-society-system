'use client'

import { useEffect, useState } from 'react'
import { Wrench, Search, Eye, Download, Sparkles, IndianRupee, AlertCircle, CheckCircle2 } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader } from '@/components/shared/page-header'
import { Loading } from '@/components/shared/loading'
import { EmptyState } from '@/components/shared/empty-state'
import { StatusBadge } from '@/components/shared/status-badge'
import { StatCard } from '@/components/shared/stat-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { formatCurrency, formatDate, getMonthName } from '@/lib/helpers'

interface Bill {
  id: string
  billNumber: string
  flatId: string
  month: number
  year: number
  baseAmount: number
  penalty: number
  totalAmount: number
  dueDate: string
  status: string
  flat: { flatNumber: string; tower: string; resident: { name: string; residentId: string } | null }
  payments: { id: string; amount: number; paymentMethod: string; createdAt: string; receiptNumber: string }[]
}

export function MaintenanceSection() {
  const [bills, setBills] = useState<Bill[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [viewing, setViewing] = useState<Bill | null>(null)
  const [generating, setGenerating] = useState(false)

  const fetchBills = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      const res = await api.get<{ bills: Bill[] }>(`/maintenance?${params.toString()}`)
      setBills(res.bills)
    } catch (err) {
      console.error(err)
      toast.error('Failed to load bills')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchBills() }, [search, statusFilter])

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const now = new Date()
      const res = await api.post<{ generated: number; skipped: number }>('/maintenance/generate', {
        month: now.getMonth() + 1,
        year: now.getFullYear(),
      })
      toast.success(`Generated ${res.generated} new bills (${res.skipped} already exist)`)
      fetchBills()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to generate bills')
    } finally {
      setGenerating(false)
    }
  }

  const downloadInvoice = (bill: Bill) => {
    // Generate a printable invoice in a new window
    const printWindow = window.open('', '_blank', 'width=800,height=900')
    if (!printWindow) {
      toast.error('Please allow popups to download invoice')
      return
    }
    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice - ${bill.billNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; color: #1f2937; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #2563eb; padding-bottom: 20px; }
            .header h1 { color: #2563eb; margin: 0; font-size: 28px; }
            .header p { color: #6b7280; margin: 5px 0; }
            .invoice-details { display: flex; justify-content: space-between; margin: 30px 0; }
            .section { margin-bottom: 20px; }
            .section h3 { color: #2563eb; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e5e7eb; }
            th { background-color: #f9fafb; font-weight: 600; }
            .total { text-align: right; font-size: 18px; font-weight: bold; margin-top: 20px; }
            .status { display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600; }
            .paid { background: #d1fae5; color: #065f46; }
            .pending { background: #fef3c7; color: #92400e; }
            .overdue { background: #fee2e2; color: #991b1b; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Smart Society</h1>
            <p>Green Valley Residency</p>
            <p>Maintenance Invoice</p>
          </div>
          <div class="invoice-details">
            <div>
              <p><strong>Bill Number:</strong> ${bill.billNumber}</p>
              <p><strong>Bill Period:</strong> ${getMonthName(bill.month)} ${bill.year}</p>
              <p><strong>Due Date:</strong> ${formatDate(bill.dueDate)}</p>
            </div>
            <div>
              <p><strong>Flat:</strong> ${bill.flat.flatNumber} (Tower ${bill.flat.tower})</p>
              <p><strong>Resident:</strong> ${bill.flat.resident?.name || '-'}</p>
              <p><strong>Status:</strong> <span class="status ${bill.status.toLowerCase()}">${bill.status}</span></p>
            </div>
          </div>
          <table>
            <thead>
              <tr><th>Description</th><th>Amount</th></tr>
            </thead>
            <tbody>
              <tr><td>Maintenance Charge - ${getMonthName(bill.month)} ${bill.year}</td><td>₹${bill.baseAmount.toLocaleString('en-IN')}</td></tr>
              ${bill.penalty > 0 ? `<tr><td>Late Payment Penalty</td><td>₹${bill.penalty.toLocaleString('en-IN')}</td></tr>` : ''}
            </tbody>
          </table>
          <div class="total">Total Amount: ₹${bill.totalAmount.toLocaleString('en-IN')}</div>
          <p style="margin-top:40px; color:#6b7280; font-size:12px; text-align:center;">
            This is a computer-generated invoice and does not require a physical signature.
          </p>
        </body>
      </html>
    `)
    printWindow.document.close()
    setTimeout(() => printWindow.print(), 250)
  }

  if (loading) return <Loading fullScreen message="Loading maintenance bills..." />

  const totalCollected = bills.reduce((sum, b) => sum + b.payments.reduce((s, p) => s + p.amount, 0), 0)
  const pendingAmount = bills.filter(b => b.status !== 'PAID').reduce((sum, b) => sum + b.totalAmount, 0)
  const overdueCount = bills.filter(b => b.status === 'OVERDUE').length

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Maintenance Management"
        description="Generate and track maintenance bills"
        icon={Wrench}
        action={
          <Button onClick={handleGenerate} disabled={generating}>
            <Sparkles className="h-4 w-4 mr-2" />
            {generating ? 'Generating...' : 'Generate Monthly Bills'}
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Total Collected" value={formatCurrency(totalCollected)} icon={CheckCircle2} color="green" />
        <StatCard title="Pending Amount" value={formatCurrency(pendingAmount)} icon={AlertCircle} color="amber" />
        <StatCard title="Overdue Bills" value={overdueCount} icon={IndianRupee} color="red" />
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by bill number or flat..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={statusFilter || 'ALL'} onValueChange={(v) => setStatusFilter(v === 'ALL' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="All Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="OVERDUE">Overdue</SelectItem>
                <SelectItem value="PAID">Paid</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {bills.length === 0 ? (
            <EmptyState icon={Wrench} title="No bills found" description="Generate monthly bills to get started" />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bill Number</TableHead>
                    <TableHead>Flat</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead className="hidden md:table-cell">Base</TableHead>
                    <TableHead className="hidden md:table-cell">Penalty</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead className="hidden lg:table-cell">Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bills.map(b => (
                    <TableRow key={b.id}>
                      <TableCell className="font-mono text-xs">{b.billNumber}</TableCell>
                      <TableCell>
                        <p className="text-sm font-medium">{b.flat.flatNumber}</p>
                        <p className="text-xs text-muted-foreground">{b.flat.resident?.name || '-'}</p>
                      </TableCell>
                      <TableCell className="text-sm">{getMonthName(b.month).substring(0, 3)} {b.year}</TableCell>
                      <TableCell className="hidden md:table-cell text-sm">{formatCurrency(b.baseAmount)}</TableCell>
                      <TableCell className="hidden md:table-cell text-sm">{b.penalty > 0 ? formatCurrency(b.penalty) : '-'}</TableCell>
                      <TableCell className="text-sm font-medium">{formatCurrency(b.totalAmount)}</TableCell>
                      <TableCell className="hidden lg:table-cell text-sm">{formatDate(b.dueDate)}</TableCell>
                      <TableCell><StatusBadge status={b.status} /></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setViewing(b)} title="View"><Eye className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => downloadInvoice(b)} title="Download Invoice"><Download className="h-4 w-4" /></Button>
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

      {viewing && (
        <Dialog open onOpenChange={() => setViewing(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle>Bill Details - {viewing.billNumber}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <InfoBox label="Bill Number" value={viewing.billNumber} />
                <InfoBox label="Period" value={`${getMonthName(viewing.month)} ${viewing.year}`} />
                <InfoBox label="Flat" value={`${viewing.flat.flatNumber} (Tower ${viewing.flat.tower})`} />
                <InfoBox label="Resident" value={viewing.flat.resident?.name || '-'} />
                <InfoBox label="Due Date" value={formatDate(viewing.dueDate)} />
                <InfoBox label="Status" value={<StatusBadge status={viewing.status} />} />
              </div>
              <div className="p-4 rounded-lg border space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Base Amount</span>
                  <span>{formatCurrency(viewing.baseAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Late Penalty</span>
                  <span>{viewing.penalty > 0 ? formatCurrency(viewing.penalty) : '-'}</span>
                </div>
                <div className="flex justify-between text-base font-bold border-t pt-2">
                  <span>Total</span>
                  <span>{formatCurrency(viewing.totalAmount)}</span>
                </div>
              </div>
              {viewing.payments.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2">Payment History</h4>
                  <div className="space-y-2">
                    {viewing.payments.map(p => (
                      <div key={p.id} className="flex justify-between p-2 rounded border text-sm">
                        <div>
                          <p className="font-medium">{p.receiptNumber}</p>
                          <p className="text-xs text-muted-foreground">{p.paymentMethod} • {formatDate(p.createdAt)}</p>
                        </div>
                        <span className="font-medium">{formatCurrency(p.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <Button onClick={() => downloadInvoice(viewing)} className="w-full">
                <Download className="h-4 w-4 mr-2" /> Download Invoice (PDF)
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

function InfoBox({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="p-3 rounded-lg border">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium mt-0.5">{value}</p>
    </div>
  )
}
