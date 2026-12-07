const express = require("express");
const router = express.Router();
const pool = require("../db");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const {
  s3,
  BUCKET,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require("../config/storage");

const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
  },

  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Format foto harus JPG, PNG, atau WEBP."));
    }
  },
});

function handlePhotoUpload(req, res, next) {
  upload.single("foto")(req, res, (error) => {
    if (error) {
      const message =
        error.code === "LIMIT_FILE_SIZE"
          ? "Ukuran foto maksimal 5 MB."
          : error.message;

      return res.status(400).json({
        ok: false,
        message,
      });
    }

    next();
  });
}

function blank(value) {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text === "" ? null : text;
}

function text(value) {
  if (value === null || value === undefined) return "";
  return String(value);
}

function dateOnly(value) {
  if (!value) return "";
  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}/.test(value) &&
    !value.includes("T")
  ) {
    return value.slice(0, 10);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function tooLong(value, limit) {
  return value !== null && value.length > limit;
}

function integerIn(value, min, max) {
  const raw = blank(value);
  if (raw === null) return { ok: true, value: null };
  if (!/^\d+$/.test(raw)) return { ok: false };
  const number = Number(raw);
  if (!Number.isInteger(number) || number < min || number > max)
    return { ok: false };
  return { ok: true, value: number };
}

function flag(value) {
  return value === true || value === "true" || value === 1 || value === "1";
}

function splitNomor(value) {
  const match = String(value || "").match(/^(\d{4})\/(\d{1,2})\/(\d+)$/);
  if (!match) return { tahun: "", bulan: "", no_urut: "" };
  return {
    tahun: match[1],
    bulan: String(Number(match[2])),
    no_urut: String(Number(match[3])),
  };
}

function composeNomor(tahun, bulan, noUrut) {
  if (tahun === null || bulan === null || noUrut === null) return null;
  return `${tahun}/${String(bulan).padStart(2, "0")}/${String(noUrut).padStart(3, "0")}`;
}

function nikError(value, label) {
  if (!value) return "";
  if (value.length > 16 || !/^\d+$/.test(value)) {
    return `${label} harus angka dan paling banyak 16 digit.`;
  }
  return "";
}

function hasS3Bucket() {
  return Boolean(BUCKET && String(BUCKET).trim() !== "");
}

async function resolveFotoUrl(req, key) {
  if (!key) return null;
  if (hasS3Bucket()) {
    return getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: BUCKET,
        Key: key,
      }),
      { expiresIn: 3600 },
    );
  }
  return `${req.protocol}://${req.get("host")}/uploads/${key}`;
}

function parseFaceEmbedding(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  let parsed = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed) || parsed.length === 0) return null;
  if (!parsed.every((n) => typeof n === "number" && Number.isFinite(n))) {
    return null;
  }
  return parsed;
}

function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length === 0) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

router.post("/verify-face", async (req, res) => {
  const embedding = parseFaceEmbedding(req.body?.embedding);
  if (!embedding) {
    return res
      .status(400)
      .json({ ok: false, message: "Embedding wajah tidak valid." });
  }

  try {
    const result = await pool.query(
      `SELECT id, nama, nik, uptd, foto, face_embedding
       FROM klien
       WHERE face_embedding IS NOT NULL`,
    );

    let bestMatch = null;
    let bestScore = -1;

    for (const row of result.rows) {
      const candidate = parseFaceEmbedding(row.face_embedding);
      if (!candidate) continue;
      const score = cosineSimilarity(embedding, candidate);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = row;
      }
    }

    const formattedBestScore =
      bestScore >= 0 ? Number(bestScore.toFixed(4)) : 0;

    if (bestMatch && bestScore >= 0.78) {
      const fotoUrl = await resolveFotoUrl(req, bestMatch.foto);

      return res.json({
        ok: true,
        matched: true,
        similarity: formattedBestScore,
        best_similarity: formattedBestScore,
        client: {
          id: bestMatch.id,
          nama: bestMatch.nama,
          nik: bestMatch.nik,
          uptd: bestMatch.uptd,
          foto_url: fotoUrl,
        },
      });
    }

    res.json({
      ok: true,
      matched: false,
      best_similarity: formattedBestScore,
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ ok: false, message: "Verifikasi wajah gagal diproses." });
  }
});

router.get("/klien", async (req, res) => {
  const uptd = String(req.query.uptd) === "0" ? 0 : 1;
  try {
    const result = await pool.query(`
      SELECT id, nama, nik
      FROM klien
      WHERE uptd = $1
      ORDER BY nama ASC
    `, [uptd]);
    res.json({ ok: true, klien: result.rows });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ ok: false, message: "Daftar klien tidak dapat dimuat." });
  }
});

