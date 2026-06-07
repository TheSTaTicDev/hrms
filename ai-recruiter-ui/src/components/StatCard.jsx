export default function StatCard({ icon, label, value, sub, color = 'from-violet-500/20', trend }) {
  return (
    <div className={`glass rounded-2xl p-5 bg-gradient-to-br ${color} to-transparent hover:scale-[1.02] transition-all duration-200 cursor-default`}>
      <div className="flex items-start justify-between mb-3">
        <span className="text-2xl">{icon}</span>
        {trend !== undefined && (
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${trend >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className="text-white text-2xl font-bold tracking-tight">{value ?? '—'}</p>
      <p className="text-white/40 text-xs mt-0.5">{label}</p>
      {sub && <p className="text-white/25 text-[10px] mt-1">{sub}</p>}
    </div>
  )
}