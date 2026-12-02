import { supabase } from '../shared.js'
let navbarObserver

export function unmountNavbar() {
  navbarObserver?.disconnect()
  navbarObserver = null
}

export function navbarHtml(isAdmin) {
  return `<header class="site-header">
      <div class="wrap header-inner">
        <a class="brand" href="/" aria-label="Suara Informatika, beranda"><img class="brand-mark" src="/icon-web.jpg" alt="" width="44" height="44"><span>Suara Informatika</span></a>
        <nav aria-label="Navigasi utama">
          <span class="nav-indicator" aria-hidden="true"></span>
          <a href="/">Home</a>
          <a href="/aduan">Buat aduan</a>
          ${isAdmin ? '<button id="sign-out" class="nav-action" type="button">Keluar</button>' : ''}
        </nav>
      </div>
    </header>`
}
export function mountNavbar() {
  const nav = document.querySelector('.site-header nav')
  const links = [...nav.querySelectorAll('a')]
  const current = window.location.pathname.replace(/\/$/, '') || '/'
  const moveIndicator = (link) => {
    nav.style.setProperty('--indicator-x', `${link.offsetLeft}px`)
    nav.style.setProperty('--indicator-width', `${link.offsetWidth}px`)
    nav.style.setProperty('--indicator-height', `${link.offsetHeight}px`)
    nav.classList.add('has-indicator')
  }
  links.forEach((link) => {
    if (link.getAttribute('href') === current) link.setAttribute('aria-current', 'page')
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.getAttribute('href') === current) return
      event.preventDefault()
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.location.assign(link.href)
        return
      }
      links.forEach((item) => item.removeAttribute('aria-current'))
      link.setAttribute('aria-current', 'page')
      moveIndicator(link)
      window.setTimeout(() => window.location.assign(link.href), 300)
    })
  })
  const active = nav.querySelector('a[aria-current="page"]')
  if (active) moveIndicator(active)
  navbarObserver = new ResizeObserver(() => {
    const selected = nav.querySelector('a[aria-current="page"]')
    if (selected) moveIndicator(selected)
  })
  navbarObserver.observe(nav)
  requestAnimationFrame(() => nav.classList.add('nav-ready'))
  document.querySelector('#sign-out')?.addEventListener('click', async () => {
    await supabase.auth.signOut()
    window.location.reload()
  })
}
