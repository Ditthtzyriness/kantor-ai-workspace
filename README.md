# Kantor AI Workspace v2

Multi-agent AI workspace dengan enam spesialis virtual: CEO, Product Manager, Full-Stack Developer, UI/UX Designer, Marketing Strategist, dan Data Analyst.

## Fitur
- Percakapan langsung dengan agen terpilih.
- Project pipeline mode parallel dan sequential.
- Status agen: idle, thinking, working, done, error.
- Activity log selama sesi berjalan.
- Riwayat percakapan dan proyek tersimpan di LocalStorage.
- Export hasil proyek ke Markdown dan JSON.
- Provider API: OpenAI, OpenRouter, Gemini, dan Groq.
- Demo simulation otomatis tanpa API key.
- UI responsif untuk Android, tablet, dan desktop.
- Next.js App Router, TypeScript, dan route handler server-side.

## Persyaratan
Node.js 20.9 atau lebih baru, npm, dan Git (opsional).

## Menjalankan di Termux
```bash
pkg update
pkg install nodejs-lts git python
cd ~/storage/downloads/proyek-web/kantor-ai-pro
npm install
npm run dev
```
Buka http://127.0.0.1:3000 di browser Android.

## Build dan pemeriksaan
```bash
npm install
npm run lint
npx tsc --noEmit
npm run build
npm start
```

## Konfigurasi AI
Buka Settings, pilih provider, masukkan API key, dan opsional isi model ID. Kosongkan API key untuk demo simulation.

Model default:
- OpenAI: gpt-4o-mini
- OpenRouter: openai/gpt-4o-mini
- Gemini: gemini-2.0-flash
- Groq: llama-3.3-70b-versatile

API key dari UI disimpan di LocalStorage browser dan dikirim ke route handler saat request. Hindari penggunaan pada perangkat bersama. Untuk deployment publik multi-user, implementasikan autentikasi, rate limiting, secret management server-side, dan database terkelola.

## Deployment
### Vercel
Push repository ke GitHub, import project di Vercel, lalu deploy sebagai Next.js.

### Railway
Deploy dari GitHub repository. Gunakan Node.js 20.9+, build command `npm run build`, dan start command `npm start`. Next.js membaca PORT yang disediakan platform.

## Struktur
```text
kantor-ai-pro/
├── app/
│   ├── api/agent/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   ├── manifest.json
│   └── page.tsx
├── lib/agents.ts
├── .env.example
├── .gitignore
├── eslint.config.mjs
├── next.config.ts
├── package.json
└── tsconfig.json
```

## Catatan arsitektur
Persistence saat ini bersifat lokal pada browser dan tidak menyinkronkan data antarperangkat. Untuk kolaborasi multi-user, tambahkan autentikasi, PostgreSQL, migrasi skema, otorisasi per workspace, dan audit log. API key UI tetap disimpan pada browser; lingkungan organisasi sebaiknya memakai secret server-side.

## Lisensi
Gunakan dan modifikasi sesuai kebutuhan proyek.
