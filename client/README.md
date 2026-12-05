# Tally client

React + TypeScript + Vite, React Router, Recharts. No UI framework; styles are in `src/styles.css`.

## Run
```bash
npm install
cp .env.example .env     # set VITE_API_PROXY to your backend
npm run dev              # http://localhost:5173
npm run build            # typecheck + production build
```
In dev, `/api/*` is proxied to the backend with the `/api` prefix stripped. In production set `VITE_API_URL` to the API base URL (and enable CORS for the client origin on the server).

## Backend contract
The full list of endpoints and shapes is at the top of `src/lib/api.ts`. Key points:
- Auth is `Authorization: Bearer <jwt>`; the token is kept in localStorage (`tally.token`).
- Errors are non-2xx JSON `{ message, fields? }`. `fields` maps input names to messages and is shown next to the matching form field.
- `GET /resources` returns each resource with `bookmarked: boolean` for the caller.
- `GET /stats/summary?scope=community|me&weeks=8` returns `byWeek` rows shaped `{ weekStart: "YYYY-MM-DD", TRANSPORT: n, FOOD: n, ENERGY: n, WASTE: n, SHOPPING: n }`, with every category present (use 0) and one row per week, including empty weeks. Community scope must return aggregates only.
- Category values match the Prisma enums (`TRANSPORT`, `ARTICLES`, ...).

## Structure
```
src/
  lib/        api client, types, category colours/labels, formatters
  auth/       AuthContext (session restore, login, register, logout), RequireAuth
  components/ Layout, ConfirmDialog, Empty, CategoryDot, ResourceRow
  pages/      Login, Register, Dashboard, Actions, Resources, ReadingList
```
Rename the app in one place: `APP_NAME` in `src/lib/categories.ts` (and `<title>` in `index.html`).
