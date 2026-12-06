# Audit Transaksiku

Audit kode di commit `13a2241` (sebelum revamp). Setiap temuan diberi tingkat keparahan dan status perbaikannya di branch `revamp/audit-and-ui`.

Tingkat keparahan:

- **Kritis**: aplikasi tidak jalan, atau data/uang salah.
- **Tinggi**: fitur utama rusak atau menyesatkan pengguna.
- **Sedang**: bug di kasus tertentu, UX buruk, atau aksesibilitas.
- **Rendah**: kebersihan kode dan konsistensi.

## 1. Bug

| # | Keparahan | Lokasi lama | Masalah | Status |
|---|---|---|---|---|
| B1 | Kritis | `index.html` | Entry point mengarah ke `/src/main.tsx`, padahal file sudah diubah menjadi `main.jsx`. `vite build` gagal dan dev server menampilkan halaman kosong. | Diperbaiki |
| B2 | Kritis | `tailwind.config.ts` | `content` hanya memindai `*.ts,*.tsx`. Semua halaman `.jsx`, jadi sebagian besar class Tailwind tidak pernah di-generate dan tampilan rusak. | Diperbaiki |
| B3 | Kritis | `pages/Laporan.jsx` | `React.useMemo` dipanggil setelah `if (isLoading) return`. Ini melanggar Rules of Hooks dan memicu crash "Rendered more hooks than during the previous render" saat loading berganti. | Diperbaiki |
| B4 | Kritis | `hooks/useTransactions.js` | Transfer tidak pernah disimpan. Setelah `invalidateQueries`, data dimuat ulang dari dummy dan transfer baru hilang. Saldo juga tidak berkurang. | Diperbaiki: satu store persisten (`services/api.js`) |
| B5 | Tinggi | `atoms/Button.jsx` | Varian `ghost`, `destructive`, dan ukuran `icon` tidak didefinisikan, jadi tombol hapus massal dan tombol ikon tampil tanpa style. Prop `loading` diteruskan ke DOM (warning React) dan tidak menonaktifkan tombol. | Diganti komponen shadcn `Button` |
| B6 | Tinggi | `pages/Transfer.jsx` | Tombol "Transfer Sekarang" tidak di-disable saat proses, sehingga double-click membuat transaksi ganda. | Diperbaiki |
| B7 | Tinggi | `molecules/SearchFilter.jsx` + `Rekening.jsx` | Setiap perubahan filter membuat query key baru. `isLoading` mengganti seluruh halaman dengan spinner, `SearchFilter` ter-unmount, dan isian pencarian ter-reset serta fokus hilang. Callback `onSearch` inline juga memicu re-render tiap 300 ms tanpa henti. | Diperbaiki: fetch sekali, filter di client dengan `useMemo` |
| B8 | Tinggi | `SearchFilter.jsx` | "Clear Filters" memanggil `onFilter({})`, lalu di-merge dengan `{...prev}` sehingga filter bank tidak pernah terhapus. | Diperbaiki |
| B9 | Tinggi | `Laporan.jsx` + `useTransactions.js` | Filter `minAmount`, `maxAmount`, `toAccount` tidak diproses sama sekali. `dateStart`/`dateEnd` tidak dipetakan ke `dateRange`, jadi filter tanggal juga tidak jalan. | Diperbaiki |
| B10 | Tinggi | `utils/dummyData.js` | Data dibuat dengan `Math.random()` saat load, jadi angka berubah tiap refresh. Tanggal di Juni 2025 sehingga "Transaksi Hari Ini" selalu 0. | Diperbaiki: seed deterministik, tanggal relatif ke hari ini |
| B11 | Sedang | `dummyData.js`, `useTransactions.js` | `new Date().toISOString().split('T')[0]` mengonversi ke UTC. Di WIB (UTC+7) antara 00:00–07:00 tanggal mundur satu hari. | Diperbaiki: `toLocalDate()` |
| B12 | Sedang | `useAccounts.js` | Optimistic update memakai key `['accounts']`, tetapi query memakai `['accounts', filters]`. `getQueryData` mengembalikan `undefined`, jadi update optimistis tidak pernah terlihat. | Diperbaiki |
| B13 | Sedang | `Rekening.jsx` | Cek duplikat nomor rekening hanya pada daftar yang sedang terfilter, jadi duplikat lolos saat pencarian aktif. | Diperbaiki: validasi di layer API terhadap semua data |
| B14 | Sedang | `Rekening.jsx` | "Pilih semua" lalu ganti filter tetap menyimpan ID yang tersembunyi. Hapus massal bisa menghapus rekening yang tidak terlihat. | Diperbaiki: seleksi dibatasi baris yang tampil |
| B15 | Sedang | `Transfer.jsx` | Rekening tersimpan bank Danamon/Permata mengisi `bank`, tetapi opsi itu tidak ada di `<select>` Transfer. Dropdown tampil "Pilih Bank" padahal nilainya terisi. | Diperbaiki: satu konstanta `BANKS` |
| B16 | Sedang | `Layout.jsx` + `Sidebar.jsx` | Sidebar `lg:static` (ikut alur) plus konten `lg:ml-64`. Di desktop ada celah ganda 512 px. | Diperbaiki |
| B17 | Sedang | Semua halaman | Dark mode hanya mengubah header dan sidebar. Kartu tetap `bg-white` dan teks `text-gray-900` hardcoded. | Diperbaiki: token warna + `next-themes` |
| B18 | Sedang | `AppContext.jsx` | Tema dibaca dari `localStorage` lewat `useEffect`, jadi halaman sempat tampil terang dulu (flash). | Diperbaiki: `next-themes` |
| B19 | Sedang | `Laporan.jsx` | Export CSV tidak escape koma atau tanda kutip, tanpa BOM UTF-8, dan `revokeObjectURL` dipanggil langsung setelah `click()`. | Diperbaiki: `lib/csv.js` (RFC 4180, BOM, guard formula injection) |
| B20 | Sedang | `Transfer.jsx` | Input nominal `type="number"` menerima `e`, nilai negatif, dan berubah saat scroll. Tidak ada cek saldo. | Diperbaiki: `AmountInput` + validasi saldo |
| B21 | Rendah | `Header.jsx` | Judul selalu "Dashboard" di semua halaman. | Diperbaiki |
| B22 | Rendah | `eslint.config.js` | Lint hanya untuk `ts/tsx`, jadi semua `.jsx` tidak pernah dicek (pantas B3 lolos). | Diperbaiki |
| B23 | Rendah | `Dashboard.jsx` | "Total Transaksi" menjumlahkan transaksi gagal. Top penerima juga menghitung transaksi gagal. | Diperbaiki: hanya transaksi berhasil |

