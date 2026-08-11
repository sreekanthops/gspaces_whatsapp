export function Badge({ label, color = 'gray' }) {
  const colors = {
    green: 'bg-green-100 text-green-800',
    yellow: 'bg-yellow-100 text-yellow-800',
    red: 'bg-red-100 text-red-800',
    blue: 'bg-blue-100 text-blue-800',
    purple: 'bg-purple-100 text-purple-800',
    gray: 'bg-gray-100 text-gray-700',
    orange: 'bg-orange-100 text-orange-800',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colors[color] || colors.gray}`}>
      {label}
    </span>
  )
}

const STATUS_MAP = {
  new: { label: 'New', color: 'blue' },
  contacted: { label: 'Contacted', color: 'purple' },
  follow_up: { label: 'Follow Up', color: 'yellow' },
  closed: { label: 'Closed', color: 'green' },
  lost: { label: 'Lost', color: 'red' },
}

const SENTIMENT_MAP = {
  positive: { label: '😊 Positive', color: 'green' },
  neutral: { label: '😐 Neutral', color: 'gray' },
  negative: { label: '😞 Negative', color: 'red' },
}

export function StatusBadge({ status }) {
  const s = STATUS_MAP[status] || { label: status, color: 'gray' }
  return <Badge label={s.label} color={s.color} />
}

export function SentimentBadge({ sentiment }) {
  if (!sentiment) return null
  const s = SENTIMENT_MAP[sentiment] || { label: sentiment, color: 'gray' }
  return <Badge label={s.label} color={s.color} />
}