router.get("/nomor", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT tahun, bulan, MAX(no_urut)::int AS terakhir
      FROM registrasi
      WHERE tahun IS NOT NULL AND bulan IS NOT NULL AND no_urut IS NOT NULL
      GROUP BY tahun, bulan
    `);
    const nomor = {};
    for (const row of result.rows) {
      nomor[`${row.tahun}-${row.bulan}`] = row.terakhir;
    }
    res.json({ ok: true, nomor });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: "Nomor urut tidak dapat dimuat." });
  }
});

router.get("/berikutnya", async (req, res) => {
  const tahun = integerIn(req.query.tahun, 2000, 2100);
  const bulan = integerIn(req.query.bulan, 1, 12);
  if (!tahun.ok || !bulan.ok || tahun.value === null || bulan.value === null) {
    return res
      .status(400)
      .json({ ok: false, message: "Tahun dan bulan tidak valid." });
  }

  try {
    const result = await pool.query(
      `SELECT COALESCE(MAX(no_urut), 0) + 1 AS no_urut
       FROM registrasi
       WHERE tahun = $1 AND bulan = $2`,
      [tahun.value, bulan.value],
    );
    res.json({ ok: true, no_urut: result.rows[0].no_urut });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ ok: false, message: "Nomor urut tidak dapat dimuat." });
  }
});

router.get("/klien/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res
      .status(400)
      .json({ ok: false, message: "Klien tidak ditemukan." });
  }

  try {
    const klien = await pool.query(
      `SELECT id, nama, nik, tanggal_lahir, jenis_kelamin, alamat, foto
       FROM klien
       WHERE id = $1`,
      [id],
    );
    if (!klien.rows[0]) {
      return res
        .status(404)
        .json({ ok: false, message: "Klien tidak ditemukan." });
    }

    const asesmen = await pool.query(
      `SELECT no_registrasi, tempat_lahir, pendidikan, status_pernikahan, agama, tanggal_masuk_uptd
       FROM asesmen
       WHERE id_klien = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [id],
    );
    const registrasi = await pool.query(
      `SELECT tahun, bulan, no_urut, nama_petugas_penerima, jenis_ppks, gambaran_permasalahan,
              pj_nama, pj_nik, pj_instansi, pj_no_hp, pj_alamat,
              fc_identitas_wbs, surat_keterangan_telantar, surat_keterangan_kesehatan,
              hasil_pemeriksaan_identitas, lainnya
       FROM registrasi
       WHERE id_klien = $1`,
      [id],
    );

    const person = klien.rows[0];
    const record = asesmen.rows[0] ?? {};
    const intake = registrasi.rows[0];
    const parsed = splitNomor(record.no_registrasi);

    const fotoUrl = await resolveFotoUrl(req, person.foto);

    res.json({
      ok: true,
      has_registrasi: Boolean(intake),
      form: {
        foto: text(person.foto),
        foto_url: fotoUrl,
        tahun: text(intake?.tahun || parsed.tahun),
        bulan: text(intake?.bulan || parsed.bulan),
        no_urut: text(intake?.no_urut || parsed.no_urut),
        tanggal_masuk: dateOnly(record.tanggal_masuk_uptd),
        nama_petugas_penerima: text(intake?.nama_petugas_penerima),
        nama: text(person.nama),
        nik: text(person.nik),
        tempat_lahir: text(record.tempat_lahir),
        tanggal_lahir: dateOnly(person.tanggal_lahir),
        jenis_kelamin: text(person.jenis_kelamin),
        agama: text(record.agama),
        pendidikan: text(record.pendidikan),
        status_kawin: text(record.status_pernikahan),
        jenis_ppks: text(intake?.jenis_ppks),
        alamat: text(person.alamat),
        gambaran_permasalahan: text(intake?.gambaran_permasalahan),
        pj_nama: text(intake?.pj_nama),
        pj_nik: text(intake?.pj_nik),
        pj_instansi: text(intake?.pj_instansi),
        pj_no_hp: text(intake?.pj_no_hp),
        pj_alamat: text(intake?.pj_alamat),
        fc_identitas_wbs: Boolean(intake?.fc_identitas_wbs),
        surat_keterangan_telantar: Boolean(intake?.surat_keterangan_telantar),
        surat_keterangan_kesehatan: Boolean(intake?.surat_keterangan_kesehatan),
        hasil_pemeriksaan_identitas: Boolean(
          intake?.hasil_pemeriksaan_identitas,
        ),
        lainnya: Boolean(intake?.lainnya),
      },
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ ok: false, message: "Registrasi tidak dapat dimuat." });
  }
});

