'use client'

import { useEffect, useState } from 'react'
import { CreditCard, Search, Eye, IndianRupee, CheckCircle2, Wallet } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader } from '@/components/shared/page-header'
import { Loading } from '@/components/shared/loading'
import { EmptyState } from '@/components/shared/empty-state'
import { StatusBadge } from '@/components/shared/status-badge'
import { StatCard } from '@/components/shared/stat-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { toast } from 'sonner'
import { formatCurrency, formatDateTime, getMonthName } from '@/lib/helpers'
import { useAuthStore } from '@/lib/store'

interface Payment {
  id: string
  paymentId: string
  receiptNumber: string
  amount: number
  paymentMethod: string
  transactionRef: string | null
  status: string
  createdAt: string
  bill: { billNumber: string; month: number; year: number; flat: { flatNumber: string } } | null
  resident: { name: string; residentId: string } | null
}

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

export function PaymentsSection({ residentView = false }: { residentView?: boolean }) {
  const { user } = useAuthStore()
  const [payments, setPayments] = useState<Payment[]>([])
  const [bills, setBills] = useState<Bill[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [methodFilter, setMethodFilter] = useState('')
  const [viewing, setViewing] = useState<Payment | null>(null)
  const [payingBill, setPayingBill] = useState<Bill | null>(null)

  const fetchData = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (methodFilter) params.set('method', methodFilter)
      const [paymentsRes, billsRes] = await Promise.all([
        api.get<{ payments: Payment[] }>(`/payments?${params.toString()}`),
        api.get<{ bills: Bill[] }>('/maintenance?status=PENDING'),
      ])
      setPayments(paymentsRes.payments)
      setBills(billsRes.bills.filter(b => b.status !== 'PAID'))
    } catch (err) {
      console.error(err)
      toast.error('Failed to load payments')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [search, methodFilter])

  if (loading) return <Loading fullScreen message="Loading payments..." />

  const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0)
  const totalTransactions = payments.length
  const pendingAmount = bills.reduce((sum, b) => sum + b.totalAmount, 0)

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={residentView ? 'My Bills & Payments' : 'Payments'}
        description={residentView ? 'Pay your bills and view payment history' : 'Track all payment transactions'}
        icon={CreditCard}
      />

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Total Paid" value={formatCurrency(totalAmount)} icon={CheckCircle2} color="green" />
        <StatCard title="Transactions" value={totalTransactions} icon={Wallet} color="blue" />
        <StatCard title="Pending Amount" value={formatCurrency(pendingAmount)} icon={IndianRupee} color="amber" />
      </div>

      {/* Pending Bills (Resident View) */}
      {residentView && bills.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <div className="p-4 border-b">
              <h3 className="font-semibold flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-amber-600" />
                Pending Bills ({bills.length})
              </h3>
            </div>
            <div className="divide-y">
              {bills.map(bill => (
                <div key={bill.id} className="flex items-center justify-between p-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{bill.billNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      {getMonthName(bill.month)} {bill.year} • Due: {formatDateTime(bill.dueDate)}
                    </p>
                    <p className="text-sm font-bold text-amber-600 mt-1">{formatCurrency(bill.totalAmount)}</p>
                  </div>
                  <Button size="sm" onClick={() => setPayingBill(bill)}>
                    <CreditCard className="h-4 w-4 mr-1" /> Pay Now
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by payment ID, receipt, or txn..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={methodFilter || 'ALL'} onValueChange={(v) => setMethodFilter(v === 'ALL' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="All Methods" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Methods</SelectItem>
                <SelectItem value="UPI">UPI</SelectItem>
                <SelectItem value="CARD">Card</SelectItem>
                <SelectItem value="NET_BANKING">Net Banking</SelectItem>
                <SelectItem value="CASH">Cash</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {payments.length === 0 ? (
            <EmptyState icon={CreditCard} title="No payments yet" description="Payments will appear here once bills are paid" />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Payment ID</TableHead>
                    <TableHead>Receipt</TableHead>
                    <TableHead className="hidden md:table-cell">Bill</TableHead>
                    <TableHead className="hidden lg:table-cell">Resident</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead className="hidden md:table-cell">Method</TableHead>
                    <TableHead className="hidden lg:table-cell">Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map(p => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs">{p.paymentId}</TableCell>
                      <TableCell className="font-mono text-xs">{p.receiptNumber}</TableCell>
                      <TableCell className="hidden md:table-cell text-sm">
                        {p.bill ? `${p.bill.billNumber} (${getMonthName(p.bill.month).substring(0, 3)} ${p.bill.year})` : '-'}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm">{p.resident?.name || '-'}</TableCell>
                      <TableCell className="text-sm font-medium">{formatCurrency(p.amount)}</TableCell>
                      <TableCell className="hidden md:table-cell text-sm">{p.paymentMethod.replace(/_/g, ' ')}</TableCell>
                      <TableCell className="hidden lg:table-cell text-sm">{formatDateTime(p.createdAt)}</TableCell>
                      <TableCell><StatusBadge status={p.status} /></TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => setViewing(p)}><Eye className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Dialog */}
      {payingBill && (
        <PaymentDialog bill={payingBill} onClose={() => setPayingBill(null)} onPaid={() => { setPayingBill(null); fetchData() }} />
      )}

      {/* View Dialog */}
      {viewing && <PaymentViewDialog payment={viewing} onClose={() => setViewing(null)} />}
    </div>
  )
}

function PaymentDialog({ bill, onClose, onPaid }: { bill: Bill; onClose: () => void; onPaid: () => void }) {
  const [method, setMethod] = useState('UPI')
  const [processing, setProcessing] = useState(false)
  const [upiId, setUpiId] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [cardName, setCardName] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvv, setCardCvv] = useState('')
  const [bank, setBank] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setProcessing(true)
    try {
      await api.post('/payments', {
        billId: bill.id,
        paymentMethod: method,
        amount: bill.totalAmount,
      })
      toast.success('Payment successful! Receipt generated.')
      onPaid()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Payment failed')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Payment Gateway</DialogTitle>
          <DialogDescription>Demo payment - no real transaction will occur</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Bill summary */}
          <div className="p-4 rounded-lg bg-muted/50">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-muted-foreground">Bill</span>
              <span className="font-medium">{bill.billNumber}</span>
            </div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-muted-foreground">Period</span>
              <span>{getMonthName(bill.month)} {bill.year}</span>
            </div>
            <div className="flex justify-between text-base font-bold border-t mt-2 pt-2">
              <span>Amount to Pay</span>
              <span>{formatCurrency(bill.totalAmount)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Payment Method</Label>
            <RadioGroup value={method} onValueChange={setMethod} className="grid grid-cols-3 gap-2">
              <div className="flex items-center space-x-2 border rounded-lg p-2 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                <RadioGroupItem value="UPI" id="upi" />
                <Label htmlFor="upi" className="cursor-pointer text-xs font-medium">UPI</Label>
              </div>
              <div className="flex items-center space-x-2 border rounded-lg p-2 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                <RadioGroupItem value="CARD" id="card" />
                <Label htmlFor="card" className="cursor-pointer text-xs font-medium">Card</Label>
              </div>
              <div className="flex items-center space-x-2 border rounded-lg p-2 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                <RadioGroupItem value="NET_BANKING" id="nb" />
                <Label htmlFor="nb" className="cursor-pointer text-xs font-medium">Net Banking</Label>
              </div>
            </RadioGroup>
          </div>

          {method === 'UPI' && (
            <div className="space-y-2">
              <Label htmlFor="upiId">UPI ID</Label>
              <Input id="upiId" placeholder="yourname@bank" value={upiId} onChange={(e) => setUpiId(e.target.value)} required />
            </div>
          )}

          {method === 'CARD' && (
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="cardNumber">Card Number</Label>
                <Input id="cardNumber" placeholder="1234 5678 9012 3456" maxLength={19} value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cardName">Cardholder Name</Label>
                <Input id="cardName" placeholder="As on card" value={cardName} onChange={(e) => setCardName(e.target.value)} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="expiry">Expiry (MM/YY)</Label>
                  <Input id="expiry" placeholder="12/26" maxLength={5} value={cardExpiry} onChange={(e) => setCardExpiry(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cvv">CVV</Label>
                  <Input id="cvv" placeholder="123" maxLength={4} type="password" value={cardCvv} onChange={(e) => setCardCvv(e.target.value)} required />
                </div>
              </div>
            </div>
          )}

          {method === 'NET_BANKING' && (
            <div className="space-y-2">
              <Label htmlFor="bank">Select Bank</Label>
              <Select value={bank} onValueChange={setBank}>
                <SelectTrigger><SelectValue placeholder="Choose your bank" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sbi">State Bank of India</SelectItem>
                  <SelectItem value="hdfc">HDFC Bank</SelectItem>
                  <SelectItem value="icici">ICICI Bank</SelectItem>
                  <SelectItem value="axis">Axis Bank</SelectItem>
                  <SelectItem value="kotak">Kotak Mahindra Bank</SelectItem>
                  <SelectItem value="pnb">Punjab National Bank</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={processing}>
              {processing ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing...
                </span>
              ) : `Pay ${formatCurrency(bill.totalAmount)}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function PaymentViewDialog({ payment, onClose }: { payment: Payment; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>Payment Receipt</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="text-center p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30">
            <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto mb-2" />
            <p className="text-sm text-emerald-700 dark:text-emerald-400 font-medium">Payment Successful</p>
            <p className="text-2xl font-bold mt-1">{formatCurrency(payment.amount)}</p>
          </div>
          <div className="space-y-2">
            <Row label="Payment ID" value={payment.paymentId} />
            <Row label="Receipt No." value={payment.receiptNumber} />
            <Row label="Transaction Ref" value={payment.transactionRef || '-'} />
            <Row label="Method" value={payment.paymentMethod.replace(/_/g, ' ')} />
            <Row label="Bill" value={payment.bill?.billNumber || '-'} />
            <Row label="Date" value={formatDateTime(payment.createdAt)} />
            <Row label="Status" value={<StatusBadge status={payment.status} />} />
          </div>
          <Button onClick={() => window.print()} variant="outline" className="w-full">Print Receipt</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  )
}
