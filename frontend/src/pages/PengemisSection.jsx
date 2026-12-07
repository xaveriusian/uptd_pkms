import Dropdown from "../Dropdown.jsx";
import * as ui from "../ui.js";

const FAKTOR = ["Ekonomi", "Pola Pikir", "Keluarga", "Kesehatan", "Pendidikan Rendah"];
const LOKASI = [
  "Terminal/Stasiun/Pelabuhan",
  "Tempat Wisata",
  "Tempat Perbelanjaan",
  "Lampu Merah",
  "Tempat Ibadah",
  "Perumahan/Pemukiman",
  "Rumah Makan/Warung Makan",
  "Angkutan umum",
  "ATM",
  "Acara besar/hajatan",
];
const BERSAMA = ["Sendiri", "Orang Tua/Kerabat", "Keluarga", "Orang lain"];
const WAKTU = ["Pagi", "Siang", "Sore", "Malam"];
const DURASI = ["1–3 jam", "3–6 jam", "Lebih dari 6 jam"];
const PENGHASILAN = ["<50.000", "50.000–100.000", ">100.000", ">150.000–200.000", ">200.000"];
const CARA = ["Pemberian Orang", "Pemberian Keluarga", "Pemberian Lembaga", "Lainnya"];
const KOMPONEN = [
  "Dukungan pemenuhan hidup layak",
  "Perawatan dan/atau pengasuhan sosial",
  "Dukungan keluarga",
  "Terapi fisik, psikososial, dan mental spiritual",
  "Pelatihan vokasional dan/atau kewirausahaan",
  "Bantuan sosial & asistensi sosial",
];
const TAHUN = Array.from({ length: 41 }, (_, index) => String(index));
const BULAN = Array.from({ length: 12 }, (_, index) => String(index));

export const emptyPengemis = {
  faktor_penyebab: [],
  lokasi_mengemis: [],
  bersama_siapa: "",
  waktu_mengemis: [],
  durasi_per_hari: "",
  penghasilan_per_hari: "",
  isi_penghasilan: "",
  lama_tahun: "",
  lama_bulan: "",
  cara_kebutuhan: "",
  cara_kebutuhan_lainnya: "",
  permasalahan: "",
  pelayanan_pernah: "",
  potensi_diri: "",
  potensi_sumber: "",
  komponen_layanan: [],
  pihak_terlibat: "",
  catatan_petugas: "",
};

function asList(value) {
  return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
}

export function pengemisFrom(value) {
  const source = value && typeof value === "object" ? value : {};
  return {
    ...emptyPengemis,
    ...source,
    faktor_penyebab: asList(source.faktor_penyebab),
    lokasi_mengemis: asList(source.lokasi_mengemis),
    waktu_mengemis: asList(source.waktu_mengemis),
    komponen_layanan: asList(source.komponen_layanan),
  };
}

export function isGelandanganPengemis(value) {
  return String(value || "").trim().toLowerCase() === "gelandangan pengemis";
}

