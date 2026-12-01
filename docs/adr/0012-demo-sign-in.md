# ADR-0012: Demo-account sign-in with server sessions and store isolation

**Status:** Accepted, 2026-12-01. Supersedes the password hashing of ADR-0002; the rest of ADR-0002 applies.

**Context**
- On 2026-12-01 the project owner decided that sign-in stays mocked when the backend is built: real authentication is not designed in the MVP.
- The same day the owner decided that the server still enforces sessions and store isolation (constitution V and XI).
- The contracts and the web app already use sign-in names, passwords, a CSRF token and a sign-in limit.

**Decision**
- **Mocked:** identity. The only accounts are the seeded demo accounts, which share a published demo password. There is no identity provider, sign-up, reset or password policy.
- **Real:** everything after the credential check. The server keeps the session, sets the cookie, checks the CSRF token, limits sign-in attempts and takes the user and store from the session (ADR-0002, ADR-0003).
- **Stored credential:** a salted hash made with `scrypt` from `node:crypto`, behind the `PasswordHasher` port. No plain text is stored (data model).
- The API contract is unchanged.

**Alternatives**
- **argon2id through `@node-rs/argon2` (ADR-0002):** stronger tuning for real passwords, but a native dependency that protects a published password.
- **No server enforcement:** drops store isolation and needs principle V relaxed.
- **Choosing an account without a password:** changes the contract and the sign-in screen.

**Consequences**
- Isolation can be tested for real (AC-22, AC-23).
- Anyone who can reach the API can sign in as either demo manager. The system must not hold real data or be exposed publicly; the README says so.
- Real authentication later replaces the credential check only.
