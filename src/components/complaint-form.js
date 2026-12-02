import { supabase, showMessage, errorText } from '../shared.js'
import { showTicket } from './ticket-box.js'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import RotatingText from './ui/rotating-text'

let headingRoot

export function unmountComplaintHeading() {
  headingRoot?.unmount()
  headingRoot = null
}

export function complaintFormHtml() {
  return `<section id="buat-aduan" class="form-section page-top">
      <div class="wrap section-grid">
        <div class="section-intro"><span class="section-number"></span><h2 class="complaint-heading">Sampaikan <span id="rotating-complaint-text">aduan</span></h2><p>Jelaskan kejadian dengan cukup rinci agar pengelola dapat menindaklanjuti. Anda bisa mengirim secara anonim.</p><div class="side-rule"></div><p class="small-copy">Jangan masukkan kata sandi atau data pribadi orang lain dalam isi aduan.</p></div>
        <form id="complaint-form" class="form-panel" novalidate>
          <fieldset class="channel-fieldset" aria-describedby="channel-detail"><legend>Kanal aduan <span aria-hidden="true">*</span></legend><div class="channel-choices">
            <label class="channel-choice"><input type="radio" name="category" value="jurusan" aria-label="Jurusan" required><span class="channel-choice-ui"><small>01</small><strong>Jurusan</strong></span></label>
            <label class="channel-choice"><input type="radio" name="category" value="himpunan" aria-label="Himpunan" required><span class="channel-choice-ui"><small>02</small><strong>Himpunan</strong></span></label>
            <label class="channel-choice"><input type="radio" name="category" value="pribadi" aria-label="Pribadi" required><span class="channel-choice-ui"><small>03</small><strong>Pribadi</strong></span></label>
          </div><p id="channel-detail" class="channel-detail" aria-live="polite">Pilih kanal yang sesuai agar aduan ditangani pengelola yang tepat.</p></fieldset>
          <div class="form-row"><label for="subject">Judul aduan <span id="subject-required" aria-hidden="true">*</span></label><input id="subject" name="subject" minlength="5" maxlength="120" required placeholder="Ringkas masalah dalam satu kalimat"></div>
          <div class="form-row"><label for="description">Isi aduan <span aria-hidden="true">*</span></label><textarea id="description" name="description" minlength="20" maxlength="5000" rows="6" required placeholder="Apa yang terjadi, di mana, dan kapan?" aria-describedby="description-min"></textarea><div class="field-meta"><span id="description-min">Minimal 20 karakter</span><output id="description-count" for="description">0 / 5.000</output></div></div>
          <label class="check-row" for="is_anonymous"><input type="checkbox" id="is_anonymous" name="is_anonymous" checked><span><strong>Kirim secara anonim</strong><br>Nama dan kontak tidak disimpan. Anda tetap bisa memantau lewat kode tiket.</span></label><div id="identity" hidden><div class="form-pair"><div class="form-row"><label for="reporter_name">Nama <span class="optional">Opsional</span></label><input id="reporter_name" name="reporter_name" maxlength="100" autocomplete="name" placeholder="Nama Anda"></div><div class="form-row"><label for="contact">Kontak <span class="optional">Opsional</span></label><input id="contact" name="contact" maxlength="200" placeholder="Email atau nomor yang bisa dihubungi"></div></div></div><div id="extra-himpunan" hidden><label class="check-row" for="involves_officials"><input type="checkbox" id="involves_officials" name="involves_officials"><span>Aduan ini menyangkut pengurus atau orang tertentu di himpunan. Aduan akan diberi penanda khusus untuk pengelola.</span></label></div><div id="extra-pribadi" hidden><p class="notice">Ruang ini untuk didengar dan diarahkan ke bantuan yang tepat, bukan pengganti psikolog atau psikiater. Jika Anda dalam bahaya sekarang, hubungi 112 jika tersedia, 119 untuk darurat kesehatan, atau pergi ke fasilitas kesehatan terdekat.</p><label class="check-row" for="is_urgent"><input type="checkbox" id="is_urgent" name="is_urgent"><span>Saya butuh ditanggapi segera.</span></label></div>
          <div class="trap" aria-hidden="true"><label for="website">Situs web</label><input id="website" name="website" tabindex="-1" autocomplete="off"></div>
          <p id="submit-message" class="message" role="status" aria-live="polite" hidden></p>
          <button class="button button--accent" type="submit"><span class="button-label">Kirim aduan</span><span class="button-symbol" aria-hidden="true">↗</span></button>
          <p class="form-hint">Kode tiket muncul setelah aduan tersimpan. Simpan kode tersebut.</p>
          <div id="ticket-result" role="status" aria-live="polite" tabindex="-1" hidden></div>
        </form>
      </div>
    </section>`
}

