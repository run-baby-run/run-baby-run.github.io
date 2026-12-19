// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

// Served from the custom domain runbabyrun.fun at the domain root, so no
// `base` is needed here.
//
// Hosted on Vercel. The public site is still fully prerendered at build time;
// only the admin (/admin, /api/*) is rendered on demand, as serverless
// functions, with `export const prerender = false` on each of its pages.
export default defineConfig({
  site: 'https://runbabyrun.fun',
  adapter: vercel(),
  integrations: [
    sitemap({
      filter: (page) =>
        !page.includes('/preview/') && !page.includes('/admin') && !page.endsWith('.json'),
    }),
  ],
});
