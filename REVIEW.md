# DevVerse review follow-up

Numbers match the original review. This records code changes, not a security certification. See [Production setup](PRODUCTION.md) for rollout steps.

| Finding | Change | Main code location |
| --- | --- | --- |
| 1 | Browser unload warning and in-app navigation blocker protect dirty edits | BlogEditor.jsx |
| 2 | Remove the public post before saving unfinished changes | BlogEditor.jsx |
| 3–4 | Conditional password replacement clears links and OTPs and increments the session version atomically | auth.controller.js |
| 5–6 | Related article, engagement, moderation and deletion writes run in MongoDB transactions. API success follows commit | transaction.js and controllers |
| 7 | Only generated IDs in known image folders qualify for cleanup. Applying with zero references is refused | scripts/maintenance.js |
| 8 | Demo seed rejects mixed databases. Cleanup stops on unrelated replies | seed.js and maintenance.service.js |
| 9 | Same-origin API with lax cookies, optional Vercel proxy | app.js, render.yaml, vercel.json |
| 10–11 | A failed logout retains local login. Failed session checks offer retry | AuthContext.jsx |
| 12 | Draft creation checks mount state and current location before updating the URL | BlogEditor.jsx |
| 13 | Editor counts decoded text and respects block boundaries | utils/editor.js |
| 14 | Removing saved cards refreshes the page and moves back when appropriate | Bookmarks.jsx |
| 15–16 | Successful deletion uses the server count and refreshes the discussion from page one | CommentSection.jsx |
| 17 | Bookmark updates wait for initial IDs | BookmarksContext.jsx |
| 18 | Debounced prefix searches replace the static suggestion list | TagInput.jsx, BlogEditor.jsx |
| 19 | Preview text includes administrators | BlogDetails.jsx |
| 20, 30 | Confirmation and unsubscribe links plus a separately scheduled digest | newsletter.controller.js, digest.js |
| 21 | MongoDB combines and deduplicates search branches before pagination | search.controller.js |
| 22 | First ten replies per thread plus additional pages | comment.controller.js, Comment.jsx |
| 23 | Tag metadata uses a dedicated by-slug path | taxonomy.routes.js |
| 24 | Article URL remains stable from first save | blog.controller.js |
| 25 | Suspensions update article visibility. Startup backfills existing suspensions | admin.controller.js, maintenance.service.js |
| 26 | Dashboard published totals exclude future and hidden posts | admin.controller.js, blog.controller.js |
| 27 | Renaming changes display names and preserves existing URLs | admin.controller.js, taxonomy.controller.js |
| 28 | Conflicting inserts retry in a fresh transaction | transaction.js |
| 29 | Editing and liking comments require a live parent article | comment.controller.js |
| 31 | MongoDB filters and pages bookmarks before loading article cards | bookmark.controller.js |
| 32 | Author lists sort by modifiedAt and ID | blog.controller.js |
| 33–35 | Indexed expiring view records replace the process cache. Anonymous visitors receive a temporary cookie | viewTracker.js |
| 36–37 | Counter repair streams documents and checks the previous value before updating | maintenance.service.js |
| 38 | Reply decrement checks deletion outcome inside a transaction | comment.controller.js |
| 39 | View deduplication, daily totals and article views commit together | viewTracker.js, stats.service.js |
| 40 | Demo daily totals derive from article views, attributed to publication days | seed.js |
| 41 | Unsupported tags produce a validation error | blog.service.js |
| 42–43 | Same-origin requests and CSP. Vercel proxy uses explicit Render destinations | api.js, vercel.json |
| 44 | Cookie lifetime derives from signed token timestamps | token.js |
| 45 | Client timeout increased to 60 seconds. Cold starts still depend on hosting | api.js |
| 46–49 | Default test runs server utilities, local replica set, smoke and integration checks, and Vitest component workflows | package.json, integration.js, workflows.test.jsx |
| 50 | Removed unused listPublished handler | blog.controller.js |
| 51 | Formatted modified JS, JSX and TS files with Prettier | root devDependencies |
| 52 | Publishing checks share a pure function. The API independently sanitizes and validates all writes | utils/publish.js, blog.service.js |

## Verification boundaries

Live SMS, mail, Cloudinary, hosting, mobile layouts and load behavior require staging verification. The browser connection was unavailable during local review. The frontend suite uses a simulated DOM and mocks the rich text engine. The integration suite uses temporary MongoDB data and simulated provider responses. No live accounts were modified. Viewer counts remain estimates when cookies are rejected or cleared. The transaction changes require a replica set. The newsletter scheduler and production secrets are external setup steps.
