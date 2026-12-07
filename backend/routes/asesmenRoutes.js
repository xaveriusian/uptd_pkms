const express = require("express");
const router = express.Router();
const pool = require("../db");
const { s3, BUCKET, GetObjectCommand } = require("../config/storage");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

const INSTANSI = [
  "Datang sendiri",
  "Respon Kasus",
  "Diantar Keluarga",
  "Rujukan Lembaga",
];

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

function tooLong(value, limit) {
  return value !== null && value.length > limit;
}

function text(value) {
  if (value === null || value === undefined) return "";
  return String(value);
}

function textList(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item).trim()).filter(Boolean).slice(0, 30);
}

function pengemisPayload(jenis, source) {
  if (String(jenis || "").trim().toLowerCase() !== "gelandangan pengemis") return null;
  const data = source && typeof source === "object" ? source : {};
  return {
    faktor_penyebab: textList(data.faktor_penyebab),
    lokasi_mengemis: textList(data.lokasi_mengemis),
    bersama_siapa: blank(data.bersama_siapa) || "",
    waktu_mengemis: textList(data.waktu_mengemis),
    durasi_per_hari: blank(data.durasi_per_hari) || "",
    penghasilan_per_hari: blank(data.penghasilan_per_hari) || "",
    isi_penghasilan: blank(data.isi_penghasilan) || "",
    lama_tahun: blank(data.lama_tahun) || "",
    lama_bulan: blank(data.lama_bulan) || "",
    cara_kebutuhan: blank(data.cara_kebutuhan) || "",
    cara_kebutuhan_lainnya: blank(data.cara_kebutuhan_lainnya) || "",
    permasalahan: blank(data.permasalahan) || "",
    pelayanan_pernah: blank(data.pelayanan_pernah) || "",
    potensi_diri: blank(data.potensi_diri) || "",
    potensi_sumber: blank(data.potensi_sumber) || "",
    komponen_layanan: textList(data.komponen_layanan),
    pihak_terlibat: blank(data.pihak_terlibat) || "",
    catatan_petugas: blank(data.catatan_petugas) || "",
  };
}

async function storedNomor(db, idKlien) {
  const existing = await db.query(
    `SELECT no_registrasi
     FROM asesmen
     WHERE id_klien = $1 AND no_registrasi IS NOT NULL
     ORDER BY created_at DESC
     LIMIT 1`,
    [idKlien]
  );
  if (existing.rows[0]?.no_registrasi) return existing.rows[0].no_registrasi;

  const reg = await db.query(
    `SELECT tahun, bulan, no_urut FROM registrasi WHERE id_klien = $1`,
    [idKlien]
  );
  const row = reg.rows[0];
  if (!row || row.tahun == null || row.bulan == null || row.no_urut == null) return null;
  return `${row.tahun}/${String(row.bulan).padStart(2, "0")}/${String(row.no_urut).padStart(3, "0")}`;
}

function dateOnly(value) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value) && !value.includes("T")) {
    return value.slice(0, 10);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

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
    res.status(500).json({ ok: false, message: "Daftar klien tidak dapat dimuat." });
  }
});

