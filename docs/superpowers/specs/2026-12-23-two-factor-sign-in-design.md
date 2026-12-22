# Two-factor sign-in (2FA)

Status: approved by Alexis 2026-12-23. Plan: `docs/superpowers/plans/2026-12-23-two-factor-sign-in.md`. Nothing is built.

## Intent

Everyone who uses the portal signs in with their email or username, their password, and a
6-digit code from an authenticator app. A stolen or guessed password alone must not reach any
portal data.

## Scope

- Required for everyone. No role or person is exempt.
- Authenticator app (TOTP) only. No SMS, no email codes, no "remember this device".
- The code is asked once per new sign-in, not on a timer.
- Google and email-link sign-in stay switched off. No Google Workspace work.

## Approaches

| Approach | Trade-off |
|---|---|
| Code screen only | Smallest, but the database still answers someone who has only the password. Rejected. |
| Add the check to every access rule and database function | Full coverage, but about 70 rules and many functions that skip those rules. Easy to miss one. Rejected. |
| **One check before every database request, plus a few rules where that check doesn't reach** | One place to maintain, covers tables and functions. **Chosen.** |

## Staying signed in

Neither release signs people out. An open session is asked for the setup or code step where it
is, and carries on afterwards. No migration or release step may delete sessions.

One exception comes from Supabase and cannot be switched off: when someone finishes setup, it
signs out that person's *other* sessions that have not entered a code (another computer, for
example). The session they set up in stays signed in.

## What people see

1. **Sign in** with email or username and password, as today.
2. **First time:** a setup screen with a QR code, the same key as text for manual entry, and a
   code field.
3. **Afterwards:** a code field only.
4. Both screens have "Sign out", and carry the page the person was heading to.
5. A wrong code says so and lets them try again. Other failures follow the portal's error
   pattern (plain cause, next step, technical details).

The screens are forms in `src/components/forms/`, shown on the sign-in page.

## Where it is enforced

A session has passed 2FA when its token says `aal2` (Supabase's name for "code entered").

| Place | Rule |
|---|---|
| Page proxy (`client/src/proxy.ts`) | Release 2: signed in without `aal2` goes to the sign-in page's code or setup step. |
| Shared ticket links (`/t/`) and the signed-in user loader | These check sign-in themselves, so they need the same `aal2` step. |
| Database tables and functions | A pre-request check (`pgrst.db_pre_request`) refuses the `authenticated` role without `aal2`. |
| Live updates | A restrictive rule on each published table: `kanban_tasks`, `kanban_activity`, `kanban_notifications`, `kanban_proposals`, `kanban_proposal_notifications`, `portal_reminders`. |
| Files and photos | A restrictive rule on `storage.objects`. |
| Portal server (`require-user.ts`) | Refuses a token without `aal2`, after Supabase has confirmed the token is genuine. |

The database project is shared with Truck Builder. The check acts only on signed-in users;
anonymous requests (including username lookup at sign-in) and server key requests are
untouched.

The "sign-in" entry in the access log moves to after the code is accepted. "Sign out" on the
code screen must work even though the database will refuse its sign-out bookkeeping.

## Lost phone

- **Reset 2FA** in Settings → Team and access, in the person's menu, admin only, with a
  confirmation. The portal server removes that person's authenticator using the secret key.
  The admin must have passed 2FA and must be admin in a business the person belongs to.
- **Backup for the admin.** Admin is one person, so at setup Alexis scans the same QR code on
  two devices.
- **Server script** `yarn reset-2fa <email>`, if both are lost.
- After a reset the person sets 2FA up again at their next sign-in.
- Each reset is recorded in the access log with who did it and for whom.

## Rollout

**Release 1, enrollment.** Server first, then client.

- Setup and code screens, **Set up 2FA** under Settings → Profile (for people who stay signed
  in), reset button and script.
- People without 2FA get a dialog inside the portal: **Set up now**, **Remind me later**
  (asks again the next day) or **Don't show again** (kept on the account). Sign-in has no setup
  step. The proxy sends only people who already have an authenticator to the code step.
- Settings → Team and access shows each person as set up or not set up, so you know when
  everyone is ready. The portal server supplies this.
- Enforcement is screen-only during this step.

**Release 2, enforcement.** Client first, then the server and database. The other way round
would refuse people who are still offered "Set up later", with errors instead of the setup
screen.

1. Client: remove "Set up later"; the proxy sends every session without `aal2` to the code or
   setup step.
2. Server check and database migration. Turning on the pre-request check is its last step.

The client release works without the server change. Both releases are minor versions while
below 1.0.0; the server's Release 2 is marked breaking (`feat!:`).

**Protecting Truck Builder.** The pre-request check runs on every database request, including
anonymous and server-key ones, so a mistake in it would stop quote intake.

- `anon`, `authenticated` and `service_role` must all be able to run it. Do not copy this
  repo's usual "revoke from public" without granting these back.
- First confirm the hosted project has no pre-request setting that this would overwrite.
- Right after applying, check a quote intake request, a username sign-in and a normal portal
  load, with the undo statement ready.

Undo for Release 2: one statement removes the pre-request check, and a follow-up migration
drops the restrictive rules. No data changes.

## Accepted risk

Until a person has set up 2FA, someone holding their password could set it up first. Release 1
keeps that window short; if it happens, an admin resets it and changes the password.

## To verify during the build

- TOTP is switched on in the hosted project (Supabase says it is on by default; not checked).
- A session without `aal2` cannot change the password or email, or add or remove an
  authenticator, once one exists.
- Whether a reset ends the person's open sessions. If not, the reset should end them.
- The GraphQL endpoint is covered by the pre-request check, or is switched off.
- Whether the access log can record a reset (who, for whom) as it is. If not, Release 1
  includes a migration for it.
- Local `config.toml` has TOTP off and needs it on.

The local folders run on sample data with no sign-in, and Docker testing is skipped, so the
screens and the database rules can only be proven against the hosted project. Release 1
should be tried with one real account before others are asked to set up.

## Left to the builder

Exact wording, screen layout within the current sign-in card, and file names.
