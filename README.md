# Transaksiku

Aplikasi web untuk transfer antarbank dan pencatatan transaksi pribadi. Pengguna bisa mengirim uang dengan konfirmasi PIN, menyimpan rekening penerima, memantau arus kas bulanan, dan mengekspor laporan ke CSV.

Proyek portofolio, bukan layanan perbankan.

## Disclaimer

- Semua data adalah data demo fiktif: nama orang, perusahaan, nomor rekening, email, nominal, dan riwayat transaksi. Kemiripan dengan orang atau rekening nyata tidak disengaja.
- Tidak ada uang sungguhan yang berpindah. Aplikasi tidak terhubung ke bank, payment gateway, atau server mana pun. Data hanya tersimpan di `localStorage` browser.
- Nama bank, biller, dan dompet digital (misalnya BCA, PLN, GoPay) hanya dipakai sebagai label ilustrasi. Proyek ini tidak berafiliasi dengan merek tersebut dan tidak memakai logonya.
- Struk transfer diberi tanda "Simulasi" dan bukan bukti transfer yang sah. File CSV hasil ekspor diberi awalan `transaksiku-demo-`.

## Fitur

- **Ringkasan**: slip saldo (bisa disembunyikan) dengan pengeluaran bulan ini dibanding periode yang sama bulan lalu, mutasi rekening per hari dengan total bersih harian, grafik arus kas 6 bulan, tujuan uang terbesar, dan status transfer 30 hari.
- **Transfer**: tiga langkah (detail, konfirmasi PIN, struk) di atas slip yang sama. Cek rekening (simulasi) menampilkan nama pemilik sebelum kirim. Pilih dari rekening tersimpan atau penerima terakhir, biaya otomatis (sesama BCA gratis, antarbank Rp 2.500), cek saldo, draft tetap ada setelah reload, PIN terkunci 30 detik dengan hitung mundur setelah 3 kali salah, dan struk yang bisa dibagikan atau dicetak.
- **Rekening tersimpan**: tambah, ubah, hapus (satuan atau massal), favorit, pencarian, filter bank, dan urutan.
- **Laporan**: filter periode, status, arah, bank, dan rentang nominal. Filter tersimpan di URL, tabel bisa diurutkan dan dipaginasi, panel detail per transaksi dengan tombol "Kirim lagi", dan ekspor CSV.
- **Pengaturan**: profil, tema terang/gelap/ikuti perangkat, ganti PIN transfer, akhiri sesi perangkat lain, dan reset data demo.

## Coba

```bash
npm install
npm run dev      # http://localhost:8080
```

PIN demo: `123456`. Data bisa dikembalikan ke awal lewat menu akun atau **Pengaturan → Reset data demo**.

## Teknologi

React 18, Vite, React Router, TanStack Query, Tailwind CSS, Radix UI (shadcn/ui), Recharts, next-themes, Sonner.

## Arsitektur

```
src/
  services/
    api.js        # mock backend: validasi, saldo, PIN, persist ke localStorage
    seed.js       # data contoh deterministik, tanggal relatif ke hari ini
  hooks/
    queries.js    # satu query key per resource, mutation + optimistic update
  lib/
    aggregate.js  # agregasi arus kas, mutasi per hari, status, penerima teratas
    format.js     # Rupiah, tanggal lokal (WIB-safe), nomor rekening
    csv.js        # CSV RFC 4180 + BOM
  components/
    layout/       # AppShell, sidebar, topbar
    common/       # Field, AmountInput, StatusBadge, EmptyState, ...
    transfer/     # PinInput, RecipientPicker, ConfirmSlip, Receipt
    ui/           # komponen shadcn/ui
  pages/          # Index, Dashboard, Transfer, Rekening, Laporan, Settings
```

Keputusan penting:

- **Satu sumber data.** Semua halaman membaca store yang sama lewat `services/api.js`, jadi transfer langsung mengubah saldo, ringkasan, dan laporan. Modul ini bisa diganti pemanggilan HTTP sungguhan tanpa mengubah UI.
- **Fetch sekali, filter di client.** Mengubah filter tidak memicu loading ulang, jadi input tidak kehilangan fokus.
- **Saldo dihitung, bukan disimpan.** Saldo = saldo awal + dana masuk − (dana keluar + biaya). Transaksi gagal tidak dihitung.
- **Tanggal lokal.** `toISOString()` tidak dipakai untuk tanggal kalender karena menggeser hari di WIB.
- **Satu bahasa visual.** Slip bank (header ink, garis sobek, kertas) dipakai untuk saldo, konfirmasi, dan struk. Selain itu setiap halaman hanya punya satu permukaan kertas (mutasi, laporan, atau form). Semua warna, termasuk palet chart, berasal dari token di `src/index.css`.
- **Bundle.** Recharts hanya dimuat di halaman app. Landing page memuat React dan kode aplikasi saja.

## Audit

Daftar bug dan keputusan desain dari versi sebelumnya ada di [docs/AUDIT.md](docs/AUDIT.md).

## Skrip

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Build produksi ke `dist/` |
| `npm run preview` | Menjalankan hasil build |
| `npm run lint` | ESLint untuk `js/jsx/ts/tsx` |
