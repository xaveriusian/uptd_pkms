# UPTD PKMS

Sistem informasi manajemen layanan kesejahteraan sosial untuk **UPTD** dan **Rehab** (`uptd = 1` untuk UPTD, `uptd = 0` untuk Rehab), mencakup alur pelaporan, registrasi klien dengan verifikasi identitas & liveness wajah, asesmen, hingga terminasi dan reunifikasi.

## Fitur Utama

- **Registrasi & Verifikasi Identitas Wajah (`@vladmandic/human`)**:
  - Tantangan liveness 3 tahap berurutan (dekatkan wajah ke tengah kamera, tengok kanan & kiri, kedip mata) dengan dukungan kamera depan/belakang (laptop & HP).
  - Mode darurat / bypass petugas untuk pengambilan embedding pasif ketika klien tidak kooperatif.
  - Pencocokan wajah lintas unit (`UPTD` & `Rehab`) menggunakan *Cosine Similarity* (`>= 0.78`) terhadap `face_embedding` (`JSONB`) di PostgreSQL untuk mencegah duplikasi data dan memuat profil klien lama.
- **Pelaporan, Asesmen, & Terminasi/Reunifikasi**:
  - Pencatatan data pelapor, profil klien, pemeriksaan fisik (`fisik_klien`), asesmen, riwayat kasus, kebutuhan, rencana, keluarga, serta terminasi & reunifikasi.
- **Penyimpanan Foto Fleksibel**:
  - Menggunakan S3/Object Storage jika `NEON_STORAGE_BUCKET` dikonfigurasi, atau otomatis fallback ke penyimpanan lokal (`backend/uploads/`) saat pengembangan lokal.

## Teknologi

- **Frontend**: React 19, Vite, Tailwind CSS, React Router, `@vladmandic/human`, `lucide-react`
- **Backend**: Node.js, Express, PostgreSQL (`pg`), Multer, `bcryptjs`, `@aws-sdk/client-s3`
- **Database**: PostgreSQL 16 (Docker Compose)

## Prasyarat

- Node.js (v18+ atau v20+) & npm
- Docker & Docker Compose

## Cara Menjalankan Secara Lokal

### 1. Jalankan Database PostgreSQL (Docker)

```bash
docker compose up -d
```

PostgreSQL akan berjalan di port host `5433` (`postgresql://postgres:postgres@localhost:5433/uptd_pkms`).

### 2. Inisialisasi Skema Database

Tunggu hingga container `pkms-postgres` siap, lalu jalankan skema SQL:

```bash
docker exec -i pkms-postgres psql -U postgres -d uptd_pkms < backend/schema.sql
```

*(Opsional)* Buat akun login awal untuk `petugas` (`admin@pkms.id`) dan `rehab` (`rehab@pkms.id`) dengan password `admin123`:

```bash
cd backend && npm install && cd ..
node -e '
const bcrypt = require("./backend/node_modules/bcryptjs");
const { Pool } = require("./backend/node_modules/pg");
const pool = new Pool({ connectionString: "postgresql://postgres:postgres@localhost:5433/uptd_pkms", ssl: false });
(async () => {
  const hash = await bcrypt.hash("admin123", 10);
  await pool.query(
    "INSERT INTO petugas (nama, email, password, jabatan) VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO NOTHING",
    ["Admin PKMS", "admin@pkms.id", hash, "Petugas"]
  );
  await pool.query(
    "INSERT INTO rehab (nama, email, password) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING",
    ["Petugas Rehab", "rehab@pkms.id", hash]
  );
  await pool.end();
})();
'
```

### 3. Konfigurasi Environment Variables

Salin file contoh `.env.example`:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Jika menggunakan penyimpanan foto lokal, biarkan `NEON_STORAGE_BUCKET=` kosong di `backend/.env`.

### 4. Jalankan Backend

```bash
cd backend
npm install
node server.js
```

API backend akan berjalan di `http://localhost:3000`.

### 5. Jalankan Frontend

Buka terminal baru:

```bash
cd frontend
npm install
npm run dev
```

Untuk memeriksa build produksi frontend:

```bash
cd frontend
npm run build
```

## Struktur Proyek

```text
.
├── docker-compose.yml          # Container PostgreSQL lokal (port 5433)
├── backend/
│   ├── .env.example            # Template environment backend
│   ├── config/storage.js       # Konfigurasi S3 / Object Storage
│   ├── db.js                   # Pool PostgreSQL (auto-disable SSL untuk localhost)
│   ├── routes/                 # Endpoint API (registrasi, asesmen, petugas, rehab)
│   ├── schema.sql              # Skema tabel PostgreSQL
│   └── server.js               # Entry point Express & static /uploads
└── frontend/
    ├── .env.example            # Template environment frontend
    └── src/
        ├── api.js              # Helper base URL API
        ├── components/         # Komponen UI (termasuk FaceVerificationModal.jsx)
        └── pages/              # Halaman aplikasi (termasuk registrasi.jsx)
```
