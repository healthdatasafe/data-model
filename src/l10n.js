const fs = require('fs');
const path = require('path');

// Translations added to the published files at build time (documentation/L10N.md). The definitions keep `en` and `fr`
// only (`checkInlineLocales`); every text of another locale is in `definitions/l10n/{locale}.json`, with its review mark.
//
//   { "<published file>": { "<path>": { "en": "the English it translates", "text": "...", "reviewedBy": "...", "reviewedOn": "YYYY-MM-DD" } } }
//
// A text is reviewed (`reviewedBy`, `reviewedOn`) or a draft (`"status": "draft"`, no reviewer): a reviewed text replaces
// the draft. A build fails on a text whose English changed, on a path that matches nothing and on an empty text, so a
// shipped translation never falls back to English unnoticed.
// Path: object keys joined with `/` (JSON Pointer escapes: `~0` for `~`, `~1` for `/`); an array entry is `[value=<JSON>]`
// or `[id=<JSON>]` when it has one, else `[index]`: an option moved in its list keeps its translation.

const l10nDir = path.join(__dirname, '../definitions/l10n');
/** The locales hds-lib supports beside the source ones (`localizeText.ts` `supportedLocales`), and `de`. */
const LOCALES = ['de', 'es', 'it', 'pt', 'pt-BR'];
/** Published converter packs are frozen (tests/fixtures/converter-packs.sha256.json): their texts go to a sidecar. */
const CONVERTER_PACK = /^converters\/([^/]+)\/pack-(latest|v\d+)\.json$/;
/** The two shapes of an entry (`official` aside): a reviewed text, a draft. */
const REVIEWED_KEYS = ['en', 'text', 'reviewedBy', 'reviewedOn'];
const DRAFT_KEYS = ['en', 'text', 'status'];

const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

/** The locales written in the definitions. */
const SOURCE_LOCALES = ['en', 'fr'];
/** A key of a text map that names a locale (`de`, `es`, `pt-BR`, `zh-Hant`, `es-419`, `gsw`, …), known here or not. */
const LOCALE_KEY = /^[a-z]{2,3}([-_][A-Za-z0-9]{2,8})*$/;

module.exports = { LOCALES, CONVERTER_PACK, checkLocales, checkInlineLocales, forEachText, loadLocales, localise, localeStatus, converterSidecars, checkPublished, checkConsentLabels, checkConsentLabelLocales };

/**
 * A text of a locale other than `en` and `fr` in the definitions (B-2026-11-28-9): it would ship with no draft or
 * reviewed mark, so the build refuses it and names each one by published file and path, the key its entry takes in
 * `definitions/l10n/{locale}.json`. `content`: a published file's content before `localise`.
 */
function checkInlineLocales (fileName, content) {
  const found = [];
  forEachText(content, (node, at) => {
    for (const key of Object.keys(node)) {
      if (!SOURCE_LOCALES.includes(key) && LOCALE_KEY.test(key)) found.push(`${key} ${fileName} ${at}`);
    }
  });
  if (found.length > 0) {
    throw new Error('l10n: the definitions carry en and fr only; move each of these texts to definitions/l10n/{locale}.json as an entry ' +
      `under its file and path (or rename the key if it is not a locale): ${found.join('; ')}`);
  }
}

function loadLocales (dir = l10nDir) {
  const locales = {};
  let doNotTranslate = [];
  if (!fs.existsSync(dir)) return { locales, doNotTranslate };
  for (const file of fs.readdirSync(dir).sort()) {
    if (!file.endsWith('.json')) continue;
    const content = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    if (file === 'do-not-translate.json') doNotTranslate = content;
    else locales[file.replace(/\.json$/, '')] = content;
  }
  checkLocales(locales, doNotTranslate);
  return { locales, doNotTranslate };
}

