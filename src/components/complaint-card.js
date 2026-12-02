import { supabase, categories, statuses, showMessage, errorText, formatDate, el } from '../shared.js'

function checkbox(name, label, checked) {
  const wrap = el('label')
  const input = el('input')
  input.type = 'checkbox'
  input.name = name
  input.checked = Boolean(checked)
  wrap.append(input, document.createTextNode(label))
  return [wrap, input]
}

export function makeComplaintCard(item, onSaved, role) {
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