## 2. Requirement yang janggal atau tidak efektif

| # | Temuan | Kenapa janggal | Keputusan |
|---|---|---|---|
| R1 | Persona campur: route `/admin`, tetapi isinya transfer pribadi dengan PIN dan saldo sendiri. | Admin back-office tidak mentransfer uang dengan PIN pribadi. Membingungkan reviewer portofolio. | Diposisikan sebagai app pribadi. Route jadi `/app/*`, `/admin/*` di-redirect. |
| R2 | Angka palsu: "+12.5% dari bulan lalu", "Rekening Aktif 24", total saldo hardcoded. | Dashboard tidak mencerminkan data. Reviewer yang teliti akan sadar. | Semua angka dihitung dari data. Perbandingan memakai periode yang sama bulan lalu (tanggal 1–N vs 1–N). |
| R3 | Saldo tidak terhubung ke transaksi. | Inti app transfer adalah saldo berkurang setelah kirim. | Saldo = saldo awal + masuk − (keluar + biaya). Transfer ditolak bila saldo kurang. |
| R4 | Tombol yang tidak melakukan apa pun: "Lihat Demo", "Atur Jadwal" (transfer terjadwal), "Ganti Foto", pilihan Bahasa, Mata Uang, dan Notifikasi Push. | Fitur palsu menurunkan kepercayaan. Opsi USD juga salah karena semua nominal Rupiah. | Dihapus. Yang dipertahankan harus berfungsi. |
| R5 | Landing berisi klaim "10K+ pengguna, 50B+ Rupiah dikelola". | Klaim palsu di proyek portofolio berisiko. | Diganti preview produk dan catatan bahwa semua data simulasi. |
| R6 | Lima chart di Dashboard, termasuk Radar dan Area bertumpuk untuk income vs outcome. | Radar duplikat informasi Area. Menumpuk income dan outcome menghasilkan angka tanpa arti. | Satu chart arus kas (batang berdampingan), daftar tujuan terbesar, dan bar status. |
| R7 | Ubah password tanpa sistem login, dan toggle 2FA yang tidak berpengaruh. | Fitur keamanan palsu. | Diganti "Ubah PIN transfer" yang benar-benar dipakai di Transfer, dengan aturan PIN lemah. Logout sesi berfungsi. |
| R8 | Template transfer statis dan tidak bisa dibuat. Rekening tersimpan juga punya fungsi mirip. | Dua konsep tumpang tindih, keduanya statis. | Diganti "Terakhir dikirimi" dari riwayat, checkbox "Simpan penerima" di form, dan favorit. |
| R9 | Filter "Status" di halaman Rekening. | Rekening tidak punya status. | Diganti filter bank, tab Favorit, dan urutan. |
| R10 | Biaya admin selalu Rp 2.500. | Sesama bank biasanya gratis. | Sesama BCA gratis, antarbank Rp 2.500 (BI-FAST). |
| R11 | Status transaksi acak 1/3 Berhasil, Pending, Gagal. Pending ada di data berbulan-bulan lalu. | Tidak realistis. | ~93% berhasil, ~7% gagal, "Diproses" hanya di 30 jam terakhir. |
| R12 | Laporan hanya menampilkan 10 baris pertama tanpa paginasi. | Data lain tidak bisa dilihat. | Paginasi, sortir tanggal dan nominal, panel detail, dan filter disimpan di URL. |
| R13 | PIN tanpa batas percobaan. | Tidak mencerminkan app keuangan. | Terkunci 30 detik setelah 3 kali salah. |

