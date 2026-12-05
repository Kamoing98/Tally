# Tally server

Express 4 + TypeScript + Prisma (PostgreSQL). Matches the contract in the client's `src/lib/api.ts`.

## Setup
```bash
npm install                      # also runs `prisma generate`
cp .env.example .env             # set JWT_SECRET (16+ chars)
docker compose up -d             # local Postgres (or point DATABASE_URL at your own)
npx prisma migrate dev --name init
npm run db:seed                  # demo users (password: Password123!), resources, ~90 actions
npm run dev                      # http://localhost:4000
npm test
```
Commit the generated `prisma/migrations/` folder. Deploys run `npm run db:deploy` (migrate deploy) then `npm run build && npm start`.

## Endpoints
| Method | Path | Notes |
|---|---|---|
| POST | /auth/register, /auth/login | rate-limited; returns `{token,user}` |
| GET | /auth/me | |
| GET/POST | /actions | own actions only; list takes `page,pageSize(<=50),category` |
| PUT/DELETE | /actions/:id | other users' ids return 404 |
| GET | /resources | `category`, `q`; includes `bookmarked` for the caller |
| GET/POST | /bookmarks | POST is idempotent, returns 204 |
| DELETE | /bookmarks/:resourceId | 204 |
| GET | /stats/summary | `scope=community\|me`, `weeks` 1-26 (default 8) |
| GET | /health | |

Errors are `{ message, fields? }` with 400 (validation), 401, 404, 409, 500.

## Design notes
- Passwords: bcrypt (10 rounds); never returned. Login gives the same 401 for unknown email and wrong password.
- Weeks are Monday-start, UTC. Action dates are stored as UTC midnight of the chosen day.
- Community stats are aggregates only. Top actions in the community view list only titles used by 2+ different people, so one person's free-text title isn't exposed.
- Stats are aggregated in application code (`src/lib/stats.ts`, unit tested). That is fine for thousands of actions per window; switch to SQL `GROUP BY` if it grows.
- JWT (7 days) is sent as a Bearer header; there is no refresh or revocation yet.
- Set `CLIENT_ORIGIN` to your deployed client URL (comma-separate multiple).
