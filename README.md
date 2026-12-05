# Admin: Super Admin console

The internal console Bluespark staff use to run the platform: users across every portal, staff roles and permissions, employer companies, candidate verification and listing approvals, platform modules and announcements, reports, the audit log and platform settings. It's a Next.js 16 App Router app served under `/admin` on the website's port (multi-zones), sharing the Bluespark design tokens with the other apps.

```bash
npm run dev          # http://localhost:3002/admin (or via the website on :3000/admin)
npm run lint
npm run check-types
npm run build
```

## Modules

| Route | Module | Permission |
| --- | --- | --- |
| `/login` | Sign-in (redirects to the dashboard when already signed in) | none |
| `/dashboard` | Totals, account status, revenue, pending approvals, alerts, growth and registrations charts, candidate funnel, recent activity and sign-ups | console access; sections follow `reports.view`, `users.view`, `audit.view` |
| `/users`, `/users/[id]` | Search, filter, sort and page every account; invite, edit, activate/deactivate, change role, delete; account details, candidate journey and activity history | `users.view`, `users.manage`, `users.delete` |
| `/roles` | Role cards, permission matrix, custom roles | `users.view` to see, `roles.manage` to change |
| `/employers` | Companies with plan usage and teams; approve, reject, suspend, reinstate | `employers.view`, `employers.manage` |
| `/approvals` | Candidate verifications, listing requests and employer sign-ups, oldest first | `verifications.review`, `listings.review`, `employers.manage` |
| `/platform` | Module switches per portal; announcements with audience and schedule | `platform.manage` |
| `/reports` | Date-range analytics (presets or custom) compared with the previous period; CSV export | `reports.view`, `reports.export` |
| `/activity`, `/activity/export` | Filterable audit log with field-level changes; CSV export | `audit.view` (+ `reports.export` to export) |
| `/settings` | Profile and notification preferences; platform configuration and security policy for Super Admins | console access; `settings.manage` |

## Roles and security

- **Super Admin** holds every permission. `roles.manage` and `settings.manage` are reserved for it and can't be granted to another role, so no one else can rewrite access rules or the security policy.
- **System roles**: Super Admin (locked), Admin, Interviewer and Recruiter (the last three match `Role` in apps/talent). Super Admins can add custom roles, for example Support Agent or Finance Analyst.
- **Console access** needs a staff account whose role has at least one permission. Candidates, employer users and permission-less staff see a "no access" screen.
- **Escalation rules**, enforced by the API and re-checked in server actions: nobody changes their own role or status or deletes themselves; only a Super Admin can act on another Super Admin; non-Super Admins can only assign roles whose permissions they already hold; the last active Super Admin can't be deactivated, demoted or deleted; company owners can't be deleted before ownership moves.
- **Layers**: `src/proxy.ts` redirects requests without a session cookie (optimistic). `app/(console)/layout.tsx` asks the API for `/admin/me` on every request (401 → sign-in, 403 → no access). Every server action validates input (`src/lib/schemas.ts`) and re-checks the permission (`src/lib/actions/helpers.ts`). The API makes the final decision. Hiding UI is a convenience only.
- **Sessions**: sign-in stores the API's opaque token in an httpOnly, `SameSite=Lax` `bs_session` cookie (Secure in production). Deactivating an account revokes its sessions. Failed sign-ins lock an account for 15 minutes after the configured number of attempts.
- **Audit log**: every sign-in, failed sign-in and change to users, roles, employers, reviews, modules, announcements and settings is recorded with actor, target, field-level changes, IP and severity. The visitor's IP is forwarded to the API in `X-Forwarded-For`.

## How data flows

```
page (Server Component) ──► src/lib/api/admin.ts      typed reads, one function per endpoint
server action           ──► src/lib/actions/*.ts      validate → permission check → API
                               │
                               ▼
                        src/lib/api/client.ts         apiRequest(): forwards bs_session as a bearer token
                               │
              ┌────────────────┴────────────────┐
        API_URL set (live)              no API_URL under `next dev` (demo)
        apps/api /v1/admin/*, /v1/staff/*      src/lib/demo/router.ts → in-memory store
```

