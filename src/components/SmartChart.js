import React, { useState } from "react";
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  ScatterChart, Scatter, PieChart, Pie, Cell,
  Treemap, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine,
} from "recharts";
import { Pencil, RefreshCw, ZoomIn, ChevronDown, ChevronUp } from "lucide-react";

const COLORS = ["#63ffb4", "#78c8ff", "#c88cff", "#ffc850", "#ff7878", "#ff9f50", "#50d4ff", "#b4ff63", "#ff78c8", "#78ffc8"];

const fmtVal = (v) => {
  if (v === null || v === undefined) return "";
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(0)}K`;
  return typeof v === "number" ? v.toFixed(1) : v;
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#13131f", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "10px", padding: "10px 14px", fontSize: "12px", fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ color: "#a0a8c0", marginBottom: "4px" }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || "#f0f4ff", fontWeight: 600 }}>
          {p.name}: {fmtVal(p.value)}
        </div>
      ))}
    </div>
  );
};

export default function SmartChart({ chart, data, onEdit, onRefresh }) {
  const [expanded, setExpanded] = useState(false);
  const [showInsight, setShowInsight] = useState(true);

  const renderChart = () => {
    const h = expanded ? 380 : 260;
    if (!data || data.length === 0) {
      return <div style={{ height: h, display: "flex", alignItems: "center", justifyContent: "center", color: "#555" }}>No data available</div>;
    }

    switch (chart.type) {
      case "line":
        return (
          <ResponsiveContainer width="100%" height={h}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fill: "#607090", fontSize: 11 }} tickLine={false} />
              <YAxis tickFormatter={fmtVal} tick={{ fill: "#607090", fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="value" stroke={COLORS[0]} strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: COLORS[0] }} />
              {data.some(d => d.forecast !== undefined && d.forecast !== null) && (
                <Line type="monotone" dataKey="forecast" stroke={COLORS[2]} strokeWidth={2} strokeDasharray="6 3" dot={false} />
              )}
            </LineChart>
          </ResponsiveContainer>
        );

      case "area":
        return (
          <ResponsiveContainer width="100%" height={h}>
            <AreaChart data={data}>
              <defs>
                <linearGradient id={`grad_${chart.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={COLORS[0]} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={COLORS[0]} stopOpacity={0} />
                </linearGradient>
                <linearGradient id={`grad2_${chart.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={COLORS[2]} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={COLORS[2]} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey={data[0]?.date !== undefined ? "date" : "name"} tick={{ fill: "#607090", fontSize: 11 }} tickLine={false} />
              <YAxis tickFormatter={fmtVal} tick={{ fill: "#607090", fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="value" stroke={COLORS[0]} fill={`url(#grad_${chart.id})`} strokeWidth={2.5} dot={false} />
              {data.some(d => d.forecast !== undefined && d.forecast !== null) && (
                <Area type="monotone" dataKey="forecast" stroke={COLORS[2]} fill={`url(#grad2_${chart.id})`} strokeWidth={2} strokeDasharray="6 3" dot={false} />
              )}
            </AreaChart>
          </ResponsiveContainer>
        );

      case "bar":
        return (
          <ResponsiveContainer width="100%" height={h}>
            <BarChart data={data} layout={data.length > 8 ? "vertical" : "horizontal"}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              {data.length > 8 ? (
                <>
                  <XAxis type="number" tickFormatter={fmtVal} tick={{ fill: "#607090", fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fill: "#607090", fontSize: 10 }} tickLine={false} width={100} />
                </>
              ) : (
                <>
                  <XAxis dataKey="name" tick={{ fill: "#607090", fontSize: 11 }} tickLine={false} />
                  <YAxis tickFormatter={fmtVal} tick={{ fill: "#607090", fontSize: 11 }} tickLine={false} axisLine={false} />
                </>
              )}
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.85} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );

      case "donut":
        return (
          <ResponsiveContainer width="100%" height={h}>
            <PieChart>
              <Pie data={data.slice(0, 8)} cx="50%" cy="50%" innerRadius={60} outerRadius={95} dataKey="value" nameKey="name" paddingAngle={3}>
                {data.slice(0, 8).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend formatter={(v) => <span style={{ color: "#a0a8c0", fontSize: "11px" }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        );

      case "treemap":
        return (
          <ResponsiveContainer width="100%" height={h}>
            <Treemap data={data.slice(0, 12)} dataKey="value" nameKey="name" aspectRatio={4 / 3}>
              <Tooltip content={<CustomTooltip />} />
            </Treemap>
          </ResponsiveContainer>
        );

      case "scatter":
        return (
          <ResponsiveContainer width="100%" height={h}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="x" tickFormatter={fmtVal} tick={{ fill: "#607090", fontSize: 11 }} tickLine={false} name={chart.xCol} />
              <YAxis dataKey="y" tickFormatter={fmtVal} tick={{ fill: "#607090", fontSize: 11 }} tickLine={false} axisLine={false} name={chart.yCol} />
              <Tooltip cursor={{ strokeDasharray: "3 3" }} content={<CustomTooltip />} />
              <Scatter data={data.slice(0, 150)} fill={COLORS[1]} fillOpacity={0.7} />
            </ScatterChart>
          </ResponsiveContainer>
        );

      case "heatmap":
        // Use bar chart as heatmap approximation
        return (
          <ResponsiveContainer width="100%" height={h}>
            <BarChart data={data.slice(0, 12)}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fill: "#607090", fontSize: 10 }} />
              <YAxis tickFormatter={fmtVal} tick={{ fill: "#607090", fontSize: 11 }} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                {data.slice(0, 12).map((entry, i) => {
                  const maxVal = Math.max(...data.map(d => d.value));
                  const intensity = entry.value / maxVal;
                  const r = Math.round(80 + intensity * 175);
                  const g = Math.round(120 + intensity * 80);
                  const b = Math.round(200 - intensity * 100);
                  return <Cell key={i} fill={`rgb(${r},${g},${b})`} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );

      default:
        return (
          <ResponsiveContainer width="100%" height={h}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fill: "#607090", fontSize: 11 }} />
              <YAxis tickFormatter={fmtVal} tick={{ fill: "#607090", fontSize: 11 }} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );
    }
  };

  return (
    <div style={{
      background: "rgba(255,255,255,0.025)",
      border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: "16px",
      overflow: "hidden",
      transition: "box-shadow 0.2s",
      gridColumn: expanded ? "1 / -1" : undefined,
    }}>
      {/* Header */}
      <div style={{ padding: "14px 18px 10px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "13px", fontWeight: 700, color: "#e0e8ff", fontFamily: "'Syne', sans-serif", marginBottom: "2px" }}>{chart.title}</div>
          {chart.insight && showInsight && (
            <div style={{ fontSize: "11px", color: "#607090", fontFamily: "'DM Sans', sans-serif", lineHeight: 1.4 }}>{chart.insight}</div>
          )}
        </div>
        <div style={{ display: "flex", gap: "6px", marginLeft: "8px" }}>
          <button onClick={() => setShowInsight(s => !s)} style={iconBtn} title="Toggle insight">
            {showInsight ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
          <button onClick={() => setExpanded(e => !e)} style={iconBtn} title="Expand">
            <ZoomIn size={13} />
          </button>
          {onEdit && (
            <button onClick={() => onEdit(chart)} style={iconBtn} title="Edit with AI">
              <Pencil size={13} />
            </button>
          )}
          {onRefresh && (
            <button onClick={() => onRefresh(chart)} style={iconBtn} title="Refresh">
              <RefreshCw size={13} />
            </button>
          )}
          <span style={{ fontSize: "10px", background: "rgba(99,255,180,0.1)", color: "#63ffb4", border: "1px solid rgba(99,255,180,0.2)", borderRadius: "6px", padding: "2px 7px", fontFamily: "'Syne', sans-serif", fontWeight: 600 }}>
            {chart.type?.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Chart */}
      <div style={{ padding: "8px 10px 12px" }}>
        {renderChart()}
      </div>
    </div>
  );
}

const iconBtn = {
  background: "rgba(255,255,255,0.06)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: "7px",
  width: "26px",
  height: "26px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  color: "#a0a8c0",
  padding: 0,
  transition: "background 0.15s",
};
