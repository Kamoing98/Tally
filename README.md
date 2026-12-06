# Tally

[![CI](https://github.com/Kamoing98/Tally/actions/workflows/ci.yml/badge.svg)](https://github.com/Kamoing98/Tally/actions/workflows/ci.yml)

A web app for logging everyday climate actions and seeing their combined effect. Log what you did (transport, food, energy, waste, shopping) with an estimated CO₂e saving, save articles, videos, books and podcasts to a reading list, and explore a community dashboard of aggregated impact.

**Live app:** https://tallycapstone.vercel.app

Frontend on Vercel, API and PostgreSQL on Render. The API runs on a free plan and sleeps when idle, so the first request after a quiet period can take up to a minute.

## Screenshots

_Add images to `docs/screenshots/` and link them here._

| Dashboard | Log an action | Reading list |
|---|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Actions](docs/screenshots/actions.png) | ![Reading list](docs/screenshots/reading-list.png) |

## Features

- Register, log in, stay logged in across reloads, log out
- Create, edit, delete and filter your own actions
- Browse and search resources, save them, manage a reading list
- Community and personal dashboards: interactive weekly chart, by-category chart, most common actions

## Tech stack

| Layer | Technology |
|---|---|
| Client | React 18, TypeScript, Vite, React Router, Recharts |
| Server | Express 4, TypeScript, zod, bcryptjs, jsonwebtoken, helmet, express-rate-limit |
| Data | PostgreSQL 16, Prisma 6 |
| Tests | Vitest, supertest (Playwright planned for end-to-end) |

## Quick start

Requires Node 20+ and Docker (or your own PostgreSQL).

```bash
git clone https://github.com/Kamoing98/Tally.git
cd tally

# 1. Server
cd server
npm install                          # also runs prisma generate
cp .env.example .env                 # set JWT_SECRET (16+ characters)
docker compose up -d                 # local PostgreSQL
npx prisma migrate dev --name init   # creates the schema (commit the generated prisma/migrations)
npm run db:seed                      # demo data
npm run dev                          # http://localhost:4000

# 2. Client (new terminal)
cd client
npm install
cp .env.example .env                 # VITE_API_PROXY=http://localhost:4000
npm run dev                          # http://localhost:5173
```

Demo login: `amina@example.com` / `Password123!` (the seed creates 5 users, 12 resources and about 90 actions). Seed resource links are mostly search URLs; replace them with curated links before showing the app.

## Scripts

| Where | Command | What it does |
|---|---|---|
| server | `npm run dev` | API with auto-reload |
| server | `npm test` | Unit and HTTP tests |
| server | `npm run typecheck` | TypeScript check |
| server | `npm run build && npm start` | Production build and run |
| server | `npm run db:deploy` | Apply migrations (production) |
| client | `npm run dev` | Vite dev server (proxies `/api` to the backend) |
| client | `npm run build` | Typecheck and production build |

## Demo build

`cd client && npm run build:demo` produces `dist-demo/index.html`, a single file that runs the whole UI against an in-memory mock API (`client/src/demo/`). It is what the live demo link serves. The normal build and dev server never use the mock.

## Project structure

```
client/                React single-page app
  src/lib/             API client, types, category colours, formatters
  src/auth/            AuthContext, RequireAuth
  src/components/      Layout, ConfirmDialog, Empty, CategoryDot, ResourceRow
  src/pages/           Login, Register, Dashboard, Actions, Resources, ReadingList
server/                Express API
  prisma/              schema.prisma, seed.ts
  src/routes/          thin HTTP handlers
  src/services/        business rules and database access
  src/lib/             pure logic (stats.ts), categories, errors
  tests/               stats and HTTP tests
docs/PLAN.md           6-day plan with acceptance criteria
CONTRIBUTIONS.md       what was built, decisions, daily log
```

## Data model

| Model | Fields | Notes |
|---|---|---|
| User | id, email (unique), name, password, avatar, createdAt, updatedAt | `password` is a bcrypt hash, never returned |
| Action | id, title, category, impactScore, date, createdAt, userId | Indexed on (userId, date) and (category, date) |
| Resource | id, title, url (unique), description, category, createdAt | Seeded in this version |
| Bookmark | id, userId, resourceId, createdAt | Join table, unique on (userId, resourceId) |

Stats are computed with aggregate queries rather than stored. Categories are Prisma enums.

## API

All endpoints except `/health`, `/auth/register` and `/auth/login` need `Authorization: Bearer <token>`. Errors are JSON `{ message, fields? }`.

| Method | Path | Purpose |
|---|---|---|
| POST | /auth/register, /auth/login | Returns `{ token, user }` |
| GET | /auth/me | Current user |
| GET, POST | /actions | Own actions (`page`, `pageSize`, `category`) / create |
| PUT, DELETE | /actions/:id | Another user's id returns 404 |
| GET | /resources | `category`, `q`; includes `bookmarked` for the caller |
| GET, POST | /bookmarks | Reading list / save (safe to repeat) |
| DELETE | /bookmarks/:resourceId | Remove |
| GET | /stats/summary | `scope=community\|me`, `weeks` (1 to 26, default 8) |
| GET | /health | Health check |

See `server/README.md` for details.

## Testing

`cd server && npm test` runs 19 tests: statistics logic (week boundaries, zero-filled weeks, totals, community privacy threshold) and HTTP behaviour (registration, login, token checks, 401 on protected routes, validation, error shapes). The HTTP tests use an in-memory stand-in for the user table, so they do not exercise the Prisma queries.

Planned: service tests against a real test database, and Playwright tests for (1) register, log an action, see it on the dashboard and (2) bookmark, view the reading list, remove.

## Deployment

Frontend on Vercel, backend and PostgreSQL on Render or Railway. Config is included (`client/vercel.json`, `render.yaml`, `server/railway.json`). This project was deployed with the manual steps (Render web service with root directory `server`, Vercel project with root directory `client`). The Render start command used there is `npx prisma db push --skip-generate && npm start`, which creates the tables directly; for ongoing schema changes switch to committed migrations and `npm run db:deploy`. Step-by-step instructions, environment variables, a post-deploy check (`server/scripts/smoke.sh`) and troubleshooting are in [docs/DEPLOY.md](docs/DEPLOY.md).

| Where | Variable | Value |
|---|---|---|
| Server | `DATABASE_URL` | Production PostgreSQL URL |
| Server | `JWT_SECRET` | Long random string |
| Server | `CLIENT_ORIGIN` | Deployed client URL (comma-separate several) |
| Client | `VITE_API_URL` | Deployed API URL |

## Security and privacy

- Passwords are hashed with bcrypt; login gives the same error for unknown email and wrong password
- Users can only read or change their own actions
- Login and registration are rate limited; request bodies are limited to 10 KB; Helmet sets security headers
- The community view shows aggregates only, and ranks a title only if at least two different people used it

## Known limitations

- No password reset, email verification, or token refresh
- The session token is stored in localStorage
- Resources cannot be added by users
- Impact values are user estimates

## Status

Deployed and running: the frontend is on Vercel and the API and database are on Render, and account registration works end to end on the live site. Still to do: end-to-end tests, service tests against a real database, and screenshots. See `docs/PLAN.md`.

## License

MIT. See `LICENSE`.
