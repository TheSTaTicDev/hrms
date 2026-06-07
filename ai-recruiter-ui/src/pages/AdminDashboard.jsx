import { useState, useEffect } from 'react'
import AppLayout from '../components/AppLayout'
import StatCard from '../components/StatCard'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

import { useHrmsRealtime } from '../hooks/useHrmsRealtime'

export default function AdminDashboard() {
  const { name } = useAuthStore()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchStats = () => {
    api.get('/dashboard').then(r => setStats(r.data)).catch(console.error).finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchStats()
  }, [])

  useHrmsRealtime(() => {
    fetchStats()
  })

  const monthName = new Date().toLocaleString('default', { month: 'long', year: 'numeric' })

  return (
    <AppLayout>
      <div className="p-8">
        <div className="mb-8 slide-up">
          <p className="text-white/30 text-sm mb-1">Welcome back 👋</p>
          <h1 className="text-white text-3xl font-bold">{name || 'Admin'}</h1>
          <p className="text-white/40 text-sm mt-1">Management Admin · {monthName}</p>
        </div>

        <div className="fixed inset-0 pointer-events-none -z-0">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-violet-600/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-600/5 rounded-full blur-3xl" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon="👥" label="Total Employees" value={loading ? '...' : stats?.totalEmployees} color="from-violet-500/20" />
          <StatCard icon="🌴" label="On Leave" value={loading ? '...' : stats?.onLeave} color="from-amber-500/20" />
          <StatCard icon="🏢" label="Departments" value={loading ? '...' : stats?.totalDepts} color="from-blue-500/20" />
          <StatCard icon="💼" label="Open Jobs" value={loading ? '...' : stats?.openJobs} color="from-emerald-500/20" />
          <StatCard icon="⏳" label="Pending Leaves" value={loading ? '...' : stats?.pendingLeaves} color="from-orange-500/20" />
          <StatCard icon="📄" label="Resumes" value={loading ? '...' : stats?.totalResumes} color="from-pink-500/20" />
          <StatCard icon="🎙️" label="AI Interviews" value={loading ? '...' : stats?.totalInterviews} color="from-cyan-500/20" />
          <StatCard icon="✅" label="Today Present" value={loading ? '...' : stats?.todayAttendance} color="from-teal-500/20" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <div className="glass rounded-2xl p-5 bg-gradient-to-br from-indigo-500/15 to-transparent">
            <p className="text-white/40 text-xs font-semibold uppercase tracking-wider mb-2">Total Payroll This Month</p>
            <p className="text-white text-3xl font-bold">
              ₹{loading ? '...' : stats?.totalPayrollThisMonth?.toLocaleString(undefined, { minimumFractionDigits: 0 })}
            </p>
            <p className="text-white/30 text-xs mt-1">{stats?.processedPayroll || 0} payslips processed</p>
          </div>
          <div className="glass rounded-2xl p-5 bg-gradient-to-br from-yellow-500/15 to-transparent">
            <p className="text-white/40 text-xs font-semibold uppercase tracking-wider mb-2">Avg Performance Rating</p>
            <div className="flex items-end gap-2">
              <p className="text-white text-3xl font-bold">{loading ? '...' : stats?.avgPerformanceRating}</p>
              <p className="text-white/30 text-sm mb-1">/ 5.0</p>
            </div>
            <div className="flex gap-1 mt-2">
              {[1, 2, 3, 4, 5].map(star => (
                <span key={star} className={`text-base ${star <= Math.round(stats?.avgPerformanceRating || 0) ? 'text-yellow-400' : 'text-white/15'}`}>★</span>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-white font-semibold">Recent Employees</h3>
              <button onClick={() => window.location.href = '/employees'} className="text-violet-400 text-xs hover:text-violet-300 transition-colors">View all →</button>
            </div>
            {loading ? (
              <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="h-10 rounded-xl shimmer" />)}</div>
            ) : (
              <div className="space-y-2">
                {(stats?.recentEmployees || []).map((emp, i) => (
                  <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 transition-colors">
                    <div className="w-8 h-8 rounded-full gradient-bg flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                      {emp.name?.[0] || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium truncate">{emp.name}</p>
                      <p className="text-white/30 text-xs truncate">{emp.designation}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${emp.employmentStatus === 'Active' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>
                      {emp.employmentStatus}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass rounded-2xl p-6">
            <h3 className="text-white font-semibold mb-5">Department Headcount</h3>
            {loading ? (
              <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="h-8 rounded shimmer" />)}</div>
            ) : (
              <div className="space-y-3">
                {(stats?.deptStats || []).map((dept, i) => {
                  const maxCount = Math.max(...(stats?.deptStats || []).map(d => d.count), 1)
                  const pct = (dept.count / maxCount) * 100
                  return (
                    <div key={i}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-white/60">{dept.name}</span>
                        <span className="text-white/40">{dept.count} employees</span>
                      </div>
                      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full gradient-bg rounded-full transition-all duration-1000" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 glass rounded-2xl p-6">
          <h3 className="text-white font-semibold mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Add Employee', icon: '➕', path: '/employees' },
              { label: 'Process Payroll', icon: '💰', path: '/payroll' },
              { label: 'Review Leaves', icon: '🌴', path: '/leave' },
              { label: 'AI Recruiting', icon: '🤖', path: '/dashboard' },
            ].map(action => (
              <button key={action.path} onClick={() => window.location.href = action.path}
                className="glass rounded-xl p-4 text-center hover:bg-white/8 active:scale-95 transition-all border border-white/10 hover:border-violet-500/30">
                <span className="text-2xl block mb-2">{action.icon}</span>
                <span className="text-white/60 text-xs font-medium">{action.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}