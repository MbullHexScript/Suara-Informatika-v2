import { supabase, categories, statuses, showMessage, errorText, formatDate } from '../shared.js'

export function ticketStatusHtml() {
  return `<section id="cek-status" class="status-section">
      <div class="wrap status-grid"><div><span class="section-number">02 / PANTAU</span><h2>Periksa status tiket</h2><p>Masukkan kode yang diterima setelah mengirim aduan. Status dan catatan pengelola akan tampil di sini.</p></div><form id="status-form" class="status-form"><label for="ticket_code">Kode tiket</label><div class="status-input-row"><input id="ticket_code" name="ticket_code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="SI-…" required><button class="button button--dark" type="submit">Cek status <span aria-hidden="true">↗</span></button></div><p id="status-message" class="message" role="status" aria-live="polite" hidden></p><div id="status-result" hidden></div></form></div>
    </section>`
}

export function mountTicketStatus() {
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
