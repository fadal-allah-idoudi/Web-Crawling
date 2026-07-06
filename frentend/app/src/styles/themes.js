export const CAT_STYLE = {
  restaurants: { bg: "#0f2340", color: "#60a5fa", label: "Restaurant" },
  hotels:      { bg: "#1e1040", color: "#a78bfa", label: "Hotel" },
  schools:     { bg: "#0a2318", color: "#34d399", label: "School" },
  magazins:    { bg: "#271a05", color: "#fbbf24", label: "Magazin" },
  deliveries:  { bg: "#290f0f", color: "#f87171", label: "Delivery" },
};

export const S = {
  page: {
    minHeight: "100vh",
    background: "#080b14",
    color: "#c9d1e0",
    fontFamily: "'Segoe UI', system-ui, sans-serif"
  },
  header: {
    background: "#0c1120",
    borderBottom: "1px solid #1a2035",
    padding: "14px 32px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between"
  },
  nav: { display: "flex", gap: 4 },
  navBtn: (active) => ({
    padding: "6px 16px",
    borderRadius: 6,
    border: "none",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 600,
    background: active ? "#4a7cf8" : "transparent",
    color: active ? "#fff" : "#475569",
    transition: "all .15s"
  }),
  body: { padding: "28px 32px" },
  toolbar: {
    display: "flex",
    gap: 10,
    marginBottom: 20,
    alignItems: "center",
    flexWrap: "wrap",
  },

  btn: (color = "#4a7cf8", disabled = false) => ({
    padding: "8px 20px",
    borderRadius: 6,
    border: "none",
    cursor: disabled ? "not-allowed" : "pointer",
    fontSize: 13,
    fontWeight: 600,
    background: disabled ? "#1a2035" : color,
    color: disabled ? "#334155" : "#fff",
    transition: "all .15s"
  }),

  // NEW
  input: {
    padding: "8px 12px",
    borderRadius: 6,
    border: "1px solid #1a2035",
    background: "#0c1120",
    color: "#e2e8f0",
    fontSize: 13,
    outline: "none",
    minWidth: 180,
  },

  // NEW
  select: {
    padding: "8px 12px",
    borderRadius: 6,
    border: "1px solid #1a2035",
    background: "#0c1120",
    color: "#e2e8f0",
    fontSize: 13,
    cursor: "pointer",
    outline: "none",
    minWidth: 160,
  },

  status: { fontSize: 12, color: "#475569" },
  wrap: { overflowX: "auto" },
  th: {
    textAlign: "left",
    padding: "9px 14px",
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: ".07em",
    color: "#334155",
    borderBottom: "1px solid #1a2035",
    whiteSpace: "nowrap"
  },
  td: {
    padding: "10px 14px",
    verticalAlign: "middle",
    borderBottom: "1px solid #0f1420",
    fontSize: 13
  },
};