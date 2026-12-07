import { useEffect, useRef, useState } from "react";
import * as ui from "./ui.js";
import { ClipboardList, Flag, UserPlus } from "lucide-react";
import { useNavigate, Routes, Route } from "react-router-dom";
import Assessment from "./pages/assessment";
import Registrasi from "./pages/registrasi";
import Terminasi from "./pages/terminasi";
import Laporan from "./Laporan.jsx";
import RehabDashboard from "./pages/rehabDashboard.jsx";
import ReunifikasiPage from "./pages/reunifikasi.jsx";
import GenderPie from "./GenderPie.jsx";
import { sessionUptd } from "./session.js";
import { api } from "./api.js";

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/rehab" element={<LoginPage initialRole="rehab" />} />
      <Route path="/registrasi" element={<Registrasi />} />
      <Route path="/assessment" element={<Assessment />} />
      <Route path="/terminasi" element={<Terminasi />} />
      <Route path="/laporan" element={<Laporan />} />
      <Route path="/reunifikasi" element={<ReunifikasiPage />} />
    </Routes>
  );
}

function LoginPage({ initialRole = "uptd" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState(initialRole === "rehab" ? "rehab" : "uptd");
  const [user, setUser] = useState(() => {
    const saved = sessionStorage.getItem("pkms-user");
    return saved ? JSON.parse(saved) : null;
  });
  const rehab = role === "rehab";

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setStatus("");

    try {
      const res = await fetch(
        rehab ? api("/api/rehabLogin") : api("/api/login"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        },
      );

      const data = await res.json();

      if (data.ok) {
        const next = { ...data.user, role };
        sessionStorage.setItem("pkms-user", JSON.stringify(next));
        setUser(next);
      } else {
        setStatus("error");
        setMessage(data.message || "Tidak dapat masuk.");
      }
    } catch {
      setStatus("error");
      setMessage("Server tidak merespons. Nyalakan backend, lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  function signOut() {
    sessionStorage.removeItem("pkms-user");
    setUser(null);
    setPassword("");
    setMessage("");
    setStatus("");
  }

  function switchRole() {
    setRole(rehab ? "uptd" : "rehab");
    setMessage("");
    setStatus("");
  }

  if (user) {
    return user.role === "rehab" ? (
      <RehabDashboard user={user} onSignOut={signOut} />
    ) : (
      <Dashboard user={user} onSignOut={signOut} />
    );
  }

  return (
    <div className={ui.screen}>
      <aside className={rehab ? ui.rehabBrand : ui.brand}>
        <div className={rehab ? ui.rehabMark : ui.mark} aria-hidden="true">
          <span>PK</span>
        </div>
        <p className={rehab ? ui.rehabEyebrow : ui.eyebrow}>{rehab ? "Rehabilitasi" : "UPTD PKMS"}</p>
        <h1 className={ui.brandTitle}>Masuk untuk melanjutkan pekerjaan Anda.</h1>
        <p className={ui.lede}>
          Gunakan email dan kata sandi yang diberikan untuk sistem ini.
        </p>
        <button
          type="button"
          className={
            rehab
              ? "mt-2 inline-flex w-fit cursor-pointer items-center rounded-xl border border-[#d7e6f8]/70 bg-transparent px-4 py-3 font-[inherit] text-[15px] font-[650] text-[#d7e6f8] hover:bg-[#d7e6f8]/10"
              : "mt-2 inline-flex w-fit cursor-pointer items-center rounded-xl border border-gold/70 bg-transparent px-4 py-3 font-[inherit] text-[15px] font-[650] text-gold hover:bg-gold/10"
          }
          onClick={switchRole}
        >
          {rehab ? "Masuk sebagai petugas UPTD" : "Masuk sebagai petugas rehabilitasi"}
        </button>
      </aside>

      <main className={ui.panel}>
        <form className={ui.card} onSubmit={handleSubmit}>
          <header>
            <h2 className={rehab ? ui.rehabCardTitle : ui.cardTitle}>Masuk</h2>
            <p className={ui.cardText}>
              {rehab
                ? "Masuk sebagai petugas rehabilitasi."
                : "Masukkan data akun Anda di bawah ini."}
            </p>
          </header>

          <div className={ui.field}>
            <label htmlFor="email">Email<span className={ui.requiredMark} aria-hidden="true">*</span></label>
            <input
              className={rehab ? ui.rehabControl : ui.control}
              id="email"
              type="email"
              name="email"
              autoComplete="username"
              placeholder="name@pkms.local"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className={ui.field}>
            <label htmlFor="password">Kata sandi<span className={ui.requiredMark} aria-hidden="true">*</span></label>
            <span className={ui.passwordRow}>
              <input
                className={rehab ? ui.rehabControl : ui.control}
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                placeholder="Kata sandi Anda"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                type="button"
                className={ui.ghost}
                onClick={() => setShowPassword((visible) => !visible)}
                aria-pressed={showPassword}
              >
                {showPassword ? "Sembunyikan" : "Tampilkan"}
              </button>
            </span>
          </div>

          <button className={rehab ? ui.rehabSubmit : ui.submit} type="submit" disabled={loading}>
            {loading ? "Sedang masuk…" : "Masuk"}
          </button>

          <p className={ui.notice(status)} role="status" aria-live="polite">
            {message}
          </p>
        </form>
      </main>
    </div>
  );
}

const PAGES = [
  {
    id: "dashboard",
    label: "Dasbor",
    description: "Ringkasan klien yang tercatat saat ini.",
  },
  {
    id: "clients",
    label: "Klien",
    description:
      "Semua klien yang tercatat saat ini. Buka menu pada baris untuk registrasi, assessment, atau terminasi.",
  },
];

const FORM_LINKS = [
  { label: "Registrasi", to: "/registrasi" },
  { label: "Assessment", to: "/assessment" },
  { label: "Terminasi", to: "/terminasi" },
];

const ASSESSMENT_GROUPS = [
  {
    title: "Identitas",
    fields: [
      { key: "nama", label: "Nama lengkap" },
      { key: "no_registrasi", label: "No. registrasi" },
      { key: "nik", label: "NIK" },
      { key: "tempat_lahir", label: "Tempat lahir" },
      { key: "tanggal_lahir", label: "Tanggal lahir", date: true },
      { key: "usia", label: "Usia" },
      { key: "jenis_kelamin", label: "Jenis kelamin" },
      { key: "jenis_permasalahan", label: "Jenis permasalahan" },
      { key: "pendidikan", label: "Pendidikan" },
      { key: "status_pernikahan", label: "Status pernikahan" },
      { key: "agama", label: "Agama" },
      { key: "alamat", label: "Alamat", wide: true },
      { key: "tanggal_masuk_uptd", label: "Masuk UPTD", date: true },
    ],
  },
  {
    title: "Riwayat layanan sosial",
    fields: [
      { key: "masuk_dtks", label: "Desil" },
      { key: "bantuan_diterima", label: "Bantuan saat ini" },
      { key: "riwayat_kasus", label: "Riwayat kasus", wide: true },
    ],
  },
  {
    title: "Penampilan fisik",
    fields: [
      { key: "berat_badan_kg", label: "Berat badan (kg)" },
      { key: "tinggi_badan_cm", label: "Tinggi badan (cm)" },
      { key: "warna_kulit", label: "Warna kulit" },
      { key: "warna_rambut", label: "Warna rambut" },
      { key: "penampilan_diri", label: "Penampilan diri" },
      { key: "tanda_kecacatan", label: "Tanda kecacatan", wide: true },
      {
        key: "tanda_penelantaraan_kekerasan",
        label: "Tanda penelantaran/kekerasan",
        wide: true,
      },
    ],
  },
  {
    title: "Status kesehatan",
    fields: [
      { key: "kondisi_kesehatan", label: "Kondisi kesehatan", wide: true },
      { key: "penyakit_kronis", label: "Penyakit kronis", wide: true },
      { key: "pelayanan_kesehatan", label: "Pelayanan kesehatan", wide: true },
      { key: "obat_dikonsumsi", label: "Obat yang dikonsumsi" },
      { key: "pernah_dirawat", label: "Pernah dirawat" },
      { key: "lama_dirawat", label: "Lama dirawat" },
      { key: "kecanduan_narkotika", label: "Kecanduan narkotika" },
      { key: "bukti_kesehatan_jiwa", label: "Bukti kesehatan jiwa" },
    ],
  },
  {
    title: "Kebutuhan dan masalah",
    fields: [{ key: "kebutuhan", label: "Kebutuhan", wide: true }],
  },
  {
    title: "Rencana intervensi",
    fields: [{ key: "rencana", label: "Rencana", wide: true }],
  },
];

function formatDate(value) {
  if (!value) return "—";
  const text =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? `${value}T00:00:00`
      : value;
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function showValue(field, source) {
  const value = source?.[field.key];
  if (value === null || value === undefined || value === "") return "—";
  return field.date ? formatDate(value) : String(value);
}

function Dashboard({ user, onSignOut }) {
  const [page, setPage] = useState("dashboard");
  const [genders, setGenders] = useState([]);
  const [clients, setClients] = useState([]);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let ignore = false;

    fetch(api(`/api/dashboard?uptd=${sessionUptd()}`))
      .then((res) => res.json())
      .then((data) => {
        if (ignore) return;
        if (!data.ok) {
          setError(data.message || "Dasbor tidak dapat dimuat.");
          return;
        }
        setGenders(data.genders || []);
        setClients(data.clients);
      })
      .catch(() => {
        if (!ignore) {
          setError("Server tidak merespons. Nyalakan backend, lalu coba lagi.");
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const current = PAGES.find((item) => item.id === page);

  return (
    <div className={ui.appShell}>
      <aside className={ui.sidebar}>
        <div className={ui.lockup}>
          <div className={ui.markSm} aria-hidden="true">
            <span>PK</span>
          </div>
          <div>
            <p className={ui.dashKicker}>UPTD PKMS</p>
            <strong className={ui.lockupName}>Data</strong>
          </div>
        </div>

        <nav className={ui.sidenav} aria-label="Menu utama">
          {PAGES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={ui.navButton}
              aria-current={page === item.id ? "page" : undefined}
              onClick={() => setPage(item.id)}
            >
              {item.label}
            </button>
          ))}
          {FORM_LINKS.map((item) => (
            <button key={item.to} type="button" className={ui.navButton} onClick={() => navigate(item.to)}>
              {item.label}
            </button>
          ))}
        </nav>

        <div className={ui.sidebarFoot}>
          <span className={ui.sidebarName}>{user.nama || user.email}</span>
          <button type="button" className={ui.signout} onClick={onSignOut}>
            Keluar
          </button>
        </div>
      </aside>

      <main className={ui.dashMain}>
        <h1 className={ui.dashTitle}>{page === "dashboard" ? `Halo, ${user.nama || user.email}.` : current.label}</h1>
        <p className={ui.dashLede}>{current.description}</p>

        {page === "dashboard" ? (
          <GenderPie genders={genders} clients={clients} />
        ) : null}

        {page === "dashboard" ? (
          <section className={ui.actionRow} aria-label="Buat catatan">
            {[
              { label: "Buat Registrasi", to: "/registrasi", icon: UserPlus },
              {
                label: "Buat Assessment",
                to: "/assessment",
                icon: ClipboardList,
              },
              { label: "Buat Terminasi", to: "/terminasi", icon: Flag },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <button key={action.to} className={ui.actionBtn} type="button" onClick={() => navigate(action.to)}>
                  <Icon aria-hidden="true" />
                  {action.label}
                </button>
              );
            })}
          </section>
        ) : null}

        {error ? <p className={ui.notice("error")}>{error}</p> : null}

        {page === "clients" ? (
          <section className={ui.roster}>
            <RecordTable
              rows={clients}
              empty="Belum ada klien. Data baru akan muncul di sini."
              columns={[
                { key: "nama", label: "Nama" },
                { key: "usia", label: "Usia" },
                { key: "jenis_kelamin", label: "Jenis kelamin" },
                { key: "created_at", label: "Ditambahkan", date: true },
              ]}
              actions={(row) => <KlienMenu client={row} />}
            />
          </section>
        ) : null}
      </main>
    </div>
  );
}

function RecordTable({ rows, columns, empty, actions }) {
  if (rows.length === 0) {
    return <p className={ui.empty}>{empty}</p>;
  }

  return (
    <table className={ui.table}>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.key}>{column.label}</th>
          ))}
          {actions ? <th className={ui.rowAction}><span className={ui.srOnly}>Menu</span></th> : null}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            {columns.map((column) => (
              <td key={column.key}>
                {column.date
                  ? formatDate(row[column.key])
                  : (row[column.key] ?? "—")}
              </td>
            ))}
            {actions ? <td className={ui.rowAction}>{actions(row)}</td> : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function KlienMenu({ client }) {
  const navigate = useNavigate();
  const boxRef = useRef(null);
  const buttonRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);
  const [view, setView] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    function onPointer(event) {
      if (!boxRef.current?.contains(event.target)) setOpen(false);
    }
    function onKey(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggleMenu() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      const estimated = 240;
      const below = window.innerHeight - rect.bottom;
      const openUp = below < estimated && rect.top > below;
      setMenuStyle({
        position: "fixed",
        right: Math.max(8, window.innerWidth - rect.right),
        zIndex: 40,
        ...(openUp
          ? { bottom: window.innerHeight - rect.top + 6 }
          : { top: rect.bottom + 6 }),
      });
    }
    setOpen(true);
  }

  function choose(action) {
    setOpen(false);
    action();
  }

  const items = [
    { label: "Lihat registrasi", action: () => setView("registrasi") },
    { label: "Edit registrasi", action: () => navigate(`/registrasi?klien=${client.id}`) },
    client.has_asesmen
      ? { label: "Lihat Assessment", action: () => setView("assessment") }
      : null,
    { label: "Edit Assessment", action: () => navigate(`/assessment?klien=${client.id}`) },
    client.has_terminasi
      ? { label: "Lihat terminasi", action: () => setView("terminasi") }
      : null,
  ].filter(Boolean);

  return (
    <div className="relative inline-flex" ref={boxRef}>
      <button
        ref={buttonRef}
        type="button"
        className={ui.burgerOnly}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Menu ${client.nama}`}
        onClick={toggleMenu}
      >
        <span className={ui.burgerIcon} aria-hidden="true">
          <span className={ui.burgerBar} />
          <span className={ui.burgerBar} />
          <span className={ui.burgerBar} />
        </span>
      </button>
      {open ? (
        <ul role="menu" className={`${ui.menu} min-w-52`} style={menuStyle}>
          {items.map((item) => (
            <li key={item.label} role="none">
              <button
                type="button"
                role="menuitem"
                className={ui.menuButton}
                onClick={() => choose(item.action)}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {view ? (
        <KlienDialog client={client} view={view} onClose={() => setView("")} />
      ) : null}
    </div>
  );
}

function KlienDialog({ client, view, onClose }) {
  const navigate = useNavigate();
  const dialogRef = useRef(null);
  const [form, setForm] = useState(null);
  const [keluarga, setKeluarga] = useState([]);
  const [registrasi, setRegistrasi] = useState(null);
  const [terminasi, setTerminasi] = useState(null);
  const [fotoUrl, setFotoUrl] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
    let ignore = false;

    fetch(api(`/api/asesmen/klien/${client.id}`))
      .then((res) => res.json())
      .then((data) => {
        if (ignore) return;
        if (!data.ok) {
          setLoadError(data.message || "Asesmen tidak dapat dimuat.");
          return;
        }
        setForm(data.form);
        setKeluarga(data.keluarga ?? []);
      })
      .catch(() => {
        if (!ignore) {
          setLoadError(
            "Server tidak merespons. Nyalakan backend, lalu coba lagi.",
          );
        }
      });

    fetch(api(`/api/registrasi/klien/${client.id}`))
      .then((res) => res.json())
      .then((data) => {
        if (ignore || !data.ok) return;
        setFotoUrl(data.form?.foto_url || "");
        if (data.has_registrasi) setRegistrasi(data.form);
      })
      .catch(() => {});

    if (view === "terminasi") {
      fetch(api(`/api/terminasi/klien/${client.id}`))
        .then((res) => res.json())
        .then((data) => {
          if (ignore) return;
          if (!data.ok) {
            setLoadError(data.message || "Terminasi tidak dapat dimuat.");
            return;
          }
          setTerminasi(data.terminasi);
        })
        .catch(() => {
          if (!ignore) setLoadError("Terminasi tidak dapat dimuat.");
        });
    }

    return () => {
      ignore = true;
    };
  }, [client.id, view]);

  function requestClose() {
    dialogRef.current?.close();
  }

  function editAssessment() {
    navigate(`/assessment?klien=${client.id}`);
  }

  function editRegistrasi() {
    navigate(`/registrasi?klien=${client.id}`);
  }

  const preview = form ?? { nama: client.nama };

  return (
    <dialog
      ref={dialogRef}
      className={ui.dialog}
      aria-labelledby="klien-dialog-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) requestClose();
      }}
    >
      <header className={ui.dialogHead}>
        <div className={ui.dialogIdentity}>
          {fotoUrl ? (
            <img className={ui.dialogPhoto} src={fotoUrl} alt={`Foto ${preview.nama || client.nama || "klien"}`} />
          ) : null}
          <div>
            <p className={ui.dialogKicker}>
              {view === "registrasi" ? "Registrasi" : view === "terminasi" ? "Terminasi" : "Assessment"}
            </p>
            <h2 id="klien-dialog-title">{preview.nama || client.nama || "Klien"}</h2>
          </div>
        </div>
        <div className={ui.dialogActions}>
          {view === "registrasi" ? (
            <button className={ui.dialogSave} type="button" onClick={editRegistrasi}>
              Edit registrasi
            </button>
          ) : null}
          {view === "assessment" ? (
            <button className={ui.dialogSave} type="button" onClick={editAssessment}>
              Edit Assessment
            </button>
          ) : null}
          <button className={ui.dialogClose} type="button" onClick={requestClose}>
            Tutup
          </button>
        </div>
      </header>

      {loadError ? <p className={`${ui.notice("error")} ${ui.dialogNote}`}>{loadError}</p> : null}

      {view === "registrasi" ? <section>
        <h3>Registrasi</h3>
        {registrasi ? (
          <dl className={ui.detailList}>
            <div>
              <dt>Nomor registrasi</dt>
              <dd>
                {registrasi.tahun && registrasi.bulan && registrasi.no_urut
                  ? `${registrasi.tahun}/${String(registrasi.bulan).padStart(2, "0")}/${String(registrasi.no_urut).padStart(3, "0")}`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>Petugas penerima</dt>
              <dd>{registrasi.nama_petugas_penerima || "—"}</dd>
            </div>
            <div>
              <dt>Jenis PPKS</dt>
              <dd>{registrasi.jenis_ppks || "—"}</dd>
            </div>
            <div className={ui.wide}>
              <dt>Gambaran permasalahan</dt>
              <dd>{registrasi.gambaran_permasalahan || "—"}</dd>
            </div>
            <div>
              <dt>Penanggung jawab</dt>
              <dd>{registrasi.pj_nama || "—"}</dd>
            </div>
            <div>
              <dt>NIK penanggung jawab</dt>
              <dd>{registrasi.pj_nik || "—"}</dd>
            </div>
            <div>
              <dt>Instansi</dt>
              <dd>{registrasi.pj_instansi || "—"}</dd>
            </div>
            <div>
              <dt>No. HP</dt>
              <dd>{registrasi.pj_no_hp || "—"}</dd>
            </div>
            <div className={ui.wide}>
              <dt>Alamat penanggung jawab</dt>
              <dd>{registrasi.pj_alamat || "—"}</dd>
            </div>
            {[
              ["fc_identitas_wbs", "FC Identitas WBS"],
              ["surat_keterangan_telantar", "Surat keterangan telantar"],
              ["surat_keterangan_kesehatan", "Surat keterangan kesehatan"],
              ["hasil_pemeriksaan_identitas", "Hasil pemeriksaan identitas"],
              ["lainnya", "Lainnya"],
            ].map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{registrasi[key] ? "Ada" : "Belum"}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className={`${ui.empty} m-0`}>Belum ada registrasi.</p>
        )}
      </section> : null}

      {view === "terminasi" ? (
        <section>
          <h3>Terminasi</h3>
          {terminasi ? (
            <dl className={ui.detailList}>
              <div>
                <dt>Nama pekerja sosial</dt>
                <dd>{terminasi.nama_pekerja_sosial || "—"}</dd>
              </div>
              <div>
                <dt>Tanggal awal pelayanan</dt>
                <dd>{formatDate(terminasi.tanggal_awal_pelayanan)}</dd>
              </div>
              <div>
                <dt>Tanggal akhir pelayanan</dt>
                <dd>{formatDate(terminasi.tanggal_akhir_pelayanan)}</dd>
              </div>
              <div className={ui.wide}>
                <dt>Alasan pemberian pelayanan</dt>
                <dd>{terminasi.alasan_pemberian_pelayanan || "—"}</dd>
              </div>
              <div className={ui.wide}>
                <dt>Intervensi kegiatan</dt>
                <dd>{terminasi.intervensi_kegiatan || "—"}</dd>
              </div>
              <div className={ui.wide}>
                <dt>Alasan terminasi</dt>
                <dd>{terminasi.alasan_terminasi || "—"}</dd>
              </div>
              <div className={ui.wide}>
                <dt>Rujukan</dt>
                <dd>{terminasi.rujukan || "—"}</dd>
              </div>
            </dl>
          ) : (
            <p className={`${ui.empty} m-0`}>Belum ada terminasi.</p>
          )}
        </section>
      ) : null}

      {view === "assessment" ? <>
      <section>
        <h3>Petugas</h3>
        <dl className={ui.detailList}>
          <div>
            <dt>Nama petugas</dt>
            <dd>{preview.nama_petugas || "—"}</dd>
          </div>
          <div>
            <dt>Tanggal asesmen</dt>
            <dd>{formatDate(preview.tanggal_asesmen)}</dd>
          </div>
                <div className={ui.wide}>
            <dt>Instansi pengirim</dt>
            <dd>{preview.instansi_pengirim || "—"}</dd>
          </div>
        </dl>
      </section>

      {ASSESSMENT_GROUPS.map((group) => (
        <section key={group.title}>
          <h3>{group.title}</h3>
          <dl className={ui.detailList}>
            {group.fields.map((field) => (
              <div key={field.key} className={field.wide ? ui.wide : undefined}>
                <dt>{field.label}</dt>
                <dd>{showValue(field, preview)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      <section>
        <h3>Identitas keluarga</h3>
        {keluarga.length === 0 ? <p className={`${ui.empty} m-0`}>Belum ada anggota keluarga.</p> : (
          keluarga.map((member, index) => (
            <article className={`${ui.fisikCard}${index > 0 ? " mt-3" : ""}`} key={`${member.nama}-${index}`}>
              <dl className={ui.detailList}>
                <div>
                  <dt>Nama</dt>
                  <dd>{member.nama || "—"}</dd>
                </div>
                <div>
                  <dt>Umur</dt>
                  <dd>{member.umur || "—"}</dd>
                </div>
                <div>
                  <dt>Jenis kelamin</dt>
                  <dd>{member.jenis_kelamin || "—"}</dd>
                </div>
                <div>
                  <dt>Hubungan</dt>
                  <dd>{member.hubungan || "—"}</dd>
                </div>
                <div>
                  <dt>Pekerjaan</dt>
                  <dd>{member.pekerjaan || "—"}</dd>
                </div>
                <div className={ui.wide}>
                  <dt>Alamat</dt>
                  <dd>{member.alamat || "—"}</dd>
                </div>
              </dl>
            </article>
          ))
        )}
      </section>
      </> : null}
    </dialog>
  );
}

export default App;
