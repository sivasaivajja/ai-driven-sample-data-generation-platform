import React, { useState } from "react";
import { Sparkles, Database, Loader, Check, AlertCircle } from "lucide-react";
import { generateSyntheticDataset } from "../utils/dashboardGenerator";

const EXAMPLES = [
  "E-commerce sales data with products, regions, monthly revenue 2022-2024",
  "SaaS company metrics with MRR, churn, CAC, LTV by customer segment",
  "Retail store performance across 50 locations with footfall and sales",
  "Healthcare patient data with departments, diagnoses, costs, and outcomes",
  "HR analytics with headcount, attrition, salary bands, and performance scores",
  "Supply chain data with inventory, lead times, supplier costs, and defect rates",
];

export default function DatasetGenerator({ onDatasetGenerated }) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);

  const generate = async () => {
    const q = prompt.trim();
    if (!q || loading) return;
    setLoading(true);
    setStatus("Generating realistic dataset with Groq...");
    setError(null);

    try {
      const result = await generateSyntheticDataset(q);
      if (!result?.rows || result.rows.length === 0) throw new Error("No data generated");
      setStatus(`✓ Generated ${result.rows.length} rows — ${result.name}`);
      onDatasetGenerated(result.rows, result.name || "AI Generated Dataset", result.description);
    } catch (e) {
      setError(e.message);
      setStatus(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "32px", maxWidth: "700px", margin: "0 auto" }}>
      <div style={{ marginBottom: "28px", textAlign: "center" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: "10px", background: "rgba(99,255,180,0.08)", border: "1px solid rgba(99,255,180,0.2)", borderRadius: "12px", padding: "8px 16px", marginBottom: "16px" }}>
          <Sparkles size={16} color="#63ffb4" />
          <span style={{ fontSize: "12px", color: "#63ffb4", fontFamily: "'Syne', sans-serif", fontWeight: 700 }}>AI Dataset Generator</span>
        </div>
        <h2 style={{ fontSize: "24px", fontWeight: 800, color: "#f0f4ff", fontFamily: "'Syne', sans-serif", margin: "0 0 8px" }}>
          Generate Realistic Business Data
        </h2>
        <p style={{ color: "#607090", fontSize: "14px", fontFamily: "'DM Sans', sans-serif", margin: 0 }}>
          Describe your business domain and Groq will create a production-quality dataset with trends, seasonality, and correlations.
        </p>
      </div>

      <textarea
        value={prompt}
        onChange={e => setPrompt(e.target.value)}
        onKeyDown={e => e.key === "Enter" && e.ctrlKey && generate()}
        placeholder="Describe the dataset you need... (Ctrl+Enter to generate)"
        rows={4}
        style={{
          width: "100%",
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: "14px",
          padding: "16px",
          color: "#e0e8ff",
          fontSize: "14px",
          fontFamily: "'DM Sans', sans-serif",
          resize: "vertical",
          outline: "none",
          boxSizing: "border-box",
          lineHeight: 1.6,
          transition: "border-color 0.2s",
          marginBottom: "16px",
        }}
        onFocus={e => e.target.style.borderColor = "rgba(99,255,180,0.35)"}
        onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.12)"}
      />

      <button
        onClick={generate}
        disabled={loading || !prompt.trim()}
        style={{
          width: "100%",
          padding: "14px",
          background: loading || !prompt.trim() ? "rgba(99,255,180,0.1)" : "linear-gradient(135deg, #63ffb4 0%, #78c8ff 100%)",
          border: "none",
          borderRadius: "12px",
          color: loading || !prompt.trim() ? "#63ffb4" : "#0a0a0f",
          fontSize: "14px",
          fontWeight: 700,
          fontFamily: "'Syne', sans-serif",
          cursor: loading || !prompt.trim() ? "not-allowed" : "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "8px",
          marginBottom: "16px",
          transition: "opacity 0.2s",
        }}
      >
        {loading ? (
          <>
            <Loader size={16} style={{ animation: "spin 1s linear infinite" }} />
            Generating with Groq Compound...
          </>
        ) : (
          <>
            <Database size={16} />
            Generate Dataset
          </>
        )}
      </button>

      {status && (
        <div style={{ background: "rgba(99,255,180,0.08)", border: "1px solid rgba(99,255,180,0.2)", borderRadius: "10px", padding: "12px 16px", display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
          <Check size={15} color="#63ffb4" />
          <span style={{ fontSize: "13px", color: "#63ffb4", fontFamily: "'DM Sans', sans-serif" }}>{status}</span>
        </div>
      )}

      {error && (
        <div style={{ background: "rgba(255,120,120,0.08)", border: "1px solid rgba(255,120,120,0.2)", borderRadius: "10px", padding: "12px 16px", display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
          <AlertCircle size={15} color="#ff7878" />
          <span style={{ fontSize: "13px", color: "#ff7878", fontFamily: "'DM Sans', sans-serif" }}>{error}</span>
        </div>
      )}

      <div style={{ marginTop: "24px" }}>
        <div style={{ fontSize: "11px", color: "#607090", fontFamily: "'Syne', sans-serif", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "12px" }}>
          Example Prompts
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {EXAMPLES.map((ex, i) => (
            <button key={i} onClick={() => setPrompt(ex)} style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "10px",
              padding: "11px 14px",
              color: "#a0a8c0",
              fontSize: "13px",
              fontFamily: "'DM Sans', sans-serif",
              cursor: "pointer",
              textAlign: "left",
              transition: "all 0.15s",
            }}
              onMouseEnter={e => { e.target.style.background = "rgba(120,200,255,0.06)"; e.target.style.color = "#78c8ff"; e.target.style.borderColor = "rgba(120,200,255,0.2)"; }}
              onMouseLeave={e => { e.target.style.background = "rgba(255,255,255,0.03)"; e.target.style.color = "#a0a8c0"; e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
            >
              {ex}
            </button>
          ))}
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
