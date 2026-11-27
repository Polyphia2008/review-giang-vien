import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  timeout: 15000
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('wusreview:token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function formatDate(dateStr?: string) {
  if (!dateStr) return ''
  const d = new Date(dateStr.replace(' ', 'T'))
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

export function initialsOf(name?: string) {
  if (!name) return 'SV'
  const clean = name
    .replace(/^(PGS\.TS\.|TS\.|ThS\.|GS\.TS\.)\s*/i, '')
    .trim()
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export const FORUM_CATEGORIES: Record<string, { label: string; badge: string }> = {
  'kinh-nghiem-hoc': { label: 'Kinh nghiệm học & Bí kíp A+', badge: 'ws-badge-brand' },
  'chon-lop-tin-chi': { label: 'Tư vấn chọn lớp tín chỉ', badge: 'ws-badge-positive' },
  'tai-lieu-on-thi': { label: 'Tài liệu & Đề cương ôn thi', badge: 'ws-badge-warning' },
  'do-an-mon-hoc': { label: 'Kinh nghiệm Đồ án / Lab', badge: 'ws-badge-brand' },
  'hoi-dap-mon-hoc': { label: 'Hỏi đáp học thuật', badge: 'ws-badge-neutral' }
}
