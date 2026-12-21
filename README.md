# RESTagotchi

[![Python CI](https://github.com/AliMecidzade/RESTagotchi/actions/workflows/ci.yml/badge.svg)](https://github.com/AliMecidzade/RESTagotchi/actions/workflows/ci.yml)
[![Continuous Delivery](https://github.com/AliMecidzade/RESTagotchi/actions/workflows/cd.yml/badge.svg)](https://github.com/AliMecidzade/RESTagotchi/actions/workflows/cd.yml)

A stateful REST API virtual pet simulator (Clippy) with a Windows 95-style React frontend.

## Project Structure

- `src/` — Flask API, domain model (`Pet`, `PetStats`, `TimeDecay`, `FOOD_CATALOG`), service layer, and SQLite/JSON repositories.
- `tests/` — Pytest unit and integration tests for domain logic, persistence, and HTTP endpoints.
- `frontend/` — React 19 + Vite UI with Vitest + React Testing Library unit tests.
- `.github/workflows/` — `ci.yml` (lint, tests, coverage, frontend build) and `cd.yml` (Docker build & push to GHCR after CI passes on `main`).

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
npm install
npm run dev
```

Vite proxies `/api/*` requests to `http://127.0.0.1:5000/*`.

## Testing & Linting

### Backend

```bash
ruff check src tests
pytest --cov=src --cov-report=term-missing
```

### Frontend

```bash
cd frontend
npm run lint
npm run test:cov
npm run build
```

## CI/CD

- **CI (`ci.yml`)**: Runs on push/PR to `main` — checks `ruff`, `pytest --cov=src --cov-fail-under=90`, ESLint, Vitest coverage, and Vite build.
- **CD (`cd.yml`)**: Triggered via `workflow_run` only after `Python CI` succeeds on `main` — builds and pushes the Docker image to `ghcr.io/alimecidzade/restagotchi`.

## Design

- Figma: *(https://www.figma.com/design/2c4CDilcE34LCqLPSpsshD/RESTagotchi?node-id=92-294&t=Sgq1Faks3grz9Srv-1)*