## 3. Aksesibilitas dan UX

- Label form tidak terhubung ke input (tanpa `htmlFor`). Sekarang `Field` mengatur `id`, `aria-invalid`, dan `aria-describedby`.
- Modal buatan sendiri tanpa focus trap dan tanpa tombol Escape. Diganti Radix `Dialog` dan `AlertDialog`.
- `window.alert` dan `window.confirm` diganti dialog konfirmasi dan toast.
- Tombol ikon tanpa nama aksesibel. Semua sekarang punya `aria-label`.
- Ikon menu tidak sesuai makna (Rekening = `User`, Transfer = `Edit`, Laporan = `Search`). Sudah diganti.
- Fokus berpindah ke PIN di langkah konfirmasi, kembali ke PIN setelah salah, dan ke field pertama yang error.
- Tambahan: skip link, `prefers-reduced-motion`, daftar khusus mobile untuk tabel, empty state, error state dengan tombol "Coba lagi", dan skeleton loading.
- Error boundary di level aplikasi, sehingga error render tidak lagi meninggalkan layar putih. Chunk halaman yang gagal dimuat (tab lama setelah deploy baru) memicu satu kali muat ulang otomatis. Modul `lib/analytics.js` diganti nama menjadi `lib/aggregate.js` karena ad blocker (uBlock Origin) memblokir URL `/analytics.js` di dev server.

## 4. Kebersihan kode

