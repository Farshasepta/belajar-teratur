# Product Requirement Document (PRD)
## Belajar Teratur

**Status:** Perencanaan
**Versi Dokumen:** 1.0
**Tanggal:** 12 Juli 2026

---

## 1. Latar Belakang & Tujuan Produk

**Belajar Teratur** adalah aplikasi yang membantu pengguna membangun kebiasaan belajar yang konsisten melalui pencatatan sesi belajar, timer terstruktur, tantangan (challenge), serta ringkasan capaian dari waktu ke waktu.

**Tujuan utama:**
- Membantu pengguna melacak dan mengelola sesi belajar harian.
- Mendorong konsistensi belajar melalui timer dan sistem challenge.
- Memberikan gambaran progres belajar melalui dashboard dan laporan capaian.
- Menyediakan akun personal agar data belajar tersimpan dan dapat diakses kembali.

**Target Pengguna:**
- Pelajar/mahasiswa yang ingin membangun rutinitas belajar mandiri.
- Pembelajar mandiri (self-learner) yang butuh alat bantu disiplin waktu.
- Pengguna yang menyukai pendekatan gamifikasi (challenge, capaian) dalam belajar.

---

## 2. Ruang Lingkup & Roadmap Fase

Produk dikembangkan secara bertahap dalam 4 fase:

| Fase | Fitur Utama | Fokus |
|---|---|---|
| Fase 1 | Dashboard Harian, Timer Belajar | Fondasi pencatatan & sesi belajar |
| Fase 2 | Challenge Me, Capaian & Ringkasan | Motivasi & gamifikasi |
| Fase 3 | Autentikasi & Akun | Personalisasi & keamanan data |
| Fase 4 | Pengaturan | Kustomisasi pengalaman pengguna |

---

## 3. Rincian Fitur

### FASE 1

#### 3.1 Dashboard Harian
Halaman utama yang menampilkan ringkasan aktivitas belajar pengguna pada hari berjalan.

**Sub Fitur:**
| Sub Fitur | Deskripsi |
|---|---|
| Ringkasan Hari Ini | Menampilkan total waktu belajar, jumlah sesi, dan progres target harian. |
| Daftar Sesi Belajar | Menampilkan daftar sesi belajar yang telah dilakukan (waktu mulai, durasi, mata pelajaran/topik). |
| Catat Sesi Manual | Memungkinkan pengguna menambahkan sesi belajar secara manual tanpa menggunakan timer. |
| Streak Belajar | Menampilkan jumlah hari beruntun (streak) pengguna konsisten belajar setiap hari, sebagai pendorong motivasi. |

**Acceptance Criteria (contoh):**
- Pengguna dapat melihat ringkasan belajar hari ini saat membuka aplikasi.
- Pengguna dapat menambah/mengedit/menghapus sesi belajar manual.
- Data yang tampil di dashboard konsisten dengan data di Timer Belajar dan Capaian.
- Streak bertambah otomatis jika pengguna menyelesaikan minimal 1 sesi belajar dalam sehari, dan reset jika terlewat satu hari penuh.

---

#### 3.2 Timer Belajar
Fitur inti untuk menjalankan sesi belajar dengan durasi terukur (mirip pomodoro/stopwatch).

**Sub Fitur:**
| Sub Fitur | Deskripsi |
|---|---|
| Atur Durasi | Pengguna dapat menentukan durasi sesi belajar sebelum memulai timer. |
| Timer Mundur | Timer hitung mundur berjalan selama sesi belajar berlangsung. |
| Selesai Otomatis | Sesi otomatis tercatat sebagai selesai ketika waktu habis. |
| Mode Fokus | Siklus fokus-istirahat otomatis (mirip pomodoro) yang bergantian antara sesi belajar dan waktu istirahat singkat. |

**Acceptance Criteria (contoh):**
- Pengguna dapat memulai, menjeda, dan menghentikan timer.
- Saat timer selesai, sesi otomatis tersimpan ke Daftar Sesi Belajar.
- Notifikasi/alert muncul saat sesi selesai.
- Pada Mode Fokus, pengguna dapat mengatur durasi fokus dan durasi istirahat, dan timer berpindah otomatis antar siklus tersebut.

---

### FASE 2

#### 3.3 Challenge Me
Fitur gamifikasi berupa tantangan belajar untuk meningkatkan motivasi pengguna.

**Sub Fitur:**
| Sub Fitur | Deskripsi |
|---|---|
| Pilih Challenge | Pengguna dapat memilih tantangan belajar dari daftar yang tersedia. |
| Progress Challenge | Menampilkan progres pengguna dalam menyelesaikan challenge yang sedang berjalan. |
| Riwayat Challenge | Menampilkan daftar challenge yang pernah diikuti beserta hasilnya (selesai/gagal). |

**Acceptance Criteria (contoh):**
- Pengguna dapat memulai satu atau lebih challenge.
- Progress challenge diperbarui otomatis berdasarkan aktivitas belajar (sesi/timer).
- Riwayat challenge dapat difilter berdasarkan status (selesai/tidak selesai).

