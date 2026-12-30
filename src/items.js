const YAML = require('yaml');
const fs = require('fs');
const path = require('path');
const streamsFilePath = path.join(__dirname, '../definitions/items');

const { eventTypesById } = require('./eventTypes');
const streams = require('./streams');
const { checkItem, RESCALE_FACTORS } = require('./schemas/items');
const { datasourcesById } = require('./datasources');
const fhir = require('./fhir');

const itemsById = {};
const itemsByStreamIdTypeId = {};
// significant figures of a derived `number.plausible` bound (derivePlausible); here, above the load loop that uses it
const PLAUSIBLE_SIG = 4;

// Children the model does not hold, one per relationship, resolved to their root (4.43.0, documentation/CORRECTIONS.md).
const CHILD_ROOTS = [
  { pattern: /^corr-[a-z0-9]{12}$/, root: 'entry-corrections' }
];

module.exports = {
  itemsById,
  itemsByStreamIdTypeId,
  findItemForEvent,
  toBePublished,
  checkItemVsEvenType,
  checkRatioRelativeTo,
  checkPlausibleAuthored,
  derivePlausible,
  checkPlausible,
  roundOutward,
  checkUnitConversions,
  checkLoincRefs,
  checkFhirLoincListed,
  checkRescale,
  checkFhirMapping: fhir.checkFhirMapping,
  fhirScopes: null,
  fhirScopeClasses: fhir.fhirScopeClasses
};

/**
 * Resolve the itemDef matching a given (eventType, streamId) pair using the
 * context-via-substream rule (see Plan 46 §2.1):
 *
 *   1. Try direct match (itemDef.streamId === streamId && itemDef.eventType === eventType).
 *   2. If miss, walk up the stream tree from `streamId`. At each ancestor,
 *      retry the direct match. Closest ancestor wins.
 *   3. Returns `null` when no itemDef in the ancestor chain matches.
 *
 * Multiple matches at the same ancestor are flagged as a definitional
 * ambiguity in data-model and throw — should never happen given itemDefs
 * register on a unique (streamId, eventType) pair.
 */
function findItemForEvent (eventType, streamId) {
  if (eventType == null || streamId == null) return null;
  // A per-relationship child the model does not hold resolves to its root (documentation/CORRECTIONS.md); hds-lib
  // `forEvent` applies the same rule.
  const childRoot = streams.streamsById[streamId] ? null : CHILD_ROOTS.find(({ pattern }) => pattern.test(streamId));
  const chain = streams.streamsById[streamId]
    ? streams.getAncestorsById(streamId)
    : [streamId, ...(childRoot ? streams.getAncestorsById(childRoot.root) : [])];
  for (const ancestorId of chain) {
    const item = itemsByStreamIdTypeId[ancestorId + ':' + eventType];
    if (item) return item;
  }
  return null;
}
// Load all YAML files from the streams directory

for (const file of fs.readdirSync(streamsFilePath)) {
  if (file.endsWith('.yaml')) {
    const filePath = path.join(streamsFilePath, file);
    const fileContent = fs.readFileSync(filePath, 'utf8');
    const itemsContent = YAML.parse(fileContent);
    for (const [key, item] of Object.entries(itemsContent)) {
      addItem(key, item);
    }
  }
}
// FHIR checks that need every item: companions, the one-pair-per-granted-subtree invariant, the scope lock, the scope
// classes and the import match keys. The result is the published SMART scope grant table (pack.fhirScopes); the
// classes (pack.fhirScopeClasses) are published beside it.
module.exports.fhirScopes = fhir.checkFhirScopes(itemsById);

/**
 * label and description must be localized
 * Recursively find all "label" and "description" properties and change them
 * @param {Array<string>} properties
 * @param {Object}
 */
function localizeItem (properties, obj) {
  for (const [key, value] of Object.entries(obj)) {
    if (properties.includes(key)) {
      if (typeof value === 'string') {
        obj[key] = { en: value }; // set to english
      }
    } else {
      // Recurse into objects and arrays — but skip null (typeof null is
      // 'object' so the naive check would crash on Object.entries(null);
      // happens for nullable composite fields like cervix-position options).
      if (value !== null && typeof value === 'object') {
        localizeItem(properties, value);
      }
    }
  }
}

/**
 * Add an item found in a definitial file
 * @param {string} key
 * @param {object} item
 */
