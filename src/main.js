import { mountCrowdHero } from './hero-crowd.js'
import { createClient } from '@supabase/supabase-js'
import { complaintsCsv } from './csv.js'
import './style.css'
import './admin.css'
import './extra.css'
import { appConfig, helpResources } from './config.js'

// di renderPublic(), tepat setelah shell(`...`) selesai:
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
const adminPath = normalizeAdminPath(import.meta.env.VITE_ADMIN_PATH || '/pengelola')
const supabase = url && key ? createClient(url, key) : null
const app = document.querySelector('#app')
const categories = { jurusan: 'Jurusan', himpunan: 'Himpunan', pribadi: 'Pribadi (Mental Health)' }
const statuses = { baru: 'Baru', menunggu_rapat: 'Menunggu rapat', diproses: 'Diproses', dibahas: 'Dibahas', selesai: 'Selesai' }

function normalizeAdminPath(path) {
  const clean = `/${String(path).replace(/^\/+|\/+$/g, '')}`
  return clean === '/' ? '/pengelola' : clean
}

function showMessage(node, message, kind = 'error') {
  node.textContent = message
  node.className = `message message--${kind}`
  node.hidden = false
}

function errorText(error) {
  return error?.message || 'Layanan belum dapat dihubungi. Coba lagi nanti.'
}

function shell(content, isAdmin = false) {
  app.innerHTML = `
    <header class="site-header">
      <div class="wrap header-inner">
        <a class="brand" href="/" aria-label="Suara Informatika, beranda"><img class="brand-mark" src="/icon-web.jpg" alt="" width="44" height="44"><span>Suara Informatika</span></a>
        <nav aria-label="Navigasi utama">
          <a href="/">Home</a>
          <a href="/aduan">Buat aduan</a>
          ${isAdmin ? '<button id="sign-out" class="nav-action" type="button">Keluar</button>' : ''}
        </nav>
      </div>
    </header>
    <main id="main">${content}</main>
    <footer class="site-footer"><div class="wrap footer-inner"><span>Suara Informatika</span><span>Simpan kode tiket untuk memeriksa perkembangan aduan.</span></div></footer>
  `
  document.querySelectorAll('.site-header nav a').forEach((a) => {
    if (a.getAttribute('href') === (window.location.pathname.replace(/\/$/, '') || '/')) a.setAttribute('aria-current', 'page')
  })
  document.querySelector('#sign-out')?.addEventListener('click', async () => {
    await supabase.auth.signOut()
    window.location.reload()
  })
}

