# Adaptive Explainable LLM — Evaluation System

End-to-end demo: **React + Tailwind** frontend, **FastAPI** backend, **Mistral AI** (two models) for answers, **Groq** (Llama 3.3 70B) as the Star evaluator.

## Project layout

| Path | Role |
|------|------|
| `llm-hackathon/` | Vite + React + Tailwind UI (Chat, Dashboard, Ground Truth) |
| `backend/` | FastAPI app (`main.py`), ground-truth CSVs, `results.json` |

## Environment variables

Create `backend/.env` (or export in your shell):

```env
MISTRAL_API_KEY=your_key
GROQ_API_KEY=your_key
```

The backend loads these automatically via `python-dotenv` if you add it, or set them in the shell before `uvicorn`. **Recommended:** PowerShell:

```powershell
cd backend
$env:MISTRAL_API_KEY = "..."
$env:GROQ_API_KEY = "gsk_..."
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Optional: install `python-dotenv` and add `load_dotenv()` in `main.py` if you want automatic `.env` loading without extra setup.

## Setup commands

```bash
pip install fastapi uvicorn mistralai groq pandas python-dotenv python-multipart
cd backend && python generate_csvs.py
cd ../llm-hackathon && npm install
```

Run **two terminals**:

```bash
# Terminal 1 — backend (port 8000)
cd backend
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

```bash
# Terminal 2 — frontend (port 5173)
cd llm-hackathon
npm run dev
```

- Frontend: **http://localhost:5173** — Vite proxies `/api` → `http://127.0.0.1:8000`
- Backend: **http://127.0.0.1:8000** — OpenAPI docs at **http://127.0.0.1:8000/docs**

To call the API directly (no proxy), set `VITE_API_URL=http://127.0.0.1:8000` in `llm-hackathon/.env`.

## API

- `POST /evaluate` — body: `{ "question": "...", "category": "math" | "logic" | "language" }`
- `GET /results` — all saved evaluations from `backend/results.json`
- `GET /csv-data` — five reference CSVs as JSON for charts
- `GET /health` — liveness

## Mistral model IDs

Configured in `backend/main.py`:

- Model A: `mistral-small-latest`
- Model B: `mistral-large-latest`

If the API returns a model-not-found error, update these strings to IDs listed in the [Mistral model docs](https://docs.mistral.ai/getting-started/models/) for your account.

## Flow

1. User submits a question + category in **Chat**.
2. Backend calls **Mistral** model A and model B in parallel.
3. **Groq** runs the Star LLM prompt (scores + consensus + winner + failure analysis).
4. Result is appended to `backend/results.json`.
5. **Dashboard** reads history; **Ground Truth** plots the five CSV curves.
