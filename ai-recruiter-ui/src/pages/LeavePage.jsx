import { useState, useEffect } from 'react'
import AppLayout from '../components/AppLayout'
import Modal from '../components/Modal'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'
import { useHrmsRealtime } from '../hooks/useHrmsRealtime'

export default function LeavePage() {
  const { role } = useAuthStore()
  const [leaves, setLeaves] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ leaveType: 'Annual', startDate: '', endDate: '', reason: '' })
  const [filter, setFilter] = useState('all')

  const isAdmin = role === 'Admin' || role === 'Manager'

  const fetchLeaves = () => {
    setLoading(true)
    api.get('/leave').then(r => setLeaves(r.data)).catch(console.error).finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchLeaves()
    if (isAdmin) api.get('/employees').then(r => setEmployees(r.data)).catch(console.error)
  }, [])

  useHrmsRealtime((action) => {
    if (action.startsWith('leave_')) {
      fetchLeaves()
    }
  })

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!form.startDate || !form.endDate) { alert('Please select dates'); return }
    setSaving(true)
    try {
      await api.post('/leave', form)
      setShowCreate(false)
      setForm({ leaveType: 'Annual', startDate: '', endDate: '', reason: '' })
      fetchLeaves()
    } catch (err) { alert(err.response?.data?.message || 'Failed to submit') }
    finally { setSaving(false) }
  }

  const handleApprove = async (id) => {
    try { await api.put(`/leave/${id}/approve`, { approvalNotes: '' }); fetchLeaves() }
    catch { alert('Failed') }
  }

  const handleReject = async (id) => {
    try { await api.put(`/leave/${id}/reject`, { approvalNotes: '' }); fetchLeaves() }
    catch { alert('Failed') }
  }

  const handleCancel = async (id) => {
    if (!confirm('Cancel this leave request?')) return
    try { await api.put(`/leave/${id}/cancel`); fetchLeaves() }
    catch { alert('Failed') }
  }

  const filtered = filter === 'all' ? leaves : leaves.filter(l => l.status === filter)

  const statusStyle = {
    Pending: 'bg-amber-500/15 text-amber-400 border-amber-500/20',
    Approved: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
    Rejected: 'bg-red-500/15 text-red-400 border-red-500/20',
    Cancelled: 'bg-white/10 text-white/30 border-white/10',
  }

  const leaveTypeIcon = { Annual: '🌴', Sick: '🤒', Emergency: '🚨', Unpaid: '💸', Maternity: '👶', Paternity: '👨‍👧' }

  return (
    <AppLayout>
      <div className="p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-white text-2xl font-bold">Leave Management</h1>
            <p className="text-white/40 text-sm mt-1">{leaves.filter(l => l.status === 'Pending').length} pending approvals</p>
          </div>
          {!isAdmin && (
            <button onClick={() => setShowCreate(true)}
              className="gradient-bg text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-violet-500/20 flex items-center gap-2">
              ➕ Request Leave
            </button>
          )}
        </div>

        <div className="flex gap-1 glass rounded-xl p-1 mb-6 w-fit">
          {['all', 'Pending', 'Approved', 'Rejected'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize ${filter === f ? 'gradient-bg text-white' : 'text-white/40 hover:text-white/70'}`}>
              {f} {f !== 'all' && <span className="ml-1 opacity-60">({leaves.filter(l => l.status === f).length})</span>}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 rounded-2xl shimmer" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="glass rounded-2xl p-16 text-center">
            <div className="text-5xl mb-3">🌴</div>
            <p className="text-white/30">No leave requests found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(leave => (
              <div key={leave.id} className="glass rounded-2xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl glass flex items-center justify-center text-xl flex-shrink-0">
                      {leaveTypeIcon[leave.leaveType] || '📋'}
                    </div>
                    <div>
                      {isAdmin && <p className="text-white font-semibold text-sm">{leave.employeeName} <span className="text-white/30 text-xs">({leave.employeeCode})</span></p>}
                      <p className="text-white/70 text-sm">{leave.leaveType} Leave · {leave.totalDays} day(s)</p>
                      <p className="text-white/40 text-xs mt-0.5">
                        {new Date(leave.startDate).toLocaleDateString()} → {new Date(leave.endDate).toLocaleDateString()}
                      </p>
                      {leave.reason && <p className="text-white/30 text-xs mt-1.5 max-w-md">"{leave.reason}"</p>}
                      {leave.approvalNotes && <p className="text-white/30 text-xs mt-1">Note: {leave.approvalNotes}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${statusStyle[leave.status] || ''}`}>
                      {leave.status}
                    </span>
                    {isAdmin && leave.status === 'Pending' && (
                      <>
                        <button onClick={() => handleApprove(leave.id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors">
                          ✓ Approve
                        </button>
                        <button onClick={() => handleReject(leave.id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500/15 text-red-400 hover:bg-red-500/25 transition-colors">
                          ✗ Reject
                        </button>
                      </>
                    )}
                    {!isAdmin && leave.status === 'Pending' && (
                      <button onClick={() => handleCancel(leave.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-white/40 hover:bg-white/15 transition-colors">
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {showCreate && (
          <Modal title="Request Leave" onClose={() => setShowCreate(false)}>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Leave Type</label>
                <select value={form.leaveType} onChange={e => setForm(f => ({ ...f, leaveType: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
                  {['Annual', 'Sick', 'Emergency', 'Unpaid', 'Maternity', 'Paternity'].map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Start Date</label>
                  <input type="date" required value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 transition-all" />
                </div>
                <div>
                  <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">End Date</label>
                  <input type="date" required value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 transition-all" />
                </div>
              </div>
              <div>
                <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Reason</label>
                <textarea value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} rows={3}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500 transition-all resize-none" />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowCreate(false)}
                  className="flex-1 glass border border-white/15 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-white/8 transition-all">Cancel</button>
                <button type="submit" disabled={saving}
                  className="flex-1 gradient-bg text-white py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition-all disabled:opacity-50 shadow-lg shadow-violet-500/20">
                  {saving ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </AppLayout>
  )
}