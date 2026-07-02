#!/bin/bash
set -e

echo ""
echo "╔═══════════════════════════════════════════╗"
echo "║   🧱 Bricks AI Analytics Platform         ║"
echo "║   Powered by Groq Compound Beta           ║"
echo "╚═══════════════════════════════════════════╝"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
  echo "❌ Node.js not found. Please install Node.js 16+ from https://nodejs.org"
  exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
  echo "❌ Node.js 16+ required. Current: $(node -v)"
  exit 1
fi

echo "✅ Node.js $(node -v) detected"
echo ""
echo "📦 Installing dependencies..."
npm install

echo ""
echo "🚀 Starting Bricks AI..."
echo ""
echo "📋 First time setup:"
echo "   1. App opens at http://localhost:3000"
echo "   2. Click Settings ⚙️  (bottom sidebar)"
echo "   3. Enter your Groq API key (free at console.groq.com)"
echo "   4. Upload a CSV/Excel file OR use 'Generate Data'"
echo ""

npm start
