# RESTagotchi Frontend

React 19 + Vite 8 Windows 95-style UI for RESTagotchi.

See the [root README](../README.md) for architecture, API endpoints, Docker build, and deployment details.

## Scripts

- `npm ci` — Install dependencies from `package-lock.json`
- `npm run dev` — Start Vite dev server (proxies `/api` to `http://127.0.0.1:5000`)
- `npm run lint` — Run ESLint
- `npm run test:cov` — Run Vitest unit tests; CI enforces 90% statements, branches, functions, and lines across covered frontend source
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview the production build locally
