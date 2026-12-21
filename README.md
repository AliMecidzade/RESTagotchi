# RESTagotchi

[![Python CI](https://github.com/AliMecidzade/RESTagotchi/actions/workflows/ci.yml/badge.svg)](https://github.com/AliMecidzade/RESTagotchi/actions/workflows/ci.yml)
[![Continuous Delivery](https://github.com/AliMecidzade/RESTagotchi/actions/workflows/cd.yml/badge.svg)](https://github.com/AliMecidzade/RESTagotchi/actions/workflows/cd.yml)

A stateful REST API virtual pet simulator (Clippy) with a Windows 95-style React frontend.

## Project Structure

- `src/` — Flask API, domain model (`Pet`, `PetStats`, `TimeDecay`, `FOOD_CATALOG`, `PetAction`), service layer, SQLite/JSON repositories, and static serving of the built React SPA.
- `tests/` — Pytest unit and integration tests for domain logic, persistence, and HTTP endpoints.
- `frontend/` — React 19 + Vite UI with draggable windows, drag-and-drop file feeding, Vitest + React Testing Library unit tests.
- `.github/workflows/` — `ci.yml` (lint, tests, coverage, frontend build) and `cd.yml` (Docker build & push to GHCR after CI passes on `main`).

## API Endpoints

All API routes are served under `/api`.

| Method | Path | Description |
|---|---|---|
| `GET` | `/api` | API readiness message |
| `GET` | `/api/health` | O(1) storage healthcheck (`{"status": "ok"}`) |
| `GET` | `/api/actions` | List available pet actions (`eat`, `play`, `sleep`, `wake`, `pet`) |
| `GET` | `/api/foods` | List supported file types and their stat effects |
| `GET` | `/api/pets` | List all pets (ticks elapsed time) |
| `POST` | `/api/pets` | Create a pet (`{"name": "Clippy"}`) |
| `GET` | `/api/pets/<pet_id>` | Get one pet (ticks elapsed time) |
| `DELETE` | `/api/pets/<pet_id>` | Delete a pet (`204 No Content`) |
| `POST` | `/api/pets/<pet_id>/actions/<action_name>` | Perform `eat` (`{"file": "report.pdf"}`), `play`, `sleep`, `wake`, or `pet` |

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `RESTAGOTCHI_STORAGE` | `sqlite` | Storage backend: `sqlite` or `json` |
| `DB_PATH` | `src/Database/tamagotchi.db` | SQLite file path |
| `RESTAGOTCHI_DATA` | `src/data/pets.json` | JSON storage file path |
| `FRONTEND_DIST` | `src/static_frontend` | Path to built frontend `dist/` directory |
| `PORT` | `5000` | Server listen port |

## Local Development

### Backend

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate
pip install -r requirements-dev.txt
python src/app.py
```

By default, the API runs on `http://127.0.0.1:5000` using SQLite (`RESTAGOTCHI_STORAGE=sqlite`). Set `RESTAGOTCHI_STORAGE=json` to use JSON storage.

### Frontend

```bash
cd frontend
npm ci
npm run dev
```

Vite proxies `/api/*` requests directly to `http://127.0.0.1:5000/api/*`.

## Docker

The multi-stage `Dockerfile` builds the React frontend with Node 22, copies only the static `dist/` output into a `python:3.12-slim` image, and runs the full-stack app under Gunicorn (`--workers 1 --threads 4`).

```bash
docker build -t restagotchi:local .
docker run --rm -p 5000:5000 -v restagotchi-data:/data -e DB_PATH=/data/tamagotchi.db restagotchi:local
```

Open `http://localhost:5000` for the web app and `http://localhost:5000/api/health` for the API healthcheck.

## Testing & Linting

### Backend

```bash
ruff check src tests
pytest --cov=src --cov-report=term-missing --cov-fail-under=90
```

### Frontend

```bash
cd frontend
npm run lint
npm run test:cov
npm run build
```

## CI/CD, Deployment & Monitoring

- **CI (`ci.yml`)**: Runs on push/PR to `main` — checks `ruff`, `pytest --cov=src --cov-fail-under=90`, ESLint, Vitest with 90% statement/branch/function/line coverage thresholds, and Vite build.
- **CD (`cd.yml`)**: Triggered via `workflow_run` only after `Python CI` succeeds on `main` — builds and pushes the full-stack Docker image to `ghcr.io/alimecidzade/restagotchi`.
- **Hosting (Render)**: Auto-deploys from `main` using the root `Dockerfile`. Render's free tier uses ephemeral disk storage, so SQLite data resets on container restarts/redeploys.
- **Monitoring (UptimeRobot)**: External HTTP checks against `/` (frontend) and/or `/api/health` (API + storage).

## Security

- Request body size capped at 16 KB (`MAX_CONTENT_LENGTH`) with JSON `413` responses.
- O(1) `/api/health` storage ping (`SELECT 1` in SQLite) returning only `{"status": "ok"}`.
- Per-IP sliding-window rate limiting on `/api/*` (exempting `/api/health`) and a cap of 20 pets per workspace key.
- Filename length limited to 128 characters; `owner_id` requires at least 8 characters and is omitted from public pet responses.
- Thread-safe `PetService` locking to prevent lost updates under multi-threaded Gunicorn.
- Sync links pass keys via URL fragment (`#key=...`) using 12-character keys (`CLIP-XXXX-XXXX-XXXX`) so keys are never sent in HTTP requests or server logs.
- Security response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`).
- Production Docker image runs as non-root `appuser`, installs only `requirements.txt` (dev tools separated into `requirements-dev.txt`), and configures Gunicorn timeouts and `--max-requests`.
- CI uses job-scoped least-privilege permissions and CD checks out the exact CI-verified `head_sha`.

## Design

- Figma: *(https://www.figma.com/design/2c4CDilcE34LCqLPSpsshD/RESTagotchi?node-id=92-294&t=Sgq1Faks3grz9Srv-1)*

## Sleep and saturation

Set `RESTAGOTCHI_SLEEP_DURATION_SECONDS` before starting the server (default 3600, use 60 for a quick test). Existing sleep sessions keep their original end time.

POST `/api/pets/<pet_id>/actions/sleep` to start and POST `/api/pets/<pet_id>/actions/wake` to wake early. The server computes progress from stored UTC timestamps on each request, including after a restart. Pet responses include `is_sleeping` and `sleep_remaining_seconds`.

Sleep restores the missing energy linearly, pauses happiness loss and costs 12 saturation over a full session. Waking early keeps proportional recovery and cost. Hunger can still kill a sleeping pet. While awake, a full saturation bar lasts 120 minutes without other actions. Happiness and energy still decay independently.