router.post("/",  handlePhotoUpload, async (req, res) => {
  let uploadedFotoKey = null;
  let uploadedLocalPath = null;
  const body = req.body ?? {};
  const nama = blank(body.nama);

  if (!nama) {
    return res
      .status(400)
      .json({ ok: false, message: "Nama klien wajib diisi." });
  }
  if (tooLong(nama, 100)) {
    return res
      .status(400)
      .json({ ok: false, message: "Nama klien paling banyak 100 karakter." });
  }

  const nik = blank(body.nik);
  const pjNik = blank(body.pj_nik);
  const nikMessage =
    nikError(nik, "NIK klien") || nikError(pjNik, "NIK penanggung jawab");
  if (nikMessage) {
    return res.status(400).json({ ok: false, message: nikMessage });
  }

  const tahun = integerIn(body.tahun, 2000, 2100);
  const bulan = integerIn(body.bulan, 1, 12);
  const noUrut = integerIn(body.no_urut, 1, 99999);
  if (!tahun.ok || !bulan.ok || !noUrut.ok) {
    return res
      .status(400)
      .json({ ok: false, message: "Nomor registrasi tidak valid." });
  }
  const parts = [tahun.value, bulan.value, noUrut.value];
  const filledParts = parts.filter((part) => part !== null).length;
  if (filledParts > 0 && filledParts < 3) {
    return res.status(400).json({
      ok: false,
      message: "Lengkapi tahun, bulan, dan nomor urut.",
    });
  }

  const tempatLahir = blank(body.tempat_lahir);
  const agama = blank(body.agama);
  const pendidikan = blank(body.pendidikan);
  const statusKawin = blank(body.status_kawin);
  const jenisKelamin = blank(body.jenis_kelamin);
  const petugas = blank(body.nama_petugas_penerima);
  const jenisPpks = blank(body.jenis_ppks);
  const pjNama = blank(body.pj_nama);
  const pjInstansi = blank(body.pj_instansi);
  const pjNoHp = blank(body.pj_no_hp);
  if (
    tooLong(tempatLahir, 100) ||
    tooLong(agama, 50) ||
    tooLong(pendidikan, 100) ||
    tooLong(statusKawin, 50) ||
    tooLong(jenisKelamin, 20) ||
    tooLong(petugas, 100) ||
    tooLong(jenisPpks, 100) ||
    tooLong(pjNama, 100) ||
    tooLong(pjInstansi, 150) ||
    tooLong(pjNoHp, 20)
  ) {
    return res
      .status(400)
      .json({ ok: false, message: "Ada isian yang terlalu panjang." });
  }

  const noRegistrasi = composeNomor(tahun.value, bulan.value, noUrut.value);
  const mapped = [
    noRegistrasi,
    tempatLahir,
    pendidikan,
    statusKawin,
    agama,
    blank(body.tanggal_masuk),
  ];

  const db = await pool.connect();
  try {
    await db.query("BEGIN");

    let foto = null;

    if (req.file) {
      const extension = path.extname(req.file.originalname).toLowerCase() || ".jpg";
      const key = `klien/${crypto.randomUUID()}${extension}`;

      if (hasS3Bucket()) {
        uploadedFotoKey = key;
        await s3.send(
          new PutObjectCommand({
            Bucket: BUCKET,
            Key: uploadedFotoKey,
            Body: req.file.buffer,
            ContentType: req.file.mimetype,
          })
        );
      } else {
        const localPath = path.join(__dirname, "..", "uploads", key);
        await fs.promises.mkdir(path.dirname(localPath), { recursive: true });
        await fs.promises.writeFile(localPath, req.file.buffer);
        uploadedLocalPath = localPath;
      }

      foto = key;
    }

    const faceEmbedding = parseFaceEmbedding(body.face_embedding);
    const faceEmbeddingJson = faceEmbedding ? JSON.stringify(faceEmbedding) : null;

    const requestedId = Number(body.id_klien);
    let idKlien;
    if (Number.isInteger(requestedId) && requestedId > 0) {
      const updated = await db.query(
        `UPDATE klien
         SET nama = $1, nik = $2, tanggal_lahir = $3, jenis_kelamin = $4, alamat = $5,
             foto = COALESCE($6, foto),
             face_embedding = COALESCE($8::jsonb, face_embedding)
         WHERE id = $7
         RETURNING id`,
        [
          nama,
          nik,
          blank(body.tanggal_lahir),
          jenisKelamin,
          blank(body.alamat),
          foto,
          requestedId,
          faceEmbeddingJson,
        ],
      );
      if (!updated.rows[0]) {
        await db.query("ROLLBACK");
        return res
          .status(404)
          .json({ ok: false, message: "Klien tidak ditemukan." });
      }
      idKlien = updated.rows[0].id;
    } else {
      const inserted = await db.query(
        `INSERT INTO klien (nama, nik, tanggal_lahir, jenis_kelamin, alamat, foto, uptd, face_embedding)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
         RETURNING id`,
        [
          nama,
          nik,
          blank(body.tanggal_lahir),
          jenisKelamin,
          blank(body.alamat),
          foto,
          String(body.uptd) === "0" ? 0 : 1,
          faceEmbeddingJson,
        ],
      );
      idKlien = inserted.rows[0].id;
    }

    const existingAsesmen = await db.query(
      `SELECT id FROM asesmen WHERE id_klien = $1 ORDER BY created_at DESC LIMIT 1`,
      [idKlien],
    );
    if (existingAsesmen.rows[0]) {
      await db.query(
        `UPDATE asesmen
         SET no_registrasi = $2,
             tempat_lahir = $3,
             pendidikan = $4,
             status_pernikahan = $5,
             agama = $6,
             tanggal_masuk_uptd = $7
         WHERE id = $1`,
        [existingAsesmen.rows[0].id, ...mapped],
      );
    } else {
      await db.query(
        `INSERT INTO asesmen (
           id_klien, no_registrasi, tempat_lahir, pendidikan, status_pernikahan, agama, tanggal_masuk_uptd
         ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [idKlien, ...mapped],
      );
    }

    await db.query(
      `INSERT INTO registrasi (
         id_klien, tahun, bulan, no_urut, nama_petugas_penerima, jenis_ppks, gambaran_permasalahan,
         pj_nama, pj_nik, pj_instansi, pj_no_hp, pj_alamat,
         fc_identitas_wbs, surat_keterangan_telantar, surat_keterangan_kesehatan, hasil_pemeriksaan_identitas,
         lainnya
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7,
         $8, $9, $10, $11, $12,
         $13, $14, $15, $16, $17
       )
       ON CONFLICT (id_klien) DO UPDATE SET
         tahun = EXCLUDED.tahun,
         bulan = EXCLUDED.bulan,
         no_urut = EXCLUDED.no_urut,
         nama_petugas_penerima = EXCLUDED.nama_petugas_penerima,
         jenis_ppks = EXCLUDED.jenis_ppks,
         gambaran_permasalahan = EXCLUDED.gambaran_permasalahan,
         pj_nama = EXCLUDED.pj_nama,
         pj_nik = EXCLUDED.pj_nik,
         pj_instansi = EXCLUDED.pj_instansi,
         pj_no_hp = EXCLUDED.pj_no_hp,
         pj_alamat = EXCLUDED.pj_alamat,
         fc_identitas_wbs = EXCLUDED.fc_identitas_wbs,
         surat_keterangan_telantar = EXCLUDED.surat_keterangan_telantar,
         surat_keterangan_kesehatan = EXCLUDED.surat_keterangan_kesehatan,
         hasil_pemeriksaan_identitas = EXCLUDED.hasil_pemeriksaan_identitas,
         lainnya = EXCLUDED.lainnya`,
      [
        idKlien,
        tahun.value,
        bulan.value,
        noUrut.value,
        petugas,
        jenisPpks,
        blank(body.gambaran_permasalahan),
        pjNama,
        pjNik,
        pjInstansi,
        pjNoHp,
        blank(body.pj_alamat),
        flag(body.fc_identitas_wbs),
        flag(body.surat_keterangan_telantar),
        flag(body.surat_keterangan_kesehatan),
        flag(body.hasil_pemeriksaan_identitas),
        flag(body.lainnya),
      ],
    );

    await db.query("COMMIT");
    res.json({ ok: true, id_klien: idKlien, no_registrasi: noRegistrasi });
  } catch (error) {
    try {
    await db.query("ROLLBACK");
  } catch (rollbackError) {
    console.error("Rollback error:", rollbackError);
  }

  if (uploadedFotoKey) {
    try {
      await s3.send(
        new DeleteObjectCommand({
          Bucket: BUCKET,
          Key: uploadedFotoKey,
        })
      );
    } catch (deleteError) {
      console.error("Failed to delete uploaded photo:", deleteError);
    }
  }

  if (uploadedLocalPath) {
    try {
      await fs.promises.unlink(uploadedLocalPath);
    } catch (deleteError) {
      console.error("Failed to delete local uploaded photo:", deleteError);
    }
  }

  console.error(error);
    console.error(error);
    let message = "Registrasi gagal disimpan.";
    let status = 500;
    if (error.code === "23505" && error.constraint === "registrasi_nomor_key") {
      message = "Nomor registrasi sudah dipakai.";
      status = 400;
    } else if (error.code === "23505") {
      message = "NIK sudah terdaftar.";
      status = 400;
    } else if (error.code === "22007") {
      message = "Ada tanggal yang tidak valid.";
      status = 400;
    }
    res.status(status).json({ ok: false, message });
  } finally {
    db.release();
  }
});

module.exports = router;