function addItem (key, itemSrc) {
  // localize item
  const item = structuredClone(itemSrc);
  localizeItem(['label', 'description'], item);

  // before the schema, so an authoring mistake reads as a sentence, not as a oneOf failure
  checkPlausibleAuthored(key, itemSrc);

  // check schma
  checkItem(item, key);

  // check if streamId and eventType exits
  if (!streams.streamsById[item.streamId]) {
    throw new Error(`Stream with id ${item.streamId} does not exist, cannot add item: ${JSON.stringify(item)}`);
  }

  if (itemsById[key]) {
    throw new Error(`Item with id ${key} already exists, cannot add item: ${JSON.stringify(item)}`);
  }
  // validate datasource reference
  if (item.type === 'datasource-search') {
    if (!item.datasource) {
      throw new Error(`Item "${key}" of type datasource-search must have a "datasource" property`);
    }
    if (!datasourcesById[item.datasource]) {
      throw new Error(`Item "${key}" references unknown datasource "${item.datasource}"`);
    }
  }

  checkRatioRelativeTo(key, itemSrc);

  itemsById[key] = item;

  // an item may have variation of eventTypes (e.g. body-weight)
  const itemEventTypes = [];
  if (item.variations?.eventType) {
    const types = item.variations.eventType.options.map(o => o.value);
    itemEventTypes.push(...types);
    if (item.eventType) {
      throw new Error(`Item with ${key} mixes eventType and variation.eventTypes: ${JSON.stringify(item)}`);
    }
  } else {
    itemEventTypes.push(item.eventType);
  }

  for (const itemEventType of itemEventTypes) {
    const eventType = eventTypesById(itemEventType);
    if (eventType == null) {
      throw new Error(`Event type with id ${itemEventType} does not exist, cannot add item: ${JSON.stringify(item)}`);
    }
    checkItemVsEvenType(key, item, eventType);
    const streamIdTypeId = item.streamId + ':' + itemEventType;
    const existing = itemsByStreamIdTypeId[streamIdTypeId];
    if (existing) {
      // `streamId:eventType` is the storage identity, and this index is what findItemForEvent
      // resolves through — so two *active* items may never share a pair.
      //
      // A deprecated item may, and that is what makes an item-key rename non-breaking: the old
      // key stays as a deprecated alias resolvable via forKey (so consumers pinned to it keep
      // working and migrate on their own schedule), while the active item owns the pair here, so
      // forEvent stays unambiguous. The alias is faithful — same streamId, same eventType, so it
      // produces identical events.
      if (!existing.deprecated && !item.deprecated) {
        throw new Error(`Item with streamIdTypeId ${streamIdTypeId} already exists, cannot add item: ${JSON.stringify(item)}`);
      }
      if (existing.deprecated && item.deprecated) {
        throw new Error(`Two deprecated items share streamIdTypeId ${streamIdTypeId} — findItemForEvent would be ambiguous. Keep at most one deprecated alias per pair: ${JSON.stringify(item)}`);
      }
      // Exactly one is active — it owns the index regardless of load order.
      if (item.deprecated) continue;
    }
    itemsByStreamIdTypeId[streamIdTypeId] = item;
  }

  if (item.unitConversions) checkUnitConversions(key, item.unitConversions, itemEventTypes);
  if (item.number?.plausible) {
    item.number.plausible = derivePlausible(key, item.number.plausible, itemEventTypes, item.unitConversions);
    checkPlausible(key, item, itemEventTypes);
    checkItem(item, key); // the published entries, derived ones included, against the published schema
  }
  checkRescale(key, item, itemEventTypes);
  checkLoincRefs(key, item);
  checkFhirLoincListed(key, item);
  if (item.fhir) fhir.checkFhirMapping(key, item, itemEventTypes);

  // Derived, published field: the denominator for a `ratio/generic` select item.
  // That legacy Pryv type stores an object `{ value, relativeTo }`, so an item's
  // `options[].value` entries are numerators and the stored content is
  // `{ value: <chosen option>, relativeTo: item.ratioRelativeTo }`.
  //
  // Derived rather than authored so the option list stays the single source of truth.
  // Computed here, AFTER checkItemVsEvenType has validated the option list, so the
  // field only ever exists on an item whose scale is known good (non-empty, numeric,
  // non-negative, max > 0). See AGENTS.md "ratio/generic stores an OBJECT" and the
  // [RGEN] tests. (Plan 100, finding F1.)
  if (item.eventType === 'ratio/generic' && item.type === 'select') {
    item.ratioRelativeTo = Math.max(...item.options.map((o) => o.value));
  }
}

/**
 * `ratioRelativeTo` is DERIVED on a `ratio/generic` select (max of option values) and AUTHORED on a
 * `type: number` item on `ratio/generic` (a fixed denominator, INR 1; data-model 3.33.0, plan 114 Q8).
 * Nobody else carries it. Refused rather than silently overwritten on a select: an author who believes
 * they set the denominator would otherwise get no error and no effect. (Plan 100, finding F1.) The
 * number item's value is checked in checkItemVsEvenType.
 */
function checkRatioRelativeTo (key, itemSrc) {
  if (itemSrc.ratioRelativeTo === undefined) return;
  if (itemSrc.type === 'number' && itemSrc.eventType === 'ratio/generic') return;
  throw new Error(`item "${key}" declares "ratioRelativeTo"; only a "number" item on "ratio/generic" authors it (a select derives it from its options: max of option values)`);
}

// `number.plausible` (site-agents#94, documentation/BLOOD-CHEMISTRY.md § Plausible range): physiologically possible
// values per eventType, advisory, inclusive, on the stored scale. Derived bounds keep PLAUSIBLE_SIG significant figures.

/**
 * The authored `number.plausible`: only on a `number` item; every entry names a source for each bound, and none
 * carries `derivedFrom`, which the loader sets on the eventTypes it derives (as `ratioRelativeTo` on a select: an
 * author who believes they set it would otherwise get no error and no effect).
 */
function checkPlausibleAuthored (key, itemSrc) {
  const plausible = itemSrc.number?.plausible;
  if (plausible === undefined) return;
  if (itemSrc.type !== 'number') throw new Error(`item "${key}" declares "number.plausible"; only a "number" item carries it`);
  if (plausible === null || typeof plausible !== 'object' || Object.keys(plausible).length === 0) {
    throw new Error(`item "${key}" number.plausible must name at least one eventType`);
  }
  for (const [eventType, entry] of Object.entries(plausible)) {
    if (entry?.derivedFrom !== undefined) {
      throw new Error(`item "${key}" number.plausible["${eventType}"] declares "derivedFrom"; the loader sets it on the eventTypes it derives through unitConversions. Author the anchor eventType only, with minSource and maxSource`);
    }
    for (const field of ['minSource', 'maxSource']) {
      if (typeof entry?.[field] !== 'string' || entry[field].trim() === '') {
        throw new Error(`item "${key}" number.plausible["${eventType}"] needs "${field}": one citable source per bound`);
      }
    }
  }
}

