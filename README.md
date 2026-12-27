# Tandem
Serve docs over localhost for development. GitHub Pages publishes main, /docs.

## Development
Edit src/page.tsx and src/art.tsx, then run npm ci and npm run build with Node.js 22 or newer. Styles live in docs/globals.css. Commit both the source and the rebuilt docs/app.js. Use relative asset paths for project Pages. Do not commit credentials or personal data.

## Household setup

Use a dedicated Supabase Free project for exactly one household. Run database/setup.sql and then database/all-spaces.sql once each in SQL Editor. Existing Together-only projects run only database/all-spaces.sql. Disable public signups in Authentication, create two confirmed email/password users with separate passwords, then run database/members.sql with their user IDs substituted in the dashboard only. Only those two IDs can access the shared list. Never reuse a member slot for a different household.

Set project and key in src/settings.ts to the HTTPS project URL and public sb_publishable_ key. Never commit a secret key, credentials, or user IDs. Rebuild as above. The project must be configured before sign-in.

## Using Tandem

Sign in once per tab. Reloading keeps the session. Sign out from the sidebar on shared computers. Only use a trusted hosting origin, since other scripts on that origin can access browser storage.

Supabase stores all three spaces. Row-level security limits Personal and Business tasks to their owner. Both household members can read, edit and delete Together tasks. A project administrator can access the underlying database. Use Move to Together to share a task, including its notes. Shared tasks cannot be moved back to private. Me and Spouse reflect the signed-in account.

A connection is required to save. Visible tabs refresh every 15 seconds. Sign in on each browser used with the previous preview to copy account-specific private tasks once. Original browser copies remain as a fallback. For older unsigned lists, use Import earlier tasks in the sidebar on the original site. This skips demos and places old local Together tasks in Personal until explicitly shared.

New accounts get three Personal and three Business examples. Both partners share three Together examples seeded once per household. Clear samples removes your own private examples and the shared examples for both accounts. Editing and saving an example converts it to a regular task.

Run npm test to check database access, migrations, sample persistence and revision conflicts locally.
