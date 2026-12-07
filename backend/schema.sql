CREATE TABLE petugas (
  id          SERIAL PRIMARY KEY,
  nama        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  jabatan     VARCHAR(50),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE pelapor (
  id                      SERIAL PRIMARY KEY,
  nama                    VARCHAR(100) NOT NULL,
  nomor_hp                VARCHAR(20) NOT NULL,
  instansi_pengirim       VARCHAR(100) NOT NULL,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE klien (
  id            SERIAL PRIMARY KEY,
  nama          VARCHAR(100) NOT NULL,
  nik           VARCHAR(16) UNIQUE,
  tanggal_lahir DATE,
  usia          INTEGER,
  jenis_kelamin VARCHAR(20),
  alamat        TEXT,
  no_hp         VARCHAR(20),
  uptd          SMALLINT NOT NULL DEFAULT 0 CHECK (uptd IN (0, 1)),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE klien
ADD COLUMN IF NOT EXISTS foto VARCHAR(255);

ALTER TABLE klien
ADD COLUMN IF NOT EXISTS face_embedding JSONB;

CREATE TABLE fisik_klien (
  id               SERIAL PRIMARY KEY,
  id_klien         INTEGER NOT NULL REFERENCES klien (id) ON DELETE CASCADE,
  tinggi_badan_cm  NUMERIC(5, 1),
  berat_badan_kg   NUMERIC(5, 1),
  warna_kulit      VARCHAR(20),
  warna_rambut     VARCHAR(20),
  penampilan_diri  TEXT,
  tanda_kecacatan  TEXT,
  tanda_penelantaraan_kekerasan TEXT,
  catatan          TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER petugas_set_updated_at
BEFORE UPDATE ON petugas
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER klien_set_updated_at
BEFORE UPDATE ON klien
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER fisik_klien_set_updated_at
BEFORE UPDATE ON fisik_klien
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE OR REPLACE FUNCTION set_klien_usia()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.tanggal_lahir IS NOT NULL THEN
    NEW.usia = EXTRACT(YEAR FROM AGE(CURRENT_DATE, NEW.tanggal_lahir))::INTEGER;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER klien_set_usia
BEFORE INSERT OR UPDATE OF tanggal_lahir ON klien
FOR EACH ROW
EXECUTE FUNCTION set_klien_usia();

CREATE TABLE asesmen (
  id                    SERIAL PRIMARY KEY,
  id_klien              INTEGER NOT NULL REFERENCES klien (id) ON DELETE CASCADE,
  nama_petugas          VARCHAR(100),
  tanggal_asesmen       DATE,
  instansi_pengirim     VARCHAR(100),
  no_registrasi         VARCHAR(50),
  tempat_lahir          VARCHAR(100),
  jenis_permasalahan    TEXT,
  pendidikan            VARCHAR(100),
  status_pernikahan     VARCHAR(50),
  agama                 VARCHAR(50),
  tanggal_masuk_uptd    DATE,
  kondisi_kesehatan     TEXT,
  penyakit_kronis       TEXT,
  pelayanan_kesehatan   TEXT,
  obat_dikonsumsi       VARCHAR(20),
  pernah_dirawat        VARCHAR(20),
  lama_dirawat          TEXT,
  kecanduan_narkotika   VARCHAR(20),
  bukti_kesehatan_jiwa  VARCHAR(20),
  pengemis              JSONB,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE riwayat (
  id                SERIAL PRIMARY KEY,
  id_asesmen        INTEGER NOT NULL REFERENCES asesmen (id) ON DELETE CASCADE,
  masuk_dtks        VARCHAR(20),
  bantuan_diterima  TEXT,
  riwayat_kasus     TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE kebutuhan (
  id          SERIAL PRIMARY KEY,
  id_asesmen  INTEGER NOT NULL REFERENCES asesmen (id) ON DELETE CASCADE,
  isi         TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rencana (
  id          SERIAL PRIMARY KEY,
  id_asesmen  INTEGER NOT NULL REFERENCES asesmen (id) ON DELETE CASCADE,
  isi         TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE keluarga (
  id             SERIAL PRIMARY KEY,
  id_asesmen     INTEGER NOT NULL REFERENCES asesmen (id) ON DELETE CASCADE,
  nama           VARCHAR(100),
  umur           INTEGER,
  jenis_kelamin  VARCHAR(20),
  hubungan       VARCHAR(100),
  pekerjaan      VARCHAR(100),
  alamat         TEXT
);

CREATE TRIGGER asesmen_set_updated_at
BEFORE UPDATE ON asesmen
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TABLE registrasi (
  id                          SERIAL PRIMARY KEY,
  id_klien                    INTEGER NOT NULL UNIQUE REFERENCES klien (id) ON DELETE CASCADE,
  tahun                       INTEGER,
  bulan                       INTEGER,
  no_urut                     INTEGER,
  nama_petugas_penerima       VARCHAR(100),
  jenis_ppks                  VARCHAR(100),
  gambaran_permasalahan       TEXT,
  pj_nama                     VARCHAR(100),
  pj_nik                      VARCHAR(16),
  pj_instansi                 VARCHAR(150),
  pj_no_hp                    VARCHAR(20),
  pj_alamat                   TEXT,
  fc_identitas_wbs            BOOLEAN NOT NULL DEFAULT FALSE,
  surat_keterangan_telantar   BOOLEAN NOT NULL DEFAULT FALSE,
  surat_keterangan_kesehatan  BOOLEAN NOT NULL DEFAULT FALSE,
  hasil_pemeriksaan_identitas BOOLEAN NOT NULL DEFAULT FALSE,
  lainnya                     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX registrasi_nomor_key
  ON registrasi (tahun, bulan, no_urut)
  WHERE tahun IS NOT NULL AND bulan IS NOT NULL AND no_urut IS NOT NULL;

CREATE TRIGGER registrasi_set_updated_at
BEFORE UPDATE ON registrasi
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE OR REPLACE FUNCTION refresh_klien_usia()
RETURNS void AS $$
BEGIN
  UPDATE klien
  SET usia = EXTRACT(YEAR FROM AGE(CURRENT_DATE, tanggal_lahir))::INTEGER
  WHERE tanggal_lahir IS NOT NULL
    AND usia IS DISTINCT FROM EXTRACT(YEAR FROM AGE(CURRENT_DATE, tanggal_lahir))::INTEGER;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE reunifikasi (
    id SERIAL PRIMARY KEY,
    klien_id INTEGER NOT NULL REFERENCES klien(id),
    agama VARCHAR(100),
    gambaran_ringkasan_kasus TEXT,
    pihak_yang_akan_dirujuk VARCHAR(255),
    tanggal_rujukan DATE,
    alamat_pihak_yang_dirujuk TEXT,
    alasan_rujukan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE reunifikasi_keluarga (
    id SERIAL PRIMARY KEY,
    reunifikasi_id INTEGER NOT NULL
        REFERENCES reunifikasi(id)
        ON DELETE CASCADE,
    nama VARCHAR(255) NOT NULL,
    alamat TEXT
);

CREATE TABLE IF NOT EXISTS rehab (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS terminasi (
    id SERIAL PRIMARY KEY,
    klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
    nama_pekerja_sosial VARCHAR(100),
    tanggal_awal_pelayanan DATE,
    tanggal_akhir_pelayanan DATE,
    alasan_pemberian_pelayanan TEXT,
    intervensi_kegiatan TEXT,
    alasan_terminasi TEXT,
    rujukan TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);