import { Search, RefreshCw, Filter } from 'lucide-react'
import { useApp } from '../AppContext'

const STATUSES = [
  { value: '', label: 'All Statuses' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'follow_up', label: 'Follow Up' },
  { value: 'closed', label: 'Closed' },
  { value: 'lost', label: 'Lost' },
]

export default function FilterBar() {
  const { filters, setFilters, refresh, loading } = useApp()

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      {/* Search */}
      <div className="relative flex-1 min-w-48">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Search name or phone…"
          value={filters.search}
          onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
          className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
        />
      </div>

      {/* Status */}
      <select
        value={filters.status}
        onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
        className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
      >
        {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
      </select>

      {/* Quick filters */}
      <button
        onClick={() => setFilters(f => ({ ...f, unresponded: !f.unresponded }))}
        className={`text-xs px-3 py-2 rounded-lg border font-medium transition ${filters.unresponded ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-gray-600 border-gray-200 hover:bg-orange-50'}`}
      >
        ⚠️ Needs Reply
      </button>
      <button
        onClick={() => setFilters(f => ({ ...f, missed_calls: !f.missed_calls }))}
        className={`text-xs px-3 py-2 rounded-lg border font-medium transition ${filters.missed_calls ? 'bg-red-500 text-white border-red-500' : 'bg-white text-gray-600 border-gray-200 hover:bg-red-50'}`}
      >
        📵 Missed Calls
      </button>

      <button
        onClick={refresh}
        disabled={loading}
        className="ml-auto flex items-center gap-1 text-sm text-gray-500 hover:text-blue-600 transition"
      >
        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        Refresh
      </button>
    </div>
  )
}
