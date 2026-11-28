# JobSync — Status, Improvements & Next Plan

Goal: replace `Task Scheduler.xlsx` with a web app. You should be able to add and filter clients, workers, tasks and institutes, see the full history of a client, worker or institute, and track money and progress.

---

## 1. Excel → App mapping

| Excel sheet | Rows | App entity | Notes |
|---|---|---|---|
| `TASKS` | ~1,450 real rows (4,999 incl. blanks) | `task` | CLIENT, TASK, TYPE, DEADLINE, SUBMITTED, CHARGES, CURRENCY, PKR, RECEIVED, HELPERS, BUDGET, PAID, PROFIT |
| `HELPERS` | ~257 | `worker` | NAME, CONTACT, QUALIFICATION, DOMAIN, BANK DETAILS, Specialty |
| `CLIENTS` | ~215 | `client` | NAME, INSTITUTION, COUNTRY, USERNAME, PASSWORD, PORTAL |
| `CLIENTS.INSTITUTION` (distinct) | — | `institute` | Taken from the client rows |
| `VALIDATIONS` | — | enums / settings | Task types, currencies, "due in next N days" filter, College/University rate card |
| `HOLMES`, `Sheet1` | — | *(later)* | Course / assessment planner (subject → assessments → due date → weight). Optional phase 3 |

