/* =========================================================
   DATA PORTOFOLIO — ubah isi file ini untuk menyesuaikan
   konten website tanpa menyentuh HTML/CSS.
   ========================================================= */
const PORTFOLIO = {
  profile: {
    name: "Rizki Afandi",
    initials: "RA",
    role: "Web Developer",
    roles: ["Web Developer", "Front-End Engineer", "Vue.js Enthusiast", "UI Craftsman"],
    tagline:
      "Saya membangun antarmuka web yang cepat, rapi, dan mudah digunakan — dari ide hingga produk siap pakai.",
    location: "Indonesia",
    email: "email@contoh.com",
    cv: "#", // ganti dengan link file CV (PDF)
    available: true,
    socials: [
      { name: "GitHub", url: "https://github.com/rizkiafandi573-noob", icon: "github" },
      { name: "LinkedIn", url: "https://www.linkedin.com/", icon: "linkedin" },
      { name: "Instagram", url: "https://www.instagram.com/", icon: "instagram" }
    ]
  },

  about: {
    paragraphs: [
      "Halo! Saya adalah pengembang web yang berfokus pada pembuatan aplikasi front-end modern. Saya senang mengubah kebutuhan yang rumit menjadi pengalaman pengguna yang sederhana dan intuitif.",
      "Saat ini saya mendalami Pemrograman Berbasis Web, khususnya arsitektur berbasis komponen dengan Vue.js, manajemen state, serta integrasi data melalui API. Di luar coding, saya suka belajar desain UI dan menulis dokumentasi yang jelas."
    ],
    stats: [
      { value: "10+", label: "Proyek Selesai" },
      { value: "2+", label: "Tahun Belajar" },
      { value: "8", label: "Teknologi Dikuasai" }
    ]
  },

  skills: [
    {
      group: "Front-End",
      items: [
        { name: "HTML5 & CSS3", level: 92 },
        { name: "JavaScript (ES6+)", level: 85 },
        { name: "Vue.js", level: 80 },
        { name: "Responsive Design", level: 88 }
      ]
    },
    {
      group: "Back-End & Data",
      items: [
        { name: "PHP", level: 70 },
        { name: "MySQL", level: 72 },
        { name: "REST API / JSON", level: 78 },
        { name: "Node.js", level: 60 }
      ]
    }
  ],
  tools: ["Git", "GitHub", "VS Code", "Figma", "Bootstrap", "Tailwind CSS", "Postman", "npm"],

  projects: [
    {
      title: "SITTA — Bahan Ajar UT",
      category: "web",
      description:
        "Aplikasi manajemen stok bahan ajar, tracking Delivery Order, dan form pemesanan berbasis komponen Vue.js dengan data JSON.",
      tags: ["Vue.js", "Components", "JSON"],
      repo: "https://github.com/rizkiafandi573-noob/Tugas-3-Pemograman-Berbasis-Web",
      demo: "../index.html",
      accent: "#6366f1"
    },
    {
      title: "Dashboard Penjualan",
      category: "web",
      description:
        "Dashboard interaktif untuk memantau penjualan harian dengan grafik, filter periode, dan ekspor laporan.",
      tags: ["JavaScript", "Chart.js", "CSS Grid"],
      repo: "#",
      demo: "#",
      accent: "#0ea5e9"
    },
    {
      title: "Landing Page UMKM",
      category: "design",
      description:
        "Desain dan implementasi landing page untuk usaha kecil dengan fokus pada konversi dan kecepatan muat.",
      tags: ["Figma", "HTML", "Tailwind"],
      repo: "#",
      demo: "#",
      accent: "#f59e0b"
    },
    {
      title: "REST API Perpustakaan",
      category: "backend",
      description:
        "API untuk sistem peminjaman buku: autentikasi, CRUD koleksi, dan riwayat peminjaman anggota.",
      tags: ["PHP", "MySQL", "REST"],
      repo: "#",
      demo: "#",
      accent: "#10b981"
    },
    {
      title: "Aplikasi To-Do Offline",
      category: "web",
      description:
        "To-do list yang tetap berjalan tanpa internet menggunakan LocalStorage, drag & drop, dan mode gelap.",
      tags: ["JavaScript", "LocalStorage", "PWA"],
      repo: "#",
      demo: "#",
      accent: "#ec4899"
    },
    {
      title: "Redesign Portal Akademik",
      category: "design",
      description:
        "Studi kasus redesain portal akademik: riset pengguna, wireframe, hingga prototipe interaktif.",
      tags: ["UI/UX", "Figma", "Prototyping"],
      repo: "#",
      demo: "#",
      accent: "#8b5cf6"
    }
  ],

  timeline: [
    {
      period: "2024 — Sekarang",
      title: "Mahasiswa",
      place: "Universitas Terbuka",
      description:
        "Mempelajari Pemrograman Berbasis Web, basis data, dan rekayasa perangkat lunak. Aktif mengerjakan proyek praktik berbasis Vue.js."
    },
    {
      period: "2023 — 2024",
      title: "Freelance Web Developer",
      place: "Proyek Lepas",
      description:
        "Membuat website profil dan landing page untuk klien UMKM, dari desain hingga deployment."
    },
    {
      period: "2022",
      title: "Belajar Mandiri Web Development",
      place: "Kursus Online",
      description:
        "Menyelesaikan berbagai kursus HTML, CSS, JavaScript, dan Git; membangun fondasi pemrograman web."
    }
  ]
};
