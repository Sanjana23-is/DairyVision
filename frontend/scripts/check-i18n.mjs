import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localesDir = path.resolve(__dirname, "../src/i18n/locales");
const langs = ["en", "hi", "mr", "pa", "gu", "kn"];

function extractKeys(filePath) {
  const content = fs.readFileSync(filePath, "utf-8");
  const keys = [];
  const placeholdersByKey = new Map();
  const re = /^\s+"([^"]+)":\s+"((?:\\.|[^"\\])*)"/gm;
  let match;
  while ((match = re.exec(content)) !== null) {
    const [, key, value] = match;
    keys.push(key);
    const vars = [...value.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]).sort();
    placeholdersByKey.set(key, [...new Set(vars)]);
  }
  return { keys, set: new Set(keys), placeholdersByKey };
}

let hasError = false;
const parsed = {};

for (const lang of langs) {
  const filePath = path.join(localesDir, `${lang}.ts`);
  if (!fs.existsSync(filePath)) {
    console.error(`Missing locale file: ${filePath}`);
    hasError = true;
    continue;
  }
  const info = extractKeys(filePath);
  const seen = new Set();
  const dups = [];
  for (const k of info.keys) {
    if (seen.has(k)) dups.push(k);
    seen.add(k);
  }
  if (dups.length > 0) {
    console.error(`[${lang}] Duplicate keys (${dups.length}):`, [...new Set(dups)].slice(0, 10));
    hasError = true;
  }
  parsed[lang] = info;
}

if (parsed.en) {
  const enSet = parsed.en.set;
  for (const lang of langs.slice(1)) {
    const info = parsed[lang];
    if (!info) continue;
    const missing = [...enSet].filter((k) => !info.set.has(k));
    const extra = [...info.set].filter((k) => !enSet.has(k));
    const placeholderMismatches = [];
    for (const k of enSet) {
      if (!info.set.has(k)) continue;
      const enVars = (parsed.en.placeholdersByKey.get(k) || []).join(",");
      const langVars = (info.placeholdersByKey.get(k) || []).join(",");
      if (enVars !== langVars) {
        placeholderMismatches.push(`${k} (en: [${enVars}] vs ${lang}: [${langVars}])`);
      }
    }
    if (missing.length > 0) {
      console.error(`[${lang}] Missing keys (${missing.length}):`, missing.slice(0, 15));
      hasError = true;
    }
    if (extra.length > 0) {
      console.error(`[${lang}] Extra keys (${extra.length}):`, extra.slice(0, 15));
      hasError = true;
    }
    if (placeholderMismatches.length > 0) {
      console.error(`[${lang}] Placeholder mismatches (${placeholderMismatches.length}):`, placeholderMismatches.slice(0, 10));
      hasError = true;
    }
  }
}

if (hasError) {
  process.exit(1);
}

console.log(`i18n check passed: ${parsed.en.keys.length} keys matched across ${langs.join(", ")}.`);
