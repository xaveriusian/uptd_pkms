import { useEffect, useState } from "react";
import * as ui from "../ui.js";
import GenderPie from "../GenderPie.jsx";
import { sessionUptd } from "../session.js";
import { api } from "../api.js";

function formatDate(value) {
  if (!value) return "—";
  const text = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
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

const COLUMNS = [
  { key: "nama", label: "Nama" },
  { key: "usia", label: "Usia" },
  { key: "jenis_kelamin", label: "Jenis kelamin" },
  { key: "created_at", label: "Ditambahkan", date: true },
];

export default function RehabDashboard({ user, onSignOut }) {
  const [page, setPage] = useState("dashboard");
  const [genders, setGenders] = useState([]);
  const [clients, setClients] = useState([]);
  const [error, setError] = useState("");
  const [rujukId, setRujukId] = useState(null);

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
        setClients(data.clients || []);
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

  async function rujuk(client) {
    const confirmed = window.confirm(
      `Rujuk ${client.nama || "klien ini"} ke UPTD? Klien ini tidak akan tampil lagi di rehabilitasi.`,
    );
    if (!confirmed) return;

    setRujukId(client.id);
    setError("");
    try {
      const res = await fetch(api(`/api/klien/${client.id}/rujuk`), {
        method: "POST",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.message || "Klien tidak dapat dirujuk.");
        return;
      }
      const next = await fetch(api(`/api/dashboard?uptd=${sessionUptd()}`)).then((response) => response.json());
      if (next.ok) {
        setGenders(next.genders || []);
        setClients(next.clients || []);
      } else {
        setClients((rows) => rows.filter((row) => row.id !== client.id));
      }
    } catch {
      setError("Server tidak merespons. Nyalakan backend, lalu coba lagi.");
    } finally {
      setRujukId(null);
    }
  }

  return (
    <div className={ui.appShell}>
      <aside className={ui.rehabSidebar}>
        <div className={ui.lockup}>
          <div className={ui.rehabMarkSm} aria-hidden="true">
            <span>PK</span>
          </div>
          <div>
            <p className={ui.rehabKicker}>Rehabilitasi</p>
            <strong className={ui.lockupName}>Data</strong>
          </div>
        </div>

        <nav className={ui.sidenav} aria-label="Menu utama">
          <button
            type="button"
            className={ui.rehabNavButton}
            aria-current={page === "dashboard" ? "page" : undefined}
            onClick={() => setPage("dashboard")}
          >
            Dasbor
          </button>
          <button
            type="button"
            className={ui.rehabNavButton}
            aria-current={page === "clients" ? "page" : undefined}
            onClick={() => setPage("clients")}
          >
            Klien
          </button>
        </nav>

        <div className={ui.sidebarFoot}>
          <span className={ui.sidebarName}>{user.nama || user.email}</span>
          <button type="button" className={ui.signout} onClick={onSignOut}>
            Keluar
          </button>
        </div>
      </aside>

      <main className={ui.dashMain}>
        <h1 className={ui.rehabTitle}>
          {page === "dashboard" ? `Halo, ${user.nama || user.email}.` : "Klien"}
        </h1>
        <p className={ui.dashLede}>
          {page === "dashboard"
            ? "Ringkasan klien yang tercatat saat ini."
            : "Klien rehabilitasi yang belum dirujuk ke UPTD."}
        </p>

        {page === "dashboard" ? (
          <>
            <GenderPie
              genders={genders}
              clients={clients}
              colors={{
                "Laki-laki": "#1a3358",
                Perempuan: "#c9844a",
                "Belum diisi": "#d4cbbd",
              }}
              titleClass={ui.rehabGenderTitle}
              valueClass={ui.rehabGenderValue}
            />
          </>
        ) : null}

        {error ? <p className={ui.notice("error")}>{error}</p> : null}

        {page === "clients" ? (
          <section className={ui.roster}>
            {clients.length === 0 ? (
              <p className={ui.empty}>Belum ada klien. Data baru akan muncul di sini.</p>
            ) : (
              <table className={ui.table}>
                <thead>
                  <tr>
                    {COLUMNS.map((column) => (
                      <th key={column.key}>{column.label}</th>
                    ))}
                    <th className={ui.rowAction}>
                      <span className={ui.srOnly}>Rujuk</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client) => (
                    <tr key={client.id}>
                      {COLUMNS.map((column) => (
                        <td key={column.key}>
                          {column.date
                            ? formatDate(client[column.key])
                            : (client[column.key] ?? "—")}
                        </td>
                      ))}
                      <td className={ui.rowAction}>
                        <button
                          type="button"
                          className={ui.rehabBurger}
                          disabled={rujukId === client.id}
                          onClick={() => rujuk(client)}
                        >
                          <span className={ui.burgerIcon} aria-hidden="true">
                            <span className={ui.burgerBar} />
                            <span className={ui.burgerBar} />
                            <span className={ui.burgerBar} />
                          </span>
                          {rujukId === client.id ? "Merujuk…" : "Rujuk ke UPTD"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ) : null}
      </main>
    </div>
  );
}
