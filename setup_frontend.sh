#!/usr/bin/env bash
set -e

echo "=== WhatsApp Lead CRM — Frontend Setup ==="

cd "$(dirname "$0")/frontend"
npm install

echo ""
echo "✅ Frontend setup complete."
echo "   Run:  cd frontend && npm run dev"
