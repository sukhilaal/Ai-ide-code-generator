# Your Ai-IDE (Multi-Agent Code Editor)

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_App-D7FF5A?style=for-the-badge&logo=vercel&logoColor=09090B)](https://ai-ide-code-generator.vercel.app)
[![Backend API](https://img.shields.io/badge/Backend_API-Render_Live-0C75CC?style=for-the-badge&logo=render&logoColor=white)](https://ai-ide-backend-lcpp.onrender.com/health)
[![GitHub Repo](https://img.shields.io/badge/Visibility-Public-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/sukhilaal/ai-ide-code-generator)

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2-764ABC?logo=redux&logoColor=white)
![Monaco Editor](https://img.shields.io/badge/Monaco_Editor-VS_Code-007ACC?logo=visualstudiocode&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-ESM-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-ioredis-DC382D?logo=redis&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth-FFCA28?logo=firebase&logoColor=black)
![LangGraph](https://img.shields.io/badge/LangGraph.js-AI_Agent-1C3C3C)
![OpenRouter](https://img.shields.io/badge/OpenRouter-DeepSeek-4F46E5)
![Socket.IO](https://img.shields.io/badge/Socket.IO-Terminal-010101?logo=socketdotio&logoColor=white)
![Razorpay](https://img.shields.io/badge/Razorpay-Payments-0C2451?logo=razorpay&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Microservices-2496ED?logo=docker&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Frontend_Deploy-000000?logo=vercel&logoColor=white)

A browser IDE combining a VS Code-style Monaco editor, an AI coding agent (OpenRouter / DeepSeek), live static HTML/CSS/JS preview, integrated xterm.js + `node-pty` terminal, Firebase Google Auth, Redis sessions, and Razorpay credit billing.

## Verification & LLM Agent Checks

| Check | Status | Details |
|---|---|---|
| **Live Microservices Health (`/health/services`)** | ✅ `6/6` (200 OK) | `auth`, `project`, `file`, `ai`, `terminal`, `payment` all healthy on Render |
| **Frontend Production Build (`vite build`)** | ✅ Pass | Deployed live on Vercel with zero build errors |
| **Backend JS Syntax Check (`node --check`)** | ✅ `23/23` Pass | All gateway, shared, and service modules verified |
| **Structured File-Creation Protocol** | ✅ Verified | Server-side `<file path="...">` writer creates real folders/files inside the project root (no raw chat dumps, no invented IDs) |
| **Live Terminal (`Socket.IO` + `node-pty`)** | ✅ Verified | Authenticated session cookie, interactive `bash` shell, workspace sync from MongoDB |
| **One-Click `Run` & Static Preview** | ✅ Verified | Auto-saves dirty tabs and bundles HTML/CSS/JS into a sandboxed iframe |

> *Note: Automated quantitative LLM benchmark evals (e.g., HumanEval / SWE-bench pass rates) have not yet been run against this deployment. Model ID is configurable via `OPENROUTER_MODEL`.*

## Architecture

```
frontend/                 React (Vite), Tailwind v4, Redux Toolkit, Monaco, xterm.js
backend/
  gateway/        :8000   Only public backend entry point (session auth + http-proxy + WS)
  shared/                 Shared Redis, MongoDB, models, middleware, path safety utils
  services/auth/  :8001   Firebase Admin verification + Redis 7-day sessions
  services/project/:8002  Project CRUD, star/unstar, Redis cache + invalidation
  services/file/  :8003   File/folder CRUD, nested tree, recursive delete
  services/ai/    :8004   LangGraph.js agent + Zod tools + OpenRouter SSE streaming
  services/terminal/:8005 Socket.IO + node-pty shell synced from MongoDB
  services/payment/:8006  Razorpay order creation, HMAC verification, atomic credits
  docker-compose.yml      Local Redis & MongoDB
```

## Quick Start (Local Development)

1. Start Redis & MongoDB (or use MongoDB Atlas + hosted Redis):
   ```bash
   cd backend
   docker compose up -d
   ```
2. Copy each `.env.example` to `.env` and fill in your real keys (make sure `INTERNAL_SERVICE_SECRET` is identical across all backend services).
3. Start each backend service (in separate terminals):
   - `backend/gateway` -> `npm run dev`
   - `backend/services/auth` -> `npm run dev`
   - `backend/services/project` -> `npm run dev`
   - `backend/services/file` -> `npm run dev`
   - `backend/services/ai` -> `npm run dev`
   - `backend/services/terminal` -> `npm run dev`
   - `backend/services/payment` -> `npm run dev`
4. Start the frontend:
   ```bash
   cd frontend
   npm run dev
   ```

## Security Notes
- Internal services reject requests without the matching `x-internal-secret` header injected by the Gateway.
- Client-supplied `x-user-id` and `x-internal-secret` headers are stripped at the Gateway.
- Socket.IO terminal connections authenticate with the httpOnly session cookie backed by Redis.
- **Keep the terminal service local-only until workspaces run inside isolated, unprivileged containers with resource and time limits.**
