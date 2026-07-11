// @ts-check
import { defineConfig } from 'astro/config';

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // TODO: update to your real domain once you have one (needed for RSS, sitemap, canonical URLs)
  site: 'https://example.com',
  integrations: [mdx(), sitemap()],
});