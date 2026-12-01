import assert from 'node:assert/strict'
import test from 'node:test'
import { complaintsCsv } from './csv.js'

test('CSV aman dibuka di spreadsheet dan menjaga koma, kutip, serta baris baru', () => {
  const csv = complaintsCsv([{
    ticket_code: 'SI-123', created_at: '2026-12-01T00:00:00Z', category: 'himpunan',
    subject: '=SUM(1,1)', description: 'AC "rusak",\nruang 2', is_anonymous: false,
    reporter_name: 'Naufal', contact: '+628123', is_urgent: false, involves_officials: true,
    theme: null, status: 'baru',
  }], { himpunan: 'Himpunan' }, { baru: 'Baru' })
  assert.ok(csv.startsWith('\uFEFF"Kode tiket"'))
  assert.ok(csv.includes('"\'=SUM(1,1)"'))
  assert.ok(csv.includes('"AC ""rusak"",\nruang 2"'))
  assert.ok(csv.includes('"\'+628123"'))
  assert.ok(csv.includes('"Tidak","Ya","","Baru"'))
})
