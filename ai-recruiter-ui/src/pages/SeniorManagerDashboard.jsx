import { useState, useEffect } from 'react'
import AppLayout from '../components/AppLayout'
import StatCard from '../components/StatCard'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

export default function SeniorManagerDashboard() {
  const { name } = useAuthStore()
  const [stats, setStats] = useState(null)
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/dashboard'),
      api.get('/leave?status=Pending'),
    ]).then(([dashRes, leaveRes]) => {
      setStats(dashRes.data)
      setLeaves(leaveRes.data.slice(0, 5))
    }).catch(console.error).finally(() => setLoading(false))
  }, [])

  const handleApprove = async (id) => {
    await api.put(`/leave/${id}/approve`, { approvalNotes: 'Approved by manager' })
    setLeaves(prev => prev.filter(l => l.id !== id))
    setStats(s => s ? { ...s, pendingLeaves: (s.pendingLeaves || 1) - 1 } : s)
  }

  const handleReject = async (id) => {
    await api.put(`/leave/${id}/reject`, { approvalNotes: 'Rejected by manager' })
    setLeaves(prev => prev.filter(l => l.id !== id))
    setStats(s => s ? { ...s, pendingLeaves: (s.pendingLeaves || 1) - 1 } : s)
  }

  return (
    <AppLayout>
      <div className="p-8">
        <div className="mb-8 slide-up">
          <p className="text-white/30 text-sm mb-1">Good day 🤝</p>
          <h1 className="text-white text-3xl font-bold">{name || 'Manager'}</h1>
          <p className="text-white/40 text-sm mt-1">Senior Manager · Team Overview</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
          <StatCard icon="👥" label="Active Employees" value={loading ? '...' : stats?.totalEmployees} color="from-blue-500/20" />
          <StatCard icon="⏳" label="Pending Leaves" value={loading ? '...' : stats?.pendingLeaves} color="from-amber-500/20" />
          <StatCard icon="✅" label="Today Present" value={loading ? '...' : stats?.todayAttendance} color="from-emerald-500/20" />
          <StatCard icon="💼" label="Open Jobs" value={loading ? '...' : stats?.openJobs} color="from-violet-500/20" />
          <StatCard icon="📊" label="Reviews Given" value={loading ? '...' : stats?.totalReviews} color="from-pink-500/20" />
          <StatCard icon="⭐" label="Avg Rating" value={loading ? '...' : stats?.avgPerformanceRating} sub="/ 5.0" color="from-yellow-500/20" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-white font-semibold">Pending Leave Requests</h3>
              <button onClick={() => window.location.href = '/leave'} className="text-blue-400 text-xs hover:text-blue-300 transition-colors">View all →</button>
            </div>
            {loading ? (
              <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="h-16 rounded-xl shimmer" />)}</div>
            ) : leaves.length === 0 ? (
              <div className="text-center py-10">
                <div className="text-4xl mb-2">🎉</div>
                <p className="text-white/30 text-sm">No pending requests</p>
              </div>
            ) : (
              <div className="space-y-3">
                {leaves.map(leave => (
                  <div key={leave.id} className="glass rounded-xl p-3.5">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <p className="text-white text-sm font-medium">{leave.employeeName}</p>
                        <p className="text-white/40 text-xs">{leave.leaveType} · {leave.totalDays} day(s)</p>
                      </div>
                      <span className="text-xs bg-amber-500/15 text-amber-400 px-2 py-0.5 rounded-full flex-shrink-0">Pending</span>
                    </div>
                    <p className="text-white/30 text-xs mb-3 truncate">{leave.reason}</p>
                    <div className="flex gap-2">
                      <button onClick={() => handleApprove(leave.id)}
                        className="flex-1 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors">
                        ✓ Approve
                      </button>
                      <button onClick={() => handleReject(leave.id)}
                        className="flex-1 py-1.5 rounded-lg text-xs font-semibold bg-red-500/15 text-red-400 hover:bg-red-500/25 transition-colors">
                        ✗ Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass rounded-2xl p-6">
            <h3 className="text-white font-semibold mb-5">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Attendance Report', icon: '📅', path: '/attendance' },
                { label: 'Leave Approvals', icon: '🌴', path: '/leave' },
                { label: 'Performance Reviews', icon: '📊', path: '/performance' },
                { label: 'Job Postings', icon: '💼', path: '/jobs' },
              ].map(a => (
                <button key={a.path} onClick={() => window.location.href = a.path}
                  className="glass rounded-xl p-4 text-center hover:bg-white/8 active:scale-95 transition-all border border-white/10 hover:border-blue-500/30">
                  <span className="text-2xl block mb-2">{a.icon}</span>
                  <span className="text-white/60 text-xs font-medium">{a.label}</span>
                </button>
              ))}
            </div>

            <div className="mt-5 pt-5 border-t border-white/8">
              <h4 className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-3">Today's Snapshot</h4>
              <div className="space-y-2">
                {[
                  { label: 'Present', value: stats?.todayAttendance || 0, color: 'bg-emerald-500', total: stats?.totalEmployees || 1 },
                  { label: 'On Leave', value: stats?.onLeave || 0, color: 'bg-amber-500', total: stats?.totalEmployees || 1 },
                ].map(item => (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-white/50">{item.label}</span>
                      <span className="text-white/40">{item.value}</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div className={`h-full ${item.color} rounded-full`} style={{ width: `${(item.value / item.total) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}