router.get("/klien/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ ok: false, message: "Klien tidak ditemukan." });
  }

  try {
    const klien = await pool.query(
      `SELECT id, nama, nik, tanggal_lahir, usia, jenis_kelamin, alamat, foto
       FROM klien
       WHERE id = $1`,
      [id]
    );
    if (!klien.rows[0]) {
      return res.status(404).json({ ok: false, message: "Klien tidak ditemukan." });
    }

    const fisik = await pool.query(
      `SELECT tinggi_badan_cm, berat_badan_kg, warna_kulit, warna_rambut,
              penampilan_diri, tanda_kecacatan, tanda_penelantaraan_kekerasan
       FROM fisik_klien
       WHERE id_klien = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [id]
    );
    const asesmen = await pool.query(
      `SELECT id, nama_petugas, tanggal_asesmen, instansi_pengirim, no_registrasi, tempat_lahir,
              jenis_permasalahan, pendidikan, status_pernikahan, agama, tanggal_masuk_uptd,
              kondisi_kesehatan, penyakit_kronis, pelayanan_kesehatan, obat_dikonsumsi,
              pernah_dirawat, lama_dirawat, kecanduan_narkotika, bukti_kesehatan_jiwa, pengemis
       FROM asesmen
       WHERE id_klien = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [id]
    );
    const registrasi = await pool.query(
      `SELECT jenis_ppks FROM registrasi WHERE id_klien = $1`,
      [id]
    );

    const person = klien.rows[0];
    const exam = fisik.rows[0] ?? {};
    const record = asesmen.rows[0] ?? {};
    const jenisPpks = text(registrasi.rows[0]?.jenis_ppks);
    let fotoUrl = null;
    if (person.foto) {
      fotoUrl = await getSignedUrl(
        s3,
        new GetObjectCommand({
          Bucket: BUCKET,
          Key: person.foto,
        }),
        { expiresIn: 3600 }
      );
    }
    let riwayat = {};
    let kebutuhan = "";
    let rencana = "";
    let keluarga = [];

    if (record.id) {
      const riwayatResult = await pool.query(
        `SELECT masuk_dtks, bantuan_diterima, riwayat_kasus
         FROM riwayat
         WHERE id_asesmen = $1
         ORDER BY id DESC
         LIMIT 1`,
        [record.id]
      );
      const kebutuhanResult = await pool.query(
        `SELECT isi FROM kebutuhan WHERE id_asesmen = $1 ORDER BY id DESC LIMIT 1`,
        [record.id]
      );
      const rencanaResult = await pool.query(
        `SELECT isi FROM rencana WHERE id_asesmen = $1 ORDER BY id DESC LIMIT 1`,
        [record.id]
      );
      const keluargaResult = await pool.query(
        `SELECT nama, umur, jenis_kelamin, hubungan, pekerjaan, alamat
         FROM keluarga
         WHERE id_asesmen = $1
         ORDER BY id ASC`,
        [record.id]
      );
      riwayat = riwayatResult.rows[0] ?? {};
      kebutuhan = text(kebutuhanResult.rows[0]?.isi);
      rencana = text(rencanaResult.rows[0]?.isi);
      keluarga = keluargaResult.rows.map((member) => ({
        nama: text(member.nama),
        umur: text(member.umur),
        jenis_kelamin: text(member.jenis_kelamin),
        hubungan: text(member.hubungan),
        pekerjaan: text(member.pekerjaan),
        alamat: text(member.alamat),
      }));
    }

    res.json({
      ok: true,
      foto_url: fotoUrl,
      form: {
        nama_petugas: text(record.nama_petugas),
        tanggal_asesmen: dateOnly(record.tanggal_asesmen),
        instansi_pengirim: text(record.instansi_pengirim),
        nama: text(person.nama),
        no_registrasi: text(record.no_registrasi),
        nik: text(person.nik),
        tempat_lahir: text(record.tempat_lahir),
        tanggal_lahir: dateOnly(person.tanggal_lahir),
        usia: text(person.usia),
        jenis_kelamin: text(person.jenis_kelamin),
        jenis_permasalahan: text(record.jenis_permasalahan) || jenisPpks,
        pendidikan: text(record.pendidikan),
        status_pernikahan: text(record.status_pernikahan),
        agama: text(record.agama),
        alamat: text(person.alamat),
        tanggal_masuk_uptd: dateOnly(record.tanggal_masuk_uptd),
        masuk_dtks: text(riwayat.masuk_dtks),
        bantuan_diterima: text(riwayat.bantuan_diterima),
        riwayat_kasus: text(riwayat.riwayat_kasus),
        berat_badan_kg: text(exam.berat_badan_kg),
        tinggi_badan_cm: text(exam.tinggi_badan_cm),
        warna_kulit: text(exam.warna_kulit),
        warna_rambut: text(exam.warna_rambut),
        penampilan_diri: text(exam.penampilan_diri),
        tanda_kecacatan: text(exam.tanda_kecacatan),
        tanda_penelantaraan_kekerasan: text(exam.tanda_penelantaraan_kekerasan),
        kondisi_kesehatan: text(record.kondisi_kesehatan),
        penyakit_kronis: text(record.penyakit_kronis),
        pelayanan_kesehatan: text(record.pelayanan_kesehatan),
        obat_dikonsumsi: text(record.obat_dikonsumsi),
        pernah_dirawat: text(record.pernah_dirawat),
        lama_dirawat: text(record.lama_dirawat),
        kecanduan_narkotika: text(record.kecanduan_narkotika),
        bukti_kesehatan_jiwa: text(record.bukti_kesehatan_jiwa),
        kebutuhan,
        rencana,
      },
      pengemis: record.pengemis && typeof record.pengemis === "object" ? record.pengemis : null,
      keluarga,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: "Data klien tidak dapat dimuat." });
  }
});

