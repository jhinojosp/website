#!/usr/bin/env node
import { readdir, writeFile, readFile, rename, stat } from 'node:fs/promises';
import path from 'node:path';
import exifr from 'exifr';
import matter from 'gray-matter';
import { slugify } from './lib/slugify.mjs';

const PHOTOS_DIR = path.join('src', 'content', 'photos');
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.heic', '.heif', '.tif', '.tiff']);
const NOMINATIM_USER_AGENT = 'juanhinojosa-website-photo-importer/1.0 (juanhinojosa23@gmail.com)';
const NOMINATIM_DELAY_MS = 1100; // Nominatim usage policy: max 1 request/sec

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function humanizeFilename(filename) {
  const stem = filename.replace(/\.[^.]+$/, '');
  return stem
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\w\S*/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase());
}

function toDateStamp(date) {
  return date.toISOString().slice(0, 10);
}

function buildCamera(exif) {
  if (!exif) return undefined;
  const make = exif.Make?.trim();
  const model = exif.Model?.trim();
  if (!model) return make;
  // Apple's model names ("iPhone 16 Pro") are unambiguous on their own —
  // prefixing "Apple" is just noise.
  if (make?.toLowerCase() === 'apple') return model;
  if (make && !model.toLowerCase().includes(make.toLowerCase())) {
    return `${make} ${model}`;
  }
  return model;
}

