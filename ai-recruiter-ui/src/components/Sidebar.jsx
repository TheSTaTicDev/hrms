import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

const NAV_BY_ROLE = {
  Admin: [
    { path: '/admin', label: 'Dashboard', icon: '⊞' },
    { path: '/employees', label: 'Employees', icon: '👥' },
    { path: '/departments', label: 'Departments', icon: '🏢' },
    { path: '/attendance', label: 'Attendance', icon: '📅' },
    { path: '/leave', label: 'Leave', icon: '🌴' },
    { path: '/payroll', label: 'Payroll', icon: '💰' },
    { path: '/performance', label: 'Performance', icon: '📊' },
    { path: '/jobs', label: 'Job Board', icon: '💼' },
    { path: '/dashboard', label: 'AI Recruiter', icon: '🤖' },
  ],
  Manager: [
    { path: '/manager', label: 'Dashboard', icon: '⊞' },
    { path: '/employees', label: 'My Team', icon: '👥' },
    { path: '/attendance', label: 'Attendance', icon: '📅' },
    { path: '/leave', label: 'Leave Approvals', icon: '🌴' },
    { path: '/payroll', label: 'Payroll', icon: '💰' },
    { path: '/performance', label: 'Performance', icon: '📊' },
    { path: '/jobs', label: 'Job Board', icon: '💼' },
  ],
  Recruiter: [
    { path: '/dashboard', label: 'AI Recruiter', icon: '🤖' },
    { path: '/jobs', label: 'Job Board', icon: '💼' },
    { path: '/leave', label: 'Leave', icon: '🌴' },
    { path: '/performance', label: 'Performance', icon: '📊' },
    { path: '/screening', label: 'AI Interview', icon: '🎙️' },
  ],
  Employee: [
    { path: '/employee', label: 'My Dashboard', icon: '⊞' },
    { path: '/my-attendance', label: 'Attendance', icon: '📅' },
    { path: '/my-leave', label: 'My Leave', icon: '🌴' },
    { path: '/my-payroll', label: 'My Payslips', icon: '💰' },
    { path: '/my-performance', label: 'My Reviews', icon: '📊' },
  ],
}

export default function Sidebar({ collapsed, setCollapsed }) {
  const { role, name, email, designation, clearAuth } = useAuthStore()
  const nav = useNavigate()
  const loc = useLocation()

  const navItems = NAV_BY_ROLE[role] || NAV_BY_ROLE['Employee']
  const initials = (name || 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  const roleColors = {
    Admin: 'from-violet-600 to-purple-700',
    Manager: 'from-blue-600 to-indigo-700',
    Recruiter: 'from-emerald-600 to-teal-700',
    Employee: 'from-orange-500 to-amber-600',
  }
  const roleColor = roleColors[role] || roleColors.Employee

  return (
    <aside className={`fixed top-0 left-0 h-screen z-40 flex flex-col transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'}`}
      style={{ background: 'rgba(10,10,20,0.95)', borderRight: '1px solid rgba(255,255,255,0.07)', backdropFilter: 'blur(20px)' }}>
      
      <div className="flex items-center justify-between px-4 py-5 border-b border-white/8">
        {!collapsed && (
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${roleColor} flex items-center justify-center text-white text-sm font-bold shadow-lg`}>
              H
            </div>
            <div>
              <p className="text-white font-bold text-sm leading-tight">NexaHRMS</p>
              <p className="text-white/30 text-[10px]">AI-Powered</p>
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(c => !c)}
          className="text-white/30 hover:text-white/80 transition-colors p-1 rounded-lg hover:bg-white/5"
        >
          {collapsed ? '→' : '←'}
        </button>
      </div>

      <nav className="flex-1 py-4 px-2 space-y-0.5 overflow-y-auto">
        {navItems.map(item => {
          const active = loc.pathname === item.path
          return (
            <button
              key={item.path}
              onClick={() => nav(item.path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                active
                  ? `bg-gradient-to-r ${roleColor} text-white font-semibold shadow-lg`
                  : 'text-white/40 hover:text-white/80 hover:bg-white/5'
              }`}
              title={collapsed ? item.label : ''}
            >
              <span className="text-base w-5 text-center flex-shrink-0">{item.icon}</span>
              {!collapsed && <span className="truncate">{item.label}</span>}
              {!collapsed && active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white/60" />}
            </button>
          )
        })}
      </nav>

      <div className="border-t border-white/8 p-3">
        <div className={`flex items-center gap-3 rounded-xl p-2.5 ${collapsed ? 'justify-center' : ''}`}>
          <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${roleColor} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
            {initials}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-semibold truncate">{name || 'User'}</p>
              <p className="text-white/30 text-[10px] truncate">{designation || role}</p>
            </div>
          )}
        </div>
        <button
          onClick={() => { clearAuth(); nav('/login') }}
          className={`w-full mt-1 flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-all ${collapsed ? 'justify-center' : ''}`}
          title="Sign out"
        >
          <span>↪</span>
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  )
}