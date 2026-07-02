import React, { useState } from "react";
import { BookOpen, AlertTriangle, TrendingUp, AlertOctagon, CheckSquare, ChevronDown, ChevronUp } from "lucide-react";

const Section = ({ icon: Icon, title, items, color, accent }) => {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ marginBottom: "16px" }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          background: `rgba(${color},0.06)`,
          border: `1px solid rgba(${color},0.18)`,
          borderRadius: "10px",
          padding: "10px 14px",
          cursor: "pointer",
          color: `rgb(${color})`,
          fontFamily: "'Syne', sans-serif",
          fontWeight: 700,
          fontSize: "12px",
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          justifyContent: "space-between",
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Icon size={14} />
          {title}
        </span>
        {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
      </button>
      {open && (
        <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "6px" }}>
          {items?.map((item, i) => (
            <div key={i} style={{
              background: "rgba(255,255,255,0.025)",
              border: "1px solid rgba(255,255,255,0.06)",
              borderLeft: `3px solid rgb(${color})`,
              borderRadius: "0 10px 10px 0",
              padding: "9px 13px",
              fontSize: "12.5px",
              color: "#a0b0d0",
              fontFamily: "'DM Sans', sans-serif",
              lineHeight: 1.5,
            }}>
              {item}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function InsightsPanel({ insights, dashboardConfig, storyPoints }) {
  if (!insights && !dashboardConfig) {
    return (
      <div style={{ padding: "24px", color: "#607090", fontSize: "13px", textAlign: "center", fontFamily: "'DM Sans', sans-serif" }}>
        Upload data to generate AI insights
      </div>
    );
  }

  return (
    <div style={{ padding: "20px", overflowY: "auto", height: "100%" }}>
      {/* Executive Story */}
      {(insights?.executiveStory || dashboardConfig?.executiveSummary) && (
        <div style={{ marginBottom: "20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
            <BookOpen size={14} color="#78c8ff" />
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#78c8ff", fontFamily: "'Syne', sans-serif", textTransform: "uppercase", letterSpacing: "0.08em" }}>Executive Story</span>
          </div>
          <div style={{
            background: "rgba(120,200,255,0.06)",
            border: "1px solid rgba(120,200,255,0.18)",
            borderRadius: "12px",
            padding: "14px 16px",
            fontSize: "13px",
            color: "#c0d4f0",
            fontFamily: "'DM Sans', sans-serif",
            lineHeight: 1.7,
            fontStyle: "italic",
          }}>
            {insights?.executiveStory || dashboardConfig?.executiveSummary}
          </div>
        </div>
      )}

      {/* Story Points */}
      {(storyPoints || dashboardConfig?.storyPoints)?.length > 0 && (
        <div style={{ marginBottom: "20px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#607090", fontFamily: "'Syne', sans-serif", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "10px" }}>
            📖 Data Story
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {(storyPoints || dashboardConfig?.storyPoints).map((pt, i) => (
              <div key={i} style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: "rgba(99,255,180,0.15)", border: "1px solid rgba(99,255,180,0.3)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: "10px", color: "#63ffb4", fontWeight: 700 }}>{i + 1}</div>
                <div style={{ fontSize: "12.5px", color: "#a0b0d0", fontFamily: "'DM Sans', sans-serif", lineHeight: 1.5, paddingTop: "1px" }}>{pt}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {insights && (
        <>
          <Section icon={AlertTriangle} title="Anomalies" items={insights.anomalies} color="255,200,80" />
          <Section icon={TrendingUp} title="Opportunities" items={insights.opportunities} color="99,255,180" />
          <Section icon={AlertOctagon} title="Risks" items={insights.risks} color="255,120,120" />
          <Section icon={CheckSquare} title="Next Actions" items={insights.nextActions} color="200,140,255" />

          {insights.benchmarkContext && (
            <div style={{
              background: "rgba(255,255,255,0.025)",
              border: "1px solid rgba(255,255,255,0.07)",
              borderRadius: "10px",
              padding: "13px",
              fontSize: "12px",
              color: "#607090",
              fontFamily: "'DM Sans', sans-serif",
              lineHeight: 1.6,
            }}>
              <strong style={{ color: "#a0a8c0" }}>Benchmark: </strong>{insights.benchmarkContext}
            </div>
          )}
        </>
      )}

      {/* KPI Insights from config */}
      {dashboardConfig?.kpiInsights && (
        <Section icon={TrendingUp} title="KPI Insights" items={dashboardConfig.kpiInsights} color="120,200,255" />
      )}
      {dashboardConfig?.recommendations && (
        <Section icon={CheckSquare} title="Recommendations" items={dashboardConfig.recommendations} color="99,255,180" />
      )}
    </div>
  );
}
