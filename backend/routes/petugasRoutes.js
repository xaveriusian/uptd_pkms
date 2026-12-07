
const express = require("express");
const router = express.Router();
const pool = require("../db");

// GET /api/terminasi/klien
// Retrieve klien list for the dropdown
router.get("/klien", async (req, res) => {
  const uptd = String(req.query.uptd) === "0" ? 0 : 1;
  try {
    const result = await pool.query(`
      SELECT id, nama, nik, usia, jenis_kelamin, created_at, uptd
      FROM klien
      WHERE uptd = $1
      ORDER BY nama ASC
    `, [uptd]);

    return res.status(200).json({
      ok: true,
      data: result.rows,
    });

  } catch (error) {
    console.error("Error fetching klien:", error);

    return res.status(500).json({
      ok: false,
      message: "Gagal mengambil data klien.",
    });
  }
});

router.get("/klien/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ ok: false, message: "Klien tidak ditemukan." });
  }

  try {
    const result = await pool.query(
      `SELECT nama_pekerja_sosial, tanggal_awal_pelayanan, tanggal_akhir_pelayanan,
              alasan_pemberian_pelayanan, intervensi_kegiatan, alasan_terminasi, rujukan
       FROM terminasi
       WHERE klien_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ ok: false, message: "Terminasi tidak ditemukan." });
    }
    const row = result.rows[0];
    return res.json({
      ok: true,
      terminasi: {
        nama_pekerja_sosial: row.nama_pekerja_sosial || "",
        tanggal_awal_pelayanan: row.tanggal_awal_pelayanan,
        tanggal_akhir_pelayanan: row.tanggal_akhir_pelayanan,
        alasan_pemberian_pelayanan: row.alasan_pemberian_pelayanan || "",
        intervensi_kegiatan: row.intervensi_kegiatan || "",
        alasan_terminasi: row.alasan_terminasi || "",
        rujukan: row.rujukan || "",
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ ok: false, message: "Terminasi tidak dapat dimuat." });
  }
});

// Insert new terminasi record
router.post("/", async (req, res) => {
  try {
    const {
      klien_id,
      nama_pekerja_sosial,
      tanggal_awal_pelayanan,
      tanggal_akhir_pelayanan,
      alasan_pemberian_pelayanan,
      intervensi_kegiatan,
      alasan_terminasi,
      rujukan,
    } = req.body;

    if (!klien_id || !nama_pekerja_sosial) {
      return res.status(400).json({
        ok: false,
        message: "Klien dan nama pekerja sosial wajib diisi.",
      });
    }

    const query = `
      INSERT INTO terminasi (
        klien_id,
        nama_pekerja_sosial,
        tanggal_awal_pelayanan,
        tanggal_akhir_pelayanan,
        alasan_pemberian_pelayanan,
        intervensi_kegiatan,
        alasan_terminasi,
        rujukan
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *;
    `;

    const values = [
      klien_id,
      nama_pekerja_sosial,
      tanggal_awal_pelayanan || null,
      tanggal_akhir_pelayanan || null,
      alasan_pemberian_pelayanan || null,
      intervensi_kegiatan || null,
      alasan_terminasi || null,
      rujukan || null,
    ];

    const result = await pool.query(query, values);

    return res.status(201).json({
      ok: true,
      message: "Data terminasi berhasil disimpan.",
      data: result.rows[0],
    });

  } catch (error) {
    console.error("Error inserting terminasi:", error);

    return res.status(500).json({
      ok: false,
      message: "Gagal menyimpan data terminasi.",
    });
  }
});

router.post("/reunifikasi", async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      klien_id,
      agama,
      gambaran_ringkasan_kasus,
      pihak_yang_akan_dirujuk,
      tanggal_rujukan,
      alamat_pihak_yang_dirujuk,
      alasan_rujukan,
      keluarga,
    } = req.body;

    await client.query("BEGIN");

    const clientResult = await client.query(
      "SELECT id FROM klien WHERE id = $1",
      [klien_id]
    );

    if (clientResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        ok: false,
        message: "Klien tidak ditemukan.",
      });
    }

    // Insert main reunification record
    const reunifikasiResult = await client.query(
      `INSERT INTO reunifikasi (
        klien_id,
        agama,
        gambaran_ringkasan_kasus,
        pihak_yang_akan_dirujuk,
        tanggal_rujukan,
        alamat_pihak_yang_dirujuk,
        alasan_rujukan
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id`,
      [
        klien_id,
        agama,
        gambaran_ringkasan_kasus,
        pihak_yang_akan_dirujuk,
        tanggal_rujukan || null,
        alamat_pihak_yang_dirujuk,
        alasan_rujukan,
      ]
    );

    const reunifikasi_id = reunifikasiResult.rows[0].id;

    // Insert family members
    for (const member of keluarga || []) {
      if (!member.nama?.trim()) continue;

      await client.query(
        `INSERT INTO reunifikasi_keluarga (
          reunifikasi_id,
          nama,
          alamat
        )
        VALUES ($1, $2, $3)`,
        [
          reunifikasi_id,
          member.nama,
          member.alamat,
        ]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      ok: true,
      message: "Data reunifikasi berhasil disimpan.",
      reunifikasi_id,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("REUNIFIKASI ERROR:", error);

    res.status(500).json({
      ok: false,
      message: "Gagal menyimpan data reunifikasi.",
    });
  } finally {
    client.release();
  }
});

module.exports = router;
