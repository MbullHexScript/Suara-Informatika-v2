# Suara Informatika

SPA statis untuk mengirim aduan, memeriksa status dengan kode tiket, dan mengelola aduan. Backend hanya Supabase: Postgres, RLS, RPC, dan Auth. Tidak ada API server atau layanan pihak ketiga untuk fitur inti.

## Struktur frontend

- `src/main.js` memilih rute halaman dan memuat CSS.
- `src/components/navbar.js`, `footer.js`, dan `shell.js` menyusun kerangka halaman.
- `src/components/home.js`, `complaint-form.js`, `ticket-status.js`, dan `ticket-box.js` menangani bagian halaman publik; `src/public.js` menyatukannya.
- `src/components/complaint-card.js` menangani satu kartu aduan; `src/admin.js` menangani login, MFA, daftar aduan, dan ekspor.
- `src/shared.js` menyimpan klien Supabase, label, dan fungsi tampilan yang dipakai bersama. Logika validasi aduan dan kode tiket tetap di fungsi Postgres.

Footer baru ada di `src/components/ui/footer-section-1.tsx` dan dipasang oleh `src/components/footer.js`. Proyek memakai React untuk footer tersebut; bagian lain masih memakai modul JavaScript. Tailwind v4 ada di `src/tailwind.css` tanpa Preflight agar gaya halaman lama tidak berubah. TypeScript ada di `tsconfig.json`, dan alias `@/` mengarah ke `src/`. Folder `src/components/ui` mengikuti lokasi standar shadcn agar komponen tambahan dapat diimpor lewat `@/components/ui/...`; konfigurasi CLI ada di `components.json`. Jalankan `npm run typecheck`, `npm test`, dan `npm run build` sebelum deploy. Untuk menambah komponen shadcn lain, jalankan `npx shadcn@latest add <nama-komponen>`.

FAQ beranda ada di `src/components/ui/faq.tsx`, memakai accordion Radix dari `src/components/ui/accordion.tsx`. `src/components/home.js` memasangnya dengan empat pertanyaan yang sudah ada. Contoh penggunaan mandiri ada di `src/components/ui/faq-demo.tsx`. Komponen tidak memerlukan gambar, penyedia konteks, atau layanan tambahan.

Hero beranda ada di `src/components/ui/cold-email-crowd-hero.tsx` dan memakai animasi kerumunan lokal dari `src/hero-crowd.js`. Data contoh pada komponen sumber diubah menjadi simulasi kanal aduan; animasi tidak mengirim email atau mencatat data pengguna. Logo memakai `/icon-web.jpg`. Tidak ada aset gambar eksternal atau Supabase Storage tambahan. Contoh mandiri ada di `src/components/ui/cold-email-crowd-hero-demo.tsx`.

