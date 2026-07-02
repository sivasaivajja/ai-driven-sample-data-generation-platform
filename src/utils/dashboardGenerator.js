import { callGroq, callGroqJSON } from "./groqService";
import { aggregateBy, aggregateByDate, generateForecast, formatLabel } from "./dataAnalysis";

// ─── Internal raw Groq caller using llama for reliable JSON ───────────────
async function groqJSON(apiKey, messages, maxTokens = 2000) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      max_tokens: maxTokens,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: "You are a JSON-only responder. Output ONLY valid raw JSON. No markdown, no backticks, no explanation. Start your response with { or [.",
        },
        ...messages,
      ],
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Groq error ${res.status}`);
  }
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content?.trim() || "";
  return extractJSON(text);
}

function extractJSON(text) {
  if (!text) return null;
  try { return JSON.parse(text); } catch {}
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) { try { return JSON.parse(fence[1].trim()); } catch {} }
  const obj = text.match(/\{[\s\S]*\}/);
  if (obj) { try { return JSON.parse(obj[0]); } catch {} }
  const arr = text.match(/\[[\s\S]*\]/);
  if (arr) { try { return JSON.parse(arr[0]); } catch {} }
  const start = text.search(/[{\[]/);
  if (start !== -1) {
    let snippet = text.slice(start).replace(/,\s*([}\]])/g, "$1");
    const stack = [];
    let inStr = false, esc = false;
    for (const ch of snippet) {
      if (esc) { esc = false; continue; }
      if (ch === "\\" && inStr) { esc = true; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (ch === "{" || ch === "[") stack.push(ch);
      if (ch === "}" || ch === "]") stack.pop();
    }
    snippet = snippet.replace(/,\s*$/, "");
    for (let i = stack.length - 1; i >= 0; i--) snippet += stack[i] === "{" ? "}" : "]";
    try { return JSON.parse(snippet); } catch {}
  }
  return null;
}

// ─── Column fuzzy matcher ─────────────────────────────────────────────────
function findBestColumn(name, availableColumns) {
  if (!name) return null;
  if (availableColumns.includes(name)) return name;
  const normalize = s => s.toLowerCase().replace(/[_\s-]/g, "");
  const normName = normalize(name);
  const exact = availableColumns.find(c => normalize(c) === normName);
  if (exact) return exact;
  const contains = availableColumns.find(
    c => normalize(c).includes(normName) || normName.includes(normalize(c))
  );
  if (contains) return contains;
  const nameWords = normName.match(/[a-z]+/g) || [];
  let best = null, bestScore = 0;
  for (const col of availableColumns) {
    const colWords = normalize(col).match(/[a-z]+/g) || [];
    const shared = nameWords.filter(w => colWords.includes(w)).length;
    if (shared > bestScore) { bestScore = shared; best = col; }
  }
  if (bestScore > 0) return best;
  return null;
}

function remapChartColumns(charts, availableColumns) {
  return charts
    .map(chart => {
      const xCol = findBestColumn(chart.xCol, availableColumns);
      const yCol = findBestColumn(chart.yCol, availableColumns);
      const groupCol = chart.groupCol ? findBestColumn(chart.groupCol, availableColumns) : undefined;
      if (!xCol) return null;
      return { ...chart, xCol, yCol: yCol || undefined, groupCol: groupCol || undefined };
    })
    .filter(Boolean);
}

// ─── Build guaranteed fallback charts from actual columns ─────────────────
function buildFallbackCharts(analysis) {
  const { domain, numericCols, categoryCols, dateCols } = analysis;
  const charts = [];
  let id = 1;

  // Time series for every numeric col
  if (dateCols.length > 0) {
    numericCols.slice(0, 3).forEach(num => {
      charts.push({
        id: `chart_${id++}`,
        type: id === 2 ? "area" : "line",
        title: `${formatLabel(num)} Over Time`,
        insight: `Track ${formatLabel(num)} performance trend across the timeline.`,
        xCol: dateCols[0],
        yCol: num,
        aggregation: "sum",
        priority: id,
      });
    });
  }

  // Bar charts: every category x every numeric (top combos)
  categoryCols.slice(0, 4).forEach(cat => {
    numericCols.slice(0, 3).forEach(num => {
      charts.push({
        id: `chart_${id++}`,
        type: "bar",
        title: `${formatLabel(num)} by ${formatLabel(cat)}`,
        insight: `Compare ${formatLabel(num)} across ${formatLabel(cat)} segments.`,
        xCol: cat,
        yCol: num,
        aggregation: "sum",
        priority: id,
      });
    });
  });

  // Donut for first category x first numeric
  if (categoryCols.length > 0 && numericCols.length > 0) {
    charts.push({
      id: `chart_${id++}`,
      type: "donut",
      title: `${formatLabel(numericCols[0])} Share by ${formatLabel(categoryCols[0])}`,
      insight: `Distribution of ${formatLabel(numericCols[0])} across ${formatLabel(categoryCols[0])}.`,
      xCol: categoryCols[0],
      yCol: numericCols[0],
      aggregation: "sum",
      priority: id,
    });
  }

  // Treemap for second category if available
  if (categoryCols.length > 1 && numericCols.length > 0) {
    charts.push({
      id: `chart_${id++}`,
      type: "treemap",
      title: `${formatLabel(numericCols[0])} Treemap by ${formatLabel(categoryCols[1])}`,
      insight: `Visual size comparison of ${formatLabel(numericCols[0])} by ${formatLabel(categoryCols[1])}.`,
      xCol: categoryCols[1],
      yCol: numericCols[0],
      aggregation: "sum",
      priority: id,
    });
  }

  // Scatter for any two numerics
  if (numericCols.length >= 2) {
    charts.push({
      id: `chart_${id++}`,
      type: "scatter",
      title: `${formatLabel(numericCols[0])} vs ${formatLabel(numericCols[1])}`,
      insight: `Correlation between ${formatLabel(numericCols[0])} and ${formatLabel(numericCols[1])}.`,
      xCol: numericCols[0],
      yCol: numericCols[1],
      aggregation: "avg",
      priority: id,
    });
  }

  // Extra bar charts for remaining combinations
  if (numericCols.length >= 3 && categoryCols.length > 0) {
    numericCols.slice(3, 5).forEach(num => {
      charts.push({
        id: `chart_${id++}`,
        type: "bar",
        title: `${formatLabel(num)} by ${formatLabel(categoryCols[0])}`,
        insight: `${formatLabel(num)} breakdown.`,
        xCol: categoryCols[0],
        yCol: num,
        aggregation: "sum",
        priority: id,
      });
    });
  }

  return charts;
}

// ─── MAIN: Generate full dashboard in 3 focused calls ─────────────────────
export async function generateDashboardConfig(analysis) {
  const apiKey = localStorage.getItem("groq_api_key");
  const { domain, meaningfulColumns, numericCols, categoryCols, dateCols, columnAnalysis } = analysis;

  const colList = meaningfulColumns
    .map(col => {
      const info = columnAnalysis[col];
      return `${col} [${info.type}${info.semantic !== "generic" ? ", " + info.semantic : ""}]`;
    })
    .join(", ");

  // ── Call 1: Meta (title, summary, insights, slicers) ──────────────────
  let meta = null;
  if (apiKey) {
    try {
      meta = await groqJSON(apiKey, [{
        role: "user",
        content: `Dataset domain: ${domain}. Columns: ${colList}. Rows: ${analysis.totalRows}.
