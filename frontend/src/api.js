import axios from 'axios'

const api = axios.create({ baseURL: '/leads' })

export const getStats = () => api.get('/stats').then(r => r.data)

export const getLeads = (params = {}) => api.get('', { params }).then(r => r.data)

export const getLead = (id) => api.get(`/${id}`).then(r => r.data)

export const createLead = (data) => api.post('', data).then(r => r.data)

export const updateLead = (id, data) => api.patch(`/${id}`, data).then(r => r.data)

export const analyseLead = (id) => api.post(`/${id}/analyse`).then(r => r.data)

export const suggestReply = (id) => api.post(`/${id}/suggest-reply`).then(r => r.data)

export const sendMessage = (lead_id, message) =>
  api.post('/send-message', { lead_id, message }).then(r => r.data)

export const logCall = (lead_id, connected, notes = '') =>
  api.post('/log-call', { lead_id, connected, notes }).then(r => r.data)

export const markEventDone = (lead_id, event_id) =>
  api.patch(`/${lead_id}/events/${event_id}/done`).then(r => r.data)
