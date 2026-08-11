# WhatsApp Lead CRM

Automated lead management for **Meta Ads → WhatsApp** flows.  
Every lead that messages you gets auto-analysed by an LLM, flagged if unanswered, and surfaces scheduled follow-ups — all in one dashboard.

---

## Features

| Feature | Details |
|---|---|
| 📥 Auto-capture | WhatsApp Business Cloud API webhook ingests every inbound message |
| 🤖 LLM Analysis | GPT-4o-mini extracts summary, intent, sentiment, next action |
| 📅 Schedule extractor | LLM finds dates/times mentioned in chat and creates scheduled events |
| 📵 Missed call tracker | Log calls as connected/missed; dashboard surfaces unanswered leads |
| ⚠️ Unanswered flag | Automatically marks leads that need a reply |
| ✍️ AI reply suggest | One-click suggested WhatsApp reply from context |
| 📨 Send from UI | Send WhatsApp messages directly from the dashboard |
| 🔍 Filter & search | Filter by status, unanswered, missed calls, or free-text search |
| 📊 Stats bar | Real-time totals — leads, needs reply, missed calls, follow-ups today |

---

## Tech Stack

- **Backend:** Python 3.11+, FastAPI, SQLAlchemy (SQLite by default), OpenAI SDK
- **Frontend:** React 18, Vite, Tailwind CSS v4, Lucide icons
- **WhatsApp:** Meta WhatsApp Business Cloud API (paid, ~$0.005–0.015/message)
- **AI:** OpenAI gpt-4o-mini (~$0.0003/1K tokens)

---

## Quick Start

### 1. Backend

```bash
chmod +x setup_backend.sh && ./setup_backend.sh
```

Then edit `backend/.env` with your keys (see section below).

Start the server:
```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

### 2. Frontend

```bash
chmod +x setup_frontend.sh && ./setup_frontend.sh
```

Start the dev server:
```bash
cd frontend
npm run dev
# opens at http://localhost:5173
```

---

## Environment Variables

Copy `backend/.env.example` → `backend/.env` and fill in:

```env
# ── WhatsApp Business Cloud API ──────────────────────────
# Get from: https://developers.facebook.com/apps/ → your app → WhatsApp → API Setup
WA_PHONE_NUMBER_ID=your_phone_number_id_here
WA_ACCESS_TOKEN=your_permanent_access_token_here
WA_VERIFY_TOKEN=my_verify_token_123      # any secret string you choose

# ── OpenAI ───────────────────────────────────────────────
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini                 # or gpt-4o for higher quality

# ── Database ─────────────────────────────────────────────
DATABASE_URL=sqlite:///./leads.db        # switch to postgresql://... for production
```

---

## Setting up WhatsApp Business Cloud API (Meta)

1. Go to [developers.facebook.com](https://developers.facebook.com/apps/) → **Create App** → Business
2. Add **WhatsApp** product
3. Under **WhatsApp → API Setup** get your:
   - `Phone Number ID`
   - `Temporary / Permanent Access Token` (generate a permanent system user token for production)
4. Under **WhatsApp → Configuration**:
   - Set Webhook URL: `https://yourdomain.com/webhook`
   - Set Verify Token: same as `WA_VERIFY_TOKEN` in your `.env`
   - Subscribe to: `messages`
5. For local dev, expose your server with [ngrok](https://ngrok.com/):
   ```bash
   ngrok http 8000
   # use the https URL as your webhook
   ```

---

## Exposing Locally with ngrok (development)

```bash
ngrok http 8000
```

Use the generated `https://xxxx.ngrok.io` as the webhook URL in the Meta console.

---

## Project Structure

```
wtsap/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app
│   │   ├── models.py        # SQLAlchemy models (Lead, Message, ScheduledEvent, CallLog)
│   │   ├── schemas.py       # Pydantic schemas
│   │   ├── crud.py          # All DB operations
│   │   ├── llm_service.py   # OpenAI: summary, intent, schedule extraction, reply suggest
│   │   ├── whatsapp.py      # WhatsApp Cloud API calls
│   │   ├── database.py      # DB engine / session
│   │   └── routes/
│   │       ├── leads.py     # /leads/** REST endpoints
│   │       └── webhook.py   # /webhook (Meta verification + message ingestion)
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Root layout
│   │   ├── AppContext.jsx   # Global state + polling
│   │   ├── api.js           # Axios API calls
│   │   └── components/
│   │       ├── StatsBar.jsx      # 6 KPI tiles
│   │       ├── FilterBar.jsx     # Search + status + quick filters
│   │       ├── LeadCard.jsx      # Lead list item
│   │       ├── LeadDetail.jsx    # Right-panel: AI, chat, call, reply
│   │       ├── Badge.jsx         # Status / sentiment badges
│   │       └── AddLeadModal.jsx  # Manual lead creation
│   └── vite.config.js
├── setup_backend.sh
└── setup_frontend.sh
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/leads/stats` | Dashboard KPI counts |
| GET | `/leads` | List leads (filters: status, unresponded, missed_calls, search) |
| POST | `/leads` | Create lead manually |
| GET | `/leads/{id}` | Full lead with messages + events |
| PATCH | `/leads/{id}` | Update status / name / campaign |
| POST | `/leads/{id}/analyse` | Re-run LLM analysis |
| POST | `/leads/{id}/suggest-reply` | Get AI-suggested reply |
| POST | `/leads/send-message` | Send WhatsApp message |
| POST | `/leads/log-call` | Log call attempt (connected/missed) |
| PATCH | `/leads/{id}/events/{eid}/done` | Mark scheduled event complete |
| GET | `/webhook` | Meta webhook verification |
| POST | `/webhook` | Receive inbound WhatsApp messages |

---

## Production Checklist

- [ ] Use a PostgreSQL database (`DATABASE_URL=postgresql://...`)
- [ ] Generate a permanent System User token in Meta Business Manager
- [ ] Run behind HTTPS (nginx + Let's Encrypt or a cloud PaaS)
- [ ] Set `CORS` origins to your frontend domain in `app/main.py`
- [ ] Set up process manager (systemd / supervisor / Docker)