Return JSON:
{"title":"...","subtitle":"...","executiveSummary":"2-3 sentences","kpiInsights":["...","...","..."],"recommendations":["...","...","..."],"slicers":["col1","col2"],"storyPoints":["...","...","...","..."]}
slicers must be category column names from: ${categoryCols.join(", ")}.`,
      }], 800);
    } catch (e) {
      console.warn("Meta call failed, using fallback", e.message);
    }
  }

  // ── Call 2: Charts (split into batches of 4 to avoid truncation) ───────
  let aiCharts = [];
  if (apiKey) {
    try {
      // First batch: time-based and top-category charts
      const batch1 = await groqJSON(apiKey, [{
        role: "user",
        content: `You are a BI expert. Dataset: ${domain}, columns: ${colList}.
Date columns: ${dateCols.join(", ") || "none"}.
Numeric columns: ${numericCols.join(", ")}.
Category columns: ${categoryCols.join(", ")}.

Return a JSON array of exactly 4 charts. Use ONLY column names from the list above.
Each chart: {"id":"c1","type":"area|bar|line|donut|treemap|scatter","title":"...","insight":"...","xCol":"exact_col","yCol":"exact_col","aggregation":"sum|avg|count"}
Focus on: time trends and top category breakdowns.`,
      }], 1000);
      if (Array.isArray(batch1)) aiCharts.push(...batch1);

      // Second batch: distribution and correlation charts
      const batch2 = await groqJSON(apiKey, [{
        role: "user",
        content: `Dataset: ${domain}, columns: ${colList}.
