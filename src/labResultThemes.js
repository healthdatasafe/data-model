const YAML = require('yaml');
const fs = require('fs');
const path = require('path');

const { checkLabResultThemesShape } = require('./schemas/labResultThemes');
const { streamsById } = require('./streams');
const { itemsById } = require('./items');

// Which coded stream a lab result with no item of its own goes to (4.91.0, site-agents#79; documentation/
// BLOOD-CHEMISTRY.md § Which coded stream). A theme (infection, immunity, drugs) is a consent unit of its own, so the
// table is part of the model and never a writer's own: one theme per code, for every writer.

const LAB_RESULT_CODED = 'lab-result/coded-v1';
const LOINC = 'http://loinc.org';
const LOCK_FILE_PATH = path.join(__dirname, '../definitions/labResultThemes.lock.json');

const labResultThemes = loadLabResultThemes(path.join(__dirname, '../definitions/labResultThemes.yaml'));

module.exports = {
  labResultThemes,
  checkLabResultThemes,
  checkLabResultThemesLock,
  codedStreamFor,
  loincCheckDigitOk,
  readLock,
  mergeLock,
  LOCK_FILE_PATH,
  toBePublished
};

function loadLabResultThemes (file) {
  const table = JSON.parse(JSON.stringify(YAML.parse(fs.readFileSync(file, 'utf8'))));
  checkLabResultThemes(table);
  checkLabResultThemesLock(table);
  return table;
}

/** True when the last digit of a LOINC code is its check digit (Luhn, mod 10). */
function loincCheckDigitOk (code) {
  const m = /^(\d+)-(\d)$/.exec(code);
  if (m == null) return false;
  let sum = 0;
  m[1].split('').map(Number).reverse().forEach((d, i) => {
    if (i % 2 === 0) { const x = d * 2; sum += x > 9 ? x - 9 : x; } else sum += d;
  });
  return (10 - (sum % 10)) % 10 === Number(m[2]);
}

/**
 * The stream the table gives a coded result. `codedStream` is the coded stream of the result's specimen (the residual
 * one: `body-blood-coded`, `body-urine-coded`, …), as a writer chose it before the themes existed. The answer is the
 * stream of the code's theme beside it, else `codedStream` itself (a code the table does not list, or a theme with no
 * stream for that specimen). It answers for the table only: a code that is not listed, and a result with no LOINC
 * code (`loincCode` null), take their theme from the rule of BLOOD-CHEMISTRY.md § Which coded stream (LOINC class
 * MICRO, ABXBACT and their panels: infection; DRUG/TOX, its panel and DRUGDOSE: drugs; any other class: infection
 * when the component names an infectious agent; never immunity), which a writer applies before it calls this.
 * Throws on a stream that is not a residual coded stream.
 */
function codedStreamFor (codedStream, loincCode, table = labResultThemes) {
  if (!Object.hasOwn(table.streams, codedStream)) throw new Error(`Lab result themes: "${codedStream}" is not a specimen's coded stream`);
  const byTheme = table.streams[codedStream];
  const theme = loincCode != null && Object.hasOwn(table.codes, loincCode) ? table.codes[loincCode] : undefined;
  return (theme != null && Object.hasOwn(byTheme, theme) && byTheme[theme]) || codedStream;
}

/** Every LOINC code an item answers for: its references, the codings it also matches on import, its unit options. */
function ownedLoincCodes (items) {
  const owned = new Map();
  for (const [itemKey, item] of Object.entries(items)) {
    // a guarded code (4.104.0) is owned by no item, but it follows the item's opt-in: never a theme code either
    const codes = [...(item.references?.loinc ?? []), ...(item.references?.loincMethod ?? []), ...(item.references?.loincGuard ?? [])];
    // alsoMatch is a list of codings, or (fixed-coded components) a map of option → codings
    const also = [item.fhir?.alsoMatch ?? []].flat(Infinity).flatMap((x) => (x != null && x.system == null ? Object.values(x).flat(Infinity) : [x]));
    for (const coding of also) if (coding?.system === LOINC && coding.code != null) codes.push(coding.code);
    for (const option of item.variations?.eventType?.options ?? []) if (option?.loinc != null) codes.push(option.loinc);
    for (const c of codes) if (!owned.has(c)) owned.set(c, itemKey);
  }
  return owned;
}

/**
 * What the schema cannot check. Every stream named (a key of `streams`, or a theme stream under it) is the stream of
 * one active `imported` item on `lab-result/coded-v1`, named once, and every such item's stream is named (a coded
 * stream added later cannot be forgotten). A theme stream is a sibling of its residual stream: a grant on one never
 * reaches the other. The streams of one theme are all `consentOptIn` or none is. A code has a valid check digit, a
 * declared theme, and no item owns it (`references.loinc`, `references.loincMethod`, `fhir.alsoMatch`, a unit
 * option's `loinc`: a result an item owns goes to the item, never to a coded stream). A closed theme lists at least
 * one code, and every theme has a stream beside at least one residual stream.
 */
