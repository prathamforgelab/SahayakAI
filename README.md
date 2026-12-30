# SahayakAI — SIH1407 Helpdesk Prototype

**Problem Statement:** SIH1407 — Chatbot based helpdesk for govt employees and departments

SahayakAI is a demo multimodal government employee helpdesk featuring:
- Text chat
- Department-aware demo knowledge base
- Basic RAG-style retrieval with TF-IDF
- Source citations
- Browser voice input/output
- Browser screen sharing
- Screen-aware demo guidance
- AI assistant/avatar states
- Helpdesk escalation
- Basic admin dashboard

> **Important:** All included government documents are fictional DEMO/SAMPLE documents. They are not official government regulations.

## Requirements

- Node.js 18+
- Python 3.10+
- Optional: an OpenAI-compatible API key for real LLM answers

## Deploy on Vercel

The root `vercel.json` builds the Vite frontend from `frontend/` and deploys the `api/*.js` Node functions. Import the repository into Vercel with the repository root as the project root. No environment variables are needed for the demo API. If you host the FastAPI backend separately, set `VITE_API_URL` to its HTTPS origin and configure its `FRONTEND_ORIGIN` value.

## Run Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Backend: http://localhost:8000

## Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173

## Optional LLM

Copy `.env.example` to `.env` inside `backend`.

If `OPENAI_API_KEY` is not configured, the prototype uses a deterministic grounded response generator based on retrieved sample documents. This keeps the demo runnable without an API key.

## Demo Flow

1. Select Procurement.
2. Ask: `I need help submitting a procurement request.`
3. Inspect the source card.
4. Click **Talk to SahayakAI** and speak.
5. Click **Share Screen**.
6. Click **What should I do here?**
7. SahayakAI shows contextual portal guidance.
8. Try a question that is not in the demo knowledge base and click **Raise Helpdesk Request**.

## Notes

- Screen sharing uses `navigator.mediaDevices.getDisplayMedia()` and requires browser permission.
- Voice uses the browser's Web Speech API where supported.
- The included RAG is intentionally lightweight for an SIH prototype. The retrieval layer is isolated so ChromaDB/vector embeddings can be added later without redesigning the UI.
- The Vercel API uses lightweight keyword retrieval so it can run without the Python/scikit-learn stack. The FastAPI service remains available for local development.
- Helpdesk requests are demonstration responses and are not sent to an actual department. Browser query and ticket counts stay in that browser; no database or authentication is configured.
- Do not enter real employee records, confidential information, or official government procedures into this demo.

