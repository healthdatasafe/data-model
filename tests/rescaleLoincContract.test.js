const assert = require('assert');

// 4.100.0: hemoglobin in mmol/L (DM-4), the power-of-ten rescale allow-list `number.rescale` (D28) and the LOINC
// contract (every LOINC code `fhir.code` exports is listed in `references.loinc`). Rules in
// documentation/BLOOD-CHEMISTRY.md § Units ("Store as printed") and § Codes.

const { itemsById, checkRescale, checkRescaleGate, checkFhirLoincListed } = require('../src/items');
const { checkItem, toBePublished } = require('../src/schemas/items');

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

    it('[RESCALE-SCHEMA-3] no item uses it yet, and the loader refuses one until the as-printed provenance key exists', () => {
      assert.deepStrictEqual(Object.keys(itemsById).filter((k) => itemsById[k].number?.rescale), []);
      assert.throws(() => checkRescaleGate('x', withUnits([OK])), /define the as-printed provenance key in PROVENANCE.md and src\/schemas\/clientDataKeys.js first/);
      assert.doesNotThrow(() => checkRescaleGate('x', { type: 'number' }));
    });
  });

  // checkRescale is the shape check the loader runs after the gate; called directly here.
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

    it('[RESCALE-REJ-6] a unit that reads as one the item exports is stored on its option, never rescaled', () => {
      for (const from of ['g/L', 'g/l', 'mg/mL', 'g/dL', 'cg/mL']) {
        assert.throws(() => check([{ from, to: C('g-dl'), factor: 0.1 }]), /reads as one the item exports/, from);
      }
    });

    it('[RESCALE-REJ-7] only on a number item exported as a quantity, and never an empty list', () => {
      assert.throws(() => checkRescale('x', { type: 'select', number: { rescale: [OK] } }, TYPES), /only a "number" item/);
      assert.throws(() => check([]), /at least one/);
      assert.throws(() => checkRescale('x', numberItem([OK]), TYPES), /exported as a quantity/);
      const scaled = { ...numberItem([OK]), fhir: { value: { kind: 'scaled-quantity', units: { [C('g-l')]: { unit: 'g/L', factor: 1 } } } } };
      assert.throws(() => checkRescale('x', scaled, TYPES), /exported as a quantity/);
    });

    it('[RESCALE-REJ-8] units that do not parse, or of another dimension, are refused', () => {
      assert.throws(() => check([{ ...OK, from: '[lb_av]/L' }]), /does not read as a power of ten/);
      assert.throws(() => check([{ ...OK, from: 'mmol/L', factor: 0.001 }]), /not the dimension/);
      const odd = { ...numberItem([OK]), fhir: { value: { kind: 'quantity', units: { [C('g-dl')]: 'g/dL', [C('g-l')]: '[lb_av]' } } } };
      assert.throws(() => checkRescale('x', odd, TYPES), /exports "\[lb_av\]", which does not read/);
    });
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
