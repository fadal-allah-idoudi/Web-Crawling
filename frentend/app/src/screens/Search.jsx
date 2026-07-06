import axios from "axios";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { clearResults, runCrawl, runCrawlDetails } from "../store/store";
const COLUMNS = ["business_name", "category", "full_address", "ville", "phone", "email", "website", "facebook", "instagram", "rating", "userRatingCount"];
import { CAT_STYLE, S } from "../styles/themes";

const LABELS = {
  business_name: "Name", category: "Category", full_address: "Address",
  ville: "City", phone: "Phone", email: "Email",
  website: "Website", facebook: "Facebook", instagram: "Instagram", rating: "rating",
  userRatingCount: "user Rating Count"
};



function Badge({ cat }) {
  const s = CAT_STYLE[cat] || { bg: "#1e2535", color: "#94a3b8" };
  return <span style={{ background: s.bg, color: s.color, padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>{cat}</span>;
}

function CopyBtn({ value }) {
  const [ok, setOk] = useState(false);
  if (!value) return null;
  return (
    <button onClick={() => { navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 1200); }}
      style={{ marginLeft: 6, padding: "1px 5px", fontSize: 10, border: `1px solid ${ok ? "#34d399" : "#1a2035"}`, color: ok ? "#34d399" : "#475569", background: "none", borderRadius: 3, cursor: "pointer" }}>
      {ok ? "✓" : "copy"}
    </button>
  );
}

function Cell({ col, val }) {
  if (!val) return <span style={{ color: "#1e2535" }}>—</span>;
  if (col === "category") return <Badge cat={val} />;
  if (col === "website") {
    try {
      return <a href={val} target="_blank" rel="noreferrer" style={{ color: "#4a7cf8", fontSize: 12 }}>{new URL(val).hostname.replace("www.", "")} ↗</a>;
    } catch {
      return <span style={{ color: "#94a3b8", fontSize: 12 }}>{val}</span>;
    }
  }
  if (col === "facebook") return <a href={val} target="_blank" rel="noreferrer" style={{ color: "#4a7cf8", fontSize: 12 }}>fb ↗</a>;
  if (col === "instagram") return <a href={val} target="_blank" rel="noreferrer" style={{ color: "#c084fc", fontSize: 12 }}>ig ↗</a>;
  if (col === "phone" || col === "email") return <span style={{ display: "flex", alignItems: "center" }}>{val}<CopyBtn value={val} /></span>;
  if (col === "business_name") return <strong style={{ color: "#e2e8f0" }}>{val}</strong>;
  return <span style={{ color: "#94a3b8" }}>{val}</span>;
}

export default function Search({ onNavigate }) {
  const dispatch = useDispatch();
  const data = useSelector(s => s.search.results);
  const crawlStatus = useSelector(s => s.search.status);
  const [city, setCity] = useState("");
  const [category, setCategory] = useState("all");
  const [saving, setSaving] = useState(false);
  console.log('==============data======================');
  console.log(data);
  console.log('================data====================');
  // status message
  const status =
    crawlStatus === "loading" ? "Crawling… you can navigate away." :
      crawlStatus === "done" ? `Found ${data.length} results.` :
        crawlStatus === "error" ? "Error during crawl." : "";

  function startCrawl() {
    if (!city.trim()) {
      alert("Please enter a city.");
      return;
    }

    dispatch(runCrawl({
      city: city.trim(),
     category
    }));
  }

  function clearData() {
    dispatch(clearResults());
  }

  async function saveData() {
    setSaving(true);
    try {
      const res = await axios.post("http://localhost:3001/ai/save", { results: data });
      // setStatus handled by crawlStatus now, so just alert
      alert(`Saved ${res.data.saved} records.`);
    } catch (err) {
      alert("Save error: " + err.message);
    }
    setSaving(false);
  }
  async function openAgent() {
    await axios.post("http://localhost:3001/ai/start-agent");
    window.open("http://localhost:7860", "_blank");
  }

  // button:
async function moreDetails() {

  dispatch(runCrawlDetails({ results: data }));
}
  return (
    <div style={S.page}>
      <div style={S.header}>
        <span style={{ fontSize: 13, fontWeight: 800, color: "#fff" }}>ELITE TECH <span style={{ color: "#4a7cf8" }}>·</span> Crawler</span>
        <div style={S.nav}>
          <button style={S.navBtn(true)}>Search</button>
          <button style={S.navBtn(false)} onClick={() => onNavigate("dashboard")}>Dashboard</button>
          <button
            style={S.btn("#a78bfa", false)}
            onClick={openAgent}
          >
            🤖 Ask Agent
          </button>
        </div>
      </div>

      <div style={S.body}>
        <div style={S.toolbar}>
          <button style={S.btn("#4a7cf8", crawlStatus === "loading")}
            onClick={startCrawl} disabled={crawlStatus === "loading"}>
            {crawlStatus === "loading" ? "Running…" : "▶ Run Crawler"}
          </button>
          <input
            style={S.input}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
          />

          <select
            style={S.select}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="all">All</option>
            <option value="restaurants">Restaurants</option>
            <option value="hotels">Hotels</option>
            <option value="magazins">Magazins</option>
            <option value="deliveries">Deliveries</option>
            <option value="schools">Schools</option>
          </select>
          {data.length > 0 && (
            <>
              <button style={S.btn("#34d399", saving)} onClick={saveData} disabled={saving}>
                {saving ? "Saving…" : "✓ Save Data"}
              </button>
              <button style={S.btn("#f8754a", crawlStatus === "loading")} onClick={clearData} disabled={crawlStatus === "loading"}>
                clear data
              </button>
              
              <button style={S.btn("#4acff8", crawlStatus === "loading")} onClick={moreDetails} disabled={crawlStatus === "loading"}>
               {crawlStatus === "loading" ? "Running…" : "more  details"}
              </button>
            </>
          )}
          {status && <span style={S.status}>{status}</span>}

        </div>

        {data.length > 0 && (
          <div style={S.wrap}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>{COLUMNS.map(c => <th key={c} style={S.th}>{LABELS[c]}</th>)}</tr>
              </thead>
              <tbody>
                {data.map((row, i) => (
                  <tr key={i} onMouseEnter={e => e.currentTarget.style.background = "#0c1120"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                    {COLUMNS.map(c => <td key={c} style={S.td}><Cell col={c} val={row?.[c]} /></td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}