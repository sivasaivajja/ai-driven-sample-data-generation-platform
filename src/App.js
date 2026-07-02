import React, { useState, useCallback, useRef } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import {
  Upload, Settings, Plus, Loader, Database, LayoutDashboard,
  MessageSquare, BarChart2, BookOpen, Sparkles, ChevronRight,
  Download, RefreshCw, X, Eye, Key, Filter,
} from "lucide-react";
import { analyzeDataset, computeKPIs, formatLabel, formatKPIValue } from "./utils/dataAnalysis";
import { generateDashboardConfig, buildChartData, generateNextBestChart, generateInsights } from "./utils/dashboardGenerator";
import KPICard from "./components/KPICard";
import SmartChart from "./components/SmartChart";
import AIAssistant from "./components/AIAssistant";
import InsightsPanel from "./components/InsightsPanel";
import DatasetGenerator from "./components/DatasetGenerator";
import ChartEditModal from "./components/ChartEditModal";
 
// ─── Dashboard Themes ──────────────────────────────────────
const DASHBOARD_THEMES = {
  dark:      { id: "dark",      label: "Dark",      bg: "#0a0a1a", surface: "#12122a", surfaceAlt: "#1a1a35", border: "rgba(255,255,255,0.08)",   text: "#f0f4ff", textMuted: "#7888a8", accent: "#c88cff", accentAlt: "#78c8ff", chartColors: ["#c88cff","#78c8ff","#ff8cbc","#8cffbc","#ffbc8c","#bc8cff"], gridLine: "rgba(255,255,255,0.05)",   cardShadow: "0 8px 32px rgba(0,0,0,0.4)",  dark: true  },
  midnight:  { id: "midnight",  label: "Midnight",  bg: "#030712", surface: "#111827", surfaceAlt: "#1f2937", border: "rgba(255,255,255,0.07)",   text: "#f9fafb", textMuted: "#6b7280", accent: "#3b82f6", accentAlt: "#60a5fa", chartColors: ["#3b82f6","#8b5cf6","#06b6d4","#10b981","#f59e0b","#ef4444"], gridLine: "rgba(255,255,255,0.04)",   cardShadow: "0 8px 32px rgba(0,0,0,0.5)",  dark: true  },
  slate:     { id: "slate",     label: "Slate",     bg: "#0f172a", surface: "#1e293b", surfaceAlt: "#263348", border: "rgba(148,163,184,0.12)",  text: "#f1f5f9", textMuted: "#64748b", accent: "#64748b", accentAlt: "#94a3b8", chartColors: ["#94a3b8","#7dd3fc","#86efac","#fda4af","#fcd34d","#c4b5fd"], gridLine: "rgba(148,163,184,0.06)", cardShadow: "0 8px 32px rgba(0,0,0,0.35)", dark: true  },
  charcoal:  { id: "charcoal",  label: "Charcoal",  bg: "#111111", surface: "#1c1c1c", surfaceAlt: "#252525", border: "rgba(255,255,255,0.06)",   text: "#e8e8e8", textMuted: "#666666", accent: "#aaaaaa", accentAlt: "#cccccc", chartColors: ["#aaaaaa","#cccccc","#888888","#666666","#eeeeee","#444444"], gridLine: "rgba(255,255,255,0.04)",   cardShadow: "0 8px 24px rgba(0,0,0,0.5)",  dark: true  },
  navy:      { id: "navy",      label: "Navy",      bg: "#020a1a", surface: "#0a1628", surfaceAlt: "#0f2040", border: "rgba(37,99,235,0.2)",     text: "#e0eaff", textMuted: "#4a6fa5", accent: "#2563eb", accentAlt: "#60a5fa", chartColors: ["#2563eb","#0ea5e9","#6366f1","#8b5cf6","#06b6d4","#3b82f6"], gridLine: "rgba(37,99,235,0.08)",    cardShadow: "0 8px 32px rgba(2,10,26,0.6)",  dark: true  },
  forest:    { id: "forest",    label: "Forest",    bg: "#0a110a", surface: "#112211", surfaceAlt: "#172e17", border: "rgba(34,197,94,0.12)",    text: "#dcfce7", textMuted: "#4a7c59", accent: "#22c55e", accentAlt: "#86efac", chartColors: ["#22c55e","#86efac","#16a34a","#4ade80","#15803d","#bbf7d0"], gridLine: "rgba(34,197,94,0.06)",    cardShadow: "0 8px 32px rgba(10,17,10,0.6)", dark: true  },
  corporate: { id: "corporate", label: "Corporate", bg: "#0d1117", surface: "#161b22", surfaceAlt: "#21262d", border: "rgba(88,166,255,0.15)",   text: "#e6edf3", textMuted: "#484f58", accent: "#58a6ff", accentAlt: "#79c0ff", chartColors: ["#58a6ff","#3fb950","#d29922","#f85149","#bc8cff","#79c0ff"], gridLine: "rgba(88,166,255,0.06)",   cardShadow: "0 8px 24px rgba(1,4,9,0.5)",   dark: true  },
  light:     { id: "light",     label: "Light",     bg: "#f8f9fa", surface: "#ffffff", surfaceAlt: "#f1f3f5", border: "rgba(0,0,0,0.08)",        text: "#1a1a2e", textMuted: "#6c757d", accent: "#6366f1", accentAlt: "#818cf8", chartColors: ["#6366f1","#8b5cf6","#ec4899","#14b8a6","#f59e0b","#ef4444"], gridLine: "rgba(0,0,0,0.05)",        cardShadow: "0 2px 12px rgba(0,0,0,0.06)",  dark: false },
  paper:     { id: "paper",     label: "Paper",     bg: "#faf7f0", surface: "#ffffff", surfaceAlt: "#f5f0e8", border: "rgba(146,64,14,0.1)",     text: "#1c1917", textMuted: "#78716c", accent: "#92400e", accentAlt: "#b45309", chartColors: ["#92400e","#b45309","#d97706","#78716c","#44403c","#a8a29e"], gridLine: "rgba(146,64,14,0.06)",    cardShadow: "0 2px 12px rgba(0,0,0,0.05)",  dark: false },
};
 
