'use client'

import { useEffect, useState } from 'react'
import { FileText, Download, FileSpreadsheet, IndianRupee, Users, MessageSquare, Briefcase, Building2 } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader } from '@/components/shared/page-header'
import { Loading } from '@/components/shared/loading'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from 'sonner'
import { formatCurrency, formatDate } from '@/lib/helpers'

interface ReportData {
  title: string
  generatedAt: string
  summary: Record<string, unknown>
  records: Array<Record<string, unknown>>
  csv?: string
}

const REPORT_TYPES = [
  { key: 'maintenance', label: 'Maintenance Collection', icon: IndianRupee, color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', description: 'All bills and payment collection' },
  { key: 'visitors', label: 'Visitor History', icon: Users, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', description: 'Complete visitor logs and analytics' },
  { key: 'complaints', label: 'Complaints Report', icon: MessageSquare, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', description: 'All complaints with status breakdown' },
  { key: 'payments', label: 'Payment Records', icon: IndianRupee, color: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400', description: 'Transaction history and receipts' },
  { key: 'staff', label: 'Staff Performance', icon: Briefcase, color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400', description: 'Staff details and salary information' },
  { key: 'occupancy', label: 'Occupancy Report', icon: Building2, color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400', description: 'Flat occupancy and resident mapping' },
]

export function ReportsSection() {
  const [selectedType, setSelectedType] = useState<string | null>(null)
  const [report, setReport] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(false)

  const generateReport = async (type: string) => {
    setSelectedType(type)
    setLoading(true)
    try {
      const res = await api.get<ReportData>(`/reports?type=${type}`)
      setReport(res)
    } catch (err) {
      toast.error('Failed to generate report')
    } finally {
      setLoading(false)
    }
  }

  const downloadCSV = () => {
    if (!report) return
    // Generate CSV client-side from records
    const records = report.records
    if (records.length === 0) {
      toast.error('No records to export')
      return
    }
    const headers = Object.keys(records[0])
    const csvRows = [
      headers.join(','),
      ...records.map(r => headers.map(h => {
        const val = String(r[h] ?? '')
        return val.includes(',') ? `"${val}"` : val
      }).join(','))
    ]
    const csv = csvRows.join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${selectedType}-report-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('CSV downloaded')
  }

  const downloadPDF = () => {
    if (!report) return
    const printWindow = window.open('', '_blank', 'width=900,height=700')
    if (!printWindow) {
      toast.error('Please allow popups')
      return
    }
    const records = report.records
    const headers = records.length > 0 ? Object.keys(records[0]) : []
    const html = `
      <html>
      <head>
        <title>${report.title}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 30px; color: #1f2937; }
          h1 { color: #2563eb; margin-bottom: 5px; }
          .meta { color: #6b7280; font-size: 12px; margin-bottom: 20px; }
          .summary { background: #f3f4f6; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
          .summary h3 { margin-top: 0; color: #2563eb; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background: #2563eb; color: white; padding: 8px; text-align: left; }
          td { padding: 6px 8px; border-bottom: 1px solid #e5e7eb; }
          tr:nth-child(even) td { background: #f9fafb; }
        </style>
      </head>
      <body>
        <h1>${report.title}</h1>
        <p class="meta">Generated: ${formatDate(report.generatedAt)}</p>
        <div class="summary">
          <h3>Summary</h3>
          ${Object.entries(report.summary).map(([k, v]) => `<p><strong>${k}:</strong> ${typeof v === 'number' && k.toLowerCase().includes('amount') || k.toLowerCase().includes('salary') || k.toLowerCase().includes('collected') || k.toLowerCase().includes('pending') || k.toLowerCase().includes('payout') ? formatCurrency(Number(v)) : String(v)}</p>`).join('')}
        </div>
        ${records.length > 0 ? `
          <table>
            <thead><tr>${headers.map(h => `<th>${h.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}</th>`).join('')}</tr></thead>
            <tbody>
              ${records.map(r => `<tr>${headers.map(h => `<td>${String(r[h] ?? '-')}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        ` : '<p>No records found.</p>'}
      </body>
      </html>
    `
    printWindow.document.write(html)
    printWindow.document.close()
    setTimeout(() => printWindow.print(), 250)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Reports & Analytics"
        description="Generate downloadable reports for society operations"
        icon={FileText}
      />

      {/* Report Type Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORT_TYPES.map(rt => {
          const Icon = rt.icon
          return (
            <Card key={rt.key} className="card-hover cursor-pointer" >
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className={`p-2.5 rounded-lg ${rt.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm">{rt.label}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{rt.description}</p>
                    <Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => generateReport(rt.key)}>
                      <FileText className="h-3.5 w-3.5 mr-1.5" /> Generate
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Report Display */}
      {loading && <Loading message="Generating report..." />}
      {!loading && report && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">{report.title}</CardTitle>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={downloadCSV}>
                <FileSpreadsheet className="h-3.5 w-3.5 mr-1.5" /> Excel/CSV
              </Button>
              <Button size="sm" onClick={downloadPDF}>
                <Download className="h-3.5 w-3.5 mr-1.5" /> PDF
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Summary */}
            <div className="p-4 rounded-lg bg-muted/50">
              <h4 className="text-sm font-semibold mb-2">Summary</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Object.entries(report.summary).map(([k, v]) => (
                  <div key={k}>
                    <p className="text-xs text-muted-foreground capitalize">{k.replace(/([A-Z])/g, ' $1')}</p>
                    <p className="text-sm font-bold mt-0.5">
                      {typeof v === 'number' && (k.toLowerCase().includes('amount') || k.toLowerCase().includes('salary') || k.toLowerCase().includes('collected') || k.toLowerCase().includes('pending') || k.toLowerCase().includes('payout'))
                        ? formatCurrency(v)
                        : String(v)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Records Table */}
            {report.records.length > 0 ? (
              <div className="overflow-x-auto rounded-lg border max-h-96 overflow-y-auto">
                <Table>
                  <TableHeader className="sticky top-0 bg-card">
                    <TableRow>
                      {Object.keys(report.records[0]).map(h => (
                        <TableHead key={h} className="whitespace-nowrap">
                          {h.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {report.records.slice(0, 50).map((r, idx) => (
                      <TableRow key={idx}>
                        {Object.keys(report.records[0]).map(h => (
                          <TableCell key={h} className="text-xs whitespace-nowrap">
                            {String(r[h] ?? '-')}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {report.records.length > 50 && (
                  <p className="text-center text-xs text-muted-foreground py-3">
                    Showing first 50 of {report.records.length} records. Download for full data.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-6">No records found</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
