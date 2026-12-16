# Acropolis Institute of Technology & Research (AITR) — Website, RAG Chatbot & Admin Panel

A full-stack institutional web platform for **Acropolis Institute of Technology and Research (AITR), Indore**, featuring:

1. **Public College Website (`frontend/`)**: React + Vite + Tailwind CSS + Framer Motion.
2. **RAG-Powered AI Chatbot (`frontend/src/components/ChatbotWidget.jsx` + `backend/`)**: Grounded in official college PDFs using **Google Gemini (`gemini-3.5-flash-lite` + `gemini-embedding-001`)** and **Supabase `pgvector`**.
3. **Separate PDF Management Admin Panel (`admin/`)**: Standalone Vite app (not linked in public navigation) for uploading, replacing, and deleting college PDFs.

---

## Project Structure

```text
├── backend/                  # FastAPI + Gemini + Supabase RAG backend
│   ├── app/
│   │   ├── main.py           # FastAPI entry point & CORS
│   │   ├── config.py         # Environment-based settings
│   │   ├── routers/          # /api/chat & /api/admin endpoints
│   │   └── services/         # PDF extraction, chunking, embeddings, RAG
│   ├── requirements.txt
│   └── .env.example
├── frontend/                 # Public AITR website + floating RAG chatbot
│   ├── src/
│   │   ├── components/       # Navbar, Footer, ChatbotWidget
│   │   ├── data/             # Verified AITR institutional data
│   │   └── pages/            # Home, About, Academics, Admissions, Placements, Campus Life, Contact
│   └── .env.example
├── admin/                    # Separate Admin Panel (dummy login for demo)
│   ├── src/App.jsx
│   └── .env.example
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
└── render.yaml               # Render free-tier deployment blueprint
```

---

## Security & Demonstration Notice (Admin Panel)

> **IMPORTANT:** As requested for this demonstration, the Admin Panel (`admin/`) uses a **dummy login screen** without real authentication, password verification, or user roles.
>
> **Do NOT expose unauthenticated `/api/admin/*` endpoints in a public production deployment.** An unknown URL is **not** real security. Before going live for real institutional administration, add proper authentication (e.g., Supabase Auth JWT verification or API gateway protection) to all `/api/admin/*` routes.

---

## Step 1: Configure Supabase (Free Tier)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard, paste the entire contents of [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql), and click **Run**.
   - This enables `pgvector`, creates `documents` and `document_chunks` tables, creates the `match_document_chunks` RPC function, and creates the private `college-documents` Storage bucket.
3. Go to **Project Settings → API** and copy:
   - **Project URL** (`SUPABASE_URL`)
   - **service_role** secret key (`SUPABASE_SERVICE_ROLE_KEY`) — **keep this backend-only; never put it in `frontend/` or `admin/`.**

---

## Step 2: Configure Google Gemini API (Free Tier)

1. Get a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).
2. Set it as `GEMINI_API_KEY` in `backend/.env`.

---

## Step 3: Local Development Setup

### Prerequisites
- **Python 3.11+**
- **Node.js 20+ (LTS)** and **npm**

### 1. Start the Backend (`localhost:8000`)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env with your GEMINI_API_KEY, SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY
uvicorn app.main:app --reload --port 8000
```

### 2. Start the Public Website (`localhost:5173`)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### 3. Start the Separate Admin Panel (`localhost:5174`)
```bash
cd admin
cp .env.example .env
npm install
npm run dev
```

---

## Step 4: Deployment (Free-Tier Architecture)

1. **Backend on Render:**
   - Connect this GitHub repo to [Render](https://render.com) using `render.yaml` (or create a Web Service with `rootDir: backend`, `buildCommand: pip install -r requirements.txt`, `startCommand: uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
   - Add environment variables: `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `CORS_ORIGINS` (comma-separated URLs of your two Cloudflare Pages sites).
   - *Free-tier note:* Render free instances sleep after 15 minutes of inactivity, causing a ~30–50s cold start on the first request.

2. **Public Website on Cloudflare Pages:**
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `VITE_API_BASE_URL=https://your-render-backend.onrender.com`

3. **Separate Admin Panel on Cloudflare Pages:**
   - Create a **second** Cloudflare Pages project from the same repo:
   - Root directory: `admin`
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `VITE_API_BASE_URL=https://your-render-backend.onrender.com`

4. **Free-Tier Limits to Watch:**
   - **Supabase:** 500 MB database, 1 GB file storage; free projects pause after 7 days of inactivity.
   - **Gemini API:** Free tier has requests-per-minute and tokens-per-minute quotas; batch uploads of very large PDFs should be done one or two at a time.
   - **Cloudflare Pages:** Unlimited bandwidth, 500 builds/month.
