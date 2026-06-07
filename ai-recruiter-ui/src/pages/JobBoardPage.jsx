import { useState, useEffect } from 'react'
import AppLayout from '../components/AppLayout'
import Modal from '../components/Modal'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

export default function JobBoardPage() {
  const { role } = useAuthStore()
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [selectedJob, setSelectedJob] = useState(null)
  const [applicants, setApplicants] = useState([])
  const [loadingApplicants, setLoadingApplicants] = useState(false)
  const [saving, setSaving] = useState(false)
  const [filterStatus, setFilterStatus] = useState('Open')
  const [form, setForm] = useState({
    title: '', department: '', description: '', requiredSkills: '',
    requiredExperience: 0, location: '', employmentType: 'Full-time', salaryMin: '', salaryMax: ''
  })

  const isHR = role === 'Admin' || role === 'Recruiter' || role === 'Manager'

  const fetchJobs = () => {
    setLoading(true)
    api.get(`/jobs?status=${filterStatus}`).then(r => setJobs(r.data)).catch(console.error).finally(() => setLoading(false))
  }

  useEffect(() => { fetchJobs() }, [filterStatus])

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/jobs', { ...form, requiredExperience: Number(form.requiredExperience), salaryMin: form.salaryMin || null, salaryMax: form.salaryMax || null })
      setShowCreate(false)
      setForm({ title: '', department: '', description: '', requiredSkills: '', requiredExperience: 0, location: '', employmentType: 'Full-time', salaryMin: '', salaryMax: '' })
      fetchJobs()
    } catch (err) { alert(err.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const openApplicants = async (job) => {
    setSelectedJob(job)
    setLoadingApplicants(true)
    try {
      const res = await api.get(`/jobs/${job.id}/applicants`)
      setApplicants(res.data)
    } catch { setApplicants([]) }
    finally { setLoadingApplicants(false) }
  }

  const closeJob = async (id) => {
    if (!confirm('Close this job posting?')) return
    try { await api.put(`/jobs/${id}`, { status: 'Closed' }); fetchJobs() } catch { alert('Failed') }
  }

  const scoreColor = (score) => {
    if (score >= 80) return 'text-emerald-400 bg-emerald-500/15'
    if (score >= 60) return 'text-blue-400 bg-blue-500/15'
    if (score >= 40) return 'text-amber-400 bg-amber-500/15'
    return 'text-red-400 bg-red-500/15'
  }

  const scoreBar = (score) => {
    if (score >= 80) return 'bg-emerald-500'
    if (score >= 60) return 'bg-blue-500'
    if (score >= 40) return 'bg-amber-500'
    return 'bg-red-500'
  }

  return (
    <AppLayout>
      <div className="p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-white text-2xl font-bold">Job Board</h1>
            <p className="text-white/40 text-sm mt-1">{jobs.length} {filterStatus.toLowerCase()} positions</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex gap-1 glass rounded-xl p-1">
              {['Open', 'Closed', 'Draft'].map(s => (
                <button key={s} onClick={() => setFilterStatus(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${filterStatus === s ? 'gradient-bg text-white' : 'text-white/40 hover:text-white/70'}`}>{s}</button>
              ))}
            </div>
            {isHR && (
              <button onClick={() => setShowCreate(true)}
                className="gradient-bg text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-violet-500/20 flex items-center gap-2">
                ➕ Post Job
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{[1,2,3,4].map(i => <div key={i} className="h-52 rounded-2xl shimmer" />)}</div>
        ) : jobs.length === 0 ? (
          <div className="glass rounded-2xl p-16 text-center">
            <div className="text-5xl mb-3">💼</div>
            <p className="text-white/30 text-sm mb-4">No {filterStatus.toLowerCase()} job postings</p>
            {isHR && <button onClick={() => setShowCreate(true)} className="gradient-bg text-white px-5 py-2.5 rounded-xl text-sm font-semibold">Post First Job</button>}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {jobs.map(job => (
              <div key={job.id} className="glass rounded-2xl p-5 hover:bg-white/5 transition-all border border-white/8 hover:border-violet-500/20">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0 mr-3">
                    <h3 className="text-white font-semibold truncate">{job.title}</h3>
                    <p className="text-white/40 text-xs mt-0.5">{job.department} · {job.location}</p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-semibold flex-shrink-0 ${job.status === 'Open' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-white/10 text-white/30'}`}>
                    {job.status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 mb-3">
                  <span className="text-xs px-2 py-0.5 rounded-lg glass text-white/50">{job.employmentType}</span>
                  <span className="text-xs px-2 py-0.5 rounded-lg glass text-white/50">{job.requiredExperience}+ yrs exp</span>
                  {job.salaryMin && <span className="text-xs px-2 py-0.5 rounded-lg glass text-emerald-400">${Number(job.salaryMin).toLocaleString()} - ${Number(job.salaryMax).toLocaleString()}</span>}
                </div>

                {job.requiredSkills && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {job.requiredSkills.split(',').slice(0, 4).map(s => (
                      <span key={s} className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300">{s.trim()}</span>
                    ))}
                  </div>
                )}

                <p className="text-white/30 text-xs line-clamp-2 mb-3">{job.description}</p>

                <div className="flex items-center justify-between border-t border-white/8 pt-3">
                  <div className="text-white/30 text-xs">
                    {job.applicationCount > 0 ? `${job.applicationCount} applicants` : 'No applicants yet'} · By {job.createdByName}
                  </div>
                  <div className="flex gap-2">
                    {isHR && (
                      <button onClick={() => openApplicants(job)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-violet-500/15 text-violet-400 hover:bg-violet-500/25 transition-colors">
                        🤖 AI Score
                      </button>
                    )}
                    {isHR && job.status === 'Open' && (
                      <button onClick={() => closeJob(job.id)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-white/5 text-white/30 hover:bg-white/10 transition-colors">
                        Close
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {selectedJob && (
          <Modal title={`AI-Scored Applicants · ${selectedJob.title}`} onClose={() => { setSelectedJob(null); setApplicants([]) }} size="xl">
            <div className="mb-4 p-3 rounded-xl bg-violet-500/10 border border-violet-500/20">
              <p className="text-violet-300 text-xs">🤖 <strong>AI Auto-Screening</strong> — Scores are calculated by matching resume skills, experience, and education against job requirements. No human intervention required.</p>
            </div>
            {loadingApplicants ? (
              <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 rounded-xl shimmer" />)}</div>
            ) : applicants.length === 0 ? (
              <div className="text-center py-10">
                <div className="text-4xl mb-2">📭</div>
                <p className="text-white/30 text-sm">No resumes uploaded yet. Ask HR to upload candidate resumes.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {applicants.map((app, i) => (
                  <div key={app.id} className={`glass rounded-xl p-4 border ${i === 0 ? 'border-emerald-500/25' : i === 1 ? 'border-blue-500/20' : 'border-white/8'}`}>
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full gradient-bg flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {i + 1}
                        </div>
                        <div>
                          <p className="text-white font-semibold text-sm">{app.name || 'Unknown'}</p>
                          <p className="text-white/40 text-xs">{app.email} · {app.years_experience} yrs exp</p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className={`text-lg font-bold px-3 py-1 rounded-xl ${scoreColor(app.aiScore)}`}>
                          {app.aiScore}%
                        </span>
                        <p className="text-white/30 text-[10px] mt-1">AI Match Score</p>
                      </div>
                    </div>
                    <div className="mb-2">
                      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-1000 ${scoreBar(app.aiScore)}`} style={{ width: `${app.aiScore}%` }} />
                      </div>
                    </div>
                    {app.matchedSkills?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {app.matchedSkills.map(s => (
                          <span key={s} className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">✓ {s}</span>
                        ))}
                      </div>
                    )}
                    {app.red_flags?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {app.red_flags.map(f => (
                          <span key={f} className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/15 text-red-400">⚠ {f}</span>
                        ))}
                      </div>
                    )}
                    {app.summary && <p className="text-white/30 text-xs mt-2 line-clamp-1">{app.summary}</p>}
                  </div>
                ))}
              </div>
            )}
          </Modal>
        )}

        {showCreate && (
          <Modal title="Post New Job" onClose={() => setShowCreate(false)} size="lg">
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: 'title', label: 'Job Title', required: true },
                  { key: 'department', label: 'Department', required: true },
                  { key: 'location', label: 'Location' },
                  { key: 'requiredExperience', label: 'Min Experience (yrs)', type: 'number' },
                  { key: 'salaryMin', label: 'Salary Min ($)', type: 'number' },
                  { key: 'salaryMax', label: 'Salary Max ($)', type: 'number' },
                ].map(f => (
                  <div key={f.key}>
                    <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">{f.label}</label>
                    <input type={f.type || 'text'} required={f.required} value={form[f.key]}
                      onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500 transition-all" />
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Employment Type</label>
                <select value={form.employmentType} onChange={e => setForm(p => ({ ...p, employmentType: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
                  {['Full-time', 'Part-time', 'Contract', 'Internship'].map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Required Skills (comma-separated)</label>
                <input type="text" placeholder="React, Python, SQL, Docker..." value={form.requiredSkills}
                  onChange={e => setForm(p => ({ ...p, requiredSkills: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500 transition-all" />
                <p className="text-white/25 text-xs mt-1">Used for AI resume matching</p>
              </div>
              <div>
                <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Job Description</label>
                <textarea rows={3} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500 transition-all resize-none" />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowCreate(false)}
                  className="flex-1 glass border border-white/15 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-white/8 transition-all">Cancel</button>
                <button type="submit" disabled={saving}
                  className="flex-1 gradient-bg text-white py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition-all disabled:opacity-50 shadow-lg shadow-violet-500/20">
                  {saving ? 'Posting...' : 'Post Job'}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </AppLayout>
  )
}