# PakTech Careers — Job Portal

A full-stack professional job portal for Pakistan's tech ecosystem. Employers post jobs/internships, candidates apply, events are managed, and admins oversee the whole platform.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at `/api`)
- `pnpm --filter @workspace/job-portal run dev` — run the React frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `SESSION_SECRET` — JWT signing secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, wouter, TanStack Query
- API: Express 5 with bcryptjs + jsonwebtoken auth
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — Single source of truth for the API contract
- `lib/db/src/schema/` — Drizzle DB schema (users, jobs, companies, applications, events, notifications)
- `lib/api-client-react/src/generated/` — Generated React Query hooks
- `lib/api-zod/src/generated/api.ts` — Generated Zod validation schemas
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/middlewares/auth.ts` — JWT auth middleware
- `artifacts/job-portal/src/` — React frontend pages and components

## Architecture decisions

- Contract-first OpenAPI → codegen → typed hooks on frontend and Zod validators on backend
- JWT stored in localStorage; custom-fetch attaches `Authorization: Bearer` header on every request
- `lib/api-zod` uses `mode: "single"` to avoid TS2308 collision between Zod and TS types barrels
- DB schema uses Drizzle ORM; all tables defined in `lib/db/src/schema/` with `drizzle-zod` for insert schemas
- Role-based access: student, graduate, professional, company, institute, admin

## Product

- **Landing page** with live job stats, featured jobs, upcoming events
- **Job listings** with filters (type, location, stipend range, search)
- **Job detail + apply** with cover letter
- **Company & University directory** with profiles
- **Events** (seminars, job fairs, workshops) with registration
- **Candidate dashboard** with application status tracking and notifications
- **Post a job** form for employers
- **Admin panel** with stats, user management, job approvals
- **Auth** (register with role selection, login)

## Demo accounts (password for all: `password`)

- Admin: `admin@jobportal.pk`
- Employer: `hr@systemsltd.com`
- Student: `ahmed@student.lums.edu.pk`
- Graduate: `sara@gmail.com`

## Gotchas

- After every `openapi.yaml` change, run codegen: `pnpm --filter @workspace/api-spec run codegen`
- The `lib/api-zod/src/index.ts` exports only from `./generated/api` (not types/) to avoid TS2308 collisions
- Orval uses `mode: "single"` for the zod output — do not change to "split" without checking for barrel collisions

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
