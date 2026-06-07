export default function ResumeCard({ name, email, phone, skills = [], years_experience, education, red_flags = [], summary, createdAt }) {
  const formattedDate = createdAt
    ? new Date(createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : null

  return (
    <div className="glass rounded-2xl p-6 slide-up glass-hover transition-all duration-200 group">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-violet-500/20 flex-shrink-0">
            {(name || '?')[0].toUpperCase()}
          </div>
          <div>
            <h3 className="text-white font-semibold text-lg leading-tight">{name || 'Unknown Candidate'}</h3>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
              {email && (
                <a href={`mailto:${email}`} className="text-white/40 text-sm hover:text-violet-400 transition-colors">
                  {email}
                </a>
              )}
              {phone && (
                <span className="text-white/40 text-sm">📞 {phone}</span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-1.5 flex-shrink-0">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span className="text-emerald-400 text-xs font-medium">Parsed</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-white/4 rounded-xl p-3">
          <p className="text-white/40 text-xs uppercase tracking-wider mb-1">Experience</p>
          <p className="text-white font-semibold">{years_experience ?? 0} yrs</p>
        </div>
        <div className="bg-white/4 rounded-xl p-3">
          <p className="text-white/40 text-xs uppercase tracking-wider mb-1">Education</p>
          <p className="text-white font-semibold text-sm truncate">{education || '—'}</p>
        </div>
      </div>

      {skills.length > 0 && (
        <div className="mb-4">
          <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Skills</p>
          <div className="flex flex-wrap gap-1.5">
            {skills.map((skill, i) => (
              <span key={i} className="bg-violet-500/15 border border-violet-500/25 text-violet-300 text-xs px-2.5 py-1 rounded-lg font-medium">
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {summary && (
        <div className="mb-4">
          <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Summary</p>
          <p className="text-white/70 text-sm leading-relaxed">{summary}</p>
        </div>
      )}

      {red_flags.length > 0 && (
        <div className="bg-amber-500/8 border border-amber-500/20 rounded-xl p-3 mb-3">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span className="text-amber-400 text-xs font-semibold uppercase tracking-wider">Red Flags</span>
          </div>
          <ul className="space-y-1">
            {red_flags.map((flag, i) => (
              <li key={i} className="text-amber-300/70 text-xs flex items-start gap-1.5">
                <span className="text-amber-500 mt-0.5">•</span>
                {flag}
              </li>
            ))}
          </ul>
        </div>
      )}

      {formattedDate && (
        <p className="text-white/20 text-xs text-right mt-1">Uploaded {formattedDate}</p>
      )}
    </div>
  )
}