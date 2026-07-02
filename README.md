# 🧱 Bricks AI Analytics Platform

A production-grade BI analytics platform powered by **Groq Compound Beta** LLM — combining Bricks AI + Power BI + Tableau capabilities in one app.

## ✨ Features

- **Instant Dashboards** — Upload CSV/Excel and get a full executive dashboard in seconds
- **AI Chart Selection** — Groq picks the best chart types based on your data semantics
- **KPI Detection** — Automatically identifies revenue, profit, cost, quantity, and other business metrics
- **Executive Storytelling** — Narrative insights written for C-suite audiences
- **Forecasting** — AI-powered trend prediction with visual forecast overlays
- **AI Chat Assistant** — Ask business questions conversationally about your data
- **Smart Slicers** — Dynamic cross-filtering by region, category, date, segment, etc.
- **Add Chart Button** — AI adds the next best visualization automatically
- **Chart Editor** — Edit charts with natural language prompts
- **Dataset Generator** — Create realistic synthetic datasets from text descriptions
- **Anomaly Detection** — Automatically flags outliers and risks
- **ID Column Removal** — Strips meaningless ID/UUID columns automatically

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ and npm
- Free Groq API key from [console.groq.com](https://console.groq.com)

### Installation & Run

```bash
cd bricks-ai
npm install
npm start
```

The app opens at **http://localhost:3000**

### First Steps

1. Click **Settings** (bottom of sidebar) → Enter your Groq API key
2. **Upload a CSV/Excel file** → Dashboard generates automatically
3. Or click **Generate Data** → Describe a dataset → Get instant data + dashboard

## 📊 Supported Chart Types

| Type | Best For |
|------|----------|
| Area | Trends over time with forecasting |
| Line | Time series comparison |
| Bar | Category comparison, rankings |
| Donut | Share / composition |
| Treemap | Hierarchical breakdown |
| Scatter | Correlation analysis |
| Heatmap | Intensity patterns |

## 🔧 Architecture

```
src/
├── App.js                    # Main orchestrator
├── components/
│   ├── KPICard.js           # Animated KPI metric cards
│   ├── SmartChart.js        # Multi-type chart renderer (Recharts)
│   ├── AIAssistant.js       # Groq-powered chat interface
│   ├── InsightsPanel.js     # Executive insights & story
│   ├── DatasetGenerator.js  # Synthetic data creator
│   └── ChartEditModal.js    # AI chart editor
└── utils/
    ├── groqService.js        # Groq API client (compound-beta)
    ├── dataAnalysis.js       # Column detection, KPI computation
    └── dashboardGenerator.js # Dashboard config, chart data, insights
```

## 🤖 Groq Model

Uses **`compound-beta`** — Groq's most capable compound reasoning model with web search capabilities.

## 📁 Sample Datasets to Try

1. Sales data with date, region, product, revenue, profit columns
2. Customer data with segment, country, orders, LTV, churn
3. HR data with department, tenure, salary, performance score
4. Use the built-in **Dataset Generator** to create any domain

## 🎨 Design

Dark executive theme with:
- Syne font (headings) + DM Sans (body)
- Semantic color coding (green=revenue, blue=profit, red=cost)
- Glassmorphic card design
- Smooth animations and micro-interactions

---

Built with React, Recharts, Groq Compound Beta, PapaParse, SheetJS
