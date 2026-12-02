import { supabase } from '../shared.js'
export function navbarHtml(isAdmin) {
  return `<header class="site-header">
      <div class="wrap header-inner">
        <a class="brand" href="/" aria-label="Suara Informatika, beranda"><img class="brand-mark" src="/icon-web.jpg" alt="" width="44" height="44"><span>Suara Informatika</span></a>
        <nav aria-label="Navigasi utama">
          <a href="/">Home</a>
          <a href="/aduan">Buat aduan</a>
          ${isAdmin ? '<button id="sign-out" class="nav-action" type="button">Keluar</button>' : ''}
        </nav>
      </div>
    </header>`
}
export function mountNavbar() {
  document.querySelectorAll('.site-header nav a').forEach((a) => {
    if (a.getAttribute('href') === (window.location.pathname.replace(/\/$/, '') || '/')) a.setAttribute('aria-current', 'page')
  })
  document.querySelector('#sign-out')?.addEventListener('click', async () => {
    await supabase.auth.signOut()
    window.location.reload()
  })
}