Return a JSON array of exactly 4 MORE charts (different from typical trend/bar charts).
Each chart: {"id":"c5","type":"donut|treemap|scatter|heatmap|bar","title":"...","insight":"...","xCol":"exact_col","yCol":"exact_col","aggregation":"sum|avg|count"}
Focus on: distribution, composition, correlation, ranking. Use ONLY exact column names from: ${colList}.`,
      }], 1000);
      if (Array.isArray(batch2)) aiCharts.push(...batch2);
    } catch (e) {
      console.warn("Chart calls failed, using fallback charts", e.message);
    }
  }

  // ── Always build fallback charts (guaranteed from actual columns) ──────
  const fallbackCharts = buildFallbackCharts(analysis);

  // ── Merge: AI charts first (remapped), then fill with fallback ────────
  let finalCharts = [];
  if (aiCharts.length > 0) {
    const remapped = remapChartColumns(aiCharts, meaningfulColumns);
    finalCharts = remapped;
    // Deduplicate: add fallback charts whose xCol+yCol pair isn't already covered
    const usedPairs = new Set(finalCharts.map(c => `${c.xCol}|${c.yCol}`));
    for (const fc of fallbackCharts) {
      if (!usedPairs.has(`${fc.xCol}|${fc.yCol}`)) {
        finalCharts.push({ ...fc, id: `chart_fb_${fc.id}` });
        usedPairs.add(`${fc.xCol}|${fc.yCol}`);
      }
    }
  } else {
    // All fallback
    finalCharts = fallbackCharts;
  }

  // Assign clean IDs
  finalCharts = finalCharts.map((c, i) => ({ ...c, id: `chart_${i + 1}` }));

  return {
    title: meta?.title || `${domain} Dashboard`,
    subtitle: meta?.subtitle || "AI-powered executive analytics",
    domain,
    executiveSummary: meta?.executiveSummary || `This ${domain} dashboard covers ${analysis.totalRows} records with ${meaningfulColumns.length} key metrics.`,
    kpiInsights: meta?.kpiInsights || ["Review top metrics regularly.", "Compare across segments.", "Focus on high-impact areas."],
    recommendations: meta?.recommendations || ["Investigate underperformers.", "Replicate success patterns.", "Set KPI alerts."],
    charts: finalCharts,
    slicers: meta?.slicers?.length
      ? meta.slicers.map(s => findBestColumn(s, categoryCols)).filter(Boolean)
      : categoryCols.slice(0, 4),
    storyPoints: meta?.storyPoints || ["Performance overview shows key patterns.", "Category breakdown highlights opportunities.", "Trend analysis reveals growth trajectory.", "Focus on actionable recommendations."],
  };
}

// ─── Build chart data from analysis ──────────────────────────────────────
export function buildChartData(chart, analysis) {
  const { data, columnAnalysis } = analysis;
  const { type, xCol, yCol, aggregation } = chart;

  if (!xCol || !data) return [];
  if (!columnAnalysis[xCol]) {
    console.warn(`buildChartData: xCol "${xCol}" not in columnAnalysis`);
    return [];
  }

  const xInfo = columnAnalysis[xCol];

  if (type === "scatter") {
    if (!yCol || !columnAnalysis[yCol]) return [];
    return data
      .filter(row => row[xCol] !== undefined && row[yCol] !== undefined)
      .map(row => ({ x: Number(row[xCol]) || 0, y: Number(row[yCol]) || 0, name: String(row[xCol]) }))
      .slice(0, 200);
  }

  if (xInfo?.type === "date" && yCol && columnAnalysis[yCol]) {
    const ts = aggregateByDate(data, xCol, yCol);
    if (type === "area" || type === "line") {
      return [...ts, ...generateForecast(ts, 4)];
    }
    return ts.map(d => ({ name: d.date, value: d.value }));
  }

  if (yCol && columnAnalysis[yCol]) {
    return aggregateBy(data, xCol, yCol, aggregation || "sum")
      .map(d => ({ name: d.name, value: d.value }));
  }

  // Count-based
  const counts = {};
  data.forEach(row => {
    const key = String(row[xCol] || "Unknown");
    counts[key] = (counts[key] || 0) + 1;
  });
  return Object.entries(counts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 12);
}

// ─── Add Chart: next best visualization ──────────────────────────────────
export async function generateNextBestChart(analysis, existingCharts) {
  const apiKey = localStorage.getItem("groq_api_key");
  const { meaningfulColumns, numericCols, categoryCols, dateCols } = analysis;
  const usedPairs = existingCharts.map(c => `${c.xCol}+${c.yCol}`).join(", ");

  try {
    const chart = await groqJSON(apiKey, [{
      role: "user",
      content: `BI dashboard for ${analysis.domain}. Existing pairs: ${usedPairs}.
