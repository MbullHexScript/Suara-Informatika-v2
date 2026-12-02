import { supabase, categories, statuses, showMessage, errorText, formatDate } from '../shared.js'

export function ticketStatusHtml() {
  return `<section id="cek-status" class="status-section">
      <div class="wrap status-grid"><div><span class="section-number">02 / PANTAU</span><h2>Periksa status tiket</h2><p>Masukkan kode yang diterima setelah mengirim aduan. Status dan catatan pengelola akan tampil di sini.</p></div><form id="status-form" class="status-form"><label for="ticket_code">Kode tiket</label><div class="status-input-row"><input id="ticket_code" name="ticket_code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="SI-…" required><button class="button button--dark" type="submit"><span class="button-label">Cek status</span><span class="button-symbol" aria-hidden="true">↗</span></button></div><p class="status-hint">Tempel kode tiket lengkap yang Anda simpan setelah mengirim aduan.</p><p id="status-message" class="message" role="status" aria-live="polite" hidden></p><div id="status-result" role="region" aria-label="Hasil status tiket" tabindex="-1" hidden></div></form></div>
    </section>`
}

export function mountTicketStatus() {
  const statusForm = document.querySelector('#status-form')
  statusForm.elements.ticket_code.addEventListener('input', () => {
    document.querySelector('#status-result').hidden = true
    document.querySelector('#status-message').hidden = true
  })
  statusForm.addEventListener('submit', async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const message = document.querySelector('#status-message')
    const result = document.querySelector('#status-result')
    const button = form.querySelector('button')
    if (button.disabled) return
    result.hidden = true
    message.hidden = true
    if (!supabase) return showMessage(message, 'Koneksi Supabase belum diatur. Hubungi pengelola.')
    button.disabled = true
    button.dataset.state = 'loading'
    button.querySelector('.button-label').textContent = 'Memeriksa…'
    form.setAttribute('aria-busy', 'true')
    form.elements.ticket_code.readOnly = true
    let data
    try {
      const response = await supabase.rpc('get_ticket_status', { p_ticket_code: form.elements.ticket_code.value.trim().toUpperCase() })
      if (response.error || !response.data?.ok) return showMessage(message, response.data?.error || errorText(response.error))
      data = response.data
    } catch (error) {
      return showMessage(message, errorText(error))
    } finally {
      form.removeAttribute('aria-busy')
      form.elements.ticket_code.readOnly = false
      button.disabled = false
      button.dataset.state = ''
      button.querySelector('.button-label').textContent = 'Cek status'
    }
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
    result.focus()
  })
}