/**
 * Round `x` to PLAUSIBLE_SIG significant figures, away from the inside of the envelope: `down` for a minimum, `up`
 * for a maximum, so a derived envelope never excludes a value the authored one admits. A product that lands on a
 * 4-figure value up to floating-point noise (5 × 0.02586 = 0.1293) keeps it rather than moving one step out.
 */
function roundOutward (x, direction) {
  if (x === 0 || !Number.isFinite(x)) return x;
  const exp = Math.floor(Math.log10(Math.abs(x))) - (PLAUSIBLE_SIG - 1);
  const scaled = exp >= 0 ? x / 10 ** exp : x * 10 ** -exp;
  const nearest = Math.round(scaled);
  const n = Math.abs(scaled - nearest) <= 1e-9 * Math.abs(scaled)
    ? nearest
    : (direction === 'down' ? Math.floor(scaled) : Math.ceil(scaled));
  return Number((exp >= 0 ? n * 10 ** exp : n / 10 ** -exp).toPrecision(12));
}

/**
 * Complete the authored entries over the item's eventTypes. An eventType not authored is derived from the one
 * authored eventType it has a DIRECT factor with (`unitConversions.factors`, either direction: × factor from `from`
 * to `to`, ÷ factor back), bounds rounded outward; never through a chain, so a derived bound carries one rounding.
 * Hand-authoring is for a pair with no factor: an authored entry with a factor to another authored one is refused,
 * as is an eventType with factors to two. Returns the entries in the item's eventType order; the coverage rules are
 * in checkPlausible.
 */
function derivePlausible (key, authored, itemEventTypes, unitConversions) {
  const factors = unitConversions?.factors || [];
  const factorBetween = (a, b) => {
    const f = factors.find((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));
    if (!f) return null;
    return f.from === a ? (v) => v * f.factor : (v) => v / f.factor;
  };
  const anchors = Object.keys(authored);
  for (const a of anchors) {
    for (const b of anchors) {
      if (a < b && factorBetween(a, b)) {
        throw new Error(`item "${key}" number.plausible authors both "${a}" and "${b}", which have a factor: author one, the loader derives the other`);
      }
    }
  }
  const result = {};
  for (const eventType of itemEventTypes) {
    if (authored[eventType]) {
      result[eventType] = authored[eventType];
      continue;
    }
    const from = anchors.filter((a) => factorBetween(a, eventType));
    if (from.length > 1) {
      throw new Error(`item "${key}" number.plausible: "${eventType}" has a factor to two authored eventTypes (${from.join(', ')}); the derivation would be ambiguous`);
    }
    if (from.length === 0) continue; // uncovered: checkPlausible says so
    const convert = factorBetween(from[0], eventType);
    result[eventType] = {
      min: roundOutward(convert(authored[from[0]].min), 'down'),
      max: roundOutward(convert(authored[from[0]].max), 'up'),
      derivedFrom: from[0]
    };
  }
  // an authored key the item does not offer would be dropped above: keep it, so checkPlausible refuses it
  for (const a of anchors) if (!itemEventTypes.includes(a)) result[a] = authored[a];
  return result;
}

/**
 * The published `number.plausible`: keys are the item's eventTypes, every one covered (an item has an envelope for
 * every unit it offers or for none); min < max; both bounds inside the eventType's own schema bounds and inside the
 * item's `min` / `max` when it declares them.
 */
function checkPlausible (key, item, itemEventTypes) {
  const plausible = item.number.plausible;
  for (const eventType of Object.keys(plausible)) {
    if (!itemEventTypes.includes(eventType)) {
      throw new Error(`item "${key}" number.plausible names "${eventType}", which is not one of the item's eventTypes (${itemEventTypes.join(', ')})`);
    }
  }
  const missing = itemEventTypes.filter((t) => !plausible[t]);
  if (missing.length) {
    throw new Error(`item "${key}" number.plausible covers some eventTypes but not ${missing.join(', ')}: every one or none. Derive it through a direct unitConversions factor, or author it with sources if the pair has none`);
  }
  for (const [eventType, { min, max }] of Object.entries(plausible)) {
    const where = `item "${key}" number.plausible["${eventType}"]`;
    if (!(Number.isFinite(min) && Number.isFinite(max) && min < max)) throw new Error(`${where} needs finite min < max; got min=${min}, max=${max}`);
    const schema = eventTypesById(eventType);
    for (const [bound, value] of [['min', min], ['max', max]]) {
      if (typeof schema.minimum === 'number' && value < schema.minimum) throw new Error(`${where} ${bound} ${value} is below the eventType minimum ${schema.minimum}`);
      if (typeof schema.exclusiveMinimum === 'number' && value <= schema.exclusiveMinimum) throw new Error(`${where} ${bound} ${value} is not above the eventType exclusiveMinimum ${schema.exclusiveMinimum}`);
      if (typeof schema.maximum === 'number' && value > schema.maximum) throw new Error(`${where} ${bound} ${value} is above the eventType maximum ${schema.maximum}`);
      if (typeof schema.exclusiveMaximum === 'number' && value >= schema.exclusiveMaximum) throw new Error(`${where} ${bound} ${value} is not below the eventType exclusiveMaximum ${schema.exclusiveMaximum}`);
      if (typeof item.min === 'number' && value < item.min) throw new Error(`${where} ${bound} ${value} is below the item min ${item.min}`);
      if (typeof item.max === 'number' && value > item.max) throw new Error(`${where} ${bound} ${value} is above the item max ${item.max}`);
    }
  }
}

