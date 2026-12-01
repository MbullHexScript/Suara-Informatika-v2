# Suara Informatika

SPA statis untuk mengirim aduan, memeriksa status dengan kode tiket, dan mengelola aduan. Backend hanya Supabase: Postgres, RLS, RPC, dan Auth. Tidak ada API server atau layanan pihak ketiga untuk fitur inti.

## Siapkan proyek Supabase baru

1. Buat proyek di Supabase.
2. Buka **SQL Editor** di dashboard proyek. Salin seluruh isi [`supabase/migrations/20261201000000_initial.sql`](supabase/migrations/20261201000000_initial.sql), lalu jalankan. File ini aman dijalankan ulang. Untuk proyek yang sudah terhubung ke Supabase CLI, `supabase db push` juga menerapkan file migrasi tersebut.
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

- Aduan anonim dibuat hanya lewat `submit_complaint`. Fungsi ini memvalidasi kategori, panjang judul/isi/kontak, membuat kode tiket acak, dan membatasi aduan global hingga **20 per menit** serta **200 per jam**. Keduanya dihitung di dalam transaksi yang diserialkan agar permintaan serentak tidak melewati batas.
- `get_ticket_status` membaca status melalui kode acak. Fungsi ini menghitung seluruh percobaan secara global, tanpa menyimpan IP, identitas, perangkat, atau kode yang dicoba. Batas default **120 percobaan per menit**. Hanya status, judul, kategori, tanggal, dan catatan admin yang dikembalikan; isi aduan dan kontak tetap tertutup.
- Ambang dapat diubah di satu baris `public.app_config` melalui SQL Editor, misalnya `update public.app_config set submit_per_minute = 30, submit_per_hour = 250, status_per_minute = 150 where id = true;`.
- Form memakai honeypot dan waktu pengisian minimal 3 detik di klien. Keduanya bisa dilewati dengan memanggil RPC langsung. Perlindungan yang berlaku untuk semua klien adalah validasi dan throttle di Postgres.
- Karena tidak ada IP atau identitas pemanggil, throttle global dapat dipakai penyerang untuk menghabiskan kuota dan menunda pengguna lain. Batas status dihitung per menit kalender UTC. Tabel `status_attempts` hanya menyimpan menit dan jumlah percobaan.
- RLS menutup seluruh tabel dari pengguna anonim. Admin harus masuk dengan email dan kata sandi Supabase Auth, menyelesaikan MFA TOTP, serta terdaftar di `public.admins`. Fungsi `is_admin()` juga memeriksa klaim AAL2 di Postgres, sehingga memanggil RPC langsung dengan sesi AAL1 tidak membuka data. Dashboard menampilkan 100 aduan terbaru, menyediakan pencarian dan filter pada daftar itu, serta mengubah status/catatan lewat RPC.
- Tombol **Ekspor seluruh CSV** mengambil semua aduan bertahap melalui sesi admin dan RLS Supabase, lalu membuat file CSV di browser. File memuat isi aduan dan kontak pelapor; simpan dan bagikan secara terbatas. Kolom teks dinetralkan dari rumus spreadsheet. Ekspor memakai pagination, sehingga data yang masuk saat proses unduh berjalan dapat menggeser urutan halaman.
- Kode tiket adalah rahasia akses untuk melihat status. Pelapor harus menyimpannya. Jika hilang, aplikasi ini tidak menyediakan pemulihan otomatis. Hindari memasukkan data sensitif yang tidak perlu di formulir.

Tidak ada Storage atau lampiran pada versi ini. Fase 5 memerlukan persetujuan Opal. Notifikasi email/WhatsApp, pembatasan per IP, atau pengiriman aduan ke pihak jurusan belum dibuat; kebutuhan tersebut harus diajukan ke Opal lebih dahulu. Edge Functions juga memerlukan persetujuan Opal sebelum dibuat.
