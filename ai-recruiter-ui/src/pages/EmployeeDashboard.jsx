import { useState, useEffect } from 'react'
import AppLayout from '../components/AppLayout'
import StatCard from '../components/StatCard'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'
import { useHrmsRealtime } from '../hooks/useHrmsRealtime'

export default function EmployeeDashboard() {
  const { name, designation } = useAuthStore()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [checkingIn, setCheckingIn] = useState(false)
  const [checkingOut, setCheckingOut] = useState(false)

  const fetchStats = () => {
    setLoading(true)
    api.get('/dashboard').then(r => setStats(r.data)).catch(console.error).finally(() => setLoading(false))
  }

  useEffect(() => { fetchStats() }, [])

  useHrmsRealtime((action) => {
    fetchStats()
  })

  const handleCheckIn = async () => {
    setCheckingIn(true)
    try {
      await api.post('/attendance/checkin', { status: 'Present' })
      fetchStats()
    } catch (err) {
      alert(err.response?.data?.message || 'Check-in failed')
    } finally { setCheckingIn(false) }
  }

  const handleCheckOut = async () => {
    setCheckingOut(true)
    try {
      await api.post('/attendance/checkout', {})
      fetchStats()
    } catch (err) {
      alert(err.response?.data?.message || 'Check-out failed')
    } finally { setCheckingOut(false) }
  }

  const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const dateNow = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <AppLayout>
      <div className="p-8">
        <div className="mb-8 slide-up">
          <p className="text-white/30 text-sm mb-1">Employee Portal 🌟</p>
          <h1 className="text-white text-3xl font-bold">{name || 'Employee'}</h1>
          <p className="text-white/40 text-sm mt-1">{designation || 'Team Member'} · {dateNow}</p>
        </div>

        <div className="glass rounded-2xl p-6 mb-6 bg-gradient-to-br from-violet-500/10 to-blue-500/5 border border-violet-500/15">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-white font-semibold text-lg mb-1">Today's Attendance</h3>
              <p className="text-white/40 text-sm">{dateNow} · {timeNow}</p>
              {stats && (
                <div className="flex items-center gap-4 mt-2">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${stats.todayCheckedIn ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-white/40'}`}>
                    {stats.todayCheckedIn ? '✓ Checked In' : '○ Not Checked In'}
                  </span>
                  {stats.todayCheckedIn && (
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${stats.todayCheckedOut ? 'bg-blue-500/20 text-blue-400' : 'bg-amber-500/20 text-amber-400'}`}>
                      {stats.todayCheckedOut ? '✓ Checked Out' : '● In Office'}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleCheckIn}
                disabled={checkingIn || stats?.todayCheckedIn}
                className="px-6 py-3 rounded-xl text-sm font-semibold gradient-bg text-white hover:opacity-90 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-violet-500/20"
              >
                {checkingIn ? '...' : '📥 Check In'}
              </button>
              <button
                onClick={handleCheckOut}
                disabled={checkingOut || !stats?.todayCheckedIn || stats?.todayCheckedOut}
                className="px-6 py-3 rounded-xl text-sm font-semibold glass border border-white/15 text-white hover:bg-white/8 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {checkingOut ? '...' : '📤 Check Out'}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
          <StatCard icon="📅" label="Days Present (Month)" value={loading ? '...' : stats?.monthAttendance} color="from-emerald-500/20" />
          <StatCard icon="⏳" label="Pending Leaves" value={loading ? '...' : stats?.pendingLeaves} color="from-amber-500/20" />
          <StatCard icon="✅" label="Approved Leaves" value={loading ? '...' : stats?.approvedLeaves} color="from-blue-500/20" />
          <StatCard icon="💰" label="Latest Net Salary" value={loading ? '...' : `₹${stats?.latestNetSalary?.toLocaleString()}`} color="from-violet-500/20" />
          <StatCard icon="📊" label="Performance Reviews" value={loading ? '...' : stats?.myReviews} color="from-pink-500/20" />
          <StatCard icon="⭐" label="Avg My Rating" value={loading ? '...' : stats?.avgPerformanceRating} sub="/ 5.0" color="from-yellow-500/20" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass rounded-2xl p-6">
            <h3 className="text-white font-semibold mb-5">My Profile</h3>
            <div className="space-y-3">
              {[
                { label: 'Employee Code', value: stats?.employeeCode },
                { label: 'Designation', value: stats?.designation },
                { label: 'Join Date', value: stats?.joinDate ? new Date(stats.joinDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '—' },
                { label: 'Status', value: stats?.employmentStatus },
              ].map(item => (
                <div key={item.label} className="flex justify-between items-center py-2.5 border-b border-white/5 last:border-0">
                  <span className="text-white/40 text-sm">{item.label}</span>
                  <span className="text-white text-sm font-medium">{item.value || '—'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass rounded-2xl p-6">
            <h3 className="text-white font-semibold mb-5">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Request Leave', icon: '🌴', path: '/my-leave' },
                { label: 'View Payslips', icon: '💰', path: '/my-payroll' },
                { label: 'My Reviews', icon: '📊', path: '/my-performance' },
                { label: 'AI Interview', icon: '🎙️', path: '/screening' },
              ].map(a => (
                <button key={a.path} onClick={() => window.location.href = a.path}
                  className="glass rounded-xl p-4 text-center hover:bg-white/8 active:scale-95 transition-all border border-white/10 hover:border-violet-500/30">
                  <span className="text-2xl block mb-2">{a.icon}</span>
                  <span className="text-white/60 text-xs font-medium">{a.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}