function homeHtml() {
  const channel = (k, title, text, cls = '') => `<a class="channel ${cls}" href="/aduan?kanal=${k}"><h3>${title}</h3><p>${text}</p><span class="more">Buat aduan ↗</span></a>`
  const step = (n, title, text) => `<div class="step"><b>${n}</b><h3>${title}</h3><p>${text}</p></div>`
  const faq = (q, a) => `<details><summary>${q}</summary><p>${a}</p></details>`
  return `
    <section class="hero" data-enter>
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <h1>Sampaikan aduan.<br><em>Pantau tindak lanjutnya.</em></h1>
          <div class="hero-ctas">
            <a class="button button--dark" href="/aduan">Buat aduan <span aria-hidden="true">↗</span></a>
            <a class="button button--ghost" href="/aduan#cek-status">Cek status tiket</a>
          </div>
          <p class="hero-footnote">Ruang aduan mahasiswa Informatika. Anonim, tanpa akun, dengan satu kode untuk setiap laporan.</p>
        </div>
        <div class="ticket-visual" aria-hidden="true"></div>
      </div>
    </section>

    <section class="strip"><div class="wrap strip-grid">
      <div class="strip-item"><strong>Anonim</strong>Nama dan kontak boleh tidak diisi</div>
      <div class="strip-item"><strong>Tanpa akun</strong>Cukup simpan kode tiket</div>
      <div class="strip-item"><strong>Terpantau</strong>Lihat status dan tanggapan</div>
      <div class="strip-item"><strong>Terjaga</strong>Pengelola login dengan verifikasi 2 langkah</div>
    </div></section>

    <section class="home-section"><div class="wrap">
      <div class="home-head"><span class="section-number">KANAL ADUAN</span><h2>Pilih tempat aduanmu</h2><p>Tiga kanal supaya aduan sampai ke pihak yang tepat dan ditangani dengan cara yang sesuai.</p></div>
      <div class="channels">
        ${channel('jurusan', 'Jurusan', 'Akademik, fasilitas, jadwal, layanan dosen dan administrasi jurusan.')}
        ${channel('himpunan', 'Himpunan', 'Kegiatan, kinerja pengurus, komunikasi, dan keuangan himpunan.')}
        ${channel('pribadi', 'Pribadi · Mental Health', 'Ruang untuk bercerita dan didengar. Bukan pengganti psikolog atau psikiater, tapi kami bantu arahkan ke bantuan yang tepat.', 'channel--soft')}
      </div>
    </div></section>

    <section class="home-section"><div class="wrap">
      <div class="home-head"><span class="section-number">ALUR</span><h2>Cara kerjanya</h2></div>
      <div class="steps">
        ${step('01', 'Tulis aduan', 'Pilih kanal, jelaskan kejadiannya, dan tentukan mau anonim atau tidak.')}
        ${step('02', 'Simpan kode tiket', 'Kode muncul sekali setelah terkirim. Itu satu-satunya kunci untuk memantau.')}
        ${step('03', 'Ditinjau pengelola', 'Aduan dibaca, dikelompokkan, dan dibawa ke pihak terkait atau rapat himpunan.')}
        ${step('04', 'Pantau status', 'Masukkan kode di halaman Cek status untuk melihat perkembangan dan tanggapan.')}
      </div>
    </div></section>

    <section class="privacy-band"><div class="wrap privacy-grid">
      <div><span class="section-number">PRIVASI</span><h2>Aduanmu dijaga, bukan dipamerkan.</h2></div>
      <ul>
        <li><strong>Tanpa pelacakan di database</strong>Aplikasi tidak menyimpan alamat IP atau data perangkat pelapor.</li>
        <li><strong>Akses terbatas</strong>Hanya pengelola terdaftar yang bisa membuka aduan, dan aduan pribadi hanya untuk pengelola yang ditunjuk.</li>
        <li><strong>Pengelola terverifikasi</strong>Halaman pengelola dilindungi login dengan verifikasi dua langkah.</li>
      </ul>
    </div></section>

    <section class="home-section"><div class="wrap">
      <div class="home-head"><span class="section-number">FAQ</span><h2>Pertanyaan umum</h2></div>
      <div class="faq">
        ${faq('Apakah aduan saya benar-benar anonim?', 'Jika Anda memilih anonim, nama dan kontak tidak disimpan. Tulis isi aduan tanpa menyebut identitas yang tidak ingin diketahui.')}
        ${faq('Siapa yang membaca aduan saya?', 'Pengelola dari Departemen Internal HMPS Informatika. Aduan pribadi hanya dapat dibuka oleh pengelola yang ditunjuk.')}
        ${faq('Bagaimana kalau kode tiket saya hilang?', 'Kode tidak dapat dipulihkan karena aduan bisa anonim. Silakan kirim aduan baru dan simpan kodenya dengan baik.')}
        ${faq('Aduan yang menyangkut pengurus himpunan?', 'Aduan itu ditandai dan ditangani terpisah supaya tidak diproses oleh pihak yang dilaporkan.')}
      </div>
    </div></section>

    <section class="cta-band"><div class="wrap"><div class="cta-box">
      <h2>Ada yang perlu disampaikan?</h2>
      <div class="actions"><a class="button button--dark" href="/aduan">Buat aduan <span aria-hidden="true">↗</span></a><a class="button button--ghost" href="/aduan#cek-status">Cek status</a></div>
    </div></div></section>`
}