/**
 * `unitConversions` relates the units an item offers (site-agents#21). The schema checks
 * the shape; this checks what it cannot: both ends of a pair are eventTypes of this item,
 * the ends differ, a factor is a finite number above zero, and a pair (in either order)
 * is declared once only, so a factor and its reverse, or a factor and a "not convertible"
 * marker, can never disagree.
 */
function checkUnitConversions (key, unitConversions, itemEventTypes) {
  const seen = new Set();
  const entries = [
    ...(unitConversions.factors || []).map((e) => ['factors', e]),
    ...(unitConversions.notConvertible || []).map((e) => ['notConvertible', e])
  ];
  for (const [list, { from, to, factor }] of entries) {
    for (const end of [from, to]) {
      if (!itemEventTypes.includes(end)) {
        throw new Error(`item "${key}" unitConversions.${list}: "${end}" is not one of the item's eventTypes (${itemEventTypes.join(', ')})`);
      }
    }
    if (from === to) throw new Error(`item "${key}" unitConversions.${list}: from and to are both "${from}"`);
    if (list === 'factors' && !(Number.isFinite(factor) && factor > 0)) {
      throw new Error(`item "${key}" unitConversions.factors: factor for ${from} → ${to} must be a finite number above 0, got ${factor}`);
    }
    const pair = [from, to].sort().join(' ↔ ');
    if (seen.has(pair)) throw new Error(`item "${key}" unitConversions: the pair ${pair} is declared more than once`);
    seen.add(pair);
  }
}

/**
 * LOINC is per property: mass and moles of one analyte are two codes (site-agents#27, plan 114 Q21, Q22). An item
 * lists them in `references.loinc`, and on an item with unit options every option states the one it stores
 * (`variations.eventType.options[].loinc`, null when LOINC has none for that unit), so an export codes each event
 * and a unit added later never inherits a code for another property. `references.loincMethod` holds codes that
 * decide which item owns a coded result and are never exported. Ownership across items (one owner per code over
 * both lists) is a test, `[LABC-LOINC-1]`.
 */
function checkLoincRefs (key, item) {
  const loinc = item.references?.loinc || [];
  const method = item.references?.loincMethod || [];
  const guard = item.references?.loincGuard || [];
  for (const [name, codes] of [['loinc', loinc], ['loincMethod', method], ['loincGuard', guard]]) {
    if (new Set(codes).size !== codes.length) throw new Error(`item "${key}" references.${name} lists a code twice: ${codes}`);
  }
  const both = method.filter((c) => loinc.includes(c));
  if (both.length) throw new Error(`item "${key}" lists ${both} in both references.loinc and references.loincMethod`);
  // 4.104.0 (B-2026-12-28-4): `loincGuard` lists codes of the same analyte the item does not store (another form, a
  // qualitative assay): owned by no item, never exported, never landing on the item; a coded result under one follows
  // the item's opt-in (BLOOD-CHEMISTRY.md § Results with no item of their own). Only an opt-in item guards codes.
  if (guard.length) {
    if (loinc.length + method.length === 0) throw new Error(`item "${key}" lists references.loincGuard but owns no LOINC code: a guard names other codes of the analyte the item stores`);
    if (item.deprecated) throw new Error(`item "${key}" is deprecated and lists references.loincGuard: only an active item guards codes`);
    const owned = guard.filter((c) => loinc.includes(c) || method.includes(c));
    if (owned.length) throw new Error(`item "${key}" lists ${owned} in references.loincGuard and as a code it owns (loinc, loincMethod)`);
    const optIn = streams.streamsById[item.streamId] != null && streams.getAncestorsById(item.streamId).some((id) => streams.streamsById[id]?.consentOptIn === true);
    if (!optIn) throw new Error(`item "${key}" lists references.loincGuard but its stream "${item.streamId}" is not consentOptIn (nor under one): only an opt-in item guards codes`);
  }
  const options = item.variations?.eventType?.options || [];
  if (options.length === 0) {
    if (item.type === 'number' && loinc.length > 1) {
      throw new Error(`item "${key}" stores one unit but asserts ${loinc.length} LOINC codes (${loinc}): an export could not tell which`);
    }
    return;
  }
  if (loinc.length === 0) {
    const stated = options.filter((o) => o.loinc != null).map((o) => o.value);
    if (stated.length) throw new Error(`item "${key}" options ${stated} declare a loinc but the item asserts none in references.loinc`);
    return;
  }
  for (const o of options) {
    if (o.loinc === undefined) throw new Error(`item "${key}" asserts LOINC, so option "${o.value}" must state the code it stores (options[].loinc, null for none)`);
    if (o.loinc !== null && !loinc.includes(o.loinc)) throw new Error(`item "${key}" option "${o.value}" declares loinc "${o.loinc}", which is not in references.loinc (${loinc})`);
  }
  const unused = loinc.filter((c) => !options.some((o) => o.loinc === c));
  if (unused.length) throw new Error(`item "${key}" asserts LOINC ${unused} but no unit option stores it`);
}