function Field({ label, children, className = "" }) {
  return (
    <label className={`${ui.fieldLabel} flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}

function Choice({ label, name, value, options, onChange, className = "" }) {
  const list = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <Field label={label} className={className}>
      <Dropdown name={name} value={value} options={list} onChange={onChange} />
    </Field>
  );
}

function Checks({ label, options, values, onToggle }) {
  return (
    <fieldset className="flex flex-col gap-2 md:col-span-2">
      <legend className={`${ui.fieldLabel} font-medium`}>{label}</legend>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {options.map((option) => (
          <label key={option} className={ui.check}>
            <input
              type="checkbox"
              checked={values.includes(option)}
              onChange={() => onToggle(option)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function PengemisSection({ value, onChange, onToggle }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className={ui.section} id="asesmen-vi">VI. Gelandangan Pengemis</h2>

      <h3 className={ui.subhead}>Pengemis</h3>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Checks label="Faktor Penyebab" options={FAKTOR} values={value.faktor_penyebab} onToggle={(option) => onToggle("faktor_penyebab", option, FAKTOR)} />
        <Checks label="Lokasi Mengemis" options={LOKASI} values={value.lokasi_mengemis} onToggle={(option) => onToggle("lokasi_mengemis", option, LOKASI)} />
        <Choice label="Bersama siapa Mengemis" name="bersama_siapa" value={value.bersama_siapa} options={BERSAMA} onChange={onChange} className="md:col-span-2" />
      </div>

      <h3 className={ui.subhead}>Waktu Mengemis</h3>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Checks label="Waktu mengemis" options={WAKTU} values={value.waktu_mengemis} onToggle={(option) => onToggle("waktu_mengemis", option, WAKTU)} />
        <Choice label="Durasi Mengemis per hari" name="durasi_per_hari" value={value.durasi_per_hari} options={DURASI} onChange={onChange} />
        <Choice label="Penghasilan per hari" name="penghasilan_per_hari" value={value.penghasilan_per_hari} options={PENGHASILAN} onChange={onChange} />
        <Field label="Isi Penghasilan (Rp)">
          <input className={ui.control} name="isi_penghasilan" value={value.isi_penghasilan} onChange={onChange} inputMode="numeric" />
        </Field>
        <fieldset className="flex flex-col gap-2">
          <legend className={`${ui.fieldLabel} font-medium`}>Lama waktu Mengemis</legend>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tahun">
              <Dropdown name="lama_tahun" value={value.lama_tahun} options={TAHUN} onChange={onChange} />
            </Field>
            <Field label="Bulan">
              <Dropdown name="lama_bulan" value={value.lama_bulan} options={BULAN} onChange={onChange} />
            </Field>
          </div>
        </fieldset>
        <Choice label="Cara memenuhi kebutuhan sehari-hari" name="cara_kebutuhan" value={value.cara_kebutuhan} options={CARA} onChange={onChange} className="md:col-span-2" />
        {value.cara_kebutuhan === "Lainnya" ? (
          <Field label="Cara lainnya" className="md:col-span-2">
            <input className={ui.control} name="cara_kebutuhan_lainnya" value={value.cara_kebutuhan_lainnya} onChange={onChange} placeholder="Tulis cara lainnya" />
          </Field>
        ) : null}
      </div>

      <h3 className={ui.subhead}>Permasalahan, Kebutuhan & Rencana Intervensi</h3>
      <div className="grid grid-cols-1 gap-4">
        <Field label="Permasalahan (Gambaran Kasus)">
          <textarea className={ui.area} name="permasalahan" value={value.permasalahan} onChange={onChange} />
        </Field>
        <Field label="Pelayanan yang pernah diterima (sebutkan bentuk layanan dan instansi pemberi layanan)">
          <textarea className={ui.area} name="pelayanan_pernah" value={value.pelayanan_pernah} onChange={onChange} />
        </Field>
        <Field label="Potensi Diri (Minat Bakat, Keterampilan, Motivasi, Hasil Test IQ)">
          <textarea className={ui.area} name="potensi_diri" value={value.potensi_diri} onChange={onChange} />
        </Field>
        <Field label="Potensi Sumber (Organisasi, Lingkungan, Pendidikan, Ekonomi, Keagamaan, Alam)">
          <textarea className={ui.area} name="potensi_sumber" value={value.potensi_sumber} onChange={onChange} />
        </Field>
        <Checks label="Komponen Layanan Yang Dibutuhkan" options={KOMPONEN} values={value.komponen_layanan} onToggle={(option) => onToggle("komponen_layanan", option, KOMPONEN)} />
        <Field label="Pihak yang terlibat dalam rencana intervensi">
          <input className={ui.control} name="pihak_terlibat" value={value.pihak_terlibat} onChange={onChange} />
        </Field>
        <Field label="Catatan Petugas">
          <textarea className={ui.area} name="catatan_petugas" value={value.catatan_petugas} onChange={onChange} />
        </Field>
      </div>
    </section>
  );
}
