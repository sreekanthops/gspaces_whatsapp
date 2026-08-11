#!/usr/bin/env bash
set -e

echo "=== WhatsApp Lead CRM — Backend Setup ==="

cd "$(dirname "$0")/backend"

python3 -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt

if [ ! -f .env ]; then
  cp .env.example .env
  echo ""
  echo "⚠️  Created backend/.env from example."
  echo "   Edit it and fill in your API keys before starting."
  echo ""
fi

echo ""
echo "✅ Backend setup complete."
echo "   Run:  cd backend && source .venv/bin/activate && uvicorn app.main:app --reload"
