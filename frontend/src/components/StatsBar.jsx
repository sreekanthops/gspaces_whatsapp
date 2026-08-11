import { Users, MessageSquare, PhoneMissed, Bell, Calendar, CalendarClock } from 'lucide-react'
import { useApp } from '../AppContext'

function Tile({ icon: Icon, label, value, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-700 border-blue-100',
    orange: 'bg-orange-50 text-orange-700 border-orange-100',
    red: 'bg-red-50 text-red-700 border-red-100',
    yellow: 'bg-yellow-50 text-yellow-700 border-yellow-100',
    purple: 'bg-purple-50 text-purple-700 border-purple-100',
    green: 'bg-green-50 text-green-700 border-green-100',
  }
  return (
    <div className={`rounded-xl border p-4 flex items-center gap-3 ${colors[color]}`}>
      <Icon size={22} className="shrink-0" />
      <div>
        <p className="text-2xl font-bold leading-none">{value ?? '—'}</p>
        <p className="text-xs mt-0.5 opacity-80">{label}</p>
      </div>
    </div>
  )
}

export default function StatsBar() {
  const { stats } = useApp()
  if (!stats) return null
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
      <Tile icon={Users} label="Total Leads" value={stats.total_leads} color="blue" />
      <Tile icon={MessageSquare} label="New Leads" value={stats.new_leads} color="green" />
      <Tile icon={Bell} label="Needs Reply" value={stats.unresponded} color="orange" />
      <Tile icon={PhoneMissed} label="Missed Calls" value={stats.missed_calls} color="red" />
      <Tile icon={Calendar} label="Follow-ups Today" value={stats.follow_ups_today} color="yellow" />
      <Tile icon={CalendarClock} label="Upcoming (7d)" value={stats.follow_ups_upcoming} color="purple" />
    </div>
  )
}
