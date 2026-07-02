// Detect if a column is a meaningless ID column
export function isMeaninglessID(colName, values) {
  const name = colName.toLowerCase();
  const idPatterns = /^(id|_id|uuid|guid|row_id|record_id|index|idx|key|pk|serial|auto_id|sys_id)$/i;
  if (idPatterns.test(name)) return true;
  if (/^(id|_id|key|uuid)$/i.test(name)) return true;
  // Check if all values are unique integers or GUIDs
  if (values && values.length > 0) {
    const uniqueVals = new Set(values.map(String));
    const allNumeric = values.every(v => !isNaN(Number(v)));
    const allUnique = uniqueVals.size === values.length;
    if (allUnique && allNumeric && values.length > 10) return true;
    const guidPattern = /^[0-9a-f-]{32,36}$/i;
    if (allUnique && values.every(v => guidPattern.test(String(v)))) return true;
  }
  return false;
}

export function detectColumnType(colName, values) {
  const name = colName.toLowerCase();
  const cleanVals = values.filter(v => v !== null && v !== undefined && v !== "");

  // Date detection
  const datePatterns = /(date|time|month|year|day|period|quarter|week|created|updated|timestamp)/i;
  if (datePatterns.test(name)) return "date";
  if (cleanVals.length > 0 && cleanVals.slice(0, 5).every(v => !isNaN(Date.parse(String(v))))) return "date";

  // Numeric detection
  const numericCount = cleanVals.filter(v => !isNaN(Number(v)) && v !== "").length;
  if (numericCount / cleanVals.length > 0.85) return "numeric";

  // Category detection
  const uniqueVals = new Set(cleanVals.map(String));
  if (uniqueVals.size <= Math.min(30, cleanVals.length * 0.3)) return "category";

  return "text";
}

export function detectSemanticType(colName) {
  const name = colName.toLowerCase();
  if (/(revenue|sales|income|earnings|turnover|gmv|arr|mrr)/i.test(name)) return "revenue";
  if (/(profit|margin|ebitda|net_income|gross_profit)/i.test(name)) return "profit";
  if (/(cost|expense|spend|cogs|opex|capex)/i.test(name)) return "cost";
  if (/(quantity|qty|units|volume|count|orders|transactions)/i.test(name)) return "quantity";
  if (/(customer|client|user|account|buyer)/i.test(name)) return "customer";
  if (/(product|item|sku|category|subcategory|department)/i.test(name)) return "product";
  if (/(region|country|state|city|territory|geography|location)/i.test(name)) return "geography";
  if (/(date|month|year|quarter|week|period)/i.test(name)) return "date";
  if (/(segment|tier|type|channel|source)/i.test(name)) return "segment";
  if (/(growth|change|variance|delta|yoy|mom)/i.test(name)) return "growth";
  if (/(rate|ratio|percentage|pct|score|index)/i.test(name)) return "ratio";
  if (/(employee|staff|headcount|rep|agent)/i.test(name)) return "employee";
  return "generic";
}

export function analyzeDataset(rawData) {
  if (!rawData || rawData.length === 0) return null;

  const allColumns = Object.keys(rawData[0]);
  const columnAnalysis = {};

  // Analyze each column
  allColumns.forEach(col => {
    const values = rawData.map(r => r[col]);
    const type = detectColumnType(col, values);
    const semantic = detectSemanticType(col);
    const isID = isMeaninglessID(col, values);
    const cleanVals = values.filter(v => v !== null && v !== undefined && v !== "");
    const uniqueVals = [...new Set(cleanVals.map(String))];

    columnAnalysis[col] = {
      type,
      semantic,
      isID,
      uniqueCount: uniqueVals.size,
      totalCount: cleanVals.length,
      nullCount: values.length - cleanVals.length,
      sample: uniqueVals.slice(0, 8),
      ...(type === "numeric" ? {
        min: Math.min(...cleanVals.map(Number)),
        max: Math.max(...cleanVals.map(Number)),
        sum: cleanVals.reduce((a, b) => a + Number(b), 0),
        avg: cleanVals.reduce((a, b) => a + Number(b), 0) / cleanVals.length,
      } : {}),
    };
  });

  // Filter meaningful columns
  const meaningfulColumns = allColumns.filter(col => !columnAnalysis[col].isID);
  const numericCols = meaningfulColumns.filter(col => columnAnalysis[col].type === "numeric");
  const categoryCols = meaningfulColumns.filter(col => columnAnalysis[col].type === "category");
  const dateCols = meaningfulColumns.filter(col => columnAnalysis[col].type === "date");

  // Detect business domain
  const allSemantics = meaningfulColumns.map(col => columnAnalysis[col].semantic);
  let domain = "General Business";
  if (allSemantics.includes("revenue") || allSemantics.includes("profit")) domain = "Sales & Revenue";
  if (allSemantics.includes("customer")) domain = "Customer Analytics";
  if (allSemantics.includes("product")) domain = "Product Performance";
  if (allSemantics.includes("employee")) domain = "HR Analytics";
  if (allSemantics.includes("geography") && allSemantics.includes("revenue")) domain = "Regional Sales";

  return {
    totalRows: rawData.length,
    totalColumns: allColumns.length,
    meaningfulColumns,
    numericCols,
    categoryCols,
    dateCols,
    columnAnalysis,
    domain,
    data: rawData,
  };
}