// ─── Theme Picker Component ────────────────────────────────
function ThemePicker({ currentThemeId, onChange }) {
  const [open, setOpen] = useState(false);
  const active = DASHBOARD_THEMES[currentThemeId] || DASHBOARD_THEMES.dark;
 
  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => setOpen(o => !o)}
        title="Change dashboard theme"
        style={{
          display: "flex", alignItems: "center", gap: 7,
          background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 10, padding: "6px 12px", cursor: "pointer",
          fontFamily: "'Syne', sans-serif", fontSize: 12, fontWeight: 600, color: "#c0c8e0",
          transition: "all 0.15s",
        }}
        onMouseEnter={e => e.currentTarget.style.background = "rgba(200,140,255,0.1)"}
        onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"}
      >
        <span style={{
          width: 13, height: 13, borderRadius: "50%", flexShrink: 0,
          background: `linear-gradient(135deg, ${active.surface}, ${active.accent})`,
          border: "1px solid rgba(255,255,255,0.2)",
        }} />
        {active.label}
        <svg width="9" height="9" viewBox="0 0 10 10" style={{ opacity: 0.5, transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>
          <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </svg>
      </button>
 
      {open && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 998 }} onClick={() => setOpen(false)} />
          <div style={{
            position: "absolute", top: "calc(100% + 8px)", right: 0,
            background: "#0f0f1e", border: "1px solid rgba(255,255,255,0.09)",
            borderRadius: 16, padding: 14, zIndex: 999,
            boxShadow: "0 24px 60px rgba(0,0,0,0.6)", width: 252,
          }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: "#506080", fontFamily: "'Syne', sans-serif", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10 }}>
              Dashboard Theme
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
              {Object.values(DASHBOARD_THEMES).map(t => (
                <button
                  key={t.id}
                  onClick={() => { onChange(t.id); setOpen(false); }}
                  style={{
                    background: t.bg, border: `2px solid ${currentThemeId === t.id ? "#c88cff" : "rgba(255,255,255,0.07)"}`,
                    borderRadius: 10, padding: "8px 6px", cursor: "pointer", transition: "border-color 0.15s",
                  }}
                  onMouseEnter={e => { if (currentThemeId !== t.id) e.currentTarget.style.borderColor = "rgba(200,140,255,0.4)"; }}
                  onMouseLeave={e => { if (currentThemeId !== t.id) e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)"; }}
                >
                  <div style={{ height: 20, borderRadius: 5, marginBottom: 5, background: `linear-gradient(135deg, ${t.surface} 0%, ${t.accent}99 100%)` }} />
                  <div style={{ display: "flex", gap: 2, justifyContent: "center", marginBottom: 5 }}>
                    {t.chartColors.slice(0, 4).map((c, i) => (
                      <span key={i} style={{ width: 5, height: 5, borderRadius: "50%", background: c }} />
                    ))}
                  </div>
                  <div style={{ fontSize: 9, fontWeight: 700, fontFamily: "'Syne', sans-serif", color: t.dark ? "#c0c8e0" : "#333", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    {t.label}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
 
// ─── Settings Modal ────────────────────────────────────────
function SettingsModal({ onClose }) {
  const [key, setKey] = useState(localStorage.getItem("groq_api_key") || "");
  const save = () => { localStorage.setItem("groq_api_key", key.trim()); onClose(); };
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2000 }}>
      <div style={{ background: "#13131f", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "20px", width: "480px", maxWidth: "90vw", overflow: "hidden" }}>
        <div style={{ padding: "20px 24px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", justifyContent: "space-between" }}>
          <div style={{ fontSize: "16px", fontWeight: 700, color: "#f0f4ff", fontFamily: "'Syne', sans-serif" }}>Settings</div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#607090" }}><X size={18} /></button>
        </div>
        <div style={{ padding: "24px" }}>
          <div style={{ marginBottom: "20px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: 600, color: "#a0a8c0", fontFamily: "'Syne', sans-serif", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "10px" }}>
              <Key size={13} /> Groq API Key
            </label>
            <input
              type="password" value={key} onChange={e => setKey(e.target.value)} placeholder="gsk_..."
              style={{ width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "10px", padding: "12px", color: "#e0e8ff", fontSize: "14px", fontFamily: "'DM Sans', sans-serif", outline: "none", boxSizing: "border-box" }}
            />
            <div style={{ fontSize: "12px", color: "#607090", marginTop: "8px", fontFamily: "'DM Sans', sans-serif" }}>
              Get your free API key at <a href="https://console.groq.com" target="_blank" rel="noreferrer" style={{ color: "#63ffb4" }}>console.groq.com</a>. Stored locally in your browser.
            </div>
          </div>
          <button onClick={save} style={{ width: "100%", padding: "12px", background: "linear-gradient(135deg, #63ffb4, #78c8ff)", border: "none", borderRadius: "10px", color: "#0a0a0f", fontSize: "14px", fontWeight: 700, fontFamily: "'Syne', sans-serif", cursor: "pointer" }}>
            Save Key
          </button>
        </div>
      </div>
    </div>
  );
}
 
// ─── Upload Zone ──────────────────────────────────────────
function UploadZone({ onData }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef();
 
  const handleFile = (file) => {
    if (!file) return;
    const name = file.name.toLowerCase();
    if (name.endsWith(".csv")) {
      Papa.parse(file, { header: true, skipEmptyLines: true, complete: r => onData(r.data, file.name) });
    } else if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
      const reader = new FileReader();
      reader.onload = e => {
        const wb = XLSX.read(e.target.result, { type: "binary" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        onData(XLSX.utils.sheet_to_json(ws), file.name);
      };
      reader.readAsBinaryString(file);
    }
  };
 
  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
      onClick={() => inputRef.current.click()}
      style={{
        border: `2px dashed ${dragging ? "rgba(99,255,180,0.6)" : "rgba(255,255,255,0.12)"}`,
        borderRadius: "20px", padding: "60px 40px", textAlign: "center", cursor: "pointer",
        background: dragging ? "rgba(99,255,180,0.04)" : "rgba(255,255,255,0.02)", transition: "all 0.2s",
      }}
    >
      <input ref={inputRef} type="file" accept=".csv,.xlsx,.xls" onChange={e => handleFile(e.target.files[0])} style={{ display: "none" }} />
      <div style={{ width: "56px", height: "56px", borderRadius: "16px", background: "rgba(99,255,180,0.1)", border: "1px solid rgba(99,255,180,0.25)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
        <Upload size={24} color="#63ffb4" />
      </div>
      <div style={{ fontSize: "18px", fontWeight: 700, color: "#f0f4ff", fontFamily: "'Syne', sans-serif", marginBottom: "8px" }}>Drop your CSV or Excel file</div>
      <div style={{ fontSize: "14px", color: "#607090", fontFamily: "'DM Sans', sans-serif" }}>or click to browse • Intelligent analysis with AI-powered insights</div>
    </div>
  );
}
 
// ─── Slicer Component ───────────────────────────────────────
function SlicerPanel({ analysis, filters, onFilterChange, theme }) {
  if (!analysis?.slicers?.length && !analysis?.categoryCols?.length) return null;
  const slicerCols = analysis?.slicers?.length > 0 ? analysis.slicers.slice(0, 5) : analysis.categoryCols.slice(0, 5);
 
  return (
    <div style={{
      background: theme.surfaceAlt, border: `1px solid ${theme.border}`,
      borderRadius: "14px", padding: "16px 20px", marginBottom: "20px",
      display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "6px", color: theme.textMuted, fontSize: "11px", fontFamily: "'Syne', sans-serif", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>
        <Filter size={12} /> Filters
      </div>
      {slicerCols.map(col => {
        const info = analysis.columnAnalysis[col];
        if (!info || !info.sample) return null;
        const val = filters[col] || "All";
        return (
          <div key={col} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <div style={{ fontSize: "10px", color: theme.textMuted, fontFamily: "'Syne', sans-serif", fontWeight: 600 }}>{formatLabel(col)}</div>
            <select
              value={val} onChange={e => onFilterChange(col, e.target.value)}
              style={{ background: theme.surface, border: `1px solid ${theme.border}`, borderRadius: "8px", padding: "5px 10px", color: theme.text, fontSize: "12px", fontFamily: "'DM Sans', sans-serif", cursor: "pointer", minWidth: "120px" }}
            >
              <option value="All">All</option>
              {info.sample.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
        );
      })}
      {Object.keys(filters).some(k => filters[k] !== "All") && (
        <button onClick={() => onFilterChange("__clear__")} style={{ background: "rgba(255,120,120,0.1)", border: "1px solid rgba(255,120,120,0.25)", borderRadius: "8px", padding: "5px 12px", color: "#ff7878", fontSize: "11px", fontFamily: "'Syne', sans-serif", cursor: "pointer", fontWeight: 600 }}>
          Clear All
        </button>
      )}
    </div>
  );
}
 
// ─── Main App ─────────────────────────────────────────────
export default function App() {
  const [view, setView] = useState("home");
  const [rawData, setRawData] = useState(null);
  const [datasetName, setDatasetName] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [dashboardConfig, setDashboardConfig] = useState(null);
  const [insights, setInsights] = useState(null);
  const [kpis, setKpis] = useState([]);
  const [charts, setCharts] = useState([]);
  const [chartData, setChartData] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [editingChart, setEditingChart] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [rightPanel, setRightPanel] = useState("insights");
  const [filters, setFilters] = useState({});
  const [addingChart, setAddingChart] = useState(false);
 
  // ── Theme state ──
  const [themeId, setThemeId] = useState("dark");
  const theme = DASHBOARD_THEMES[themeId] || DASHBOARD_THEMES.dark;
 
  const applyFilters = useCallback((data, fs) => {
    return data.filter(row => Object.entries(fs).every(([col, val]) => val === "All" || String(row[col]) === val));
  }, []);
 
  const rebuildChartData = useCallback((chartList, analysisObj, fs = {}) => {
    const filtered = Object.keys(fs).some(k => fs[k] !== "All") ? applyFilters(analysisObj.data, fs) : analysisObj.data;
    const filteredAnalysis = { ...analysisObj, data: filtered };
    const newChartData = {};
    chartList.forEach(c => { newChartData[c.id] = buildChartData(c, filteredAnalysis); });
    return newChartData;
  }, [applyFilters]);
 
  const handleFilterChange = (col, val) => {
    if (col === "__clear__") {
      setFilters({});
      if (analysis) setChartData(rebuildChartData(charts, analysis, {}));
      return;
    }
    const newFilters = { ...filters, [col]: val };
    setFilters(newFilters);
    if (analysis) setChartData(rebuildChartData(charts, analysis, newFilters));
  };
 
  const processData = async (data, name) => {
    if (!data || data.length === 0) return;
    setRawData(data);
    setDatasetName(name || "Dataset");
    setLoading(true);
    setLoadingMsg("Analyzing dataset structure...");
    setFilters({});
 
    try {
      const analyzed = analyzeDataset(data);
      setAnalysis(analyzed);
      const computedKPIs = computeKPIs(analyzed);
      setKpis(computedKPIs);
 
      setLoadingMsg("Generating executive dashboard with Groq...");
      const config = await generateDashboardConfig(analyzed);
      setDashboardConfig(config);
 
      const chartList = config.charts || [];
      setCharts(chartList);
      const cd = {};
      chartList.forEach(c => { cd[c.id] = buildChartData(c, analyzed); });
      setChartData(cd);
 
      setLoadingMsg("Generating AI insights and recommendations...");
      const ins = await generateInsights(analyzed, config);
      setInsights(ins);
 
      analyzed.slicers = config.slicers || analyzed.categoryCols.slice(0, 4);
      setView("dashboard");
    } catch (e) {
      console.error(e);
      alert("Error: " + e.message);
    } finally {
      setLoading(false);
      setLoadingMsg("");
    }
  };
 
  const handleAddChart = async () => {
    if (!analysis || addingChart) return;
    setAddingChart(true);
    try {
      const newChart = await generateNextBestChart(analysis, charts);
      if (newChart) {
        newChart.id = `chart_${Date.now()}`;
        const newCharts = [...charts, newChart];
        setCharts(newCharts);
        setChartData(prev => ({ ...prev, [newChart.id]: buildChartData(newChart, analysis) }));
      }
    } catch (e) { console.error(e); }
    finally { setAddingChart(false); }
  };
 
  const handleChartEdit = (chart) => setEditingChart(chart);
  const handleChartSave = (updated) => {
    const newCharts = charts.map(c => c.id === updated.id ? updated : c);
    setCharts(newCharts);
    setChartData(prev => ({ ...prev, [updated.id]: buildChartData(updated, analysis) }));
    setEditingChart(null);
  };
  const handleDeleteChart = (chartId) => {
    setCharts(prev => prev.filter(c => c.id !== chartId));
    setChartData(prev => { const n = { ...prev }; delete n[chartId]; return n; });
  };
 
  const exportCSV = () => {
    if (!rawData) return;
    const headers = Object.keys(rawData[0]).join(",");
    const rows = rawData.map(r => Object.values(r).map(v => `"${v}"`).join(","));
    const blob = new Blob([[headers, ...rows].join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${datasetName}.csv`; a.click();
  };
 
  const NAV = [
    { id: "dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { id: "generate",  icon: Database,         label: "Generate Data" },
  ];
 
  // CSS variables injected on the root so everything inside inherits them
  const themeVars = {
    "--db-bg":          theme.bg,
    "--db-surface":     theme.surface,
    "--db-surface-alt": theme.surfaceAlt,
    "--db-border":      theme.border,
    "--db-text":        theme.text,
    "--db-text-muted":  theme.textMuted,
    "--db-accent":      theme.accent,
    "--db-accent-alt":  theme.accentAlt,
    "--db-grid":        theme.gridLine,
    "--db-shadow":      theme.cardShadow,
    "--db-chart-1":     theme.chartColors[0],
    "--db-chart-2":     theme.chartColors[1],
    "--db-chart-3":     theme.chartColors[2],
    "--db-chart-4":     theme.chartColors[3],
    "--db-chart-5":     theme.chartColors[4],
    "--db-chart-6":     theme.chartColors[5],
  };
 
  return (
    <div style={{ ...themeVars, minHeight: "100vh", background: theme.bg, color: theme.text, fontFamily: "'DM Sans', sans-serif", display: "flex", flexDirection: "column", transition: "background 0.3s, color 0.3s" }}>
 
      {/* Sidebar */}
      <div style={{ position: "fixed", left: 0, top: 0, bottom: 0, width: "60px", background: theme.surface, borderRight: `1px solid ${theme.border}`, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: "12px", zIndex: 100, transition: "background 0.3s" }}>
        {/* Logo */}
        <div style={{ width: "40px", height: "40px", borderRadius: "12px", background: "linear-gradient(135deg, #63ffb4, #78c8ff)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "20px" }}>
          <BarChart2 size={20} color="#0a0a0f" />
        </div>
 
        {NAV.map(n => (
          <button key={n.id} onClick={() => setView(n.id)} title={n.label} style={{
            width: "44px", height: "44px", borderRadius: "12px", border: "none", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "6px",
            background: view === n.id ? "rgba(99,255,180,0.12)" : "transparent",
            color: view === n.id ? "#63ffb4" : theme.textMuted,
            transition: "all 0.15s",
          }}>
            <n.icon size={18} />
          </button>
        ))}
 
        <div style={{ flex: 1 }} />
 
        <button onClick={() => setShowSettings(true)} title="Settings" style={{ width: "44px", height: "44px", borderRadius: "12px", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px", background: "transparent", color: theme.textMuted }}>
          <Settings size={18} />
        </button>
      </div>
 
      {/* Main Content */}
      <div style={{ marginLeft: "60px", display: "flex", flexDirection: "column", minHeight: "100vh" }}>
 
        {/* Topbar */}
        <div style={{ height: "56px", background: theme.surface, borderBottom: `1px solid ${theme.border}`, display: "flex", alignItems: "center", padding: "0 24px", gap: "12px", position: "sticky", top: 0, zIndex: 50, transition: "background 0.3s" }}>
          <div style={{ flex: 1 }}>
            {dashboardConfig ? (
              <div>
                <div style={{ fontSize: "15px", fontWeight: 700, color: theme.text, fontFamily: "'Syne', sans-serif" }}>{dashboardConfig.title}</div>
                <div style={{ fontSize: "11px", color: theme.textMuted }}>{dashboardConfig.subtitle} • {analysis?.totalRows?.toLocaleString()} rows • {analysis?.meaningfulColumns?.length} columns</div>
              </div>
            ) : (
              <div style={{ fontSize: "16px", fontWeight: 800, color: theme.text, fontFamily: "'Syne', sans-serif" }}>
                Bricks <span style={{ background: "linear-gradient(90deg,#63ffb4,#78c8ff)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>AI</span> Analytics
              </div>
            )}
          </div>
 
          {view === "dashboard" && analysis && (
            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={handleAddChart} disabled={addingChart} style={{ display: "flex", alignItems: "center", gap: "6px", background: "rgba(99,255,180,0.1)", border: "1px solid rgba(99,255,180,0.25)", borderRadius: "10px", padding: "7px 14px", color: "#63ffb4", fontSize: "12px", fontWeight: 700, fontFamily: "'Syne', sans-serif", cursor: "pointer" }}>
                {addingChart ? <Loader size={13} style={{ animation: "spin 1s linear infinite" }} /> : <Plus size={13} />}
                Add Chart
              </button>
              <button onClick={exportCSV} style={{ display: "flex", alignItems: "center", gap: "6px", background: "rgba(255,255,255,0.05)", border: `1px solid ${theme.border}`, borderRadius: "10px", padding: "7px 14px", color: theme.textMuted, fontSize: "12px", cursor: "pointer" }}>
                <Download size={13} /> Export
              </button>
            </div>
          )}
 
          {/* Right panel toggle */}
          {view === "dashboard" && analysis && (
            <div style={{ display: "flex", background: "rgba(255,255,255,0.05)", borderRadius: "10px", padding: "3px" }}>
              {[{ id: "insights", icon: BookOpen, label: "Insights" }, { id: "assistant", icon: MessageSquare, label: "AI Chat" }].map(p => (
                <button key={p.id} onClick={() => setRightPanel(p.id)} style={{
                  display: "flex", alignItems: "center", gap: "5px",
                  background: rightPanel === p.id ? "rgba(99,255,180,0.12)" : "transparent",
                  border: rightPanel === p.id ? "1px solid rgba(99,255,180,0.2)" : "1px solid transparent",
                  borderRadius: "8px", padding: "5px 12px",
                  color: rightPanel === p.id ? "#63ffb4" : theme.textMuted,
                  fontSize: "12px", cursor: "pointer", fontFamily: "'Syne', sans-serif", fontWeight: 600,
                }}>
                  <p.icon size={13} />{p.label}
                </button>
              ))}
            </div>
          )}
 
          {/* ── Theme Picker — always visible in topbar ── */}
          <ThemePicker currentThemeId={themeId} onChange={setThemeId} />
        </div>
 
        {/* Loading overlay */}
        {loading && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(10,10,15,0.9)", backdropFilter: "blur(8px)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", zIndex: 500 }}>
            <div style={{ width: "64px", height: "64px", borderRadius: "20px", background: "linear-gradient(135deg, #63ffb4, #78c8ff)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "20px" }}>
              <Sparkles size={28} color="#0a0a0f" style={{ animation: "spin 2s linear infinite" }} />
            </div>
            <div style={{ fontSize: "18px", fontWeight: 700, color: "#f0f4ff", fontFamily: "'Syne', sans-serif", marginBottom: "8px" }}>Analyzing with Groq</div>
            <div style={{ fontSize: "13px", color: "#607090" }}>{loadingMsg}</div>
          </div>
        )}
 
        {/* HOME */}
        {view === "home" && (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "40px" }}>
            <div style={{ width: "100%", maxWidth: "700px" }}>
              <div style={{ textAlign: "center", marginBottom: "48px" }}>
                <div style={{ fontSize: "48px", fontWeight: 800, fontFamily: "'Syne', sans-serif", lineHeight: 1.1, marginBottom: "16px" }}>
                  <span style={{ background: "linear-gradient(135deg, #63ffb4 0%, #78c8ff 50%, #c88cff 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                    AI-Powered Analytics
                  </span>
                  <br />
                  <span style={{ color: theme.text }}>Like Bricks + Power BI</span>
                </div>
                <p style={{ color: theme.textMuted, fontSize: "16px", maxWidth: "480px", margin: "0 auto", lineHeight: 1.7 }}>
                  Upload any CSV or Excel file for instant executive dashboards, KPI detection, AI insights, forecasting, and conversational analytics — powered by Groq.
                </p>
              </div>
 
              <UploadZone onData={(data, name) => { setView("dashboard"); processData(data, name); }} />
 
              <div style={{ marginTop: "24px", display: "flex", gap: "12px", justifyContent: "center" }}>
                <button onClick={() => setView("generate")} style={{ display: "flex", alignItems: "center", gap: "8px", background: "rgba(200,140,255,0.1)", border: "1px solid rgba(200,140,255,0.25)", borderRadius: "12px", padding: "12px 20px", color: "#c88cff", fontSize: "14px", fontWeight: 600, fontFamily: "'Syne', sans-serif", cursor: "pointer" }}>
                  <Database size={16} /> Generate AI Dataset <ChevronRight size={14} />
                </button>
                <button onClick={() => setShowSettings(true)} style={{ display: "flex", alignItems: "center", gap: "8px", background: "rgba(255,255,255,0.05)", border: `1px solid ${theme.border}`, borderRadius: "12px", padding: "12px 20px", color: theme.textMuted, fontSize: "14px", fontWeight: 600, fontFamily: "'Syne', sans-serif", cursor: "pointer" }}>
                  <Key size={16} /> Set Groq API Key
                </button>
              </div>
 
              {/* Feature grid */}
              <div style={{ marginTop: "48px", display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "14px" }}>
                {[
                  { icon: "⚡", title: "Instant Dashboards", desc: "AI selects best charts automatically" },
                  { icon: "🧠", title: "KPI Detection",      desc: "Finds business metrics intelligently" },
                  { icon: "📖", title: "Executive Stories",  desc: "Narrative insights for C-suite" },
                  { icon: "🔮", title: "Forecasting",        desc: "AI-powered trend prediction" },
                  { icon: "💬", title: "Chat Analytics",     desc: "Ask questions about your data" },
                  { icon: "✨", title: "Smart Slicers",      desc: "Cross-filtering across all charts" },
                ].map((f, i) => (
                  <div key={i} style={{ background: theme.surfaceAlt, border: `1px solid ${theme.border}`, borderRadius: "14px", padding: "16px", textAlign: "center" }}>
                    <div style={{ fontSize: "24px", marginBottom: "8px" }}>{f.icon}</div>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: theme.text, fontFamily: "'Syne', sans-serif", marginBottom: "4px" }}>{f.title}</div>
                    <div style={{ fontSize: "11px", color: theme.textMuted }}>{f.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
 
        {/* DASHBOARD */}
        {view === "dashboard" && (
          <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
            {/* Main dashboard area */}
            <div style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
              {!analysis && (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: "16px" }}>
                  <UploadZone onData={processData} />
                </div>
              )}
 
              {analysis && (
                <>
                  {/* Slicers */}
                  <SlicerPanel
                    analysis={{ ...analysis, slicers: dashboardConfig?.slicers || analysis.categoryCols.slice(0, 4) }}
                    filters={filters}
                    onFilterChange={handleFilterChange}
                    theme={theme}
                  />
 
                  {/* KPI Grid */}
                  {kpis.length > 0 && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "14px", marginBottom: "24px" }}>
                      {kpis.map((kpi, i) => <KPICard key={kpi.col} kpi={kpi} index={i} theme={theme} />)}
                    </div>
                  )}
 
                  {charts.length === 0 && (
                    <div style={{ textAlign: "center", color: theme.textMuted, padding: "40px" }}>
                      No charts generated yet. Try uploading a dataset.
                    </div>
                  )}
 
                  {/* Charts Grid */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: "16px" }}>
                    {charts.map(chart => (
                      <div key={chart.id} style={{ position: "relative" }}>
                        <SmartChart
                          chart={chart}
                          data={chartData[chart.id] || []}
                          onEdit={handleChartEdit}
                          onRefresh={() => setChartData(prev => ({ ...prev, [chart.id]: buildChartData(chart, analysis) }))}
                          theme={theme}
                        />
                        <button
                          onClick={() => handleDeleteChart(chart.id)}
                          style={{ position: "absolute", top: "10px", right: "10px", background: "rgba(255,120,120,0.12)", border: "1px solid rgba(255,120,120,0.25)", borderRadius: "6px", width: "22px", height: "22px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", opacity: 0, transition: "opacity 0.15s", color: "#ff7878", padding: 0 }}
                          onMouseEnter={e => e.currentTarget.style.opacity = 1}
                          onMouseLeave={e => e.currentTarget.style.opacity = 0}
                          className="del-btn"
                        >
                          <X size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
 
            {/* Right Panel */}
            {analysis && (
              <div style={{ width: "320px", flexShrink: 0, borderLeft: `1px solid ${theme.border}`, display: "flex", flexDirection: "column", overflow: "hidden", background: theme.surface, transition: "background 0.3s" }}>
                {rightPanel === "insights" ? (
                  <div style={{ overflowY: "auto", flex: 1 }}>
                    <InsightsPanel insights={insights} dashboardConfig={dashboardConfig} storyPoints={dashboardConfig?.storyPoints} theme={theme} />
                  </div>
                ) : (
                  <AIAssistant analysis={analysis} dashboardConfig={dashboardConfig} theme={theme} />
                )}
              </div>
            )}
          </div>
        )}
 
        {/* GENERATE */}
        {view === "generate" && (
          <div style={{ flex: 1, overflowY: "auto" }}>
            <DatasetGenerator onDatasetGenerated={(data, name) => { setView("dashboard"); processData(data, name); }} theme={theme} />
          </div>
        )}
      </div>
 
      {/* Modals */}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
      {editingChart && (
        <ChartEditModal
          chart={editingChart}
          analysis={analysis}
          onSave={handleChartSave}
          onClose={() => setEditingChart(null)}
        />
      )}
 
      <style>{`
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .del-btn { opacity: 0; }
        div:hover > .del-btn { opacity: 1; }
        select option { background: #13131f; color: #e0e8ff; }
      `}</style>
    </div>
  )
};