/**
 * The LOINC contract (4.100.0): `fhir.code` and `fhir.value.units` are what an export writes, and `references.loinc`
 * is the list readers search and own codes by, so it lists every LOINC code the block exports (a static code, or each
 * coding of a code from eventType or enum); alsoEmit, component and split codes are outside it. Exempt: a `fixed-coded`
 * block, whose code is the question many items share (75325-1 Symptom, 73985-4 Exercise activity), never an import
 * key, the item being named by its value coding; and every deprecated item (test `[LOINC-CT-3]` holds that some
 * active item lists each code it exports).
 */
function checkFhirLoincListed (key, item) {
  const f = item.fhir;
  if (f?.code == null || f.value?.kind === 'fixed-coded' || item.deprecated) return;
  const codings = f.code.from == null
    ? [f.code]
    : (f.code.from === 'eventType' || f.code.from === 'enum') ? Object.values(f.code.codings || {}) : [];
  const loinc = item.references?.loinc || [];
  const missing = [...new Set(codings.filter((c) => c.system === 'http://loinc.org' && !loinc.includes(c.code)).map((c) => c.code))];
  if (missing.length) {
    throw new Error(`item "${key}" exports LOINC ${missing.join(', ')} in fhir.code but does not list it in references.loinc: the list must hold every exported LOINC code`);
  }
}

// A UCUM code read as `10^n <dimension>` (fhir.ucumUnitKey), or null when it is not one the importer reads so.
function parsedUcum (unit) {
  const m = typeof unit === 'string' ? /^10\^(-?\d+) (.*)$/.exec(fhir.ucumUnitKey(unit)) : null;
  return m ? { n: Number(m[1]), dimension: m[2] } : null;
}

/**
 * The unit each eventType of an item stores, read as `10^n <dimension>`, from its FHIR value block: a `quantity` unit
 * as read; a `scaled-quantity` `{ unit, factor }` (stored × factor = rendered) as its rendered unit's reading shifted
 * by k when factor is 10^k (k an integer, 0 included: `cm` × 100 stores `10^0 m/`), else null (`[in_i]` × 12 has no
 * power-of-ten reading). `display` is how a message names it. Null for any other kind.
 */
function storedReadings (fhirValue) {
  const kind = fhirValue?.kind;
  if (kind === 'quantity') {
    return Object.fromEntries(Object.entries(fhirValue.units || {}).map(([t, u]) => [t, { reading: parsedUcum(u), display: `"${u}"` }]));
  }
  if (kind !== 'scaled-quantity') return null;
  return Object.fromEntries(Object.entries(fhirValue.units || {}).map(([t, { unit, factor }]) => {
    const k = Math.round(Math.log10(factor));
    const p = parsedUcum(unit);
    const reading = p != null && factor === Number('1e' + k) ? { n: p.n + k, dimension: p.dimension } : null;
    return [t, { reading, display: `"${unit}" × ${factor}` }];
  }));
}

/**
 * `number.rescale` (4.100.0, D28; documentation/BLOOD-CHEMISTRY.md § Units, "Store as printed"): the allow-list of exact
 * power-of-ten rescales of a printed unit into one of the item's units. Only on a `number` item exported as a
 * `quantity` or (4.107.0) a `scaled-quantity`, whose `fhir.value.units` give the unit each eventType stores
 * (`storedReadings`), which the factor is checked against. `from` is a UCUM code (printable ASCII, no space), named
 * once by its reading (4.101.0: `ng/mL` and `ug/L`, or `g/L` and `g/l`, are one printed unit, as a writer matches a
 * print by reading it); `to` is one of the item's eventTypes; `factor` is one of RESCALE_FACTORS (10^k, k a non-zero
 * integer, |k| ≤ 9), so ×60 (time) or a drinks-to-grams figure can never qualify. And it is the right one: `from` and
 * the unit `to` stores both read as `10^n <dimension>` (fhir.ucumUnitKey), of one dimension, and factor is
 * 10^(n_from − n_to). A `from` that reads as a unit the item stores is refused: its value goes on its own option. On a
 * `scaled-quantity` item the rendered unit is not a stored one (body-height renders `cm`, stores `m`), so `cm` is a
 * rescale and `m` is refused; a `to` whose stored unit has no power-of-ten reading (`[in_i]` × 12) is refused. A
 * value rescaled so keeps its printed value and unit in `clientData.hdsRescaledFrom` (4.101.0, PROVENANCE.md).
 */