function renderPublic(page = 'home') {
  shell(`
    ${page === 'home' ? homeHtml() : ''}

    ${page === 'aduan' ? `<section id="buat-aduan" class="form-section page-top">
      <div class="wrap section-grid">
        <div class="section-intro"><span class="section-number">01 / KIRIM</span><h2>Buat aduan</h2><p>Jelaskan kejadian dengan cukup rinci agar pengelola dapat menindaklanjuti. Anda bisa mengirim secara anonim.</p><div class="side-rule"></div><p class="small-copy">Jangan masukkan kata sandi atau data pribadi orang lain dalam isi aduan.</p></div>
        <form id="complaint-form" class="form-panel" novalidate>
          <div class="form-row"><label for="category">Kategori <span aria-hidden="true">*</span></label><select id="category" name="category" required><option value="">Pilih kanal aduan</option><option value="jurusan">Jurusan (akademik, fasilitas, dosen)</option><option value="himpunan">Himpunan (kegiatan, pengurus, keuangan)</option><option value="pribadi">Pribadi (mental health)</option></select></div>
          <div class="form-row"><label for="subject">Judul aduan <span id="subject-required" aria-hidden="true">*</span></label><input id="subject" name="subject" minlength="5" maxlength="120" required placeholder="Ringkas masalah dalam satu kalimat"></div>
          <div class="form-row"><label for="description">Isi aduan <span aria-hidden="true">*</span></label><textarea id="description" name="description" minlength="20" maxlength="5000" rows="6" required placeholder="Apa yang terjadi, di mana, dan kapan?"></textarea></div>
          <label class="check-row" for="is_anonymous"><input type="checkbox" id="is_anonymous" name="is_anonymous" checked><span><strong>Kirim secara anonim</strong><br>Nama dan kontak tidak disimpan. Anda tetap bisa memantau lewat kode tiket.</span></label><div id="identity" hidden><div class="form-pair"><div class="form-row"><label for="reporter_name">Nama <span class="optional">Opsional</span></label><input id="reporter_name" name="reporter_name" maxlength="100" autocomplete="name" placeholder="Nama Anda"></div><div class="form-row"><label for="contact">Kontak <span class="optional">Opsional</span></label><input id="contact" name="contact" maxlength="200" placeholder="Email atau nomor yang bisa dihubungi"></div></div></div><div id="extra-himpunan" hidden><label class="check-row" for="involves_officials"><input type="checkbox" id="involves_officials" name="involves_officials"><span>Aduan ini menyangkut pengurus atau orang tertentu di himpunan. Aduan akan diberi penanda khusus untuk pengelola.</span></label></div><div id="extra-pribadi" hidden><p class="notice">Ruang ini untuk didengar dan diarahkan ke bantuan yang tepat, bukan pengganti psikolog atau psikiater. Jika Anda dalam bahaya sekarang, hubungi 112 jika tersedia, 119 untuk darurat kesehatan, atau pergi ke fasilitas kesehatan terdekat.</p><label class="check-row" for="is_urgent"><input type="checkbox" id="is_urgent" name="is_urgent"><span>Saya butuh ditanggapi segera.</span></label></div>
          <div class="trap" aria-hidden="true"><label for="website">Situs web</label><input id="website" name="website" tabindex="-1" autocomplete="off"></div>
          <p id="submit-message" class="message" role="status" aria-live="polite" hidden></p>
          <button class="button button--accent" type="submit">Kirim aduan <span aria-hidden="true">↗</span></button>
          <p class="form-hint">Kode tiket muncul setelah aduan tersimpan. Simpan kode tersebut.</p>
        </form>
      </div>
    </section>` : ''}

    ${page === 'aduan' ? `<section id="cek-status" class="status-section">
      <div class="wrap status-grid"><div><span class="section-number">02 / PANTAU</span><h2>Periksa status tiket</h2><p>Masukkan kode yang diterima setelah mengirim aduan. Status dan catatan pengelola akan tampil di sini.</p></div><form id="status-form" class="status-form"><label for="ticket_code">Kode tiket</label><div class="status-input-row"><input id="ticket_code" name="ticket_code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="SI-…" required><button class="button button--dark" type="submit">Cek status <span aria-hidden="true">↗</span></button></div><p id="status-message" class="message" role="status" aria-live="polite" hidden></p><div id="status-result" hidden></div></form></div>
    </section>` : ''}
  `)
  if (page === 'home') mountCrowdHero(document.querySelector('.ticket-visual'))
  if (page === 'aduan') {

  const form = document.querySelector('#complaint-form')
  const syncForm = () => {
    const cat = form.elements.category.value
    form.elements.subject.required = cat !== 'pribadi'
    document.querySelector('#subject-required').hidden = cat === 'pribadi'
    form.elements.subject.placeholder = cat === 'pribadi' ? 'Judul (boleh dikosongkan)' : 'Ringkas masalah dalam satu kalimat'
    form.elements.description.minLength = cat === 'pribadi' ? 10 : 20
    document.querySelector('#extra-himpunan').hidden = cat !== 'himpunan'
    document.querySelector('#extra-pribadi').hidden = cat !== 'pribadi'
    document.querySelector('#identity').hidden = form.elements.is_anonymous.checked
  }
  form.elements.category.addEventListener('change', syncForm)
  form.elements.is_anonymous.addEventListener('change', syncForm)
  const preset = new URLSearchParams(window.location.search).get('kanal')
  if (['jurusan', 'himpunan', 'pribadi'].includes(preset)) { form.elements.category.value = preset; syncForm() }
  let openedAt = Date.now()
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const message = document.querySelector('#submit-message')
    if (!form.reportValidity()) return
    if (form.elements.website.value || Date.now() - openedAt < 3000) {
      showMessage(message, 'Tunggu sebentar, lalu kirim aduan kembali.')
      return
    }
    if (!supabase) return showMessage(message, 'Koneksi Supabase belum diatur. Hubungi pengelola.')
    const button = form.querySelector('button[type="submit"]')
    button.disabled = true
    const category = form.elements.category.value
    const { data, error } = await supabase.rpc('submit_complaint', {
      p_category: category,
      p_subject: form.elements.subject.value,
      p_description: form.elements.description.value,
      p_is_anonymous: form.elements.is_anonymous.checked,
      p_reporter_name: form.elements.reporter_name.value || null,
      p_contact: form.elements.contact.value || null,
      p_is_urgent: form.elements.is_urgent.checked,
      p_involves_officials: form.elements.involves_officials.checked,
    })
    button.disabled = false
    if (error || !data?.ok) return showMessage(message, data?.error || errorText(error))
    showTicket(message, data.ticket_code, category)
    form.reset()
    syncForm()
    openedAt = Date.now()
  })
  }

  if (page === 'aduan') {
  document.querySelector('#status-form').addEventListener('submit', async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const message = document.querySelector('#status-message')
    const result = document.querySelector('#status-result')
    result.hidden = true
    message.hidden = true
    if (!supabase) return showMessage(message, 'Koneksi Supabase belum diatur. Hubungi pengelola.')
    const button = form.querySelector('button')
    button.disabled = true
    const { data, error } = await supabase.rpc('get_ticket_status', { p_ticket_code: form.elements.ticket_code.value.trim().toUpperCase() })
    button.disabled = false
    if (error || !data?.ok) return showMessage(message, data?.error || errorText(error))
    result.replaceChildren()
    result.className = 'status-result'
    const heading = document.createElement('h3')
    heading.textContent = data.subject
    const badge = document.createElement('span')
    badge.className = 'status-badge'
    badge.textContent = statuses[data.status] || data.status
    const meta = document.createElement('p')
    meta.textContent = `${categories[data.category] || data.category} · Dikirim ${formatDate(data.created_at)}`
    result.append(heading, badge, meta)
    const replies = Array.isArray(data.replies) ? data.replies : []
    if (replies.length) {
      const title = document.createElement('h3')
      title.textContent = 'Tanggapan pengelola'
      result.append(title)
      replies.forEach((reply) => {
        const line = document.createElement('p')
        line.textContent = `${formatDate(reply.created_at)} — ${reply.body}`
        result.append(line)
      })
    }
    result.hidden = false
  })
  }
}

