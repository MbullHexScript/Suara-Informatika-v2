import { helpResources } from '../config.js'
import { el } from '../shared.js'

export function showTicket(node, code, category) {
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

