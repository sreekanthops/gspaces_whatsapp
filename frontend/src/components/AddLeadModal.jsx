import { useState } from 'react'
import { X, UserPlus } from 'lucide-react'
import { createLead } from '../api'
import { useApp } from '../AppContext'

export default function AddLeadModal({ onClose }) {
  const { refresh } = useApp()
  const [form, setForm] = useState({ phone: '', name: '', source: 'manual', ad_campaign: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.phone.trim()) { setError('Phone is required'); return }
    setSaving(true)
    try {
      await createLead(form)
      refresh()
      onClose()
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to create lead')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X size={18} />
        </button>
        <div className="flex items-center gap-2 mb-5">
          <UserPlus size={20} className="text-blue-600" />
          <h2 className="text-lg font-bold text-gray-900">Add Lead Manually</h2>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-gray-600 block mb-1">Phone Number *</label>
            <input
              value={form.phone}
              onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
              placeholder="+91 9999999999"
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 block mb-1">Name</label>
            <input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Lead name"
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 block mb-1">Ad Campaign</label>
            <input
              value={form.ad_campaign}
              onChange={e => setForm(f => ({ ...f, ad_campaign: e.target.value }))}
              placeholder="Summer Sale 2024"
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 block mb-1">Source</label>
            <select
              value={form.source}
              onChange={e => setForm(f => ({ ...f, source: e.target.value }))}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
            >
              <option value="manual">Manual</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="meta_ads">Meta Ads</option>
            </select>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2.5 rounded-lg transition disabled:opacity-60"
          >
            {saving ? 'Adding…' : 'Add Lead'}
          </button>
        </form>
      </div>
    </div>
  )
}
