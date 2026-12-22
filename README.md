# RESTagotchi

[![Python CI](https://github.com/AliMecidzade/RESTagotchi/actions/workflows/ci.yml/badge.svg)](https://github.com/AliMecidzade/RESTagotchi/actions/workflows/ci.yml)
[![Continuous Delivery](https://github.com/AliMecidzade/RESTagotchi/actions/workflows/cd.yml/badge.svg)](https://github.com/AliMecidzade/RESTagotchi/actions/workflows/cd.yml)

RESTagotchi is a stateful virtual-pet app: care for Clippy by feeding, playing, petting, and managing sleep. The Flask API stores pet state, while a React frontend presents it in a Windows 95-inspired desktop. The app also includes mini-games, cosmetic items, and per-browser pet workspaces.

**Live app:** [restagotchi.onrender.com](https://restagotchi.onrender.com/)

## Team

| Member | Contributions |
|---|---|
| **Nilufar Ilyasli** (`@VoronKorfy`) | Created the early Figma prototype; contributed the Flask/API and Docker/CI setup; wrote backend and frontend tests, added coverage gates, and maintained testing/CI documentation. |
| **Ali Majidzade** (`@AliMecidzade`) | Set up the full-stack Docker and Gunicorn build, implemented Clippy Pong mini-game, added per-browser pet isolation with Sync Key, and worked on security hardening — including rate limiting, security headers, thread safety, and a non-root container — along with integrating pull requests and our Render deployment workflow. |
| **Said Hasratli** (`@hasratlisaid-jpg`) | Built the React/Vite frontend and Windows 95 visual design, including pet screens, feeding/sleep flows, responsive UI, cosmetics, and desktop interactions. |
| **Mikayil Guliyev** (`@GoulashDodo`) | Worked on SQLite persistence, sleep/stat balancing, and mini-games; mainly coordinated the team's work. |
| **Ismayil Abbasli** (`Someone-993`) | Designed the initial backend: domain model, service layer, repository pattern, and Flask API, then implemented file feeding, pet death, and the related tests, and later refactored the stat system to keep the domain, API, and tests aligned. |

Contributions above are summarized from the Git history and team-provided context. Git author names and account names are not always the same.

## Video presentation

**Video link:** _Add the unlisted YouTube or public Google Drive link before submission._

Add the same timestamp table to the video description after the final edit:

| Segment | Covers | Timestamp |
|---|---|---|
| Introduction & Repository tour | Team, app, pipeline overview; PW#1–2: branches, pull requests, app | 00:00 |
| App and container | PW#2, PW#5: local app and Docker | 01:16 |
| Tests | PW#3: run tests, demonstrate a failure, fix it | 03:14 |
| Design patterns | Patterns in code and why they fit | 05:01 |
| Commit to production & Failure and recovery | PW#4, PW#6–7: CI, GHCR, Render deploy; PW#8: logs, monitor outage, rollback | 07:42 |
| Wrap-up | Lessons learned and team contributions | 13:46 |

Segments “Commit to production” and “Failure and recovery” must each be recorded as one continuous take.

## Pipeline: commit to production

1. A contributor opens a pull request targeting `main`.
2. GitHub Actions runs backend lint/tests and frontend lint/tests/build. The backend coverage gate is 90%; frontend coverage must be at least 90% for statements, branches, functions, and lines.
3. After the pull request is merged, the successful CI run on `main` triggers `cd.yml`.
4. CD builds the full-stack Docker image and pushes `latest` and the commit SHA tags to `ghcr.io/alimecidzade/restagotchi`.
5. Render deploys the app from `main`; configure UptimeRobot to check `/` and/or `/api/health`.
6. If a deployment fails, inspect Render logs and the monitor, then roll back to the previous deployment in Render.

## Technologies and structure

- `src/` — Flask API, pet domain model, service layer, JSON/SQLite persistence, and serving of the built React app.
- `tests/` — Pytest unit and integration tests for domain behavior, persistence, and HTTP endpoints.
- `frontend/` — React 19 + Vite UI, with Vitest and React Testing Library tests.
- `.github/workflows/ci.yml` — Pull-request and `main` CI.
- `.github/workflows/cd.yml` — GHCR image build and publication after successful CI on `main`.
- `Dockerfile` — Multi-stage build: compile the frontend with Node 22, then serve it with the Flask app under Gunicorn on Python 3.12.

## Design patterns

- **Repository pattern** — `src/repository.py` defines the `PetRepository` abstraction; `JsonPetRepository` and `SqlitePetRepository` provide interchangeable persistence implementations (`src/Database/database.py`). This keeps storage details out of the domain service.
- **Strategy-style actions** — `Action` and its subclasses (`EatAction`, `PlayAction`, `SleepAction`, `WakeAction`, and `PetAction`) are in `src/domain.py`. Each action encapsulates its behavior/effect behind a common interface so the pet can support different actions without putting all action-specific behavior in the API routes.
- **Service layer** — `PetService` in `src/service.py` centralizes use cases, domain operations, and repository access; Flask routes handle HTTP input/output and delegate the work.
- **UI prototype:** [RESTagotchi Figma design](https://www.figma.com/design/2c4CDilcE34LCqLPSpsshD/RESTagotchi?node-id=92-294&t=Sgq1Faks3grz9Srv-1), created before frontend implementation.

## API

All API routes are under `/api`.

| Method | Path | Description |
|---|---|---|
| `GET` | `/api` | API readiness response |
| `GET` | `/api/health` | Storage health check |
| `GET` | `/api/actions` | List available pet actions |
| `GET` | `/api/foods` | List supported food file types |
| `GET` | `/api/pets` | List pets in the current workspace |
| `POST` | `/api/pets` | Create a pet (`{"name": "Clippy"}`) |
| `GET` | `/api/pets/<pet_id>` | Get a pet |
| `DELETE` | `/api/pets/<pet_id>` | Delete a pet |
| `POST` | `/api/pets/<pet_id>/actions/<action_name>` | Perform an action such as `eat`, `play`, `sleep`, `wake`, or `pet` |

The root route (`/`) serves the frontend. Unknown frontend paths fall back to the SPA entry point.

## Run locally without Docker

### Backend

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python src/app.py

```

By default, the API uses SQLite and listens on `http://127.0.0.1:5000`. Set `RESTAGOTCHI_STORAGE=json` to use JSON storage.

### Frontend

In a second terminal:

```bash
cd frontend
npm ci
npm run dev

```

Vite serves the development UI and proxies `/api/*` to the Flask server at `http://127.0.0.1:5000`.

## Run with Docker

From the repository root:

```bash
docker build -t restagotchi:local .
docker run --rm -p 5000:5000 -v restagotchi-data:/data -e DB_PATH=/data/tamagotchi.db restagotchi:local

```

Open [http://localhost:5000](http://localhost:5000) for the app or [http://localhost:5000/api/health](http://localhost:5000/api/health) for the API health check.

## Tests and lint

### Backend

From the repository root:

```bash
ruff check src tests
pytest --cov=src --cov-report=term-missing --cov-fail-under=90
```

### Frontend

From `frontend/`:

```bash
npm ci
npm run lint
npm run test:cov
npm run build
```

The frontend coverage command enforces 90% minimum coverage for statements, branches, functions, and lines. The latest verified local run on `test/qa-suite` passed **100 tests in 21 files** with **94.78% statements, 90.45% branches, 94.28% functions, and 95.81% lines**. The backend suite passed **125 tests** with **97.18% coverage**.

## Deployment and monitoring

* **CI:** `ci.yml` runs for pull requests targeting `main` and pushes to `main`. It runs Ruff, backend tests with a 90% coverage gate, frontend ESLint and Vitest with 90% thresholds, and a frontend production build.
* **CD:** `cd.yml` runs after successful `Python CI` on `main`, checks out the CI-verified commit, then builds and pushes the image to GHCR.
* **Render:** [https://restagotchi.onrender.com/](https://restagotchi.onrender.com/) serves the deployed app. The Render service is configured outside this repository to deploy from `main`. The free tier has ephemeral storage; SQLite data can be lost when the service restarts or redeploys.
* **Monitoring and recovery:** UptimeRobot should monitor `/` and/or `/api/health`. On failure, use Render logs to diagnose the deployment and Render's deployment controls to roll back to the previous working version.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `RESTAGOTCHI_STORAGE` | `sqlite` | Storage backend: `sqlite` or `json` |
| `DB_PATH` | `src/Database/tamagotchi.db` | SQLite database path |
| `RESTAGOTCHI_DATA` | `src/data/pets.json` | JSON storage path |
| `FRONTEND_DIST` | `src/static_frontend` | Built frontend directory |
| `PORT` | `5000` | Server port |
| `RESTAGOTCHI_SLEEP_DURATION_SECONDS` | `3600` | Default sleep duration; set to `60` for a quick local check |

Sleep progress is derived from stored UTC timestamps, so it continues across app restarts. Sleeping restores energy over time and slows happiness loss; hunger can still affect a sleeping pet.

## Security

* Request bodies are limited to 16 KB; the API returns JSON for oversized requests.
* `/api/health` checks storage and returns only `{"status": "ok"}`.
* API requests use per-IP rate limiting, with `/api/health` exempted; each workspace is limited to 20 pets.
* Pet ownership identifiers are validated and omitted from public pet responses.
* `PetService` uses a lock to protect shared updates under multi-threaded Gunicorn.
* Sync keys are placed in the URL fragment so they are not sent in HTTP requests.
* Responses include security headers; the production Docker image runs as a non-root user.
