# 🛡️ InsureAI — AI-Powered Insurance Advisory Platform

> An intelligent, bilingual (English/Hindi) insurance recommendation platform built for the Indian market. Powered by Azure OpenAI, actuarial HLV models, RAG-based policy analysis, and IRDAI-compliant fraud protection.

---

## 📐 Project Structure

```
Insure AI/
├── backend/                   # FastAPI Python backend
│   ├── app/
│   │   ├── api/               # Route handlers (auth, policies, recommendations, fraud, copilot…)
│   │   ├── services/          # Business logic
│   │   │   ├── azure_openai_service.py  # Azure OpenAI Agent integration
│   │   │   ├── copilot.py               # AI Copilot & PDF Analyzer
│   │   │   ├── fraud/                   # Fraud detection services
│   │   │   ├── scoring/                 # Insurance health scoring
│   │   │   └── digital_twin.py          # Future cost projections
│   │   ├── schemas/           # Pydantic request/response models
│   │   ├── models/            # Data models
│   │   ├── ml/                # ML recommendation models
│   │   ├── recommender.py     # HLV & actuarial calculation engine
│   │   ├── csv_store.py       # CSV-based data persistence
│   │   ├── config.py          # Settings (reads from .env)
│   │   └── main.py            # FastAPI app entrypoint
│   ├── data/                  # Seed CSV data (policies, users)
│   ├── tests/                 # Pytest test suite (39 tests)
│   └── requirements.txt
│
├── frontend/                  # React + TypeScript + MUI frontend
│   ├── src/
│   │   ├── pages/             # 20+ page components
│   │   ├── components/        # Shared UI components (Layout, ChatbotWidget…)
│   │   ├── context/           # AuthContext (JWT, theme, language)
│   │   ├── api/               # Axios client & API bindings
│   │   ├── types/             # TypeScript interfaces
│   │   ├── locales/           # en.json, hi.json (bilingual)
│   │   └── theme.ts           # Light/Dark/Ocean/Saffron themes
│   └── package.json
│
├── .env.example               # ← copy to .env and fill values
├── .gitignore
└── README.md
```

---

## ✨ Unique Features

| Feature | Description |
|---|---|
| **Actuarial HLV Engine** | Calculates Human Life Value using income replacement, loan liabilities, education corpus, and retirement corpus — all localised to Indian city tiers |
| **Azure OpenAI Agent** | Real-time AI Copilot answers grounded in user's actual financial profile (income, loans, dependents, HLV gap) |
| **RAG PDF Policy Analyzer** | Upload any insurance policy PDF — extracts text, detects room-rent caps, co-pays, waiting periods, and answers questions in plain language |
| **AI Fraud Scam Detector** | Paste any suspicious SMS/WhatsApp/call text — Azure OpenAI evaluates it against IRDAI fraud patterns |
| **IRDAI Safety Guidelines** | Official consumer protection rules, emergency helplines (155255, 1930), and Bima Bharosa portal links |
| **Household Protection Chart** | Real SVG dashboard graph showing 4-pillar coverage split (Living Cost, Debt, Goals, Health) derived from live HLV |
| **Insurance Health Score** | Composite 0–100 score across life, health, retirement, and emergency corpus readiness |
| **Bilingual UI** | Full English + Hindi toggle — all labels, descriptions, and tooltips |
| **4 Visual Themes** | Light, Dark, Ocean, and Saffron — user-selectable in nav |
| **Personalized Roadmap** | 4-stage milestone journey (Foundation → Fortification → Debt/Education → Golden Years) with cost-of-delay callouts |
| **Life Event Planner** | Marriage, baby, home loan calculators that compute exact extra cover needed |
| **Digital Twin** | 5/10/20-year future cost projector with medical (10%/yr) and education (8%/yr) inflation modelling |
| **Insurance Journey Pages** | Each insurance category (Health, Life, Motor, Travel, Property, SME, Corporate) has an educational deep-dive with types, benefits, disadvantages, and customer statistics |
| **Multi-role Auth** | Customer / Company Admin / Super Admin roles with scoped access |
| **Insurance DNA Report** | Personalized risk fingerprint showing medical, dependent, financial and location risk factors |

---

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- An Azure OpenAI deployment (optional — app works without it using deterministic fallback)

### 1. Clone the repo
```bash
git clone https://github.com/<your-org>/insure-ai.git
cd insure-ai
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env and fill in your Azure OpenAI credentials and a strong SECRET_KEY
```

### 3. Backend setup
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 4. Frontend setup
```bash
cd frontend
npm install
npm start
```

Open **http://localhost:3000** — the React app proxies API calls to `http://127.0.0.1:8000`.

### Azure deployment

The GitHub Actions workflow builds the React frontend into the backend deployment. FastAPI serves the frontend at `/` and keeps the API under `/api`, so both use the same Azure App Service URL. Push the changes to `main` and wait for the workflow to complete before opening the site.

---

## 🧪 Running Tests

```bash
cd backend
venv\Scripts\python.exe -m pytest tests -v
# 39 tests covering HLV, scoring, fraud detection, recommendations
```

---

## ⚙️ Configuration Reference

| Variable | Description | Default |
|---|---|---|
| `AZURE_OPENAI_ENDPOINT` | Azure OpenAI responses endpoint URL | _(empty — LLM disabled)_ |
| `AZURE_OPENAI_API_KEY` | Azure OpenAI API key | _(empty)_ |
| `AZURE_OPENAI_DEPLOYMENT` | Model deployment name | `insurance-copilot` |
| `SECRET_KEY` | JWT signing secret (must be changed!) | demo key |
| `DATABASE_URL` | SQLite or PostgreSQL async URL | SQLite |
| `CORS_ORIGINS` | Allowed frontend origins | `localhost:3000` |
| `CF_WEIGHT` / `CB_WEIGHT` | Collaborative / Content-Based filter weights | 0.6 / 0.4 |

> **Azure OpenAI is optional.** When credentials are absent, the AI Copilot and Scam Detector fall back to deterministic rule-based responses.

---

## 📋 Backend API Highlights

| Endpoint | Method | Description |
|---|---|---|
| `/api/auth/register` | POST | Register user |
| `/api/auth/login` | POST | JWT login |
| `/api/recommendations` | GET | Personalized policy recommendations |
| `/api/recommendations/estimate-life` | POST | HLV & life cover estimate |
| `/api/policies/analyze-pdf` | POST | RAG PDF upload & analysis |
| `/api/policies/ask-pdf` | POST | Ask a question about an uploaded policy |
| `/api/fraud/check` | POST | AI + heuristic scam screening |
| `/api/fraud/education` | GET | IRDAI anti-fraud guidelines |
| `/api/copilot/ask` | POST | Azure OpenAI grounded Q&A |
| `/api/digital-twin/project` | POST | Future cost projection |
| `/health` | GET | Health check |

---

## 🔐 Security Notes

- **Never commit `.env`** — it is in `.gitignore`
- Rotate `SECRET_KEY` before any production deployment
- Azure OpenAI API key should be scoped to this resource only
- All endpoints require JWT authentication (except `/health`, `/api/auth/*`)

---

## 📄 License

MIT — see LICENSE file.
