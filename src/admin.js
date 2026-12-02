import { appConfig } from './config.js'
import { complaintsCsv } from './csv.js'
import { shell } from './components/shell.js'
import { makeComplaintCard } from './components/complaint-card.js'
import { supabase, categories, statuses, showMessage, errorText } from './shared.js'

export async function renderAdmin() {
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

