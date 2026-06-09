#  Smart Business Suite — AI-Powered Platform for SMEs

> **Lunar Hack 2.0** · ATIA Club FST · Faculté des Sciences de Tunis

An AI platform that turns any SME into a "smart business" — combining real-time analytics, a RAG-grounded conversational sales agent, an AI marketing studio, and end-to-end automation via n8n.

Demo company: **PixelCraft Agency**, a digital agency in Tunis serving SME clients.

---

##  The Three Pillars

| # | Pillar | What it does |
|---|--------|-------------|
| 01 |  **Smart Analytics Dashboard** | Real-time KPIs, revenue trends, client health, churn alerts, and AI-generated insights |
| 02 |  **Sales Intelligence Agent** | RAG-grounded conversational AI ("Nova") that qualifies leads, detects needs, generates pitches from real pricing/case studies, and fires automations |
| 03 |  **Marketing AI Assistant** | Generates captions (3 tones), local hashtags, best posting time, and a visual brief — optionally auto-scheduled |

Plus a cross-cutting **Automation layer** (n8n) and a **RAG knowledge base**.

---

##  Architecture

```
┌──────────────┐     ┌───────────────┐     ┌────────────────────┐     ┌──────────────┐
│   React      │────▶│  Node.js      │────▶│  Python LLM        │────▶│  Ollama      │
│  Frontend    │     │  Express API  │     │  FastAPI+LangChain │     │  llama3:70b  │
│  :5173       │◀────│  :5000        │◀────│  :8000             │     │  +embeddings │
└──────────────┘     └───────┬───────┘     └─────┬──────────┬───┘     └──────────────┘
                             │                    │          │
                      ┌──────▼──────┐    ┌────────▼───┐  ┌──▼──────────┐
                      │  MongoDB    │    │  ChromaDB  │  │   n8n       │
                      │  :27017     │    │  (RAG)     │  │   :5678     │
                      └─────────────┘    └────────────┘  └─────────────┘
```

**Why this design:** the LLM never touches integrations directly. It emits structured *actions*; n8n executes the real-world side effects (email, social posting, calendar). Swap n8n for anything without changing AI logic. RAG keeps the agents grounded in real agency data — no hallucinated pricing.

---

##  Quick Start

### Prerequisites
- Node.js 18+, Python 3.11+, MongoDB
- **Ollama** with two models:
  ```bash
  ollama pull llama3:70b          # generation
  ollama pull nomic-embed-text    # RAG embeddings
  ```
- (Optional) n8n for live automation

>  While `llama3:70b` downloads, you can swap to `llama3:8b` in `agent.py`, `marketing.py`, and `insights.py` to test faster.

### 1. MongoDB
```bash
mongod --dbpath /data/db
```

### 2. Python LLM service (builds RAG on first run)
```bash
cd llm-service
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python -m rag.ingest         # build the vector store from knowledge_base/
uvicorn main:app --port 8000 --reload
```
→ Docs at `http://localhost:8000/docs`

### 3. Node backend
```bash
cd server
npm install
npm run seed                 # load demo clients + projects
npm run dev
```

### 4. React frontend
```bash
cd client
npm install
npm run dev                  # → http://localhost:5173
```

### 5. (Optional) n8n automation
```bash
npx n8n                      # → http://localhost:5678
```
Then import the workflows from `n8n/workflows/` — see [`n8n/README.md`](./n8n/README.md).

---

##  RAG Implementation

The agents are grounded in a knowledge base (`llm-service/rag/knowledge_base/`):
- `services.md` — real services, pricing, timelines
- `case_studies.md` — past client wins
- `faq.md` — FAQ, brand voice, posting times, hashtag themes

**How it works:**
1. Markdown is split into chunks (`MarkdownTextSplitter`)
2. Embedded with `nomic-embed-text` via Ollama
3. Stored in **ChromaDB** (persistent, local)
4. At runtime, the sales/marketing agents retrieve the top-k relevant chunks and inject them as context

This means Nova quotes *real* prices and case studies, and the marketing assistant stays on-brand. Inspect retrieval live at `GET /rag/search?q=...`.

To update knowledge: edit the markdown files, then `python -m rag.ingest`.

---

##  Automation (n8n)

Agents emit actions → `automation/dispatcher.py` → n8n webhooks:

| Action | n8n workflow | Real effect |
|--------|-------------|-------------|
| `save_lead` | lead-capture | Welcome email + Slack alert |
| `book_meeting` | email-meeting | Google Calendar event |
| `send_email_summary` | email-meeting | Summary email |
| `schedule_post` | social-post | Post to Instagram/Facebook |

If n8n is offline, actions are logged as `simulated` so the demo never breaks.

---

##  Project Structure

```
smart-business-suite/
├── client/                          # React + Vite + Tailwind + Recharts
│   └── src/
│       ├── pages/
│       │   ├── Dashboard.jsx        # Pillar 01
│       │   ├── Agent.jsx            # Pillar 02 (RAG + automation UI)
│       │   └── Marketing.jsx        # Pillar 03
│       ├── services/api.js
│       └── App.jsx
│
├── server/                          # Node.js + Express + Mongoose
│   ├── models/                      # Client, Project, Conversation
│   ├── routes/
│   │   ├── analytics.js             # KPI aggregations + AI insights
│   │   ├── agent.js                 # Chat proxy + persistence + actions
│   │   ├── marketing.js             # Marketing generation + history
│   │   ├── automation.js            # n8n dispatch + log
│   │   └── clients.js
│   ├── seed.js
│   └── index.js
│
├── llm-service/                     # Python FastAPI + LangChain
│   ├── main.py                      # All AI endpoints
│   ├── agent.py                     # Sales agent (RAG + actions)
│   ├── marketing.py                 # Marketing assistant (RAG)
│   ├── insights.py                  # KPI insights
│   ├── rag/
│   │   ├── vectorstore.py           # ChromaDB + Ollama embeddings
│   │   ├── ingest.py                # Build/rebuild vector store
│   │   └── knowledge_base/          # services / case_studies / faq
│   └── automation/
│       └── dispatcher.py            # Action → n8n webhook bridge
│
├── n8n/
│   ├── workflows/                   # 3 importable workflow JSONs
│   └── README.md
│
└── docker-compose.yml
```

---

##  API Reference

### Analytics (Pillar 01)
`GET /api/analytics/kpis` · `/revenue` · `/services` · `/clients` · `POST /api/analytics/insights`

### Sales Agent (Pillar 02)
`POST /api/agent/chat` · `GET /api/agent/:sessionId` · `GET /api/agent/sessions/all`

### Marketing (Pillar 03)
`POST /api/marketing/generate` · `GET /api/marketing/history`

### Automation
`POST /api/automation/dispatch` · `GET /api/automation/log`

---

##  Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, Vite, Tailwind, Recharts, lucide-react |
| Backend | Node.js, Express, Mongoose |
| AI | Python, FastAPI, LangChain, Ollama (llama3:70b) |
| RAG | ChromaDB, nomic-embed-text |
| Automation | n8n |
| Database | MongoDB |

---

Built at Lunar Hack 2.0 · ATIA Club FST · April 2026 · MIT License
