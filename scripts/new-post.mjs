#!/usr/bin/env node
import { mkdir, writeFile, access } from 'node:fs/promises';
import path from 'node:path';

const title = process.argv.slice(2).join(' ').trim();

if (!title) {
  console.error('Usage: npm run new-post -- "Post Title"');
  process.exit(1);
}

const COMBINING_MARKS = /[\u0300-\u036f]/g;

const slug = title
  .toLowerCase()
  .normalize('NFKD')
  .replace(COMBINING_MARKS, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

const dir = path.join('src', 'content', 'blog', slug);
const file = path.join(dir, 'index.md');

try {
  await access(file);
  console.error(`Already exists: ${file}`);
  process.exit(1);
} catch {
  // doesn't exist yet, continue
}

const today = new Date().toISOString().slice(0, 10);

const frontmatter = `---
title: "${title.replace(/"/g, '\\"')}"
description: ""
pubDate: ${today}
category: general
tags: []
draft: true
---

`;

await mkdir(dir, { recursive: true });
await writeFile(file, frontmatter);

console.log(`Created ${file}`);
console.log('Drop a cover.jpg in that folder and reference it with `cover: ./cover.jpg` if you want one.');
console.log('Set draft: false when you are ready to publish it.');
