# Supabase setup (accounts + credits)

Replace Express SQLite for **auth, credits, AI job ledger, IAP**. Azure Functions keep calling fal; they talk to Supabase with the **service role** key (no Container Apps, no `CREDITS_API_BASE`).

```mermaid
flowchart LR
  Phone["Companion"] -->|"signIn / read balance"| SB["Supabase"]
  Phone -->|"JWT + POST /api/ai/generate"| Fn["Azure Function"]
  Fn -->|"service_role: charge/refund"| SB
  Fn --> Fal["fal.ai"]
```



## 1. Project you already created

In [Supabase Dashboard](https://supabase.com/dashboard):

1. Open your project.
2. **Project Settings → API** — copy:
  - **Project URL** → `SUPABASE_URL`
  - **anon public** key → phone app only
  - **service_role** key → Azure Function only (**never** ship in the APK)

Prefer a region close to AU users if you can still change it (otherwise leave as-is).

## 2. Create tables + RPCs

1. Dashboard → **SQL Editor** → **New query**.
2. Paste and **Run** `[supabase/migrations/001_neocanvas_core.sql](../supabase/migrations/001_neocanvas_core.sql)`.
3. Paste and **Run** `[supabase/migrations/002_chat_and_library.sql](../supabase/migrations/002_chat_and_library.sql)` (Create chat + Library AI history).
4. Optional: `[supabase/migrations/003_library_archive.sql](../supabase/migrations/003_library_archive.sql)` (`archived_at` for Archive in Library History; restore via **Archived** filter → select → **Unarchive**). Without this migration the app retries queries without `archived_at` and uses the on-device archive set. **Archived** items are hidden from History → ALL / AI / PHONE / CATALOG until you open **Archived** and Unarchive.
5. If IAP grant fails with `column reference "credits" is ambiguous`, run `[supabase/migrations/004_fix_grant_iap_credits.sql](../supabase/migrations/004_fix_grant_iap_credits.sql)` (see Troubleshooting).

You should get tables:


| Table           | Purpose                                       |
| --------------- | --------------------------------------------- |
| `profiles`      | `id` = Auth user, `credits`, name/email       |
| `credit_ledger` | Audit trail (+/−)                             |
| `ai_jobs`       | Generate job status / URLs                    |
| `chat_sessions` | Create tab chats (per account)                |
| `library_items` | Library History (AI art, later phone/catalog) |
| `iap_receipts`  | Idempotent store purchases                    |
| `subscriptions` | Phase 2 plans (optional now)                  |


Plus RPCs (server-only via `service_role`):

- `charge_credits(user, amount, job_id, kind)` → new balance or error  
- `refund_credits(user, amount, job_id)`  
- `grant_iap_credits(...)` → idempotent pack grant

Signup trigger: new Auth user → profile + **15 welcome credits** (same as Express `WELCOME_CREDITS`).

## 3. Enable Auth providers

**Authentication → Providers:**

- Enable **Email** (for dogfood).
- Later: **Google** / **Apple** as needed for store.

**Authentication → URL configuration:** add any redirect URLs you use (Expo / deep links) when you wire magic links.

## 4. Confirm RLS

**Authentication → Policies** (or Table Editor → each table):

- Authenticated users can **SELECT** their own `profiles` / ledger / jobs.
- They **cannot** change `credits` (trigger blocks non–`service_role` updates).
- Charge/refund/IAP only via RPCs + Function `service_role`.

Smoke test in SQL Editor (optional):

```sql
-- After you create a test user in Authentication → Users:
select id, email, credits from public.profiles;
```

## 5. Keys for Azure Function (next coding step)

App settings on `neocanvas-ai` (replace Express credit settings later):


| Setting                     | Value                                                                |
| --------------------------- | -------------------------------------------------------------------- |
| `SUPABASE_URL`              | Project URL                                                          |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role secret                                                  |
| Remove later                | `CREDITS_API_BASE`, `INTERNAL_API_KEY` (once Function uses Supabase) |


Keep `JWT_SECRET` only if you still verify custom Express JWTs. With Supabase Auth, the Function should verify the **Supabase JWT** (JWKS / `SUPABASE_JWT_SECRET` from Project Settings → API → JWT Secret).

## 6. Companion (next coding step)

1. `npx expo install @supabase/supabase-js`
2. Store in app config / env (public only):
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
3. Replace `[mobile/lib/auth.tsx](../mobile/lib/auth.tsx)` Express login/register with `supabase.auth.signUp` / `signInWithPassword`.
4. Read balance: `from('profiles').select('credits').single()`.
5. AI calls: send `Authorization: Bearer <supabase_access_token>` to `https://neocanvas-ai.azurewebsites.net/api/ai/...`.

## 7. Wire Function `creditsClient` (next coding step)

Replace HTTP to Express with:

```js
// Pseudocode — implement in Agent mode
await supabase.rpc('charge_credits', {
  p_user_id: userId,
  p_credits: credits,
  p_job_id: jobId,
  p_kind: kind,
});
```

Use `@supabase/supabase-js` with the **service role** key inside the Function only.

## 8. What stays out of Supabase (for now)


| Concern                       | Where                                             |
| ----------------------------- | ------------------------------------------------- |
| R2 art catalog                | Cloudflare (already)                              |
| fal generation                | Azure Function                                    |
| Local Wi‑Fi frame pair/upload | Frame + phone (no cloud)                          |
| Library Archive / Unarchive   | Supabase `archived_at` + device `@neocanvas_library_archived_v1`; UI: History → **Archived** → Unarchive |
| Phase 2 remote relay          | Later (Container Apps) — not required for credits |


## Checklist

- [x] SQL migration `001_neocanvas_core.sql` ran without errors  
- [x] SQL migration `002_chat_and_library.sql` ran (chat + library tables)  
- [x] Test user appears in `profiles` with 15 credits after signup  
- [x] Azure Function app settings (exact names):
  - `SUPABASE_URL` = `https://ihqbrzlwjhrutjquznup.supabase.co`
  - `SUPABASE_SERVICE_ROLE_KEY` = service_role secret from Project Settings → API
- [ ] Anon key only in companion `app.json` / `extra.supabaseAnonKey`  
- [x] Code: Function `creditsClient` + companion Supabase auth  
- [x] Code: Create chat → `chat_sessions`; AI art → `library_items` / Library History  

### Set the service role on Azure (Portal or CLI)

Portal: **neocanvas-ai** → **Settings → Environment variables** → add  
`SUPABASE_SERVICE_ROLE_KEY` = (service_role value). Save / restart.

CLI (paste key from dashboard; do not commit):

```powershell
az functionapp config appsettings set -g neocanvas-rg -n neocanvas-ai --settings "SUPABASE_SERVICE_ROLE_KEY=<paste-service-role-here>"
```

Then redeploy if needed:

```powershell
cd azure-functions
func azure functionapp publish neocanvas-ai --build remote
```

## Troubleshooting

### `grant_iap_credits` — `column reference "credits" is ambiguous`

`RETURNS TABLE (credits integer, …)` creates PL/pgSQL variables that clash with `profiles.credits` in `UPDATE … SET credits = credits + …`.

**Fix:** paste and run `[supabase/migrations/004_fix_grant_iap_credits.sql](../supabase/migrations/004_fix_grant_iap_credits.sql)` in SQL Editor (or the same `create or replace function` already in `001` after the fix). No need to re-run full `001`.

