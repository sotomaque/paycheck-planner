# Paycheck Planner

A personal finance app for planning and allocating paychecks. Enter your income sources, assign allocations by category (fixed, savings, transfer, debt), track to-dos per paycheck, and see your unallocated balance at a glance.

---

## Tech stack

| Layer | Technology |
|-------|-----------|
| Runtime | [Bun](https://bun.sh) |
| Framework | [Next.js 16](https://nextjs.org) (App Router), React 19 |
| API | [tRPC 11](https://trpc.io) with Zod validation |
| Database | PostgreSQL via [Supabase](https://supabase.com) + [Prisma](https://prisma.io) |
| Auth | [Clerk](https://clerk.com) |
| UI | [Tailwind CSS 4](https://tailwindcss.com) |
| Quality | Biome · Lefthook · Playwright E2E |

---

## Project structure

```
apps/web        → Next.js frontend
packages/api    → tRPC routers
packages/auth   → Clerk auth abstraction
packages/db     → Prisma schema & client
packages/ui     → Shared UI components
```

---

## Getting started

```bash
bun install
cp apps/web/.env.example apps/web/.env       # fill in your keys
cp packages/db/.env.example packages/db/.env # fill in your DB URLs
cd packages/db && bun run db:push            # create tables
bun dev                                      # start dev server
```

The app runs at `http://localhost:3000` with Turbopack HMR.

See [Environment file layout](#environment-file-layout) for detailed configuration.

---

## Development workflows

### Running local dev

1. Copy the example env files and fill in your keys:
   ```bash
   cp apps/web/.env.example apps/web/.env
   cp packages/db/.env.example packages/db/.env
   ```
2. Add your Clerk keys and Supabase database URLs to both files.
3. Push the Prisma schema and start the dev server:
   ```bash
   cd packages/db && bun run db:push
   bun dev
   ```

### Running against local Supabase

For fully offline development:

1. Make sure Docker Desktop is running.
2. Start the local Supabase stack:
   ```bash
   bunx supabase start
   ```
3. Switch your environment to local:
   ```bash
   cd apps/web && bun run env:local
   ```
4. Push the Prisma schema to the local database:
   ```bash
   cd packages/db && bun run db:push
   ```
5. (Optional) Reset the local database to re-apply migrations and seed data:
   ```bash
   cd packages/db && bun run db:reset
   ```
6. Start the dev server:
   ```bash
   bun dev
   ```

The local Supabase database runs on `localhost:54322`.

### Running locally against production

To switch back to the production database:

```bash
cd apps/web && bun run env:prod
```

This copies `apps/web/.env.local.prod` → `.env.local` and `packages/db/.env.prod` → `packages/db/.env`.

### Pointing at a deployed preview branch

1. Go to [Supabase dashboard](https://supabase.com/dashboard) → your project → the preview branch → **Settings → Database → Connection string**
2. Copy the pooled (port 6543) and direct (port 5432) connection strings
3. Paste them into `apps/web/.env.local.preview` and `packages/db/.env.preview`
4. Switch your local environment:
   ```bash
   cd apps/web && bun run env:preview
   ```
5. Start the dev server:
   ```bash
   bun dev
   ```

### Environment file layout

```
apps/web/
  .env                ← shared keys (Clerk, etc.) — gitignored
  .env.local          ← DB URLs for current session — gitignored, swapped by toggle scripts
  .env.local.local    ← local Supabase DB URLs — gitignored
  .env.local.prod     ← production DB URLs — gitignored
  .env.local.preview  ← preview branch DB URLs — gitignored
  .env.example        ← template with all required keys — committed

packages/db/
  .env                ← DB URLs for Prisma CLI — gitignored, swapped by toggle scripts
  .env.local-template ← local Supabase DB URLs — committed
  .env.prod           ← production DB URLs — gitignored
  .env.preview        ← preview branch DB URLs — gitignored
  .env.example        ← template — committed
```

> **Tip:** The toggle scripts update both the web app env and the Prisma CLI env, so `prisma db push` and `prisma studio` will also point at the correct database.

---

## Database (Supabase)

The project uses **Supabase** for PostgreSQL with **Prisma** as the ORM. Schema changes go through Supabase migrations (not `prisma migrate`), and Prisma is used only for client generation.

### First-time setup

```bash
bunx supabase login                              # authenticate with Supabase
bunx supabase link --project-ref <PROJECT_REF>   # link to your Supabase project
```

### Making schema changes

1. Edit `packages/db/prisma/schema.prisma`
2. Apply to local/dev DB: `cd packages/db && bun run db:push`
3. Generate migration: `cd packages/db && bun run db:migrate:new <descriptive_name>`
4. Verify: `cd packages/db && bun run db:reset` (replays all migrations + seed)
5. Generate Prisma client: `cd packages/db && bun run db:generate`
6. Commit both `schema.prisma` and the new `supabase/migrations/<timestamp>_<name>.sql`

### Key commands

| Command | Description |
|---------|-------------|
| `cd packages/db && bun run db:generate` | Regenerate Prisma client |
| `cd packages/db && bun run db:push` | Push schema to database |
| `cd packages/db && bun run db:migrate:new <name>` | Generate a new migration from schema diff |
| `cd packages/db && bun run db:reset` | Drop & recreate DB from migrations + seed |
| `cd packages/db && bun run db:studio` | Open Prisma Studio |

---

## Testing

### Unit tests

Unit tests use `bun:test` and live in `__tests__/` directories.

```bash
cd apps/web && bun run test        # run all unit tests
```

### E2E tests

E2E tests use [Playwright](https://playwright.dev).

```bash
cd apps/web && bun run test:e2e      # headless
cd apps/web && bun run test:e2e:ui   # Playwright UI mode
```

Against a deployed preview:

```bash
PLAYWRIGHT_TEST_BASE_URL=https://your-preview.vercel.app \
  cd apps/web && bun run test:e2e
```

---

## Code quality

### Linting & formatting

[Biome](https://biomejs.dev) handles both linting and formatting.

```bash
bun run biome:check          # check for lint + format issues
bun run biome:fix            # auto-fix all issues
bun run format               # format only
```

### Git hooks (Lefthook)

| Hook | What runs |
|------|-----------|
| `pre-commit` | Biome check + auto-fix on staged files only |
| `pre-push` | TypeScript typecheck and unit tests (in parallel) |

---

## Scripts reference

| Command | Description |
|---------|-------------|
| `bun dev` | Start all workspaces |
| `bun run --filter web dev` | Start web app only |
| `bun run --filter web lint` | Lint with Biome |
| `bun run --filter web typecheck` | TypeScript type-check |
| `bun run --filter web test` | Run unit tests |
| `bun run --filter web test:e2e` | Run E2E tests |
| `bun run format` | Format all files with Biome |
| `cd apps/web && bun run env:local` | Switch to local Supabase |
| `cd apps/web && bun run env:prod` | Switch to production DB |
| `cd apps/web && bun run env:preview` | Switch to preview branch DB |

---

## Deploying to Vercel

| Setting | Value |
|---------|-------|
| Framework Preset | Next.js |
| Root Directory | `apps/web` |
| Build Command | `cd ../.. && bun run build --filter=web` |
| Install Command | `bun install` |

Add these environment variables in Vercel:
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `POSTGRES_PRISMA_URL`
- `POSTGRES_URL_NON_POOLING`
- `NEXT_PUBLIC_APP_URL`
