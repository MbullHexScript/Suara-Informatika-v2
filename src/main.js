import { createClient } from '@supabase/supabase-js'
import './style.css'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
const adminPath = normalizeAdminPath(import.meta.env.VITE_ADMIN_PATH || '/pengelola')
const supabase = url && key ? createClient(url, key) : null
const app = document.querySelector('#app')
const categories = { akademik: 'Akademik', fasilitas: 'Fasilitas', layanan: 'Layanan', lainnya: 'Lainnya' }
const statuses = { diterima: 'Diterima', ditinjau: 'Ditinjau', ditindaklanjuti: 'Ditindaklanjuti', selesai: 'Selesai' }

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
        <a class="brand" href="/" aria-label="Suara Informatika, beranda"><span class="brand-mark">S<span>.</span></span><span>Suara<br>Informatika</span></a>
        <nav aria-label="Navigasi utama">
          <a href="/#buat-aduan">Buat aduan</a>
          <a href="/#cek-status">Cek status</a>
          ${isAdmin ? '<button id="sign-out" class="nav-action" type="button">Keluar</button>' : ''}
        </nav>
      </div>
    </header>
    <main id="main">${content}</main>
    <footer class="site-footer"><div class="wrap footer-inner"><span>Suara Informatika</span><span>Simpan kode tiket untuk memeriksa perkembangan aduan.</span></div></footer>
  `
  document.querySelector('#sign-out')?.addEventListener('click', async () => {
    await supabase.auth.signOut()
    window.location.reload()
  })
}

function renderPublic() {
  shell(`
    <section class="hero" data-enter>
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <p class="eyebrow"><span class="eyebrow-line"></span>Ruang aduan Informatika</p>
          <h1>Sampaikan aduan.<br><em>Pantau tindak lanjutnya.</em></h1>
          <p class="hero-lead">Tulis hal yang perlu diperhatikan. Setelah terkirim, Anda mendapat kode tiket untuk memeriksa status tanpa membuat akun.</p>
          <a class="button button--dark" href="#buat-aduan">Buat aduan <span aria-hidden="true">↗</span></a>
          <p class="hero-footnote">Empat kategori aduan. Satu kode untuk setiap laporan.</p>
        </div>
        <div class="ticket-visual" aria-hidden="true">
          <div class="visual-top"><span>SUARA / INFORMATIKA</span><span>01 — 04</span></div>
          <div class="visual-middle"><span class="visual-symbol">“</span><span class="visual-lines"><i></i><i></i><i></i></span></div>
          <div class="visual-bottom"><span>ADUAN DITERIMA</span><strong>SI-••••••••</strong></div>
          <div class="visual-orbit"></div>
        </div>
      </div>
    </section>

    <section id="buat-aduan" class="form-section">
      <div class="wrap section-grid">
        <div class="section-intro"><span class="section-number">01 / KIRIM</span><h2>Buat aduan</h2><p>Jelaskan kejadian dengan cukup rinci agar pengelola dapat menindaklanjuti. Nama dan kontak boleh dikosongkan.</p><div class="side-rule"></div><p class="small-copy">Jangan masukkan kata sandi atau data pribadi orang lain dalam isi aduan.</p></div>
        <form id="complaint-form" class="form-panel" novalidate>
          <div class="form-row"><label for="category">Kategori <span aria-hidden="true">*</span></label><select id="category" name="category" required><option value="">Pilih kategori</option><option value="akademik">Akademik</option><option value="fasilitas">Fasilitas</option><option value="layanan">Layanan</option><option value="lainnya">Lainnya</option></select></div>
          <div class="form-row"><label for="subject">Judul aduan <span aria-hidden="true">*</span></label><input id="subject" name="subject" minlength="5" maxlength="120" required placeholder="Ringkas masalah dalam satu kalimat"></div>
          <div class="form-row"><label for="description">Isi aduan <span aria-hidden="true">*</span></label><textarea id="description" name="description" minlength="20" maxlength="5000" rows="6" required placeholder="Apa yang terjadi, di mana, dan kapan?"></textarea></div>
          <div class="form-pair"><div class="form-row"><label for="reporter_name">Nama <span class="optional">Opsional</span></label><input id="reporter_name" name="reporter_name" maxlength="100" autocomplete="name" placeholder="Nama Anda"></div><div class="form-row"><label for="contact">Kontak <span class="optional">Opsional</span></label><input id="contact" name="contact" maxlength="200" placeholder="Email atau nomor yang bisa dihubungi"></div></div>
          <div class="trap" aria-hidden="true"><label for="website">Situs web</label><input id="website" name="website" tabindex="-1" autocomplete="off"></div>
          <p id="submit-message" class="message" role="status" aria-live="polite" hidden></p>
          <button class="button button--accent" type="submit">Kirim aduan <span aria-hidden="true">↗</span></button>
          <p class="form-hint">Kode tiket muncul setelah aduan tersimpan. Simpan kode tersebut.</p>
        </form>
      </div>
    </section>

    <section id="cek-status" class="status-section">
      <div class="wrap status-grid"><div><span class="section-number">02 / PANTAU</span><h2>Periksa status tiket</h2><p>Masukkan kode yang diterima setelah mengirim aduan. Status dan catatan pengelola akan tampil di sini.</p></div><form id="status-form" class="status-form"><label for="ticket_code">Kode tiket</label><div class="status-input-row"><input id="ticket_code" name="ticket_code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="SI-…" required><button class="button button--dark" type="submit">Cek status <span aria-hidden="true">↗</span></button></div><p id="status-message" class="message" role="status" aria-live="polite" hidden></p><div id="status-result" hidden></div></form></div>
    </section>
  `)

  const form = document.querySelector('#complaint-form')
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
    const { data, error } = await supabase.rpc('submit_complaint', {
      p_category: form.elements.category.value,
      p_subject: form.elements.subject.value,
      p_description: form.elements.description.value,
      p_reporter_name: form.elements.reporter_name.value || null,
      p_contact: form.elements.contact.value || null,
    })
    button.disabled = false
    if (error || !data?.ok) return showMessage(message, data?.error || errorText(error))
    showMessage(message, `Aduan tersimpan. Kode tiket: ${data.ticket_code}. Salin dan simpan kode ini.`, 'success')
    document.querySelector('#ticket_code').value = data.ticket_code
    form.reset()
    openedAt = Date.now()
  })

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
    if (data.admin_note) {
      const note = document.createElement('p')
      note.textContent = `Catatan pengelola: ${data.admin_note}`
      result.append(note)
    }
    result.hidden = false
  })
}

function formatDate(value) {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

async function renderAdmin() {
  shell('<section class="admin-section"><div class="wrap"><span class="section-number">PENGELOLA</span><h1>Dashboard aduan</h1><div id="admin-content"></div></div></section>', true)
  const content = document.querySelector('#admin-content')
  if (!supabase) return showMessage(content, 'Koneksi Supabase belum diatur. Isi variabel lingkungan.')
  const { data: { session }, error } = await supabase.auth.getSession()
  if (error) return showMessage(content, errorText(error))
  if (!session) return renderLogin(content)
  const { data: assurance, error: assuranceError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  if (assuranceError) return showMessage(content, errorText(assuranceError))
  if (assurance.currentLevel !== 'aal2') return renderMfa(content, assurance.nextLevel === 'aal2')
  const { data: allowed, error: roleError } = await supabase.rpc('is_admin')
  if (roleError || !allowed) {
    showMessage(content, 'Akun ini belum terdaftar sebagai admin. Hubungi pemilik proyek Supabase.')
    return
  }
  await renderComplaints(content)
}

async function renderMfa(content, enrolled) {
  let factorId
  let secret
  let qrCode
  if (enrolled) {
    const { data, error } = await supabase.auth.mfa.listFactors()
    if (error) return showMessage(content, errorText(error))
    factorId = data?.totp?.[0]?.id
    if (!factorId) return showMessage(content, 'Faktor MFA tidak ditemukan. Hubungi pengelola Supabase.')
  } else {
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

async function renderComplaints(content) {
  const { data, error } = await supabase.from('complaints').select('id,ticket_code,category,subject,description,reporter_name,contact,status,admin_note,created_at').order('created_at', { ascending: false }).limit(100)
  if (error) return showMessage(content, errorText(error))
  content.replaceChildren()
  const summary = document.createElement('p')
  summary.className = 'admin-summary'
  summary.textContent = `${data.length} aduan terbaru · maksimal 100 ditampilkan`
  content.append(summary)
  if (!data.length) {
    const empty = document.createElement('p')
    empty.textContent = 'Belum ada aduan.'
    content.append(empty)
    return
  }
  const list = document.createElement('div')
  list.className = 'admin-list'
  data.forEach((complaint) => list.append(makeComplaintCard(complaint)))
  content.append(list)
}

function makeComplaintCard(item) {
  const article = document.createElement('article')
  article.className = 'admin-card'
  const meta = document.createElement('p')
  meta.className = 'admin-card-meta'
  meta.textContent = `${item.ticket_code} · ${categories[item.category]} · ${formatDate(item.created_at)}`
  const title = document.createElement('h2')
  title.textContent = item.subject
  const description = document.createElement('p')
  description.className = 'admin-description'
  description.textContent = item.description
  const reporter = document.createElement('p')
  reporter.className = 'admin-reporter'
  reporter.textContent = `Pelapor: ${item.reporter_name || 'Anonim'}${item.contact ? ` · Kontak: ${item.contact}` : ''}`
  const form = document.createElement('form')
  form.className = 'admin-update'
  const statusLabel = document.createElement('label')
  statusLabel.textContent = 'Status'
  const select = document.createElement('select')
  select.name = 'status'
  Object.entries(statuses).forEach(([value, label]) => {
    const option = new Option(label, value, false, item.status === value)
    select.add(option)
  })
  statusLabel.append(select)
  const noteLabel = document.createElement('label')
  noteLabel.textContent = 'Catatan untuk pelapor'
  const note = document.createElement('textarea')
  note.name = 'note'
  note.rows = 3
  note.maxLength = 2000
  note.value = item.admin_note || ''
  noteLabel.append(note)
  const button = document.createElement('button')
  button.className = 'button button--dark'
  button.type = 'submit'
  button.textContent = 'Simpan perubahan'
  const message = document.createElement('p')
  message.className = 'message'
  message.setAttribute('role', 'status')
  message.hidden = true
  form.append(statusLabel, noteLabel, button, message)
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    button.disabled = true
    const { data, error } = await supabase.rpc('update_complaint_status', { p_id: item.id, p_status: select.value, p_admin_note: note.value || null })
    button.disabled = false
    showMessage(message, error ? errorText(error) : data?.ok ? 'Perubahan tersimpan.' : data?.error, data?.ok && !error ? 'success' : 'error')
  })
  article.append(meta, title, description, reporter, form)
  return article
}

if (window.location.pathname.replace(/\/$/, '') === adminPath) renderAdmin()
else renderPublic()