---

#### 3.4 Capaian & Ringkasan
Fitur pelaporan yang merangkum aktivitas belajar pengguna dalam berbagai periode waktu.

**Sub Fitur:**
| Sub Fitur | Deskripsi |
|---|---|
| Capaian Mingguan | Ringkasan total waktu belajar & jumlah sesi dalam satu minggu. |
| Capaian Bulanan | Ringkasan total waktu belajar & jumlah sesi dalam satu bulan. |
| Capaian Tahunan | Ringkasan total waktu belajar & jumlah sesi dalam satu tahun. |
| Grafik Tren Belajar | Visualisasi tren waktu belajar pengguna dari waktu ke waktu (naik/turun) dalam bentuk grafik garis atau batang. |

**Acceptance Criteria (contoh):**
- Data capaian dapat ditampilkan dalam bentuk grafik/statistik sederhana.
- Pengguna dapat berpindah antar periode (mingguan/bulanan/tahunan).
- Grafik Tren Belajar menampilkan perbandingan durasi belajar antar periode (mis. minggu ini vs minggu lalu) untuk membantu pengguna melihat pola belajarnya.

---

### FASE 3

#### 3.5 Autentikasi & Akun
Sistem keamanan dan personalisasi akun pengguna.

**Sub Fitur:**
| Sub Fitur | Deskripsi |
|---|---|
| Daftar Akun | Proses pembuatan akun baru (registrasi). |
| Login | Proses masuk ke akun yang sudah terdaftar. |
| Profil Saya | Halaman untuk melihat dan mengelola informasi profil pengguna. |

**Acceptance Criteria (contoh):**
- Pengguna dapat mendaftar menggunakan email/nomor HP (atau metode lain sesuai kebijakan produk).
- Sesi login tetap aktif sesuai kebijakan keamanan yang ditentukan.
- Pengguna dapat memperbarui data profil (nama, foto, dsb).

---

### FASE 4

#### 3.6 Pengaturan
Fitur kustomisasi pengalaman aplikasi sesuai preferensi pengguna.

**Sub Fitur:**
| Sub Fitur | Deskripsi |
|---|---|
| Target Harian | Pengguna dapat menentukan target waktu/jumlah sesi belajar per hari. |
| Pengingat | Pengaturan notifikasi/reminder untuk mengingatkan jadwal belajar. |
| Tema & Tampilan | Pengaturan tampilan aplikasi (mis. mode terang/gelap). |

**Acceptance Criteria (contoh):**
- Target harian yang diatur memengaruhi progres di Dashboard Harian.
- Pengingat dapat diaktifkan/nonaktifkan dan diatur waktunya.
- Perubahan tema langsung terlihat di seluruh aplikasi.

---

## 4. Alur Prioritas Pengembangan

1. **Fase 1** — Membangun fondasi pencatatan aktivitas belajar (Dashboard & Timer) agar pengguna bisa langsung mendapatkan nilai dasar dari aplikasi.
2. **Fase 2** — Menambahkan elemen motivasi (Challenge) dan pelaporan progres (Capaian) untuk retensi pengguna jangka panjang.
3. **Fase 3** — Menambahkan sistem akun agar data pengguna aman dan dapat dipakai lintas perangkat.
4. **Fase 4** — Menyempurnakan pengalaman melalui personalisasi pengaturan.

---

## 5. Metrik Keberhasilan (Success Metrics)

- Jumlah sesi belajar tercatat per pengguna per minggu.
- Tingkat penyelesaian challenge (completion rate).
- Retensi pengguna (harian/mingguan) setelah fitur akun aktif.
- Rata-rata durasi sesi belajar menggunakan Timer Belajar.

---

## 6. Batasan & Asumsi

- Dokumen ini disusun berdasarkan bagan fitur yang diberikan; deskripsi teknis (arsitektur, API, data model) belum tercakup dan perlu pembahasan lanjutan.
- **Platform target:** Multi-platform (aplikasi dapat diakses dari berbagai perangkat, mis. web, iOS, dan Android). Detail arsitektur teknis untuk mendukung multi-platform (mis. backend bersama, sinkronisasi data antar perangkat) perlu dibahas pada tahap desain teknis.
- **Integrasi pihak ketiga:** Tidak diadakan untuk saat ini (out of scope). Fitur seperti sinkronisasi kalender atau notifikasi push berbasis layanan eksternal dapat dipertimbangkan pada fase pengembangan berikutnya.

---

## 7. Catatan Terbuka (Perlu Klarifikasi)

Semua pertanyaan terbuka sebelumnya telah terjawab. Item berikut dapat menjadi bahan diskusi lanjutan pada tahap desain teknis:

- [ ] Strategi sinkronisasi data antar platform (web, iOS, Android) — real-time atau berkala?
- [ ] Kebutuhan akun/login minimum untuk mendukung penggunaan multi-platform (terkait Fase 3 - Autentikasi & Akun).
