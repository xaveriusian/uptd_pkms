import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ClipboardList, FileText, HandCoins, HeartPulse, Route, User } from "lucide-react";
import Dropdown from "../Dropdown.jsx";
import Stepper from "../Stepper.jsx";
import PengemisSection, { emptyPengemis, isGelandanganPengemis, pengemisFrom } from "./PengemisSection.jsx";
import * as ui from "../ui.js";
import { sessionUptd } from "../session.js";
import { api } from "../api.js";

const STEPS = [
  { id: "asesmen-i", roman: "I", label: "Identitas", icon: User },
  { id: "asesmen-ii", roman: "II", label: "Riwayat", icon: FileText },
  { id: "asesmen-iii", roman: "III", label: "Kesehatan", icon: HeartPulse },
  { id: "asesmen-iv", roman: "IV", label: "Kebutuhan", icon: ClipboardList },
  { id: "asesmen-v", roman: "V", label: "Rencana", icon: Route },
];

const PENGEMIS_STEP = { id: "asesmen-vi", roman: "VI", label: "Pengemis", icon: HandCoins };

const INSTANSI = [
  "Datang sendiri",
  "Respon Kasus",
  "Diantar Keluarga",
  "Rujukan Lembaga",
];

const JENIS_PPKS = [
  "Anak terlantar",
  "Orang terlantar",
  "Lansia terlantar",
  "Penyandang disabilitas",
  "Gelandangan Pengemis",
  "Lainnya",
];

const DESIL = [
  ...Array.from({ length: 10 }, (_, index) => `Desil ${index + 1}`),
  "Belum ada informasi",
];

const BANTUAN = ["PKH", "Bantuan sembako", "Penerima iuran BPJS"];

function parseBantuan(value) {
  const text = String(value || "");
  const pipe = text.lastIndexOf(" | Lainnya");
  let knownText = text;
  let lainnyaOn = false;
  let lainnya = "";
  if (pipe !== -1) {
    const tail = text.slice(pipe);
    if (tail === " | Lainnya" || tail.startsWith(" | Lainnya: ")) {
      lainnyaOn = true;
      knownText = text.slice(0, pipe);
      lainnya = tail.startsWith(" | Lainnya: ") ? tail.slice(" | Lainnya: ".length) : "";
    }
  } else if (text === "Lainnya" || text.startsWith("Lainnya: ")) {
    lainnyaOn = true;
    knownText = "";
    lainnya = text.startsWith("Lainnya: ") ? text.slice("Lainnya: ".length) : "";
  }
  const selected = knownText
    .split(",")
    .map((item) => item.trim())
    .filter((item) => BANTUAN.includes(item));
  return { selected, lainnyaOn, lainnya };
}

function formatBantuan(selected, lainnyaOn, lainnya) {
  const known = BANTUAN.filter((item) => selected.includes(item)).join(", ");
  if (!lainnyaOn) return known;
  const custom = lainnya ? `Lainnya: ${lainnya}` : "Lainnya";
  return known ? `${known} | ${custom}` : custom;
}

const emptyKeluarga = {
  nama: "",
  umur: "",
  jenis_kelamin: "",
  hubungan: "",
  pekerjaan: "",
  alamat: "",
};

const initialForm = {
  nama_petugas: "",
  tanggal_asesmen: "",
  instansi_pengirim: "",
  nama: "",
  no_registrasi: "",
  nik: "",
  tempat_lahir: "",
  tanggal_lahir: "",
  usia: "",
  jenis_kelamin: "",
  jenis_permasalahan: "",
  pendidikan: "",
  status_pernikahan: "",
  agama: "",
  alamat: "",
  tanggal_masuk_uptd: "",
  masuk_dtks: "",
  bantuan_diterima: "",
  riwayat_kasus: "",
  berat_badan_kg: "",
  tinggi_badan_cm: "",
  warna_kulit: "",
  warna_rambut: "",
  penampilan_diri: "",
  tanda_kecacatan: "",
  tanda_penelantaraan_kekerasan: "",
  kondisi_kesehatan: "",
  penyakit_kronis: "",
  pelayanan_kesehatan: "",
  obat_dikonsumsi: "",
  pernah_dirawat: "",
  lama_dirawat: "",
  kecanduan_narkotika: "",
  bukti_kesehatan_jiwa: "",
  kebutuhan: "",
  rencana: "",
};

