# Admin access restoration

This build restores the original Firebase email-login admin flow (no password-only gate and no Cloudflare dependency).

The primary administrator email found in the project's original `DRAFT_firestore.rules` is `aboodfakhri2004@gmail.com`.

`src/contexts/AuthContext.tsx` now recognizes this account as admin only when Firebase reports the email as verified, while continuing to honor the trusted `admin` custom claim. `firestore.rules` already contains the matching verified-email rule for this primary administrator, so server-side Firestore authorization remains aligned.

To use it:
1. Sign in through the normal login modal with the original Google/email account.
2. Make sure the account email is verified in Firebase Authentication.
3. Deploy the included Firestore rules if your live rules differ: `firebase deploy --only firestore:rules`.
4. Rebuild and publish the site to GitHub Pages.

No student accounts or passwords are modified. This fix does not reveal or change any account password.
