import assert from 'node:assert/strict'
import test from 'node:test'
import { complaintsCsv } from './csv.js'

test('CSV aman dibuka di spreadsheet dan menjaga koma, kutip, serta baris baru', () => {
  const csv = complaintsCsv([{
    ticket_code: 'SI-123', created_at: '2026-12-01T00:00:00Z', category: 'fasilitas',
    subject: '=SUM(1,1)', description: 'AC "rusak",\nruang 2',
    reporter_name: 'Naufal', contact: '+628123', status: 'diterima', admin_note: null,
  }], { fasilitas: 'Fasilitas' }, { diterima: 'Diterima' })
  assert.ok(csv.startsWith('\uFEFF"Kode tiket"'))
  assert.ok(csv.includes('"\'=SUM(1,1)"'))
  assert.ok(csv.includes('"AC ""rusak"",\nruang 2"'))
  assert.ok(csv.includes('"\'+628123"'))
  assert.ok(csv.endsWith('"Diterima",""\r\n'))
})