Available columns: ${meaningfulColumns.join(", ")}.
Suggest ONE new chart not already covered. Return a single JSON object:
{"id":"chart_new","type":"bar|line|area|donut|treemap|scatter","title":"...","insight":"...","xCol":"exact_col","yCol":"exact_col","aggregation":"sum|avg|count","narrative":"why this adds value"}
Use ONLY exact column names from: ${meaningfulColumns.join(", ")}.`,
    }], 600);
    if (chart && !Array.isArray(chart)) {
      const remapped = remapChartColumns([chart], meaningfulColumns);
      return remapped[0] || null;
    }
  } catch (e) {
    console.error("Next chart error:", e);
  }
  return null;
}

// ─── AI Insights ─────────────────────────────────────────────────────────
export async function generateInsights(analysis, dashboardConfig) {
  const apiKey = localStorage.getItem("groq_api_key");
  const { domain, totalRows, numericCols, columnAnalysis } = analysis;
  const metrics = numericCols.slice(0, 4).map(col => {
    const info = columnAnalysis[col];
    return `${formatLabel(col)}: total=${info.sum?.toFixed(0)}, avg=${info.avg?.toFixed(1)}`;
  }).join("; ");

  try {
    const result = await groqJSON(apiKey, [{
      role: "user",
      content: `Business analyst for ${domain} dashboard. ${totalRows} rows. Metrics: ${metrics}.
Return JSON: {"executiveStory":"4-5 sentences for C-suite","anomalies":["...","..."],"opportunities":["...","...","..."],"risks":["...","..."],"nextActions":["...","...","..."],"benchmarkContext":"industry comparison"}`,
    }], 800);
    return result || getFallbackInsights(dashboardConfig);
  } catch {
    return getFallbackInsights(dashboardConfig);
  }
}

function getFallbackInsights(dashboardConfig) {
  return {
    executiveStory: dashboardConfig?.executiveSummary || "Dashboard loaded with comprehensive analytics.",
    anomalies: ["Monitor outlier values in key metrics.", "Check for seasonal anomalies."],
    opportunities: ["Expand high-performing segments.", "Optimize underperforming categories.", "Leverage top regions for growth."],
    risks: ["Watch for declining trends.", "Monitor cost increases."],
    nextActions: ["Schedule stakeholder review.", "Set KPI thresholds.", "Export report."],
    benchmarkContext: "Metrics align with typical industry patterns.",
  };
}

// ─── AI Chat ──────────────────────────────────────────────────────────────
export async function answerBusinessQuestion(question, analysis, dashboardConfig) {
  const apiKey = localStorage.getItem("groq_api_key");
  const { domain, totalRows, numericCols, categoryCols, columnAnalysis } = analysis;
  const colInfo = [...numericCols, ...categoryCols].slice(0, 8).map(col => {
    const info = columnAnalysis[col];
    return `${col}: ${info.semantic}${info.sum ? `, sum=${info.sum.toFixed(0)}` : ""}`;
  }).join("; ");

  try {
    return await groqJSON(apiKey, [{
      role: "user",
      content: `Analytics assistant for ${domain} (${totalRows} rows). Columns: ${colInfo}.
