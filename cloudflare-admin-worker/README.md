# Admin password service scaffold

This Worker stores only a PBKDF2-SHA256 password hash and salt in D1. It supports first-time setup, login verification, and password change.

Deploy:
1. Create a Cloudflare D1 database named `saee-academy-admin`.
2. Replace `database_id` in `wrangler.toml`.
3. Run `wrangler d1 execute saee-academy-admin --file=schema.sql`.
4. Run `wrangler deploy`.
5. Set the frontend API URL only after the admin CRUD authorization model is migrated.

**Security limitation:** the existing admin dashboard still performs Firestore writes under the project's current Firebase admin rules. A password-only Worker login does not itself authorize those Firestore operations. Do not publish this as a fully independent admin login until all admin CRUD operations are proxied through the Worker or it issues/verifies Firebase custom claims. This scaffold intentionally does not pretend otherwise.
