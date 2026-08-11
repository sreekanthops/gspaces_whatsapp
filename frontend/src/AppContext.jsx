import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { getStats, getLeads } from './api'

const AppCtx = createContext(null)

export function AppProvider({ children }) {
  const [stats, setStats] = useState(null)
  const [leads, setLeads] = useState([])
  const [filters, setFilters] = useState({ status: '', unresponded: false, missed_calls: false, search: '' })
  const [loading, setLoading] = useState(false)
  const [selectedLead, setSelectedLead] = useState(null)
  const pollRef = useRef(null)

  async function refresh() {
    setLoading(true)
    try {
      const params = {}
      if (filters.status) params.status = filters.status
      if (filters.unresponded) params.unresponded = true
      if (filters.missed_calls) params.missed_calls = true
      if (filters.search) params.search = filters.search
      const [s, l] = await Promise.all([getStats(), getLeads(params)])
      setStats(s)
      setLeads(l)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
  }, [filters])

  // Poll every 30s
  useEffect(() => {
    pollRef.current = setInterval(refresh, 30_000)
    return () => clearInterval(pollRef.current)
  }, [filters])

  return (
    <AppCtx.Provider value={{ stats, leads, filters, setFilters, loading, refresh, selectedLead, setSelectedLead }}>
      {children}
    </AppCtx.Provider>
  )
}

export const useApp = () => useContext(AppCtx)
