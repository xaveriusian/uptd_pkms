import { useEffect, useState } from "react";
import Dropdown from "./Dropdown.jsx";
import * as ui from "./ui.js";
import { api } from "./api.js";

const INSTANSI = [
  "Datang sendiri",
  "Respon Kasus",
  "Diantar Keluarga",
  "Rujukan Lembaga",
];

function blank(value) {
  const text = String(value ?? "").trim();
  return text === "" ? null : text;
}

function blankNumber(value) {
  const text = blank(value);
  return text === null ? null : Number(text);
}

export default function Laporan() {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = "UPTD PKMS — Laporan";
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setLoading(true);
    setMessage("");
    setStatus("");

    const body = {
      pelapor: {
        nama: form.get("pelapor_nama"),
        nomor_hp: form.get("nomor_hp"),
        instansi_pengirim: form.get("instansi_pengirim"),
      },
      klien: {
        nama: form.get("klien_nama"),
        jenis_kelamin: form.get("jenis_kelamin"),
        nik: blank(form.get("nik")),
        tanggal_lahir: blank(form.get("tanggal_lahir")),
        usia: blankNumber(form.get("usia")),
        alamat: blank(form.get("alamat")),
        no_hp: blank(form.get("no_hp")),
      },
      fisik: {
        catatan: blank(form.get("catatan")),
      },
    };

    try {
      const res = await fetch(api("/api/laporan"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);

      if (res.ok && data?.ok) {
        setStatus("success");
        setMessage("Laporan tersimpan.");
        formElement.reset();
      } else {
        setStatus("error");
        setMessage(data?.message || "Laporan gagal disimpan.");
      }
    } catch {
      setStatus("error");
      setMessage("Server tidak merespons. Nyalakan backend, lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={ui.laporanPage}>
      <header className={ui.laporanHead}>
        <div className={ui.markSm} aria-hidden="true">
          <span>PK</span>
        </div>
        <div>
          <p className={ui.laporanKicker}>UPTD PKMS</p>
          <h1 className={ui.laporanTitle}>Laporan</h1>
        </div>
      </header>

      <form className={ui.laporanForm} onSubmit={handleSubmit}>
        <fieldset>
          <legend>Pelapor</legend>
          <label className={ui.field}>
            <span>Nama<span className={ui.requiredMark} aria-hidden="true">*</span></span>
            <input name="pelapor_nama" required />
          </label>
          <label className={ui.field}>
            <span>Nomor HP<span className={ui.requiredMark} aria-hidden="true">*</span></span>
            <input name="nomor_hp" type="tel" required />
          </label>
          <label className={ui.field}>
            <span>Instansi pengirim<span className={ui.requiredMark} aria-hidden="true">*</span></span>
            <Dropdown name="instansi_pengirim" options={INSTANSI} required />
          </label>
        </fieldset>

        <fieldset>
          <legend>Klien</legend>
          <label className={ui.field}>
            <span>Nama<span className={ui.requiredMark} aria-hidden="true">*</span></span>
            <input name="klien_nama" required />
          </label>
          <label className={ui.field}>
            <span>Jenis kelamin<span className={ui.requiredMark} aria-hidden="true">*</span></span>
            <Dropdown name="jenis_kelamin" options={["Laki-laki", "Perempuan"]} required />
          </label>
          <label className={ui.field}>
            NIK
            <input name="nik" maxLength={16} />
          </label>
          <label className={ui.field}>
            Tanggal lahir
            <input name="tanggal_lahir" type="date" />
          </label>
          <label className={ui.field}>
            Usia
            <input name="usia" type="number" min="0" />
          </label>
          <label className={ui.field}>
            Alamat
            <textarea name="alamat" rows={3} />
          </label>
          <label className={ui.field}>
            Nomor HP
            <input name="no_hp" type="tel" />
          </label>
        </fieldset>

        <fieldset>
          <legend>Ciri Fisik Umum Klien</legend>
          <label className={ui.field}>
            Catatan
            <textarea name="catatan" rows={3} />
          </label>
        </fieldset>

        <button className={ui.submit} type="submit" disabled={loading}>
          {loading ? "Menyimpan…" : "Kirim laporan"}
        </button>
        <p className={ui.notice(status)} role="status">
          {message}
        </p>
      </form>
    </div>
  );
}
