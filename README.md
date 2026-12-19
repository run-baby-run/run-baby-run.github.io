# Run Baby Run Club

Website for [Run Baby Run](https://www.instagram.com/run.baby.run.club/), a free running
club in Yerevan, Armenia. Built with [Astro](https://astro.build), hosted on
[Vercel](https://vercel.com), with its content in a [Neon](https://neon.tech) Postgres
database edited through an admin dashboard at **/admin**. Served at <https://runbabyrun.fun>.

## Local development

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # Vercel output in .vercel/output/
vercel dev       # local Vercel environment
```

## Checking phone layouts

Headless Chrome clamps its layout viewport to 500px, so `--window-size` cannot
reproduce a real phone. Use puppeteer-core's device emulation (`setViewport`
with `isMobile: true`) when checking anything below that width.

## Editing content

Use the admin dashboard: **runbabyrun.fun/admin**, one shared password
(`ADMIN_PASSWORD` on Vercel). It edits members and their photos, founders and
leaders, Strava stats and bests, races, the diary, the blog, hidden photos and
the site settings (tagline, links, weekly runs, club size).

Saving anything rebuilds the site through a Vercel deploy hook; it is live about
a minute later. The sidebar shows whether the live site has caught up.

### How it fits together

- The public site is still fully static. Before each build,
  `scripts/content/pull.mjs` reads the `content` table in Neon and writes
  `src/data/content/*.json`, `src/content/posts/*.md`, and downloads any photo
  uploaded through the admin (stored in Vercel Blob) into `src/assets/`.
  `src/data/*.ts` read those JSON files, so the pages never touch the database.
- Without `DATABASE_URL` the pull does nothing and the build uses the snapshot
  committed in `src/data/content/` — so `npm run dev` works offline. Refresh
  the snapshot with `vercel env pull && npm run content:pull`, then commit.
- Only `/admin` and `/api/*` run on demand (serverless functions). What each
  collection holds, and how it is validated, is in `src/admin/collections.ts`.
- A Vercel cron (`vercel.json`) rebuilds every Monday so the run dates in the
  home page's structured data never go stale.
- The photo library (`library.ts`) and COROS plans (`plans.ts`) are generated
  by scripts and stay in code.

### Environment variables (Vercel)

| Variable | What |
| --- | --- |
| `DATABASE_URL` | Neon, set by the Neon integration |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob store for uploaded photos |
| `ADMIN_PASSWORD` | The admin password. Change it with `vercel env` and redeploy |
| `SESSION_SECRET` | Signs admin sessions; changing it signs everyone out |
| `VERCEL_DEPLOY_HOOK_URL` | Deploy hook the admin calls after a save |
| `CRON_SECRET` | Lets the weekly cron call `/api/cron/rebuild` |

Images not managed in the admin are in `public/images/` (`logo.jpg`, and the
founders' photos under `src/assets/founders/` until replaced by an upload).

## Deploying

Pushing to `main` deploys on Vercel. `db/schema.sql` is the database schema;
`npm run content:seed` loads the committed snapshot into an empty database.

### Custom domain

Cloudflare manages DNS. Both `@` and `www` should point to the DNS-only
CNAME target shown by `vercel domains verify runbabyrun.fun`. Keep unrelated
records intact. Check HTTPS on both hosts and the redirect from `/admin` to
the sign-in page before retiring the GitHub Pages fallback.
