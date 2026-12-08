export type AgentStatus = "idle" | "thinking" | "working" | "done" | "error";

export type ActivityZone = "desk" | "board" | "pantry" | "lounge" | "meeting";

export type Agent = {
  id: string;
  name: string;
  role: string;
  department: string;
  initials: string;
  color: string;
  shirtColor: number;
  skinColor: number;
  deskPos: [number, number];
  description: string;
  instruction: string;
  banterIdle: string[];
  banterWorking: string[];
  banterDone: string[];
};

export const ZONES: Record<ActivityZone, { label: string; pos: [number, number] }> = {
  desk: { label: "Meja Kerja", pos: [0, 0] },
  board: { label: "Cek Mission Board", pos: [4.2, -3.2] },
  pantry: { label: "Seduh Kopi di Pantry", pos: [-4.5, -3.5] },
  lounge: { label: "Rebahan di Sofa", pos: [-4.2, 3.4] },
  meeting: { label: "Diskusi Ruang Rapat", pos: [3.8, 3.2] },
};

export const agents: Agent[] = [
  {
    id: "raka",
    name: "Raka Pratama",
    role: "CEO & Strategist",
    department: "Executive",
    initials: "RK",
    color: "#f97316",
    shirtColor: 0xea580c,
    skinColor: 0xf1c27d,
    deskPos: [-2.6, -1.2],
    description: "Nentuin arah proyek, prioritas bisnis, dan keputusan eksekutif.",
    instruction: "Bertindak sebagai CEO. Susun visi proyek, prioritas fitur MVP, risiko utama, dan keputusan eksekusi yang tajam.",
    banterIdle: [
      "Kapan nih investor cairin dana seri A...",
      "Sepi amat brief hari ini, lempar ide dong!",
      "Lagi mikir gimana caranya cuan 10x lipat.",
      "Americano pahit dulu biar keputusan ga ngawur.",
    ],
    banterWorking: [
      "Oke gas, gue racik strategi paling gacor!",
      "Hmm, kompetitor bakal ketar-ketir liat ini...",
      "Lagi itung-itungan margin biar ga boncos.",
      "Sabar ya, lagi nyusun arah gerak tim!",
    ],
    banterDone: [
      "Pala ngebul mikirin bisnis, tapi roadmap beres!",
      "Done! Tinggal anak-anak teknis yang eksekusi.",
      "Gini dong, satu strategi kelar dalam sekejap.",
      "Oke bos, blueprint bisnis udah mendarat!",
    ],
  },
  {
    id: "sekar",
    name: "Sekar Ayu",
    role: "Product & Content Lead",
    department: "Product",
    initials: "SK",
    color: "#10b981",
    shirtColor: 0x059669,
    skinColor: 0xffdbac,
    deskPos: [0.4, -1.2],
    description: "Nulis PRD, user story, naskah, dan alur fitur produk.",
    instruction: "Bertindak sebagai Senior Product Manager & Scriptwriter. Buat spesifikasi produk, user stories, alur pengguna, dan kriteria keberhasilan.",
    banterIdle: [
      "Duh, pinggang encok duduk dari pagi...",
      "Lagi nyari referensi fitur viral di TikTok~",
      "Semoga revisi kali ini ga mendadak ya Allah.",
      "Ngemil biskuit di pantry enak kali ya?",
    ],
    banterWorking: [
      "Jari keriting ngetik PRD, bentar lagi kelar!",
      "Jangan diajak ngobrol dulu, lagi dapet wangsit!",
      "Lagi rapihin user flow biar ga bikin user bingung.",
      "Ketik... hapus... ketik lagi biar naskahnya ngena!",
    ],
    banterDone: [
      "Akhirnya kelar juga ngetik berlembar-lembar!",
      "Beres nih! Dijamin user langsung paham alurnya.",
      "Capeknya kebayar, dokumen produk udah rapi!",
      "Waktunya peregangan dulu, bahu kaku banget~",
    ],
  },
  {
    id: "dimas",
    name: "Dimas Wijaya",
    role: "Full-Stack Engineer",
    department: "Engineering",
    initials: "DM",
    color: "#38bdf8",
    shirtColor: 0x0284c7,
    skinColor: 0xe0ac69,
    deskPos: [-2.6, 1.8],
    description: "Arsitektur kode, API, database, dan optimasi performa.",
    instruction: "Bertindak sebagai Principal Full-Stack Engineer. Rancang arsitektur sistem, skema database, endpoint API, keamanan, dan langkah deployment.",
    banterIdle: [
      "Jangan sentuh kodenya kalau udah jalan...",
      "Mata udah sepet liat terminal item mulu.",
      "Pengen rebahan di sofa 5 menit aja plis.",
      "Kopi sachet ketiga hari ini, lambung aman?",
    ],
    banterWorking: [
      "Anjir bug-nya ngumpet di mana sih?!",
      "Lagi ngerakit endpoint API biar anti lemot!",
      "Sabar bro, lagi nyusun skema database...",
      "Compile sukses tanpa warning, lanjut gaspol!",
    ],
    banterDone: [
      "Otak berasap ngoding non-stop, tapi sistem jalan!",
      "Shipped! Arsitektur udah siap naik produksi.",
      "Gila, akhirnya kelar juga tanpa error merah!",
      "Rebahan dulu ah, punggung udah bunyi kretek.",
    ],
  },
  {
    id: "nadia",
    name: "Nadia Putri",
    role: "UI/UX & 3D Designer",
    department: "Design",
    initials: "ND",
    color: "#ec4899",
    shirtColor: 0xdb2777,
    skinColor: 0xffdbac,
    deskPos: [0.4, 1.8],
    description: "Visual isometrik, wireframe, warna, dan pengalaman pengguna.",
    instruction: "Bertindak sebagai Principal UI/UX Designer. Rancang tampilan visual, tata letak responsif, palet warna, dan interaksi pengguna.",
    banterIdle: [
      "Ini warnanya kurang pop deh, ganti apa ya...",
      "Lagi cuci mata liat inspirasi desain 3D.",
      "Kangen kasur rumah, tapi kerjaan numpuk.",
      "Matcha latte di pantry masih ada ga ya?",
    ],
    banterWorking: [
      "Geser 2 pixel ke kiri... nah cakep banget!",
      "Lagi milih kombinasi warna biar ga sakit mata!",
      "Sabar ya, lagi dipoles biar tampilannya mahal!",
      "Bikin wireframe dulu biar layout-nya presisi.",
    ],
    banterDone: [
      "Tadaa! Visualnya udah estetik parah nih!",
      "Kelar juga! Fix enak dilihat di HP maupun PC.",
      "Lelah tapi puas liat hasil desainnya mulus~",
      "Saatnya istirahat mata bentar dari layar!",
    ],
  },
];

