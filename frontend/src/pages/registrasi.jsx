import { useEffect, useRef, useState } from "react";
import { ClipboardList, FileText, FolderCheck, Hash, User, Users } from "lucide-react";
import Dropdown from "../Dropdown.jsx";
import Stepper from "../Stepper.jsx";
import * as ui from "../ui.js";
import { sessionUptd } from "../session.js";
import { api } from "../api.js";
import { useNavigate, useSearchParams } from "react-router-dom";
import FaceVerificationModal from "../components/FaceVerificationModal.jsx";

const STEPS = [
  { id: "registrasi-i", roman: "I", label: "Nomor", icon: Hash },
  { id: "registrasi-ii", roman: "II", label: "Awal", icon: ClipboardList },
  { id: "registrasi-iii", roman: "III", label: "Identitas", icon: User },
  { id: "registrasi-iv", roman: "IV", label: "Masalah", icon: FileText },
  { id: "registrasi-v", roman: "V", label: "Penanggung", icon: Users },
  { id: "registrasi-vi", roman: "VI", label: "Berkas", icon: FolderCheck },
];

const BULAN = [
  ["1", "Januari"],
  ["2", "Februari"],
  ["3", "Maret"],
  ["4", "April"],
  ["5", "Mei"],
  ["6", "Juni"],
  ["7", "Juli"],
  ["8", "Agustus"],
  ["9", "September"],
  ["10", "Oktober"],
  ["11", "November"],
  ["12", "Desember"],
];

const JENIS_PPKS = [
  "Anak terlantar",
  "Orang terlantar",
  "Lansia terlantar",
  "Penyandang disabilitas",
  "Gelandangan Pengemis",
  "Lainnya"
];

const DOKUMEN = [
  ["fc_identitas_wbs", "FC Identitas WBS"],
  [
    "surat_keterangan_telantar",
    "Surat keterangan telantar dari Kepolisian & Kecamatan",
  ],
  [
    "surat_keterangan_kesehatan",
    "Surat keterangan kondisi kesehatan dari Puskesmas / Rekam Medis",
  ],
  ["hasil_pemeriksaan_identitas", "Hasil pemeriksaan identitas dari Kecamatan"],
  ["lainnya", "Lainnya"],
];

const DOKUMEN_TYPES = ["png", "jpg", "jpeg", "pdf", "docx", "xlsx"];
const DOKUMEN_ACCEPT = DOKUMEN_TYPES.map((type) => `.${type}`).join(",");

const fieldClass = ui.control;
const lockedClass = ui.control;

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

function emptyForm() {
  return {
    tahun: String(new Date().getFullYear()),
    bulan: String(new Date().getMonth() + 1),
    no_urut: "",
    tanggal_masuk: "",
    nama_petugas_penerima: loggedInPetugas(),
    nama: "",
    nik: "",
    tempat_lahir: "",
    tanggal_lahir: "",
    jenis_kelamin: "",
    agama: "",
    pendidikan: "",
    status_kawin: "",
    jenis_ppks: "",
    alamat: "",
    gambaran_permasalahan: "",
    pj_nama: "",
    pj_nik: "",
    pj_instansi: "",
    pj_no_hp: "",
    pj_alamat: "",
    fc_identitas_wbs: false,
    surat_keterangan_telantar: false,
    surat_keterangan_kesehatan: false,
    hasil_pemeriksaan_identitas: false,
    lainnya: false,
  };
}

