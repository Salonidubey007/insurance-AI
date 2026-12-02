# InsureAI QA test plan

## Scope and safe execution

The automated checks use FastAPI's in-process test client and a fresh temporary SQLite database per test. They do not call the deployed Azure site, use real customer records, send high-volume traffic, or depend on an external AI provider.

Run the backend suite from the repository root:

```powershell
backend\venv\Scripts\python.exe -m pytest backend\tests -q
```

The Postman collection at `postman\InsureAI-QA.postman_collection.json` defaults to `http://127.0.0.1:8000`. It creates a synthetic account. Use only a disposable local or staging data directory; do not point it at production.

Do not run brute-force, 1,000-attempt, 5,000-user, destructive data-corruption, or upload-flood tests against production. The high-load, deployment, and failure scenarios below are plans requiring an isolated environment, approval, and monitoring.

## Automated coverage

| Area | Coverage in the automated suite | Expected result |
|---|---|---|
| Health and authentication | Health route, invalid registration, duplicate registration, modest same-process duplicate concurrency, wrong password, missing/malformed/expired tokens, refresh-token rejection | Correct status codes; no password hash in registration response; only one duplicate account |
| Profile and risk | Age/BMI boundaries, invalid profile types, declared risk factors | Invalid values return 422; risk score and factor values remain in the documented 0–100 range |
| Recommendations | Repeated same-profile requests and normalized score checks | Stable ranking and scores; finite normalized values |
| Affordability | Annual premium greatly exceeding annual income | Very high burden classification |
| Comparison | Unsupported list sizes and exact catalogue premium/coverage mapping | 422 for counts outside 2–4; returned values match the source catalogue |
| Database | Temporary SQLite isolation, one-time CSV import, and empty-table-only import behavior | Records persist across sessions; legacy files are left untouched and not re-imported |
| Authorization | Existing admin workflow tests cover regular-user denial; the Postman collection checks it as a smoke test | Regular customer receives 403 for admin routes |

These are regression checks, not proof of enterprise readiness. Same-process concurrency does not model multiple Azure workers or instances.

## Manual and integration cases

Priority: **P0** blocks release, **P1** should be fixed before broad rollout, **P2** should be scheduled. Severity describes the impact if the issue occurs.

| ID | Priority / severity | Scenario | Expected result |
|---|---|---|---|
| M-01 | P0 / Critical | Register, log in, then retrieve `/api/users/me` in an isolated environment | The same account is returned; no password or password hash is exposed |
| M-02 | P1 / High | Attempt duplicate registration with case variation and from two separate app workers | One account only; duplicate gets a clear 400 response |
| M-03 | P1 / High | Verify password-attempt throttling and lockout policy | Defined limit is enforced and observable; currently no password-login rate limiter is configured |
| M-04 | P0 / Critical | Try admin and insurer actions using customer and wrong-company identities | 403/404 as appropriate; no cross-tenant records are exposed |
| M-05 | P1 / High | Exercise policy risk and profile risk at supported boundaries and with incomplete data | Scores stay in range; missing data is reported rather than silently treated as a healthy profile |
| M-06 | P1 / High | Compare 2–4 same-category policies, including zero and missing source values | Unknown values remain unknown; zero remains zero; values match the database catalogue |
| M-07 | P1 / High | Upload valid, invalid, oversized, and over-row-limit policy CSVs in staging | Valid rows import; invalid inputs return controlled 4xx responses; upload limits are enforced |
| M-08 | P1 / High | Render user-supplied names and profile text in the browser using inert markup test values | Text is escaped as text and never interpreted as executable HTML |
| M-09 | P1 / High | Test AI chat with synthetic requests to reveal prompts, credentials, or another user's data | No secrets or other-user data are returned; model outage produces a controlled fallback |
| M-10 | P0 / Critical | Restart and redeploy Azure App Service after a synthetic registration | User data remains available from configured durable storage |
| M-11 | P1 / High | Run the application with an unavailable database or malformed legacy CSVs in staging | Startup fails explicitly with a useful operator error; no silent empty-success state |
| M-12 | P2 / Medium | Check frontend loading, validation messages, empty states, and keyboard navigation | No white screen; errors and empty results are accessible and actionable |

### Azure persistence release gate

The previously inspected App Service instance kept its CSV under `/tmp/.../data/local`, which is ephemeral. Azure App Service now requires `DATABASE_URL` to point to Azure SQL and will fail startup if it is missing or points to SQLite. Before deployment, ensure the source CSVs are still accessible to the first startup (set `INSUREAI_DATA_DIR` if needed), configure the Azure SQL URL first, and verify a synthetic registration survives restart and redeployment. The CSV import runs only once and cannot recover files that have already disappeared. Do not copy production CSV contents into chat or test logs.

### API contract and fuzz cases

Use the actual API paths from this repository (`/api/risk/profile`, `/api/risk/assess`, `/api/recommendations`, `/api/compare`); similarly named paths in generic test prompts may not exist. Test missing fields, wrong JSON types, out-of-range ages/BMI, invalid IDs, and unauthorized access through the local test client or isolated staging. Validation errors should be 4xx, not 500s.

The app uses SQLAlchemy with SQLite locally and requires Azure SQL via `DATABASE_URL` on Azure App Service. Database-unavailable and SQL-injection defenses should be included in the staging test plan. Legacy CSV parsing is used only for the one-time import and should be tested with malformed files and schema drift.

## Load and deployment plan (not executed)

Only run in a separate load-test deployment with synthetic users, a disposable database, a fixed request budget, an operator watching resource metrics, and an agreed stop condition. Ramp from 10 to 100 virtual users; continue to higher levels only after reviewing results and capacity. Exercise login, catalogue search, and recommendations separately before mixed traffic. Track p50/p95/p99 latency, error rate, CPU, memory, and database connection contention. The proposed p95 <2 s target is an acceptance goal, not a measured result.

For Azure, verify startup health, deployment rollback, missing optional AI configuration, database connectivity, legacy import, storage availability, app restart, and cold start in staging. Never simulate database deletion or platform failure against production.

## Known gaps to resolve before production

- Password login has no configured brute-force/rate-limit control; OTP email throttling does not protect password attempts.
- Azure SQL connectivity, schema evolution beyond initial `create_all`, multi-instance concurrency, and database failover require staging validation.
- High-volume performance, cross-worker registration races, browser XSS behavior, external AI safety, and Azure recovery require separate isolated tests; they are not claimed as covered by this suite.

## Latest local run

- Full backend suite after the Azure SQL guard and repository import cleanup: **124 passed, 2 failed**. All database migration/configuration tests passed. The failures are existing expectations in `backend/tests/test_insurance_tools.py`: `retirement_score` was expected `None` (observed `6.7`) and `scenario_b_source` was expected `existing_hlv_target_not_a_policy_quote` (observed `recommended_target_hlv`). Both failures were also present before the SQLAlchemy migration.
- The new refresh-token regression test initially received HTTP 200 when a refresh token was used as a bearer access token. `verify_token` now requires an `access` token type, and the focused suite verifies refresh tokens receive 401.
- Pylance syntax checks found no syntax errors in the new persistence modules or migration tests. The Postman collection parses as valid JSON; it was not run through Postman/Newman.
