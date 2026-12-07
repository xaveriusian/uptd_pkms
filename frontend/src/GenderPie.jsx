import * as ui from "./ui.js";

const GENDER_COLORS = {
  "Laki-laki": "#16382c",
  Perempuan: "#c4a35a",
  "Belum diisi": "#d4cbbd",
};

function genderLabel(value) {
  const text = String(value || "")
    .trim()
    .toLowerCase();
  if (!text) return "Belum diisi";
  if (text === "l" || text === "pria" || text.startsWith("laki"))
    return "Laki-laki";
  if (text === "p" || text === "wanita" || text.startsWith("perempuan"))
    return "Perempuan";
  return String(value).trim();
}

function genderSlices(genders, clients, colors) {
  const counts = new Map([
    ["Laki-laki", 0],
    ["Perempuan", 0],
  ]);
  const rows = genders.length
    ? genders
    : clients.map((client) => ({ label: client.jenis_kelamin, total: 1 }));

  for (const row of rows) {
    const label = genderLabel(row.label);
    counts.set(label, (counts.get(label) || 0) + Number(row.total || 0));
  }

  const order = ["Laki-laki", "Perempuan", "Belum diisi"];
  const labels = [
    ...order.filter(
      (label) =>
        counts.has(label) &&
        (order.indexOf(label) < 2 || counts.get(label) > 0),
    ),
    ...[...counts.keys()].filter(
      (label) => !order.includes(label) && counts.get(label) > 0,
    ),
  ];

  return labels.map((label, index) => ({
    label,
    total: counts.get(label),
    color: colors[label] || ["#6d8a7b", "#8a6a24", "#5e6a64"][index % 3],
  }));
}

function piePath(cx, cy, radius, start, end) {
  const x1 = cx + radius * Math.cos(start);
  const y1 = cy + radius * Math.sin(start);
  const x2 = cx + radius * Math.cos(end);
  const y2 = cy + radius * Math.sin(end);
  const large = end - start > Math.PI ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z`;
}

export default function GenderPie({
  genders,
  clients,
  colors = GENDER_COLORS,
  titleClass = ui.genderTitle,
  valueClass = ui.genderValue,
}) {
  const slices = genderSlices(genders, clients, colors);
  const total = slices.reduce((sum, slice) => sum + slice.total, 0);
  const drawn = slices.filter((slice) => slice.total > 0);
  let angle = -Math.PI / 2;
  const paths = drawn.map((slice) => {
    const sweep = (slice.total / total) * Math.PI * 2;
    const start = angle;
    angle += sweep;
    return { ...slice, start, end: angle, full: drawn.length === 1 };
  });
  const summary = total
    ? paths.map((slice) => `${slice.label} ${slice.total}`).join(", ")
    : "Belum ada klien";

  return (
    <section className={ui.genderCard} aria-label="Jenis kelamin klien">
      <svg className={ui.genderPie} viewBox="0 0 180 180" role="img" aria-label={summary}>
        {total === 0 ? (
          <circle cx="90" cy="90" r="78" fill="#f4efe4" />
        ) : (
          paths.map((slice) =>
            slice.full ? (
              <circle key={slice.label} cx="90" cy="90" r="78" fill={slice.color} />
            ) : (
              <path
                key={slice.label}
                d={piePath(90, 90, 78, slice.start, slice.end)}
                fill={slice.color}
              />
            ),
          )
        )}
      </svg>
      <div>
        <h2 className={titleClass}>Jenis kelamin</h2>
        <p className={ui.genderCount}>{total ? `${total} klien` : "Belum ada klien"}</p>
        <ul className={ui.genderLegend}>
          {slices.map((slice) => {
            const percent = total ? Math.round((slice.total / total) * 100) : 0;
            return (
              <li key={slice.label} className={ui.genderItem}>
                <span className={ui.genderSwatch} style={{ background: slice.color }} />
                <span>{slice.label}</span>
                <strong className={valueClass}>
                  {slice.total}
                  <small className={ui.genderPercent}>{percent}%</small>
                </strong>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
