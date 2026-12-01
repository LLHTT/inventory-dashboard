# ADR-0002: Authentication — password login, server-side session cookie (decides OQ-20)

**Status:** Accepted, 2026-11-28. Password hashing superseded by ADR-0012.

**Context**
- BR-39 requires login and logout. Unauthenticated requests return no data and write nothing.
- Accounts are seeded; sign-up and password reset are [LATER] (BR-L10).
- OQ-20 asks for the login method, session length and lockout rules.
- Rule: no custom crypto.

**Decision**
- **Login method:** `login_identifier` + password. The hash is argon2id via `@node-rs/argon2` (prebuilt binaries, no node-gyp).
- **Session:** `@fastify/cookie` + `@fastify/session` with a small Drizzle-backed store (table `session`).
  - The cookie `sid` is `httpOnly`, `SameSite=Lax`, and `Secure` when `COOKIE_SECURE=true`.
  - The session ID is regenerated at login (prevents fixation).
  - Idle timeout is 8 h (rolling).
  - Logout deletes the session row, so revocation is immediate.
- **Lockout:** no account lockout. Admins can't unlock accounts in the MVP, and lockout would let anyone lock out a manager. Instead, `@fastify/rate-limit` allows 5 attempts per 15 min per IP + identifier on `/auth/login`.
- **CSRF stance:** three layers.
  1. `SameSite=Lax` blocks cross-site POSTs from sending the cookie.
  2. The API accepts only `application/json` bodies, so a plain HTML form can't post.
  3. `@fastify/csrf-protection` uses a session-bound token. The SPA receives it from `GET /auth/me`, keeps it in memory, and sends it as `x-csrf-token` on every POST (logout, actions).
  - Login is exempt because no session exists yet; layers 1 and 2 cover it.
  - Everything is same-origin through nginx, so there is no CORS.

**Alternatives**
- **JWT in localStorage:** readable by XSS and can't be revoked.
- **JWT in a cookie, or `@fastify/secure-session`** (stateless): logout can't revoke a stolen token.
- **OIDC / external IdP:** best at scale, but adds setup and an external dependency.

**Consequences**
- One DB lookup per request (fine at MVP volume).
- The session payload `{userId, storeId}` becomes the `RequestContext` (ADR-0003).
- Swapping in OIDC later only replaces the login route; sessions and scoping are unchanged.