function checkRescale (key, item, itemEventTypes) {
  const rescale = item.number?.rescale;
  if (rescale === undefined) return;
  if (item.type !== 'number') throw new Error(`item "${key}" declares "number.rescale"; only a "number" item carries it`);
  if (!Array.isArray(rescale) || rescale.length === 0) throw new Error(`item "${key}" number.rescale must list at least one rescale`);
  const units = storedReadings(item.fhir?.value);
  if (units == null) throw new Error(`item "${key}" number.rescale needs an item exported as a quantity or a scaled-quantity (fhir.value.kind): the factor is checked against the unit each eventType stores`);
  const exported = Object.values(units).map((u) => u.reading).filter((p) => p != null);
  const seen = new Set();
  for (const { from, to, factor } of rescale) {
    const where = `item "${key}" number.rescale from "${from}"`;
    if (typeof from !== 'string' || !/^[!-~]{1,64}$/.test(from)) throw new Error(`${where}: "from" must be a UCUM code (printable ASCII, no space)`);
    if (!itemEventTypes.includes(to)) throw new Error(`${where}: "to" must be one of the item's eventTypes (${itemEventTypes.join(', ')}), got "${to}"`);
    if (!RESCALE_FACTORS.includes(factor)) {
      throw new Error(`${where}: factor must be an exact power of ten 10^k with k a non-zero integer, |k| ≤ 9, got ${factor}`);
    }
    const p = parsedUcum(from);
    const target = units[to]?.reading ?? null;
    const shown = units[to]?.display ?? 'no unit';
    if (p == null) throw new Error(`${where}: the unit does not read as a power of ten of g, L, mol, eq, U, [IU] or m, so no factor can be checked`);
    // listed once by its reading (only a unit that parses has one: an unparsed code reads "as written")
    const reading = fhir.ucumUnitKey(from);
    if (seen.has(reading)) throw new Error(`${where}: the printed unit is listed twice (as written or as read: ${reading})`);
    seen.add(reading);
    if (target == null) throw new Error(`${where}: "${to}" exports ${shown}, so the unit it stores does not read as a power of ten of g, L, mol, eq, U, [IU] or m`);
    if (exported.some((e) => e.n === p.n && e.dimension === p.dimension)) {
      throw new Error(`${where}: the unit reads as one the item stores; a value printed in it is stored on its own option, never rescaled`);
    }
    if (p.dimension !== target.dimension) throw new Error(`${where}: not the dimension of the unit "${to}" stores (${p.dimension} vs ${target.dimension})`);
    const expected = Number('1e' + (p.n - target.n));
    if (factor !== expected) throw new Error(`${where}: wrong factor to "${to}" (exports ${shown}): expected ${expected}, got ${factor}`);
  }
}

function toBePublished () {
  return [{
    title: 'Items dictionnary',
    path: './',
    filename: 'items.json',
    type: 'json',
    content: itemsById,
    includeInPack: 'items'
  }, ...fhir.toBePublished(module.exports.fhirScopes, module.exports.fhirScopeClasses)];
}

