# juanhinojosa.com

Personal site: an amateur photography portfolio and a blog about travel, food, and general
writing. Built with [Astro](https://astro.build) — static output, no CMS, no database. Content
is plain Markdown files with frontmatter, so writing a post is just editing a text file.

## Writing workflow

1. Open this folder in VS Code (or any editor).
2. Add a new file under `src/content/blog/` or `src/content/photos/` (see below).
3. Run `npm run dev` and check `localhost:4321` while you write.
4. Commit and push. If the site is connected to Vercel, it deploys automatically in ~1 minute.

No build step to remember, no separate publish button — `git push` **is** the publish action.

### Writing a blog post

Create a folder under `src/content/blog/`, e.g. `src/content/blog/my-new-post/index.md`, with
an optional `cover.jpg` next to it:

```md
---
title: "My New Post"
description: "One sentence for the index page and RSS feed."
pubDate: 2026-04-01
category: travel   # travel | food | general
tags: ["tag-one", "tag-two"]
cover: ./cover.jpg          # optional
coverAlt: "Alt text for the cover image"  # required if cover is set
draft: false                # set true to hide it from the site while you write
---

Post body in Markdown (or MDX if you name the file `index.mdx`).
```

The schema is enforced by `src/content.config.ts` — if you typo a field or forget a required
one, `npm run dev` will fail loudly with a clear error instead of silently breaking the page.

### Adding a photo

Create a file under `src/content/photos/`, e.g. `src/content/photos/some-photo.md`, with the
image next to it:

```md
---
title: "Photo title"
date: 2026-04-01
image: ./some-photo.jpg
alt: "Describe the image for accessibility"
location: "City, Country"   # optional
camera: "Camera model"      # optional
lens: "Lens"                 # optional
tags: ["travel"]
featured: true                # show on the homepage strip
---
```

That's it — no separate upload step or image resizing needed. Astro generates optimized
`webp` variants at build time from whatever you drop in.

## Project structure

```
src/
├── content.config.ts       # the schema for blog posts and photos (edit to add/change fields)
├── content/
│   ├── blog/                # one folder or file per post
│   └── photos/               # one file per photo
├── components/               # Nav, Footer, PostCard
├── layouts/
│   └── BaseLayout.astro      # <head>, nav, footer wrapper for every page
├── pages/                     # routes: /, /blog, /blog/[slug], /photography, /about, /rss.xml
└── styles/
    └── global.css             # design tokens (colors, spacing, fonts) + typography
```

## Customizing the design

Everything visual is driven by CSS custom properties in [`src/styles/global.css`](src/styles/global.css) —
colors, spacing scale, fonts, and measure (line length) are all defined once at the top. Change
`--color-accent`, swap the font imports, or adjust `--measure`, and it propagates everywhere
without touching individual pages. Because content lives in frontmatter-tagged Markdown rather
than hardcoded HTML, a full redesign never requires touching the content files.

Dark mode follows the system by default and can be toggled manually (persisted in
`localStorage`) — see `src/components/Nav.astro`.

## Commands

| Command             | Action                                      |
| :------------------- | :------------------------------------------- |
| `npm install`         | Install dependencies                         |
| `npm run dev`          | Start the local dev server at `localhost:4321` |
| `npm run build`        | Build the production site to `./dist/`        |
| `npm run preview`      | Preview the production build locally          |
| `npx astro check`      | Type-check the project                        |

## Deployment

This site deploys to [Vercel](https://vercel.com):

1. Push this repo to GitHub.
2. In Vercel, "Import Project" from that GitHub repo — it auto-detects Astro, no config needed.
3. Once connected, every push to `main` deploys automatically; pushes to other branches get a
   preview URL.
4. Update `site` in [`astro.config.mjs`](astro.config.mjs) to your real domain once you have one
   (needed for RSS, sitemap, and canonical URLs to be correct).
