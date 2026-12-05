# Deploying Tally

Frontend on **Vercel**, backend + PostgreSQL on **Render** (or **Railway**). Both auto-deploy on every push to `main`. Allow about 20 minutes.

## Before you start (required)

1. **Commit your Prisma migrations.** The server runs `prisma migrate deploy` on start, which only applies migrations that exist in git.
   ```bash
   cd server
   npx prisma migrate dev --name init     # needs local Postgres: docker compose up -d
   git add prisma/migrations && git commit -m "Add initial migration" && git push
   ```
2. Run the app locally once (README quick start). Fix anything that breaks there first; it's much faster than debugging on a host.
3. Push the repo to GitHub.

## Order matters

Database and API first (you need the API URL), then the client, then tell the API the client's URL for CORS.

---

## Step 1: Backend on Render

**Option A: Blueprint (fastest).** `render.yaml` at the repo root defines the database and the API.

1. Render dashboard > **New > Blueprint** > connect your GitHub repo > **Apply**.
2. When prompted for `CLIENT_ORIGIN`, enter a placeholder (for example `https://placeholder.vercel.app`). You'll fix it in Step 3.
3. Wait for the deploy. Open `https://<your-service>.onrender.com/health`. You should see `{"status":"ok"}`.

**Option B: manual.**

1. **New > PostgreSQL**: name `tally-db`. Copy the **Internal Database URL**.
2. **New > Web Service** > your repo:
   - Root Directory: `server`
   - Build Command: `npm ci --include=dev && npm run build`
   - Start Command: `npm run db:deploy && npm start`
   - Health Check Path: `/health`
3. Environment variables:

| Name | Value |
|---|---|
| `DATABASE_URL` | Internal Database URL from the database |
| `JWT_SECRET` | 32+ random characters (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `CLIENT_ORIGIN` | Your Vercel URL (Step 3) |
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `20` |

Notes: free web services sleep when idle, so the first request after a while can take a minute. Check Render's current free-database terms, as free databases have had expiry limits.

## Step 1 (alternative): Backend on Railway

1. railway.com > **New Project > Deploy from GitHub repo** > pick your repo.
2. In the service **Settings**: set **Root Directory** to `/server`. `server/railway.json` supplies the build, start, and health-check commands.
3. In the same project: **New > Database > PostgreSQL**.
4. In the API service **Variables**:

| Name | Value |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (reference to the database service; rename `Postgres` if yours differs) |
| `JWT_SECRET` | 32+ random characters |
| `CLIENT_ORIGIN` | Your Vercel URL (Step 3) |
| `NODE_ENV` | `production` |

5. **Settings > Networking > Generate Domain**. Open `https://<domain>/health`.

## Step 2: Seed demo data (optional)

The seed creates 5 demo users (password `Password123!`), 12 resources and about 90 actions. Do this only for a demo deployment: those accounts have a publicly known password.

From your computer, with the database's **external** connection string (Render: database page > External Database URL; Railway: the Postgres service's public URL variable):

```bash
cd server
DATABASE_URL="<external connection string>" npm run db:seed
```

If you only want resources and no demo users, tell me and I'll split the seed.

## Step 3: Frontend on Vercel

1. vercel.com > **Add New > Project** > import your repo.
2. **Root Directory**: `client`. Framework preset: Vite (auto-detected). Build command `npm run build`, output `dist` (defaults).
3. **Environment Variables**: `VITE_API_URL` = your API's URL, no trailing slash (for example `https://tally-api.onrender.com`).
4. **Deploy.** `client/vercel.json` makes page reloads work on any route.

Vite bakes `VITE_*` variables in at build time, so if you change `VITE_API_URL` later you must redeploy the client.

## Step 4: Allow the client in CORS

On the API service, set `CLIENT_ORIGIN` to your exact Vercel URL: scheme and host only, no trailing slash, for example `https://tally.vercel.app`. Separate several origins with commas. Save, and let the API restart.

Vercel preview deployments get different URLs and will be blocked by CORS unless you add them. Use the production URL for the demo.

## Step 5: Verify

```bash
cd server
./scripts/smoke.sh https://<your-api-url>
```

It checks health, register, `/auth/me`, creating and listing an action, resources and community stats. Then open the Vercel URL in a private window and walk the regression checklist in `docs/PLAN.md` (Day 5).

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Browser console: CORS error | `CLIENT_ORIGIN` doesn't exactly match the Vercel URL (check `https`, no trailing slash), or the API hasn't restarted |
| Client shows "Can't reach the server" | `VITE_API_URL` missing or wrong, or not redeployed after changing it; or the free API is waking up |
| API crashes at start with "Invalid environment" | `JWT_SECRET` shorter than 16 characters, or `DATABASE_URL` missing |
| `prisma migrate deploy` says no migrations / tables missing | `server/prisma/migrations` isn't committed |
| Build fails: `tsc` not found | Build command lacks `--include=dev` |
| Rate limiting everyone at once | `NODE_ENV=production` not set, so client IPs aren't read from the proxy |
| Dashboard empty | Database not seeded, or no actions yet |

## Updating

Push to `main`. Render/Railway and Vercel rebuild automatically. Schema changes: run `npx prisma migrate dev --name <change>` locally, commit the new migration, push; the API applies it on start.
