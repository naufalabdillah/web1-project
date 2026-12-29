const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const isVercel = Boolean(process.env.VERCEL);
const localDbPath = path.join(__dirname, 'gatein.db');
const dbPath = isVercel ? '/tmp/gatein.db' : localDbPath;

if (isVercel) {
  if (!fs.existsSync(dbPath) && fs.existsSync(localDbPath)) {
    fs.copyFileSync(localDbPath, dbPath);
  }
} else if (!fs.existsSync(__dirname)) {
  fs.mkdirSync(__dirname, { recursive: true });
}

const db = new DatabaseSync(dbPath);

// Aktifkan foreign key constraint di SQLite
db.exec('PRAGMA foreign_keys = ON;');

/**
 * Inisialisasi tabel database dan data awal (seed) jika masih kosong.
 */
function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS informasi (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      judul TEXT NOT NULL,
      kategori TEXT NOT NULL,
      ringkasan TEXT NOT NULL,
      konten TEXT NOT NULL,
      ikon TEXT DEFAULT 'bi-wifi',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS paket_internet (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nama_paket TEXT NOT NULL,
      kecepatan TEXT NOT NULL,
      harga INTEGER NOT NULL,
      kuota TEXT NOT NULL,
      deskripsi TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nama TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      no_hp TEXT,
      alamat TEXT,
      paket_id INTEGER,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (paket_id) REFERENCES paket_internet(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS tagihan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      paket_id INTEGER NOT NULL,
      kode_tagihan TEXT NOT NULL UNIQUE,
      bulan_tagihan TEXT NOT NULL,
      jumlah INTEGER NOT NULL,
      status_bayar TEXT NOT NULL DEFAULT 'Belum Lunas',
      jatuh_tempo TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (paket_id) REFERENCES paket_internet(id) ON DELETE CASCADE
    );
  `);

  seedInitialData();
}

function seedInitialData() {
  const paketCount = db.prepare('SELECT COUNT(*) AS total FROM paket_internet').get().total;
  if (paketCount === 0) {
    const insertPaket = db.prepare(`
      INSERT INTO paket_internet (nama_paket, kecepatan, harga, kuota, deskripsi)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertPaket.run(
      'Gate-IN Hemat',
      '20 Mbps',
      165000,
      'Unlimited (Tanpa FUP)',
      'Cocok untuk pengguna rumahan ringan, browsing, media sosial, dan belajar online.'
    );
    insertPaket.run(
      'Gate-IN Mahasiswa',
      '35 Mbps',
      225000,
      'Unlimited (Tanpa FUP)',
      'Paket favorit anak kos dan mahasiswa untuk kuliah daring, coding, streaming HD, dan gaming kasual.'
    );
    insertPaket.run(
      'Gate-IN Keluarga',
      '50 Mbps',
      295000,
      'Unlimited (Tanpa FUP)',
      'Koneksi stabil untuk 5-8 perangkat sekaligus, streaming 4K, dan Work From Home.'
    );
    insertPaket.run(
      'Gate-IN Bisnis',
      '100 Mbps',
      490000,
      'Unlimited Dedicated Ratio 1:1',
      'Kecepatan tinggi dengan prioritas jaringan untuk kantor kecil, kafe, dan UMKM.'
    );
  }

  const infoCount = db.prepare('SELECT COUNT(*) AS total FROM informasi').get().total;
  if (infoCount === 0) {
    const insertInfo = db.prepare(`
      INSERT INTO informasi (judul, kategori, ringkasan, konten, ikon)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertInfo.run(
      'Tentang Gate-IN (Gate Internet)',
      'Profil Provider',
      'Mengenal Gate-IN, penyedia layanan WiFi & Internet Fiber Optik lokal dengan filosofi "Get In" ke dunia digital tanpa batas.',
      'Gate-IN (Gate Internet) adalah penyedia layanan internet (ISP) berbasis fiber optik yang namanya terinspirasi dari kata bahasa Inggris "Get In", bermakna gerbang masuk bagi masyarakat menuju konektivitas digital yang cepat, stabil, dan terjangkau.\n\nDidirikan untuk menjawab kebutuhan akses internet mahasiswa, keluarga, dan pelaku UMKM, Gate-IN menghadirkan jaringan 100% Fiber To The Home (FTTH) tanpa batasan kuota (No FUP). Dengan dukungan tim teknisi lokal yang responsif, kami berkomitmen menjaga kualitas koneksi dengan SLA uptime 99,5%.\n\nMelalui website ini, calon pelanggan dapat mempelajari layanan kami, melakukan registrasi akun, memilih paket internet sesuai kebutuhan, serta memantau paket dan tagihan bulanan secara praktis di halaman Beranda.',
      'bi-router'
    );

    insertInfo.run(
      'Pilihan Paket Internet Fiber Gate-IN',
      'Layanan & Paket',
      'Tersedia 4 pilihan paket mulai dari 20 Mbps hingga 100 Mbps dengan harga ramah kantong mahasiswa dan tanpa FUP.',
      'Gate-IN menyediakan berbagai paket internet rumahan maupun bisnis yang dapat disesuaikan dengan kebutuhan Anda:\n\n1. Gate-IN Hemat (20 Mbps) - Rp 165.000/bulan: Ideal untuk 1-3 perangkat, browsing, dan video call.\n2. Gate-IN Mahasiswa (35 Mbps) - Rp 225.000/bulan: Paket paling diminati penghuni kos dan mahasiswa untuk tugas kuliah, rapat Zoom, dan hiburan.\n3. Gate-IN Keluarga (50 Mbps) - Rp 295.000/bulan: Koneksi lancar untuk banyak perangkat sekaligus dalam satu rumah.\n4. Gate-IN Bisnis (100 Mbps) - Rp 490.000/bulan: Bandwidth besar dengan prioritas trafik untuk kafe, kantor, dan usaha.\n\nSeluruh paket sudah termasuk peminjaman perangkat ONT/Router WiFi Dual-Band tanpa biaya sewa tambahan.',
      'bi-speedometer2'
    );

    insertInfo.run(
      'Jangkauan Area & Infrastruktur Fiber Optik',
      'Jaringan',
      'Gate-IN melayani kawasan perumahan, area kampus, dan pusat UMKM dengan jalur kabel optik bawah tanah dan udara.',
      'Infrastruktur jaringan Gate-IN menggunakan teknologi GPON (Gigabit Passive Optical Network) yang mampu menghantarkan data berkecepatan tinggi dengan latensi rendah.\n\nSaat ini area cakupan Gate-IN meliputi:\n- Kawasan Pendidikan & Kos Mahasiswa (Bandung Timur, Cibiru, Jatinangor, Dago)\n- Komplek Perumahan & Cluster Residen\n- Sentra Bisnis, Ruko, dan Coworking Space\n\nSetiap ODP (Optical Distribution Point) dipantau 24 jam secara real-time untuk meminimalisir gangguan akibat cuaca maupun pemutusan kabel.',
      'bi-geo-alt'
    );

    insertInfo.run(
      'Prosedur Pendaftaran & Pemasangan Baru',
      'Panduan',
      'Langkah mudah berlangganan WiFi Gate-IN dari registrasi online hingga aktivasi router dalam 1x24 jam.',
      'Ingin pasang WiFi Gate-IN di rumah atau kos Anda? Ikuti langkah-langkah berikut:\n\n1. Buka halaman Registrasi dan isi data diri beserta alamat pemasangan lengkap.\n2. Pilih paket internet yang diinginkan pada formulir registrasi.\n3. Lakukan Login menggunakan akun yang telah didaftarkan.\n4. Tim teknisi Gate-IN akan melakukan survei ketersediaan port ODP di lokasi Anda.\n5. Penarikan kabel fiber dan instalasi router WiFi selesai dalam waktu maksimal 1x24 jam setelah konfirmasi.\n6. Cek status paket aktif dan rincian tagihan bulanan langsung pada halaman Beranda.',
      'bi-tools'
    );

    insertInfo.run(
      'Promo Spesial Mahasiswa & Gratis Biaya Pasang',
      'Promo',
      'Dapatkan gratis biaya instalasi senilai Rp 250.000 untuk pendaftaran baru selama periode semester aktif.',
      'Kabar gembira bagi mahasiswa dan pelanggan baru Gate-IN! Selama periode promo berlangsung, pelanggan yang mendaftar paket Gate-IN Mahasiswa (35 Mbps) atau lebih tinggi berhak mendapatkan:\n\n- Gratis biaya instalasi awal (hemat Rp 250.000)\n- Gratis kabel dropcore hingga 100 meter\n- Prioritas jadwal pemasangan di hari yang sama\n\nPromo berlaku otomatis saat Anda melakukan pendaftaran melalui halaman Registrasi di website resmi Gate-IN.',
      'bi-tags'
    );

    insertInfo.run(
      'Layanan Customer Care & Pembayaran Tagihan',
      'Dukungan',
      'Dukungan teknis 24/7 serta kemudahan cek tagihan dan status pembayaran langsung dari halaman Beranda.',
      'Gate-IN menyediakan pusat bantuan pelanggan yang siap membantu kendala koneksi maupun administrasi tagihan:\n\n- WhatsApp Care & Helpdesk: 0812-2455-2026 (24 Jam)\n- Email Resmi: support@gate-in.net.id\n- Jatuh Tempo Tagihan: Setiap tanggal 20 setiap bulannya\n\nUntuk melihat paket internet yang sedang Anda gunakan beserta nominal tagihan bulan berjalan, silakan login terlebih dahulu lalu buka menu Beranda. Anda juga dapat melakukan konfirmasi pembayaran langsung dari halaman tersebut.',
      'bi-headset'
    );
  }

  const userCount = db.prepare('SELECT COUNT(*) AS total FROM users').get().total;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (nama, username, email, password, no_hp, alamat, paket_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const infoUser = insertUser.run(
      'Muhamad Naufal Abdilah',
      'naufal',
      'naufal@gate-in.id',
      '123456',
      '081234567890',
      'Jl. Soekarno Hatta No. 102, Bandung',
      2
    );

    const insertTagihan = db.prepare(`
      INSERT INTO tagihan (user_id, paket_id, kode_tagihan, bulan_tagihan, jumlah, status_bayar, jatuh_tempo)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertTagihan.run(
      infoUser.lastInsertRowid,
      2,
      'INV-GI-202611-001',
      'November 2026',
      225000,
      'Belum Lunas',
      '2026-11-25'
    );
  }
}

initDatabase();

module.exports = db;
