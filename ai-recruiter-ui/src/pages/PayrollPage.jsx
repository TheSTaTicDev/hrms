import { useState, useEffect } from 'react'
import AppLayout from '../components/AppLayout'
import Modal from '../components/Modal'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

export default function PayrollPage() {
  const { role } = useAuthStore()
  const [payrolls, setPayrolls] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showProcess, setShowProcess] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [bulkProcessing, setBulkProcessing] = useState(false)
  const [selectedPayslip, setSelectedPayslip] = useState(null)
  const now = new Date()
  const [filterMonth, setFilterMonth] = useState(now.getMonth() + 1)
  const [filterYear, setFilterYear] = useState(now.getFullYear())
  const [form, setForm] = useState({ employeeId: '', month: now.getMonth() + 1, year: now.getFullYear() })

  const isAdmin = role === 'Admin' || role === 'Manager'

  const fetchPayrolls = () => {
    setLoading(true)
    api.get(`/payroll?month=${filterMonth}&year=${filterYear}`)
      .then(r => setPayrolls(r.data)).catch(console.error).finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchPayrolls()
    if (isAdmin) api.get('/employees').then(r => setEmployees(r.data)).catch(console.error)
  }, [filterMonth, filterYear])

  const handleProcess = async (e) => {
    e.preventDefault()
    setProcessing(true)
    try {
      await api.post('/payroll/process', { ...form, month: Number(form.month), year: Number(form.year), employeeId: form.employeeId })
      setShowProcess(false)
      fetchPayrolls()
    } catch (err) { alert(err.response?.data?.message || 'Failed to process') }
    finally { setProcessing(false) }
  }

  const handleBulkProcess = async () => {
    if (!confirm(`Process payroll for ALL active employees for ${filterMonth}/${filterYear}?`)) return
    setBulkProcessing(true)
    try {
      const res = await api.post(`/payroll/bulk-process?month=${filterMonth}&year=${filterYear}`)
      alert(`Processed ${res.data.processed} payslips`)
      fetchPayrolls()
    } catch (err) { alert(err.response?.data?.message || 'Bulk processing failed') }
    finally { setBulkProcessing(false) }
  }

  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const totalNet = payrolls.reduce((s, p) => s + (p.netSalary || 0), 0)

  return (
    <AppLayout>
      <div className="p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-white text-2xl font-bold">Payroll</h1>
            <p className="text-white/40 text-sm mt-1">{monthNames[filterMonth-1]} {filterYear} · Total: ₹{totalNet.toLocaleString()}</p>
          </div>
          <div className="flex items-center gap-3">
            <select value={filterMonth} onChange={e => setFilterMonth(Number(e.target.value))}
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
              {monthNames.map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
            </select>
            <select value={filterYear} onChange={e => setFilterYear(Number(e.target.value))}
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
              {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            {isAdmin && (
              <>
                <button onClick={() => setShowProcess(true)}
                  className="glass border border-white/15 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-white/8 transition-all">
                  Process One
                </button>
                <button onClick={handleBulkProcess} disabled={bulkProcessing}
                  className="gradient-bg text-white px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50">
                  {bulkProcessing ? '⏳ Processing...' : '💰 Process All'}
                </button>
              </>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[1,2,3,4].map(i => <div key={i} className="h-40 rounded-2xl shimmer" />)}
          </div>
        ) : payrolls.length === 0 ? (
          <div className="glass rounded-2xl p-16 text-center">
            <div className="text-5xl mb-3">💰</div>
            <p className="text-white/30 text-sm mb-4">No payroll records for this period</p>
            {isAdmin && <button onClick={() => setShowProcess(true)} className="gradient-bg text-white px-5 py-2.5 rounded-xl text-sm font-semibold">Process Payroll</button>}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {payrolls.map(p => (
              <div key={p.id} onClick={() => setSelectedPayslip(p)}
                className="glass rounded-2xl p-5 cursor-pointer hover:bg-white/5 transition-all hover:border-violet-500/30 border border-white/8 active:scale-[0.99]">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-white font-semibold">{p.employeeName}</p>
                    <p className="text-white/40 text-xs mt-0.5">{p.employeeCode} · {p.designation}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-white text-xl font-bold">₹{Number(p.netSalary).toLocaleString()}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${p.status === 'Processed' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>
                      {p.status}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="glass rounded-xl py-2">
                    <p className="text-white/60 text-xs">Gross</p>
                    <p className="text-white text-sm font-semibold">₹{Number(p.grossSalary).toLocaleString()}</p>
                  </div>
                  <div className="glass rounded-xl py-2">
                    <p className="text-white/60 text-xs">Deductions</p>
                    <p className="text-red-400 text-sm font-semibold">-₹{Number(p.totalDeductions).toLocaleString()}</p>
                  </div>
                  <div className="glass rounded-xl py-2 bg-violet-500/10">
                    <p className="text-white/60 text-xs">Net Pay</p>
                    <p className="text-violet-400 text-sm font-semibold">₹{Number(p.netSalary).toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex justify-between mt-3 text-xs text-white/30">
                  <span>Present: {p.presentDays}d · Absent: {p.absentDays}d</span>
                  {p.processedAt && <span>{new Date(p.processedAt).toLocaleDateString()}</span>}
                </div>
              </div>
            ))}
          </div>
        )}

        {selectedPayslip && (
          <Modal title="Payslip Details" onClose={() => setSelectedPayslip(null)} size="lg">
            <div className="space-y-4">
              <div className="text-center pb-4 border-b border-white/8">
                <p className="text-white font-bold text-xl">{selectedPayslip.employeeName}</p>
                <p className="text-white/40 text-sm">{selectedPayslip.employeeCode} · {selectedPayslip.designation}</p>
                <p className="text-white/30 text-sm">{monthNames[selectedPayslip.month-1]} {selectedPayslip.year}</p>
              </div>
              {[
                { label: 'Base Salary', value: selectedPayslip.baseSalary, type: 'earning' },
                { label: 'House Rent Allowance', value: selectedPayslip.houseRentAllowance, type: 'earning' },
                { label: 'Medical Allowance', value: selectedPayslip.medicalAllowance, type: 'earning' },
                { label: 'Other Allowances', value: selectedPayslip.otherAllowances, type: 'earning' },
                { label: 'Gross Salary', value: selectedPayslip.grossSalary, type: 'total' },
                { label: 'Tax Deduction', value: selectedPayslip.taxDeduction, type: 'deduction' },
                { label: 'Provident Fund', value: selectedPayslip.providentFund, type: 'deduction' },
                { label: 'Other Deductions', value: selectedPayslip.otherDeductions, type: 'deduction' },
                { label: 'Total Deductions', value: selectedPayslip.totalDeductions, type: 'deduction-total' },
                { label: 'Net Salary', value: selectedPayslip.netSalary, type: 'net' },
              ].map(row => (
                <div key={row.label} className={`flex justify-between items-center py-2 border-b border-white/5 last:border-0 ${row.type === 'net' ? 'pt-3' : ''}`}>
                  <span className="text-white/50 text-sm">{row.label}</span>
                  <span className={`font-semibold text-sm ${
                    row.type === 'net' ? 'text-violet-400 text-lg' :
                    row.type === 'deduction' || row.type === 'deduction-total' ? 'text-red-400' :
                    row.type === 'total' ? 'text-white' : 'text-emerald-400'
                  }`}>
                    {row.type === 'deduction' || row.type === 'deduction-total' ? '-' : ''}₹{Number(row.value).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
            </div>
          </Modal>
        )}

        {showProcess && (
          <Modal title="Process Individual Payroll" onClose={() => setShowProcess(false)}>
            <form onSubmit={handleProcess} className="space-y-4">
              <div>
                <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Employee</label>
                <select required value={form.employeeId} onChange={e => setForm(f => ({ ...f, employeeId: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
                  <option value="">Select employee...</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.employeeCode})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Month</label>
                  <select value={form.month} onChange={e => setForm(f => ({ ...f, month: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
                    {monthNames.map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Year</label>
                  <select value={form.year} onChange={e => setForm(f => ({ ...f, year: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
                    {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </div>
              <p className="text-white/30 text-xs">Salary components will be auto-calculated from employee record and attendance data. You can customize after processing.</p>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowProcess(false)}
                  className="flex-1 glass border border-white/15 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-white/8 transition-all">Cancel</button>
                <button type="submit" disabled={processing}
                  className="flex-1 gradient-bg text-white py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition-all disabled:opacity-50 shadow-lg shadow-violet-500/20">
                  {processing ? 'Processing...' : 'Process Payroll'}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </AppLayout>
  )
}