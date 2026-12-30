export function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}

export function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72) || 'item'
}

export function resolveAsset(value) {
  const raw = String(value || '').trim()
  if (!raw) return `${import.meta.env.BASE_URL}games/covers/placeholder.svg`
  if (/^(https?:)?\/\//i.test(raw) || raw.startsWith('data:') || raw.startsWith('blob:')) return raw
  const base = import.meta.env.BASE_URL || '/'
  const clean = raw.startsWith('/') ? raw.slice(1) : raw
  return `${base}${clean}`
}

export function cn(...values) {
  return values.flat().filter(Boolean).join(' ')
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`
}

export function statusTone(status) {
  const s = String(status || '').toLowerCase()
  if (s.includes('jugable') || s.includes('disponible') || s.includes('public')) return 'green'
  if (s.includes('beta') || s.includes('alpha')) return 'amber'
  return 'violet'
}
