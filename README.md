# juanhinojosa.com

Personal site: an amateur photography portfolio and a blog about travel, food, and general
writing. Built with [Astro](https://astro.build) — static output, no CMS, no database. Content
is plain Markdown files with frontmatter, so writing a post is just editing a text file.

## Writing workflow

1. Open this folder in VS Code (recommended extensions are in `.vscode/extensions.json` —
   VS Code will prompt you to install them on first open).
2. Scaffold a new post: `npm run new-post -- "My Post Title"`. This creates
   `src/content/blog/my-post-title/index.md` with the frontmatter pre-filled (today's date,
   `draft: true`) so you can start writing immediately.
3. Run `npm run dev` and check `localhost:4321` while you write.
4. When it's ready, set `draft: false` in the frontmatter.
5. `git add`, `git commit`, `git push`. Vercel deploys it automatically in ~1 minute.

No build step to remember, no separate publish button — `git push` **is** the publish action.

### Editor setup

This repo ships VS Code recommendations (`.vscode/extensions.json` + `settings.json`):
- **Code Spell Checker** — flags typos in prose as you type (underline + `Cmd+.` to fix).
  Neither VS Code nor Sublime supports macOS's system autocorrect, since their editors aren't
  native text fields — this is the closest equivalent, and it's safer anyway: real autocorrect
  can silently mangle YAML frontmatter (e.g. turning straight quotes into curly ones, which
  breaks parsing) or rewrite text inside code blocks.
- **Markdown All in One** — list continuation, table formatting, and a preview pane.
- **Astro** — syntax highlighting and IntelliSense for `.astro` files.

Word wrap is on for Markdown by default. Open a terminal with `` Ctrl+` `` for the git workflow.

### Live preview without leaving VS Code

`Cmd+Shift+B` runs the "Start dev server" task (`.vscode/tasks.json`) in a dedicated terminal
panel. Then `Cmd+Shift+P` → "Simple Browser: Show" → `http://localhost:4321` opens the real
rendered site in a pane inside the editor — drag it beside your markdown file. It updates live
as you save, same as the editor's Markdown preview (`Cmd+K V`), but shows the actual site design
instead of generic markdown styling.

### Writing a blog post

`npm run new-post -- "My Post Title"` scaffolds this for you (see above). The fields:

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

Drop the image file straight into `src/content/photos/` (Finder, `cp`, whatever), then run:

```
npm run import-photos
```

This scans that folder for images that don't have a matching `.md` file yet, reads their EXIF
data, and scaffolds one `<image-name>.md` per photo with title (guessed from the filename), date,
camera, lens, and location pre-filled where EXIF has them. It never overwrites an existing `.md`
file, so it's safe to re-run any time — it only picks up what's new.

If a photo has GPS EXIF, its `location` (e.g. "Kyoto, Japan") is looked up automatically via
OpenStreetMap, and the raw coordinates are saved as `geo: { lat, lng }` — useful later if you
ever want to filter or map photos by geography. **Double-check locations before publishing** —
a photo taken at home will happily reveal "San Francisco" (or your exact neighborhood) unless
you edit or remove the `location`/`geo` fields.

EXIF can't tell you what's *in* a photo, so `alt`, `tags`, and usually `title` still need a
human:

```md
---
title: "Photo title"           # guessed from filename — refine it
date: 2026-04-01                # from EXIF, or file date if EXIF is missing
image: ./some-photo.jpg
alt: "Describe the image for accessibility"   # required, always blank
location: "City, Country"       # auto-filled from GPS EXIF when present
geo:                              # auto-filled alongside location
  lat: 35.0116
  lng: 135.7681
camera: "Camera model"          # filled in automatically when EXIF has it
lens: "Lens"                     # filled in automatically when EXIF has it
tags: ["travel"]                 # always blank
featured: true                    # show on the homepage strip, defaults to false
---
```

No separate upload step or image resizing needed either way — Astro generates optimized `webp`
variants at build time from whatever's in that folder.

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
`--color-link`, swap the font import, or adjust `--measure`, and it propagates everywhere
without touching individual pages. Because content lives in frontmatter-tagged Markdown rather
than hardcoded HTML, a full redesign never requires touching the content files.

Dark mode follows the system by default and can be toggled manually (persisted in
`localStorage`) — see `src/components/Nav.astro`.

## Commands

| Command                          | Action                                         |
| :-------------------------------- | :---------------------------------------------- |
| `npm install`                      | Install dependencies                            |
| `npm run new-post -- "Title"`       | Scaffold a new blog post folder with frontmatter |
| `npm run import-photos`              | Scaffold metadata for any new images dropped into `src/content/photos/` |
| `npm run dev`                       | Start the local dev server at `localhost:4321`  |
| `npm run build`                     | Build the production site to `./dist/`          |
| `npm run preview`                   | Preview the production build locally            |
| `npx astro check`                   | Type-check the project                          |

## Deployment

Live at [juanhinojosa.xyz](https://juanhinojosa.xyz), hosted on [Vercel](https://vercel.com) and
connected to the `main` branch of this repo — every `git push` to `main` deploys automatically;
pushes to other branches get a preview URL.