const fieldClass = ui.control;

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

function Field({ label, children, className = "", required = false }) {
  return (
    <label className={`${ui.fieldLabel} flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="font-medium">
        {label}
        {required ? <span className="text-red-600" aria-hidden="true"> *</span> : null}
      </span>
      {children}
    </label>
  );
}

function clientLabel(client) {
  return client.nik ? `${client.nama} (${client.nik})` : client.nama;
}

function ClientPicker({ clients, selectedId, disabled, onPick }) {
  const selected = clients.find((client) => String(client.id) === String(selectedId));
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const boxRef = useRef(null);

  const needle = query.trim().toLowerCase();
  const matches = clients.filter((client) => {
    if (!needle) return true;
    const nama = client.nama.toLowerCase();
    const nik = (client.nik || "").toLowerCase();
    return nama.includes(needle) || nik.includes(needle);
  });
  const clientOptions = matches.map((client) => ({ id: String(client.id), label: clientLabel(client) }));
  const options = needle
    ? [...clientOptions, { id: "", label: "Klien baru" }]
    : [{ id: "", label: "Klien baru" }, ...clientOptions];

  useEffect(() => {
    function onPointer(event) {
      if (!boxRef.current?.contains(event.target)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, []);

  useEffect(() => {
    setActive(0);
  }, [needle, open]);

  function choose(id) {
    setOpen(false);
    setQuery("");
    onPick(id);
  }

  function liveOptions(typed) {
    const liveMatches = clients.filter((client) => {
      if (!typed) return true;
      const nama = client.nama.toLowerCase();
      const nik = (client.nik || "").toLowerCase();
      return nama.includes(typed) || nik.includes(typed);
    });
    const liveClients = liveMatches.map((client) => ({ id: String(client.id), label: clientLabel(client) }));
    return typed
      ? [...liveClients, { id: "", label: "Klien baru" }]
      : [{ id: "", label: "Klien baru" }, ...liveClients];
  }

  function onKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.min(index + 1, Math.max(options.length - 1, 0)));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.max(index - 1, 0));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const typed = event.currentTarget.value.trim().toLowerCase();
      const choices = liveOptions(typed);
      const choice = choices[open ? active : 0] ?? choices[0];
      if (choice) choose(choice.id);
      return;
    }
    if (event.key === "Escape") {
      setOpen(false);
      setQuery("");
    }
  }

  return (
    <div className="relative" ref={boxRef}>
      <input
        className={fieldClass}
        role="combobox"
        aria-expanded={open}
        aria-controls="klien-picker-list"
        aria-autocomplete="list"
        placeholder="Ketik nama atau NIK"
        value={open ? query : (selected ? clientLabel(selected) : "")}
        disabled={disabled}
        onMouseDown={() => setOpen(true)}
        onFocus={() => {
          setQuery("");
          setOpen(true);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      {open ? (
        <ul
          id="klien-picker-list"
          role="listbox"
          className={`${ui.menu} absolute z-20 mt-1 max-h-60 w-full overflow-auto`}
        >
          {matches.length === 0 ? (
            <li className="px-3 py-2 text-sm text-stone-500">Tidak ada klien yang cocok</li>
          ) : null}
          {options.map((option, index) => (
            <li key={option.id || "baru"} role="option" aria-selected={String(selectedId) === option.id}>
              <button
                type="button"
                className={ui.menuButton}
                data-active={index === active ? "true" : "false"}
                onMouseEnter={() => setActive(index)}
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(option.id);
                }}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function Choice({ label, name, value, options, onChange }) {
  const list = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <Field label={label}>
      <Dropdown name={name} value={value} options={list} onChange={onChange} />
    </Field>
  );
}

export default function Assessment() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedId = searchParams.get("klien") || "";
  const [form, setForm] = useState(() => ({
    ...initialForm,
    nama_petugas: loggedInPetugas(),
  }));
  const [keluarga, setKeluarga] = useState([{ ...emptyKeluarga }]);
  const [pengemis, setPengemis] = useState(emptyPengemis);
  const steps = isGelandanganPengemis(form.jenis_permasalahan) ? [...STEPS, PENGEMIS_STEP] : STEPS;
  const [clients, setClients] = useState([]);
  const [selectedId, setSelectedId] = useState(requestedId);
  const [fotoUrl, setFotoUrl] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let ignore = false;
    fetch(api(`/api/asesmen/klien?uptd=${sessionUptd()}`))
      .then((res) => res.json())
      .then((data) => {
        if (!ignore && data.ok) setClients(data.klien);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  function clearForm() {
    setForm({ ...initialForm, nama_petugas: loggedInPetugas() });
    setKeluarga([{ ...emptyKeluarga }]);
    setPengemis(emptyPengemis);
    setFotoUrl("");
  }

  useEffect(() => {
    if (!requestedId) return undefined;
    let ignore = false;
    setSelectedId(requestedId);
    setLoading(true);
    setMessage("");
    setStatus("");

    fetch(api(`/api/asesmen/klien/${requestedId}`))
      .then((res) => res.json())
      .then((data) => {
        if (ignore) return;
        if (!data.ok) {
          setStatus("error");
          setMessage(data.message || "Data klien tidak dapat dimuat.");
          setFotoUrl("");
          return;
        }
        setFotoUrl(data.foto_url || "");
        setForm({
          ...initialForm,
          ...data.form,
          nama_petugas: loggedInPetugas(),
        });
        setKeluarga(data.keluarga?.length ? data.keluarga : [{ ...emptyKeluarga }]);
        setPengemis(pengemisFrom(data.pengemis));
      })
      .catch(() => {
        if (!ignore) {
          setStatus("error");
          setMessage("Server tidak merespons. Nyalakan backend, lalu coba lagi.");
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [requestedId]);

  function pickClient(id) {
    const next = id ? String(id) : "";
    if (next === requestedId) return;
    if (!next) {
      clearForm();
      setSelectedId("");
      setMessage("");
      setStatus("");
    }
    setSearchParams(next ? { klien: next } : {}, { replace: true });
  }

  function update(event) {
    const { name, value } = event.target;
    if (name === "no_registrasi") return;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function toggleBantuan(label) {
    setForm((current) => {
      const parsed = parseBantuan(current.bantuan_diterima);
      const selected = new Set(parsed.selected);
      if (selected.has(label)) selected.delete(label);
      else selected.add(label);
      return {
        ...current,
        bantuan_diterima: formatBantuan([...selected], parsed.lainnyaOn, parsed.lainnya),
      };
    });
  }

  function toggleLainnya() {
    setForm((current) => {
      const parsed = parseBantuan(current.bantuan_diterima);
      return {
        ...current,
        bantuan_diterima: formatBantuan(parsed.selected, !parsed.lainnyaOn, ""),
      };
    });
  }

  function updateLainnya(event) {
    const value = event.target.value;
    setForm((current) => {
      const parsed = parseBantuan(current.bantuan_diterima);
      return {
        ...current,
        bantuan_diterima: formatBantuan(parsed.selected, true, value),
      };
    });
  }

  function updatePengemis(event) {
    const { name, value } = event.target;
    setPengemis((current) => ({ ...current, [name]: value }));
  }

  function togglePengemis(key, option, options) {
    setPengemis((current) => {
      const selected = new Set(current[key]);
      if (selected.has(option)) selected.delete(option);
      else selected.add(option);
      return { ...current, [key]: options.filter((item) => selected.has(item)) };
    });
  }

  function updateKeluarga(index, event) {
    const { name, value } = event.target;
    setKeluarga((rows) => rows.map((row, rowIndex) => (
      rowIndex === index ? { ...row, [name]: value } : row
    )));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setStatus("");

    const body = {
      id_klien: selectedId || null,
      uptd: sessionUptd(),
      nama_petugas: form.nama_petugas,
      tanggal_asesmen: form.tanggal_asesmen,
      instansi_pengirim: form.instansi_pengirim,
      klien: {
        nama: form.nama,
        nik: form.nik,
        tanggal_lahir: form.tanggal_lahir,
        usia: form.usia,
        jenis_kelamin: form.jenis_kelamin,
        alamat: form.alamat,
      },
      identitas: {
        no_registrasi: form.no_registrasi,
        tempat_lahir: form.tempat_lahir,
        jenis_permasalahan: form.jenis_permasalahan,
        pendidikan: form.pendidikan,
        status_pernikahan: form.status_pernikahan,
        agama: form.agama,
        tanggal_masuk_uptd: form.tanggal_masuk_uptd,
      },
      keluarga,
      riwayat: {
        masuk_dtks: form.masuk_dtks,
        bantuan_diterima: form.bantuan_diterima,
        riwayat_kasus: form.riwayat_kasus,
      },
      fisik: {
        berat_badan_kg: form.berat_badan_kg,
        tinggi_badan_cm: form.tinggi_badan_cm,
        warna_kulit: form.warna_kulit,
        warna_rambut: form.warna_rambut,
        penampilan_diri: form.penampilan_diri,
        tanda_kecacatan: form.tanda_kecacatan,
        tanda_penelantaraan_kekerasan: form.tanda_penelantaraan_kekerasan,
      },
      kesehatan: {
        kondisi_kesehatan: form.kondisi_kesehatan,
        penyakit_kronis: form.penyakit_kronis,
        pelayanan_kesehatan: form.pelayanan_kesehatan,
        obat_dikonsumsi: form.obat_dikonsumsi,
        pernah_dirawat: form.pernah_dirawat,
        lama_dirawat: form.lama_dirawat,
        kecanduan_narkotika: form.kecanduan_narkotika,
        bukti_kesehatan_jiwa: form.bukti_kesehatan_jiwa,
      },
      kebutuhan: form.kebutuhan,
      rencana: form.rencana,
      pengemis: isGelandanganPengemis(form.jenis_permasalahan) ? pengemis : null,
    };

    try {
      const res = await fetch(api("/api/asesmen"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        navigate("/");
        return;
      } else {
        setStatus("error");
        setMessage(data?.message || "Asesmen gagal disimpan.");
      }
    } catch {
      setStatus("error");
      setMessage("Server tidak merespons. Nyalakan backend, lalu coba lagi.");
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
            <h1 className={ui.formTitle}>Instrumen Asesmen</h1>
          </div>
          <button type="button" className={ui.quietBtn} onClick={() => navigate("/")}>
            Kembali
          </button>
        </div>

        <form className="contents" onSubmit={handleSubmit}>
          <Stepper steps={steps} label="Bagian asesmen" />
          <div className={ui.formCard}>
          <Field label="Pilih klien">
            <ClientPicker
              clients={clients}
              selectedId={selectedId}
              disabled={loading}
              onPick={pickClient}
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field label="Nama Petugas">
              <input className={fieldClass} name="nama_petugas" value={form.nama_petugas} readOnly />
            </Field>
            <Field label="Tanggal Asesmen">
              <input className={fieldClass} type="date" name="tanggal_asesmen" value={form.tanggal_asesmen} onChange={update} />
            </Field>
            <Choice
              label="Instansi Pengirim"
              name="instansi_pengirim"
              value={form.instansi_pengirim}
              options={INSTANSI}
              onChange={update}
            />
          </div>
          <section className="flex flex-col gap-4">
            <h2 className={ui.section} id="asesmen-i">I. Identitas Diri</h2>
            <div className="flex items-start justify-between gap-4">
              <h3 className={ui.subhead}>A. Identitas Klien</h3>
              <div className={ui.photo}>
                {fotoUrl ? (
                  <img
                    src={fotoUrl}
                    alt={`Foto ${form.nama || "klien"}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-base font-medium">Foto</span>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Field label="Nama Lengkap" required>
                <input className={fieldClass} name="nama" value={form.nama} onChange={update} required />
              </Field>
              <Field label="No. Registrasi">
                <input
                  className={fieldClass}
                  name="no_registrasi"
                  value={form.no_registrasi}
                  readOnly
                />
              </Field>
              <Field label="NIK">
                <input className={fieldClass} name="nik" value={form.nik} onChange={update} maxLength={16} inputMode="numeric" />
              </Field>
              <Field label="Tempat Lahir">
                <input className={fieldClass} name="tempat_lahir" value={form.tempat_lahir} onChange={update} />
              </Field>
              <Field label="Tanggal Lahir">
                <input className={fieldClass} type="date" name="tanggal_lahir" value={form.tanggal_lahir} onChange={update} />
              </Field>
              <Field label="Usia">
                <input className={fieldClass} type="number" min="0" name="usia" value={form.usia} onChange={update} />
              </Field>
              <Choice label="Jenis kelamin" name="jenis_kelamin" value={form.jenis_kelamin} options={["Laki-laki", "Perempuan"]} onChange={update} />
              <Choice
                label="Jenis Permasalahan"
                name="jenis_permasalahan"
                value={form.jenis_permasalahan}
                options={JENIS_PPKS}
                onChange={update}
              />
              <Field label="Pendidikan">
                <input className={fieldClass} name="pendidikan" value={form.pendidikan} onChange={update} />
              </Field>
              <Choice label="Status pernikahan" name="status_pernikahan" value={form.status_pernikahan} options={["Menikah", "Belum Menikah", "Janda/Duda"]} onChange={update} />
              <Field label="Agama">
                <input className={fieldClass} name="agama" value={form.agama} onChange={update} />
              </Field>
              <Field label="Alamat" className="md:col-span-2">
                <input className={fieldClass} name="alamat" value={form.alamat} onChange={update} />
              </Field>
              <Field label="Masuk UPTD Rehabilitasi PMKS">
                <input className={fieldClass} type="date" name="tanggal_masuk_uptd" value={form.tanggal_masuk_uptd} onChange={update} />
              </Field>
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className={ui.subhead}>B. Identitas keluarga</h3>
              <button
                type="button"
                className={ui.quietBtn}
                onClick={() => setKeluarga((rows) => [...rows, { ...emptyKeluarga }])}
              >
                Tambah anggota
              </button>
            </div>
            {keluarga.map((member, index) => (
              <div key={index} className={`${ui.member} md:grid-cols-3`}>
                <Field label="Nama Anggota keluarga">
                  <input className={fieldClass} name="nama" value={member.nama} onChange={(event) => updateKeluarga(index, event)} />
                </Field>
                <Field label="Umur">
                  <input className={fieldClass} type="number" min="0" name="umur" value={member.umur} onChange={(event) => updateKeluarga(index, event)} />
                </Field>
                <Choice label="JK" name="jenis_kelamin" value={member.jenis_kelamin} options={["Laki-laki", "Perempuan"]} onChange={(event) => updateKeluarga(index, event)} />
                <Field label="Hubungan dengan Klien">
                  <input className={fieldClass} name="hubungan" value={member.hubungan} onChange={(event) => updateKeluarga(index, event)} />
                </Field>
                <Field label="Pekerjaan">
                  <input className={fieldClass} name="pekerjaan" value={member.pekerjaan} onChange={(event) => updateKeluarga(index, event)} />
                </Field>
                <Field label="Alamat">
                  <input className={fieldClass} name="alamat" value={member.alamat} onChange={(event) => updateKeluarga(index, event)} />
                </Field>
                {keluarga.length > 1 ? (
                  <button
                    type="button"
                    className={`${ui.quietBtn} justify-self-start md:col-span-3`}
                    onClick={() => setKeluarga((rows) => rows.filter((_, rowIndex) => rowIndex !== index))}
                  >
                    Hapus anggota
                  </button>
                ) : null}
              </div>
            ))}
          </section>

          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <h3 className={`${ui.subhead} md:col-span-2`}>C. Riwayat Layanan Sosial</h3>
            <Choice label="Desil" name="masuk_dtks" value={form.masuk_dtks} options={DESIL} onChange={update} />
            <fieldset className="flex min-w-0 flex-col gap-2">
              <legend className={`${ui.fieldLabel} font-medium`}>Bantuan saat ini</legend>
              {BANTUAN.map((label) => (
                <label key={label} className={ui.check}>
                  <input
                    type="checkbox"
                    checked={parseBantuan(form.bantuan_diterima).selected.includes(label)}
                    onChange={() => toggleBantuan(label)}
                  />
                  <span>{label}</span>
                </label>
              ))}
              <label className={ui.check}>
                <input
                  type="checkbox"
                  checked={parseBantuan(form.bantuan_diterima).lainnyaOn}
                  onChange={toggleLainnya}
                />
                <span>Lainnya</span>
              </label>
              {parseBantuan(form.bantuan_diterima).lainnyaOn ? (
                <input
                  className={fieldClass}
                  value={parseBantuan(form.bantuan_diterima).lainnya}
                  onChange={updateLainnya}
                  placeholder="Tulis bantuan lainnya"
                />
              ) : null}
            </fieldset>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className={ui.section} id="asesmen-ii">II. Riwayat Kasus Klien</h2>
            <textarea className={`${ui.area} min-h-32`} name="riwayat_kasus" value={form.riwayat_kasus} onChange={update} />
          </section>

          <section className="flex flex-col gap-4">
            <h2 className={ui.section} id="asesmen-iii">III. Kondisi Biologis dan Kesehatan</h2>
            <h3 className={ui.subhead}>Penampilan Fisik</h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Field label="Berat Badan (kg)">
                <input className={fieldClass} type="number" min="0" step="0.1" name="berat_badan_kg" value={form.berat_badan_kg} onChange={update} />
              </Field>
              <Field label="Tinggi Badan (cm)">
                <input className={fieldClass} type="number" min="0" step="0.1" name="tinggi_badan_cm" value={form.tinggi_badan_cm} onChange={update} />
              </Field>
              <Field label="Warna kulit">
                <input className={fieldClass} name="warna_kulit" value={form.warna_kulit} onChange={update} maxLength={20} />
              </Field>
              <Field label="Warna rambut">
                <input className={fieldClass} name="warna_rambut" value={form.warna_rambut} onChange={update} maxLength={20} />
              </Field>
              <Choice label="Penampilan diri" name="penampilan_diri" value={form.penampilan_diri} options={["Baik", "Cukup", "Kurang"]} onChange={update} />
              <Field label="Tanda Kecacatan" className="lg:col-span-3">
                <input className={fieldClass} name="tanda_kecacatan" value={form.tanda_kecacatan} onChange={update} />
              </Field>
              <Field label="Tanda Penelantaran/kekerasan" className="lg:col-span-3">
                <input className={fieldClass} name="tanda_penelantaraan_kekerasan" value={form.tanda_penelantaraan_kekerasan} onChange={update} />
              </Field>
            </div>

            <h3 className={ui.subhead}>Status Kesehatan</h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Kondisi kesehatan saat ini">
                <input className={fieldClass} name="kondisi_kesehatan" value={form.kondisi_kesehatan} onChange={update} />
              </Field>
              <Field label="Penyakit kronis yang pernah diderita">
                <input className={fieldClass} name="penyakit_kronis" value={form.penyakit_kronis} onChange={update} />
              </Field>
              <Field label="Pelayanan kesehatan yang diterima" className="md:col-span-2">
                <input className={fieldClass} name="pelayanan_kesehatan" value={form.pelayanan_kesehatan} onChange={update} />
              </Field>
              <Choice label="Obat yang sedang dikonsumsi" name="obat_dikonsumsi" value={form.obat_dikonsumsi} options={["Ada", "Tidak Ada"]} onChange={update} />
              <Choice label="Apakah pernah dirawat di Rumah Sakit?" name="pernah_dirawat" value={form.pernah_dirawat} options={["Ya", "Tidak"]} onChange={update} />
              <Field label="Berapa lama dirawat?">
                <input className={fieldClass} name="lama_dirawat" value={form.lama_dirawat} onChange={update} />
              </Field>
              <Choice label="Apakah kecanduan terhadap narkotika atau alkohol?" name="kecanduan_narkotika" value={form.kecanduan_narkotika} options={["Ya", "Tidak"]} onChange={update} />
              <Choice
                label="Adakah bukti masalah kesehatan jiwa (skizofrenia, depresi, gelisah, gangguan kognitif, epilepsi)"
                name="bukti_kesehatan_jiwa"
                value={form.bukti_kesehatan_jiwa}
                options={["Ada", "Tidak Ada"]}
                onChange={update}
              />
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className={ui.section} id="asesmen-iv">IV. Kebutuhan dan Masalah Saat Ini</h2>
            <textarea className={ui.area} name="kebutuhan" value={form.kebutuhan} onChange={update} />
          </section>

          <section className="flex flex-col gap-3">
            <h2 className={ui.section} id="asesmen-v">V. Rencana Intervensi</h2>
            <textarea className={ui.area} name="rencana" value={form.rencana} onChange={update} />
          </section>

          {isGelandanganPengemis(form.jenis_permasalahan) ? (
            <PengemisSection value={pengemis} onChange={updatePengemis} onToggle={togglePengemis} />
          ) : null}

          <div className={ui.formActions}>
            <p className={ui.status(status)} role="status">
              {message}
            </p>
            <button type="submit" className={ui.formSubmit} disabled={loading}>
              {loading ? "Menyimpan…" : "Simpan"}
            </button>
          </div>
          </div>
        </form>
      </div>
    </section>
  );
}
