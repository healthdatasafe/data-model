const assert = require('assert');

// 4.100.0: hemoglobin in mmol/L (DM-4), the power-of-ten rescale allow-list `number.rescale` (D28) and the LOINC
// contract (every LOINC code `fhir.code` exports is listed in `references.loinc`). Rules in
// documentation/BLOOD-CHEMISTRY.md § Units ("Store as printed") and § Codes.

const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const AjvDraft04 = require('ajv-draft-04');
const { itemsById, checkRescale, checkFhirLoincListed } = require('../src/items');
const { checkItem, toBePublished } = require('../src/schemas/items');
const { ucumUnitKey } = require('../src/fhir');
const { eventTypesById } = require('../src/eventTypes');
const keys = require('../src/schemas/clientDataKeys');
const rescaleVectors = require('../src/rescaleVectors');

const C = (u) => 'concentration/' + u;
const LOINC = 'http://loinc.org';

// A minimal valid number item with two units, for the schema and loader refusals.
const numberItem = (rescale) => ({
  version: 'v1',
  label: { en: 'x' },
  description: { en: 'x' },
  streamId: 'x',
  type: 'number',
  repeatable: 'any',
  variations: { eventType: { options: [{ value: C('g-dl'), label: { en: 'g/dL' } }, { value: C('g-l'), label: { en: 'g/L' } }] } },
  number: { rescale }
});
// The same with the units it exports, which the loader reads (a unit the item offers is never rescaled).
const withUnits = (rescale) => ({ ...numberItem(rescale), fhir: { value: { kind: 'quantity', units: { [C('g-dl')]: 'g/dL', [C('g-l')]: 'g/L' } } } });
const TYPES = [C('g-dl'), C('g-l')];
// 1 dg/L = 0.1 g/L
const OK = { from: 'dg/L', to: C('g-l'), factor: 0.1 };

// The unit an eventType of an item stores, as read (4.107.0): a quantity unit as read; a scaled-quantity
// `{ unit, factor }` (stored × factor = rendered) as its rendered unit's reading shifted by k when factor is 10^k
// (body-height `cm` × 100 stores `10^0 m/`), else null (`[in_i]` × 12). A reference, independent of the loader's.
function storedKey (item, t) {
  const v = item.fhir.value;
  if (v.kind === 'quantity') return ucumUnitKey(v.units[t]);
  const { unit, factor } = v.units[t];
  const m = /^10\^(-?\d+) (.*)$/.exec(ucumUnitKey(unit));
  const k = Math.log10(factor);
  return m && Number.isInteger(k) ? `10^${Number(m[1]) + k} ${m[2]}` : null;
}

describe('[HB-MMOL] hemoglobin in mmol/L (4.100.0, DM-4)', () => {
  const hb = itemsById['body-blood-cbc-hemoglobin'];

  it('[HB-MMOL-1] mmol/L is the third option, stored as printed, with its own LOINC code', () => {
    assert.deepStrictEqual(hb.variations.eventType.options.map((o) => [o.value, o.loinc]),
      [[C('g-dl'), '718-7'], [C('g-l'), '718-7'], [C('mmol-l'), '59260-0']]);
    assert.deepStrictEqual(hb.references.loinc, ['718-7', '59260-0']);
  });

  it('[HB-MMOL-2] mmol/L is never converted to or from a mass unit, with a reason; g/dL ↔ g/L keeps its factor', () => {
    assert.deepStrictEqual(hb.unitConversions.notConvertible.map((p) => [p.from, p.to]),
      [[C('g-dl'), C('mmol-l')], [C('g-l'), C('mmol-l')]]);
    for (const p of hb.unitConversions.notConvertible) assert.match(p.reason, /monomer.*tetramer/);
    assert.deepStrictEqual(hb.unitConversions.factors.map((f) => [f.from, f.to, f.factor]), [[C('g-dl'), C('g-l'), 10]]);
  });

  it('[HB-MMOL-3] the fhir block codes each unit with its option code and exports mmol/L in UCUM', () => {
    assert.strictEqual(hb.fhir.code.from, 'eventType');
    for (const { value, loinc } of hb.variations.eventType.options) {
      assert.strictEqual(hb.fhir.code.codings[value].system, LOINC, value);
      assert.strictEqual(hb.fhir.code.codings[value].code, loinc, value);
    }
    assert.strictEqual(hb.fhir.code.codings[C('mmol-l')].display, 'Hemoglobin [Moles/volume] in Blood');
    assert.deepStrictEqual(hb.fhir.value.units, { [C('g-dl')]: 'g/dL', [C('g-l')]: 'g/L', [C('mmol-l')]: 'mmol/L' });
  });

  it('[HB-MMOL-4] the new option is labelled in en and fr, as its neighbours', () => {
    const { label } = hb.variations.eventType.options.find((o) => o.value === C('mmol-l'));
    assert.deepStrictEqual(label, { en: 'mmol/L', fr: 'mmol/L' });
  });
});