Shapes live in `src/lib/types.ts`. Candidate, verification, listing and payment types mirror apps/talent; employer roles and plans mirror apps/employers.

## API contract for apps/api

All paths are under `/v1`. Errors use the same body as the other apps: `{ "error": { "code", "message", "fields" } }` with 400/401/403/404/409/422/429.

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| POST | `/auth/sessions` | none | `{ email, password, remember }` → `{ token, expiresAt }`; throttling, MFA, account status |
| DELETE | `/auth/sessions/current` | session | Revokes the current session |
| GET | `/admin/me`, `/admin/me/counts`, `/admin/alerts` | console | Session, sidebar counts, derived alerts |
| GET | `/admin/overview` | console | Sections null without `reports.view`, `users.view`, `audit.view` |
| GET / POST | `/admin/users` | `users.view` / `users.manage` | `q, type, status, role, sort, page`; invite creates a pending account |
| GET / PATCH / DELETE | `/admin/users/:id` | `users.view` / `users.manage` / `users.delete` | |
| POST | `/admin/users/:id/status` | `users.manage` | `{ status: active \| inactive, reason }` |
| PUT | `/admin/users/:id/role` | `users.manage` | `{ roleId }`; escalation rules above |
| GET / POST | `/admin/roles` | `users.view` or `roles.manage` / `roles.manage` | |
| PATCH / DELETE | `/admin/roles/:id` | `roles.manage` | Super Admin locked; system roles can't be deleted or renamed |
| GET | `/admin/employers`, `/admin/employers/:id`, `/admin/employers/options` | `employers.view` (`users.manage` for options) | |
| POST | `/admin/employers/:id/decision`, `/admin/employers/:id/status` | `employers.manage` | approve/reject a pending sign-up; suspend/reinstate |
| GET | `/staff/verifications`, `/staff/listings` | `verifications.review`, `listings.review` | Existing apps/talent contract |
| POST | `/staff/candidates/:id/verification`, `/staff/candidates/:id/listing` | same | Existing apps/talent contract |
| GET | `/admin/reports?from&to` | `reports.view` | Buckets by day (≤31 days), week (≤120) or month, in the platform time zone |
| GET | `/admin/audit-logs` | `audit.view` | `q, category, actor, severity, from, to, page` |
| GET | `/admin/platform`; PATCH `/admin/platform/modules/:key` | `platform.manage` | |
| POST / PATCH / DELETE | `/admin/announcements[/:id]` | `platform.manage` | |
| GET | `/admin/settings` | console | `platform` and `security` only for `settings.manage` |
| PATCH | `/admin/me/profile`; PUT `/admin/me/notifications` | console | |
| PATCH | `/admin/settings/platform`, `/admin/settings/security` | `settings.manage` | Security refuses an allowlist that excludes the caller |

`src/lib/demo/router.ts` implements every rule above and is the reference for the real implementation.

## Demo mode

Until apps/api serves these endpoints, `next dev` runs on an **in-memory mock** in `src/lib/demo`: about 240 candidates across every journey stage, 36 companies with teams and plans, 14 staff accounts, Razorpay plan payments, review decisions and 60 days of audit history, all fictional and generated deterministically.

- A banner marks the data as sample data. Writes work and persist until the server restarts; bump `seedVersion` in `src/lib/demo/seed.ts` to rebuild.
- The sign-in page lists one demo account per access level (Super Admin, Admin, Support Agent, Finance Analyst, and an Interviewer with no console access). They share the password shown there.
- Delete `src/lib/demo` once the API is live; only `lib/api/client.ts` and the sign-in page's demo hint import it.

| Variable | Default | Purpose |
| --- | --- | --- |
| `API_URL` | unset | Base URL of apps/api. Setting it switches the console to live mode. |
| `AUTH_COOKIE_NAME` | `bs_session` | Session cookie forwarded to the API. |
| `ADMIN_DEMO_MODE` | off (on under `next dev`) | Serve the demo mock from a production build (previews only). |
| `DEMO_LATENCY_MS` | `150` | Simulated API latency in demo mode, so loading states are visible. |

With neither `API_URL` nor demo mode, screens show a "service not connected" state instead of failing.
