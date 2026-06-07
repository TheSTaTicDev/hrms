import { useState } from 'react'
import api from '../api/client'

export default function InterviewCard({ id, candidateName, candidatePhone, candidateEmail, startedAt, endedAt, transcript = [], extraction = null }) {
  const [expanded, setExpanded] = useState(false)
  const [localExtraction, setLocalExtraction] = useState(extraction)
  const [analyzing, setAnalyzing] = useState(false)

  const handleAnalyze = async () => {
    setAnalyzing(true)
    try {
      const { data } = await api.post(`/candidate/interviews/${id}/analyze`)
      setLocalExtraction(data)
    } catch (err) {
      alert('Analysis failed: ' + (err.response?.data?.message || err.message))
    } finally {
      setAnalyzing(false)
    }
  }

  const duration = endedAt && startedAt
    ? Math.round((new Date(endedAt) - new Date(startedAt)) / 60000)
    : null

  const formattedDate = startedAt
    ? new Date(startedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—'

  const initial = (candidateName || '?')[0].toUpperCase()

  return (
    <div className="glass rounded-2xl p-6 slide-up glass-hover transition-all duration-200">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-violet-500/20 flex-shrink-0">
            {initial}
          </div>
          <div>
            <h3 className="text-white font-semibold text-lg leading-tight">{candidateName || 'Unknown Candidate'}</h3>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
              {candidateEmail && (
                <a href={`mailto:${candidateEmail}`} className="text-white/40 text-xs hover:text-violet-400 transition-colors">
                  ✉ {candidateEmail}
                </a>
              )}
              {candidatePhone && (
                <span className="text-white/40 text-xs">📞 {candidatePhone}</span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-violet-500/10 border border-violet-500/20 rounded-lg px-3 py-1.5 flex-shrink-0">
          <div className="w-1.5 h-1.5 rounded-full bg-violet-400" />
          <span className="text-violet-400 text-xs font-medium">Interviewed</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-white/4 rounded-xl p-3">
          <p className="text-white/40 text-xs uppercase tracking-wider mb-1">Date</p>
          <p className="text-white text-xs font-medium">{formattedDate}</p>
        </div>
        <div className="bg-white/4 rounded-xl p-3">
          <p className="text-white/40 text-xs uppercase tracking-wider mb-1">Duration</p>
          <p className="text-white font-semibold">{duration != null ? `${duration} min` : '—'}</p>
        </div>
        <div className="bg-white/4 rounded-xl p-3">
          <p className="text-white/40 text-xs uppercase tracking-wider mb-1">Questions</p>
          <p className="text-white font-semibold">{transcript.filter(m => m.role === 'assistant').length}</p>
        </div>
      </div>

      {!localExtraction && transcript.length > 0 && (
        <button
          onClick={handleAnalyze}
          disabled={analyzing}
          className="w-full flex items-center justify-center gap-2 bg-violet-500/10 hover:bg-violet-500/20 text-violet-300 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all mb-4 disabled:opacity-50"
        >
          {analyzing ? (
            <>
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Analyzing with AI...
            </>
          ) : 'Analyze Transcript with AI'}
        </button>
      )}

      {localExtraction && (
        <div className="mb-4 space-y-4 bg-white/5 border border-white/10 rounded-xl p-4 slide-up">
          <div className="flex items-center justify-between">
            <span className="text-emerald-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              AI Extracted Insights
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-white/40 text-[10px] uppercase tracking-wider mb-0.5">Experience</p>
              <p className="text-white text-sm font-medium">{localExtraction.years_experience ?? 0} yrs</p>
            </div>
            <div>
              <p className="text-white/40 text-[10px] uppercase tracking-wider mb-0.5">Education</p>
              <p className="text-white text-sm font-medium truncate">{localExtraction.education || '—'}</p>
            </div>
          </div>

          {localExtraction.skills?.length > 0 && (
            <div>
              <p className="text-white/40 text-[10px] uppercase tracking-wider mb-1.5">Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {localExtraction.skills.map((skill, i) => (
                  <span key={i} className="bg-violet-500/15 border border-violet-500/25 text-violet-300 text-[10px] px-2 py-0.5 rounded-md font-medium">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {localExtraction.summary && (
            <div>
              <p className="text-white/40 text-[10px] uppercase tracking-wider mb-1.5">Summary</p>
              <p className="text-white/70 text-xs leading-relaxed">{localExtraction.summary}</p>
            </div>
          )}

          {localExtraction.red_flags?.length > 0 && (
            <div className="bg-amber-500/8 border border-amber-500/20 rounded-lg p-2.5">
              <div className="flex items-center gap-1.5 mb-1.5">
                <svg className="w-3.5 h-3.5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span className="text-amber-400 text-[10px] font-semibold uppercase tracking-wider">Red Flags</span>
              </div>
              <ul className="space-y-0.5">
                {localExtraction.red_flags.map((flag, i) => (
                  <li key={i} className="text-amber-300/70 text-[10px] flex items-start gap-1">
                    <span className="text-amber-500 mt-0.5">•</span>
                    {flag}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {transcript.length > 0 && (
        <>
          <button
            onClick={() => setExpanded(e => !e)}
            className="w-full flex items-center justify-between text-white/50 hover:text-white/80 text-xs font-semibold uppercase tracking-wider transition-colors py-1 mb-3"
          >
            <span>Transcript ({transcript.length} messages)</span>
            <span className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}>▾</span>
          </button>

          {expanded && (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1 fade-in">
              {transcript.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                    msg.role === 'user'
                      ? 'gradient-bg text-white rounded-br-sm'
                      : 'bg-white/6 border border-white/8 text-white/70 rounded-bl-sm'
                  }`}>
                    <p className="text-[10px] font-semibold opacity-60 mb-1 uppercase">
                      {msg.role === 'user' ? candidateName || 'Candidate' : 'AI Interviewer'}
                    </p>
                    <p className="leading-relaxed">{msg.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {transcript.length === 0 && (
        <p className="text-white/20 text-xs text-center py-2">No transcript available</p>
      )}
    </div>
  )
}