describe('[RESCALE] number.rescale, the power-of-ten allow-list (4.100.0, D28)', () => {
  describe('[RESCALE-SCHEMA] the published item schema', () => {
    const published = toBePublished().find((f) => f.filename === 'item.json').content;
    const numberBranch = published.allOf.find((b) => b.if.properties.type.const === 'number');
    const rescale = numberBranch.then.properties.number.properties.rescale;

    it('[RESCALE-SCHEMA-1] declares from, to and factor, all required, closed', () => {
      assert.deepStrictEqual(Object.keys(rescale.items.properties).sort(), ['factor', 'from', 'to']);
      assert.deepStrictEqual(rescale.items.required, ['from', 'to', 'factor']);
      assert.strictEqual(rescale.items.additionalProperties, false);
    });

    it('[RESCALE-SCHEMA-2] a well-formed item validates; an extra field, a missing field, an empty list or a factor that is not 10^k (|k| 1..9) does not', () => {
      checkItem(numberItem([OK]));
      assert.throws(() => checkItem(numberItem([{ ...OK, source: 'x' }])), /invalid/);
      assert.throws(() => checkItem(numberItem([{ from: 'dg/L', to: C('g-l') }])), /invalid/);
      assert.throws(() => checkItem(numberItem([])), /invalid/);
      for (const factor of [1, 60, 0.5, 1e10, 1e-10]) assert.throws(() => checkItem(numberItem([{ ...OK, factor }])), /invalid/, String(factor));
      assert.strictEqual(rescale.items.properties.factor.enum.length, 18);
    });

    it('[RESCALE-SCHEMA-3] the items that carry it, every (item, from, to, factor) pinned (4.101.0): a new entry is a reviewed diff', () => {
      const G = [['g/L', C('mg-dl'), 100]];
      const M = [['mg/L', C('mg-dl'), 0.1]];
      const PINNED = {
        // A-9, hormones; free T3 ng/dL and free testosterone pg/dL wait for a report that shows them (evidence rule)
        'body-blood-serum-17-oh-progesterone': [['ng/mL', C('ng-dl'), 100]],
        'body-blood-serum-androstenedione': [['ng/mL', C('ng-dl'), 100]],
        'body-blood-serum-total-t3': [['ng/mL', C('ng-dl'), 100]],
        'body-blood-serum-cortisol': [['ng/mL', C('mcg-dl'), 0.1]],
        'body-blood-serum-free-t4': [['pg/mL', C('ng-dl'), 0.1]],
        'body-blood-serum-aldosterone': [['pg/mL', C('ng-dl'), 0.1]],
        'body-blood-serum-free-t3': [['pg/dL', C('pg-ml'), 0.01]],
        'body-blood-serum-testosterone-free': [['ng/dL', C('pg-ml'), 10]],
        // A-10, French conventional units
        'body-blood-serum-cholesterol-total': G,
        'body-blood-serum-cholesterol-hdl': G,
        'body-blood-serum-cholesterol-ldl': G,
        'body-blood-serum-triglycerides': G,
        'body-blood-serum-creatinine': M,
        'body-blood-serum-calcium': M,
        'body-blood-serum-phosphate': M,
        'body-blood-serum-magnesium': M,
        'body-blood-serum-zinc': [['mg/L', C('mcg-dl'), 100], ['ug/L', C('mcg-dl'), 0.1]],
        'body-blood-serum-copper': [['mg/L', C('mcg-dl'), 100], ['ug/L', C('mcg-dl'), 0.1]],
        'body-blood-serum-vitamin-a': [['mg/L', C('mcg-dl'), 100]],
        'body-blood-serum-vitamin-c': M,
        // the same French convention, outside A-10's list (Q4 b)
        'body-blood-serum-glucose-fasting': G,
        'body-blood-serum-glucose-random': G,
        'body-blood-serum-uric-acid': M,
        'body-blood-serum-bilirubin-total': M,
        'body-blood-serum-bilirubin-direct': M,
        // 4.107.0 (DM-3): a height printed in cm, on the scaled-quantity item (FHIR renders length/m in cm × 100)
        'body-height': [['cm', 'length/m', 0.01]]
      };
      const actual = Object.fromEntries(Object.entries(itemsById).filter(([, i]) => i.number?.rescale)
        .map(([k, i]) => [k, i.number.rescale.map((r) => [r.from, r.to, r.factor])]));
      assert.deepStrictEqual(actual, PINNED);
      assert.strictEqual(Object.keys(PINNED).length, 26);
      assert.strictEqual(Object.values(PINNED).flat().length, 28);
    });

    it('[RESCALE-SCHEMA-4] none on a urea or urea-nitrogen item, none on a deprecated one; every to is the item\'s mass option and every from a mass unit, but body-height\'s, a length (4.107.0)', () => {
      const withList = Object.entries(itemsById).filter(([, i]) => i.number?.rescale);
      for (const [k, i] of withList) {
        assert.ok(!/urea|bun/.test(k), k);
        assert.ok(!i.deprecated, k);
        const dimension = k === 'body-height' ? /^10\^-?\d+ m\/$/ : /^10\^-?\d+ g\/L$/;
        for (const r of i.number.rescale) {
          assert.match(ucumUnitKey(r.from), dimension, `${k} ${r.from}`);
          assert.match(storedKey(i, r.to), dimension, `${k} ${r.to}`);
        }
      }
      assert.strictEqual(storedKey(itemsById['body-height'], 'length/m'), '10^0 m/', 'cm × 100 stores the metre');
      for (const k of Object.keys(itemsById).filter((x) => /urea|bun/.test(x))) assert.strictEqual(itemsById[k].number?.rescale, undefined, k);
      assert.ok(itemsById['body-blood-serum-bun'], 'the BUN item is checked');
    });
  });

  // checkRescale is the check the loader runs on every item; called directly here.
  describe('[RESCALE-REJ] the loader', () => {
    const check = (rescale) => checkRescale('x', withUnits(rescale), TYPES);

    it('[RESCALE-REJ-1] accepts the right 10^k into one of the item units, either sign', () => {
      const good = [
        { from: 'dg/L', to: C('g-l'), factor: 0.1 },
        { from: 'dg/L', to: C('g-dl'), factor: 0.01 },
        { from: 'mg/dL', to: C('g-l'), factor: 0.01 },
        { from: 'ug/mL', to: C('g-l'), factor: 0.001 },
        { from: 'kg/L', to: C('g-l'), factor: 1000 },
        { from: 'kg/L', to: C('g-dl'), factor: 100 }
      ];
      for (const r of good) assert.doesNotThrow(() => check([r]), `${r.from} → ${r.to}`);
      assert.doesNotThrow(() => check([good[0], good[2]]));
      assert.doesNotThrow(() => checkRescale('x', { type: 'number' }, TYPES));
    });

    it('[RESCALE-REJ-2] "to" must be one of the item eventTypes', () => {
      assert.throws(() => check([{ ...OK, to: C('mmol-l') }]), /one of the item's eventTypes/);
    });

    it('[RESCALE-REJ-3] the factor must be an exact power of ten, never 1, never ×60, never another figure', () => {
      for (const factor of [1, 60, 1 / 60, 3600, 2, 0.5, 12, 10.0001, 0, -10, NaN, Infinity, 1e10]) {
        assert.throws(() => check([{ ...OK, factor }]), /exact power of ten/, String(factor));
      }
    });

    it('[RESCALE-REJ-3b] a power of ten that is not the one between the two units is refused', () => {
      assert.throws(() => check([{ ...OK, factor: 10 }]), /wrong factor .*expected 0\.1, got 10/);
      assert.throws(() => check([{ from: 'mg/dL', to: C('g-l'), factor: 0.001 }]), /wrong factor .*expected 0\.01/);
    });

    it('[RESCALE-REJ-4] "from" must be a UCUM code: printable ASCII, no space, not empty', () => {
      for (const from of ['mg / dL', 'µg/L', '', 'x'.repeat(65), 12, undefined]) {
        assert.throws(() => check([{ ...OK, from }]), /UCUM code/, String(from));
      }
    });

    it('[RESCALE-REJ-5] a printed unit is listed once', () => {
      assert.throws(() => check([OK, { ...OK, to: C('g-dl'), factor: 0.01 }]), /listed twice/);
    });

    it('[RESCALE-REJ-5b] listed once by its reading, not its spelling (4.101.0): ng/mL and ug/L, g/L and g/l, are one printed unit', () => {
      const mass = { ...numberItem([]), fhir: { value: { kind: 'quantity', units: { [C('mg-dl')]: 'mg/dL', [C('mmol-l')]: 'mmol/L' } } } };
      const types = [C('mg-dl'), C('mmol-l')];
      const run = (rescale) => checkRescale('x', { ...mass, number: { rescale } }, types);
      assert.throws(() => run([{ from: 'ng/mL', to: C('mg-dl'), factor: 1e-4 }, { from: 'ug/L', to: C('mg-dl'), factor: 1e-4 }]), /listed twice .*10\^-6 g\/L/);
      assert.throws(() => run([{ from: 'g/L', to: C('mg-dl'), factor: 100 }, { from: 'g/l', to: C('mg-dl'), factor: 100 }]), /listed twice/);
      assert.doesNotThrow(() => run([{ from: 'g/L', to: C('mg-dl'), factor: 100 }, { from: 'ug/L', to: C('mg-dl'), factor: 1e-4 }]));
    });

    it('[RESCALE-REJ-6] a unit that reads as one the item stores is stored on its option, never rescaled', () => {
      for (const from of ['g/L', 'g/l', 'mg/mL', 'g/dL', 'cg/mL']) {
        assert.throws(() => check([{ from, to: C('g-dl'), factor: 0.1 }]), /reads as one the item stores/, from);
      }
    });

    it('[RESCALE-REJ-7] only on a number item exported as a quantity or a scaled-quantity (4.107.0), and never an empty list', () => {
      assert.throws(() => checkRescale('x', { type: 'select', number: { rescale: [OK] } }, TYPES), /only a "number" item/);
      assert.throws(() => check([]), /at least one/);
      assert.throws(() => checkRescale('x', numberItem([OK]), TYPES), /exported as a quantity or a scaled-quantity/);
      const ratio = { ...numberItem([OK]), fhir: { value: { kind: 'ratio-quantity', unit: '{INR}' } } };
      assert.throws(() => checkRescale('x', ratio, TYPES), /exported as a quantity or a scaled-quantity/);
      // a scaled-quantity × 1 stores its rendered unit
      const scaled = { ...numberItem([OK]), fhir: { value: { kind: 'scaled-quantity', units: { [C('g-dl')]: { unit: 'g/dL', factor: 1 }, [C('g-l')]: { unit: 'g/L', factor: 1 } } } } };
      assert.doesNotThrow(() => checkRescale('x', scaled, TYPES));
      assert.throws(() => checkRescale('x', { ...scaled, number: { rescale: [{ from: 'g/L', to: C('g-dl'), factor: 0.1 }] } }, TYPES), /reads as one the item stores/);
    });

    describe('[RESCALE-REJ-SQ] on a scaled-quantity item, against the unit each eventType stores (4.107.0, body-height)', () => {
      const LT = ['length/m', 'length/ft'];
      // body-height's block: length/m renders cm × 100 (stores 10^0 m), length/ft renders [in_i] × 12 (no reading)
      const height = (rescale) => ({
        ...numberItem(rescale),
        variations: { eventType: { options: LT.map((value) => ({ value, label: { en: value } })) } },
        fhir: { value: { kind: 'scaled-quantity', units: { 'length/m': { unit: 'cm', factor: 100 }, 'length/ft': { unit: '[in_i]', factor: 12 } } } }
      });
      const run = (rescale) => checkRescale('x', height(rescale), LT);

      it('[RESCALE-REJ-SQ-1] cm, mm and km into length/m, by the stored metre (n_stored = n_rendered + k)', () => {
        assert.doesNotThrow(() => run([{ from: 'cm', to: 'length/m', factor: 0.01 }]));
        assert.doesNotThrow(() => run([{ from: 'mm', to: 'length/m', factor: 0.001 }]));
        assert.doesNotThrow(() => run([{ from: 'km', to: 'length/m', factor: 1000 }]));
        assert.doesNotThrow(() => run([{ from: 'cm', to: 'length/m', factor: 0.01 }, { from: 'mm', to: 'length/m', factor: 0.001 }]));
        assert.doesNotThrow(() => checkRescale('body-height', itemsById['body-height'], LT));
      });

      it('[RESCALE-REJ-SQ-2] the rendered factor read the wrong way round is refused: cm → m is × 0.01, never × 100', () => {
        assert.throws(() => run([{ from: 'cm', to: 'length/m', factor: 100 }]), /wrong factor .*expected 0\.01, got 100/);
      });

      it('[RESCALE-REJ-SQ-3] m reads as the unit length/m stores: its value goes on the option, never rescaled', () => {
        assert.throws(() => run([{ from: 'm', to: 'length/m', factor: 10 }]), /reads as one the item stores/);
      });

      it('[RESCALE-REJ-SQ-4] a to whose factor is not a power of ten (length/ft, [in_i] × 12) has no stored reading, so no rescale into it', () => {
        assert.throws(() => run([{ from: 'cm', to: 'length/ft', factor: 0.01 }]), /"length\/ft" exports "\[in_i\]" × 12, so the unit it stores does not read/);
        assert.throws(() => run([{ from: 'mm', to: 'length/ft', factor: 0.001 }]), /does not read as a power of ten/);
      });

      it('[RESCALE-REJ-SQ-5] cm and 10*-2.m are one printed unit; [in_i], min and a mass are refused', () => {
        assert.throws(() => run([{ from: 'cm', to: 'length/m', factor: 0.01 }, { from: '10*-2.m', to: 'length/m', factor: 0.01 }]), /listed twice .*10\^-2 m\//);
        assert.throws(() => run([{ from: '[in_i]', to: 'length/m', factor: 0.01 }]), /does not read as a power of ten/);
        assert.throws(() => run([{ from: 'min', to: 'length/m', factor: 0.01 }]), /does not read as a power of ten/);
        assert.throws(() => run([{ from: 'cg', to: 'length/m', factor: 0.01 }]), /not the dimension/);
      });
    });

    it('[RESCALE-REJ-8] units that do not parse, or of another dimension, are refused', () => {
      assert.throws(() => check([{ ...OK, from: '[lb_av]/L' }]), /does not read as a power of ten/);
      assert.throws(() => check([{ ...OK, from: 'mmol/L', factor: 0.001 }]), /not the dimension/);
      const odd = { ...numberItem([OK]), fhir: { value: { kind: 'quantity', units: { [C('g-dl')]: 'g/dL', [C('g-l')]: '[lb_av]' } } } };
      assert.throws(() => checkRescale('x', odd, TYPES), /exports "\[lb_av\]", so the unit it stores does not read/);
    });
  });
});

// The decimal shift on the printed digits (BLOOD-CHEMISTRY.md § Units), a reference for the published vectors:
// `value` a decimal string (optional exponent), `k` the exponent of the factor; never a float product.
function shiftDecimal (value, k) {
  const m = /^(-?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(value);
  if (m == null) throw new Error(`not a decimal: ${value}`);
  const [, sign, int, frac = '', exp = '0'] = m;
  let digits = int + frac;
  let point = int.length + Number(exp) + k;
  if (point <= 0) { digits = '0'.repeat(1 - point) + digits; point = 1; }
  if (point > digits.length) digits += '0'.repeat(point - digits.length);
  const ip = digits.slice(0, point).replace(/^0+(?=\d)/, '');
  const fp = digits.slice(point).replace(/0+$/, '');
  const out = fp ? `${ip}.${fp}` : ip;
  return sign && /[1-9]/.test(out) ? '-' + out : out;
}
const kOf = (factor) => Math.round(Math.log10(factor));
// The entry of an item's list that a printed unit reads as, else undefined.
const entryFor = (item, unit) => (item?.number?.rescale || []).find((r) => ucumUnitKey(r.from) === ucumUnitKey(unit));
// The reader's check of a stored key (PROVENANCE.md § clientData.hdsRescaledFrom, CONVERSATION.md R9).
function rescaledFromHolds (itemKey, type, content, key) {
  const entry = entryFor(itemsById[itemKey], key.unit);
  if (entry == null || entry.to !== type) return false;
  return Number(shiftDecimal(String(key.value), kOf(entry.factor))) === content;
}
// A reference writer: a printed line on an item, the event stored (as printed on an option it offers, else rescaled).
// An option is offered by the unit it stores (4.107.0): on body-height a print in m, not in cm, its FHIR rendering.
function writePrinted (itemKey, printed) {
  const item = itemsById[itemKey];
  const offered = Object.keys(item.fhir.value.units).find((t) => storedKey(item, t) === ucumUnitKey(printed.unit));
  const entry = offered ? null : entryFor(item, printed.unit);
  if (!offered && !entry) return null;
  const k = entry ? kOf(entry.factor) : 0;
  const num = (s) => Number(k ? shiftDecimal(s, k) : s);
  const event = { type: offered ?? entry.to, content: num(printed.value), clientData: {} };
  if (printed.refRange) {
    const r = {};
    if (printed.refRange.lowerLimit != null) r.lowerLimit = num(printed.refRange.lowerLimit);
    if (printed.refRange.upperLimit != null) r.upperLimit = num(printed.refRange.upperLimit);
    r.text = printed.refRange.text;
    event.clientData.hdsRefRange = r;
  }
  if (printed.comparator) {
    event.clientData.hdsComparator = printed.comparator;
    event.description = `${printed.comparator} ${printed.value} ${printed.unit}`;
  }
  if (entry) event.clientData.hdsRescaledFrom = { value: Number(printed.value), unit: printed.unit };
  return event;
}

describe('[RSF] clientData.hdsRescaledFrom, the printed value and unit of a rescaled value (4.101.0)', () => {
  const s = keys.hdsRescaledFrom;
  const FLAVOURS = [
    ['draft-04', () => new AjvDraft04({ strict: false, logger: false })],
    ['draft-07', () => new Ajv({ strict: false, logger: false })]
  ];

  for (const [name, make] of FLAVOURS) {
    it(`[RSF-1] closed, value and unit required, unit a UCUM code (${name})`, () => {
      const v = make().compile(s);
      for (const ok of [{ value: 1.85, unit: 'g/L' }, { value: 0, unit: 'ug/L' }, { value: 1e-9, unit: 'mg/L' }]) assert.ok(v(ok), JSON.stringify(ok));
      for (const ko of [{ value: 1.85 }, { unit: 'g/L' }, { value: '1.85', unit: 'g/L' }, { value: 1.85, unit: 'g / L' }, { value: 1.85, unit: 'µg/L' }, { value: 1.85, unit: '' },
        { value: 1.85, unit: 'g/L', factor: 100 }, { value: 1.85, unit: 'g/L', v: 1 }, null, []]) {
        assert.ok(!v(ko), JSON.stringify(ko));
      }
    });
  }

  it('[RSF-2] in the portable subset, published with the pack as json-schemas/hds-rescaled-from.json', () => {
    assert.deepStrictEqual([s.type, s.additionalProperties, s.required, Object.keys(s.properties)], ['object', false, ['value', 'unit'], ['value', 'unit']]);
    assert.ok(!/"(if|then|else|const|not|\$ref)"/.test(JSON.stringify(s)));
    assert.strictEqual(s.properties.unit.pattern, '^[!-~]{1,64}$', 'the loader\'s pattern for number.rescale[].from');
    const published = keys.toBePublished().find((f) => f.content === s);
    assert.strictEqual(published.path + published.filename, './json-schemas/hds-rescaled-from.json');
    assert.strictEqual(s.$id, 'https://model.datasafe.dev/json-schemas/hds-rescaled-from.json');
  });

  it('[RSF-3] every from of every list is a valid unit for the key: a writer that writes the entry\'s from validates', () => {
    const v = new Ajv({ strict: false }).compile(s);
    for (const [k, i] of Object.entries(itemsById)) for (const r of i.number?.rescale || []) assert.ok(v({ value: 1, unit: r.from }), `${k} ${r.from}`);
  });

  it('[RSF-4] the conversation proposal carries it (conversation-v1 only), the superseded reader-v1 does not', () => {
    const branch = (t, k) => eventTypesById(t).oneOf.find((b) => b.properties.kind.enum[0] === k);
    const cnv = branch('message/hds-conversation-v1', 'proposed-value').properties.proposal.properties.clientData.properties;
    const rdr = branch('message/hds-reader-v1', 'reading').properties.proposal.properties.clientData.properties;
    assert.ok(cnv.hdsRescaledFrom);
    assert.strictEqual(rdr.hdsRescaledFrom, undefined);
    const ajv = new AjvDraft04({ strict: false, logger: false });
    const v = ajv.compile(eventTypesById('message/hds-conversation-v1'));
    const proposed = {
      kind: 'proposed-value',
      about: 'ckq3w8n1x0001',
      candidateId: 'c-5b1d00e2',
      printed: { label: 'Cholestérol total', value: '1,85', unit: 'g/L', refRange: '1,50 - 2,00' },
      proposal: { itemKey: 'body-blood-serum-cholesterol-total', type: C('mg-dl'), content: 185, time: 1773316800, clientData: { hdsTimePrecision: 'day', hdsRefRange: { lowerLimit: 150, upperLimit: 200, text: '1,50 - 2,00' }, hdsRescaledFrom: { value: 1.85, unit: 'g/L' } } },
      status: 'clear',
      extraction: { engine: 'hds-reader', engineVersion: '0.3.0', kbVersion: '0.4.0', backend: 'text-layer' }
    };
    assert.ok(v(proposed), JSON.stringify(v.errors));
    const bad = structuredClone(proposed);
    bad.proposal.clientData.hdsRescaledFrom.factor = 100;
    assert.ok(!v(bad), 'closed there too');
  });

  it('[RSF-5] PROVENANCE.md documents it: the index row, the example holds the invariant, the rules', () => {
    const doc = fs.readFileSync(path.join(__dirname, '../documentation/PROVENANCE.md'), 'utf8');
    const flat = doc.replace(/\s+/g, ' ');
    assert.ok(doc.includes('| `clientData.hdsRescaledFrom` (4.101.0) |'), 'index row');
    const examples = [...doc.matchAll(/```json\n([\s\S]*?)\n```/g)].map((m) => JSON.parse(m[1])).filter((e) => e.clientData?.hdsRescaledFrom);
    assert.strictEqual(examples.length, 1);
    const [e] = examples;
    assert.ok(new Ajv({ strict: false }).validate(s, e.clientData.hdsRescaledFrom));
    assert.ok(rescaledFromHolds(e.streamIds[0], e.type, e.content, e.clientData.hdsRescaledFrom), 'the example holds the invariant');
    for (const t of [
      '### `clientData.hdsRescaledFrom` — the printed value and unit of a rescaled value (4.101.0)',
      '**`content` wins.**',
      '**Stale key.**',
      'writes `hdsRescaledFrom: null`',
      '**Restore my value**',
      'does not count as `clientData` in `hdsCuration.changed`'
    ]) assert.ok(flat.includes(t), t);
  });
});

describe('[RSV] the shared rescale test vectors (test-vectors/rescale.json, 4.101.0)', () => {
  const { vectors } = rescaleVectors;

  it('[RSV-1] published with the pack', () => {
    const files = rescaleVectors.toBePublished();
    assert.deepStrictEqual(files.map((f) => f.path + f.filename), ['./test-vectors/rescale.json']);
    assert.strictEqual(files[0].content, vectors);
    const built = path.join(__dirname, '../dist/test-vectors/rescale.json');
    if (fs.existsSync(path.join(__dirname, '../dist/pack.json')) && fs.existsSync(built)) {
      assert.deepStrictEqual(JSON.parse(fs.readFileSync(built, 'utf-8')), vectors);
    }
  });

  it('[RSV-2] shiftDecimal: every vector, and a float product would get some of them wrong', () => {
    let floatWrong = 0;
    for (const { value, k, result } of vectors.shiftDecimal) {
      assert.strictEqual(shiftDecimal(value, k), result, `${value} ${k}`);
      if (Number(value) * 10 ** k !== Number(result)) floatWrong++;
    }
    assert.ok(floatWrong >= 3, `${floatWrong} vectors a float product gets wrong`);
    assert.strictEqual(shiftDecimal(String(1e-7), 2), '0.00001', 'exponent form, as String(number) writes it');
  });

  it('[RSV-3] ucumReading: as fhir.ucumUnitKey reads them', () => {
    for (const { a, b, same } of vectors.ucumReading) assert.strictEqual(ucumUnitKey(a) === ucumUnitKey(b), same, `${a} ${b}`);
  });

  it('[RSV-3b] the metre reading (4.107.0) leaves a code with an unread term as written: mm/h, kg/m2, mm[Hg]', () => {
    for (const u of ['mm/h', 'kg/m2', 'mm[Hg]']) assert.strictEqual(ucumUnitKey(u), `as written: ${u}`, u);
    // h does not parse, so both stay as written, under two strings: never one unit
    assert.strictEqual(ucumUnitKey('10*-3.m/h'), 'as written: 10*-3.m/h');
    assert.notStrictEqual(ucumUnitKey('mm/h'), ucumUnitKey('10*-3.m/h'));
    assert.strictEqual(ucumUnitKey('mm'), '10^-3 m/');
  });

  it('[RSV-4] readerCheck: the reader\'s check, against the loaded items; every key valid against its schema', () => {
    const v = new Ajv({ strict: false }).compile(keys.hdsRescaledFrom);
    for (const c of vectors.readerCheck) {
      assert.ok(itemsById[c.itemKey], c.itemKey);
      assert.ok(v(c.hdsRescaledFrom), JSON.stringify(c));
      assert.strictEqual(rescaledFromHolds(c.itemKey, c.type, c.content, c.hdsRescaledFrom), c.valid, JSON.stringify(c));
    }
    assert.ok(vectors.readerCheck.some((c) => c.valid) && vectors.readerCheck.some((c) => !c.valid));
  });

  it('[RSV-5] write: the reference writer stores each printed line as the vector says, valid against its type, and the key holds', () => {
    const ajv = new AjvDraft04({ strict: false, logger: false });
    for (const c of vectors.write) {
      const event = writePrinted(c.itemKey, c.printed);
      assert.deepStrictEqual(event, c.event, c.itemKey + ' ' + JSON.stringify(c.printed));
      assert.ok(ajv.validate(eventTypesById(event.type), event.content), JSON.stringify(ajv.errors));
      const key = event.clientData.hdsRescaledFrom;
      if (key) assert.ok(rescaledFromHolds(c.itemKey, event.type, event.content, key), c.itemKey);
      const plausible = itemsById[c.itemKey].number?.plausible?.[event.type];
      if (plausible) assert.ok(event.content >= plausible.min && event.content <= plausible.max, 'inside the item\'s envelope');
    }
    assert.ok(vectors.write.some((c) => c.event.clientData.hdsRescaledFrom == null), 'a value stored as printed carries no key');
  });
});

describe('[LOINC-CT] the LOINC contract: references.loinc lists every LOINC code fhir.code exports (4.100.0)', () => {
  const exported = (item) => {
    const f = item.fhir;
    if (f?.code == null) return [];
    const codings = f.code.from == null ? [f.code] : (f.code.from === 'eventType' || f.code.from === 'enum') ? Object.values(f.code.codings) : [];
    return [...new Set(codings.filter((c) => c.system === LOINC).map((c) => c.code))];
  };

  it('[LOINC-CT-1] every active item that is not fixed-coded lists the LOINC codes its fhir.code exports', () => {
    let checked = 0;
    for (const [key, item] of Object.entries(itemsById)) {
      if (item.deprecated || item.fhir?.value?.kind === 'fixed-coded') continue;
      for (const code of exported(item)) {
        checked++;
        assert.ok((item.references?.loinc || []).includes(code), `${key}: ${code}`);
      }
    }
    assert.ok(checked > 60, `${checked} exported codes checked`);
  });

  it('[LOINC-CT-2] the items fixed in 4.100.0', () => {
    assert.deepStrictEqual(itemsById['body-weight'].references.loinc, ['29463-7']);
    assert.deepStrictEqual(itemsById['body-height'].references.loinc, ['8302-2']);
    assert.deepStrictEqual(itemsById['lifestyle-tobacco-smoking'].references.loinc, ['72166-2']);
    for (const key of ['body-weight', 'body-height']) {
      const [code] = itemsById[key].references.loinc;
      for (const o of itemsById[key].variations.eventType.options) assert.strictEqual(o.loinc, code, `${key} ${o.value}`);
    }
  });

  it('[LOINC-CT-3] a deprecated item exports only codes its own list or an active item lists', () => {
    const activeCodes = new Set(Object.values(itemsById).filter((i) => !i.deprecated).flatMap((i) => i.references?.loinc || []));
    for (const [key, item] of Object.entries(itemsById)) {
      if (!item.deprecated || item.fhir?.value?.kind === 'fixed-coded') continue;
      for (const code of exported(item)) {
        assert.ok((item.references?.loinc || []).includes(code) || activeCodes.has(code), `${key}: ${code}`);
      }
    }
    assert.ok(activeCodes.has('15079-7'), 'fertility-hormone-lh exports 15079-7, owned by body-urine-hormones-lh');
  });

  it('[LOINC-CT-4] the loader refuses an exported code the list lacks, for a static and an eventType code', () => {
    const coding = (code) => ({ system: LOINC, code, display: 'x' });
    assert.throws(() => checkFhirLoincListed('x', { fhir: { code: coding('29463-7'), value: { kind: 'quantity' } } }), /29463-7/);
    assert.throws(() => checkFhirLoincListed('x', {
      references: { loinc: ['718-7'] },
      fhir: { code: { from: 'eventType', codings: { a: coding('718-7'), b: coding('59260-0') } }, value: { kind: 'quantity' } }
    }), /59260-0/);
    assert.doesNotThrow(() => checkFhirLoincListed('x', { references: { loinc: ['29463-7'] }, fhir: { code: coding('29463-7'), value: { kind: 'quantity' } } }));
    // a code of another system, a fixed-coded question and a deprecated item are not checked
    assert.doesNotThrow(() => checkFhirLoincListed('x', { fhir: { code: { system: 'https://hds.ngo/fhir/CodeSystem/item', code: 'x' } } }));
    assert.doesNotThrow(() => checkFhirLoincListed('x', { fhir: { code: coding('75325-1'), value: { kind: 'fixed-coded' } } }));
    assert.doesNotThrow(() => checkFhirLoincListed('x', { deprecated: true, fhir: { code: coding('15079-7'), value: { kind: 'quantity' } } }));
  });
});
