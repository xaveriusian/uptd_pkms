import { useEffect, useState } from "react";
import { ClipboardList, Flag, User } from "lucide-react";
import Dropdown from "../Dropdown.jsx";
import Stepper from "../Stepper.jsx";
import * as ui from "../ui.js";
import { sessionUptd } from "../session.js";
import { api } from "../api.js";
import { useNavigate } from "react-router-dom";

const STEPS = [
  { id: "terminasi-i", roman: "I", label: "Identitas", icon: User },
  { id: "terminasi-ii", roman: "II", label: "Pelayanan", icon: ClipboardList },
  { id: "terminasi-iii", roman: "III", label: "Penutupan", icon: Flag },
];

const fieldClass = ui.control;
const lockedClass = ui.control;

function Field({ label, children, className = "", required = false }) {
  return (
    <label
      className={`${ui.fieldLabel} flex min-w-0 flex-col gap-1 ${className}`}
    >
      <span className="font-medium">
        {label}
        {required ? (
          <span className="text-red-600" aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
      </span>
      {children}
    </label>
  );
}

function loggedInPetugas() {
  try {
    const saved = sessionStorage.getItem("pkms-user");
    if (!saved) return "";
    const user = JSON.parse(saved);
    return user.nama || user.email || "";
  } catch {
    return "";
  }
}

function dateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function clientLabel(client) {
  return client.nik ? `${client.nama} (${client.nik})` : client.nama;
}

const emptyForm = {
  klien_id: "",
  usia: "",
  jenis_kelamin: "",
  tanggal_awal_pelayanan: "",
  tanggal_akhir_pelayanan: "",
  alasan_pemberian_pelayanan: "",
  intervensi_kegiatan: "",
  alasan_terminasi: "",
  rujukan: "",
};

const emptyKeluarga = {
  nama: "",
  alamat: "",
};

export default function Terminasi() {
  const navigate = useNavigate();
  const [klien, setKlien] = useState([]);
  const [fotoUrl, setFotoUrl] = useState("");
  const [keluarga, setKeluarga] = useState([{ ...emptyKeluarga }]);

  const [formData, setFormData] = useState(() => ({
    ...emptyForm,
    nama_pekerja_sosial: loggedInPetugas(),
  }));

  // Fetch client list
  useEffect(() => {
    async function fetchKlien() {
      try {
        const response = await fetch(
          api(`/api/terminasi/klien?uptd=${sessionUptd()}`),
        );
        const data = await response.json();

        if (data.ok) {
          setKlien(data.data);
        }
      } catch (error) {
        console.error("Failed to fetch klien:", error);
      }
    }

    fetchKlien();
  }, []);

  // Handle input changes
  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function handleKlien(event) {
    const id = event.target.value;
    const person = klien.find((item) => String(item.id) === id);
    setFotoUrl("");
    setFormData((prev) => ({
      ...prev,
      klien_id: id,
      usia: person?.usia ?? "",
      jenis_kelamin: person?.jenis_kelamin ?? "",
      tanggal_awal_pelayanan: person ? dateInput(person.created_at) : "",
    }));
  }

  useEffect(() => {
    if (!formData.klien_id) return undefined;
    let ignore = false;
    fetch(api(`/api/asesmen/klien/${formData.klien_id}`))
      .then((response) => response.json())
      .then((data) => {
        if (!ignore && data.ok) setFotoUrl(data.foto_url || "");
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [formData.klien_id]);

  // Submit form
  async function handleSubmit(event) {
    event.preventDefault();

    try {
      const response = await fetch(api("/api/terminasi"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        alert(data.message || "Gagal menyimpan data.");
        return;
      }

      if (formData.jenis_terminasi === "reunifikasi") {
        navigate("/reunifikasi", {
          state: {
            klien_id: formData.klien_id,
          },
        });
        return;
      }

      navigate("/");
    } catch (error) {
      console.error("Error submitting terminasi:", error);
      alert("Server tidak merespons.");
    }
  }
  return (
    <section className={ui.formPage}>
      <div className={ui.formWrap}>
        <div className={ui.formTop}>
          <div>
            <p className={ui.kicker}>UPTD Rehabilitasi PMKS</p>
            <h1 className={ui.formTitle}>Terminasi</h1>
          </div>
          <button
            type="button"
            className={ui.quietBtn}
            onClick={() => navigate("/")}
          >
            Kembali
          </button>
        </div>

        <form className="contents" onSubmit={handleSubmit}>
          <Stepper steps={STEPS} label="Bagian terminasi" />
          <div className={ui.formCard}>
            <div className="flex items-start justify-between gap-4">
              <h2 className={`${ui.section} min-w-0 flex-1`} id="terminasi-i">
                Identitas
              </h2>
              <div className={ui.photo}>
                {fotoUrl ? (
                  <img
                    src={fotoUrl}
                    alt={`Foto ${klien.find((item) => String(item.id) === String(formData.klien_id))?.nama || "klien"}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-base font-medium">Foto</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="flex flex-col min-w-0 gap-1.5">
                <label className={ui.fieldLabel} htmlFor="nama_pekerja_sosial">
                  Nama Pekerja Sosial
                </label>
                <input
                  type="text"
                  name="nama_pekerja_sosial"
                  id="nama_pekerja_sosial"
                  value={formData.nama_pekerja_sosial}
                  readOnly
                  className={lockedClass}
                />
              </div>

              <div className="flex flex-col min-w-0 gap-1.5">
                <label className={ui.fieldLabel} htmlFor="klien_id">
                  Nama Klien
                  <span className="text-red-600" aria-hidden="true">
                    {" "}
                    *
                  </span>
                </label>
                <Dropdown
                  name="klien_id"
                  value={String(formData.klien_id)}
                  placeholder="Pilih Klien"
                  options={klien.map((item) => ({
                    value: String(item.id),
                    label: clientLabel(item),
                  }))}
                  onChange={handleKlien}
                  required
                />
              </div>

              <div className="flex flex-col min-w-0 gap-1.5">
                <label className={ui.fieldLabel} htmlFor="usia">
                  Usia
                </label>
                <input
                  type="text"
                  name="usia"
                  id="usia"
                  placeholder="Usia"
                  className={lockedClass}
                  value={formData.usia}
                  readOnly
                />
              </div>

              <div className="flex flex-col min-w-0 gap-1.5">
                <label className={ui.fieldLabel} htmlFor="jenis_kelamin">
                  Jenis Kelamin
                </label>
                <input
                  type="text"
                  name="jenis_kelamin"
                  id="jenis_kelamin"
                  placeholder="Jenis kelamin"
                  className={lockedClass}
                  value={formData.jenis_kelamin}
                  readOnly
                />
              </div>

              <div className="flex flex-col min-w-0 gap-1.5">
                <label className={ui.fieldLabel} htmlFor="tanggal_awal">
                  Tanggal Awal Pelayanan
                </label>
                <input
                  type="date"
                  name="tanggal_awal_pelayanan"
                  id="tanggal_awal"
                  className={lockedClass}
                  value={formData.tanggal_awal_pelayanan}
                  readOnly
                />
              </div>
              <div className="flex flex-col min-w-0 gap-1.5">
                <label className={ui.fieldLabel} htmlFor="tanggal_akhir">
                  Tanggal Akhir Pelayanan
                </label>
                <input
                  type="date"
                  name="tanggal_akhir_pelayanan"
                  id="tanggal_akhir"
                  className={fieldClass}
                  value={formData.tanggal_akhir_pelayanan}
                  onChange={handleChange}
                />
              </div>
            </div>

            <h2 className={ui.section} id="terminasi-ii">
              Pelayanan
            </h2>
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <label className={ui.fieldLabel} htmlFor="alasan_pelayanan">
                  Alasan Pemberian Pelayanan
                </label>
                <textarea
                  className={ui.area}
                  name="alasan_pemberian_pelayanan"
                  id="alasan_pelayanan"
                  rows="4"
                  placeholder="Jelaskan alasan pemberian pelayanan..."
                  value={formData.alasan_pemberian_pelayanan}
                  onChange={handleChange}
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className={ui.fieldLabel} htmlFor="intervensi">
                  Intervensi/kegiatan yang dilaksanakan
                </label>
                <textarea
                  className={ui.area}
                  name="intervensi_kegiatan"
                  id="intervensi"
                  rows="5"
                  placeholder="Jelaskan intervensi atau kegiatan yang telah dilaksanakan..."
                  value={formData.intervensi_kegiatan}
                  onChange={handleChange}
                />
              </div>
            </div>

            <h2 className={ui.section} id="terminasi-iii">
              Penutupan
            </h2>
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <label className={ui.fieldLabel} htmlFor="jenis_terminasi">
                  Alasan Terminasi
                </label>
                <textarea
                  className={ui.area}
                  name="alasan_terminasi"
                  id="alasan_terminasi"
                  rows="4"
                  placeholder="Jelaskan alasan terminasi pelayanan..."
                  value={formData.alasan_terminasi}
                  onChange={handleChange}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className={ui.fieldLabel} htmlFor="alasan_terminasi">
                  Jenis Terminasi
                </label>

                <select
                  className={fieldClass}
                  name="jenis_terminasi"
                  id="jenis_terminasi"
                  value={formData.jenis_terminasi}
                  onChange={handleChange}
                  required
                >
                  <option value="">Pilih jenis Terminasi</option>
                  <option value="rujukan">Rujukan</option>
                  <option value="reunifikasi">Reunifikasi</option>
                  <option value="meninggal">Meninggal</option>
                  <option value="mandiri">Mandiri</option>
                </select>
              </div>

              {/* <div className="flex flex-col gap-2">
                <label className={ui.fieldLabel} htmlFor="rujukan">
                  Rujukan (kepada siapa, aspek-aspek yang dirujuk)
                </label>
                <p className={ui.note}>
                  Rujukan dapat ditujukan kepada lembaga atau kepada keluarga.
                </p>
                <textarea
                  className={ui.area}
                  name="rujukan"
                  id="rujukan"
                  rows="2"
                  placeholder="Tuliskan pihak yang menerima rujukan dan aspek yang dirujuk..."
                  value={formData.rujukan}
                  onChange={handleChange}
                />
              </div> */}
              {formData.jenis_terminasi === "rujukan" && (
                <div className="flex flex-col gap-2">
                  <label className={ui.fieldLabel} htmlFor="rujukan">
                    Rujukan (kepada siapa, aspek-aspek yang dirujuk)
                  </label>

                  <p className={ui.note}>
                    Rujukan dapat ditujukan kepada lembaga atau kepada keluarga.
                  </p>

                  <textarea
                    className={ui.area}
                    name="rujukan"
                    id="rujukan"
                    rows="2"
                    placeholder="Tuliskan pihak yang menerima rujukan dan aspek yang dirujuk..."
                    value={formData.rujukan}
                    onChange={handleChange}
                  />
                </div>
              )}

              {/* Reunifikasi field */}
              {/* {formData.jenis_terminasi === "reunifikasi" && (
                <div className="flex flex-col gap-2">
                  <Field label="Agama">
                    <input
                      className={fieldClass}
                      name="agama"
                      value={formData.agama}
                      onChange={handleChange}
                    />
                  </Field>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className={ui.subhead}>Informasi Tentang keluarga</h3>
                    <button
                      type="button"
                      className={ui.quietBtn}
                      onClick={() =>
                        setKeluarga((rows) => [...rows, { ...emptyKeluarga }])
                      }
                    >
                      Tambah anggota
                    </button>
                  </div>
                  {keluarga.map((member, index) => (
                    <div key={index} className={`${ui.member} md:grid-cols-3`}>
                      <Field label="Nama Anggota keluarga">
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
                      {keluarga.length > 1 ? (
                        <button
                          type="button"
                          className={`${ui.quietBtn} justify-self-start md:col-span-3`}
                          onClick={() =>
                            setKeluarga((rows) =>
                              rows.filter((_, rowIndex) => rowIndex !== index),
                            )
                          }
                        >
                          Hapus anggota
                        </button>
                      ) : null}
                    </div>
                  ))}
                  <label className={ui.fieldLabel} htmlFor="reunifikasi">
                    Gambaran Ringkasan Kasus
                  </label>
                  <textarea
                    className={ui.area}
                    name="reunifikasi"
                    id="reunifikasi"
                    rows="3"
                    placeholder="Tuliskan Gambaran Ringkasan Kasus..."
                    value={formData.reunifikasi}
                    onChange={handleChange}
                  />
                </div>
              )} */}
            </div>
            <div className={ui.formActions}>
              <p className={ui.note}>
                Periksa identitas klien sebelum menyimpan.
              </p>
              <button type="submit" className={ui.formSubmit}>
                Simpan
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
