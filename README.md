# 🏠 Kantor AI 3D HD — Virtual Isometric Multi-Agent Office

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://kantor-ai-workspace.vercel.app) [![npm version](https://img.shields.io/npm/v/@ditthtzyriness/kantor-ai-workspace?style=for-the-badge&logo=npm&color=CB3837)](https://www.npmjs.com/package/@ditthtzyriness/kantor-ai-workspace) [![GitHub Release](https://img.shields.io/github/v/release/Ditthtzyriness/kantor-ai-workspace?style=for-the-badge&logo=github&color=FACC15)](https://github.com/Ditthtzyriness/kantor-ai-workspace/releases) [![License: MIT](https://img.shields.io/badge/License-MIT-4ADE80?style=for-the-badge)](LICENSE)

Ruang kerja kantor virtual isometrik 3D interaktif berbasis **Next.js 15**, **Three.js**, dan **TypeScript** dengan 4 spesialis AI aktif, balon dialog dinamis, serta dukungan **Universal Custom AI Endpoint**.

- **Live Web App:** https://kantor-ai-workspace.vercel.app
- **Package npm:** https://www.npmjs.com/package/@ditthtzyriness/kantor-ai-workspace
- **Source Code:** https://github.com/Ditthtzyriness/kantor-ai-workspace

---

## ✨ Fitur Utama

- **Rumah Kantor Isometrik 3D HD (`Three.js`):** Lantai parket kayu bertekstur, jendela kaca bercahaya, layar monitor PC menampilkan kode/grafik hidup, **Mission Board Kanban**, **Pantry Mesin Kopi**, **Sofa Lounge**, dan **Ruang Rapat** dengan kontrol kamera **Zoom In / Zoom Out / Reset**.
- **4 Karakter AI Aktif & Ekspresif:** Model *smooth capsule/sphere* dengan aksesori unik (kacamata, headphone), berjalan otomatis antar ruangan saat *idle*, dan kembali ke meja kerja untuk mengetik cepat saat diberi tugas disertai **Floating Speech Bubble** unik.
- **Universal AI Gateway (Bebas Custom Endpoint):** Mendukung **OpenAI, Google Gemini, Anthropic Claude, Groq, OpenRouter, DeepSeek, Ollama (Local)**, serta **Custom OpenAI-Compatible Endpoint (`Base URL` bebas)** lengkap dengan pengaturan `Model ID`, `Temperature`, dan `Global System Prompt`.
- **Mode Misi Tim & Direct Chat:** Kirim perintah langsung ke satu agen atau luncurkan **Misi Tim** agar keempat divisi mengerjakan satu *brief* proyek secara paralel, lengkap dengan **Live Activity Log** dan **Export Markdown (`.md`)**.

---

## 👥 Tim Spesialis AI

| Karakter | Peran & Divisi | Fokus Tugas | Ciri Visual & Gaya Bicara |
| :--- | :--- | :--- | :--- |
| **Raka Pratama** (`RK`) | **CEO & Strategist** | Visi produk, prioritas MVP, analisis risiko, & keputusan bisnis | Kemeja Oranye · Fokus cuan, investor, & roadmap |
| **Sekar Ayu** (`SK`) | **Product & Content Lead** | Spesifikasi PRD, *user stories*, alur UX, & naskah konten | Kemeja Hijau · Ekspresif, teliti alur pengguna |
| **Dimas Wijaya** (`DM`) | **Full-Stack Engineer** | Arsitektur sistem, skema database, API, & deployment | Kemeja Biru + Kacamata · Kritis soal bug & performa |
| **Nadia Putri** (`ND`) | **UI/UX & 3D Designer** | Desain antarmuka, palet warna, wireframe, & visual | Kemeja Pink + Headphone · Perfeksionis soal estetika |

---

## 🤖 Provider & Endpoint AI

| Provider | Default Model | Custom Base URL | Keterangan |
| :--- | :--- | :---: | :--- |
| **OpenAI** | `gpt-4o-mini` | ✅ | Mendukung GPT-4o, o1, o3-mini |
| **Google Gemini** | `gemini-2.0-flash` | ✅ | Native Gemini REST API (`v1beta`) |
| **Anthropic Claude** | `claude-3-5-sonnet-latest` | ✅ | Native Anthropic Messages API |
| **Groq Cloud** | `llama-3.3-70b-versatile` | ✅ | Inferensi super cepat |
| **OpenRouter** | `openai/gpt-4o-mini` | ✅ | Akses ratusan model LLM |
| **DeepSeek** | `deepseek-chat` | ✅ | DeepSeek V3 / R1 |
| **Ollama (Local)** | `llama3.2` | ✅ | Jalan lokal tanpa API Key |
| **Custom Endpoint** | *Bebas* | ✅ (Wajib) | Proxy, vLLM, LM Studio, LocalAI, dll. |

---

## 🚀 Instalasi & Cara Menjalankan

### 1. Jalankan Langsung via `npx` (npm)
```bash
npx @ditthtzyriness/kantor-ai-workspace
```

### 2. Clone dari GitHub & Jalankan Lokal
```bash
git clone https://github.com/Ditthtzyriness/kantor-ai-workspace.git
cd kantor-ai-workspace
npm install
npm run dev
```
Buka **`http://127.0.0.1:3000`** di browser kamu.

---

## 📁 Struktur Proyek

```text
kantor-ai-workspace/
├── app/
│   ├── api/agent/route.ts        # Universal AI Gateway (OpenAI, Gemini, Claude, Custom URL)
│   ├── globals.css               # Styling Tailwind CSS v4 & Neo-Brutalism
│   ├── layout.tsx                # Root metadata & PWA manifest
│   └── page.tsx                  # Dashboard utama, Misi Tim, Chat & Settings Modal
├── components/
│   └── IsometricOffice3D.tsx     # Engine 3D Three.js HD, tekstur prosedural & speech bubble
├── lib/
│   └── agents.ts                 # Definisi karakter, zona ruangan, & dialog unik
├── bin/
│   └── cli.js                    # Executable CLI untuk npm / npx
├── Dockerfile                    # Konfigurasi container produksi
└── package.json
```

---

## 📄 Lisensi

Dilisensikan di bawah **MIT License** — lihat file [LICENSE](LICENSE) untuk detail lengkap.
