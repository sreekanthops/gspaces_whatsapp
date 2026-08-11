import { useState } from 'react'
import { AppProvider, useApp } from './AppContext'
import StatsBar from './components/StatsBar'
import FilterBar from './components/FilterBar'
import LeadCard from './components/LeadCard'
import LeadDetail from './components/LeadDetail'
import AddLeadModal from './components/AddLeadModal'
import { UserPlus, Zap } from 'lucide-react'
import './index.css'

function Dashboard() {
  const { leads, loading } = useApp()
  const [showAdd, setShowAdd] = useState(false)

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* Top Nav */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-screen-2xl mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
              <Zap size={16} className="text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-gray-900 leading-none">WhatsApp Lead CRM</h1>
              <p className="text-xs text-gray-400">Meta Ads → WhatsApp → Closed Deals</p>
            </div>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-3 py-2 rounded-lg transition"
          >
            <UserPlus size={14} /> Add Lead
          </button>
        </div>
      </header>

      <main className="max-w-screen-2xl mx-auto px-5 py-5">
        <StatsBar />
        <FilterBar />

        <div className="flex gap-5 h-[calc(100vh-220px)]">
          {/* Lead list */}
          <div className="w-80 shrink-0 overflow-y-auto space-y-3 pr-1">
            {loading && leads.length === 0 && (
              <div className="text-center py-10 text-gray-400 text-sm">Loading leads…</div>
            )}
            {!loading && leads.length === 0 && (
              <div className="text-center py-10 text-gray-400 text-sm">
                No leads found.<br />
                <span className="text-xs">Adjust filters or add a lead manually.</span>
              </div>
            )}
            {leads.map(lead => <LeadCard key={lead.id} lead={lead} />)}
          </div>

          {/* Detail panel */}
          <LeadDetail />
        </div>
      </main>

      {showAdd && <AddLeadModal onClose={() => setShowAdd(false)} />}
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Dashboard />
    </AppProvider>
  )
}
