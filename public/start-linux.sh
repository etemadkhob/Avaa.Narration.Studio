#!/usr/bin/env bash
# Avaa Narration Studio - run locally (no build, no server deps)
cd "$(dirname "$0")" || exit 1
echo ""
echo "  Avaa Narration Studio"
echo "  http://localhost:8787"
echo ""
URL="http://localhost:8787/index.html"
( (command -v xdg-open >/dev/null && sleep 1 && xdg-open "$URL") || (command -v open >/dev/null && sleep 1 && open "$URL") ) >/dev/null 2>&1 &
python3 -m http.server 8787 || python -m http.server 8787 || node scripts/serve.js 8787
