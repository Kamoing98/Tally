# 6-Day Solo Plan (with acceptance criteria)

Rules of thumb
- Every day ends with a commit, a deployed build, and a CONTRIBUTIONS.md entry.
- Tests are written alongside features, not saved for Day 4.
- Cut lines are pre-decided so slipping never means panicking.

---

## Day 1: Foundations + Auth + Skeleton Deploy

**Tasks**
- [ ] Create repo, monorepo or `server/` and `client/`, linting, formatting, `.env.example`, `.gitignore`
- [ ] Add `prisma/schema.prisma` and run first migration
- [ ] Run `prisma/seed.ts` successfully
- [ ] Backend: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, auth middleware, password hashing (bcrypt/argon2)
- [ ] Frontend: register page, login page, protected-route guard, token/session handling, logout
- [ ] Deploy a "hello world" version (API health check + client shell + database) with env vars set
- [ ] Start CONTRIBUTIONS.md

**Acceptance criteria**
- [ ] A new user can register, log in, reload the page and stay logged in, and log out
- [ ] Wrong password and duplicate email return clear errors (401 / 409), not 500s
- [ ] `password` never appears in any API response
- [ ] Protected routes redirect to login when unauthenticated
- [ ] Deployed URL loads and the health endpoint returns 200

**Cut line:** defer password reset, profile editing, avatar upload.

---

## Day 2: Actions CRUD + Reading List

**Tasks**
- [ ] Actions API: create, list (own, paginated, filter by category/date range), update, delete; owner-only enforcement
- [ ] Input validation (zod/class-validator): title length, enum category, impactScore >= 0, date not in the far future
- [ ] Actions UI: log form, list with category filter, edit, delete with in-page confirm
- [ ] Resources API: list with category filter + text search; `POST/DELETE /bookmarks`; `GET /bookmarks`
- [ ] Resources UI: browse, filter, bookmark toggle, "My reading list" page
- [ ] Service-level unit tests for actions and bookmarks written alongside the code

**Acceptance criteria**
- [ ] User A cannot read, edit, or delete User B's actions (403/404 verified by test)
- [ ] Invalid category or negative score is rejected with a 400 and a field-level message
- [ ] Bookmarking the same resource twice does not create a duplicate (unique constraint handled gracefully)
- [ ] Removing a bookmark removes it from the reading list immediately (UI updates without reload)
- [ ] Empty states exist for no actions and no bookmarks

**Cut line:** resources are seed-only (no create/edit UI). Keep list, filter, search, bookmark.

---

## Day 3: Community Dashboard

**Tasks**
- [ ] Re-run seed so the dashboard has data
- [ ] Aggregate endpoints (Prisma `groupBy` / raw SQL): total impact, impact by category, impact per week (last 8 weeks), top actions, active-user count
- [ ] Personal vs community toggle (own totals vs everyone)
- [ ] Charts: donut/bar by category, line/area by week; tooltips, legend click to filter, date-range selector
- [ ] Loading, empty, and error states for each chart
- [ ] Unit tests for aggregation services (known inputs, expected outputs)

**Acceptance criteria**
- [ ] Chart totals equal the sum of underlying actions (verified against seed data)
- [ ] Logging a new action updates the dashboard on next load
- [ ] Community view exposes only aggregates, no emails or other personal data
- [ ] Layout works at mobile width (375px) and desktop
- [ ] Dashboard responds in under 1s with seed-sized data

**Cut line:** drop the date-range selector; keep category + weekly charts.

---

## Day 4: Testing

**Tasks**
- [ ] Fill unit-test gaps (target: every service function has success + failure cases)
- [ ] E2E (Playwright/Cypress) on a seeded test database:
  - [ ] register, login, log an action, see it on the dashboard
  - [ ] bookmark a resource, see it in the reading list, remove it
  - [ ] unauthenticated access redirects to login
- [ ] Fix bugs found; add a regression test for each
- [ ] CI: run lint + unit + E2E on push

**Acceptance criteria**
- [ ] `npm test` and `npm run e2e` pass from a clean clone
- [ ] Tests do not depend on each other or on leftover data (reset DB between runs)
- [ ] CI is green

**Cut line:** if time is short, E2E covers only the two critical flows above.

---

## Day 5: Deployment + Regression

**Tasks**
- [ ] Production deploy with migrations (`prisma migrate deploy`), production env vars, CORS and cookie settings verified over HTTPS
- [ ] Seed production demo data
- [ ] Full manual regression on the deployed app using the checklist below
- [ ] Run E2E against the deployed URL if feasible
- [ ] Basic hardening: rate-limit auth routes, security headers, no stack traces in responses
- [ ] Take README screenshots (dashboard, action log, reading list, mobile view)

**Regression checklist**
- [ ] Register / login / logout / session persistence
- [ ] Create / edit / delete action; filters; pagination
- [ ] Browse / filter / search resources; bookmark / unbookmark
- [ ] Dashboard personal + community views, all charts
- [ ] Unauthorized access attempts (another user's action ID)
- [ ] Mobile layout, slow network, empty states

**Acceptance criteria**
- [ ] Zero known P0/P1 bugs; remaining issues documented as known limitations
- [ ] The app works from a fresh browser profile on the deployed URL

---

## Day 6: Docs + Demo

**Tasks**
- [ ] README: overview, live URL, tech stack, architecture/data-model diagram, setup (env vars, migrate, seed), scripts, test commands, demo credentials, known limitations
- [ ] Embed screenshots from Day 5
- [ ] Finalize CONTRIBUTIONS.md (what you built, decisions, trade-offs, what you'd do next)
- [ ] Clean-clone test: follow the README exactly on a fresh checkout
- [ ] Rehearse the demo twice, timed

**Demo script (about 5 min)**
1. Problem + audience (30s)
2. Register and log an action (60s)
3. Community dashboard and charts (90s)
4. Reading list: bookmark and remove (45s)
5. Architecture, tests, and a trade-off you made (60s)
6. Backup: screenshots or recording in case of network failure

**Acceptance criteria**
- [ ] Someone else can run the project from the README alone
- [ ] Demo fits the time limit with a fallback ready