**Gaps between the Excel data and the current schema (blocks a faithful import):**
- The task's **own** price and currency are missing. In Excel every task has `CHARGES + CURRENCY + PKR equivalent`. Today the currency only lives on the client.
- `PROFIT`, `RECEIVED` and `PAID` are yes/no flags in Excel. The app only has `*_payment_made` amounts. Either keep flags as well as amounts, or derive them from the amounts (recommended: derive, see BE-2).
- Currencies: Excel uses `kd` and `pln`, but the enum has `KWD` and no `PLN`. Add `PLN`, and map `kd` → `KWD` in the import.
- Worker fields `qualification`, `domain` and `bank details` have no columns (they would end up in `metadata` JSON, which can't be filtered).
- Client fields `portal username`, `password` and `portal URL` have no columns. **These are student credentials and must be stored encrypted** (see BE-1).
- `HELPERS = "Me"`: this means the work was done in-house. It needs a dedicated worker record or an `is_self` flag.

---

## 2. Current progress

### Backend (NestJS + TypeORM + Postgres)
| Area | Status |
|---|---|
| Auth (JWT login/signup) | ✅ Works |
| Users (list, get, change password, delete) | ✅ |
| Institutes CRUD + filter (name, country) + pagination | ✅ |
| Clients CRUD + filter (name, country, instituteName) | ✅ |
| Workers CRUD + filter (name, country, instituteName, specialty) | ✅ |
| Tasks CRUD + filter (name, client, worker, deadline range, status, payment status, type) | ✅ |
| Swagger at `/docs` | ✅ |
| History / aggregates / dashboard stats endpoints | ❌ |

### Frontend (React 18 + Vite + AntD + Zustand)
| Area | Status |
|---|---|
| Login / signup, protected routes, token handling | ✅ |
| Layout, sidebar, theming | ✅ |
| Institutes: list, create, detail/edit/delete | ✅ (detail has no clients or tasks) |
| Clients: list, create, detail/edit/delete | ✅ (detail has no task history) |
| Workers: list, create, detail/edit/delete | ✅ (detail has no task history) |
| Tasks: list with filters | ✅ |
| Tasks: create / edit / detail | ❌ The "Create Task" button has no handler. Clicking a row goes to `/tasks/:id`, which has no route |
| Dashboard | ⚠️ Stats are hard-coded (12 / 24 / 8 / 6) |
| Stats page | ⚠️ Placeholder only; will be merged into Dashboard (FE-8) |

**Overall:** about 45% done. The CRUD foundation exists on both sides. Still missing: task entry, history views, money tracking and the dashboard, which are what actually replaces Excel day to day.

---

## 3. Backend plan

### 3A. Improvements to the current implementation

**BE-1 Security (do first)**
- `RolesGuard` is never registered, so every `@Roles(...)` decorator is **ignored**. Only `HttpMethodGuard` is enforced. Register `RolesGuard` globally, or add it to `@UseGuards`.
- `POST /auth/signup` is public, so anyone who finds the URL can create an account. Disable it, or restrict it to admins (single-owner app).
- `CORS` is fully open (`enableCors()`). Use `CORS_ORIGIN` from env.
- The JWT secret falls back to the example value. Fail on startup if it is missing.
- Client portal credentials: add `portal_username`, `portal_password_enc` and `portal_url`, encrypted with AES-GCM using a key from env. Return them only from a dedicated admin endpoint, never in list responses.

**BE-2 Task schema (needed for the Excel import)**
- Add `currency` (task-level), `amount` (CHARGES), `amount_pkr` (PKR), `worker_budget` (BUDGET, in PKR), `client_paid` (bool or amount), `worker_paid` (bool or amount).
- Make `profit` a computed value (`amount_pkr - worker_budget`) in the response/query, not a stored column.
- Replace the ambiguous `submittedOnDate` status logic with an explicit `status` enum: `pending → assigned → in_progress → submitted → cancelled`. It is easier to filter and to show as a badge.
- Payment filter bug: `made = decided` counts a task as "paid" when both are 0 (an unpriced task). Use `decided > 0 AND made >= decided`.
- Default ordering is `deadlineDate DESC NULLS FIRST`. Use `ASC` for upcoming work, and make sort configurable (`sortBy`, `sortOrder`).

**BE-3 Worker / Client schema**
- Worker: add `qualification`, `domain` (text[]), `bank_details` (encrypted or admin-only), `is_self`. Change `specialties` from `text` to `text[]` (or `simple-array`), because it is typed `string[]` but stored as plain text.
- Drop `worker.institute_id`, since workers don't belong to institutes in your data. Confirm this first.
- Add `PLN` to the `Currency` enum. Name length 50 → 100.
- The unique index on `name` will break on duplicates like `Awais` / `Awais2`. Keep it, but also add a `phone` uniqueness check.

**BE-4 Filters: by ID, not only by name**
- Add `clientId`, `workerId`, `instituteId` and `currency` filters to tasks, plus a `dueWithinDays` filter (replaces the Excel "Tasks due in next N days" filter) and `overdue=true`.
- Clients: filter by `instituteId` and `country`, plus `hasPendingPayment`.
- Workers: filter by `domain` and `qualification`.
- Add a `search` param (one box that searches across name/task/client).
- Name `LIKE '%x%'` with no index gets slow at scale. Add a `pg_trgm` GIN index on `task.name`, `client.name` and `worker.name` (the env already has `FUZZY_SEARCH_SIMILARITY_THRESHOLD`).

**BE-5 Data integrity**
- Deleting a client or worker that has tasks will either fail with an FK error or orphan the tasks. Use **soft delete** (`@DeleteDateColumn`) plus an `isActive` flag, and block hard delete when tasks exist.
- Add DB indexes on `task.client_id`, `task.worker_id`, `task.deadline_date` and `client.institute_id`.

**BE-6 Code cleanup**
- `worker.module.ts` and `workers.module.ts` are duplicates. Delete `workers.module.ts`.
- There are two near-identical migrations with sample data (`1700000000000`, `1700000000023`). Squash them into one clean schema migration and move sample data to a seed script.
- Redis cache is configured but never used. Remove it for now (one less service to run), or use it only for dashboard stats.
- `API_PREFIX=api/v1` is in env but not applied. Call `app.setGlobalPrefix`.
- `mapToResponseDto` is hand-written in every controller. Use `class-transformer` `@Expose` / `ClassSerializerInterceptor`.
- The startup banner says "Modules Loaded: Auth, Users, Institutes", which is out of date.
- Add a global exception filter so error responses have one consistent shape.

### 3B. Next implementation

**BE-7 History & aggregate endpoints**
- `GET /client/:id/summary`: total tasks, by status, total billed (per currency + PKR), received, outstanding, first/last task date.
- `GET /client/:id/tasks`: paginated task history (or reuse `/task?clientId=`).
- `GET /worker/:id/summary`: tasks done, on-time %, total budget, paid, unpaid balance, domains worked.
- `GET /institute/:id/summary`, `/institute/:id/clients`, `/institute/:id/tasks`.
- Keep all of these as SQL `GROUP BY` queries in the repositories.

**BE-8 Dashboard**
- One endpoint, `GET /dashboard`, returns:
  - `cards`: dueThisWeek, overdue, unassigned, receivablePkr, payablePkr
  - `upcoming`: next 7 days of tasks (limit 10)
  - `monthly`: revenue + profit in PKR for the last 6 months
- No other stats endpoints for now.

**BE-9 Payments ledger (optional, recommended)**
- Excel allows only one paid/received flag per task. A `payment` table (`task_id`, `direction: in|out`, `amount`, `currency`, `amount_pkr`, `date`, `method`, `note`) would support partial payments and an audit trail. Task paid/received is then derived from the ledger.

**BE-10 Settings / lookups**
- Move the `VALIDATIONS` sheet into config: task types (currently a hard-coded enum), currencies + **exchange rates to PKR** (used to auto-fill `amount_pkr`), and the College/University rate card.
- `GET/PUT /settings`.

**BE-11 Export & activity**
- `GET /task/export?…filters` → CSV/XLSX (you'll still want spreadsheets now and then).
- Simple `audit_log` table (who changed what, when) via a TypeORM subscriber.

---

## 4. Frontend plan

### 4A. Improvements to the current implementation

**FE-1 Fix broken / fake pieces**
- The "Create Task" button does nothing. Wire it to a `CreateTaskModal`.
- Clicking a task row navigates to `/tasks/:id`, but that route doesn't exist. Add `TaskDetailPage` (or open a drawer instead).
- The dashboard numbers are hard-coded. Load them from `/dashboard` (BE-8).
- Hide the signup route once the backend locks it down (BE-1).

**FE-2 Filters UX**
- Client / worker / institute filters are free-text name boxes. Replace them with **searchable `Select`s** (async, by ID) to match BE-4.
- Store filters in the **URL query string** (`useSearchParams`) so views are shareable, survive a refresh, and the back button works.
- Add quick-filter chips like Excel: *Due this week*, *Overdue*, *Unassigned*, *Unpaid by client*, *Worker unpaid*.
- Debounce text inputs. Add a "Clear all" button and show the active-filter count.
- Server-side sorting on table columns.

**FE-3 Data layer**
- The four Zustand stores (`client`, `worker`, `task`, `institute`) duplicate the same fetch/loading/error code. Move server data to **TanStack Query** (caching, refetch after mutations, pagination) and keep Zustand only for auth/UI state.
- Remove the wrong dependency `@types/react-router-dom` (v5 types; RR7 ships its own).
- Add a `task.ts` type to `shared/types` (task types currently live in the service file).

**FE-4 Styling consistency**
- Three styling systems are in use: AntD tokens, styled-components and Tailwind. Choose AntD tokens plus one of the other two. Recommended: AntD + Tailwind utilities, and drop styled-components over time.

**FE-5 Detail pages**
- The client, worker and institute detail pages show only profile fields plus a raw metadata JSON editor. Replace the raw JSON editing with proper fields once BE-3 lands.

### 4B. Next implementation

**FE-6 Task entry (highest value: daily use)**
- `CreateTaskModal` / `EditTask` with: client (searchable, with an "add new client" option), name, type, deadline date + time, amount + currency → auto-filled PKR (from exchange-rate settings, editable), worker + budget, profit preview, status.
- **Fast entry mode:** keyboard-friendly, "Save & add another", and a "Duplicate task" action. Excel is fast, so the form must be just as fast.
- Inline status / paid toggles directly in the table row.

**FE-7 History views**
- **Client detail:** summary cards (tasks, billed, received, outstanding) + tabs: *Tasks* (filterable table) · *Payments* · *Portal credentials* (admin-only, reveal on click).
- **Worker detail:** summary cards (tasks, earned, paid, balance due, on-time %) + tabs: *Tasks* · *Payments* · *Bank details* (admin-only).
- **Institute detail:** summary + tabs: *Clients* · *Tasks*.
- Build all of these from one reusable `<TaskTable filters={{clientId}} />` component.

**FE-8 Dashboard (single page; remove the Stats page)**
- Merge Dashboard and Stats into one page. Delete `StatsPage`, the `/stats` route and its sidebar item.
- Keep it simple, with three blocks only:
  1. **4 cards:** Due this week · Overdue · Unassigned · Outstanding (receivable from clients / payable to workers, in PKR). Each card links to the Tasks page with that filter applied.
  2. **Upcoming deadlines:** tasks due in the next 7 days (client, task, worker, deadline, status), max ~10 rows, plus a "View all" link.
  3. **One chart:** revenue vs profit per month, last 6 months (Recharts or `@ant-design/charts`).
- Not on the dashboard: breakdowns by institute, client or type, and the worker leaderboard. Those belong on the detail pages or can be reached through Tasks filters.

**FE-9 Payments (if BE-9)**
- Record a payment from a task or from a client/worker page. Add an outstanding-balances page.

**FE-10 Settings page**
- Task types, currencies + exchange rates, rate card, and user management (admin only).

**FE-11 Quality of life**
- Export the current filtered table to CSV/XLSX.
- Global search (Ctrl+K) across clients, workers and tasks.
- Mobile-friendly tables (card layout under 768px), so you can check tasks from your phone.
- Empty, loading and error states on every page.

---

## 5. Suggested order

| Phase | Backend | Frontend | Outcome |
|---|---|---|---|
| **1 — Fix & align** ✅ done 2026-11-27 | BE-1, BE-2, BE-3, BE-6 | FE-1 (task create/detail), FE-3 | Schema matches Excel data, tasks can be added |
| **2 — Daily use** ✅ done 2026-11-27 (BE-5: `isActive` archive flag instead of a separate `deletedAt`) | BE-4, BE-5, BE-7 | FE-2, FE-6, FE-7 | Excel can be retired for daily work |
| **3 — Insight** ✅ done 2026-11-27 | BE-8, BE-10 | FE-8, FE-10 | Dashboard, progress, settings |
| **4 — Polish** ✅ done 2026-11-27 (FE-4: AntD + plain CSS; styled-components and the unused Tailwind removed) | BE-9, BE-11 | FE-4, FE-5, FE-9, FE-11 | Payments ledger, export, mobile |
| *Optional* | Course/assessment planner (`HOLMES` sheet) | Planner page | Plan assessments per subject |
