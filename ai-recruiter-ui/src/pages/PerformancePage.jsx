import { useState, useEffect } from 'react'
import AppLayout from '../components/AppLayout'
import Modal from '../components/Modal'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

export default function PerformancePage() {
  const { role } = useAuthStore()
  const [reviews, setReviews] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ employeeId: '', reviewPeriod: '', rating: 3, comments: '', goals: '', strengths: '', improvements: '' })

  const isManager = role === 'Admin' || role === 'Manager' || role === 'Recruiter'

  const fetchReviews = () => {
    setLoading(true)
    api.get('/performance').then(r => setReviews(r.data)).catch(console.error).finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchReviews()
    if (isManager) api.get('/employees').then(r => setEmployees(r.data)).catch(console.error)
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/performance', { ...form, rating: Number(form.rating), employeeId: form.employeeId })
      setShowCreate(false)
      setForm({ employeeId: '', reviewPeriod: '', rating: 3, comments: '', goals: '', strengths: '', improvements: '' })
      fetchReviews()
    } catch (err) { alert(err.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleSubmit = async (id) => {
    try { await api.put(`/performance/${id}`, { status: 'Submitted' }); fetchReviews() }
    catch { alert('Failed') }
  }

  const ratingLabel = { 1: 'Needs Improvement', 2: 'Below Average', 3: 'Meets Expectations', 4: 'Exceeds Expectations', 5: 'Outstanding' }
  const ratingColor = { 1: 'text-red-400', 2: 'text-orange-400', 3: 'text-amber-400', 4: 'text-blue-400', 5: 'text-emerald-400' }

  const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null

  return (
    <AppLayout>
      <div className="p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-white text-2xl font-bold">Performance Reviews</h1>
            <p className="text-white/40 text-sm mt-1">
              {reviews.length} reviews · {avgRating ? `Avg: ${avgRating}/5` : 'No reviews yet'}
            </p>
          </div>
          {isManager && (
            <button onClick={() => setShowCreate(true)}
              className="gradient-bg text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-violet-500/20 flex items-center gap-2">
              ➕ New Review
            </button>
          )}
        </div>

        {reviews.length > 0 && (
          <div className="glass rounded-2xl p-5 mb-6">
            <h3 className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-3">Rating Distribution</h3>
            <div className="flex gap-3">
              {[1,2,3,4,5].map(r => {
                const count = reviews.filter(rev => rev.rating === r).length
                const pct = reviews.length > 0 ? (count / reviews.length) * 100 : 0
                return (
                  <div key={r} className="flex-1 text-center">
                    <div className="h-20 flex items-end justify-center mb-1.5">
                      <div className={`w-full max-w-8 rounded-t-lg transition-all duration-1000 ${r === 5 ? 'bg-emerald-500/60' : r === 4 ? 'bg-blue-500/60' : r === 3 ? 'bg-amber-500/60' : r === 2 ? 'bg-orange-500/60' : 'bg-red-500/60'}`}
                        style={{ height: `${Math.max(pct, 5)}%` }} />
                    </div>
                    <p className="text-white text-sm font-bold">{r}★</p>
                    <p className="text-white/30 text-xs">{count}</p>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-32 rounded-2xl shimmer" />)}</div>
        ) : reviews.length === 0 ? (
          <div className="glass rounded-2xl p-16 text-center">
            <div className="text-5xl mb-3">📊</div>
            <p className="text-white/30 text-sm mb-4">No performance reviews yet</p>
            {isManager && <button onClick={() => setShowCreate(true)} className="gradient-bg text-white px-5 py-2.5 rounded-xl text-sm font-semibold">Create First Review</button>}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {reviews.map(review => (
              <div key={review.id} className="glass rounded-2xl p-5 hover:bg-white/5 transition-all border border-white/8">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-white font-semibold">{review.employeeName}</p>
                    <p className="text-white/40 text-xs">{review.reviewPeriod} · By {review.reviewerName}</p>
                  </div>
                  <div className="text-right">
                    <div className="flex">
                      {[1,2,3,4,5].map(s => <span key={s} className={`text-base ${s <= review.rating ? 'text-yellow-400' : 'text-white/15'}`}>★</span>)}
                    </div>
                    <p className={`text-xs font-medium ${ratingColor[review.rating]}`}>{ratingLabel[review.rating]}</p>
                  </div>
                </div>

                {review.comments && <p className="text-white/50 text-xs mb-2 line-clamp-2">"{review.comments}"</p>}

                <div className="grid grid-cols-3 gap-2 text-xs text-center mb-3">
                  {review.strengths && <div className="glass rounded-lg py-1.5 px-2">
                    <p className="text-white/30 mb-0.5">Strengths</p>
                    <p className="text-emerald-400 truncate">{review.strengths}</p>
                  </div>}
                  {review.improvements && <div className="glass rounded-lg py-1.5 px-2">
                    <p className="text-white/30 mb-0.5">Improve</p>
                    <p className="text-amber-400 truncate">{review.improvements}</p>
                  </div>}
                  {review.goals && <div className="glass rounded-lg py-1.5 px-2">
                    <p className="text-white/30 mb-0.5">Goals</p>
                    <p className="text-blue-400 truncate">{review.goals}</p>
                  </div>}
                </div>

                <div className="flex items-center justify-between">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${review.status === 'Submitted' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-white/10 text-white/40'}`}>
                    {review.status}
                  </span>
                  {isManager && review.status === 'Draft' && (
                    <button onClick={() => handleSubmit(review.id)}
                      className="text-xs px-3 py-1 rounded-lg bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 transition-colors">
                      Submit
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {showCreate && (
          <Modal title="New Performance Review" onClose={() => setShowCreate(false)} size="lg">
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Employee</label>
                  <select required value={form.employeeId} onChange={e => setForm(f => ({ ...f, employeeId: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
                    <option value="">Select...</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Review Period</label>
                  <input type="text" placeholder="e.g. Q2 2026" required value={form.reviewPeriod} onChange={e => setForm(f => ({ ...f, reviewPeriod: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500 transition-all" />
                </div>
              </div>

              <div>
                <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-2">Rating</label>
                <div className="flex gap-2">
                  {[1,2,3,4,5].map(r => (
                    <button key={r} type="button" onClick={() => setForm(f => ({ ...f, rating: r }))}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all border ${form.rating === r ? 'gradient-bg text-white border-transparent shadow-lg shadow-violet-500/20' : 'glass border-white/10 text-white/40 hover:text-white/70'}`}>
                      {r}★
                    </button>
                  ))}
                </div>
                <p className={`text-xs mt-1 ${ratingColor[form.rating]}`}>{ratingLabel[form.rating]}</p>
              </div>

              {[
                { key: 'comments', label: 'Overall Comments', placeholder: 'Performance summary...' },
                { key: 'strengths', label: 'Key Strengths', placeholder: 'What they do well...' },
                { key: 'improvements', label: 'Areas for Improvement', placeholder: 'What to work on...' },
                { key: 'goals', label: 'Goals for Next Period', placeholder: 'Target objectives...' },
              ].map(field => (
                <div key={field.key}>
                  <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">{field.label}</label>
                  <textarea rows={2} placeholder={field.placeholder} value={form[field.key]} onChange={e => setForm(f => ({ ...f, [field.key]: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500 transition-all resize-none" />
                </div>
              ))}

              <div className="flex gap-3">
                <button type="button" onClick={() => setShowCreate(false)}
                  className="flex-1 glass border border-white/15 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-white/8 transition-all">Cancel</button>
                <button type="submit" disabled={saving}
                  className="flex-1 gradient-bg text-white py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition-all disabled:opacity-50 shadow-lg shadow-violet-500/20">
                  {saving ? 'Saving...' : 'Create Review'}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </AppLayout>
  )
}