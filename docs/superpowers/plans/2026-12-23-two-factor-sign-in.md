# Two-factor sign-in (2FA) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Everyone signs in with a password and then a 6-digit authenticator code.

**Architecture:** Supabase TOTP MFA. Release 1 adds enrollment screens and admin reset; Release 2 enforces `aal2` in the proxy, server, a PostgREST pre-request check and restrictive policies for Realtime and Storage.

**Tech Stack:** Next.js 16, React 19, `@supabase/ssr` 0.12.7, `@supabase/supabase-js` 2.119.0, Express 5 with `tsx`, Postgres.

**Spec:** `client/docs/superpowers/specs/2026-12-23-two-factor-sign-in-design.md`

## Global Constraints

- Paths start with `client/` or `server/` (two repos). Both work on `dev`. Commit per task; do not push or merge unless Alexis says so.
- Never sign anyone out as part of a release or migration. Messages for a missing code say "Refresh the page", not "Sign out". (Supabase itself signs out a person's other password-only sessions when they finish setup.)
- TOTP only. No SMS, no "remember this device", no exemptions.
- Client conventions: `client/CLAUDE.md` (forms in `components/forms/`, types in `src/types/`, API calls in `src/api/`, icons on menu items, errors name cause and next step).
- No Docker or local Supabase. No test runner: pure logic is checked with a throwaway script in the scratchpad (not committed), everything else with `npm run lint`, `npm run build`, `yarn typecheck`.
- Migrations are not applied until Alexis says so.
- Conventional Commits. Add a `release-notes.ts` entry with each release.

## Review Focus

1. Setup abandoned halfway, then retried: a new QR code appears instead of an "already exists" error (Task 2).
2. Someone enrolls on one computer while still signed in on another: Supabase signs the other one out; it lands on the sign-in page, not on errors (Task 6).
3. Wrong or expired code: stays on the step, says to try the newest code and check the phone's clock (Task 2).
4. Reset for someone with nothing set up: succeeds and says there was nothing to reset (Task 4).
5. "Sign out" on the code step still signs out when the database refuses the bookkeeping call (Task 3).

---

# Release 1: enrollment

### Task 1: Deciding which step a session is on

**Files:** Create `client/src/types/two-factor.ts`, `client/src/lib/two-factor.ts`

**Produces:**
- `type TwoFactorStep = "password" | "code" | "setup" | "done"`
- `type TotpEnrollment = { factorId: string; qrCodeUrl: string; secret: string }`
- `getTwoFactorStep(assuranceLevel: string | null | undefined, factors: { status: string }[] | undefined, isSignedIn: boolean): TwoFactorStep`

- [ ] **Step 1: Write the check** in the scratchpad as `two-factor.check.ts`, importing the lib by absolute path:

```ts
assert.equal(getTwoFactorStep(null, undefined, false), "password");
assert.equal(getTwoFactorStep("aal2", [{ status: "verified" }], true), "done");
assert.equal(getTwoFactorStep("aal1", [{ status: "verified" }], true), "code");
assert.equal(getTwoFactorStep("aal1", [{ status: "unverified" }], true), "setup");
assert.equal(getTwoFactorStep("aal1", undefined, true), "setup");
```

- [ ] **Step 2:** `node --experimental-strip-types <scratchpad>/two-factor.check.ts` fails (module not found).
- [ ] **Step 3:** Implement. Factors must come from `auth.getUser()`, not the stored session, so a second device notices a new enrollment.
- [ ] **Step 4:** The check passes. Commit `feat: work out the two-factor step`.

### Task 2: Code and setup screens

**Files:** Create `client/src/api/two-factor.ts`, `client/src/components/forms/two-factor-code-form.tsx`, `client/src/components/auth/two-factor-setup.tsx`

**Consumes:** Task 1.

**Produces:**
- `getCurrentTwoFactorStep(): Promise<TwoFactorStep>` (uses `auth.getUser()` and `auth.mfa.getAuthenticatorAssuranceLevel()`)
- `startTotpEnrollment(): Promise<TotpEnrollment>` (throws on failure)
- `getVerifiedTotpFactorId(): Promise<string | null>`
- `verifyTotpCode(factorId: string, code: string): Promise<string | null>` (error message or null)
- `<TwoFactorCodeForm submitLabel cancelLabel onSubmit={(code) => Promise<string | null>} onCancel />`
- `<TwoFactorSetup onDone cancelLabel onCancel onSkip? />`

- [ ] **Step 1:** API. `startTotpEnrollment` first unenrolls every factor whose status is `unverified` (from `mfa.listFactors().data.all`), then `mfa.enroll({ factorType: "totp" })`. `verifyTotpCode` uses `mfa.challengeAndVerify`; a wrong code returns "That code didn't work. Enter the newest code from your app, and check your phone's clock is set automatically."
- [ ] **Step 2:** Code form: one input, `inputMode="numeric"`, `autoComplete="one-time-code"`, `maxLength={6}`; rejects anything but 6 digits with "Enter the 6-digit code."
- [ ] **Step 3:** Setup: QR in an `<img>` with alt text, the secret as selectable text, the code form ("Turn on"), "Set up later" only when `onSkip` is passed. Enrollment starts once per opening: guard the effect, since React runs it twice in development and a second start would remove the first factor. Load failures use `describeRequestError` with "Technical details".
- [ ] **Step 4:** `npm run lint` and `npm run build` pass. Commit `feat: add two-factor code and setup screens`.

### Task 3: Sign-in flow, proxy, ticket links, Profile

**Files:**
- Modify: `client/src/components/auth/sign-in-panel.tsx`, `client/src/proxy.ts`, `client/src/components/live/live-current-user-provider.tsx`, `client/src/components/tickets/ticket-link-redirect.tsx`, `client/src/components/settings/profile-settings-section.tsx`
- Create: `client/src/components/auth/two-factor-setup-dialog.tsx` (props `isOpen`, `onOpenChange`, like `change-password-dialog.tsx`)

**Consumes:** Tasks 1, 2.

- [ ] **Step 1:** Sign-in panel holds the step. It reads `getCurrentTwoFactorStep()` on load and after a correct password. `code` shows the code form, `setup` shows setup with `onSkip`, `done` finishes. Finishing (also on skip) goes to `nextPath`, and records `"sign-in"` only if a password was entered or a code accepted on this visit; remove the earlier record call. A step already `done` on load redirects without recording. Cancel is "Sign out": `signOut("live")`, back to the password form.
- [ ] **Step 2:** Confirm `signOut` still completes when `turnOffPush` and `recordActivityEvent` are refused: both must be caught, not thrown.
- [ ] **Step 3:** Proxy: a signed-in request whose step is `code`, on a non-public path, redirects to `/login?next=<path and query>`. Level from `auth.getClaims()`, factors from the `getUser()` result. `setup` is not redirected in Release 1.
- [ ] **Step 4:** Live user loader redirects the same way for `code`. Ticket link treats `code` as signed out, so its "Sign in" button leads to the code step.
- [ ] **Step 5:** Profile, live mode only: a "Two-factor sign-in" row showing "Set up" or "Not set up", with a "Set up 2FA" button (ShieldCheck icon) opening the dialog.
- [ ] **Step 6:** `npm run lint`, `npm run build`. Commit `feat: ask for a two-factor code at sign-in`.

### Task 4: Server status, reset and script

**Files:**
- Create: `server/src/services/two-factor.ts`, `server/src/routes/two-factor.routes.ts`, `server/src/middleware/require-two-factor.ts`, `server/src/utils/assurance-level.ts`, `server/src/scripts/resetTwoFactor.ts`
- Modify: `server/src/server.ts`, `server/src/services/supabase.ts`, `server/package.json` (`"reset-2fa": "tsx src/scripts/resetTwoFactor.ts"`)

**Produces:**
- `readAssuranceLevel(accessToken: string): string | null` (decodes the JWT payload; call only after Supabase accepted the token)
- `requireTwoFactor` middleware, used after `requireUser`: 403 "Set up two-factor sign-in in Settings → Profile first, or refresh the page to enter your code."
- `listAuthFactors(userId)`, `deleteAuthFactor(userId, factorId)` on `auth/v1/admin/users/{id}/factors`
- `resetTwoFactor(targetUserId: string, actorUserId: string | null): Promise<{ removedCount: number }>`
- `GET /two-factor/status?businessId=` → `{ enrolledUserIds: string[] }`; caller is `admin` there or holds `people`
- `POST /two-factor/reset` body `{ userId }` → `{ removedCount }`; caller is `admin` in a business the target belongs to

- [ ] **Step 1: Write the check** (scratchpad, run with `npx tsx`): a token whose payload is `{"aal":"aal2"}` gives `"aal2"`; payload `{}` gives `null`; `"not-a-token"` gives `null`.
- [ ] **Step 2:** Implement the util and middleware; the check passes.
- [ ] **Step 3:** Service and routes. Status uses `requireUser` only, so an admin who chose "Set up later" can still see the list (Task 8 tightens it). Reset uses `requireUser, requireTwoFactor`. Refusals: 403 "Only an admin of this person's business can reset their two-factor sign-in." `enrolledUserIds` counts verified factors only.
- [ ] **Step 4:** When `removedCount > 0`, `insertRow("access_log", { user_id: actorUserId, source: "change", outcome: "allowed", method: "POST", path: "settings/2fa-reset", details: { target_name } })`. These values pass the current constraints, so no migration.
- [ ] **Step 5:** Script `yarn reset-2fa <email>` (same service, actor `null`), printing how many authenticators were removed or "Nothing to reset".
- [ ] **Step 6:** `yarn typecheck`. Commit `feat: let admins see and reset two-factor sign-in`.

### Task 5: Team and access, access log wording, release note

**Files:**
- Modify: `client/src/api/two-factor.ts`, `client/src/components/settings/team-settings-section.tsx`, `client/src/lib/access-log-sentences.ts`, `client/src/data/release-notes.ts`

**Consumes:** Task 4 endpoints through `callPortalApi`.

**Produces:** `getTwoFactorEnrolledUserIds(businessId): Promise<string[]>`, `resetTeamMemberTwoFactor(userId): Promise<number>`

- [ ] **Step 1:** Live mode only: each row gets a "Set up" or "Not set up" badge. A failed load shows a toast with `showRequestErrorToast` and no badges.
- [ ] **Step 2:** Replace the row's Edit button with a dropdown menu: "Edit" (Pencil) and, for admins, "Reset 2FA" (ShieldOff, destructive). Reset opens an alert dialog: "Reset 2FA for {name}?" / "Their authenticator is removed. They set it up again at their next sign-in." On success update the badge and toast; zero removed says "There was nothing to reset."
- [ ] **Step 3:** Access log: `settings/2fa-reset` reads "Reset two-factor sign-in for {target_name}."
- [ ] **Step 4:** Release note, `npm run lint`, `npm run build`. Commit `feat: show and reset two-factor sign-in in Team and access`.

### Task 6: Try Release 1 on the hosted project (with Alexis)

- [ ] **Step 1:** Alexis confirms TOTP is on in Supabase → Authentication. Set `enroll_enabled` and `verify_enabled` to `true` under `[auth.mfa.totp]` in `server/supabase/config.toml`; commit `chore: enable TOTP locally`.
- [ ] **Step 2:** Release server, then client (Alexis merges).
- [ ] **Step 3:** With one test account: set up, sign out, sign in with code, reset, set up again.
- [ ] **Step 4:** On a second browser signed in as the same account, note that it is signed out after setup and reaches the sign-in page cleanly. Note three results for Release 2: (a) after a reset, does the person's open session survive? (b) with a password-only session, are password change, email change and adding or removing a factor refused? (c) Is `/graphql/v1` enabled?
- [ ] **Step 5:** If (a) survives or (b) is allowed, stop and agree the fix with Alexis before Release 2.
- [ ] **Step 6:** Alexis scans his QR code on two devices. Everyone enrolls; Team and access, checked for every business, shows nobody "Not set up".

---

# Release 2: enforcement (only after Task 6)

### Task 7: Client requires the code (release first)

**Files:** Modify `sign-in-panel.tsx`, `proxy.ts`, `live-current-user-provider.tsx`, `ticket-link-redirect.tsx`, `client/src/lib/request-error.ts`, `client/src/data/release-notes.ts`

- [ ] **Step 1:** Remove the reminder dialog (`two-factor-reminder.tsx`), bring the setup step back to the sign-in panel without any "later" choice, and have proxy, loader and ticket link treat `setup` like `code`. "Don't show again" no longer applies.
- [ ] **Step 2:** `describeRequestError` maps code `FFL02` to "Your two-factor code is needed. Refresh the page to enter it." A tab already open also goes to `/login?next=<current page>` by itself: the live user loader rechecks the step when the window regains focus.
- [ ] **Step 3:** `npm run lint`, `npm run build`. Commit `feat: require two-factor sign-in`.

### Task 8: Server and database refuse password-only sessions

**Files:** Modify `server/src/middleware/require-user.ts`; create `server/supabase/migrations/20261230000000_require_two_factor.sql`, `server/supabase/tests/database/require_two_factor.test.sql`

- [ ] **Step 1:** `requireUser` also returns the 403 from `requireTwoFactor` when the level is not `aal2`; delete the separate middleware. Its message is "Enter your two-factor code to continue. Refresh the page." and the session is left in place.
- [ ] **Step 2:** Migration, in this order:

```sql
create function public.portal_check_request()
returns void language plpgsql stable set search_path = '' as $$
declare
  v_claims jsonb := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb);
begin
  -- Signed-in people only: anonymous and server-key requests (Truck Builder) pass untouched.
  if v_claims ->> 'role' = 'authenticated' and v_claims ->> 'aal' is distinct from 'aal2' then
    raise exception 'Enter your two-factor code to continue.' using errcode = 'FFL02';
  end if;
end;
$$;
grant execute on function public.portal_check_request() to authenticator, anon, authenticated, service_role;
```

Then `create policy "two factor required" on <table> as restrictive for all to authenticated using ((select auth.jwt() ->> 'aal') = 'aal2') with check (same)` on `public.kanban_tasks`, `kanban_activity`, `kanban_notifications`, `kanban_proposals`, `kanban_proposal_notifications`, `portal_reminders` and `storage.objects`. Last:

```sql
alter role authenticator set pgrst.db_pre_request = 'public.portal_check_request';
notify pgrst, 'reload config';
```

- [ ] **Step 3:** pgTAP file (written, not run): an `authenticated` claim with `aal1` throws `FFL02`; `aal2`, `anon` and `service_role` claims do not. Report it as unexecuted.
- [ ] **Step 4:** `yarn typecheck`. Commit `feat!: require two-factor sign-in` with a `BREAKING CHANGE:` footer saying the client must be released first.

### Task 9: Apply and check (Alexis's go needed)

A merge of server `main` may apply migrations to the live project by itself (seen before, not reliably). So Task 8 must not reach server `main` until Task 7 is live, everyone is enrolled, Steps 1 to 3 are done and Alexis says go.

**Files:** Create `server/supabase/undo/require_two_factor.sql` (commit with Task 8)

- [ ] **Step 1:** `yarn db:query` with `select rolconfig from pg_roles where rolname = 'authenticator';` shows no `pgrst.db_pre_request`. If it does, stop.
- [ ] **Step 2:** `yarn db:dry-run` lists only the new migration.
- [ ] **Step 3:** The undo file is ready: `alter role authenticator reset pgrst.db_pre_request;`, `notify pgrst, 'reload config';`, and `drop policy if exists "two factor required" on ...;` for all seven tables. Run with `yarn db:query`. The server check is undone separately, by redeploying the previous server version.
- [ ] **Step 4:** Alexis merges. Check whether the migration applied (`public.portal_check_request` exists); if not, `yarn db:push`.
- [ ] **Step 5:** Immediately check `GET /tb/quotes` (read-only, Truck Builder's path to the database), a username sign-in, a normal portal load, a live card update and a file preview. Any failure: run the undo.
- [ ] **Step 6:** With a password-only token, a table read is refused; if `/graphql/v1` is enabled, a query there returns no data either. If it does, tell Alexis.
