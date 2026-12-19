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
| `GET` | `/api/health` | Healthcheck with active storage backend and pet count |
| `GET` | `/api/actions` | List available pet actions (`eat`, `play`, `sleep`, `pet`) |
| `GET` | `/api/foods` | List supported file types and their stat effects |
| `GET` | `/api/pets` | List all pets (ticks elapsed time) |
| `POST` | `/api/pets` | Create a pet (`{"name": "Clippy"}`) |
| `GET` | `/api/pets/<pet_id>` | Get one pet (ticks elapsed time) |
| `DELETE` | `/api/pets/<pet_id>` | Delete a pet (`204 No Content`) |
| `POST` | `/api/pets/<pet_id>/actions/<action_name>` | Perform `eat` (`{"file": "report.pdf"}`), `play`, `sleep`, or `pet` |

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
pip install -r requirements.txt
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

- **CI (`ci.yml`)**: Runs on push/PR to `main` — checks `ruff`, `pytest --cov=src --cov-fail-under=90`, ESLint, Vitest coverage, and Vite build.
- **CD (`cd.yml`)**: Triggered via `workflow_run` only after `Python CI` succeeds on `main` — builds and pushes the full-stack Docker image to `ghcr.io/alimecidzade/restagotchi`.
- **Hosting (Render)**: Auto-deploys from `main` using the root `Dockerfile`. Render's free tier uses ephemeral disk storage, so SQLite data resets on container restarts/redeploys.
- **Monitoring (UptimeRobot)**: External HTTP checks against `/` (frontend) and/or `/api/health` (API + storage).

## Design

- Figma: *(add link here)*
