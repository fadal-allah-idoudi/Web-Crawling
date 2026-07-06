import axios from "axios";
import { useState, useEffect } from "react";
const COLUMNS = ["business_name", "category", "full_address", "ville", "phone", "email", "website", "facebook", "instagram", "ALCOHOL","rating", "userRatingCount"];

import { CAT_STYLE as CATEGORY_STYLE, S } from "../styles/themes"

function Badge({ category }) {
  const s = CATEGORY_STYLE[category] || { bg: "#1e2535", color: "#94a3b8", label: category };
  return (
    <span style={{
      background: s.bg, color: s.color,
      padding: "2px 9px", borderRadius: 4,
      fontSize: 11, fontWeight: 700, letterSpacing: ".05em",
      whiteSpace: "nowrap", textTransform: "uppercase",
    }}>
      {s.label}
    </span>
  );
}

function CopyBtn({ value }) {
  const [copied, setCopied] = useState(false);
  if (!value) return null;
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1200); }}
      style={{
        marginLeft: 6, padding: "1px 6px", fontSize: 10,
        border: copied ? "1px solid #34d399" : "1px solid #1e2535",
        color: copied ? "#34d399" : "#475569",
        background: "none", borderRadius: 3, cursor: "pointer",
        transition: "all .15s",
      }}
    >{copied ? "✓" : "copy"}</button>
  );
}

function Cell({ col, value }) {
  const empty = value === null || value === undefined || value === "";
  if (empty) return <span style={{ color: "#1e2535", fontStyle: "italic" }}>—</span>;

  if (col === "category") return <Badge category={value} />;

  if (col === "website") {
    try {
      const host = new URL(value).hostname.replace("www.", "");
      return <a href={value} target="_blank" rel="noreferrer" style={{ color: "#4a7cf8", fontSize: 12 }}>{host} ↗</a>;
    } catch { return <span style={{ color: "#64748b", fontSize: 12 }}>{value}</span>; }
  }

  if (col === "facebook") return <a href={value} target="_blank" rel="noreferrer" style={{ color: "#4a7cf8", fontSize: 12 }}>fb ↗</a>;
  if (col === "instagram") return <a href={value} target="_blank" rel="noreferrer" style={{ color: "#c084fc", fontSize: 12 }}>ig ↗</a>;

  if (col === "phone" || col === "email") return <span style={{ display: "flex", alignItems: "center" }}>{value}<CopyBtn value={value} /></span>;

  if (col === "business_name") return <strong style={{ color: "#e2e8f0" }}>{value}</strong>;

  return <span style={{ color: "#94a3b8" }}>{value}</span>;
}

