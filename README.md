# Tandem
Serve docs over localhost for development. GitHub Pages publishes main, /docs.

## Development
Edit src/page.tsx and src/art.tsx, then run npm ci and npm run build with Node.js 22 or newer. Styles live in docs/globals.css. Commit both the source and the rebuilt docs/app.js. Use relative asset paths for project Pages. Do not commit credentials or personal data.

## Household setup

Use a dedicated Supabase Free project for exactly one household. Run database/setup.sql and then database/all-spaces.sql once each in SQL Editor. Existing Together-only projects run only database/all-spaces.sql. Disable public signups in Authentication, create two confirmed email/password users with separate passwords, then run database/members.sql with their user IDs substituted in the dashboard only. Then run database/family.sql once. For an existing all-spaces installation, apply only family.sql. Legacy assignments to both people map to the original pair. Never reuse this project for another household.

Set project and key in src/settings.ts to the HTTPS project URL and public sb_publishable_ key. Never commit a secret key, credentials, or user IDs. Rebuild as above. The project must be configured before sign-in.

## Using Tandem

Sign in once per tab. Reloading keeps the session. Sign out from the sidebar on shared computers. Only use a trusted hosting origin, since other scripts on that origin can access browser storage.

Supabase stores all three spaces. Row-level security limits Personal and Business tasks to their owner. Only current assignees can read, edit or delete Together tasks. Creators who hand off a task lose access. A project administrator can access the underlying database. Use Move to Together to share a task, including its notes. Shared tasks cannot be moved back to private. Use Edit profile to set a display name. Other household members see your email when the name is blank.

A connection is required to save. Visible tabs refresh every 15 seconds. Sign in on each browser used with the previous preview to copy account-specific private tasks once. Original browser copies remain as a fallback. For older unsigned lists, use Import earlier tasks in the sidebar on the original site. This skips demos and places old local Together tasks in Personal until explicitly shared.

New accounts get three Personal and three Business examples. The initial Together examples are seeded once for the original assignments. Clear samples removes only examples you can see, including those shared with other assignees. Editing and saving an example converts it to a regular task.

Run npm test to check database access, migrations, sample persistence and revision conflicts locally.

## Additional family members

An administrator creates a confirmed login in Supabase Authentication > Users. Verify its UID and use database/add-member.sql in SQL Editor with that UID substituted only in the dashboard. Never commit account details. New members can access their private spaces and the family directory. They cannot see existing Together tasks until a current assignee selects them. Names are labels only. Permissions use account IDs.

## Link previews

After deployment, open [Tandem](https://anandcpm.github.io/tandem/) and the [preview image](https://anandcpm.github.io/tandem/og-image.png) in a signed-out browser. Both should return HTTP 200. View the page source to check the metadata before JavaScript runs.

- Paste the production URL into a new iMessage, WhatsApp chat, and Slack draft with previews enabled. Check the title and artwork where supported. A square crop should still show the logo and headline.
- Paste the same URL into [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) and click **Inspect** to check the fetched title, description, and image.

Platforms can cache older previews. Try a fresh message after the cache refreshes. To reuse this setup, update the copy and absolute URLs in `docs/index.html`, replace the three PNGs at the declared sizes, and keep the deployment base path in every URL.