function checkItemVsEvenType (key, item, eventType) {
  // `system` items are not user input: a machine writes a whole object (e.g. a
  // connector's status, `sync-status/connector-v1`). There are no options or fields
  // to reconcile, so the one rule is that the content is an object. Checked first so
  // no scalar branch below can claim it. (site-agents#19)
  if (item.type === 'system') {
    if (eventType.type !== 'object') {
      throw new Error(`as item "${key}" is of type "system" the matching eventType must be an "object": ` + JSON.stringify({ item, eventType }));
    }
    return true;
  }
  // `attachments` items are documents: the files are Pryv attachments, so the eventType must
  // say so. Content, when the eventType has any, is the document's metadata (`file/xds-v1`).
  if (item.type === 'attachments') {
    if (eventType.attachmentRequired !== true) {
      throw new Error(`as item "${key}" is of type "attachments" the matching eventType must declare "attachmentRequired: true": ` + JSON.stringify({ item, eventType }));
    }
    return true;
  }
  // `imported` items hold an object an importer wrote from a coded source (`lab-result/coded-v1`,
  // `immunization/coded-v1`);
  // nothing is entered field by field, so the one rule is that the content is an object.
  if (item.type === 'imported') {
    if (eventType.type !== 'object') {
      throw new Error(`as item "${key}" is of type "imported" the matching eventType must be an "object": ` + JSON.stringify({ item, eventType }));
    }
    return true;
  }
  // `multi-select` stores an array of chosen option values, so the matching eventType
  // must be an array whose `items.enum` covers every option (the `select` check below,
  // one level down). Checked before the scalar branches: an array eventType would
  // otherwise fall through to the catch-all throw.
  if (item.type === 'multi-select') {
    if (eventType.type !== 'array') {
      throw new Error(`as item "${key}" is of type "multi-select" the matching eventType must be an "array": ` + JSON.stringify({ item, eventType }));
    }
    if (!Array.isArray(eventType.items?.enum)) {
      throw new Error(`for item "${key}", as a "multi-select", the matching eventType must declare "items.enum": ` + JSON.stringify(eventType));
    }
    for (const option of item.options) {
      if (typeof option.value !== 'string') {
        throw new Error(`as item "${key}" is of type "multi-select" all option values must be strings, check the following option: ` + JSON.stringify(option));
      }
      if (!eventType.items.enum.includes(option.value)) {
        throw new Error(`for item "${key}" the value "${option.value}" cannot be found in the eventType "items.enum": ` + JSON.stringify(eventType));
      }
    }
    return true;
  }
  if (eventType.type === 'string') {
    if (item.type === 'select') { // check that all options value are string
      if (!Array.isArray(eventType.enum)) throw new Error(`for item "${key}", as a "select" of type "string", matching eventType must have an "enum" property: ` + JSON.stringify({ item, eventType }));
      for (const option of item.options) {
        if (typeof option.value !== 'string') throw new Error(`as item "${key}" is of type "select" and matching event type is "string" all options value must be string check the following option: ` + JSON.stringify(option));
        const found = eventType.enum.find((v) => (v === option.value));
        if (!found) throw new Error(`for item "${key}" the value "${option.value}" cannot be found it evenType enum": ` + JSON.stringify(eventType));
      }
      return true;
    }
    if (item.type === 'text') return true;
    if (item.type === 'date') {
      if (item.eventType === 'date/iso-8601') return true;
    }
  }
  if (item.eventType === 'ratio/generic') {
    if (item.type === 'select') {
      // `ratio/generic` is a LEGACY Pryv type and its schema is an object:
      //   { value: number, relativeTo: number }   (both required)
      // A `select` item declares scalar option values, so the stored content is NOT
      // the option value itself, but that value over a denominator. The convention
      // is `relativeTo = max(option values)`, and until 2026-09-22 it lived only in
      // hds-forms-js (src/schema/eventData.ts), not here. Consumers therefore either
      // re-derived it or hardcoded it, and a bridge that hardcoded would silently
      // diverge from a renderer that derived the moment an option was added.
      // (Plan 100, finding F1.) The model now states and validates it, and publishes
      // it as `ratioRelativeTo` so nobody has to guess.
      if (!Array.isArray(item.options) || item.options.length === 0) {
        throw new Error(`item "${key}" is a "select" on "ratio/generic" and must declare at least one option`);
      }
      for (const option of item.options) {
        if (typeof option.value !== 'number') throw new Error(`as item "${key}" is of type "select" and matching event type is "ratio/generic" all options value must be numbers check the following option: ` + JSON.stringify(option));
        if (option.value < 0) throw new Error(`item "${key}" uses "ratio/generic"; option values are numerators over max(option values) and cannot be negative: ` + JSON.stringify(option));
      }
      const denominator = Math.max(...item.options.map((o) => o.value));
      if (!Number.isFinite(denominator) || !(denominator > 0)) {
        throw new Error(`item "${key}" uses "ratio/generic" but its largest option value is ${denominator}; the denominator would make every stored ratio undefined`);
      }
      return true;
    }
    // A `number` item has no options to derive the denominator from: it authors it (INR: 1), the typed
    // value is the numerator, stored `{ value, relativeTo: item.ratioRelativeTo }`. Only on `eventType`:
    // a variation item has none and fails the plain `number` branch below (the eventType is an object).
    if (item.type === 'number') {
      if (!(typeof item.ratioRelativeTo === 'number' && Number.isFinite(item.ratioRelativeTo) && item.ratioRelativeTo > 0)) {
        throw new Error(`item "${key}" is a "number" on "ratio/generic" and must declare "ratioRelativeTo" > 0, the fixed denominator`);
      }
      return true;
    }
  }
  if (item.eventType === 'ratio/proportion') {
    if (item.type === 'select') {
      for (const option of item.options) {
        if (typeof option.value !== 'number') throw new Error(`as item "${key}" is of type "select" and matching event type is "ratio/proportion" all options value must be numbers check the following option: ` + JSON.stringify(option));
        if (option.value < 0 || option.value > 1) throw new Error(`as item "${key}" uses "ratio/proportion" all options must be in [0, 1] check the following option: ` + JSON.stringify(option));
      }
      return true;
    }
    if (item.type === 'number') return true;
  }
  if (item.type === 'select') {
    // A `select` over a plain numeric eventType. The two ratio/* types above are special
    // cases of this (their bounds are implicit in the type); everything else validates its
    // options against the eventType's own `minimum` / `maximum`.
    //
    // Until 3.12.0 there was no such branch, so a numeric select fell through to the
    // catch-all throw below and the only way to offer named numeric answers was a bare
    // `type: number` input. That left `fertility-test-opk` and `fertility-test-pregnancy`
    // as free number boxes on a -1/0/1 scale whose eventType publishes no labels, so
    // nothing user-facing said what to enter. (B-2026-09-23-3.)
    if (eventType.type !== 'number') throw new Error(`as item "${key}" is of type "select" the matching eventType must be a "number" or a "string": ` + JSON.stringify({ item, eventType }));
    if (!Array.isArray(item.options) || item.options.length === 0) {
      throw new Error(`item "${key}" is a "select" and must declare at least one option`);
    }
    for (const option of item.options) {
      if (typeof option.value !== 'number') {
        throw new Error(`as item "${key}" is of type "select" on a numeric eventType all option values must be numbers, check the following option: ` + JSON.stringify(option));
      }
      if (typeof eventType.minimum === 'number' && option.value < eventType.minimum) {
        throw new Error(`item "${key}" option value ${option.value} is below the eventType minimum ${eventType.minimum}: ` + JSON.stringify(option));
      }
      if (typeof eventType.maximum === 'number' && option.value > eventType.maximum) {
        throw new Error(`item "${key}" option value ${option.value} is above the eventType maximum ${eventType.maximum}: ` + JSON.stringify(option));
      }
    }
    return true;
  }
  if (item.type === 'number') {
    if (eventType.type !== 'number') throw new Error(`as item "${key}" is of type "number" matching eventtype should be a "number" ` + JSON.stringify({ item, eventType }));
    return true;
  }
  if (item.type === 'slider') {
    if (eventType.type !== 'number') throw new Error(`as item "${key}" is of type "slider" matching eventtype should be a "number" ` + JSON.stringify({ item, eventType }));
    if (typeof item.min !== 'number' || typeof item.max !== 'number' || item.min >= item.max) {
      throw new Error(`item "${key}" of type "slider" must declare min < max; got min=${item.min}, max=${item.max}`);
    }
    return true;
  }
  if (item.type === 'checkbox') {
    if (item.eventType === 'activity/plain') return true;
  }
  if (item.type === 'composite') {
    return checkCompositeVsObjectType(key, item.composite, eventType, '');
  }
  if (item.type === 'datasource-search') {
    return true;
  }
  if (item.type === 'picture') {
    return true;
  }
  if (item.type === 'convertible' || item['converter-engine']) {
    // Items with a converter engine — validation is done by the engine, not by eventType matching
    return true;
  }
  throw new Error(`There is no check available for the matching of item content end eventType for ${JSON.stringify({ item, eventType }, null, 2)}`);
}

