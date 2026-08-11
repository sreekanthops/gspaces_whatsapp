import { useState } from 'react'
import { format } from 'date-fns'
import {
  Phone, PhoneCall, PhoneMissed, Send, Sparkles, RefreshCw,
  CheckCircle2, User, Calendar, ChevronDown, ChevronUp
} from 'lucide-react'
import { getLead, analyseLead, suggestReply, sendMessage, logCall, updateLead, markEventDone } from '../api'
import { StatusBadge, SentimentBadge, Badge } from './Badge'
import { useApp } from '../AppContext'

const STATUS_OPTIONS = ['new', 'contacted', 'follow_up', 'closed', 'lost']

function Section({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border border-gray-100 rounded-xl mb-3 overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 text-sm font-semibold text-gray-700 transition"
      >
        {title}
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {open && <div className="px-4 py-3">{children}</div>}
    </div>
  )
}

function MessageBubble({ msg }) {
  const isOut = msg.direction === 'outbound'
  return (
    <div className={`flex ${isOut ? 'justify-end' : 'justify-start'} mb-2`}>
      <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${isOut ? 'bg-blue-500 text-white rounded-br-sm' : 'bg-gray-100 text-gray-800 rounded-bl-sm'}`}>
        <p>{msg.content}</p>
        <p className={`text-xs mt-1 ${isOut ? 'text-blue-200' : 'text-gray-400'}`}>
          {msg.timestamp ? format(new Date(msg.timestamp), 'dd MMM, HH:mm') : ''}
        </p>
      </div>
    </div>
  )
}

export default function LeadDetail() {
  const { selectedLead, setSelectedLead, refresh } = useApp()
  const [lead, setLead] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [analysing, setAnalysing] = useState(false)
  const [suggesting, setSuggesting] = useState(false)
  const [suggested, setSuggested] = useState('')
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)
  const [callNote, setCallNote] = useState('')

  // Load full lead when selection changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  if (selectedLead && (!lead || lead.id !== selectedLead.id) && !loadingDetail) {
    setLoadingDetail(true)
    getLead(selectedLead.id)
      .then(l => { setLead(l); setLoadingDetail(false) })
      .catch(() => setLoadingDetail(false))
  }

  if (!selectedLead) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
        <div className="text-center text-gray-400">
          <User size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">Select a lead to view details</p>
        </div>
      </div>
    )
  }

  if (loadingDetail) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <RefreshCw size={24} className="animate-spin text-blue-400" />
      </div>
    )
  }

  if (!lead) return null

  async function handleAnalyse() {
    setAnalysing(true)
    try {
      await analyseLead(lead.id)
      const updated = await getLead(lead.id)
      setLead(updated)
      refresh()
    } finally {
      setAnalysing(false)
    }
  }

  async function handleSuggest() {
    setSuggesting(true)
    try {
      const r = await suggestReply(lead.id)
      setSuggested(r.suggestion)
      setReply(r.suggestion)
    } finally {
      setSuggesting(false)
    }
  }

  async function handleSend() {
    if (!reply.trim()) return
    setSending(true)
    try {
      await sendMessage(lead.id, reply)
      setReply('')
      setSuggested('')
      const updated = await getLead(lead.id)
      setLead(updated)
      refresh()
    } finally {
      setSending(false)
    }
  }

  async function handleLogCall(connected) {
    await logCall(lead.id, connected, callNote)
    setCallNote('')
    const updated = await getLead(lead.id)
    setLead(updated)
    refresh()
  }

  async function handleStatusChange(status) {
    await updateLead(lead.id, { status })
    const updated = await getLead(lead.id)
    setLead(updated)
    refresh()
  }

  async function handleEventDone(eventId) {
    await markEventDone(lead.id, eventId)
    const updated = await getLead(lead.id)
    setLead(updated)
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-white rounded-2xl border border-gray-200">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
            <User size={18} className="text-blue-600" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900">{lead.name || lead.phone}</h2>
            {lead.name && <p className="text-xs text-gray-400">{lead.phone}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SentimentBadge sentiment={lead.sentiment} />
          <select
            value={lead.status}
            onChange={e => handleStatusChange(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-300"
          >
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-1">

        {/* AI Analysis */}
        <Section title="🤖 AI Analysis">
          <div className="space-y-2">
            {lead.intent && (
              <div>
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Intent</span>
                <p className="text-sm text-blue-700 font-medium mt-0.5">{lead.intent}</p>
              </div>
            )}
            {lead.summary && (
              <div>
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Summary</span>
                <p className="text-sm text-gray-700 leading-relaxed mt-0.5">{lead.summary}</p>
              </div>
            )}
            {lead.next_action && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2">
                <span className="text-xs font-semibold text-yellow-700 uppercase tracking-wide">Suggested Next Action</span>
                <p className="text-sm text-yellow-900 mt-0.5">{lead.next_action}</p>
              </div>
            )}
            {!lead.summary && !lead.intent && (
              <p className="text-xs text-gray-400">No analysis yet. Click Analyse to run.</p>
            )}
            <button
              onClick={handleAnalyse}
              disabled={analysing}
              className="flex items-center gap-1.5 text-sm bg-purple-600 hover:bg-purple-700 text-white px-3 py-1.5 rounded-lg transition disabled:opacity-60"
            >
              <Sparkles size={14} className={analysing ? 'animate-spin' : ''} />
              {analysing ? 'Analysing…' : 'Run AI Analysis'}
            </button>
          </div>
        </Section>

        {/* Scheduled Events */}
        {lead.scheduled_events?.length > 0 && (
          <Section title={`📅 Scheduled Events (${lead.scheduled_events.length})`}>
            <div className="space-y-2">
              {lead.scheduled_events.map(ev => (
                <div key={ev.id} className={`flex items-start gap-3 p-2 rounded-lg border ${ev.is_done ? 'border-gray-100 bg-gray-50 opacity-60' : 'border-blue-100 bg-blue-50'}`}>
                  <Calendar size={14} className={`mt-0.5 shrink-0 ${ev.is_done ? 'text-gray-400' : 'text-blue-600'}`} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${ev.is_done ? 'line-through text-gray-400' : 'text-gray-800'}`}>{ev.title}</p>
                    {ev.event_datetime && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {format(new Date(ev.event_datetime), 'dd MMM yyyy, HH:mm')}
                      </p>
                    )}
                    {ev.raw_text && <p className="text-xs text-gray-400 italic truncate">"{ev.raw_text}"</p>}
                  </div>
                  {!ev.is_done && (
                    <button onClick={() => handleEventDone(ev.id)}
                      className="text-green-600 hover:text-green-700 shrink-0">
                      <CheckCircle2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Call logging */}
        <Section title="📞 Call Tracker" defaultOpen={lead.is_call_missed}>
          <div className="space-y-2">
            {lead.is_call_missed && (
              <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                <PhoneMissed size={13} /> Last call not connected
              </div>
            )}
            <input
              type="text"
              placeholder="Call notes (optional)…"
              value={callNote}
              onChange={e => setCallNote(e.target.value)}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
            <div className="flex gap-2">
              <button onClick={() => handleLogCall(true)}
                className="flex-1 flex items-center justify-center gap-1.5 text-sm bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg transition">
                <PhoneCall size={13} /> Connected
              </button>
              <button onClick={() => handleLogCall(false)}
                className="flex-1 flex items-center justify-center gap-1.5 text-sm bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-lg transition">
                <PhoneMissed size={13} /> Missed
              </button>
            </div>
          </div>
        </Section>

        {/* Chat history */}
        <Section title={`💬 Chat (${lead.messages?.length ?? 0})`}>
          <div className="max-h-72 overflow-y-auto pr-1">
            {lead.messages?.length === 0 && (
              <p className="text-xs text-gray-400 text-center py-4">No messages yet</p>
            )}
            {lead.messages?.map(msg => <MessageBubble key={msg.id} msg={msg} />)}
          </div>
        </Section>

        {/* Reply composer */}
        <Section title="✍️ Send Reply">
          <div className="space-y-2">
            <textarea
              rows={3}
              value={reply}
              onChange={e => setReply(e.target.value)}
              placeholder="Type your reply…"
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300 resize-none"
            />
            <div className="flex gap-2">
              <button
                onClick={handleSuggest}
                disabled={suggesting}
                className="flex items-center gap-1.5 text-sm bg-purple-100 hover:bg-purple-200 text-purple-700 px-3 py-2 rounded-lg transition disabled:opacity-60"
              >
                <Sparkles size={13} className={suggesting ? 'animate-spin' : ''} />
                {suggesting ? 'Thinking…' : 'AI Suggest'}
              </button>
              <button
                onClick={handleSend}
                disabled={sending || !reply.trim()}
                className="ml-auto flex items-center gap-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition disabled:opacity-60"
              >
                <Send size={13} />
                {sending ? 'Sending…' : 'Send via WhatsApp'}
              </button>
            </div>
          </div>
        </Section>

      </div>
    </div>
  )
}
