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
│   │   ├── db/                 # SQLAlchemy engine, models, sessions, and store
│   │   ├── config.py          # Settings (reads from .env)
│   │   └── main.py            # FastAPI app entrypoint
│   ├── data/                  # Demo policies and legacy CSV import data
│   ├── tests/                 # Pytest test suite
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
```

For the focused QA suite, manual test matrix, safe local Postman collection, and current known gaps, see [the QA test plan](./docs/INSUREAI_QA_TEST_PLAN.md). The Postman collection defaults to `http://127.0.0.1:8000`; do not run it against production.

---

## ⚙️ Configuration Reference

| Variable | Description | Default |
|---|---|---|
| `AZURE_OPENAI_ENDPOINT` | Azure OpenAI responses endpoint URL | _(empty — LLM disabled)_ |
| `AZURE_OPENAI_API_KEY` | Azure OpenAI API key | _(empty)_ |
| `AZURE_OPENAI_DEPLOYMENT` | Model deployment name | `insurance-copilot` |
| `SECRET_KEY` | JWT signing secret (must be changed!) | demo key |
| `DATABASE_URL` | Synchronous SQLAlchemy URL; required on Azure and must use `mssql+pyodbc` | `sqlite:///./data/local/insureai.db` locally |
| `INSUREAI_DATA_DIR` | Optional directory containing legacy CSV files for one-time import | `backend/data/local` |
| `CORS_ORIGINS` | Allowed frontend origins | `localhost:3000` |
| `CF_WEIGHT` / `CB_WEIGHT` | Collaborative / Content-Based filter weights | 0.6 / 0.4 |

> **Azure OpenAI is optional.** When credentials are absent, the AI Copilot and Scam Detector fall back to deterministic rule-based responses.

### Database persistence

The backend now stores users, policies, companies, feedback, submissions, audit entries, and feature records in SQLAlchemy tables. Local development uses SQLite at `backend/data/local/insureai.db`. On Azure App Service, `DATABASE_URL` is required and must point to Azure SQL; startup fails rather than silently using SQLite if it is missing or points to a different database engine.

At startup, SQLAlchemy creates missing tables and available legacy CSV files are imported once into corresponding empty tables. The importer does not modify or delete the source CSVs. Set `INSUREAI_DATA_DIR` to the directory containing the old CSVs if they are not in `backend/data/local`. Configure `DATABASE_URL` in Azure App Service **before** startup so the first import targets Azure SQL. The current Azure SQL connection uses SQL authentication through `mssql+pyodbc`; the App Service needs `pyodbc`, the Microsoft ODBC Driver, and network/firewall access to the SQL server. Keep the connection string and password in App Service settings or Key Vault, never in `.env.example` or committed code.

The app's first startup needs permission to create tables and indexes. After the schema is initialized, restrict the runtime database account to the permissions the app requires. `create_all` creates missing tables but does not migrate existing table definitions; schema changes later need a deliberate migration process.

#### Configure the deployed App Service

1. In Azure SQL, note the server FQDN and database name. Configure SQL authentication for the application, and allow the App Service's outbound IP addresses through the SQL server firewall (or use a private network).
2. In **App Service → Settings → Environment variables**, add `DATABASE_URL` with this format. URL-encode special characters in the login or password:

   ```text
   mssql+pyodbc://<sql-login>:<url-encoded-password>@<server>.database.windows.net:1433/<database>?driver=ODBC+Driver+18+for+SQL+Server&Encrypt=yes&TrustServerCertificate=no
   ```

   Store the real value in Azure settings or a Key Vault reference. Do not put it in this repository.
3. If the old CSV files still exist, make them accessible to the app before the first DB startup. Set `INSUREAI_DATA_DIR` to their folder. The previous Azure `/tmp` location is ephemeral, so copy any needed CSVs to persistent storage before redeploying.
4. Restart/deploy the app. Startup creates the tables and imports available CSV data once into empty tables. Confirm startup succeeded, then check in Azure SQL Query Editor:

   ```sql
   SELECT name FROM sys.tables ORDER BY name;
   SELECT COUNT(*) AS user_count FROM dbo.users;
   SELECT TOP (10) id, email, created_at FROM dbo.users ORDER BY id DESC;
   ```

The Azure SQL connection has not been tested from the deployed App Service yet. It will only connect after the server firewall/network, SQL login, ODBC driver, and `DATABASE_URL` are configured correctly.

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
