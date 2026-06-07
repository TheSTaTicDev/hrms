import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import ResumeCard from '../components/ResumeCard'
import InterviewCard from '../components/InterviewCard'
import StatCard from '../components/StatCard'
import AppLayout from '../components/AppLayout'
import { useAuthStore } from '../store/authStore'

export default function RecruiterDashboard() {
  const [resumes, setResumes] = useState([])
  const [interviews, setInterviews] = useState([])
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(true)
  const [uploadProgress, setUploadProgress] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [activeTab, setActiveTab] = useState('resumes')
  const fileRef = useRef()
  const { role } = useAuthStore()

  useEffect(() => {
    fetchAll()
  }, [])

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [resumeRes, interviewRes] = await Promise.all([
        api.get('/resumes'),
        api.get('/candidate/interviews'),
      ])
      setResumes(resumeRes.data)
      setInterviews(interviewRes.data)
    } catch (err) {
      console.error('Failed to load data:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    setUploadError('')
    setUploadProgress('Reading file...')
    const fd = new FormData()
    fd.append('file', file)
    try {
      setUploadProgress('Extracting with AI...')
      const { data } = await api.post('/resumes/upload', fd)
      setResumes(prev => [data, ...prev])
      setUploadProgress('')
      setActiveTab('resumes')
    } catch (err) {
      const msg = err.response?.data?.message || err.message
      setUploadError(msg)
      alert('Upload failed: ' + msg)
    } finally {
      setUploading(false)
      setUploadProgress('')
      fileRef.current.value = ''
    }
  }

  const totalResumes = resumes.length
  const withRedFlags = resumes.filter(r => r.extraction?.red_flags?.length > 0).length
  const avgExp = resumes.length > 0
    ? Math.round(resumes.reduce((s, r) => s + (r.extraction?.years_experience || 0), 0) / resumes.length)
    : null
  const totalInterviews = interviews.length

  return (
    <AppLayout>
      <div className="p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-white text-2xl font-bold">HR Recruiter Dashboard</h1>
            <p className="text-white/40 text-sm mt-1">AI-powered resume screening & interview management</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              id="upload-btn"
              onClick={() => fileRef.current.click()}
              disabled={uploading}
              className="flex items-center gap-2 gradient-bg text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {uploadProgress || 'Uploading...'}
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  Upload Resume
                </>
              )}
            </button>
            <input ref={fileRef} type="file" accept=".txt,.text" hidden onChange={handleUpload} />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <StatCard icon="📄" label="Total Resumes" value={totalResumes} color="from-violet-500/20" />
          <StatCard icon="🎙️" label="AI Interviews Done" value={totalInterviews} color="from-blue-500/20" />
          <StatCard icon="⚠️" label="With Red Flags" value={withRedFlags} color="from-amber-500/20" />
          <StatCard icon="📈" label="Avg Experience" value={avgExp != null ? avgExp + ' yrs' : '—'} color="from-emerald-500/20" />
        </div>

        <div className="flex items-center gap-1 glass rounded-xl p-1 mb-6 w-fit">
          {[
            { id: 'resumes', label: 'Resumes', icon: '📄', count: totalResumes },
            { id: 'interviews', label: 'Interviews', icon: '🎙️', count: totalInterviews },
          ].map(tab => (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === tab.id
                  ? 'gradient-bg text-white shadow-lg shadow-violet-500/20'
                  : 'text-white/40 hover:text-white/70'
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
              <span className={`text-xs px-1.5 py-0.5 rounded-md ${activeTab === tab.id ? 'bg-white/20' : 'bg-white/5'}`}>{tab.count}</span>
            </button>
          ))}
        </div>

        {activeTab === 'resumes' && (
          <>
            <div className="flex items-center gap-2 mb-4 text-white/30 text-xs">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Only plain-text (.txt) resumes are supported. AI auto-scores each resume on upload.
            </div>

            {loading ? (
              <div className="grid gap-4">{[1, 2].map(i => <div key={i} className="glass rounded-2xl p-6 shimmer h-48" />)}</div>
            ) : resumes.length === 0 ? (
              <div className="glass rounded-2xl p-16 text-center">
                <div className="text-6xl mb-4">📭</div>
                <h3 className="text-white font-semibold text-xl mb-2">No resumes yet</h3>
                <p className="text-white/40 text-sm mb-6">Upload your first plain-text resume to get started</p>
                <button onClick={() => fileRef.current.click()} className="gradient-bg text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90 transition-all">Upload Resume</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {resumes.map(r => (
                  <ResumeCard
                    key={r.id}
                    name={r.extraction?.name}
                    email={r.extraction?.email}
                    phone={r.extraction?.phone}
                    skills={r.extraction?.skills}
                    years_experience={r.extraction?.years_experience}
                    education={r.extraction?.education}
                    red_flags={r.extraction?.red_flags}
                    summary={r.extraction?.summary}
                    createdAt={r.createdAt}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'interviews' && (
          <>
            {loading ? (
              <div className="grid gap-4">{[1, 2].map(i => <div key={i} className="glass rounded-2xl p-6 shimmer h-48" />)}</div>
            ) : interviews.length === 0 ? (
              <div className="glass rounded-2xl p-16 text-center">
                <div className="text-6xl mb-4">🎙️</div>
                <h3 className="text-white font-semibold text-xl mb-2">No interviews yet</h3>
                <p className="text-white/40 text-sm">Completed candidate interviews will appear here with full transcripts.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {interviews.map(iv => (
                  <InterviewCard
                    key={iv.id}
                    id={iv.id}
                    candidateName={iv.candidateName}
                    candidatePhone={iv.candidatePhone}
                    candidateEmail={iv.candidateEmail}
                    startedAt={iv.startedAt}
                    endedAt={iv.endedAt}
                    transcript={iv.transcript}
                    extraction={iv.extraction}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  )
}