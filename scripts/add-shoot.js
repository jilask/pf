#!/usr/bin/env node

/**
 * add-shoot.js (DEV-ONLY)
 *
 * Converts a raw source shoot folder outside the repository into web-optimized
 * gallery assets (WebP images, H.264/AAC MP4 video, WebP posters) and appends
 * a validated entry to data/gallery.json.
 *
 * Usage:
 *   npm run add-shoot -- <sourceDir> [--dry-run] [--replace]
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import sharp from 'sharp';

const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const THUMB_POS_TOKEN = '(?:left|center|right|top|bottom|(?:100|[1-9]?\\d)(?:\\.\\d+)?%)';
const THUMB_POS_REGEX = new RegExp(`^${THUMB_POS_TOKEN}(?:\\s+${THUMB_POS_TOKEN})?$`, 'i');
const ALLOWED_CATEGORIES = ['fashion', 'character', 'video', 'landscape'];
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const BUDGETS = {
    thumb: 150 * 1024,
    full: 800 * 1024,
    video: 12 * 1024 * 1024
};

function fail(message) {
    console.error(`❌ ${message}`);
    process.exit(1);
}

function parseArgs(argv) {
    const flags = { dryRun: false, replace: false };
    const positional = [];
    for (const arg of argv) {
        if (arg === '--dry-run') {
            flags.dryRun = true;
        } else if (arg === '--replace') {
            flags.replace = true;
        } else if (arg.startsWith('--')) {
            fail(`Unknown flag: ${arg}. Supported flags: --dry-run, --replace`);
        } else {
            positional.push(arg);
        }
    }
    if (positional.length !== 1) {
        fail('Usage: npm run add-shoot -- <sourceDir> [--dry-run] [--replace]');
    }
    return { sourceDir: path.resolve(positional[0]), ...flags };
}

function isValidDateString(dateStr) {
    if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) return false;
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function validateMeta(meta) {
    if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
        fail('meta.json must contain a JSON object.');
    }

    if (typeof meta.title !== 'string' || meta.title.trim() === '') {
        fail('meta.json: "title" is required and must be a non-empty string.');
    }
    if (typeof meta.tool !== 'string' || meta.tool.trim() === '') {
        fail('meta.json: "tool" is required and must be a non-empty string.');
    }
    if (!Array.isArray(meta.tags) || meta.tags.length === 0 || meta.tags.some(t => typeof t !== 'string' || t.trim() === '')) {
        fail('meta.json: "tags" is required and must be a non-empty array of non-empty strings.');
    }
    if (!isValidDateString(meta.date)) {
        fail('meta.json: "date" is required and must be a valid YYYY-MM-DD string.');
    }
    if (typeof meta.category !== 'string' || !ALLOWED_CATEGORIES.includes(meta.category)) {
        fail(`meta.json: "category" must be one of: ${ALLOWED_CATEGORIES.join(', ')}.`);
    }

    if (meta.featured !== undefined && typeof meta.featured !== 'boolean') {
        fail('meta.json: "featured" must be a boolean when provided.');
    }
    if (meta.workflow !== undefined && typeof meta.workflow !== 'string') {
        fail('meta.json: "workflow" must be a string when provided.');
    }
    if (meta.prompt !== undefined && typeof meta.prompt !== 'string') {
        fail('meta.json: "prompt" must be a string when provided.');
    }
    if (meta.captions !== undefined) {
        if (!meta.captions || typeof meta.captions !== 'object' || Array.isArray(meta.captions)) {
            fail('meta.json: "captions" must be an object mapping file stems to caption strings.');
        }
        for (const [k, v] of Object.entries(meta.captions)) {
            if (typeof v !== 'string') {
                fail(`meta.json: caption for "${k}" must be a string.`);
            }
        }
    }
    if (meta.cover !== undefined && (typeof meta.cover !== 'string' || meta.cover.trim() === '')) {
        fail('meta.json: "cover" must be a non-empty string file stem when provided.');
    }
    if (meta.thumbPosition !== undefined) {
        if (typeof meta.thumbPosition !== 'string' || !THUMB_POS_REGEX.test(meta.thumbPosition.trim())) {
            fail(`meta.json: "thumbPosition" is invalid ("${meta.thumbPosition}"). Use CSS position keywords or percentages.`);
        }
    }
    if (meta.posterAt !== undefined && (typeof meta.posterAt !== 'number' || !Number.isFinite(meta.posterAt) || meta.posterAt < 0)) {
        fail('meta.json: "posterAt" must be a non-negative number (seconds) when provided.');
    }
    if (meta.audio !== undefined && meta.audio !== 'keep' && meta.audio !== 'strip') {
        fail('meta.json: "audio" must be either "keep" or "strip".');
    }
}

function numericSortKey(stem, prefix) {
    if (stem === prefix) return 0;
    const match = stem.match(new RegExp(`^${prefix}-(\\d+)$`));
    return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

function discoverMedia(sourceDir) {
    const entries = fs.readdirSync(sourceDir, { withFileTypes: true }).filter(d => d.isFile());
    let inputFile = null;
    const outputs = [];
    const videos = [];

    for (const entry of entries) {
        const name = entry.name;
        if (name === 'meta.json') continue;
        const ext = path.extname(name).toLowerCase();
        const stem = path.basename(name, path.extname(name));
        const fullPath = path.join(sourceDir, name);

        if (stem === 'input' && IMAGE_EXTS.has(ext)) {
            if (inputFile) fail('Multiple input.* files found in source folder.');
            inputFile = { stem, ext, type: 'image', role: 'original', src: fullPath };
        } else if (/^out(?:-\d+)?$/.test(stem) && IMAGE_EXTS.has(ext)) {
            outputs.push({ stem, ext, type: 'image', role: 'ai', src: fullPath, order: numericSortKey(stem, 'out') });
        } else if (/^video(?:-\d+)?$/.test(stem) && ext === '.mp4') {
            videos.push({ stem, ext, type: 'video', role: 'ai', src: fullPath, order: numericSortKey(stem, 'video') });
        }
    }

    outputs.sort((a, b) => a.order - b.order || a.stem.localeCompare(b.stem));
    videos.sort((a, b) => a.order - b.order || a.stem.localeCompare(b.stem));

    const items = [];
    if (inputFile) items.push(inputFile);
    items.push(...outputs);
    items.push(...videos);

    if (items.length === 0) {
        fail('No supported media files found. Expected input.(jpg|png|webp), out-01.(jpg|png|webp), and/or video.mp4.');
    }

    return { items, outputs, videos };
}

function hasBinary(bin) {
    try {
        execFileSync(bin, ['-version'], { stdio: 'ignore' });
        return true;
    } catch {
        return false;
    }
}

function probeVideo(videoPath) {
    const out = execFileSync('ffprobe', [
        '-v', 'error',
        '-show_entries', 'format=duration',
        '-show_entries', 'stream=codec_type',
        '-of', 'json',
        videoPath
    ], { encoding: 'utf-8' });
    const parsed = JSON.parse(out);
    const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
    const hasAudio = streams.some(s => s.codec_type === 'audio');
    const duration = Number(parsed.format && parsed.format.duration);
    return { hasAudio, duration: Number.isFinite(duration) ? duration : 0 };
}

function formatSize(bytes) {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / 1024).toFixed(1)} KB`;
}

function toPosix(p) {
    return p.split(path.sep).join('/');
}

async function encodeImage(srcPath, destPath, maxSide, quality) {
    await sharp(srcPath)
        .rotate()
        .resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true })
        .webp({ quality })
        .toFile(destPath);
}

function encodeVideo(srcPath, destPath, keepAudio) {
    const args = [
        '-y',
        '-i', srcPath,
        '-vf', "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1280,ih))'",
        '-c:v', 'libx264',
        '-crf', '28',
        '-preset', 'slow',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart'
    ];
    if (keepAudio) {
        args.push('-c:a', 'aac', '-b:a', '128k');
    } else {
        args.push('-an');
    }
    args.push(destPath);
    execFileSync('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
}

async function extractPoster(videoPath, destPath, timestampSec) {
    const tmpFrame = path.join(os.tmpdir(), `pf-poster-${process.pid}-${Date.now()}.png`);
    try {
        execFileSync('ffmpeg', [
            '-y',
            '-v', 'error',
            '-ss', String(timestampSec),
            '-i', videoPath,
            '-frames:v', '1',
            tmpFrame
        ], { stdio: 'pipe' });
        await encodeImage(tmpFrame, destPath, 600, 80);
    } finally {
        if (fs.existsSync(tmpFrame)) fs.unlinkSync(tmpFrame);
    }
}

async function main() {
    const { sourceDir, dryRun, replace } = parseArgs(process.argv.slice(2));
    const repoRoot = process.cwd();
    const galleryJsonPath = path.join(repoRoot, 'data', 'gallery.json');

    if (!fs.existsSync(galleryJsonPath)) {
        fail(`Could not find data/gallery.json in current directory (${repoRoot}). Run from the repo root.`);
    }
    if (!fs.existsSync(sourceDir) || !fs.statSync(sourceDir).isDirectory()) {
        fail(`Source directory does not exist: ${sourceDir}`);
    }

    const slug = path.basename(sourceDir);
    if (!SLUG_REGEX.test(slug)) {
        fail(`Invalid shoot folder slug "${slug}". Use lowercase kebab-case ASCII (e.g. denim-jeans-fit).`);
    }

    const metaPath = path.join(sourceDir, 'meta.json');
    if (!fs.existsSync(metaPath)) {
        fail(`Missing meta.json in ${sourceDir}.`);
    }

    let meta;
    try {
        meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
    } catch (err) {
        fail(`Invalid JSON in meta.json: ${err.message}`);
    }
    validateMeta(meta);

    let gallery;
    try {
        gallery = JSON.parse(fs.readFileSync(galleryJsonPath, 'utf-8'));
    } catch (err) {
        fail(`Invalid JSON in data/gallery.json: ${err.message}`);
    }
    if (!Array.isArray(gallery)) {
        fail('data/gallery.json must contain a JSON array.');
    }

    const existingIndex = gallery.findIndex(item => item && item.id === slug);
    if (existingIndex !== -1 && !replace) {
        fail(`Gallery entry "${slug}" already exists in data/gallery.json. Pass --replace to overwrite it.`);
    }

    const { items, outputs, videos } = discoverMedia(sourceDir);

    // Check cover stem validity
    const isCaseStudy = items.length > 1;
    let coverItem = null;
    if (isCaseStudy) {
        if (meta.cover) {
            coverItem = items.find(i => i.stem === meta.cover);
            if (!coverItem) {
                fail(`meta.json: "cover" stem "${meta.cover}" does not match any media file in ${sourceDir}.`);
            }
        } else {
            coverItem = outputs[0] || videos[0] || items[0];
        }
    }

    // Check ffmpeg/ffprobe & audio policy BEFORE writing anything
    const videoMeta = new Map();
    if (videos.length > 0) {
        if (!hasBinary('ffmpeg') || !hasBinary('ffprobe')) {
            fail('ffmpeg and ffprobe are required to process video files, but were not found on PATH.');
        }
        for (const vid of videos) {
            const info = probeVideo(vid.src);
            if (info.hasAudio && meta.audio !== 'keep' && meta.audio !== 'strip') {
                fail(`Video "${path.basename(vid.src)}" has an audio track. Set "audio": "keep" or "audio": "strip" explicitly in meta.json.`);
            }
            const defaultPosterAt = info.duration > 0 ? Math.max(0, info.duration * 0.15) : 0;
            const requestedAt = meta.posterAt !== undefined ? meta.posterAt : defaultPosterAt;
            const posterAt = info.duration > 0 ? Math.min(requestedAt, Math.max(0, info.duration - 0.1)) : requestedAt;
            videoMeta.set(vid.stem, { ...info, posterAt: Number(posterAt.toFixed(2)) });
        }
    }

    // Plan output files
    const planned = [];
    const mediaEntries = [];
    const outDirRel = isCaseStudy
        ? path.join('assets', 'gallery', meta.category, slug)
        : path.join('assets', 'gallery', meta.category);
    const outDirAbs = path.join(repoRoot, outDirRel);

    let coverThumbRel = null;
    let coverPlan = null;
    if (isCaseStudy) {
        coverThumbRel = toPosix(path.join(outDirRel, `${slug}-cover-thumb.webp`));
        coverPlan = {
            kind: 'thumb',
            src: coverItem.src,
            srcType: coverItem.type,
            stem: coverItem.stem,
            relPath: coverThumbRel,
            absPath: path.join(repoRoot, coverThumbRel)
        };
        planned.push(coverPlan);
    }

    for (const item of items) {
        if (item.type === 'image') {
            const thumbRel = toPosix(path.join(outDirRel, isCaseStudy ? `${slug}-${item.stem}-thumb.webp` : `${slug}-thumb.webp`));
            const fullRel = toPosix(path.join(outDirRel, isCaseStudy ? `${slug}-${item.stem}-full.webp` : `${slug}-full.webp`));
            planned.push({ kind: 'thumb', action: 'image', src: item.src, maxSide: 600, quality: 80, relPath: thumbRel, absPath: path.join(repoRoot, thumbRel) });
            planned.push({ kind: 'full', action: 'image', src: item.src, maxSide: 1600, quality: 85, relPath: fullRel, absPath: path.join(repoRoot, fullRel) });

            const entry = { type: 'image', thumb: thumbRel, full: fullRel };
            const caption = meta.captions && meta.captions[item.stem];
            if (caption && caption.trim() !== '') entry.caption = caption.trim();
            if (isCaseStudy) entry.role = item.role;
            mediaEntries.push(entry);
        } else {
            const posterRel = toPosix(path.join(outDirRel, isCaseStudy ? `${slug}-${item.stem}-poster.webp` : `${slug}-poster.webp`));
            const videoRel = toPosix(path.join(outDirRel, isCaseStudy ? `${slug}-${item.stem}.mp4` : `${slug}.mp4`));
            const vInfo = videoMeta.get(item.stem);
            planned.push({ kind: 'thumb', action: 'poster', src: item.src, posterAt: vInfo.posterAt, relPath: posterRel, absPath: path.join(repoRoot, posterRel) });
            planned.push({ kind: 'video', action: 'video', src: item.src, keepAudio: vInfo.hasAudio && meta.audio === 'keep', relPath: videoRel, absPath: path.join(repoRoot, videoRel) });

            const entry = { type: 'video', thumb: posterRel, full: videoRel };
            const caption = meta.captions && meta.captions[item.stem];
            if (caption && caption.trim() !== '') entry.caption = caption.trim();
            if (isCaseStudy) entry.role = item.role;
            mediaEntries.push(entry);
        }
    }

    // Refuse overwrite unless --replace
    if (!dryRun && !replace) {
        const existingFiles = planned.filter(p => fs.existsSync(p.absPath)).map(p => p.relPath);
        if (existingFiles.length > 0) {
            fail(`Target files already exist (pass --replace to overwrite):\n  - ${existingFiles.join('\n  - ')}`);
        }
    }

    // Build gallery.json entry (omit empty optional fields)
    const entry = {
        id: slug,
        title: meta.title.trim(),
        category: meta.category
    };

    if (isCaseStudy) {
        entry.coverThumb = coverThumbRel;
    } else {
        entry.mediaType = items[0].type;
        entry.thumb = mediaEntries[0].thumb;
        entry.full = mediaEntries[0].full;
    }

    entry.tool = meta.tool.trim();
    if (typeof meta.prompt === 'string' && meta.prompt.trim() !== '') {
        entry.prompt = meta.prompt.trim();
    }
    entry.tags = meta.tags.map(t => t.trim());
    entry.date = meta.date;
    if (meta.featured !== undefined) {
        entry.featured = meta.featured;
    }
    if (typeof meta.workflow === 'string' && meta.workflow.trim() !== '') {
        entry.workflow = meta.workflow.trim();
    }
    if (typeof meta.thumbPosition === 'string' && meta.thumbPosition.trim() !== '') {
        entry.thumbPosition = meta.thumbPosition.trim();
    }
    if (isCaseStudy) {
        entry.media = mediaEntries;
    }

    if (dryRun) {
        console.log('DRY RUN — no files written.\n');
        console.log('Files to create:');
        planned.forEach(p => {
            const extra = p.action === 'video' ? ` (audio: ${p.keepAudio ? 'keep AAC 128k' : 'strip'})` : (p.action === 'poster' ? ` (at ${p.posterAt}s)` : '');
            console.log(`  - ${p.relPath}${extra}`);
        });
        console.log('\nEntry for data/gallery.json:');
        console.log(JSON.stringify(entry, null, 2));
        return;
    }

    fs.mkdirSync(outDirAbs, { recursive: true });

    const written = [];
    for (const task of planned) {
        if (task === coverPlan) {
            if (task.srcType === 'video') {
                const vInfo = videoMeta.get(task.stem);
                await extractPoster(task.src, task.absPath, vInfo.posterAt);
            } else {
                await encodeImage(task.src, task.absPath, 600, 80);
            }
        } else if (task.action === 'image') {
            await encodeImage(task.src, task.absPath, task.maxSide, task.quality);
        } else if (task.action === 'poster') {
            await extractPoster(task.src, task.absPath, task.posterAt);
        } else if (task.action === 'video') {
            encodeVideo(task.src, task.absPath, task.keepAudio);
        }
        const size = fs.statSync(task.absPath).size;
        written.push({ relPath: task.relPath, kind: task.kind, size });
    }

    if (existingIndex !== -1) {
        gallery[existingIndex] = entry;
    } else {
        gallery.push(entry);
    }
    fs.writeFileSync(galleryJsonPath, JSON.stringify(gallery, null, 2) + '\n', 'utf-8');

    console.log(`\n✅ ${existingIndex !== -1 ? 'Replaced' : 'Added'} "${slug}" (${entry.title})\n`);
    let overBudget = 0;
    for (const f of written) {
        const limit = BUDGETS[f.kind];
        const flag = f.size > limit ? `  ⚠️ OVER BUDGET (limit ${formatSize(limit)})` : '';
        if (flag) overBudget++;
        console.log(`  ${f.relPath.padEnd(60)} ${formatSize(f.size).padStart(9)}${flag}`);
    }
    if (overBudget > 0) {
        console.log(`\n⚠️  ${overBudget} file(s) exceeded recommended size budgets.`);
    }
    console.log('\nNext step: run `npm run check:content` and review `git diff`.');
}

main().catch((err) => {
    fail(err && err.message ? err.message : String(err));
});
