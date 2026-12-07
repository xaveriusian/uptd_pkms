const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
require("dotenv").config();
const pool = require("./db");
const terminasiRoutes = require("./routes/petugasRoutes");
const asesmenRoutes = require("./routes/asesmenRoutes");
const registrasiRoutes = require("./routes/registrasiRoutes");
const rehabLogin = require("./routes/rehabRoutes");
const path = require("path");
const fs = require("fs");

const uploadsDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/terminasi", terminasiRoutes);
app.use("/api/terminasi/reunifikasi", terminasiRoutes);
app.use("/api/asesmen", asesmenRoutes);
app.use("/api/registrasi", registrasiRoutes);
app.use("/api/rehabLogin", require("./routes/rehabRoutes").rehabLogin);

app.get("/api/health", async (req, res) => {
  const result = await pool.query("SELECT NOW()");
  res.json({ ok: true, time: result.rows[0].now });
});

app.use(
  "/uploads",
  express.static(uploadsDir)
);

app.get("/api/dashboard", async (req, res) => {
  const uptd = String(req.query.uptd) === "0" ? 0 : 1;
  try {
    const counts = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM klien WHERE uptd = $1) AS clients,
        (SELECT COUNT(*)::int FROM pelapor) AS reports
    `, [uptd]);
    const genders = await pool.query(`
      SELECT
        CASE
          WHEN jenis_kelamin IS NULL OR btrim(jenis_kelamin) = '' THEN 'Belum diisi'
          WHEN lower(btrim(jenis_kelamin)) IN ('l', 'pria')
            OR lower(btrim(jenis_kelamin)) LIKE 'laki%' THEN 'Laki-laki'
          WHEN lower(btrim(jenis_kelamin)) IN ('p', 'wanita')
            OR lower(btrim(jenis_kelamin)) LIKE 'perempuan%' THEN 'Perempuan'
          ELSE btrim(jenis_kelamin)
        END AS label,
        COUNT(*)::int AS total
      FROM klien
      WHERE uptd = $1
      GROUP BY 1
      ORDER BY total DESC, label
    `, [uptd]);
    const clients = await pool.query(`
      SELECT
        k.id,
        k.nama,
        k.nik,
        k.tanggal_lahir,
        k.usia,
        k.jenis_kelamin,
        k.alamat,
        k.no_hp,
        k.uptd,
        k.created_at,
        EXISTS (SELECT 1 FROM asesmen a WHERE a.id_klien = k.id) AS has_asesmen,
        EXISTS (SELECT 1 FROM terminasi t WHERE t.klien_id = k.id) AS has_terminasi,
        COALESCE(
          json_agg(
            json_build_object(
              'id', f.id,
              'tinggi_badan_cm', f.tinggi_badan_cm,
              'berat_badan_kg', f.berat_badan_kg,
              'warna_kulit', f.warna_kulit,
              'warna_rambut', f.warna_rambut,
              'penampilan_diri', f.penampilan_diri,
              'tanda_kecacatan', f.tanda_kecacatan,
              'tanda_penelantaraan_kekerasan', f.tanda_penelantaraan_kekerasan,
              'catatan', f.catatan,
              'created_at', f.created_at
            )
            ORDER BY f.created_at DESC
          ) FILTER (WHERE f.id IS NOT NULL),
          '[]'::json
        ) AS fisik
      FROM klien k
      LEFT JOIN fisik_klien f ON f.id_klien = k.id
      WHERE k.uptd = $1
      GROUP BY k.id
      ORDER BY k.created_at DESC
      LIMIT 50
    `, [uptd]);
    const reports = await pool.query(`
      SELECT id, nama, nomor_hp, instansi_pengirim, created_at
      FROM pelapor
      ORDER BY created_at DESC
      LIMIT 50
    `);

    res.json({
      ok: true,
      counts: counts.rows[0],
      genders: genders.rows,
      clients: clients.rows,
      reports: reports.rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: "Basis data tidak merespons." });
  }
});

app.get("/api/klien/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ ok: false, message: "Klien tidak ditemukan." });
  }

  try {
    const klien = await pool.query(
      `SELECT id, nama, nik, tanggal_lahir, usia, jenis_kelamin, alamat, no_hp, created_at, updated_at
       FROM klien
       WHERE id = $1`,
      [id]
    );
    if (!klien.rows[0]) {
      return res.status(404).json({ ok: false, message: "Klien tidak ditemukan." });
    }

    const fisik = await pool.query(
      `SELECT
         id, tinggi_badan_cm, berat_badan_kg, warna_kulit, warna_rambut,
         penampilan_diri, tanda_kecacatan, tanda_penelantaraan_kekerasan,
         catatan, created_at, updated_at
       FROM fisik_klien
       WHERE id_klien = $1
       ORDER BY created_at DESC`,
      [id]
    );

    res.json({ ok: true, klien: klien.rows[0], fisik: fisik.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: "Basis data tidak merespons." });
  }
});

function blank(value) {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text === "" ? null : text;
}

function blankNumber(value, integer = false) {
  const text = blank(value);
  if (text === null) return null;
  const number = Number(text);
  if (!Number.isFinite(number)) return null;
  return integer ? Math.trunc(number) : number;
}

app.post("/api/klien/:id/rujuk", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ ok: false, message: "Klien tidak ditemukan." });
  }

  try {
    const updated = await pool.query(
      `UPDATE klien SET uptd = 1 WHERE id = $1 AND uptd = 0 RETURNING id`,
      [id]
    );
    if (!updated.rows[0]) {
      return res.status(404).json({ ok: false, message: "Klien tidak ditemukan." });
    }
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: "Klien tidak dapat dirujuk." });
  }
});

app.put("/api/klien/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ ok: false, message: "Klien tidak ditemukan." });
  }

  const klien = req.body?.klien ?? {};
  const exams = Array.isArray(req.body?.fisik) ? req.body.fisik : [];
  if (!filled(String(klien.nama ?? ""))) {
    return res.status(400).json({ ok: false, message: "Nama klien wajib diisi." });
  }
  const nik = blank(klien.nik);
  if (nik && nik.length > 16) {
    return res.status(400).json({ ok: false, message: "NIK paling banyak 16 karakter." });
  }

  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const updated = await db.query(
      `UPDATE klien
       SET nama = $2,
           nik = $3,
           tanggal_lahir = $4,
           usia = $5,
           jenis_kelamin = $6,
           alamat = $7,
           no_hp = $8
       WHERE id = $1
       RETURNING id, nama, nik, tanggal_lahir, usia, jenis_kelamin, alamat, no_hp, created_at, updated_at`,
      [
        id,
        String(klien.nama).trim(),
        nik,
        blank(klien.tanggal_lahir),
        blankNumber(klien.usia, true),
        blank(klien.jenis_kelamin),
        blank(klien.alamat),
        blank(klien.no_hp),
      ]
    );
    if (!updated.rows[0]) {
      await db.query("ROLLBACK");
      return res.status(404).json({ ok: false, message: "Klien tidak ditemukan." });
    }

    for (const exam of exams) {
      const values = [
        blankNumber(exam.tinggi_badan_cm),
        blankNumber(exam.berat_badan_kg),
        blank(exam.warna_kulit),
        blank(exam.warna_rambut),
        blank(exam.penampilan_diri),
        blank(exam.tanda_kecacatan),
        blank(exam.tanda_penelantaraan_kekerasan),
        blank(exam.catatan),
      ];
      const examId = Number(exam.id);
      if (Number.isInteger(examId)) {
        await db.query(
          `UPDATE fisik_klien
           SET tinggi_badan_cm = $2,
               berat_badan_kg = $3,
               warna_kulit = $4,
               warna_rambut = $5,
               penampilan_diri = $6,
               tanda_kecacatan = $7,
               tanda_penelantaraan_kekerasan = $8,
               catatan = $9
           WHERE id = $1 AND id_klien = $10`,
          [examId, ...values, id]
        );
      } else if (values.some((value) => value !== null)) {
        await db.query(
          `INSERT INTO fisik_klien (
             id_klien, tinggi_badan_cm, berat_badan_kg, warna_kulit, warna_rambut,
             penampilan_diri, tanda_kecacatan, tanda_penelantaraan_kekerasan, catatan
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [id, ...values]
        );
      }
    }

    await db.query("COMMIT");
    const fisik = await pool.query(
      `SELECT
         id, tinggi_badan_cm, berat_badan_kg, warna_kulit, warna_rambut,
         penampilan_diri, tanda_kecacatan, tanda_penelantaraan_kekerasan,
         catatan, created_at, updated_at
       FROM fisik_klien
       WHERE id_klien = $1
       ORDER BY created_at DESC`,
      [id]
    );
    res.json({ ok: true, klien: updated.rows[0], fisik: fisik.rows });
  } catch (error) {
    await db.query("ROLLBACK");
    console.error(error);
    const message = error.code === "23505"
      ? "NIK sudah terdaftar."
      : error.code === "22007"
        ? "Tanggal lahir tidak valid."
        : "Perubahan gagal disimpan.";
    res.status(error.code === "23505" || error.code === "22007" ? 400 : 500).json({
      ok: false,
      message,
    });
  } finally {
    db.release();
  }
});

