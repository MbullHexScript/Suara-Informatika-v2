import './tailwind.css'
import './style.css'
import './admin.css'
import './extra.css'
import { renderPublic } from './public.js'
import { renderAdmin } from './admin.js'

// di renderPublic(), tepat setelah shell(`...`) selesai:
function normalizeAdminPath(path) {
  const clean = `/${String(path).replace(/^\/+|\/+$/g, '')}`
  return clean === '/' ? '/pengelola' : clean
}

const adminPath = normalizeAdminPath(import.meta.env.VITE_ADMIN_PATH || '/pengelola')
const path = window.location.pathname.replace(/\/$/, '') || '/'
if (path === adminPath) renderAdmin()
else {
  if (path === '/buat-aduan' || path === '/cek-status') window.history.replaceState(null, '', path === '/cek-status' ? '/aduan#cek-status' : '/aduan')
  renderPublic(['/aduan', '/buat-aduan', '/cek-status'].includes(path) ? 'aduan' : 'home')
  const target = window.location.hash && document.getElementById(window.location.hash.slice(1))
  if (target) requestAnimationFrame(() => target.scrollIntoView())
}
