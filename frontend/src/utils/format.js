const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

const numberFormatter = new Intl.NumberFormat('id-ID')

export function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0).replace(/\u00a0/g, ' ')
}

export function formatNumber(value) {
  return numberFormatter.format(Number(value) || 0)
}

export function formatCompactCurrency(value) {
  const number = Number(value) || 0
  if (number >= 1_000_000_000_000) {
    return `Rp ${formatDecimal(number / 1_000_000_000_000)} T`
  }
  if (number >= 1_000_000_000) {
    return `Rp ${formatDecimal(number / 1_000_000_000)} M`
  }
  if (number >= 1_000_000) {
    return `Rp ${formatDecimal(number / 1_000_000)} jt`
  }
  if (number >= 1_000) {
    return `Rp ${formatDecimal(number / 1_000)} rb`
  }
  return `Rp ${formatNumber(number)}`
}

function formatDecimal(value) {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(value)
}

export function toDate(value) {
  if (!value) return null
  if (value instanceof Date) return value
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00`)
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(value, options = {}) {
  const date = toDate(value)
  if (!date) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(date)
}

export function formatLongDate(value) {
  const date = toDate(value)
  if (!date) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function formatDateTime(value) {
  const date = toDate(value)
  if (!date) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(date)
    .replace('.', ':')
}

export function formatTime(value) {
  const date = toDate(value)
  if (!date) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(date)
    .replace('.', ':')
}

export function formatRelativeTime(value) {
  const date = toDate(value)
  if (!date) return '-'
  const diff = Date.now() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'Baru saja'
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} hari lalu`
  return formatDate(date)
}

export function todayISO() {
  const now = new Date()
  const offset = now.getTimezoneOffset()
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10)
}

export function isToday(value) {
  const date = toDate(value)
  if (!date) return false
  const now = new Date()
  return (
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  )
}

export function initials(name = '') {
  const ignored = new Set(['dr', 'hj', 'h', 'm', 'kes', 's', 'e', 'a', 'amd', 'keb', 'skm', 'skep', 'skom', 'se', 'mm'])
  const parts = name
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/)
    .filter((part) => part.length > 1 && !ignored.has(part.toLowerCase()))
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'PS'
}

export function greeting() {
  const hour = new Date().getHours()
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

export function firstName(name = '') {
  return name.split(' ')[0] || name
}

export function fileSizeLabel(bytes) {
  if (!bytes) return '-'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}

export function percentage(value, total) {
  if (!total) return 0
  return Math.round((Number(value) / Number(total)) * 1000) / 10
}