const INSTANSI = [
  "Datang sendiri",
  "Respon Kasus",
  "Diantar Keluarga",
  "Rujukan Lembaga",
];

function filled(value) {
  return typeof value === "string" && value.trim() !== "";
}

app.post("/api/laporan", async (req, res) => {
  const { pelapor = {}, klien = {}, fisik = {} } = req.body ?? {};
  const missing = [];

  if (!filled(pelapor.nama)) missing.push("nama pelapor");
  if (!filled(pelapor.nomor_hp)) missing.push("nomor HP pelapor");
  if (!filled(pelapor.instansi_pengirim)) missing.push("instansi pengirim");
  if (!filled(klien.nama)) missing.push("nama klien");
  if (!filled(klien.jenis_kelamin)) missing.push("jenis kelamin");

  if (missing.length > 0) {
    return res.status(400).json({
      ok: false,
      message: `Lengkapi: ${missing.join(", ")}.`,
    });
  }

  if (!INSTANSI.includes(pelapor.instansi_pengirim)) {
    return res.status(400).json({ ok: false, message: "Instansi pengirim tidak valid." });
  }

  const db = await pool.connect();
  try {
    await db.query("BEGIN");

    await db.query(
      `INSERT INTO pelapor (nama, nomor_hp, instansi_pengirim)
       VALUES ($1, $2, $3)`,
      [pelapor.nama.trim(), pelapor.nomor_hp.trim(), pelapor.instansi_pengirim]
    );

    const inserted = await db.query(
      `INSERT INTO klien (nama, jenis_kelamin, nik, tanggal_lahir, usia, alamat, no_hp, uptd)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 0)
       RETURNING id`,
      [
        klien.nama.trim(),
        klien.jenis_kelamin.trim(),
        klien.nik,
        klien.tanggal_lahir,
        klien.usia,
        klien.alamat,
        klien.no_hp,
      ]
    );

    await db.query(
      `INSERT INTO fisik_klien (id_klien, catatan)
       VALUES ($1, $2)`,
      [inserted.rows[0].id, blank(fisik.catatan)]
    );

    await db.query("COMMIT");
    res.json({ ok: true });
  } catch (error) {
    await db.query("ROLLBACK");
    console.error(error);
    const message = error.code === "23505"
      ? "NIK sudah terdaftar."
      : "Laporan gagal disimpan.";
    res.status(error.code === "23505" ? 400 : 500).json({ ok: false, message });
  } finally {
    db.release();
  }
});

app.listen(3000, (error) => {
  if (error) {
    console.error(
      error.code === "EADDRINUSE"
        ? "Port 3000 is already in use. Stop the other API before starting this one."
        : error
    );
    process.exit(1);
  }

  console.log("API running on http://localhost:3000");
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query(
      "SELECT id, nama, email, password FROM petugas WHERE email = $1",
      [email]
    );

    const petugas = result.rows[0];
    const passwordMatches =
      petugas && (await bcrypt.compare(password ?? "", petugas.password));

    if (!passwordMatches) {
      return res.status(401).json({ ok: false, message: "Email atau kata sandi salah." });
    }

    await pool.query("SELECT refresh_klien_usia()");

    res.json({
      ok: true,
      user: { id: petugas.id, nama: petugas.nama, email: petugas.email },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: "Basis data tidak merespons." });
  }
});