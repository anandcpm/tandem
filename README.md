# Tandem
Open docs/index.html for a quick preview. Publish from main, /docs in GitHub Pages. No server or build is required for first publication.

Tasks are local to this browser and origin. The hosted URL starts fresh. Together is a label for shared responsibilities. There is no authentication, server sync or backup. Clearing site data deletes tasks. Other pages on the same origin can access that storage. Use sample data for demonstrations.

## Development
Edit src/page.tsx and src/art.tsx, then run npm ci and npm run build with Node.js 22 or newer. Styles live in docs/globals.css. Commit both the source and the rebuilt docs/app.js. Use relative asset paths for project Pages. Do not commit credentials or personal data.