function checkLabResultThemes (table, items = itemsById, streams = streamsById) {
  checkLabResultThemesShape(table);
  const fail = (msg) => { throw new Error(`Lab result themes: ${msg}`); };
  const codedStreams = new Set(Object.values(items)
    .filter((i) => i.type === 'imported' && i.eventType === LAB_RESULT_CODED && i.deprecated !== true)
    .map((i) => i.streamId));
  const seen = new Map();
  const optInOf = new Map();
  const name = (streamId, as) => {
    if (streams[streamId] == null) fail(`"${streamId}" (${as}) is no stream`);
    if (!codedStreams.has(streamId)) fail(`"${streamId}" (${as}) is not the stream of an imported ${LAB_RESULT_CODED} item`);
    if (seen.has(streamId)) fail(`stream "${streamId}" is named twice: as ${seen.get(streamId)} and as ${as}`);
    seen.set(streamId, as);
  };
  for (const [residual, byTheme] of Object.entries(table.streams)) {
    name(residual, 'a residual stream');
    for (const [theme, streamId] of Object.entries(byTheme)) {
      if (!Object.hasOwn(table.themes, theme)) fail(`stream "${residual}": "${theme}" is no theme`);
      name(streamId, `the ${theme} stream of "${residual}"`);
      if (streams[streamId].parentId !== streams[residual].parentId) fail(`"${streamId}" is not a sibling of "${residual}"`);
      const optIn = streams[streamId].consentOptIn === true;
      if (optInOf.has(theme) && optInOf.get(theme) !== optIn) fail(`the ${theme} streams do not agree on consentOptIn ("${streamId}")`);
      optInOf.set(theme, optIn);
    }
  }
  for (const streamId of codedStreams) {
    if (!seen.has(streamId)) fail(`the coded stream "${streamId}" is not named`);
  }
  const owned = ownedLoincCodes(items);
  const codesOf = {};
  for (const [code, theme] of Object.entries(table.codes)) {
    if (!loincCheckDigitOk(code)) fail(`code ${code}: the check digit is wrong`);
    if (!Object.hasOwn(table.themes, theme)) fail(`code ${code}: "${theme}" is no theme`);
    if (owned.has(code)) fail(`code ${code} is owned by the item "${owned.get(code)}": its results go to the item`);
    (codesOf[theme] ??= []).push(code);
  }
  for (const [theme, def] of Object.entries(table.themes)) {
    if (!optInOf.has(theme)) fail(`theme "${theme}" has no stream`);
    if (def.closed && (codesOf[theme] ?? []).length === 0) fail(`the closed theme "${theme}" lists no code`);
  }
}

/** The published assignments (definitions/labResultThemes.lock.json): themes, theme streams and codes, as released. */
function readLock () {
  if (!fs.existsSync(LOCK_FILE_PATH)) throw new Error('Lab result themes: definitions/labResultThemes.lock.json is missing');
  return JSON.parse(fs.readFileSync(LOCK_FILE_PATH, 'utf8'));
}

/** The lock with what the table adds. It never rewrites an entry: what is locked stays as it was locked. */
function mergeLock (lock, table) {
  const out = { themes: { ...lock.themes }, streams: {}, codes: { ...lock.codes } };
  for (const [theme, def] of Object.entries(table.themes)) if (!Object.hasOwn(out.themes, theme)) out.themes[theme] = { closed: def.closed };
  for (const [residual, byTheme] of Object.entries(lock.streams)) out.streams[residual] = { ...byTheme };
  for (const [residual, byTheme] of Object.entries(table.streams)) {
    out.streams[residual] ??= {};
    for (const [theme, streamId] of Object.entries(byTheme)) if (!Object.hasOwn(out.streams[residual], theme)) out.streams[residual][theme] = streamId;
  }
  for (const [code, theme] of Object.entries(table.codes)) if (!Object.hasOwn(out.codes, code)) out.codes[code] = theme;
  return out;
}

/**
 * Append-only: what a release published never changes. A locked theme is still declared, with the same `closed`; a
 * locked residual stream still names each of its theme streams; a locked code still has its theme. A code never
 * moves from one consent unit to another, and is never dropped back to the residual stream.
 */
function checkLabResultThemesLock (table, lock = readLock()) {
  const fail = (msg) => { throw new Error(`Lab result themes: ${msg} (definitions/labResultThemes.lock.json)`); };
  for (const [theme, def] of Object.entries(lock.themes)) {
    if (!Object.hasOwn(table.themes, theme)) fail(`the published theme "${theme}" is removed`);
    if (table.themes[theme].closed !== def.closed) fail(`the published theme "${theme}" changes its closed flag`);
  }
  for (const [residual, byTheme] of Object.entries(lock.streams)) {
    if (!Object.hasOwn(table.streams, residual)) fail(`the published coded stream "${residual}" is removed`);
    for (const [theme, streamId] of Object.entries(byTheme)) {
      if (table.streams[residual][theme] !== streamId) fail(`the published ${theme} stream of "${residual}" ("${streamId}") is removed or replaced`);
    }
  }
  for (const [code, theme] of Object.entries(lock.codes)) {
    if (!Object.hasOwn(table.codes, code)) fail(`the published code ${code} (${theme}) is removed`);
    if (table.codes[code] !== theme) fail(`the published code ${code} changes theme: ${theme} → ${table.codes[code]}`);
  }
}

function toBePublished () {
  return [{
    title: 'Lab result themes',
    path: './',
    filename: 'labResultThemes.json',
    type: 'json',
    content: labResultThemes,
    includeInPack: 'labResultThemes'
  }];
}
