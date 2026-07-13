# Belajar Teratur

Aplikasi untuk membangun kebiasaan belajar yang konsisten: pencatatan sesi belajar, timer terstruktur, challenge (gamifikasi), ringkasan capaian, akun personal, dan pengaturan.

## Stack
- **Frontend:** React + Vite + TypeScript + Tailwind CSS
- **Backend:** Express + TypeScript + SQLite (better-sqlite3)
- **Auth:** JWT + bcrypt

## Struktur
```
server/   -> API backend (Express, SQLite, auth)
client/   -> aplikasi web (React + Vite)
```

## Cara Menjalankan (Development)
```bash
npm run install:all   # install dependency server & client
npm run dev           # jalankan server + client bersamaan
```
- Frontend: http://localhost:5173
- Backend:  http://localhost:4000

## Cara Menjalankan (Production)
```bash
npm run build   # build server & client
npm start       # jalankan server (serve API + client build)
```

## Roadmap (PRD)
- **Fase 1:** Dashboard Harian, Timer Belajar
- **Fase 2:** Challenge Me, Capaian & Ringkasan
- **Fase 3:** Autentikasi & Akun
- **Fase 4:** Pengaturan
