import React from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

export default function KPICard({ kpi, index }) {
  const isUp = kpi.trend === "up";
  const isFlat = kpi.trend === "flat";
  const change = parseFloat(kpi.change);

  const semanticColors = {
    revenue: { bg: "rgba(99,255,180,0.08)", border: "rgba(99,255,180,0.25)", accent: "#63ffb4", glow: "rgba(99,255,180,0.15)" },
    profit: { bg: "rgba(120,200,255,0.08)", border: "rgba(120,200,255,0.25)", accent: "#78c8ff", glow: "rgba(120,200,255,0.15)" },
    cost: { bg: "rgba(255,120,120,0.08)", border: "rgba(255,120,120,0.25)", accent: "#ff7878", glow: "rgba(255,120,120,0.15)" },
    quantity: { bg: "rgba(200,140,255,0.08)", border: "rgba(200,140,255,0.25)", accent: "#c88cff", glow: "rgba(200,140,255,0.15)" },
    customer: { bg: "rgba(255,200,80,0.08)", border: "rgba(255,200,80,0.25)", accent: "#ffc850", glow: "rgba(255,200,80,0.15)" },
    default: { bg: "rgba(255,255,255,0.04)", border: "rgba(255,255,255,0.12)", accent: "#a0a8c0", glow: "rgba(255,255,255,0.05)" },
  };

  const colors = semanticColors[kpi.semantic] || semanticColors.default;

  return (
    <div style={{
      background: colors.bg,
      border: `1px solid ${colors.border}`,
      borderRadius: "16px",
      padding: "20px 24px",
      position: "relative",
      overflow: "hidden",
      transition: "transform 0.2s ease, box-shadow 0.2s ease",
      cursor: "default",
      animationDelay: `${index * 0.06}s`,
      animation: "kpiIn 0.5s ease both",
      boxShadow: `0 0 24px ${colors.glow}`,
    }}
      onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = `0 8px 32px ${colors.glow}`; }}
      onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = `0 0 24px ${colors.glow}`; }}
    >
      {/* Accent bar */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "2px", background: colors.accent, opacity: 0.8 }} />

      <div style={{ fontSize: "11px", fontWeight: 600, color: colors.accent, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "10px", fontFamily: "'Syne', sans-serif" }}>
        {kpi.label}
      </div>

      <div style={{ fontSize: "28px", fontWeight: 800, color: "#f0f4ff", fontFamily: "'Syne', sans-serif", lineHeight: 1, marginBottom: "12px" }}>
        {kpi.formatted}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        {isFlat ? (
          <Minus size={14} color="#a0a8c0" />
        ) : isUp ? (
          <TrendingUp size={14} color="#63ffb4" />
        ) : (
          <TrendingDown size={14} color="#ff7878" />
        )}
        <span style={{
          fontSize: "12px",
          fontWeight: 600,
          color: isFlat ? "#a0a8c0" : isUp ? "#63ffb4" : "#ff7878",
          fontFamily: "'DM Sans', sans-serif",
        }}>
          {isUp ? "+" : ""}{change}% vs prior period
        </span>
      </div>

      <style>{`@keyframes kpiIn { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }`}</style>
    </div>
  );
}
