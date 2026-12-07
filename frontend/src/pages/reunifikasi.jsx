import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import * as ui from "../ui.js";
import { api } from "../api.js";

const fieldClass = ui.control;

const emptyKeluarga = {
  nama: "",
  alamat: "",
};

function Field({ label, children }) {
  return (
    <label className={`${ui.fieldLabel} flex min-w-0 flex-col gap-1`}>
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}

export default function ReunifikasiPage() {
  const navigate = useNavigate();
  const location = useLocation();

  // Receive the client ID from Terminasi.jsx
  const klien_id = location.state?.klien_id || "";

  const [formData, setFormData] = useState({
    agama: "",
    gambaran_ringkasan_kasus: "",
    pihak_yang_akan_dirujuk: "",
    tanggal_rujukan: "",
    alamat_pihak_yang_dirujuk: "",
    alasan_rujukan: "",
    keluarga: [{ ...emptyKeluarga }],
  });

  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function updateKeluarga(index, event) {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      keluarga: prev.keluarga.map((member, i) =>
        i === index ? { ...member, [name]: value } : member,
      ),
    }));
  }

  function addKeluarga() {
    setFormData((prev) => ({
      ...prev,
      keluarga: [...prev.keluarga, { ...emptyKeluarga }],
    }));
  }

  function removeKeluarga(index) {
    setFormData((prev) => ({
      ...prev,
      keluarga: prev.keluarga.filter((_, i) => i !== index),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!klien_id) {
      alert("ID klien tidak ditemukan. Silakan ulangi proses terminasi.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(api("/api/terminasi/reunifikasi"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          klien_id,
          ...formData,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        alert(data.message || "Gagal menyimpan data reunifikasi.");
        return;
      }

      alert("Data reunifikasi berhasil disimpan.");
      navigate("/");
    } catch (error) {
      console.error("Error submitting reunifikasi:", error);
      alert("Server tidak merespons.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className={ui.formPage}>
      <div className={ui.formWrap}>
        <div className={ui.formTop}>
          <div>
            <p className={ui.kicker}>UPTD Rehabilitasi PMKS</p>
            <h1 className={ui.formTitle}>Form Reunifikasi</h1>
          </div>

          <button
            type="button"
            className={ui.quietBtn}
            onClick={() => navigate("/")}
          >
            Kembali
          </button>
        </div>

        <form onSubmit={handleSubmit} className="contents">
          <div className={ui.formCard}>
            <h2 className={ui.section}>Informasi Reunifikasi</h2>

            <div className="flex flex-col gap-5">
              <Field label="Agama">
                <input
                  className={fieldClass}
                  name="agama"
                  value={formData.agama}
                  onChange={handleChange}
                />
              </Field>

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className={ui.subhead}>Informasi Tentang Keluarga</h3>

                  <button
                    type="button"
                    className={ui.quietBtn}
                    onClick={addKeluarga}
                  >
                    Tambah anggota
                  </button>
                </div>

                {formData.keluarga.map((member, index) => (
                  <div key={index} className={`${ui.member} md:grid-cols-3`}>
                    <Field label="Nama Anggota Keluarga">
                      <input
                        className={fieldClass}
                        name="nama"
                        value={member.nama}
                        onChange={(event) => updateKeluarga(index, event)}
                      />
                    </Field>

                    <Field label="Alamat">
                      <input
                        className={fieldClass}
                        name="alamat"
                        value={member.alamat}
                        onChange={(event) => updateKeluarga(index, event)}
                      />
                    </Field>

                    {formData.keluarga.length > 1 && (
                      <button
                        type="button"
                        className={`${ui.quietBtn} justify-self-start md:col-span-3`}
                        onClick={() => removeKeluarga(index)}
                      >
                        Hapus anggota
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-2">
                <label
                  className={ui.fieldLabel}
                  htmlFor="gambaran_ringkasan_kasus"
                >
                  Gambaran Ringkasan Kasus
                </label>

                <textarea
                  className={ui.area}
                  name="gambaran_ringkasan_kasus"
                  id="gambaran_ringkasan_kasus"
                  rows="4"
                  placeholder="Tuliskan gambaran ringkasan kasus..."
                  value={formData.gambaran_ringkasan_kasus}
                  onChange={handleChange}
                />
              </div>
              {/* Pihak yang akan dirujuk */}
              <div className="flex flex-col gap-4">
                <h2 className={ui.section}>
                  PIHAK (INDIVIDU) YANG AKAN DIRUJUK OLEH UPTD REHABILITASI PMKS
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Nama Individu">
                    <input
                      className={fieldClass}
                      name="pihak_yang_akan_dirujuk"
                      value={formData.pihak_yang_akan_dirujuk}
                      onChange={handleChange}
                    />
                  </Field>

                  <Field label="Tanggal Rujukan">
                    <input
                      type="date"
                      className={fieldClass}
                      name="tanggal_rujukan"
                      value={formData.tanggal_rujukan}
                      onChange={handleChange}
                    />
                  </Field>

                  <Field label="Alamat">
                    <input
                      className={fieldClass}
                      name="alamat_pihak_yang_dirujuk"
                      value={formData.alamat_pihak_yang_dirujuk}
                      onChange={handleChange}
                    />
                  </Field>
                </div>

                <div className="flex flex-col gap-2">
                  <label className={ui.fieldLabel} htmlFor="alasan_rujukan">
                    Alasan Rujukan
                  </label>

                  <textarea
                    className={ui.area}
                    name="alasan_rujukan"
                    id="alasan_rujukan"
                    rows="4"
                    placeholder="Tuliskan alasan rujukan..."
                    value={formData.alasan_rujukan}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            <div className={ui.formActions}>
              <p className={ui.note}>
                Periksa kembali informasi reunifikasi sebelum menyimpan.
              </p>

              <button
                type="submit"
                className={ui.formSubmit}
                disabled={loading}
              >
                {loading ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
