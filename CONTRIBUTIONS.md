# Contributions

**Author:** <your name>
**Project:** <project name>

## What I built
- Auth (register, login, session, route guards)
- Action logging (CRUD, filters, owner-only access)
- Reading list (browse, search, bookmark)
- Community dashboard (aggregates + interactive charts)
- Tests (unit + E2E), CI, deployment

## Key decisions and trade-offs
| Decision | Why | Trade-off |
|---|---|---|
| Explicit `Bookmark` join model | Stores save date, clean queries | Slightly more code than implicit M:N |
| Stats computed via aggregates, no Stats table | No sync bugs | Heavier queries at scale (add caching later) |
| Seed-only Resources | Saves a full CRUD | No user-submitted content |

## Daily log
- **Day 1:**
- **Day 2:**
- **Day 3:**
- **Day 4:**
- **Day 5:**
- **Day 6:**

## Known limitations
-

## What I'd do next
-