function formatDate(value) {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

async function renderAdmin() {
  ensureNoindex()
  shell('<section class="admin-section"><div class="wrap"><span class="section-number">RUANG PENGELOLA</span><h1>Dashboard aduan</h1><div id="admin-content"></div></div></section>', true)
  const content = document.querySelector('#admin-content')
  if (!supabase) return showMessage(content, 'Koneksi Supabase belum diatur. Isi variabel lingkungan.')
  const { data: { session }, error } = await supabase.auth.getSession()
  if (error) return showMessage(content, errorText(error))
  if (!session) return renderLogin(content)
  const { data: assurance, error: assuranceError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  if (assuranceError) return showMessage(content, errorText(assuranceError))
  if (assurance.currentLevel !== 'aal2') return renderMfa(content, assurance.nextLevel === 'aal2')
  const { data: role, error: roleError } = await supabase.rpc('admin_role')
  if (roleError || !role) {
    showMessage(content, 'Akun ini belum terdaftar sebagai admin. Hubungi pemilik proyek Supabase.')
    return
  }
  startIdleTimer()
  await renderComplaints(content, role)
}

async function renderMfa(content, enrolled) {
  let factorId
  let secret
  let qrCode
  const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors()
  if (factorsError) return showMessage(content, errorText(factorsError))
  const verified = factors?.totp?.[0]
  if (verified) {
    factorId = verified.id
    enrolled = true
  } else {
    for (const factor of factors?.all || []) {
      if (factor.factor_type === 'totp' && factor.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: factor.id })
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Suara Informatika' })
    if (error) return showMessage(content, errorText(error))
    factorId = data.id
    secret = data.totp.secret
    qrCode = data.totp.qr_code
  }
  content.replaceChildren()
  const form = document.createElement('form')
  form.className = 'login-form mfa-form'
  const heading = document.createElement('h2')
  heading.textContent = enrolled ? 'Verifikasi dua langkah' : 'Aktifkan verifikasi dua langkah'
  const explanation = document.createElement('p')
  explanation.textContent = enrolled
    ? 'Masukkan kode dari aplikasi autentikator Anda.'
    : 'Pindai kode QR dengan aplikasi autentikator. Simpan akses aplikasi tersebut sebelum melanjutkan.'
  form.append(heading, explanation)
  if (!enrolled) {
    const qr = document.createElement('img')
    qr.className = 'mfa-qr'
    qr.src = qrCode.startsWith('<svg') ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrCode)}` : qrCode
    qr.alt = 'Kode QR untuk menambahkan autentikator'
    const secretLine = document.createElement('p')
    secretLine.className = 'mfa-secret'
    secretLine.textContent = `Kode manual: ${secret}`
    form.append(qr, secretLine)
  }
  const label = document.createElement('label')
  label.className = 'mfa-code-label'
  label.textContent = 'Kode enam digit'
  const input = document.createElement('input')
  input.inputMode = 'numeric'
  input.autocomplete = 'one-time-code'
  input.pattern = '[0-9]{6}'
  input.maxLength = 6
  input.required = true
  label.append(input)
  const message = document.createElement('p')
  message.className = 'message'
  message.setAttribute('role', 'status')
  message.hidden = true
  const button = document.createElement('button')
  button.className = 'button button--accent'
  button.type = 'submit'
  button.textContent = 'Verifikasi kode'
  form.append(label, message, button)
  content.append(form)
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    button.disabled = true
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: input.value })
    button.disabled = false
    if (error) return showMessage(message, errorText(error))
    await renderAdmin()
  })
}

function renderLogin(content) {
  content.innerHTML = `<form id="login-form" class="login-form"><p>Masuk dengan akun admin yang dibuat di Supabase Auth.</p><div class="form-row"><label for="email">Email admin</label><input id="email" name="email" type="email" autocomplete="username" required></div><div class="form-row"><label for="password">Kata sandi</label><input id="password" name="password" type="password" autocomplete="current-password" required></div><p id="login-message" class="message" role="status" hidden></p><button class="button button--accent" type="submit">Masuk dashboard</button></form>`
  document.querySelector('#login-form').addEventListener('submit', async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const button = form.querySelector('button')
    button.disabled = true
    const { error } = await supabase.auth.signInWithPassword({ email: form.elements.email.value, password: form.elements.password.value })
    button.disabled = false
    if (error) return showMessage(document.querySelector('#login-message'), errorText(error))
    await renderAdmin()
  })
}

async function renderComplaints(content, role) {
  const { data, error } = await supabase.from('complaints').select('id,ticket_code,category,subject,description,is_anonymous,reporter_name,contact,is_urgent,involves_officials,theme,status,created_at').order('is_urgent', { ascending: false }).order('created_at', { ascending: false }).limit(100)
  if (error) return showMessage(content, errorText(error))
  content.replaceChildren()
  const overview = document.createElement('div')
  overview.className = 'admin-overview'
  const intro = document.createElement('div')
  intro.innerHTML = '<p class="admin-kicker">IKHTISAR ADUAN</p><h2>Pantau setiap laporan.</h2><p>Kelola tindak lanjut dan unduh arsip aduan dari satu tempat.</p>'
  const exportButton = document.createElement('button')
  exportButton.className = 'button button--dark admin-export'
  exportButton.type = 'button'
  exportButton.innerHTML = '<span aria-hidden="true">↓</span> Ekspor seluruh CSV'
  const exportMessage = document.createElement('p')
  exportMessage.className = 'admin-export-message'
  exportMessage.setAttribute('role', 'status')
  exportButton.addEventListener('click', () => exportComplaints(exportButton, exportMessage))
  const exportArea = document.createElement('div')
  exportArea.className = 'admin-export-area'
  exportArea.append(exportButton, exportMessage)
  overview.append(intro, exportArea)
  content.append(overview)
  const stats = document.createElement('div')
  stats.className = 'admin-stats'
  const updateStats = () => {
    const statItems = [
      ['Ditampilkan', data.length, 'Mendesak didahulukan'],
      ['Perlu ditinjau', data.filter((item) => item.status === 'baru').length, 'Status baru'],
      ['Dalam proses', data.filter((item) => ['diproses', 'menunggu_rapat'].includes(item.status)).length, 'Sedang ditangani'],
      ['Mendesak', data.filter((item) => item.is_urgent && item.status !== 'selesai').length, 'Belum selesai'],
      ['Selesai', data.filter((item) => item.status === 'selesai').length, 'Sudah ditutup'],
    ]
    stats.replaceChildren()
    statItems.forEach(([label, count, hint]) => {
      const card = document.createElement('div')
      card.className = 'admin-stat'
      const name = document.createElement('span')
      name.textContent = label
      const number = document.createElement('strong')
      number.textContent = count
      const detail = document.createElement('small')
      detail.textContent = hint
      card.append(name, number, detail)
      stats.append(card)
    })
  }
  updateStats()
  content.append(stats)
  const section = document.createElement('section')
  section.className = 'admin-workspace'
  const heading = document.createElement('div')
  heading.className = 'admin-workspace-heading'
  heading.innerHTML = '<div><p class="admin-kicker">DAFTAR LAPORAN</p><h2>Aduan masuk</h2></div>'
  const controls = document.createElement('div')
  controls.className = 'admin-controls'
  const search = document.createElement('input')
  search.type = 'search'
  search.placeholder = 'Cari kode, judul, atau pelapor'
  search.setAttribute('aria-label', 'Cari aduan')
  const filter = document.createElement('select')
  filter.setAttribute('aria-label', 'Filter status')
  filter.add(new Option('Semua status', ''))
  Object.entries(statuses).forEach(([value, label]) => filter.add(new Option(label, value)))
  const catFilter = document.createElement('select')
  catFilter.setAttribute('aria-label', 'Filter kanal')
  catFilter.add(new Option('Semua kanal', ''))
  Object.entries(categories).forEach(([value, label]) => catFilter.add(new Option(label, value)))
  controls.append(search)
  if (role === 'owner') controls.append(catFilter)
  controls.append(filter)
  heading.append(controls)
  const resultCount = document.createElement('p')
  resultCount.className = 'admin-result-count'
  const list = document.createElement('div')
  list.className = 'admin-list'
  const updateList = () => {
    const query = search.value.trim().toLocaleLowerCase('id-ID')
    const filtered = data.filter((item) => (!filter.value || item.status === filter.value) && (!catFilter.value || item.category === catFilter.value) &&
      [item.ticket_code, item.subject, item.reporter_name, item.theme].some((value) => String(value || '').toLocaleLowerCase('id-ID').includes(query)))
    resultCount.textContent = `${filtered.length} dari ${data.length} aduan · maksimal 100, mendesak didahulukan`
    list.replaceChildren()
    if (!filtered.length) {
      const empty = document.createElement('p')
      empty.className = 'admin-empty'
      empty.textContent = data.length ? 'Tidak ada aduan yang cocok.' : 'Belum ada aduan.'
      list.append(empty)
    } else filtered.forEach((complaint) => list.append(makeComplaintCard(complaint, () => {
      updateStats()
      if (filter.value) updateList()
    }, role)))
  }
  search.addEventListener('input', updateList)
  filter.addEventListener('change', updateList)
  catFilter.addEventListener('change', updateList)
  section.append(heading, resultCount, list)
  content.append(section)
  updateList()
}

async function exportComplaints(button, message) {
  button.disabled = true
  message.textContent = 'Menyiapkan CSV…'
  try {
    const items = []
    const pageSize = 1000
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await supabase.from('complaints')
        .select('id,ticket_code,category,subject,description,is_anonymous,reporter_name,contact,is_urgent,involves_officials,theme,status,created_at')
        .order('created_at', { ascending: false }).order('id', { ascending: false })
        .range(offset, offset + pageSize - 1)
      if (error) throw error
      items.push(...data)
      if (data.length < pageSize) break
    }
    const blob = new Blob([complaintsCsv(items, categories, statuses)], { type: 'text/csv;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `aduan-suara-informatika-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
    message.textContent = `${items.length} aduan diunduh.`
  } catch (error) {
    message.textContent = `Ekspor gagal: ${errorText(error)}`
  } finally {
    button.disabled = false
  }
}