const LABELS = {
  business_name: "Name", category: "Category", full_address: "Address",
  ville: "City", phone: "Phone", email: "Email",
  website: "Website", facebook: "Facebook", instagram: "Instagram",
  ALCOHOL: "Alcohol",rating:"rating", userRatingCount:"user Rating Count"
};
export default function Dashboard({ onNavigate }) {
  const [restaurants, setRestaurants] = useState([]);
  const [schools, setSchools] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [magazins, setMagazins] = useState([]);
  const [data, setData] = useState([]);

  // ── filters ──
  const [search, setSearch] = useState("");
  const [catFilter, setCat] = useState("");
  const [villeFilter, setVille] = useState("");
  const [sortCol, setSortCol] = useState("");
  const [sortDir, setSortDir] = useState(1);

  async function fetchData() {
    try {
      const [resR, resS, resH, resD, resM] = await Promise.all([
        axios.get("http://localhost:3001/restaurant/all"),
        axios.get("http://localhost:3001/school/all"),
        axios.get("http://localhost:3001/hotel/all"),
        axios.get("http://localhost:3001/delivery/all"),
        axios.get("http://localhost:3001/magazin/all"),
      ]);
      setRestaurants(resR.data.data);
      setSchools(resS.data.data);
      setHotels(resH.data.data);
      setDeliveries(resD.data.data);
      setMagazins(resM.data.data);
      setData([
        ...(resR.data.data || []),
        ...(resS.data.data || []),
        ...(resH.data.data || []),
        ...(resD.data.data || []),
        ...(resM.data.data || []),
      ]);
    } catch (err) { console.log(err); }
  }

  useEffect(() => { fetchData(); }, []);

  // ── derived ──
  const villes = [...new Set(data.map(r => r.ville).filter(Boolean))].sort();

  let filtered = data.filter(row => {
    const txt = [row.business_name, row.full_address, row.email, row.phone, row.ville].join(" ").toLowerCase();
    return (!search || txt.includes(search.toLowerCase()))
      && (!catFilter || row.category === catFilter)
      && (!villeFilter || row.ville === villeFilter);
  });

  if (sortCol) {
    filtered = [...filtered].sort((a, b) =>
      String(a[sortCol] ?? "").localeCompare(String(b[sortCol] ?? "")) * sortDir
    );
  }

  function toggleSort(col) {
    if (sortCol === col) setSortDir(d => -d);
    else { setSortCol(col); setSortDir(1); }
  }
  async function openAgent() {
    await axios.post("http://localhost:3001/ai/start-agent");
    window.open("http://localhost:7860", "_blank");
  }
  const statColor = "#4a7cf8";

  return (
    <div style={{ minHeight: "100vh", background: "#080b14", color: "#c9d1e0", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      <div style={{ background: "#0c1120", borderBottom: "1px solid #1a2035", padding: "14px 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span>ELITE TECH · Lead Intelligence</span>
        <div style={{ display: "flex", gap: 4 }}>
          <button style={S.navBtn(false)} onClick={() => onNavigate("search")} >Search</button>
          <button style={S.navBtn(true)} onClick={() => onNavigate("dashboard")}>Dashboard</button>
          <button
            style={S.btn("#a78bfa", false)}
            onClick={openAgent}
          >
            🤖 Ask Agent
          </button>
        </div>
      </div>
      {/* ── header ── */}
      <div style={{ background: "#0c1120", borderBottom: "1px solid #1a2035", padding: "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <span style={{ fontSize: 13, fontWeight: 800, color: "#fff", letterSpacing: ".04em" }}>
            ELITE TECH <span style={{ color: statColor }}>·</span> Lead Intelligence
          </span>
        </div>
        <button onClick={fetchData} style={{ background: "#0f1a30", border: "1px solid #1a2035", color: "#4a7cf8", borderRadius: 6, padding: "6px 14px", fontSize: 12, cursor: "pointer" }}>
          ↻ Refresh
        </button>
      </div>

      {/* ── stat cards ── */}
      <div style={{ display: "flex", borderBottom: "1px solid #1a2035", background: "#0c1120" }}>
        {[
          { n: data.length, l: "Total" },
          { n: data.filter(r => r.phone).length, l: "With phone" },
          { n: data.filter(r => r.email).length, l: "With email" },
          { n: restaurants.length, l: "Restaurants", c: "#60a5fa" },
          { n: hotels.length, l: "Hotels", c: "#a78bfa" },
          { n: schools.length, l: "Schools", c: "#34d399" },
          { n: deliveries.length, l: "Deliveries", c: "#f87171" },
          { n: magazins.length, l: "Magazins", c: "#fbbf24" },
        ].map((s, i) => (
          <div key={i} style={{ flex: 1, padding: "14px 20px", borderRight: "1px solid #1a2035" }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: s.c || "#fff", lineHeight: 1 }}>{s.n}</div>
            <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: ".07em", marginTop: 3 }}>{s.l}</div>
          </div>
        ))}
      </div>

      {/* ── toolbar ── */}
      <div style={{ display: "flex", gap: 10, padding: "12px 32px", borderBottom: "1px solid #1a2035", background: "#080b14", flexWrap: "wrap" }}>
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search name, city, email, phone…"
          style={{ background: "#0c1120", border: "1px solid #1a2035", color: "#c9d1e0", borderRadius: 6, padding: "7px 12px", fontSize: 13, outline: "none", width: 260 }}
        />
        <select value={catFilter} onChange={e => setCat(e.target.value)}
          style={{ background: "#0c1120", border: "1px solid #1a2035", color: "#c9d1e0", borderRadius: 6, padding: "7px 12px", fontSize: 13, outline: "none" }}>
          <option value="">All categories</option>
          {Object.entries(CATEGORY_STYLE).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
        <select value={villeFilter} onChange={e => setVille(e.target.value)}
          style={{ background: "#0c1120", border: "1px solid #1a2035", color: "#c9d1e0", borderRadius: 6, padding: "7px 12px", fontSize: 13, outline: "none" }}>
          <option value="">All cities</option>
          {villes.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
        {(search || catFilter || villeFilter) && (
          <button onClick={() => { setSearch(""); setCat(""); setVille(""); }}
            style={{ background: "none", border: "1px solid #1a2035", color: "#f87171", borderRadius: 6, padding: "7px 12px", fontSize: 12, cursor: "pointer" }}>
            ✕ Clear
          </button>
        )}
        <span style={{ marginLeft: "auto", fontSize: 12, color: "#475569", alignSelf: "center" }}>
          {filtered.length} of {data.length} leads
        </span>
      </div>

      {/* ── table ── */}
      <div style={{ overflowX: "auto", padding: "0 32px 48px" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 16, fontSize: 13 }}>
          <thead>
            <tr>
              {COLUMNS.map(col => (
                <th key={col} onClick={() => toggleSort(col)}
                  style={{
                    textAlign: "left", padding: "9px 14px",
                    fontSize: 10, textTransform: "uppercase", letterSpacing: ".07em",
                    color: sortCol === col ? "#4a7cf8" : "#334155",
                    borderBottom: "1px solid #1a2035",
                    whiteSpace: "nowrap", cursor: "pointer", userSelect: "none",
                    transition: "color .15s",
                  }}>
                  {LABELS[col]} {sortCol === col ? (sortDir === 1 ? "↑" : "↓") : "↕"}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={COLUMNS.length} style={{ textAlign: "center", padding: 60, color: "#1e2535" }}>No results</td></tr>
            ) : filtered.map((row, i) => (
              <tr key={i} style={{ borderBottom: "1px solid #0f1420", transition: "background .1s" }}
                onMouseEnter={e => e.currentTarget.style.background = "#0c1120"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                {COLUMNS.map(col => (
                  <td key={col} style={{ padding: "11px 14px", verticalAlign: "middle", maxWidth: 200 }}>
                    <Cell col={col} value={row[col]} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}