Frasa “tindak lanjutnya” pada hero memakai komponen [Canvas Text Aceternity UI](https://ui.aceternity.com/registry/canvas-text-demo.json) di `src/components/ui/canvas-text.tsx`, dengan warna `#760396` dari logo. Contoh mandiri ada di `src/components/ui/canvas-text-demo.tsx`. Komponen memakai `cn` yang sudah tersedia dan tidak membutuhkan paket tambahan; saat animasi dikurangi, teks tetap tampil tanpa gerakan.

Footer memakai logo `/icon-web.jpg` yang sudah ada. Tautan sosial pada contoh komponen tidak dipasang karena proyek belum memiliki alamat akun sosial resmi. Footer tidak memerlukan foto stok.

## Siapkan proyek Supabase baru

1. Buat proyek di Supabase.
2. Buka **SQL Editor** di dashboard proyek. Jalankan [`supabase/migrations/20261201000000_initial.sql`](supabase/migrations/20261201000000_initial.sql), lalu [`supabase/migrations/20261202000000_channels_roles_replies.sql`](supabase/migrations/20261202000000_channels_roles_replies.sql), sesuai urutan. Migrasi kedua memetakan aduan lama: akademik/fasilitas menjadi jurusan, layanan/lainnya menjadi himpunan. Tinjau hasil pemetaan tersebut. Catatan admin lama dipindah ke balasan publik. Kedua file dapat dijalankan ulang secara berurutan. Jika proyek sudah terhubung ke Supabase CLI, `supabase db push` menerapkan migrasi yang belum dijalankan.
3. Di **Authentication → Providers → Email**, matikan **Allow new users to sign up**. Di pengaturan Auth, wajibkan kata sandi kuat. Aktifkan MFA TOTP bila tersedia pada plan yang digunakan. Aplikasi mewajibkan sesi AAL2 untuk admin: setelah login pertama, admin memindai QR dan mendaftarkan autentikator; login berikutnya meminta kode TOTP. Buat akun admin secara manual lewat dashboard Auth, lalu tambahkan UUID pengguna ke tabel admin lewat SQL Editor:

   Rujukan alur MFA: [Supabase Auth TOTP](https://supabase.com/docs/guides/auth/auth-mfa/totp).

   ```sql
   insert into public.admins (user_id)
   values ('UUID-ADMIN-DARI-AUTH-USERS')
   on conflict (user_id) do nothing;
   ```

4. Salin `.env.example` menjadi `.env.local`. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari **Project Settings → API**. Atur `VITE_ADMIN_PATH` bila jalur dashboard perlu diubah. Tiga variabel ini saja yang dipakai. Jangan letakkan `service_role` key di frontend atau file deployment.
5. Jalankan `npm install` lalu `npm run dev`. Buka `/` untuk pengguna dan nilai `VITE_ADMIN_PATH` untuk admin.

## Deploy frontend

Jalankan `npm run build`; folder `dist` berisi file statis. `vercel.json` menyediakan rewrite SPA dan security headers, tanpa function server. Di Vercel, isi tiga variabel Vite yang sama pada pengaturan proyek. Jika memakai Netlify atau Cloudflare Pages, atur rewrite semua route ke `index.html` dan pasang header yang setara dengan `vercel.json`. Untuk domain Supabase kustom, sesuaikan `connect-src` pada Content Security Policy.

## Alur dan keamanan

- Aduan dibuat hanya lewat `submit_complaint` pada tiga kanal: **jurusan**, **himpunan**, dan **pribadi**. Kanal pribadi bisa dikirim tanpa judul dan isi minimal 10 karakter. Jika anonim dipilih, nama dan kontak tidak disimpan. Fungsi Postgres memvalidasi input, membuat kode tiket acak, dan membatasi aduan global hingga **20 per menit** serta **200 per jam**. Keduanya dihitung di dalam transaksi yang diserialkan agar permintaan serentak tidak melewati batas.
- `get_ticket_status` membaca status melalui kode acak. Fungsi ini menghitung seluruh percobaan secara global, tanpa menyimpan IP, identitas, perangkat, atau kode yang dicoba. Batas default **120 percobaan per menit**. Hanya status, judul, kategori, tanggal, dan balasan yang ditandai publik yang dikembalikan; isi aduan, kontak, dan catatan internal tetap tertutup.
- Ambang dapat diubah di satu baris `public.app_config` melalui SQL Editor, misalnya `update public.app_config set submit_per_minute = 30, submit_per_hour = 250, status_per_minute = 150 where id = true;`.
- Form memakai honeypot dan waktu pengisian minimal 3 detik di klien. Keduanya bisa dilewati dengan memanggil RPC langsung. Perlindungan yang berlaku untuk semua klien adalah validasi dan throttle di Postgres.
- Karena tidak ada IP atau identitas pemanggil, throttle global dapat dipakai penyerang untuk menghabiskan kuota dan menunda pengguna lain. Batas status dihitung per menit kalender UTC. Tabel `status_attempts` hanya menyimpan menit dan jumlah percobaan.
- RLS menutup tabel dari pengguna anonim. Admin harus masuk dengan email dan kata sandi Supabase Auth, menyelesaikan MFA TOTP, serta terdaftar di `public.admins`. Peran `owner` dapat mengelola semua kanal; peran `mental_health` hanya dapat membaca dan mengelola kanal pribadi. Fungsi `admin_role()` memeriksa klaim AAL2 di Postgres. Untuk memberi peran kedua, tambahkan pengguna Auth secara manual lalu jalankan `insert into public.admins (user_id, role) values ('UUID-PENGGUNA', 'mental_health') on conflict (user_id) do update set role = excluded.role;`. Jangan beri peran ini tanpa persetujuan pemilik proyek.
- Dashboard menampilkan maksimal 100 aduan yang diurutkan menurut penanda mendesak dan tanggal. Admin dapat mengubah status, tema, penanda, serta menulis balasan publik atau catatan internal lewat RPC. Owner juga dapat menghapus aduan secara permanen. Sesi admin keluar otomatis setelah 30 menit tanpa aktivitas pada tab; pengaturan ini ada di `src/config.js` dan tidak menggantikan masa berlaku sesi Supabase Auth.
- Tombol **Ekspor seluruh CSV** mengambil semua aduan yang dapat dibaca sesuai peran admin melalui RLS Supabase, lalu membuat file CSV di browser. File memuat isi aduan dan kontak pelapor; simpan dan bagikan secara terbatas. Kolom teks dinetralkan dari rumus spreadsheet. Ekspor memakai pagination, sehingga data yang masuk saat proses unduh berjalan dapat menggeser urutan halaman.
- Kode tiket adalah rahasia akses untuk melihat status. Pelapor harus menyimpannya. Jika hilang, aplikasi ini tidak menyediakan pemulihan otomatis. Hindari memasukkan data sensitif yang tidak perlu di formulir.

Tidak ada Storage atau lampiran pada versi ini. Fase 5 memerlukan persetujuan Opal. Kategori jurusan hanya mengelompokkan aduan; tidak mengirim aduan ke pihak jurusan. Notifikasi email/WhatsApp, pembatasan per IP, atau pengiriman aduan ke pihak jurusan belum dibuat; kebutuhan tersebut harus diajukan ke Opal lebih dahulu. Edge Functions juga memerlukan persetujuan Opal sebelum dibuat. Nomor darurat 112 dijelaskan di [Komdigi](https://layanan112.komdigi.go.id/tentang); layanan kesehatan darurat 119 dijelaskan di [Kemenkes](https://kemkes.go.id/id/layanan/psc-119).