const el = (tag, cls = '', text = '') => {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text) node.textContent = text
  return node
}

function checkbox(name, label, checked) {
  const wrap = el('label')
  const input = el('input')
  input.type = 'checkbox'
  input.name = name
  input.checked = Boolean(checked)
  wrap.append(input, document.createTextNode(label))
  return [wrap, input]
}

function makeComplaintCard(item, onSaved, role) {
  const article = el('article', 'admin-card')
  const head = el('div', 'admin-card-head')
  head.append(el('p', 'admin-card-meta', `${item.ticket_code} · ${categories[item.category]} · ${formatDate(item.created_at)}`))
  const badge = el('span')
  const flags = el('span')
  const paint = () => {
    badge.className = `admin-status admin-status--${item.status}`
    badge.textContent = statuses[item.status] || item.status
    flags.replaceChildren()
    if (item.is_urgent) flags.append(el('span', 'flag flag--urgent', 'Mendesak'))
    if (item.involves_officials) flags.append(el('span', 'flag', 'Menyangkut pengurus'))
  }
  paint()
  head.append(badge, flags)
  const description = el('p', 'admin-description', item.description)
  const reporter = el('p', 'admin-reporter', `Pelapor: ${item.is_anonymous ? 'Anonim' : item.reporter_name || 'Tanpa nama'}${item.contact ? ` · Kontak: ${item.contact}` : ''}`)

  const form = el('form', 'admin-update')
  const statusLabel = el('label', '', 'Status')
  const select = el('select')
  Object.entries(statuses).forEach(([value, label]) => select.add(new Option(label, value, false, item.status === value)))
  statusLabel.append(select)
  const themeLabel = el('label', '', 'Tema (untuk pengelompokan rapat)')
  const theme = el('input')
  theme.type = 'text'
  theme.maxLength = 60
  theme.value = item.theme || ''
  themeLabel.append(theme)
  const [urgentLabel, urgent] = checkbox('is_urgent', 'Mendesak', item.is_urgent)
  const [officialsLabel, officials] = checkbox('involves_officials', 'Menyangkut pengurus', item.involves_officials)
  const checks = el('div', 'admin-check-row')
  checks.append(urgentLabel, officialsLabel)
  const save = el('button', 'button button--dark', 'Simpan perubahan')
  save.type = 'submit'
  const message = el('p', 'message')
  message.hidden = true
  form.append(statusLabel, themeLabel, save, checks, message)
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    save.disabled = true
    const { data, error } = await supabase.rpc('update_complaint', {
      p_id: item.id, p_status: select.value, p_theme: theme.value || null,
      p_is_urgent: urgent.checked, p_involves_officials: officials.checked,
    })
    save.disabled = false
    const saved = data?.ok && !error
    showMessage(message, error ? errorText(error) : saved ? 'Perubahan tersimpan.' : data?.error, saved ? 'success' : 'error')
    if (saved) {
      Object.assign(item, { status: select.value, theme: theme.value || null, is_urgent: urgent.checked, involves_officials: officials.checked })
      paint()
      onSaved()
    }
  })

  const replies = el('details', 'admin-replies')
  replies.append(el('summary', '', 'Balasan dan catatan internal'))
  const thread = el('div')
  const replyForm = el('form', 'reply-form')
  const body = el('textarea')
  body.maxLength = 2000
  body.required = true
  body.placeholder = 'Tulis balasan'
  const [publicLabel, isPublic] = checkbox('is_public', 'Tampilkan ke pelapor (lewat kode tiket)', true)
  const send = el('button', 'button button--accent', 'Kirim balasan')
  send.type = 'submit'
  const replyMessage = el('p', 'message')
  replyMessage.hidden = true
  replyForm.append(body, publicLabel, send, replyMessage)
  replies.append(thread, replyForm)
  const loadReplies = async () => {
    const { data, error } = await supabase.from('complaint_replies').select('id,body,is_public,created_at').eq('complaint_id', item.id).order('created_at')
    thread.replaceChildren()
    if (error) return thread.append(el('p', 'message message--error', errorText(error)))
    if (!data.length) thread.append(el('p', 'admin-reporter', 'Belum ada balasan.'))
    data.forEach((reply) => {
      const box = el('div', `reply${reply.is_public ? '' : ' reply--internal'}`)
      box.append(el('small', '', `${reply.is_public ? 'Publik' : 'Internal'} · ${formatDate(reply.created_at)}`), document.createTextNode(reply.body))
      thread.append(box)
    })
  }
  let loaded = false
  replies.addEventListener('toggle', () => { if (replies.open && !loaded) { loaded = true; loadReplies() } })
  replyForm.addEventListener('submit', async (event) => {
    event.preventDefault()
    send.disabled = true
    const { data, error } = await supabase.rpc('add_reply', { p_complaint_id: item.id, p_body: body.value, p_is_public: isPublic.checked })
    send.disabled = false
    if (error || !data?.ok) return showMessage(replyMessage, data?.error || errorText(error))
    body.value = ''
    replyMessage.hidden = true
    loadReplies()
  })

  article.append(head, el('h2', '', item.subject), description, reporter, form, replies)
  if (role === 'owner') {
    const remove = el('button', 'admin-danger', 'Hapus aduan')
    remove.type = 'button'
    remove.addEventListener('click', async () => {
      if (!window.confirm('Hapus aduan ini secara permanen? Tindakan ini tidak bisa dibatalkan.')) return
      const { data, error } = await supabase.rpc('delete_complaint', { p_id: item.id })
      if (error || !data?.ok) return showMessage(message, data?.error || errorText(error))
      window.location.reload()
    })
    article.append(remove)
  }
  return article
}