export const demoResponses: Record<string, string> = {
  raka: `## Strategi Eksekutif\n\n**Keputusan Utama:** Fokus bangun versi MVP yang langsung menyelesaikan masalah inti pengguna dengan tampilan interaktif.\n\n### Prioritas Eksekusi\n1. Validasi alur utama dan kecepatan respons sistem.\n2. Pastikan tampilan mobile-first nyaman di layar HP.\n3. Ukur retensi pengguna harian sebelum menambah modul baru.`,
  sekar: `## Spesifikasi Produk (PRD)\n\n### Alur Pengguna Utama\n- Pengguna masuk ke ruang kantor virtual 3D dan melihat aktivitas tiap agen.\n- Pengguna mengirim 1 brief proyek melalui tombol **Misi Tim**.\n- Tiap agen menuju meja kerja, memproses tugas, dan melaporkan hasil.\n\n### Acceptance Criteria\n- Balon dialog karakter muncul real-time sesuai status kerja.\n- Hasil kerja bisa diunduh dalam format Markdown maupun JSON.`,
  dimas: `## Arsitektur Teknis\n\n### Komponen Sistem\n- **Frontend 3D:** Next.js App Router + Three.js Isometric WebGL Renderer.\n- **AI Gateway:** Server Route Handler \`/api/agent\` mendukung OpenAI, Gemini, Groq, dan OpenRouter.\n- **State & Persistence:** LocalStorage sinkronisasi real-time untuk log aktivitas dan riwayat proyek.`,
  nadia: `## Konsep UI/UX & Visual\n\n### Arah Desain\n- Ruang kantor isometrik 3D dengan pencahayaan hangat, tanaman indoor, ruang kerja bersekat, Mission Board, pantry kopi, dan sofa santai.\n- Floating HTML speech bubble di atas kepala karakter agar status dan celetukan terbaca jelas di layar HP.`,
};
