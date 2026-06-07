import { useState, useEffect } from 'react'
import AppLayout from '../components/AppLayout'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'
import Modal from '../components/Modal'

import { useHrmsRealtime } from '../hooks/useHrmsRealtime'

export default function AttendancePage() {
  const { role } = useAuthStore()
  const [records, setRecords] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedEmpId, setSelectedEmpId] = useState('')
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())

  const isAdmin = role === 'Admin' || role === 'Manager'

  const fetchRecords = () => {
    setLoading(true)
    const params = new URLSearchParams({ month, year })
    if (selectedEmpId) params.append('employeeId', selectedEmpId)
    api.get(`/attendance?${params}`).then(r => setRecords(r.data)).catch(console.error).finally(() => setLoading(false))
  }

  useEffect(() => {
    if (isAdmin) api.get('/employees').then(r => setEmployees(r.data)).catch(console.error)
    fetchRecords()
  }, [month, year, selectedEmpId])

  useHrmsRealtime((action) => {
    if (action.startsWith('attendance_')) {
      fetchRecords()
    }
  })

  const monthDays = new Date(year, month, 0).getDate()

  const statusColor = { Present: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30', Absent: 'bg-red-500/15 text-red-400 border-red-500/20', WFH: 'bg-blue-500/15 text-blue-400 border-blue-500/20', HalfDay: 'bg-amber-500/15 text-amber-400 border-amber-500/20' }
  const statusDot = { Present: 'bg-emerald-400', Absent: 'bg-red-400', WFH: 'bg-blue-400', HalfDay: 'bg-amber-400' }

  const totalPresent = records.filter(r => r.status === 'Present' || r.status === 'WFH').length
  const totalAbsent = records.filter(r => r.status === 'Absent').length
  const totalHours = records.reduce((s, r) => s + (r.hoursWorked || 0), 0)

  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

  return (
    <AppLayout>
      <div className="p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-white text-2xl font-bold">Attendance Tracker</h1>
            <p className="text-white/40 text-sm mt-1">{monthNames[month-1]} {year}</p>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin && (
              <select value={selectedEmpId} onChange={e => setSelectedEmpId(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
                <option value="">All Employees</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            )}
            <select value={month} onChange={e => setMonth(Number(e.target.value))}
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
              {monthNames.map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
            </select>
            <select value={year} onChange={e => setYear(Number(e.target.value))}
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
              {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <div className="glass rounded-2xl p-4 bg-gradient-to-br from-emerald-500/15 to-transparent">
            <p className="text-4xl font-bold text-white">{totalPresent}</p>
            <p className="text-white/40 text-xs mt-1">Days Present</p>
          </div>
          <div className="glass rounded-2xl p-4 bg-gradient-to-br from-red-500/15 to-transparent">
            <p className="text-4xl font-bold text-white">{totalAbsent}</p>
            <p className="text-white/40 text-xs mt-1">Days Absent</p>
          </div>
          <div className="glass rounded-2xl p-4 bg-gradient-to-br from-blue-500/15 to-transparent">
            <p className="text-4xl font-bold text-white">{records.filter(r => r.status === 'WFH').length}</p>
            <p className="text-white/40 text-xs mt-1">WFH Days</p>
          </div>
          <div className="glass rounded-2xl p-4 bg-gradient-to-br from-violet-500/15 to-transparent">
            <p className="text-4xl font-bold text-white">{totalHours.toFixed(0)}</p>
            <p className="text-white/40 text-xs mt-1">Total Hours</p>
          </div>
        </div>

        <div className="glass rounded-2xl p-6 mb-6">
          <h3 className="text-white font-semibold mb-4">Monthly Calendar</h3>
          {loading ? (
            <div className="grid grid-cols-7 gap-2">{Array.from({ length: 35 }).map((_, i) => <div key={i} className="h-12 rounded-lg shimmer" />)}</div>
          ) : (
            <div className="grid grid-cols-7 gap-2">
              {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
                <div key={d} className="text-center text-white/30 text-xs font-semibold py-1">{d}</div>
              ))}
              {Array.from({ length: new Date(year, month - 1, 1).getDay() }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: monthDays }).map((_, i) => {
                const day = i + 1
                const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`
                const record = records.find(r => r.date?.startsWith(dateStr))
                const isToday = new Date().toISOString().startsWith(dateStr)
                const isWeekend = [0, 6].includes(new Date(year, month - 1, day).getDay())
                return (
                  <div key={day}
                    className={`h-12 rounded-lg flex flex-col items-center justify-center text-xs transition-all
                      ${isToday ? 'ring-2 ring-violet-500' : ''}
                      ${record ? `${statusColor[record.status] || ''} border` : isWeekend ? 'bg-white/3' : 'bg-white/5'}
                    `}
                  >
                    <span className={`font-semibold ${isToday ? 'text-violet-400' : record ? '' : 'text-white/30'}`}>{day}</span>
                    {record && <div className={`w-1.5 h-1.5 rounded-full mt-0.5 ${statusDot[record.status] || 'bg-white/30'}`} />}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="glass rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/8 flex items-center justify-between">
            <h3 className="text-white font-semibold">Attendance Log</h3>
            <p className="text-white/30 text-xs">{records.length} records</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/8">
                  {['Date', 'Status', 'Check In', 'Check Out', 'Hours'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-white/40 text-xs font-semibold uppercase tracking-wider">{h}</th>
                  ))}
                  {isAdmin && <th className="px-5 py-3 text-left text-white/40 text-xs font-semibold uppercase tracking-wider">Employee</th>}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [1,2,3].map(i => (
                    <tr key={i} className="border-b border-white/5">
                      {Array.from({ length: isAdmin ? 6 : 5 }).map((_, j) => (
                        <td key={j} className="px-5 py-4"><div className="h-4 rounded shimmer" /></td>
                      ))}
                    </tr>
                  ))
                ) : records.length === 0 ? (
                  <tr><td colSpan={isAdmin ? 6 : 5} className="py-16 text-center">
                    <div className="text-5xl mb-3">📅</div>
                    <p className="text-white/30 text-sm">No attendance records for this period</p>
                  </td></tr>
                ) : records.map(r => (
                  <tr key={r.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                    <td className="px-5 py-4 text-white/70">{new Date(r.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</td>
                    <td className="px-5 py-4">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium border ${statusColor[r.status] || 'bg-white/10 text-white/40'}`}>{r.status}</span>
                    </td>
                    <td className="px-5 py-4 text-white/60">{r.checkIn ? new Date(r.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                    <td className="px-5 py-4 text-white/60">{r.checkOut ? new Date(r.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                    <td className="px-5 py-4 text-white/60">{r.hoursWorked ? `${r.hoursWorked.toFixed(1)}h` : '—'}</td>
                    {isAdmin && <td className="px-5 py-4 text-white/60 text-xs">{r.userId}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}