import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase = url && key ? createClient(url, key) : null
export const categories = { jurusan: 'Jurusan', himpunan: 'Himpunan', pribadi: 'Pribadi (Mental Health)' }
export const statuses = { baru: 'Baru', menunggu_rapat: 'Menunggu rapat', diproses: 'Diproses', dibahas: 'Dibahas', selesai: 'Selesai' }

export function showMessage(node, message, kind = 'error') {
  node.textContent = message
  node.className = `message message--${kind}`
  node.hidden = false
}

export function errorText(error) {
  return error?.message || 'Layanan belum dapat dihubungi. Coba lagi nanti.'
}

export function formatDate(value) {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export const el = (tag, cls = '', text = '') => {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text) node.textContent = text
  return node
}