Question: "${question}"
Return JSON: {"answer":"3-5 sentence data-driven answer","keyMetric":"most relevant metric","recommendation":"one action","confidence":"high|medium|low"}`,
    }], 600) || { answer: "Could not analyze. Check your API key.", keyMetric: "", recommendation: "", confidence: "low" };
  } catch (e) {
    return { answer: e.message, keyMetric: "", recommendation: "", confidence: "low" };
  }
}

// ─── Synthetic Dataset Generator ─────────────────────────────────────────
export async function generateSyntheticDataset(userPrompt) {
  const apiKey = localStorage.getItem("groq_api_key");
  if (!apiKey) throw new Error("No Groq API key set.");

  const topic = userPrompt.trim().slice(0, 200);

  // Call 1: Schema
  const schemaText = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      max_tokens: 600,
      temperature: 0.3,
      messages: [
        { role: "system", content: "Output ONLY valid raw JSON. No markdown. No explanation." },
        { role: "user", content: `For a "${topic}" business dataset, define columns. Return:
{"name":"dataset name","description":"what it is","columns":[{"key":"sale_date","type":"date"},{"key":"region","type":"category","values":["A","B","C"]},{"key":"revenue","type":"number","min":1000,"max":50000}]}
Use 1 date column, 2-3 category columns, 2-3 numeric columns. Realistic for: ${topic}.` },
      ],
    }),
  }).then(r => r.json()).then(d => d.choices?.[0]?.message?.content?.trim() || "");

  const schema = extractJSON(schemaText);
  if (!schema?.columns?.length) throw new Error("Schema generation failed. Please try again.");

  // Call 2: Rows
  const colDesc = schema.columns.map(c => {
    if (c.type === "date") return `"${c.key}": YYYY-MM-DD between 2023-01-01 and 2024-12-01`;
    if (c.type === "category") return `"${c.key}": one of ${JSON.stringify(c.values)}`;
    return `"${c.key}": number ${c.min}-${c.max}`;
  }).join(", ");

  const rowsText = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      max_tokens: 2500,
      temperature: 0.4,
      messages: [
        { role: "system", content: "Output ONLY a valid raw JSON array. No markdown. No explanation. Start with [." },
        { role: "user", content: `Generate exactly 30 rows for "${topic}". Fields: ${colDesc}. Return ONLY the JSON array.` },
      ],
    }),
  }).then(r => r.json()).then(d => d.choices?.[0]?.message?.content?.trim() || "");

  const rows = extractJSON(rowsText);
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("Row generation failed. Please try again.");

  return { name: schema.name || topic, description: schema.description || topic, rows };
}

// ─── Chart Editor ─────────────────────────────────────────────────────────
export async function modifyChart(chart, instruction, analysis) {
  const apiKey = localStorage.getItem("groq_api_key");
  const { meaningfulColumns, numericCols, categoryCols, dateCols } = analysis;

  try {
    const updated = await groqJSON(apiKey, [{
      role: "user",
      content: `Modify this chart: ${JSON.stringify(chart)}.
Instruction: "${instruction}".
Available columns — numeric: ${numericCols.join(", ")}; category: ${categoryCols.join(", ")}; date: ${dateCols.join(", ")}.
Return the full modified chart JSON. Keep the same id. Use ONLY exact column names listed above.`,
    }], 500);
    if (updated && !Array.isArray(updated)) {
      const remapped = remapChartColumns([updated], meaningfulColumns);
      return remapped[0] || chart;
    }
  } catch (e) {
    console.error("Chart edit error:", e);
  }
  return chart;
}
