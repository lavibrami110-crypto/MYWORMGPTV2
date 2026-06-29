# MYWORMGPTV2 — Deployable server
Added so you can add/remove credits,
ALL MADE BY A 13 YEAR OLD.
please add comments for improvement. 

PERM KEY FOR NOW IS: AB492MD291

This repository contains the WORMGPT frontend and a small Node/Express server that serves static files and provides mock `/api/*` endpoints.

Quick local run

```bash
# install deps
npm install

# start server
npm start

# open http://localhost:3000
```

Deploy to Render (recommended)

1. Push this repo to GitHub.
2. Create a new Web Service on Render and connect your GitHub repo.
3. Set the build/start command to `npm install && npm start` (Render auto-installs if detected).
4. Once deployed, configure a custom domain in Render and add a DNS `CNAME`/`A` record as instructed.

Notes
- The server currently returns mock responses for `/api/chat` and `/api/image` — replace with real model integration.
- Move sensitive values (access keys, API tokens) to server-side environment variables and do not embed them in client-side `script.js`.
