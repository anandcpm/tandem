# Tandem
Serve docs over localhost for development. GitHub Pages publishes main, /docs.

## Development
Edit src/page.tsx and src/art.tsx, then run npm ci and npm run build with Node.js 22 or newer. Styles live in docs/globals.css. Commit both the source and the rebuilt docs/app.js. Use relative asset paths for project Pages. Do not commit credentials or personal data.

## Household setup

Use a dedicated Supabase Free project for exactly one household. Run database/setup.sql once in SQL Editor. Disable public signups in Authentication, create two confirmed email/password users with separate passwords, then run database/members.sql with their user IDs substituted in the dashboard only. Only those two IDs can access the shared list. Never reuse a member slot for a different household.

Set project and key in src/settings.ts to the HTTPS project URL and public sb_publishable_ key. Never commit a secret key, credentials, or user IDs. Rebuild as above. The project must be configured before sign-in.

## Using Tandem

Sign in once per tab. Reloading keeps the session. Sign out from the sidebar on shared computers. Only use a trusted hosting origin, since other scripts on that origin can access browser storage.

All tasks includes Personal, Together and Business. Personal and Business are stored by account in this browser only. They have no backup, are accessible to anyone with browser storage access and are lost if site data is cleared. Import earlier tasks in the sidebar once per browser profile. This skips sample tasks and puts older local Together tasks in Personal for review.

Open a private task, select Move to Together, review notes and assignment, then confirm. Both partners can edit and delete shared tasks. The local copy is removed after the shared save succeeds. Shared tasks require a connection and refresh every 15 seconds while visible. Me and Spouse are relative to the signed-in account.

Run npm test to check the database rules locally.

First sign-in adds three examples per space if the account has no saved local list. Examples stay in that browser until removed. Clear samples leaves real tasks intact. Saving an edited example turns it into a regular task. Together examples are only shared after explicit confirmation.
