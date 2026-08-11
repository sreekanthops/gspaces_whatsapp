import { formatDistanceToNow } from 'date-fns'
import { PhoneCall, PhoneMissed, MessageSquare, Clock, User } from 'lucide-react'
import { StatusBadge, SentimentBadge, Badge } from './Badge'
import { useApp } from '../AppContext'

function RelTime({ iso }) {
  if (!iso) return <span className="text-gray-400 text-xs">—</span>
  try {
    return (
      <span className="text-gray-500 text-xs" title={iso}>
        {formatDistanceToNow(new Date(iso), { addSuffix: true })}
      </span>
    )
  } catch {
    return <span className="text-gray-400 text-xs">—</span>
  }
}

export default function LeadCard({ lead }) {
  const { setSelectedLead, selectedLead } = useApp()
  const isSelected = selectedLead?.id === lead.id

  return (
    <div
      onClick={() => setSelectedLead(lead)}
      className={`bg-white border rounded-xl p-4 cursor-pointer transition-all hover:shadow-md hover:border-blue-300 ${isSelected ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-200'}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
            <User size={16} className="text-blue-600" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 text-sm truncate">
              {lead.name || lead.phone}
            </p>
            {lead.name && <p className="text-xs text-gray-400 truncate">{lead.phone}</p>}
          </div>
        </div>
        <StatusBadge status={lead.status} />
      </div>

      {/* Intent / summary */}
      {lead.intent && (
        <p className="text-xs text-blue-700 font-medium mb-1 truncate">🎯 {lead.intent}</p>
      )}
      {lead.summary && (
        <p className="text-xs text-gray-500 leading-relaxed line-clamp-2 mb-2">{lead.summary}</p>
      )}

      {/* Alert flags */}
      <div className="flex flex-wrap gap-1 mb-2">
        {lead.is_unresponded && <Badge label="⚠️ Needs Reply" color="orange" />}
        {lead.is_call_missed && <Badge label="📵 Missed Call" color="red" />}
        {lead.scheduled_event_count > 0 && (
          <Badge label={`📅 ${lead.scheduled_event_count} scheduled`} color="purple" />
        )}
        <SentimentBadge sentiment={lead.sentiment} />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between text-xs text-gray-400 mt-1 pt-2 border-t border-gray-100">
        <span className="flex items-center gap-1">
          <MessageSquare size={11} /> {lead.message_count} msgs
        </span>
        <RelTime iso={lead.last_message_at} />
      </div>
    </div>
  )
}
