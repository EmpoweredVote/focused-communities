# Focused Communities — project notes for Claude

Load the ev-primer skill before writing code; use ev-designer for any UI work.

## Real data, current code (read before building UI)

Volunteers and designers: build on live public data, never on invented data. Invented data in a
component becomes rework for whoever merges the PR.

- **`npm run dev` in `frontend/` with no `.env` reads the live public API** through the dev server's `/api` proxy (`frontend/vite.config.ts`, target the accounts engine's `/fc/api`). No keys and no local backend. **The backend in `src/` is frozen** — it now lives in `ev-accounts/backend/src/focused_communities/` (see `FROZEN.md`); change API code there, not here.
- **Fetch through `frontend/src/lib/apiFetch.ts` (the hooks in `frontend/src/hooks/`).** Never type real-looking names, numbers, dates, quotes or IDs into a
  component, not even as placeholders. Interface copy is fine.
- **If a request fails, say so and stop.** Report the URL and status. Do not swap in invented data.
- **Data the API does not serve yet** goes in one module under `frontend/src/mocks/`, shaped like the
  response, starting with `// Stands in for: GET /api/<route> — not yet served by the API`. List it
  in the PR under "Data this needs from the API".
- **The site’s own words are not a mock.** Editorial copy the site publishes under its own name —
  today just the Empowered Stewardship argument — lives in `frontend/src/content/`, not in
  `src/mocks/`. The test is what happens when the API catches up: a mock is deleted then, and
  content is not, because no route was ever going to serve it. Content still carries the rule that
  matters: it is about Empowered Vote, written by us, and it names no real third party.
- **Signing in locally needs no setup** (security audit F6-04, 2026-11-29). The access token lives in
  memory only (`frontend/src/lib/session.ts`); never read or write `ev_token` in storage. On load the
  app asks the accounts API's cookie for a token (`GET /accounts-api/auth/session` in dev — the dev
  server proxies `/accounts-api` to the live accounts API's `/api` and stores its cookie for
  localhost). Signed out, that call answers 401 and you stay signed out. "Sign in" opens a local copy
  of the sign-in page (`/dev-sign-in`) that signs in to a real account.
  Account and user data is off-limits for design work; mock signed-in states under `frontend/src/mocks/`.
- **Production has no threads yet.** `VITE_DEMO_THREADS=1 npm run dev` serves the synthetic threads in
  `frontend/src/mocks/demoThreads.ts` (every author is a "Demo" pseudonym; writes are off). Communities
  and stances stay live. Extend that file rather than hardcoding posts in components.
- **The argument-tree API is live; production's trees are empty** (checked 2026-11-04).
  `GET /api/communities/:id/claims/root` and `/claims/shape` both answer 200 against the live API —
  the earlier note here said they 404, which stopped being true when `feat/fc-claims-api` shipped.
  What production has is a bare root claim per community and no children: `shape` returns one node
  with `completeThroughDepth: null`, so the argument band and its map render but hold nothing.
  `VITE_DEMO_CLAIMS=1 npm run dev` serves the synthetic tree in `frontend/src/mocks/demoClaims.ts`
  (dev only; writes are off on claim routes only, so threads keep working). Reach for it to see a
  tree with depth, and with the merged and removed states production cannot show you yet — not
  because the API is missing. Extend that file rather than hardcoding claims in components.
- **Start from current `master`:** `git fetch origin && git switch -c <branch> origin/master`.
  The default branch is `master`; there is no `main`, so `origin/main` fails.

`@empoweredvote/ev-ui` is the shared component library and is published to npm. `frontend/`
depends on it from 2026-11-29 (sign-in session helpers, F6-04), but no component imports it yet.
Prefer using the package to hand-restyling something it already provides.

The `ev-designer` skill in EmpoweredVote/ev-ui (`plugins/ev-designer/`) has the index of public
routes with sample responses, and is useful either way.

## Render settings live in ev-infra

This repo's Render services (`focused-communities-frontend` and the suspended `focused-communities` web service) are managed by the Render Blueprint in
[`EmpoweredVote/ev-infra`](https://github.com/EmpoweredVote/ev-infra) (`render.yaml`).

- Build and start commands, rewrites, headers, custom domains, plans, cron
  schedules and build filters change **only through a PR to ev-infra**. Render
  syncs its `main` branch automatically.
- A setting changed in the Render dashboard is **undone on the next sync**.
- Env var **values** are the exception: set them in the Render dashboard. Add a
  new variable's name to ev-infra (with `sync: false`) so the record stays complete.
- Do not add a `render.yaml` to this repo. Render does not read it.
