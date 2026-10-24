#!/usr/bin/env bash
set -e

# Antigravity Expense Tracker Runner
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
cd "$DIR"

echo "=== Starting Personal Expense Tracker ==="

# 1. Start Backend
echo "Starting FastAPI backend on http://127.0.0.1:8000 ..."
PYTHONPATH="$DIR/backend" "$DIR/backend/venv/bin/uvicorn" app.main:app --host 127.0.0.1 --port 8000 &
BACKEND_PID=$!

# 2. Start Frontend
echo "Starting React frontend on http://localhost:5173 ..."
(cd "$DIR/frontend" && npm run dev) &
FRONTEND_PID=$!

cleanup() {
    echo ""
    echo "Stopping servers..."
    kill $BACKEND_PID 2>/dev/null || true
    kill $FRONTEND_PID 2>/dev/null || true
    echo "Done."
}

trap cleanup INT TERM EXIT

wait
