# NeuroScan Security Notes

Status as of 2026-12-18. Backend: 72 tests pass. Frontend: lint, tsc, vitest pass.

## What is protected

### Accounts and sessions
- Passwords are hashed with bcrypt. Login spends the same time for unknown emails (dummy hash), so emails cannot be guessed by timing.
- Session is a signed JWT in an HttpOnly, SameSite=Lax cookie. JavaScript cannot read it. The Secure flag is on in production.
- Sessions expire after 30 idle minutes (sliding expiry).
- Logout, password change and admin password reset bump `token_version`, so every old token stops working at once. A stolen cookie dies on logout. Tested.
- Account locks after 5 failed logins (15 minutes). Login is also rate limited per IP.
- The seeded admin must change its password at first login.
- The app refuses to start in production if `COOKIE_SECURE` is false.

### Access control
- Roles (admin, technician, radiologist) are enforced on the backend, not only in the UI. A role matrix test covers the routes.
- Only a radiologist can save a review. Only an admin can re-analyze or archive.
- The AI result is never edited. A review is a separate record. Patients are archived, never deleted.
- Images are served only to logged-in users. File paths never leave the server.

### Uploads
- Only JPG and PNG. Real image content is checked, not just the extension.
- Size limit (20 MB), minimum side 128 px, and a maximum of 40 million pixels. Decompression-bomb files get a clean 422.
- Files are stored under random names.

### Network and headers (backend)
- Every response has `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, and `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`.
- `Strict-Transport-Security` is sent when `COOKIE_SECURE=true`.
- Swagger UI and `openapi.json` are off unless `ENABLE_DOCS=true`. They are off in production.
- CORS allows only the origins in `CORS_ORIGINS`.
- Correlation IDs from clients are replaced unless they are a valid UUID (no log injection).

### Dependencies
- Updated to fix known CVEs: fastapi 0.168.3 (starlette 1.10.0), pillow 13.0.0, pyjwt 2.15.1, python-multipart 0.0.36, next 15.5.x.

### Audit
- Login, failed login, lock, logout, password change, scan upload, result view, review, report and user changes are written to an audit log (admin can export CSV).

## What an attacker cannot easily do
- Read or forge the session cookie from a script (HttpOnly, signed).
- Reuse a session after logout or password change.
- Brute-force a password quickly (lockout and IP rate limit).
- Open the API docs on a production server.
- Embed the API in another site (clickjacking).
- Crash the server with a huge-pixel image.
- Create a duplicate patient by accident (409 unless confirmed).

## Known gaps (not done yet)
1. **Scan access is not scoped.** Any logged-in clinical role can open any scan by UUID. Fine for one clinic. Add per-clinic or per-user scoping before multi-clinic use.
2. **No MFA** and no password-reset-by-email flow (an admin resets passwords).
3. **Frontend security headers** are not set yet. Add them in `frontend/next.config` (CSP, X-Frame-Options, nosniff, HSTS).
4. Images are stored on disk without encryption at rest. Backups and retention are not configured.
5. No malware scan on uploads.
6. No tests yet for the pixel limit and for the High-priority rule. Playwright e2e not run.
7. `npm audit` still lists issues. Run `npm audit` and `pip-audit` before each release.
8. This is a decision-support tool. It is not certified for medical-data law (HIPAA, GDPR) as is.

## Production checklist
- `ENV=prod`, `COOKIE_SECURE=true`, `ENABLE_DOCS=false`.
- Strong `JWT_SECRET` (32+ random characters), strong DB password, new `SEED_ADMIN_PASSWORD`. Never reuse the values from `.env.example`.
- Serve only over HTTPS.
- Never commit `.env`.