export function mountComplaintForm() {
  headingRoot = createRoot(document.querySelector('#rotating-complaint-text'))
  headingRoot.render(createElement(RotatingText, {
    texts: ['aduan', 'keluhan', 'saran', 'cerita'],
    effect: 'slide',
    direction: 'up',
    splitBy: 'words',
    rotationInterval: 2800,
    auto: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    mainClassName: 'complaint-rotating-text',
    splitLevelClassName: 'overflow-hidden',
  }))
  const form = document.querySelector('#complaint-form')
  const description = form.elements.description
  const descriptionCount = document.querySelector('#description-count')
  const channelDetail = document.querySelector('#channel-detail')
  const channelDescriptions = {
    jurusan: 'Untuk akademik, fasilitas, dan dosen.',
    himpunan: 'Untuk kegiatan, pengurus, dan keuangan himpunan.',
    pribadi: 'Untuk cerita pribadi dan kebutuhan dukungan mental.',
  }
  const syncForm = () => {
    const cat = form.elements.category.value
    channelDetail.textContent = channelDescriptions[cat] || 'Pilih kanal yang sesuai agar aduan ditangani pengelola yang tepat.'
    form.elements.subject.required = cat !== 'pribadi'
    document.querySelector('#subject-required').hidden = cat === 'pribadi'
    form.elements.subject.placeholder = cat === 'pribadi' ? 'Judul (boleh dikosongkan)' : 'Ringkas masalah dalam satu kalimat'
    description.minLength = cat === 'pribadi' ? 10 : 20
    document.querySelector('#description-min').textContent = `Minimal ${description.minLength} karakter`
    document.querySelector('#extra-himpunan').hidden = cat !== 'himpunan'
    document.querySelector('#extra-pribadi').hidden = cat !== 'pribadi'
    document.querySelector('#identity').hidden = form.elements.is_anonymous.checked
  }
  description.addEventListener('input', () => { descriptionCount.textContent = `${description.value.length.toLocaleString('id-ID')} / 5.000` })
  form.querySelectorAll('input[name="category"]').forEach((radio) => radio.addEventListener('change', syncForm))
  form.elements.is_anonymous.addEventListener('change', syncForm)
  const preset = new URLSearchParams(window.location.search).get('kanal')
  if (['jurusan', 'himpunan', 'pribadi'].includes(preset)) { form.elements.category.value = preset; syncForm() }
  else syncForm()
  let openedAt = Date.now()
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const message = document.querySelector('#submit-message')
    const ticketResult = document.querySelector('#ticket-result')
    const button = form.querySelector('button[type="submit"]')
    if (button.disabled) return
    if (!form.reportValidity()) return
    if (form.elements.website.value || Date.now() - openedAt < 3000) {
      showMessage(message, 'Tunggu sebentar, lalu kirim aduan kembali.')
      return
    }
    if (!supabase) return showMessage(message, 'Koneksi Supabase belum diatur. Hubungi pengelola.')
    message.hidden = true
    button.disabled = true
    button.dataset.state = 'loading'
    button.querySelector('.button-label').textContent = 'Mengirim…'
    form.setAttribute('aria-busy', 'true')
    const category = form.elements.category.value
    let sent = false
    try {
      const { data, error } = await supabase.rpc('submit_complaint', {
        p_category: category,
        p_subject: form.elements.subject.value,
        p_description: description.value,
        p_is_anonymous: form.elements.is_anonymous.checked,
        p_reporter_name: form.elements.reporter_name.value || null,
        p_contact: form.elements.contact.value || null,
        p_is_urgent: form.elements.is_urgent.checked,
        p_involves_officials: form.elements.involves_officials.checked,
      })
      if (error || !data?.ok) return showMessage(message, data?.error || errorText(error))
      showTicket(ticketResult, data.ticket_code, category)
      ticketResult.focus()
      form.reset()
      descriptionCount.textContent = '0 / 5.000'
      syncForm()
      openedAt = Date.now()
      sent = true
    } catch (error) {
      showMessage(message, errorText(error))
    } finally {
      form.removeAttribute('aria-busy')
      button.dataset.state = sent ? 'success' : ''
      button.querySelector('.button-label').textContent = sent ? 'Terkirim' : 'Kirim aduan'
      button.querySelector('.button-symbol').textContent = sent ? '✓' : '↗'
      if (sent) window.setTimeout(() => {
        button.dataset.state = ''
        button.querySelector('.button-label').textContent = 'Kirim aduan'
        button.querySelector('.button-symbol').textContent = '↗'
        button.disabled = false
      }, 1400)
      else button.disabled = false
    }
  })
}
