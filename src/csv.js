const columns = [
  ['ticket_code', 'Kode tiket'], ['created_at', 'Tanggal masuk'], ['category', 'Kategori'],
  ['subject', 'Judul'], ['description', 'Isi aduan'], ['is_anonymous', 'Anonim'],
  ['reporter_name', 'Nama pelapor'], ['contact', 'Kontak'], ['is_urgent', 'Mendesak'],
  ['involves_officials', 'Menyangkut pengurus'], ['theme', 'Tema'], ['status', 'Status'],
]
const flags = new Set(['is_anonymous', 'is_urgent', 'involves_officials'])

function cell(value) {
  let text = String(value ?? '').replaceAll('\0', '')
  if (/^[\s]*[=+\-@]/u.test(text)) text = `'${text}`
  return `"${text.replaceAll('"', '""')}"`
}

export function complaintsCsv(items, categories, statuses) {
  const rows = items.map((item) => columns.map(([key]) => {
    const value = key === 'category' ? categories[item[key]] || item[key]
      : key === 'status' ? statuses[item[key]] || item[key]
        : flags.has(key) ? (item[key] ? 'Ya' : 'Tidak')
          : item[key]
    return cell(value)
  }).join(','))
  return `\uFEFF${columns.map(([, label]) => cell(label)).join(',')}\r\n${rows.join('\r\n')}\r\n`
}
