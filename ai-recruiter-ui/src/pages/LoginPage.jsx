import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@hrms.com', pass: 'admin123', badge: '🛡️', color: 'from-violet-600/20 to-violet-700/10', role: 'Admin' },
  { label: 'Senior Manager', email: 'manager@hrms.com', pass: 'manager123', badge: '👔', color: 'from-blue-600/20 to-blue-700/10', role: 'Manager' },
  { label: 'HR Recruiter', email: 'recruiter@hrms.com', pass: 'recruiter123', badge: '📋', color: 'from-emerald-600/20 to-emerald-700/10', role: 'Recruiter' },
  { label: 'Employee', email: 'employee@hrms.com', pass: 'employee123', badge: '👤', color: 'from-orange-600/20 to-orange-700/10', role: 'Employee' },
  { label: 'AI Interview', email: 'candidate@test.com', pass: 'pass123', badge: '🎙️', color: 'from-pink-600/20 to-pink-700/10', role: 'Candidate' },
]

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { setAuth } = useAuthStore()
  const nav = useNavigate()

  const doLogin = async (emailVal, passVal) => {
    if (!emailVal || !passVal) { setError('Please enter email and password'); return }
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', { email: emailVal, password: passVal })
      setAuth(data.token, data.role, data.userId, {
        name: data.name,
        email: data.email,
        employeeId: data.employeeId,
        designation: data.designation
      })
      // Role-based navigation
      if (data.role === 'Admin') nav('/admin')
      else if (data.role === 'Manager') nav('/manager')
      else if (data.role === 'Employee') nav('/employee')
      else if (data.role === 'Candidate') nav('/screening')  // original interview flow
      else nav('/dashboard') // Recruiter
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid credentials')
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = async (e) => {
    e?.preventDefault()
    await doLogin(email, password)
  }

  const loginAsDemo = (e, demoEmail, demoPass) => {
    e.preventDefault()
    setEmail(demoEmail)
    setPassword(demoPass)
    doLogin(demoEmail, demoPass)
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-emerald-600/8 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md px-4 slide-up">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl gradient-bg mb-4 shadow-lg shadow-violet-500/30">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold gradient-text">H   R   M   S</h1>
          <p className="text-white/40 text-sm mt-1">AI-Powered Human Resource Management</p>
        </div>

        <div className="glass rounded-2xl p-8 shadow-2xl shadow-black/50">
          <h2 className="text-xl font-semibold text-white mb-6">Sign in to your portal</h2>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-white/50 uppercase tracking-wider mb-1.5">Email address</label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500 focus:bg-white/8 transition-all"
                autoComplete="email"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-white/50 uppercase tracking-wider mb-1.5">Password</label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500 focus:bg-white/8 transition-all"
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </div>
            )}

            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              className="w-full gradient-bg text-white py-3 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-98 transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Signing in...
                </>
              ) : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-white/8">
            <p className="text-xs text-white/30 text-center mb-3">One-click demo login</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map(d => (
                <button
                  key={d.label}
                  id={`demo-${d.role.toLowerCase()}`}
                  onClick={e => loginAsDemo(e, d.email, d.pass)}
                  disabled={loading}
                  className={`bg-gradient-to-br ${d.color} border border-white/10 rounded-lg px-3 py-2.5 text-xs text-white/60 hover:text-white hover:border-white/25 transition-all text-center disabled:opacity-40 flex items-center gap-2`}
                >
                  <span className="text-base">{d.badge}</span>
                  <div className="text-left">
                    <p className="font-semibold leading-tight">{d.label}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}