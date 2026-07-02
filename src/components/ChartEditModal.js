import React, { useState } from "react";
import { X, Wand2, Loader } from "lucide-react";
import { modifyChart } from "../utils/dashboardGenerator";

const QUICK_EDITS = [
  "Change to bar chart",
  "Change to line chart",
  "Change to area chart",
  "Change to donut chart",
  "Show top 5 only",
  "Show bottom performers",
  "Use average instead of sum",
  "Add a trend line",
  "Show as percentage",
  "Remove outliers",
];

export default function ChartEditModal({ chart, analysis, onSave, onClose }) {
  const [instruction, setInstruction] = useState("");
  const [loading, setLoading] = useState(false);

  const apply = async (text) => {
    const q = text || instruction.trim();
    if (!q || loading) return;
    setLoading(true);
    try {
      const updated = await modifyChart(chart, q, analysis);
      onSave(updated);
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000,
    }}>
      <div style={{
        background: "#13131f",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: "20px",
        width: "520px",
        maxWidth: "90vw",
        overflow: "hidden",
        boxShadow: "0 32px 80px rgba(0,0,0,0.6)",
      }}>
        <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: "16px", fontWeight: 700, color: "#f0f4ff", fontFamily: "'Syne', sans-serif" }}>Edit Chart with AI</div>
            <div style={{ fontSize: "12px", color: "#607090", fontFamily: "'DM Sans', sans-serif" }}>{chart.title}</div>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", width: "32px", height: "32px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#a0a8c0" }}>
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: "20px 24px" }}>
          <div style={{ marginBottom: "16px" }}>
            <div style={{ fontSize: "11px", color: "#607090", fontFamily: "'Syne', sans-serif", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "8px" }}>Quick Edits</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {QUICK_EDITS.map((q, i) => (
                <button key={i} onClick={() => apply(q)} disabled={loading} style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "8px",
                  padding: "6px 12px",
                  fontSize: "12px",
                  color: "#a0a8c0",
                  cursor: "pointer",
                  fontFamily: "'DM Sans', sans-serif",
                  transition: "all 0.15s",
                }}
                  onMouseEnter={e => { e.target.style.background = "rgba(200,140,255,0.08)"; e.target.style.color = "#c88cff"; e.target.style.borderColor = "rgba(200,140,255,0.25)"; }}
                  onMouseLeave={e => { e.target.style.background = "rgba(255,255,255,0.04)"; e.target.style.color = "#a0a8c0"; e.target.style.borderColor = "rgba(255,255,255,0.1)"; }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div style={{ fontSize: "11px", color: "#607090", fontFamily: "'Syne', sans-serif", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "8px" }}>Custom Instruction</div>
          <textarea
            value={instruction}
            onChange={e => setInstruction(e.target.value)}
            onKeyDown={e => e.key === "Enter" && e.ctrlKey && apply()}
            placeholder="Describe how you want to modify this chart..."
            rows={3}
            style={{
              width: "100%",
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: "12px",
              padding: "12px",
              color: "#e0e8ff",
              fontSize: "13px",
              fontFamily: "'DM Sans', sans-serif",
              resize: "none",
              outline: "none",
              boxSizing: "border-box",
              marginBottom: "14px",
            }}
          />
          <button
            onClick={() => apply()}
            disabled={loading || !instruction.trim()}
            style={{
              width: "100%",
              padding: "12px",
              background: "linear-gradient(135deg, #c88cff 0%, #78c8ff 100%)",
              border: "none",
              borderRadius: "10px",
              color: "#0a0a0f",
              fontSize: "14px",
              fontWeight: 700,
              fontFamily: "'Syne', sans-serif",
              cursor: loading || !instruction.trim() ? "not-allowed" : "pointer",
              opacity: loading || !instruction.trim() ? 0.5 : 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
          >
            {loading ? <Loader size={16} style={{ animation: "spin 1s linear infinite" }} /> : <Wand2 size={16} />}
            Apply AI Edit
          </button>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