router.post("/", async (req, res) => {
  const body = req.body ?? {};
  const klien = body.klien ?? {};
  const identitas = body.identitas ?? {};
  const fisik = body.fisik ?? {};
  const kesehatan = body.kesehatan ?? {};
  const riwayat = body.riwayat ?? {};
  const keluarga = Array.isArray(body.keluarga) ? body.keluarga : [];

  const nama = blank(klien.nama);
  if (!nama) {
    return res.status(400).json({ ok: false, message: "Nama lengkap wajib diisi." });
  }
  if (tooLong(nama, 100)) {
    return res.status(400).json({ ok: false, message: "Nama lengkap paling banyak 100 karakter." });
  }

  const nik = blank(klien.nik);
  if (nik && (nik.length > 16 || !/^\d+$/.test(nik))) {
    return res.status(400).json({ ok: false, message: "NIK harus angka dan paling banyak 16 digit." });
  }

  const instansi = blank(body.instansi_pengirim);
  if (instansi && !INSTANSI.includes(instansi)) {
    return res.status(400).json({ ok: false, message: "Instansi pengirim tidak valid." });
  }

  const jenisKelamin = blank(klien.jenis_kelamin);
  const warnaKulit = blank(fisik.warna_kulit);
  const warnaRambut = blank(fisik.warna_rambut);
  if (tooLong(jenisKelamin, 20) || tooLong(warnaKulit, 20) || tooLong(warnaRambut, 20)) {
    return res.status(400).json({
      ok: false,
      message: "Jenis kelamin, warna kulit, dan warna rambut paling banyak 20 karakter.",
    });
  }

  const db = await pool.connect();
  try {
    await db.query("BEGIN");

    const klienValues = [
      nama,
      nik,
      blank(klien.tanggal_lahir),
      blankNumber(klien.usia, true),
      jenisKelamin,
      blank(klien.alamat),
    ];
    const fisikValues = [
      blankNumber(fisik.tinggi_badan_cm),
      blankNumber(fisik.berat_badan_kg),
      warnaKulit,
      warnaRambut,
      blank(fisik.penampilan_diri),
      blank(fisik.tanda_kecacatan),
      blank(fisik.tanda_penelantaraan_kekerasan),
    ];
    const requestedId = Number(body.id_klien);
    let idKlien;
    let idAsesmen;

    if (Number.isInteger(requestedId) && requestedId > 0) {
      const updatedKlien = await db.query(
        `UPDATE klien
         SET nama = $1, nik = $2, tanggal_lahir = $3, usia = $4, jenis_kelamin = $5, alamat = $6
         WHERE id = $7
         RETURNING id`,
        [...klienValues, requestedId]
      );
      if (!updatedKlien.rows[0]) {
        await db.query("ROLLBACK");
        return res.status(404).json({ ok: false, message: "Klien tidak ditemukan." });
      }
      idKlien = updatedKlien.rows[0].id;

      const existingFisik = await db.query(
        `SELECT id FROM fisik_klien WHERE id_klien = $1 ORDER BY created_at DESC LIMIT 1`,
        [idKlien]
      );
      if (existingFisik.rows[0]) {
        await db.query(
          `UPDATE fisik_klien
           SET tinggi_badan_cm = $1, berat_badan_kg = $2, warna_kulit = $3, warna_rambut = $4,
               penampilan_diri = $5, tanda_kecacatan = $6, tanda_penelantaraan_kekerasan = $7
           WHERE id = $8`,
          [...fisikValues, existingFisik.rows[0].id]
        );
      } else {
        await db.query(
          `INSERT INTO fisik_klien (
             id_klien, tinggi_badan_cm, berat_badan_kg, warna_kulit, warna_rambut,
             penampilan_diri, tanda_kecacatan, tanda_penelantaraan_kekerasan
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [idKlien, ...fisikValues]
        );
      }
    } else {
      const insertedKlien = await db.query(
        `INSERT INTO klien (nama, nik, tanggal_lahir, usia, jenis_kelamin, alamat, uptd)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [...klienValues, String(body.uptd) === "0" ? 0 : 1]
      );
      idKlien = insertedKlien.rows[0].id;
      await db.query(
        `INSERT INTO fisik_klien (
           id_klien, tinggi_badan_cm, berat_badan_kg, warna_kulit, warna_rambut,
           penampilan_diri, tanda_kecacatan, tanda_penelantaraan_kekerasan
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [idKlien, ...fisikValues]
      );
    }

    const noRegistrasi = await storedNomor(db, idKlien);
    const asesmenValues = [
      blank(body.nama_petugas),
      blank(body.tanggal_asesmen),
      instansi,
      blank(identitas.tempat_lahir),
      blank(identitas.jenis_permasalahan),
      blank(identitas.pendidikan),
      blank(identitas.status_pernikahan),
      blank(identitas.agama),
      blank(identitas.tanggal_masuk_uptd),
      blank(kesehatan.kondisi_kesehatan),
      blank(kesehatan.penyakit_kronis),
      blank(kesehatan.pelayanan_kesehatan),
      blank(kesehatan.obat_dikonsumsi),
      blank(kesehatan.pernah_dirawat),
      blank(kesehatan.lama_dirawat),
      blank(kesehatan.kecanduan_narkotika),
      blank(kesehatan.bukti_kesehatan_jiwa),
    ];
    const pengemisJson = (() => {
      const payload = pengemisPayload(identitas.jenis_permasalahan, body.pengemis);
      return payload ? JSON.stringify(payload) : null;
    })();

    const existingAsesmen = Number.isInteger(requestedId) && requestedId > 0
      ? await db.query(
        `SELECT id FROM asesmen WHERE id_klien = $1 ORDER BY created_at DESC LIMIT 1`,
        [idKlien]
      )
      : { rows: [] };

    if (existingAsesmen.rows[0]) {
      idAsesmen = existingAsesmen.rows[0].id;
      await db.query(
        `UPDATE asesmen
         SET nama_petugas = $1, tanggal_asesmen = $2, instansi_pengirim = $3,
             tempat_lahir = $4, jenis_permasalahan = $5, pendidikan = $6, status_pernikahan = $7,
             agama = $8, tanggal_masuk_uptd = $9, kondisi_kesehatan = $10, penyakit_kronis = $11,
             pelayanan_kesehatan = $12, obat_dikonsumsi = $13, pernah_dirawat = $14, lama_dirawat = $15,
             kecanduan_narkotika = $16, bukti_kesehatan_jiwa = $17, pengemis = $18::jsonb
         WHERE id = $19`,
        [...asesmenValues, pengemisJson, idAsesmen]
      );
    } else {
    const insertedAsesmen = await db.query(
      `INSERT INTO asesmen (
         id_klien, nama_petugas, tanggal_asesmen, instansi_pengirim, no_registrasi,
         tempat_lahir, jenis_permasalahan, pendidikan, status_pernikahan, agama,
         tanggal_masuk_uptd, kondisi_kesehatan, penyakit_kronis, pelayanan_kesehatan,
         obat_dikonsumsi, pernah_dirawat, lama_dirawat, kecanduan_narkotika, bukti_kesehatan_jiwa,
         pengemis
       ) VALUES (
         $1, $2, $3, $4, $5,
         $6, $7, $8, $9, $10,
         $11, $12, $13, $14,
         $15, $16, $17, $18, $19, $20::jsonb
       )
       RETURNING id`,
      [idKlien, asesmenValues[0], asesmenValues[1], asesmenValues[2], noRegistrasi, ...asesmenValues.slice(3), pengemisJson]
    );
      idAsesmen = insertedAsesmen.rows[0].id;
    }

    const riwayatValues = [
      blank(riwayat.masuk_dtks),
      blank(riwayat.bantuan_diterima),
      blank(riwayat.riwayat_kasus),
    ];
    const updatedRiwayat = await db.query(
      `UPDATE riwayat
       SET masuk_dtks = $2, bantuan_diterima = $3, riwayat_kasus = $4
       WHERE id = (
         SELECT id FROM riwayat WHERE id_asesmen = $1 ORDER BY id DESC LIMIT 1
       )`,
      [idAsesmen, ...riwayatValues]
    );
    if (updatedRiwayat.rowCount === 0) {
      await db.query(
        `INSERT INTO riwayat (id_asesmen, masuk_dtks, bantuan_diterima, riwayat_kasus)
         VALUES ($1, $2, $3, $4)`,
        [idAsesmen, ...riwayatValues]
      );
    }

    const updatedKebutuhan = await db.query(
      `UPDATE kebutuhan SET isi = $2
       WHERE id = (SELECT id FROM kebutuhan WHERE id_asesmen = $1 ORDER BY id DESC LIMIT 1)`,
      [idAsesmen, blank(body.kebutuhan)]
    );
    if (updatedKebutuhan.rowCount === 0) {
      await db.query(
        `INSERT INTO kebutuhan (id_asesmen, isi) VALUES ($1, $2)`,
        [idAsesmen, blank(body.kebutuhan)]
      );
    }

    const updatedRencana = await db.query(
      `UPDATE rencana SET isi = $2
       WHERE id = (SELECT id FROM rencana WHERE id_asesmen = $1 ORDER BY id DESC LIMIT 1)`,
      [idAsesmen, blank(body.rencana)]
    );
    if (updatedRencana.rowCount === 0) {
      await db.query(
        `INSERT INTO rencana (id_asesmen, isi) VALUES ($1, $2)`,
        [idAsesmen, blank(body.rencana)]
      );
    }

    await db.query(`DELETE FROM keluarga WHERE id_asesmen = $1`, [idAsesmen]);

    for (const member of keluarga) {
      const memberName = blank(member.nama);
      const umur = blankNumber(member.umur, true);
      const jk = blank(member.jenis_kelamin);
      const hubungan = blank(member.hubungan);
      const pekerjaan = blank(member.pekerjaan);
      const alamat = blank(member.alamat);
      if (!memberName && umur === null && !jk && !hubungan && !pekerjaan && !alamat) continue;
      await db.query(
        `INSERT INTO keluarga (id_asesmen, nama, umur, jenis_kelamin, hubungan, pekerjaan, alamat)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [idAsesmen, memberName, umur, jk, hubungan, pekerjaan, alamat]
      );
    }

    await db.query("COMMIT");
    res.json({ ok: true, id: idAsesmen, id_klien: idKlien });
  } catch (error) {
    await db.query("ROLLBACK");
    console.error(error);
    const message = error.code === "23505"
      ? "NIK sudah terdaftar."
      : error.code === "22007"
        ? "Ada tanggal yang tidak valid."
        : "Asesmen gagal disimpan.";
    res.status(error.code === "23505" || error.code === "22007" ? 400 : 500).json({
      ok: false,
      message,
    });
  } finally {
    db.release();
  }
});

module.exports = router;
