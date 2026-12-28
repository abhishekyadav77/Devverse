# DevVerse release checklist

## Before launch

- Rotate any credentials previously stored in the local example files. Change the Atlas database user's password, issue a new Cloudinary key and secret, revoke the old pair and generate a fresh signing secret for each environment. No production credentials belong in Git, client variables, logs or chat.
- Use Node 24 and MongoDB Atlas or a MongoDB replica set. A standalone MongoDB instance cannot run the application's transactions. Use separate databases and Cloudinary environments for development, staging and production. Restrict network access, grant only application database permissions, enable backups and verify a restore on staging.
- Keep the complete repository in the build context. The server imports the shared publishing rules in client/src/utils/publish.js. The release invalidates pre-upgrade login sessions. Warn existing authors to save drafts before deployment.
- Before switching traffic, check the database name, validate the suspension backfill on staging, and review existing subscriber consent. Only confirmed subscribers receive digests. Existing addresses without confirmation must opt in again. Never run the demo seed or smoke script against real accounts.

## Local development

Run these commands from the repository root. Keep an existing server/.env private and update it in place. For a new checkout copy server/.env.example to server/.env.

~~~sh
npm ci
npm ci --prefix server
npm ci --prefix client
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
npm test
npm run build
npm run dev
~~~

Copy the generated secret privately to JWT_SECRET. Tests require mongod on PATH. They use a temporary local replica set and mock the delivery providers. The Vite frontend at http://localhost:5173 proxies to port 5000. The optional command cd server followed by node scripts/integration.js --preview serves the built frontend with a disposable demo database for 150 seconds. This preview is for browsing only.

## Deployment

The recommended deployment uses the root render.yaml with one Node web service. When updating an existing Render project, clear its server-only Root Directory, set Node 24 and use the build and start commands in render.yaml. Set the health path to /api/health. Set these values in the Render service's Environment settings. Use server/.env only locally.

| Variable | Value |
| --- | --- |
| NODE_ENV | production |
| CLIENT_URL | Exact public HTTPS origin used by visitors, without a path or trailing slash |
| MONGO_URI | Atlas URI with an explicit database name and a dedicated user |
| JWT_SECRET | New random secret, at least 32 characters |
| JWT_EXPIRES_IN | 7d by default |
| COOKIE_SAME_SITE | lax |
| CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET | Cloudinary console credentials for the chosen environment |
| RESEND_API_KEY | Resend sending key |
| EMAIL_FROM | DevVerse <no-reply@your-verified-domain.example> using your verified domain |
| TWOFACTOR_API_KEY | 2Factor.in API key for India SMS OTP |
| TWOFACTOR_TEMPLATE | Optional approved template name. Leave empty for provider default |

For separate hosting, Render can keep its server root with Node 24, npm ci and npm start. Set CLIENT_URL to the exact public Vercel origin. Set the Vercel root to client. Set API_ORIGIN to the HTTPS Render origin without a trailing slash or /api. If unset, client/vercel.ts uses the existing DevVerse service at https://devverse-357e.onrender.com. Forks and staging projects must set their own API_ORIGIN to avoid sending requests to that service. The rewrites proxy API, crawler and sitemap requests. Remove the obsolete VITE_API_URL. VITE_SITE_URL is optional.

### Community examples

The 30 demo writers and 90 short articles are a one-time database import. No build or startup step should run an import. From server, use `node seed/community.js --local` for the separate local devverse_community_preview database or `node seed/community.js --check-configured` for a read-only check against MONGO_URI. Only for an explicitly approved public import, `node seed/community.js --publish-configured` inserts missing records in a transaction. It requires a replica set and never replaces existing content. The original npm run seed is a separate demo reset and must never be used on the live database.

## Provider checks

1. Add your domain in [Resend](https://resend.com/domains), publish the DNS records shown there, verify it and create a sending key. Budget transactional and newsletter messages against the same plan limits. Test a reset link and email OTP with an inbox you control.
2. In [2Factor.in](https://2factor.in/), enable SMS OTP, confirm template approval and available credits, then set the API key and any required template. The integration expects a six-digit AUTOGEN code, India country code 91, and session verification. Verify those settings with your provider before launch. Redact provider request URLs in monitoring because the provider API uses path credentials.
3. In Account settings, enter a ten-digit Indian mobile number and the current password. Confirm the code. Log out, select Forgot password, choose SMS OTP and enter the account email. Test expiry, wrong codes and one successful reset. Confirm an older session must log in again. SMS recovery is optional and distinct from two-factor login.
4. Test image uploads and avatar replacement with staging Cloudinary. Run npm run orphan-images only as a dry run until you have reviewed the results and verified backups and environment isolation.
5. Test newsletter confirmation and unsubscribe in staging. For weekly delivery schedule node scripts/digest.js --send from the server directory with the same environment once a week. Without --send the script is a dry run. The job has no automatic scheduler. Monitor failures and quotas. Same-day retries use per-recipient idempotency keys.
6. Verify browser layouts, login, editor autosave, referral links, article sharing previews, moderation and image uploads on mobile and desktop. Check logs, availability and response times under load. Use a shared rate-limit store or upstream gateway before scaling beyond one API process. Check proxy IP handling on your actual host. Use an always-on service for reliable latency.
7. Deploy from a reviewed commit. Keep the previous release and a verified database backup available for rollback. Confirm the health check, error monitoring and provider delivery before directing users to the site.