- File duplikat sisa konversi TS ke JS dihapus: `Index.tsx`, `use-mobile.tsx`, `use-toast.ts`, `lib/utils.ts`, dan `App.css` yang tidak dipakai.
- Dua sistem toast (`Toaster` dan `Sonner`) dipasang sekaligus. Sekarang hanya Sonner.
- `lovable-tagger`, OG image Lovable, dan README template dihapus.
- Atom `Button` dan `Input` buatan sendiri menduplikasi shadcn. Sekarang memakai satu sumber, `components/ui`.
- Halaman di-lazy-load, jadi Recharts tidak ikut termuat di landing page (lihat bagian 5 untuk perbaikan konfigurasi chunk).

## 5. Revisi desain setelah critique

Critique dan audit teknis kedua (skor awal 28/40 untuk heuristik, 14/20 untuk teknis) menemukan bahwa struktur app masih terlihat seperti template dashboard. Perbaikan yang dilakukan:

| Temuan | Perbaikan |
|---|---|
| Landing page memuat chunk Recharts (~236 kB gzip JS di halaman pertama) karena `manualChunks` menarik React ke chunk `charts`. | `manualChunks` hanya memisahkan React. Recharts dipisah otomatis oleh lazy route. JS awal landing turun ke ~128 kB gzip. |
| Dashboard berisi enam kartu berbobot sama. Laporan dibuka dengan empat kartu statistik. | Dashboard: slip saldo dengan ringkasan bulan di bagian sobekan, lalu mutasi per hari sebagai isi utama. Info samping tanpa kartu. Laporan: satu lembar dengan kalimat ringkasan, grafik, dan tabel. Pengaturan: bagian bergaris tanpa kartu dan tab. |
| Langkah PIN tampil seperti form biasa, nama penerima diketik bebas. | Konfirmasi tampil sebagai slip "Belum dikirim" yang berubah jadi struk setelah kirim. Cek rekening (simulasi) mengisi nama pemilik dari nomor rekening. |
| Badge "Diproses" dan "Gagal" di bawah 4.5:1. Border input 1.46:1. | Token `--warning-text`, `--danger-text`, `--success-text` (minimal 6:1). `--input` minimal 3:1 terhadap kartu. |
| Palet chart hardcoded dan menyimpang dari token. Seri masuk/keluar di dark mode hanya beda hue. | Chart membaca token CSS, dan seri dibedakan lewat terang-gelap. Ada tabel tersembunyi untuk pembaca layar. Animasi chart mati saat reduced motion. |
| Disclaimer demo muncul berulang di setiap layar. | Banner bisa ditutup. Struk cukup watermark dan satu baris. Toast sukses dihapus karena struk sudah mengonfirmasi. |
| Heading melompat dari h1 ke h3, judul tab sama di semua halaman, toggle Rekening memakai `role="tab"` tanpa tabpanel. | Heading berurutan, `document.title` per halaman, toggle memakai `aria-pressed`. |
| Target sentuh 30–36 px di mobile. Total transfer ada di bawah tombol. | Kontrol 44 px di mobile. Bar bawah berisi total dan tombol Lanjut. Baris Rekening bisa di-tap untuk transfer. |
| Draft transfer hilang saat reload. Kunci PIN tanpa hitung mundur. | Draft disimpan di `sessionStorage` (tanpa PIN). Hitung mundur, dan input nonaktif selama terkunci. |

## 6. Yang masih di luar cakupan

- Tidak ada autentikasi. Ini app demo, dan semua data ada di `localStorage`.
- PIN disimpan plaintext di `localStorage`. Untuk produksi, verifikasi PIN wajib dilakukan di server.
- Cek rekening masih simulasi: nama diambil dari data demo atau dibuat dari nomor rekening. Nomor berakhiran `0000` mensimulasikan rekening tidak ditemukan.
- Belum ada test otomatis. Kandidat pertama: `lib/aggregate.js`, `lib/csv.js`, dan `validateTransferDraft`.