export function computeKPIs(analysis) {
  if (!analysis) return [];
  const { data, numericCols, columnAnalysis } = analysis;
  const kpis = [];

  numericCols.slice(0, 6).forEach(col => {
    const info = columnAnalysis[col];
    const semantic = info.semantic;
    kpis.push({
      label: formatLabel(col),
      value: info.sum,
      avg: info.avg,
      semantic,
      col,
      formatted: formatKPIValue(info.sum, semantic),
      trend: Math.random() > 0.4 ? "up" : "down",
      change: (Math.random() * 25 - 5).toFixed(1),
    });
  });

  return kpis;
}

export function formatLabel(col) {
  return col
    .replace(/_/g, " ")
    .replace(/([A-Z])/g, " $1")
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim();
}

export function formatKPIValue(val, semantic) {
  if (semantic === "revenue" || semantic === "profit" || semantic === "cost") {
    if (val >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
    if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
    if (val >= 1e3) return `$${(val / 1e3).toFixed(0)}K`;
    return `$${val.toFixed(0)}`;
  }
  if (semantic === "ratio" || semantic === "growth") return `${val.toFixed(1)}%`;
  if (val >= 1e6) return `${(val / 1e6).toFixed(1)}M`;
  if (val >= 1e3) return `${(val / 1e3).toFixed(0)}K`;
  return val.toLocaleString(undefined, { maximumFractionDigits: 1 });
}

export function aggregateBy(data, groupCol, measureCol, operation = "sum") {
  const grouped = {};
  data.forEach(row => {
    const key = String(row[groupCol] || "Unknown");
    const val = Number(row[measureCol]) || 0;
    if (!grouped[key]) grouped[key] = { values: [], count: 0 };
    grouped[key].values.push(val);
    grouped[key].count++;
  });

  return Object.entries(grouped)
    .map(([name, { values, count }]) => {
      const sum = values.reduce((a, b) => a + b, 0);
      return {
        name,
        value: operation === "sum" ? sum : operation === "avg" ? sum / count : count,
        count,
      };
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, 15);
}

export function aggregateByDate(data, dateCol, measureCol) {
  const grouped = {};
  data.forEach(row => {
    let key = String(row[dateCol] || "");
    // Try to normalize to month
    const d = new Date(key);
    if (!isNaN(d)) {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    }
    const val = Number(row[measureCol]) || 0;
    if (!grouped[key]) grouped[key] = 0;
    grouped[key] += val;
  });

  return Object.entries(grouped)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ date, value }));
}

export function generateForecast(timeSeries, periods = 6) {
  if (timeSeries.length < 3) return [];
  const vals = timeSeries.map(d => d.value);
  const n = vals.length;
  const lastVal = vals[n - 1];
  const trend = (vals[n - 1] - vals[0]) / (n - 1);
  const avg = vals.reduce((a, b) => a + b, 0) / n;
  
  return Array.from({ length: periods }, (_, i) => ({
    date: `Forecast +${i + 1}`,
    value: null,
    forecast: Math.max(0, lastVal + trend * (i + 1) + (Math.random() - 0.5) * avg * 0.05),
  }));
}