function Field({ label, children, className = "", required = false }) {
  return (
    <label className={`${ui.fieldLabel} flex min-w-0 flex-col gap-1 ${className}`}>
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

function Choice({ label, name, value, options, onChange, required = false, className = "" }) {
  const list = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <Field label={label} required={required} className={className}>
      <Dropdown
        name={name}
        value={value}
        options={list}
        onChange={onChange}
        required={required}
      />
    </Field>
  );
}

function nomorPreview(form) {
  if (!form.tahun || !form.bulan || !form.no_urut) return "";
  return `${form.tahun}/${String(form.bulan).padStart(2, "0")}/${String(form.no_urut).padStart(3, "0")}`;
}

export default function Registrasi() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedId = searchParams.get("klien") || "";
  const lockNomor = useRef(false);
  const [editingId, setEditingId] = useState("");
  const [savedDokumen, setSavedDokumen] = useState({});
  const [faceModalOpen, setFaceModalOpen] = useState(false);
  const [faceEmbedding, setFaceEmbedding] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [sequences, setSequences] = useState(null);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [dokumenFiles, setDokumenFiles] = useState({});
  const [dokumenWarnings, setDokumenWarnings] = useState({});
  const [cameraOpen, setCameraOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let ignore = false;
    fetch(api("/api/registrasi/nomor"))
      .then((res) => res.json())
      .then((data) => {
        if (!ignore && data.ok) setSequences(data.nomor);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  function applyLoadedClient(clientId, data) {
    lockNomor.current = true;
    setEditingId(String(clientId));
    setForm((current) => {
      const next = { ...current };
      for (const key of Object.keys(current)) {
        if (data.form?.[key] !== undefined && data.form?.[key] !== null) {
          next[key] = data.form[key];
        }
      }
      next.nama_petugas_penerima = loggedInPetugas();
      return next;
    });
    const saved = {};
    for (const [name] of DOKUMEN) {
      if (data.form?.[name]) saved[name] = true;
    }
    setSavedDokumen(saved);
    if (data.form?.foto_url) setPreviewUrl(data.form.foto_url);
  }

  async function loadClientById(clientId) {
    try {
      const res = await fetch(api(`/api/registrasi/klien/${clientId}`));
      const data = await res.json();
      if (data?.ok) {
        applyLoadedClient(clientId, data);
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (!requestedId) return undefined;
    let ignore = false;
    fetch(api(`/api/registrasi/klien/${requestedId}`))
      .then((res) => res.json())
      .then((data) => {
        if (ignore || !data.ok) return;
        applyLoadedClient(requestedId, data);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [requestedId]);

  useEffect(() => {
    if (lockNomor.current || !sequences || !form.tahun || !form.bulan) return;
    const last = sequences[`${Number(form.tahun)}-${Number(form.bulan)}`] ?? 0;
    const next = String(last + 1);
    setForm((current) => (
      current.no_urut === next ? current : { ...current, no_urut: next }
    ));
  }, [sequences, form.tahun, form.bulan]);

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function updateCheck(event) {
    const { name, checked } = event.target;
    setForm((current) => ({ ...current, [name]: checked }));
    if (!checked) {
      setDokumenFiles((current) => ({ ...current, [name]: "" }));
      setDokumenWarnings((current) => ({ ...current, [name]: "" }));
    }
  }

  function chooseDokumen(name, event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!DOKUMEN_TYPES.includes(extension)) {
      event.target.value = "";
      setDokumenFiles((current) => ({ ...current, [name]: "" }));
      setDokumenWarnings((current) => ({
        ...current,
        [name]: "File harus png, jpg, jpeg, pdf, docx, atau xlsx.",
      }));
      return;
    }
    setDokumenWarnings((current) => ({ ...current, [name]: "" }));
    setDokumenFiles((current) => ({ ...current, [name]: file.name }));
  }

  // Open camera
  async function openCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
        },
        audio: false,
      });

      streamRef.current = stream;
      setCameraOpen(true);
    } catch (error) {
      console.error("Camera error:", error);
      alert("Tidak dapat mengakses kamera. Periksa izin kamera Anda.");
    }
  }

  // Attach camera stream after video element renders
  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(console.error);
    }
  }, [cameraOpen]);

  // Stop camera
  function closeCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    setCameraOpen(false);
  }

  // Capture photo
  function takePhoto() {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !video.videoWidth) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (blob) {
          const file = new File([blob], "foto-klien.jpg", {
            type: "image/jpeg",
          });

          setPhoto(file);
          closeCamera();
        }
      },
      "image/jpeg",
      0.9,
    );
  }

  // Upload existing photo
  function handlePhotoUpload(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("File harus berupa gambar.");
      return;
    }

    setPhoto(file);
    event.target.value = "";
  }

  // Remove photo
  function removePhoto() {
    setPhoto(null);
  }

  // Generate photo preview
  useEffect(() => {
    if (!photo) {
      setPreviewUrl("");
      return;
    }

    const url = URL.createObjectURL(photo);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [photo]);

  // Stop camera when leaving the page
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const missing = DOKUMEN.filter(([name]) => form[name] && !dokumenFiles[name] && !savedDokumen[name]);
    if (missing.length > 0) {
      setDokumenWarnings((current) => {
        const next = { ...current };
        for (const [name] of missing) {
          next[name] = "Unggah file, atau hapus centang jika tidak ada dokumen.";
        }
        return next;
      });
      setStatus("error");
      setMessage("Centang hanya jika ada file. Unggah file atau hapus centang.");
      document.getElementById("registrasi-vi")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    setLoading(true);
    setMessage("");
    setStatus("");

    try {
      const formData = new FormData();

      // Add all registration fields
      Object.entries({
        ...form,
        nama_petugas_penerima: loggedInPetugas(),
        uptd: sessionUptd(),
        ...(editingId ? { id_klien: editingId } : {}),
      }).forEach(([key, value]) => {
        formData.append(key, value);
      });

      // Add photo if selected or captured
      if (photo) {
        formData.append("foto", photo);
      }

      if (faceEmbedding) {
        formData.append("face_embedding", JSON.stringify(faceEmbedding));
      }

      const res = await fetch(api("/api/registrasi"), {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.ok) {
        navigate("/");
        return;
      } else {
        setStatus("error");
        setMessage(data?.message || "Registrasi gagal disimpan.");
      }
    } catch (error) {
      console.error("Registration error:", error);
      setStatus("error");
      setMessage("Server tidak merespons. Nyalakan backend, lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  const preview = nomorPreview(form);

  return (
    <section className={ui.formPage}>
      <div className={ui.formWrap}>
        <div className={ui.formTop}>
          <div>
            <p className={ui.kicker}>UPTD Rehabilitasi PMKS</p>
            <h1 className={ui.formTitle}>Registrasi</h1>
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
          <Stepper steps={STEPS} label="Bagian registrasi" />
          <div className={ui.formCard}>
          <div className="flex flex-col gap-4 border-b border-stone-200 pb-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className={ui.kicker}>Nomor</p>
                <h2 className={ui.subhead} id="registrasi-i">Nomor Registrasi</h2>
              </div>

              <div className="flex shrink-0 flex-col items-center gap-2">
                {/* Photo preview */}
                {photo && !cameraOpen && (
                  <div className="flex flex-col items-center gap-2">
                    <img
                      src={previewUrl}
                      alt="Foto Klien"
                      className={ui.photo}
                    />

                    <span className={ui.note}>Foto dipilih</span>

                    <button
                      type="button"
                      onClick={removePhoto}
                      className={ui.linkDanger}
                    >
                      Hapus Foto
                    </button>
                  </div>
                )}

                {/* Initial photo placeholder */}
                {!photo && !cameraOpen && (
                  <div className={`${ui.photo} ${ui.photoEmpty} flex-col gap-1`}>
                    <span className="text-base font-medium">Foto</span>

                    <button
                      type="button"
                      onClick={() => setFaceModalOpen(true)}
                      className={ui.link}
                    >
                      Verifikasi Identitas (Kamera)
                    </button>

                    <button
                      type="button"
                      onClick={openCamera}
                      className={ui.link}
                    >
                      Kamera
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current.click()}
                      className={ui.link}
                    >
                      Upload
                    </button>
                  </div>
                )}

                {/* Change photo options */}
                {photo && !cameraOpen && (
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => setFaceModalOpen(true)}
                      className={ui.link}
                    >
                      Verifikasi Identitas (Kamera)
                    </button>

                    <button
                      type="button"
                      onClick={openCamera}
                      className={ui.link}
                    >
                      Ambil Ulang
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current.click()}
                      className={ui.link}
                    >
                      Ganti Foto
                    </button>
                  </div>
                )}

                {/* Hidden file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />

                <canvas ref={canvasRef} className="hidden" />

                <FaceVerificationModal
                  open={faceModalOpen}
                  onClose={() => setFaceModalOpen(false)}
                  onComplete={({ file, embedding }) => {
                    setFaceModalOpen(false);
                    if (file) {
                      setPhoto(file);
                      setPreviewUrl(URL.createObjectURL(file));
                    }
                    setFaceEmbedding(embedding ?? null);
                  }}
                  onMatchSelect={(clientId) => {
                    setFaceModalOpen(false);
                    loadClientById(clientId);
                  }}
                />

                {/* Camera Modal */}
                {cameraOpen && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                    <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl">
                      <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-semibold">
                          Ambil Foto Klien
                        </h2>

                        <button
                          type="button"
                          onClick={closeCamera}
                          className="text-2xl text-stone-500 hover:text-red-600"
                        >
                          &times;
                        </button>
                      </div>

                      {/* Large camera preview */}
                      <div className="overflow-hidden rounded-lg bg-black">
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          className="aspect-[4/3] w-full object-cover"
                        />
                      </div>

                      <p className="mt-3 text-center text-sm text-stone-500">
                        Posisikan wajah di tengah kamera sebelum mengambil foto.
                      </p>

                      {/* Camera buttons */}
                      <div className="mt-5 flex justify-center gap-3">
                        <button
                          type="button"
                          onClick={closeCamera}
                          className={ui.quietBtn}
                        >
                          Batal
                        </button>

                        <button
                          type="button"
                          onClick={takePhoto}
                          className={ui.formSubmit}
                        >
                          Ambil Foto
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Field label="Tahun" required>
                  <input
                    className={fieldClass}
                    name="tahun"
                    inputMode="numeric"
                    value={form.tahun}
                    onChange={update}
                    required
                  />
                </Field>
                <Field label="Bulan" required>
                  <Dropdown
                    name="bulan"
                    value={form.bulan}
                    options={BULAN}
                    onChange={update}
                    required
                  />
                </Field>
                <Field label="No. Urut" required>
                  <input
                    className={lockedClass}
                    name="no_urut"
                    value={form.no_urut}
                    readOnly
                    required
                  />
                </Field>
              </div>
              <p className={ui.note}>
                {preview
                  ? `No. registrasi ${preview}`
                  : "Lengkapi tahun, bulan, dan nomor urut."}
              </p>
            </div>
          </div>

          <section className="flex flex-col gap-4">
            <h2 className={ui.section} id="registrasi-ii">
              Asesmen Awal
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Tanggal Masuk" required>
                <input
                  className={fieldClass}
                  type="date"
                  name="tanggal_masuk"
                  value={form.tanggal_masuk}
                  onChange={update}
                  required
                />
              </Field>
              <Field label="Nama Petugas Penerima">
                <input
                  className={lockedClass}
                  name="nama_petugas_penerima"
                  value={form.nama_petugas_penerima}
                  readOnly
                />
              </Field>
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h2 className={ui.section} id="registrasi-iii">
              Identitas Klien
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Nama" required>
                <input
                  className={fieldClass}
                  name="nama"
                  value={form.nama}
                  onChange={update}
                  required
                />
              </Field>
              <Field label="NIK">
                <input
                  className={fieldClass}
                  name="nik"
                  value={form.nik}
                  onChange={update}
                  maxLength={16}
                  inputMode="numeric"
                />
              </Field>
              <Field label="Tempat Lahir">
                <input
                  className={fieldClass}
                  name="tempat_lahir"
                  value={form.tempat_lahir}
                  onChange={update}
                />
              </Field>
              <Field label="Tanggal Lahir">
                <input
                  className={fieldClass}
                  type="date"
                  name="tanggal_lahir"
                  value={form.tanggal_lahir}
                  onChange={update}
                />
              </Field>
              <Choice
                label="Jenis Kelamin"
                name="jenis_kelamin"
                value={form.jenis_kelamin}
                options={["Laki-laki", "Perempuan"]}
                onChange={update}
              />
              <Field label="Agama">
                <input
                  className={fieldClass}
                  name="agama"
                  value={form.agama}
                  onChange={update}
                />
              </Field>
              <Field label="Pendidikan">
                <input
                  className={fieldClass}
                  name="pendidikan"
                  value={form.pendidikan}
                  onChange={update}
                />
              </Field>
              <Choice
                label="Status Kawin"
                name="status_kawin"
                value={form.status_kawin}
                options={["Menikah", "Belum Menikah", "Janda/Duda"]}
                onChange={update}
              />
              <Choice
                label="Jenis PPKS"
                name="jenis_ppks"
                value={form.jenis_ppks}
                options={JENIS_PPKS}
                onChange={update}
                className="md:col-span-2"
              />
              <Field label="Alamat" className="md:col-span-2">
                <input
                  className={fieldClass}
                  name="alamat"
                  value={form.alamat}
                  onChange={update}
                />
              </Field>
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className={ui.section} id="registrasi-iv">
              Gambaran Permasalahan
            </h2>
            <textarea
              className={`${ui.area} min-h-32`}
              name="gambaran_permasalahan"
              value={form.gambaran_permasalahan}
              onChange={update}
            />
          </section>

          <section className="flex flex-col gap-4">
            <h2 className={ui.section} id="registrasi-v">
              Identitas Penanggung Jawab
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Nama">
                <input
                  className={fieldClass}
                  name="pj_nama"
                  value={form.pj_nama}
                  onChange={update}
                />
              </Field>
              <Field label="NIK">
                <input
                  className={fieldClass}
                  name="pj_nik"
                  value={form.pj_nik}
                  onChange={update}
                  maxLength={16}
                  inputMode="numeric"
                />
              </Field>
              <Field label="Instansi">
                <input
                  className={fieldClass}
                  name="pj_instansi"
                  value={form.pj_instansi}
                  onChange={update}
                />
              </Field>
              <Field label="No. HP">
                <input
                  className={fieldClass}
                  name="pj_no_hp"
                  value={form.pj_no_hp}
                  onChange={update}
                />
              </Field>
              <Field label="Alamat" className="md:col-span-2">
                <input
                  className={fieldClass}
                  name="pj_alamat"
                  value={form.pj_alamat}
                  onChange={update}
                />
              </Field>
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className={ui.section} id="registrasi-vi">
              Kelengkapan Administrasi
            </h2>
            {DOKUMEN.map(([name, label]) => (
              <div key={name} className="flex flex-col gap-2">
                <label className={ui.check}>
                  <input
                    className="mt-1"
                    type="checkbox"
                    name={name}
                    checked={form[name]}
                    onChange={updateCheck}
                  />
                  <span>{label}</span>
                </label>
                {form[name] ? (
                  <div className="flex flex-wrap items-center gap-3 pl-4">
                    <button
                      type="button"
                      className={ui.quietBtn}
                      onClick={() => document.getElementById(`dokumen-${name}`)?.click()}
                    >
                      Upload
                    </button>
                    <input
                      id={`dokumen-${name}`}
                      className="sr-only"
                      type="file"
                      accept={DOKUMEN_ACCEPT}
                      onChange={(event) => chooseDokumen(name, event)}
                    />
                    {dokumenFiles[name] ? (
                      <span className="text-sm text-muted">{dokumenFiles[name]}</span>
                    ) : null}
                    {dokumenWarnings[name] ? (
                      <span className="text-sm font-semibold text-[#8c2f2f]" role="alert">
                        {dokumenWarnings[name]}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ))}
          </section>

          <div className={ui.formActions}>
            <p
              className={ui.status(status)}
              role="status"
            >
              {message}
            </p>
            <button
              type="submit"
              className={ui.formSubmit}
              disabled={loading}
            >
              {loading ? "Menyimpan…" : "Simpan"}
            </button>
          </div>
          </div>
        </form>
      </div>
    </section>
  );
}
