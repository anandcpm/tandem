# Tandem
Open docs/index.html for a quick preview. Publish from main, /docs in GitHub Pages. No server or build is required for first publication.

While signed out, tasks are local to this browser and origin. The hosted URL starts fresh. Sign in for the separate shared Together list. Local tasks have no backup. Clearing site data deletes tasks. Other pages on the same origin can access that storage. Use sample data for demonstrations.

## Development
Edit src/page.tsx and src/art.tsx, then run npm ci and npm run build with Node.js 22 or newer. Styles live in docs/globals.css. Commit both the source and the rebuilt docs/app.js. Use relative asset paths for project Pages. Do not commit credentials or personal data.

## Optional shared Together list

Use a dedicated Supabase Free project for exactly one household. Run database/setup.sql once in SQL Editor. Disable public signups in Authentication, create two confirmed email/password users with separate passwords, then run database/members.sql with their user IDs substituted in the dashboard only. Only those two IDs can access the shared list. Never reuse a member slot for a different household.

Set project and key in src/settings.ts to the HTTPS project URL and public sb_publishable_ key. Never commit a secret key, credentials, or user IDs. Rebuild as above. Until configured the site stays local.

Sign in from each device to switch to the shared list. Sign out to return to local tasks. Sessions are in memory and reload requires login. Existing tasks are never uploaded. Recreate any tasks you want shared. Both members can edit and delete shared tasks. Me and Spouse are relative to the signed-in member. Changes require a connection. Visible tabs refresh every 15 seconds. Reopen stale tasks before editing again. Local tasks remain visible to anyone using the same browser profile.
