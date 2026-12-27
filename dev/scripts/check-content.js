#!/usr/bin/env node

/**
 * check-content.js (DEV-ONLY)
 *
 * Validates all data/*.json files before shipping:
 *   1. Valid JSON and unique gallery ids
 *   2. Required gallery schema fields, tags array, category allowlist, media[].role
 *   3. Every referenced asset/content path exists on disk
 *   4. No leftover placeholder text ([TODO, TODO, YOUR_, lorem, [PHONE, example.com)
 *   5. Media size budgets (thumb <= 150 KB, full <= 800 KB, video <= 12 MB)
 *   6. Warns (non-fatal) about unreferenced files under assets/gallery/
 *
 * Pre-existing exceptions are tracked in scripts/content-budget-exceptions.json.
 */

import fs from 'fs';
import path from 'path';

const ALLOWED_CATEGORIES = new Set(['fashion', 'character', 'video', 'landscape']);
const ALLOWED_ROLES = new Set(['original', 'ai']);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const PLACEHOLDER_PATTERNS = [
    { label: '[TODO', regex: /\[TODO/i },
    { label: 'TODO', regex: /\bTODO\b/ },
    { label: 'YOUR_', regex: /YOUR_/ },
    { label: 'lorem', regex: /\blorem\b/i },
    { label: '[PHONE', regex: /\[PHONE/i },
    { label: 'example.com', regex: /example\.com/i }
];

const BUDGETS = {
    thumb: 150 * 1024,
    full: 800 * 1024,
    video: 12 * 1024 * 1024
};

function toPosix(p) {
    return p.split(path.sep).join('/');
}

function formatSize(bytes) {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / 1024).toFixed(1)} KB`;
}

function walkFiles(dir) {
    const out = [];
    if (!fs.existsSync(dir)) return out;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            out.push(...walkFiles(full));
        } else if (entry.isFile()) {
            out.push(full);
        }
    }
    return out;
}

function walkStrings(value, jsonPath, visitor, entryId = null) {
    if (typeof value === 'string') {
        visitor(value, jsonPath, entryId);
    } else if (Array.isArray(value)) {
        value.forEach((v, idx) => {
            const childId = (v && typeof v === 'object' && !Array.isArray(v) && typeof v.id === 'string' && v.id.trim() !== '')
                ? v.id
                : entryId;
            const childPath = (childId && childId !== entryId)
                ? `[id=${childId}]`
                : `${jsonPath}[${idx}]`;
            walkStrings(v, childPath, visitor, childId);
        });
    } else if (value && typeof value === 'object') {
        const currentId = (typeof value.id === 'string' && value.id.trim() !== '') ? value.id : entryId;
        for (const [k, v] of Object.entries(value)) {
            walkStrings(v, jsonPath ? `${jsonPath}.${k}` : k, visitor, currentId);
        }
    }
}

function isValidDate(dateStr) {
    if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) return false;
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function main() {
    const repoRoot = process.cwd();
    const dataDir = path.join(repoRoot, 'data');
    const exceptionsPath = path.join(repoRoot, 'scripts', 'content-budget-exceptions.json');

    const errors = [];
    const warnings = [];
    const knownNotes = [];
    const referencedAssets = new Set();

    let sizeExceptions = new Set();
    let placeholderExceptions = new Set();
    if (fs.existsSync(exceptionsPath)) {
        try {
            const exc = JSON.parse(fs.readFileSync(exceptionsPath, 'utf-8'));
            if (Array.isArray(exc.sizeExceptions)) {
                sizeExceptions = new Set(exc.sizeExceptions.map(e => (typeof e === 'string' ? e : e.path)));
            }
            if (Array.isArray(exc.placeholderExceptions)) {
                placeholderExceptions = new Set(exc.placeholderExceptions.map(e => {
                    if (e && typeof e.id === 'string' && typeof e.field === 'string') {
                        return `${e.file}:id=${e.id}.${e.field}`;
                    }
                    return `${e.file}:${e.field || e.path || ''}`;
                }));
            }
        } catch (err) {
            errors.push(`scripts/content-budget-exceptions.json: invalid JSON (${err.message})`);
        }
    }

    if (!fs.existsSync(dataDir)) {
        console.error(`❌ data/ directory not found in ${repoRoot}`);
        process.exit(1);
    }

    const jsonFiles = fs.readdirSync(dataDir).filter(f => f.endsWith('.json')).sort();
    const parsedData = new Map();

    // 1. Parse all data/*.json and check placeholders + referenced paths
    for (const file of jsonFiles) {
        const relFile = `data/${file}`;
        const absFile = path.join(dataDir, file);
        let parsed;
        try {
            parsed = JSON.parse(fs.readFileSync(absFile, 'utf-8'));
        } catch (err) {
            errors.push(`${relFile}: invalid JSON (${err.message})`);
            continue;
        }
        parsedData.set(file, parsed);

        walkStrings(parsed, '', (str, jsonPath, entryId) => {
            // Check placeholder patterns
            const matchedPlaceholder = PLACEHOLDER_PATTERNS.find(p => p.regex.test(str));
            if (matchedPlaceholder) {
                const fieldKey = jsonPath.replace(/^\[id=[^\]]+\]\.?/, '');
                const key = entryId ? `${relFile}:id=${entryId}.${fieldKey}` : `${relFile}:${jsonPath}`;
                if (placeholderExceptions.has(key)) {
                    knownNotes.push(`${relFile}${jsonPath}: known placeholder exception ("${matchedPlaceholder.label}")`);
                } else {
                    errors.push(`${relFile}${jsonPath}: leftover placeholder text ("${matchedPlaceholder.label}") in "${str.slice(0, 60)}"`);
                }
            }

            // Check any explicit local asset/content references
            if (/^(assets|content)\//.test(str) && !/^https?:\/\//i.test(str)) {
                referencedAssets.add(str);
                const assetAbs = path.join(repoRoot, str);
                if (!fs.existsSync(assetAbs)) {
                    errors.push(`${relFile}${jsonPath}: missing file on disk -> ${str}`);
                }
            }
        });
    }

    // 2. Validate gallery schema & size budgets
    const gallery = parsedData.get('gallery.json');
    const seenIds = new Set();
    const checkedSizes = new Map();

    const checkAssetBudget = (assetRel, kind, context) => {
        if (!assetRel || typeof assetRel !== 'string') return;
        referencedAssets.add(assetRel);
        const abs = path.join(repoRoot, assetRel);
        if (!fs.existsSync(abs)) {
            errors.push(`${context}: missing asset file -> ${assetRel}`);
            return;
        }
        const size = fs.statSync(abs).size;
        const prev = checkedSizes.get(assetRel);
        if (prev && prev.kind === kind) return;
        checkedSizes.set(assetRel, { kind, size });

        const limit = BUDGETS[kind];
        if (size > limit) {
            if (sizeExceptions.has(assetRel)) {
                knownNotes.push(`${assetRel}: known size exception (${formatSize(size)} > ${formatSize(limit)})`);
            } else {
                errors.push(`${assetRel}: exceeds ${kind} budget (${formatSize(size)} > ${formatSize(limit)})`);
            }
        }
    };

    if (!Array.isArray(gallery)) {
        errors.push('data/gallery.json: root must be a JSON array.');
    } else {
        gallery.forEach((item, idx) => {
            const ctx = `data/gallery.json[${idx}]`;
            if (!item || typeof item !== 'object' || Array.isArray(item)) {
                errors.push(`${ctx}: entry must be an object.`);
                return;
            }
            if (typeof item.id !== 'string' || item.id.trim() === '') {
                errors.push(`${ctx}: missing or empty "id".`);
            } else if (seenIds.has(item.id)) {
                errors.push(`${ctx}: duplicate gallery id "${item.id}".`);
            } else {
                seenIds.add(item.id);
            }

            const itemCtx = item.id ? `${ctx} (${item.id})` : ctx;

            if (typeof item.title !== 'string' || item.title.trim() === '') {
                errors.push(`${itemCtx}: missing or empty "title".`);
            }
            if (typeof item.category !== 'string' || !ALLOWED_CATEGORIES.has(item.category)) {
                errors.push(`${itemCtx}: invalid "category" ("${item.category}"). Allowed: ${Array.from(ALLOWED_CATEGORIES).join(', ')}.`);
            }
            if (typeof item.tool !== 'string' || item.tool.trim() === '') {
                errors.push(`${itemCtx}: missing or empty "tool".`);
            }
            if (!Array.isArray(item.tags) || item.tags.length === 0 || item.tags.some(t => typeof t !== 'string' || t.trim() === '')) {
                errors.push(`${itemCtx}: "tags" must be a non-empty array of non-empty strings.`);
            }
            if (!isValidDate(item.date)) {
                errors.push(`${itemCtx}: invalid "date" ("${item.date}"). Expected YYYY-MM-DD.`);
            }

            if (Array.isArray(item.media)) {
                if (item.media.length === 0) {
                    errors.push(`${itemCtx}: "media" array must not be empty.`);
                }
                if (typeof item.coverThumb !== 'string' || item.coverThumb.trim() === '') {
                    errors.push(`${itemCtx}: case study requires "coverThumb".`);
                } else {
                    checkAssetBudget(item.coverThumb, 'thumb', `${itemCtx}.coverThumb`);
                }
                item.media.forEach((sub, sIdx) => {
                    const sCtx = `${itemCtx}.media[${sIdx}]`;
                    if (!sub || typeof sub !== 'object') {
                        errors.push(`${sCtx}: must be an object.`);
                        return;
                    }
                    if (sub.type !== 'image' && sub.type !== 'video') {
                        errors.push(`${sCtx}: "type" must be "image" or "video".`);
                    }
                    if (sub.role !== undefined && !ALLOWED_ROLES.has(sub.role)) {
                        errors.push(`${sCtx}: invalid "role" ("${sub.role}"). Allowed: original, ai.`);
                    }
                    if (typeof sub.thumb !== 'string' || sub.thumb.trim() === '') {
                        errors.push(`${sCtx}: missing "thumb".`);
                    } else {
                        checkAssetBudget(sub.thumb, 'thumb', `${sCtx}.thumb`);
                    }
                    if (typeof sub.full !== 'string' || sub.full.trim() === '') {
                        errors.push(`${sCtx}: missing "full".`);
                    } else {
                        const kind = (sub.type === 'video' || sub.full.endsWith('.mp4')) ? 'video' : 'full';
                        checkAssetBudget(sub.full, kind, `${sCtx}.full`);
                    }
                });
            } else {
                if (item.mediaType !== 'image' && item.mediaType !== 'video') {
                    errors.push(`${itemCtx}: single entry requires "mediaType" ("image" or "video").`);
                }
                if (typeof item.thumb !== 'string' || item.thumb.trim() === '') {
                    errors.push(`${itemCtx}: missing "thumb".`);
                } else {
                    checkAssetBudget(item.thumb, 'thumb', `${itemCtx}.thumb`);
                }
                if (typeof item.full !== 'string' || item.full.trim() === '') {
                    errors.push(`${itemCtx}: missing "full".`);
                } else {
                    const kind = (item.mediaType === 'video' || item.full.endsWith('.mp4')) ? 'video' : 'full';
                    checkAssetBudget(item.full, kind, `${itemCtx}.full`);
                }
            }
        });
    }

    // 3. Warn (do not fail) about unreferenced files under assets/gallery/
    const galleryAssetsDir = path.join(repoRoot, 'assets', 'gallery');
    for (const absFile of walkFiles(galleryAssetsDir)) {
        const rel = toPosix(path.relative(repoRoot, absFile));
        if (!referencedAssets.has(rel)) {
            warnings.push(`Unreferenced file in assets/gallery/: ${rel}`);
        }
    }

    if (knownNotes.length > 0) {
        console.log(`ℹ️  Known exceptions (${knownNotes.length}):`);
        knownNotes.forEach(n => console.log(`  - ${n}`));
    }
    if (warnings.length > 0) {
        console.log(`⚠️  Warnings (${warnings.length}):`);
        warnings.forEach(w => console.log(`  - ${w}`));
    }

    if (errors.length > 0) {
        console.error(`\n❌ Content check failed with ${errors.length} error(s):`);
        errors.forEach((err, i) => console.error(`  ${i + 1}. ${err}`));
        process.exit(1);
    }

    console.log(`\n✅ Content check passed (${jsonFiles.length} data files, ${seenIds.size} gallery entries, ${checkedSizes.size} media assets checked).`);
}

main();