function yamlString(value) {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

async function reverseGeocode(lat, lng) {
  const url = new URL('https://nominatim.openstreetmap.org/reverse');
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('lat', String(lat));
  url.searchParams.set('lon', String(lng));
  url.searchParams.set('zoom', '10');
  url.searchParams.set('accept-language', 'en');

  const res = await fetch(url, { headers: { 'User-Agent': NOMINATIM_USER_AGENT } });
  if (!res.ok) return undefined;

  const data = await res.json();
  const address = data.address ?? {};
  const place = address.city || address.town || address.village || address.hamlet || address.county;
  return [place, address.country].filter(Boolean).join(', ') || undefined;
}

async function importNewPhotos(entries) {
  const images = entries
    .filter((e) => e.isFile() && IMAGE_EXTENSIONS.has(path.extname(e.name).toLowerCase()))
    .map((e) => e.name);

  const existingStems = new Set(
    entries.filter((e) => e.isFile() && e.name.endsWith('.md')).map((e) => e.name.replace(/\.md$/, ''))
  );

  const newImages = images.filter((name) => !existingStems.has(path.parse(name).name));

  if (newImages.length === 0) {
    console.log('No new photos found — every image in src/content/photos already has metadata.');
    return;
  }

  const reminders = [];

  for (const filename of newImages) {
    const filePath = path.join(PHOTOS_DIR, filename);
    const slug = path.parse(filename).name;
    const mdPath = path.join(PHOTOS_DIR, `${slug}.md`);

    let exif = null;
    try {
      exif = await exifr.parse(filePath, { gps: true, tiff: true, exif: true });
    } catch {
      // no readable EXIF — fall back to file stats below
    }

    const takenAt = exif?.DateTimeOriginal ?? exif?.CreateDate ?? (await stat(filePath)).mtime;
    const camera = buildCamera(exif);
    const lens = exif?.LensModel?.trim() || exif?.LensInfo?.trim();

    let location;
    let geo;
    if (typeof exif?.latitude === 'number' && typeof exif?.longitude === 'number') {
      geo = { lat: exif.latitude, lng: exif.longitude };
      try {
        location = await reverseGeocode(geo.lat, geo.lng);
      } catch {
        // geocoding service unreachable — keep the raw coordinates, skip the label
      }
      await sleep(NOMINATIM_DELAY_MS);
    }

    const lines = [
      '---',
      `title: ${yamlString(humanizeFilename(filename))}`,
      `date: ${toDateStamp(new Date(takenAt))}`,
      `image: ./${filename}`,
      `alt: ${yamlString('')}`,
    ];
    if (location) lines.push(`location: ${yamlString(location)}`);
    if (geo) lines.push('geo:', `  lat: ${geo.lat}`, `  lng: ${geo.lng}`);
    if (camera) lines.push(`camera: ${yamlString(camera)}`);
    if (lens) lines.push(`lens: ${yamlString(lens)}`);
    lines.push('tags: []', 'featured: false', '---', '');

    await writeFile(mdPath, lines.join('\n'));

    const missing = ['alt text', 'tags'];
    if (!camera) missing.push('camera');
    if (!location) missing.push('location');
    console.log(`Created ${mdPath}`);
    reminders.push({ file: mdPath, missing });
  }

  console.log(`\nImported ${newImages.length} photo${newImages.length === 1 ? '' : 's'}. Still need your input:`);
  for (const { file, missing } of reminders) {
    console.log(`  ${file} — ${missing.join(', ')}`);
  }
  console.log('\nLocation is looked up from GPS EXIF data via OpenStreetMap when a photo has it —');
  console.log("double check it, and remove it if you don't want a photo's location public (e.g. home).");
  console.log("Title/alt still need a human, since EXIF can't describe what's in a photo.");
}

// Keeps each photo's filename in sync with its title, so the two never drift
// apart and the `image:` reference never goes stale. Renames the .md file,
// renames its image, and rewrites `image:` to match — all three move together.
async function syncRenamesToTitles(entries) {
  const mdEntries = entries.filter((e) => e.isFile() && e.name.endsWith('.md'));
  const usedStems = new Set(mdEntries.map((e) => e.name.replace(/\.md$/, '')));

  const planned = [];

  for (const entry of mdEntries) {
    const currentStem = entry.name.replace(/\.md$/, '');
    const mdPath = path.join(PHOTOS_DIR, entry.name);
    const raw = await readFile(mdPath, 'utf8');
    const parsed = matter(raw);

    const title = parsed.data.title;
    const imageRef = parsed.data.image;
    if (typeof title !== 'string' || typeof imageRef !== 'string') continue;

    const desiredSlug = slugify(title);
    if (!desiredSlug || desiredSlug === currentStem) continue;

    let finalSlug = desiredSlug;
    let n = 2;
    while (usedStems.has(finalSlug) && finalSlug !== currentStem) {
      finalSlug = `${desiredSlug}-${n++}`;
    }
    usedStems.delete(currentStem);
    usedStems.add(finalSlug);

    // Collision resolution can land back on the current name (e.g. two
    // photos already sharing a "-2" suffix) — nothing to actually rename.
    if (finalSlug === currentStem) continue;

    const currentImageName = imageRef.replace(/^\.\//, '');
    const ext = path.extname(currentImageName);

    planned.push({ currentStem, finalSlug, mdPath, raw, currentImageName, ext });
  }

  for (const p of planned) {
    const newImageName = `${p.finalSlug}${p.ext}`;
    const newContent = p.raw.replace(/^image:\s*.+$/m, `image: ./${newImageName}`);
    await writeFile(p.mdPath, newContent);
    await rename(path.join(PHOTOS_DIR, p.currentImageName), path.join(PHOTOS_DIR, newImageName));
    await rename(p.mdPath, path.join(PHOTOS_DIR, `${p.finalSlug}.md`));
    console.log(`Renamed "${p.currentStem}" -> "${p.finalSlug}" (title changed)`);
  }

  if (planned.length === 0) {
    console.log('No renames needed — every photo\'s filename already matches its title.');
  }
}

async function main() {
  const entries = await readdir(PHOTOS_DIR, { withFileTypes: true });
  await importNewPhotos(entries);

  console.log('');
  const entriesAfterImport = await readdir(PHOTOS_DIR, { withFileTypes: true });
  await syncRenamesToTitles(entriesAfterImport);
}

main();
