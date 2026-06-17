# Void + node-postgres dev repro: `ReferenceError: require is not defined`

Minimal reproduction of a `require is not defined` crash when a [Void](https://void.cloud) app
configured with `database: "pg"` runs a Postgres query under `vite dev`.

## TL;DR

A blank Void app + `database: "pg"` + one route that runs a `db` query → **HTTP 500** with
`ReferenceError: require is not defined` thrown from the dev worker runner.

`node-postgres` (`pg`) is CommonJS and calls `require()`. Under `vite dev`, the dev runner
evaluates it without a working `require`, even though `nodejs_compat` is set and (per
instrumentation) the nodejs-compat shim is injected. The same code runs fine on a **deployed**
Worker (where `nodejs_compat` provides `require` at runtime) — this is dev-only.

## Versions

Exact versions are pinned in `pnpm-lock.yaml`. Resolved here:

| package | version |
| --- | --- |
| void | 0.9.3 |
| vite | 8.0.16 (stock) |
| @cloudflare/vite-plugin | 1.41.0 |
| wrangler | 4.101.0 |
| miniflare | 4.20260616.0 |
| pg | 8.21.0 |

Node 24, pnpm 10, macOS (arm64).

## Reproduce

```bash
pnpm install
docker compose up -d            # local Postgres on :5432 (or point DATABASE_URL anywhere)
cp .env.example .env.local
pnpm dev                        # vite dev, http://localhost:5173
curl http://localhost:5173/     # → HTTP 500
```

## Expected vs actual

- **Expected:** `{"ok":true,"count":0}`
- **Actual:** `Internal Server Error`, and the dev server logs:

```
ReferenceError: require is not defined
    at runInRunnerObject (workers/runner-worker/index.js:107:3)
    at /bundle/virtual:void-routes:95:15
    at dispatch (.../hono/dist/compose.js:22:17)
    ...
    at .../.void/entry.ts:99:44
    at maybeCaptureError (workers/runner-worker/index.js:51:10) {
  remote: true
}
```

## What's been ruled out

- **Connectivity** — `pg` connects to the DB directly in ~40ms. The crash fires *before* the SQL
  runs, so the queried table doesn't even need to exist.
- **App code** — this is a blank app; a static route with no `db` query serves `200`. `pg` is the
  isolated trigger.
- **Versions** — fails on the latest stock toolchain above (also reproduced on older versions).
- **Schema/db usage** — schema uses `void/schema-pg`, the `db` instance comes from `void/db`; no
  direct `drizzle-orm` imports.
- **The shim** — instrumenting `@cloudflare/vite-plugin`'s `VIRTUAL_WORKER_ENTRY` loader shows
  `getNodeJsCompat(env)` returns truthy (the shim *is* injected), yet `require` is still undefined
  when node-postgres's CommonJS evaluates in the module runner.

## Files

- `void.json` — `database: "pg"` + `nodejs_compat`
- `db/schema.ts` — one table via `void/schema-pg`
- `routes/index.ts` — `db.select()` from that table (the only thing that touches `pg`)
- `vite.config.ts` — just `voidPlugin()`
