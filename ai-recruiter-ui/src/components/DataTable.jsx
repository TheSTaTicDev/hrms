import { useState } from 'react'

export default function DataTable({ columns, data, loading, emptyIcon = '📭', emptyText = 'No records found', onRowClick }) {
  const [sortKey, setSortKey] = useState(null)
  const [sortDir, setSortDir] = useState('asc')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const perPage = 10

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  let filtered = data
  if (search.trim()) {
    const q = search.toLowerCase()
    filtered = data.filter(row =>
      columns.some(col => String(row[col.key] ?? '').toLowerCase().includes(q))
    )
  }

  if (sortKey) {
    filtered = [...filtered].sort((a, b) => {
      const av = a[sortKey] ?? ''; const bv = b[sortKey] ?? ''
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
  }

  const totalPages = Math.ceil(filtered.length / perPage)
  const paged = filtered.slice((page - 1) * perPage, page * perPage)

  return (
    <div className="glass rounded-2xl overflow-hidden">
      {/* Search */}
      <div className="p-4 border-b border-white/8">
        <input
          type="text"
          placeholder="Search..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
          className="w-full max-w-xs bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500 transition-all"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/8">
              {columns.map(col => (
                <th key={col.key}
                  onClick={() => col.sortable !== false && toggleSort(col.key)}
                  className={`px-5 py-3 text-left text-white/40 text-xs font-semibold uppercase tracking-wider ${col.sortable !== false ? 'cursor-pointer hover:text-white/70' : ''} transition-colors`}
                >
                  {col.label}
                  {sortKey === col.key && <span className="ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <tr key={i} className="border-b border-white/5">
                  {columns.map(col => (
                    <td key={col.key} className="px-5 py-4">
                      <div className="h-4 rounded shimmer" />
                    </td>
                  ))}
                </tr>
              ))
            ) : paged.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-16 text-center">
                  <div className="text-5xl mb-3">{emptyIcon}</div>
                  <p className="text-white/30 text-sm">{emptyText}</p>
                </td>
              </tr>
            ) : (
              paged.map((row, i) => (
                <tr key={i}
                  onClick={() => onRowClick?.(row)}
                  className={`border-b border-white/5 transition-colors ${onRowClick ? 'cursor-pointer hover:bg-white/5' : ''}`}
                >
                  {columns.map(col => (
                    <td key={col.key} className="px-5 py-4 text-white/70">
                      {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/8">
          <p className="text-white/30 text-xs">{filtered.length} records · Page {page} of {totalPages}</p>
          <div className="flex gap-1">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="px-3 py-1.5 text-xs rounded-lg glass text-white/50 hover:text-white disabled:opacity-30 transition-all">←</button>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="px-3 py-1.5 text-xs rounded-lg glass text-white/50 hover:text-white disabled:opacity-30 transition-all">→</button>
          </div>
        </div>
      )}
    </div>
  )
}