/** `doNotTranslate`: `{ file, path, reason }`, texts of licensed or validated instruments; an entry there needs `official`. */
function checkLocales (locales, doNotTranslate) {
  const held = new Map(doNotTranslate.map(({ file, path: at, reason }) => [`${file} ${at}`, reason]));
  for (const [locale, files] of Object.entries(locales)) {
    if (!LOCALES.includes(locale)) throw new Error(`l10n: ${locale} is not one of ${LOCALES.join(', ')}`);
    if (!isObject(files)) throw new Error(`l10n: ${locale} is not an object of published files`);
    for (const [file, texts] of Object.entries(files)) {
      if (!isObject(texts)) throw new Error(`l10n: ${locale} ${file} is not an object of texts`);
      for (const [at, entry] of Object.entries(texts)) {
        const where = `l10n: ${locale} ${file} ${at}`;
        if (!isObject(entry)) throw new Error(`${where}: an entry is an object`);
        const draft = entry.status !== undefined;
        if (draft && entry.status !== 'draft') throw new Error(`${where}: status is "draft" or absent (a reviewed text)`);
        const shape = draft ? DRAFT_KEYS : REVIEWED_KEYS;
        for (const key of Object.keys(entry)) {
          if (!shape.includes(key) && key !== 'official') throw new Error(`${where}: ${draft ? 'a draft has no' : 'unknown key'} ${key}`);
        }
        for (const key of shape) {
          if (typeof entry[key] !== 'string' || entry[key].trim() === '') throw new Error(`${where}: ${key} is missing`);
        }
        if (!draft && !/^\d{4}-\d{2}-\d{2}$/.test(entry.reviewedOn)) throw new Error(`${where}: reviewedOn must be YYYY-MM-DD`);
        if (entry.official !== undefined && (typeof entry.official !== 'string' || entry.official.trim() === '')) {
          throw new Error(`${where}: official is the source of the wording, a non-empty string`);
        }
        if (held.has(`${file} ${at}`)) {
          const reason = held.get(`${file} ${at}`);
          if (draft) throw new Error(`${where}: ${reason} (no draft: a reviewed official wording only)`);
          if (entry.official === undefined) throw new Error(`${where}: ${reason} (give the source in "official")`);
        }
      }
    }
  }
}