/**
 * Validate that a `composite` item's fields map onto the matching eventType's
 * object schema (B-2026-06-12-1). Recurses into nested composite groups so a
 * composite field of type `composite` matches an `object` property of the
 * eventType (e.g. medication/basic's `intake` sub-object).
 *
 * The composite may declare a SUBSET of the eventType's properties (an eventType
 * can carry extra properties no item field maps to — e.g. procedure/basic's
 * `findings`). But every composite field MUST have a matching eventType property
 * of a compatible type — this is what catches content that drifts from the model.
 *
 * @param {string} key item key (for error messages)
 * @param {object} composite the item's `composite` block
 * @param {object} objectType the eventType (or nested property) schema; must be an object
 * @param {string} pathPrefix dotted path to the current level (for error messages)
 */
function checkCompositeVsObjectType (key, composite, objectType, pathPrefix) {
  if (objectType.type !== 'object' || objectType.properties == null) {
    throw new Error(`for composite item "${key}", the matching eventType${pathPrefix ? ` path "${pathPrefix}"` : ''} must be an object with properties: ` + JSON.stringify(objectType));
  }
  for (const [field, fieldDef] of Object.entries(composite)) {
    const fieldPath = pathPrefix ? `${pathPrefix}.${field}` : field;
    const propType = objectType.properties[field];
    if (propType == null) {
      throw new Error(`for composite item "${key}", field "${fieldPath}" has no matching property in the eventType: ` + JSON.stringify(objectType.properties));
    }
    checkCompositeFieldVsPropType(key, fieldPath, fieldDef, propType);
  }
  return true;
}

/**
 * Validate a single composite field against its matching eventType property.
 */
function checkCompositeFieldVsPropType (key, fieldPath, fieldDef, propType) {
  if (fieldDef.datasource != null && fieldDef.type !== 'datasource-search') throw new Error(`composite item "${key}" field "${fieldPath}" names a "datasource" but is "${fieldDef.type}", not "datasource-search"`);
  switch (fieldDef.type) {
    case 'text':
    case 'date':
      if (propType.type !== 'string') throw new Error(`composite item "${key}" field "${fieldPath}" is "${fieldDef.type}" but the eventType property is "${propType.type}" (expected "string")`);
      return;
    case 'number':
    case 'slider':
      if (propType.type !== 'number') throw new Error(`composite item "${key}" field "${fieldPath}" is "${fieldDef.type}" but the eventType property is "${propType.type}" (expected "number")`);
      return;
    case 'checkbox':
      if (propType.type !== 'boolean') throw new Error(`composite item "${key}" field "${fieldPath}" is "checkbox" but the eventType property is "${propType.type}" (expected "boolean")`);
      return;
    case 'select': {
      const allString = fieldDef.options.every(o => typeof o.value === 'string');
      const allNumber = fieldDef.options.every(o => typeof o.value === 'number');
      if (allString) {
        if (propType.type !== 'string') throw new Error(`composite item "${key}" field "${fieldPath}" is a string "select" but the eventType property is "${propType.type}" (expected "string")`);
        if (Array.isArray(propType.enum)) {
          for (const option of fieldDef.options) {
            if (!propType.enum.includes(option.value)) throw new Error(`composite item "${key}" field "${fieldPath}" select value "${option.value}" is not in the eventType enum: ` + JSON.stringify(propType.enum));
          }
        }
      } else if (allNumber) {
        if (propType.type !== 'number') throw new Error(`composite item "${key}" field "${fieldPath}" is a numeric "select" but the eventType property is "${propType.type}" (expected "number")`);
      } else {
        throw new Error(`composite item "${key}" field "${fieldPath}" select options must be all-string or all-number`);
      }
      return;
    }
    case 'composite':
      checkCompositeVsObjectType(key, fieldDef.composite, propType, fieldPath);
      return;
    case 'multi-select': {
      // An array of chosen option values, as a `multi-select` item stores (checkItemVsEvenType).
      if (propType.type !== 'array' || !Array.isArray(propType.items?.enum)) throw new Error(`composite item "${key}" field "${fieldPath}" is "multi-select" but the eventType property is not an array with "items.enum"`);
      if (!Array.isArray(fieldDef.options) || fieldDef.options.length === 0) throw new Error(`composite item "${key}" field "${fieldPath}" is "multi-select" and must declare at least one option`);
      for (const option of fieldDef.options) {
        if (typeof option.value !== 'string') throw new Error(`composite item "${key}" field "${fieldPath}" is "multi-select" and all option values must be strings, check the following option: ` + JSON.stringify(option));
        if (!propType.items.enum.includes(option.value)) throw new Error(`composite item "${key}" field "${fieldPath}" multi-select value "${option.value}" is not in the eventType "items.enum": ` + JSON.stringify(propType.items.enum));
      }
      return;
    }
    case 'datasource-search':
      if (propType.type !== 'object') throw new Error(`composite item "${key}" field "${fieldPath}" is "datasource-search" but the eventType property is "${propType.type}" (expected "object")`);
      if (fieldDef.options != null) throw new Error(`composite item "${key}" field "${fieldPath}" is "datasource-search" and takes no "options" (its values come from the datasource)`);
      if (!datasourcesById[fieldDef.datasource]) throw new Error(`composite item "${key}" field "${fieldPath}" is "datasource-search" and must name a known "datasource" (got "${fieldDef.datasource}")`);
      return;
    default:
      throw new Error(`composite item "${key}" field "${fieldPath}" has unsupported type "${fieldDef.type}" for composite↔eventType validation`);
  }
}