function showTicket(node, code, category) {
  node.className = 'message message--success ticket-box'
  node.hidden = false
  const code_ = el('strong', 'ticket-code', code)
  const copy = el('button', '', 'Salin kode')
  copy.type = 'button'
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(code); copy.textContent = 'Tersalin ✓' } catch { copy.textContent = 'Salin manual' }
  })
  const download = el('button', '', 'Unduh .txt')
  download.type = 'button'
  download.addEventListener('click', () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([`Kode tiket Suara Informatika: ${code}
`], { type: 'text/plain' }))
    link.download = 'kode-tiket-suara-informatika.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
  })
  const actions = el('div', 'ticket-actions')
  actions.append(copy, download)
  node.replaceChildren(el('span', '', 'Aduan tersimpan. Kode tiket Anda:'), code_, actions,
    el('span', '', 'Simpan kode ini. Kode adalah satu-satunya cara memantau aduan dan tidak bisa dipulihkan.'))
  if (category === 'pribadi') {
    helpResources.forEach((item) => node.append(el('span', '', `${item.name}: ${item.detail}`)))
    node.append(el('span', '', 'Terima kasih sudah bercerita. Anda tidak sendirian.'))
  }
}

function ensureNoindex() {
  if (document.querySelector('meta[name="robots"]')) return
  const meta = document.createElement('meta')
  meta.name = 'robots'
  meta.content = 'noindex, nofollow'
  document.head.append(meta)
}

let idleStarted = false
let lastActive = Date.now()
function startIdleTimer() {
  if (idleStarted) return
  idleStarted = true
  ;['click', 'keydown', 'pointerdown', 'scroll'].forEach((name) => window.addEventListener(name, () => { lastActive = Date.now() }, { passive: true }))
  setInterval(async () => {
    if (Date.now() - lastActive < appConfig.idleMinutes * 60_000) return
    await supabase.auth.signOut()
    window.location.reload()
  }, 30_000)
}

const path = window.location.pathname.replace(/\/$/, '') || '/'
if (path === adminPath) renderAdmin()
else {
  if (path === '/buat-aduan' || path === '/cek-status') window.history.replaceState(null, '', path === '/cek-status' ? '/aduan#cek-status' : '/aduan')
  renderPublic(['/aduan', '/buat-aduan', '/cek-status'].includes(path) ? 'aduan' : 'home')
  const target = window.location.hash && document.getElementById(window.location.hash.slice(1))
  if (target) requestAnimationFrame(() => target.scrollIntoView())
}