const escape = (key) => key.replace(/~/g, '~0').replace(/\//g, '~1');

function segmentOf (entry, index) {
  if (entry !== null && typeof entry === 'object' && !Array.isArray(entry)) {
    for (const key of ['value', 'id']) {
      if (key in entry && (entry[key] === null || typeof entry[key] !== 'object')) return `[${key}=${JSON.stringify(entry[key])}]`;
    }
  }
  return `[${index}]`;
}

/** Calls `fn(node, path)` for every text map (an object with a string `en`) of `content`. */
function forEachText (content, fn, at = '') {
  if (content === null || typeof content !== 'object') return;
  if (Array.isArray(content)) {
    const segments = content.map(segmentOf);
    content.forEach((entry, i) => {
      // two entries with one value or id: neither can be named by it
      const shared = segments.indexOf(segments[i]) !== segments.lastIndexOf(segments[i]);
      let hasText = false;
      forEachText(entry, () => { hasText = true; });
      if (shared && hasText) throw new Error(`l10n: ${at} has two entries ${segments[i]}`);
      forEachText(entry, fn, at + segments[i]);
    });
    return;
  }
  if (typeof content.en === 'string') fn(content, at);
  for (const [key, value] of Object.entries(content)) forEachText(value, fn, at === '' ? escape(key) : `${at}/${escape(key)}`);
}

/** Runs `apply(node, locale, entry)` for each translated text of `content`; throws on a stale or unused entry. */
function walk (fileName, content, locales, apply) {
  for (const [locale, files] of Object.entries(locales)) {
    const texts = files[fileName];
    if (texts === undefined) continue;
    const left = new Set(Object.keys(texts));
    forEachText(content, (node, at) => {
      const entry = texts[at];
      if (entry === undefined) return;
      left.delete(at);
      if (entry.en !== node.en) throw new Error(`l10n: ${locale} ${fileName} ${at}: the English changed ("${entry.en}" is now "${node.en}")`);
      apply(node, locale, entry, at);
    });
    if (left.size > 0) throw new Error(`l10n: ${locale} ${fileName}: no such text: ${[...left].join(', ')}`);
  }
}

/** A copy of a published file's content with its translations. A frozen converter pack is returned as it is. */
function localise (fileName, content, locales) {
  if (CONVERTER_PACK.test(fileName)) return content;
  const copy = structuredClone(content);
  walk(fileName, copy, locales, (node, locale, entry, at) => {
    if (node[locale] !== undefined) throw new Error(`l10n: ${locale} ${fileName} ${at} is already in the definitions`);
    node[locale] = entry.text;
  });
  return copy;
}

/**
 * `pack.json` `l10n`: `{ "<locale>": { "status": "draft" | "reviewed" } }` for each locale of `definitions/l10n`, `draft`
 * when one of its texts is. A text map does not tell a draft from a reviewed text: this is the only mark a reader gets.
 */
function localeStatus (locales) {
  const out = {};
  for (const [locale, files] of Object.entries(locales)) {
    const draft = Object.values(files).some((texts) => Object.values(texts).some((entry) => entry.status === 'draft'));
    out[locale] = { status: draft ? 'draft' : 'reviewed' };
  }
  return out;
}

/**
 * The texts of a frozen converter pack, one published file per item key and locale: `converters/{key}/l10n-{locale}.json`,
 * `{ locale, status, packs: { "pack-v1.json": { "<path>": "text" } } }`, `status` as in `localeStatus`. A reader that knows
 * it merges it after the pack.
 */
function converterSidecars (published, locales) {
  const files = {};
  const status = localeStatus(locales);
  for (const { fileName, content } of published) {
    const m = fileName.match(CONVERTER_PACK);
    if (!m) continue;
    walk(fileName, content, locales, (node, locale, entry, at) => {
      const name = `converters/${m[1]}/l10n-${locale}.json`;
      files[name] ??= { locale, status: status[locale].status, packs: {} };
      (files[name].packs[`pack-${m[2]}.json`] ??= {})[at] = entry.text;
    });
  }
  return files;
}

/** A locale file or the do-not-translate list names a published file or a text that does not exist. `published`: `[{ fileName, content }]`. */
function checkPublished (published, locales, doNotTranslate) {
  const contents = new Map(published.map(({ fileName, content }) => [fileName, content]));
  for (const [locale, files] of Object.entries(locales)) {
    for (const file of Object.keys(files)) if (!contents.has(file)) throw new Error(`l10n: ${locale}: no published file ${file}`);
  }
  for (const { file, path: at } of doNotTranslate) {
    if (!contents.has(file)) throw new Error(`l10n: do-not-translate: no published file ${file}`);
    let found = false;
    forEachText(contents.get(file), (node, here) => { if (here === at) found = true; });
    if (!found) throw new Error(`l10n: do-not-translate: ${file} has no text ${at}`);
  }
}

/**
 * Two streams a person could not tell apart on a consent screen, in a locale added here: the label shown is a root's own
 * label when it has one, else the one of the stream's only active item, else the stream's own, prefixed with its
 * parent's name (the parent's own label first, else its item's) in that language, else in English
 * (hds-fhir-js `consentLabels` and `duplicateStreamLabels`, whose `check:pack` refuses a pack with duplicates). A stream
 * whose label has no text in the locale is read in English as a whole.
 */
function checkConsentLabels (streams, items, locales) {
  const itemOf = new Map();
  for (const item of Object.values(items)) {
    if (item.deprecated) continue;
    itemOf.set(item.streamId, itemOf.has(item.streamId) ? null : item);
  }
  for (const locale of Object.keys(locales)) {
    const seen = new Map();
    const bare = (stream) => itemOf.get(stream.id)?.label ?? stream.label ?? { en: stream.name };
    const parentName = (stream) => stream.label ?? bare(stream);
    (function visit (list, parent) {
      for (const stream of list) {
        const texts = parent == null && stream.label != null ? stream.label : bare(stream);
        const lang = texts[locale] === undefined ? 'en' : locale;
        const own = itemOf.get(stream.id) == null && stream.label != null && parent != null;
        const up = own ? parentName(parent)[lang] ?? parentName(parent).en : undefined;
        const label = up === undefined ? texts[lang] : `${up} › ${texts[lang]}`;
        const key = label.trim().toLowerCase();
        if (seen.has(key)) throw new Error(`l10n: ${locale}: streams ${seen.get(key)} and ${stream.id} are both "${label}" on a consent screen`);
        seen.set(key, stream.id);
        visit(stream.children ?? [], stream);
      }
    })(streams, undefined);
  }
}

/**
 * A stream whose consent-screen label (that of its only active item, else its own, else its name) has no text in a locale
 * of `definitions/l10n`: that row would read English on a consent screen in that locale (B-2026-11-28-6). Every stream is
 * a row a consent can name, so every stream is checked; the build fails and lists them all. A label held in
 * `doNotTranslate` (a licensed instrument's item) stays English until its official wording is added, so it is not listed.
 */
function checkConsentLabelLocales (streams, items, locales, doNotTranslate = []) {
  const held = new Set(doNotTranslate.map(({ file, path: at }) => `${file} ${at}`));
  const keyOf = new Map();
  for (const [key, item] of Object.entries(items)) {
    if (!item.deprecated) keyOf.set(item.streamId, keyOf.has(item.streamId) ? null : key);
  }
  const missing = [];
  (function visit (list, at) {
    for (const stream of list) {
      const here = `${at}[id=${JSON.stringify(stream.id)}]`;
      const key = at === '' && stream.label != null ? null : keyOf.get(stream.id);
      const texts = (key != null ? items[key].label : stream.label) ?? { en: stream.name };
      const where = key != null ? `items.json ${escape(key)}/label` : `streamsTree.json ${here}/label`;
      const lacking = Object.keys(locales).filter((l) => typeof texts[l] !== 'string' || texts[l].trim() === '');
      if (lacking.length > 0 && !held.has(where)) missing.push(`${stream.id} → ${where} (${lacking.join(', ')})`);
      visit(stream.children ?? [], `${here}/children`);
    }
  })(streams, '');
  if (missing.length > 0) throw new Error(`l10n: streams with no consent label in a locale of definitions/l10n: ${missing.join('; ')}`);
}
