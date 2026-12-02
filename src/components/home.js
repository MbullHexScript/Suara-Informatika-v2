import { mountCrowdHero } from '../hero-crowd.js'

export function homeHtml() {
  const channel = (k, title, text, cls = '') => `<a class="channel ${cls}" href="/aduan?kanal=${k}"><h3>${title}</h3><p>${text}</p><span class="more">Buat aduan ↗</span></a>`
  const step = (n, title, text) => `<div class="step"><b>${n}</b><h3>${title}</h3><p>${text}</p></div>`
  const faq = (q, a) => `<details><summary>${q}</summary><p>${a}</p></details>`
  return `
    <section class="hero" data-enter>
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <h1>Sampaikan aduan.<br><em>Pantau tindak lanjutnya.</em></h1>
          <div class="hero-ctas">
            <a class="button button--dark" href="/aduan">Buat aduan <span aria-hidden="true">↗</span></a>
            <a class="button button--ghost" href="/aduan#cek-status">Cek status tiket</a>
          </div>
          <p class="hero-footnote">Ruang aduan mahasiswa Informatika. Anonim, tanpa akun, dengan satu kode untuk setiap laporan.</p>
        </div>
        <div class="ticket-visual" aria-hidden="true"></div>
      </div>
    </section>

    <section class="strip"><div class="wrap strip-grid">
      <div class="strip-item"><strong>Anonim</strong>Nama dan kontak boleh tidak diisi</div>
      <div class="strip-item"><strong>Tanpa akun</strong>Cukup simpan kode tiket</div>
      <div class="strip-item"><strong>Terpantau</strong>Lihat status dan tanggapan</div>
      <div class="strip-item"><strong>Terjaga</strong>Pengelola login dengan verifikasi 2 langkah</div>
    </div></section>

    <section class="home-section"><div class="wrap">
      <div class="home-head"><span class="section-number">KANAL ADUAN</span><h2>Pilih tempat aduanmu</h2><p>Tiga kanal supaya aduan sampai ke pihak yang tepat dan ditangani dengan cara yang sesuai.</p></div>
      <div class="channels">
        ${channel('jurusan', 'Jurusan', 'Akademik, fasilitas, jadwal, layanan dosen dan administrasi jurusan.')}
        ${channel('himpunan', 'Himpunan', 'Kegiatan, kinerja pengurus, komunikasi, dan keuangan himpunan.')}
        ${channel('pribadi', 'Pribadi · Mental Health', 'Ruang untuk bercerita dan didengar. Bukan pengganti psikolog atau psikiater, tapi kami bantu arahkan ke bantuan yang tepat.', 'channel--soft')}
      </div>
    </div></section>

    <section class="home-section"><div class="wrap">
      <div class="home-head"><span class="section-number">ALUR</span><h2>Cara kerjanya</h2></div>
      <div class="steps">
        ${step('01', 'Tulis aduan', 'Pilih kanal, jelaskan kejadiannya, dan tentukan mau anonim atau tidak.')}
        ${step('02', 'Simpan kode tiket', 'Kode muncul sekali setelah terkirim. Itu satu-satunya kunci untuk memantau.')}
        ${step('03', 'Ditinjau pengelola', 'Aduan dibaca, dikelompokkan, dan dibawa ke pihak terkait atau rapat himpunan.')}
        ${step('04', 'Pantau status', 'Masukkan kode di halaman Cek status untuk melihat perkembangan dan tanggapan.')}
      </div>
    </div></section>

    <section class="privacy-band"><div class="wrap privacy-grid">
      <div><span class="section-number">PRIVASI</span><h2>Aduanmu dijaga, bukan dipamerkan.</h2></div>
      <ul>
        <li><strong>Tanpa pelacakan di database</strong>Aplikasi tidak menyimpan alamat IP atau data perangkat pelapor.</li>
        <li><strong>Akses terbatas</strong>Hanya pengelola terdaftar yang bisa membuka aduan, dan aduan pribadi hanya untuk pengelola yang ditunjuk.</li>
        <li><strong>Pengelola terverifikasi</strong>Halaman pengelola dilindungi login dengan verifikasi dua langkah.</li>
      </ul>
    </div></section>

    <section class="home-section"><div class="wrap">
      <div class="home-head"><span class="section-number">FAQ</span><h2>Pertanyaan umum</h2></div>
      <div class="faq">
        ${faq('Apakah aduan saya benar-benar anonim?', 'Jika Anda memilih anonim, nama dan kontak tidak disimpan. Tulis isi aduan tanpa menyebut identitas yang tidak ingin diketahui.')}
        ${faq('Siapa yang membaca aduan saya?', 'Pengelola dari Departemen Internal HMPS Informatika. Aduan pribadi hanya dapat dibuka oleh pengelola yang ditunjuk.')}
        ${faq('Bagaimana kalau kode tiket saya hilang?', 'Kode tidak dapat dipulihkan karena aduan bisa anonim. Silakan kirim aduan baru dan simpan kodenya dengan baik.')}
        ${faq('Aduan yang menyangkut pengurus himpunan?', 'Aduan itu ditandai dan ditangani terpisah supaya tidak diproses oleh pihak yang dilaporkan.')}
      </div>
    </div></section>

    <section class="cta-band"><div class="wrap"><div class="cta-box">
      <h2>Ada yang perlu disampaikan?</h2>
      <div class="actions"><a class="button button--dark" href="/aduan">Buat aduan <span aria-hidden="true">↗</span></a><a class="button button--ghost" href="/aduan#cek-status">Cek status</a></div>
    </div></div></section>`
}

export function mountHome() {
  mountCrowdHero(document.querySelector('.ticket-visual'))
}
