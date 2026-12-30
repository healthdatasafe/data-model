const assert = require('assert');

// 4.97.0 (site-agents#94): `number.plausible`, the physiologically possible values per eventType of a number item.
// Advisory, inclusive, on the stored scale, any age and any assay; never a write refusal, never a reference interval.
// Authored on one anchor eventType with a source per bound; every other eventType is derived through a direct
// unitConversions factor, rounded outward to 4 significant figures. See documentation/BLOOD-CHEMISTRY.md
// § Plausible range.

const items = require('../src/items');
const { itemsById, checkPlausibleAuthored, derivePlausible, checkPlausible, roundOutward } = items;
const { checkItem, toBePublished } = require('../src/schemas/items');

const S = 'body-blood-serum-';
const C = (u) => 'concentration/' + u;

// item → [anchor eventType, min, max] as authored, then every derived eventType → [min, max]
const ENVELOPES = {
  [S + 'cholesterol-total']: { anchor: [C('mg-dl'), 5, 1844], derived: { [C('mmol-l')]: [0.1293, 47.69] } },
  [S + 'cholesterol-hdl']: { anchor: [C('mg-dl'), 3, 208], derived: { [C('mmol-l')]: [0.07758, 5.379] } },
  [S + 'cholesterol-ldl']: { anchor: [C('mg-dl'), 3.87, 1005], derived: { [C('mmol-l')]: [0.1, 25.99] } },
  [S + 'triglycerides']: { anchor: [C('mg-dl'), 9, 33727], derived: { [C('mmol-l')]: [0.1016, 380.8] } },
  [S + 'glucose-fasting']: { anchor: [C('mg-dl'), 2, 2375], derived: { [C('mmol-l')]: [0.111, 131.9] } },
  [S + 'glucose-random']: { anchor: [C('mg-dl'), 2, 2375], derived: { [C('mmol-l')]: [0.111, 131.9] } },
  [S + 'creatinine']: { anchor: [C('mg-dl'), 0.1, 73.8], derived: { [C('umol-l')]: [8.84, 6524] } },
  [S + 'cortisol']: { anchor: [C('nmol-l'), 0.5, 6275.9], derived: { [C('mcg-dl')]: [0.01812, 227.5] } },
  [S + 'testosterone-total']: { anchor: [C('ng-dl'), 0.57, 3606.4], derived: { [C('nmol-l')]: [0.01976, 125.1], [C('ug-l')]: [0.0057, 36.07] } },
  [S + 'androstenedione']: { anchor: [C('ng-dl'), 0.82, 3110], derived: { [C('nmol-l')]: [0.02862, 108.6] } },
  [S + 'total-t3']: { anchor: [C('ng-dl'), 10, 14982.6], derived: { [C('nmol-l')]: [0.1536, 230.2] } },
  // 4.98.0: a neonatal maximum, authored on nmol/L
  [S + '17-oh-progesterone']: { anchor: [C('nmol-l'), 0.012, 4406], derived: { [C('ng-dl')]: [0.3965, 145700] } },
  // 4.99.0: the site-agents#94 remainder, maxima quoted from the full texts by PRH
  [S + 'dhea-s']: { anchor: [C('mcg-dl'), 0.22, 4060], derived: { [C('umol-l')]: [0.00597, 110.2] } },
  [S + 'free-t4']: { anchor: [C('ng-dl'), 0.04, 14.42], derived: { [C('pmol-l')]: [0.5148, 185.6] } },
  // 4.105.0: the thirteen items with a number.rescale list and no envelope (4.101.0 Follow-ups)
  [S + 'calcium']: { anchor: [C('mg-dl'), 0.8, 32.3], derived: { [C('mmol-l')]: [0.1996, 8.059] } },
  [S + 'phosphate']: { anchor: [C('mg-dl'), 0.3, 74.7], derived: { [C('mmol-l')]: [0.09687, 24.13] } },
  [S + 'magnesium']: { anchor: [C('mmol-l'), 0.008228, 22.5], derived: { [C('mg-dl')]: [0.02, 54.7] } },
  [S + 'zinc']: { anchor: [C('mcg-dl'), 2.9, 4184], derived: { [C('umol-l')]: [0.4437, 640.2] } },
  [S + 'copper']: { anchor: [C('mcg-dl'), 2.5, 874], derived: { [C('umol-l')]: [0.3935, 137.6] } },
  [S + 'vitamin-a']: { anchor: [C('mcg-dl'), 1, 435], derived: { [C('umol-l')]: [0.03491, 15.19] } },
  [S + 'vitamin-c']: { anchor: [C('umol-l'), 1.7034, 78000], derived: { [C('mg-dl')]: [0.03, 1374] } },
  [S + 'uric-acid']: { anchor: [C('mg-dl'), 0.2, 55.2], derived: { [C('umol-l')]: [11.89, 3284] } },
  [S + 'bilirubin-total']: { anchor: [C('mg-dl'), 0.1, 89], derived: { [C('umol-l')]: [1.71, 1522] } },
  [S + 'bilirubin-direct']: { anchor: [C('mg-dl'), 0.01, 62.49], derived: { [C('umol-l')]: [0.171, 1069] } },
  [S + 'free-t3']: { anchor: [C('pmol-l'), 0.4, 330], derived: { [C('pg-ml')]: [0.2604, 214.9] } },
  [S + 'testosterone-free']: { anchor: [C('pg-ml'), 0.0519, 810.5], derived: { [C('pmol-l')]: [0.1799, 2811] } },
  [S + 'aldosterone']: { anchor: [C('ng-dl'), 0.5, 901], derived: { [C('pmol-l')]: [13.87, 25000] } },
  // 4.107.0 (DM-3): body-height, which gained a number.rescale entry (cm → length/m)
  'body-height': { anchor: ['length/m', 0.22, 2.72034], derived: { 'length/ft': [0.7217, 8.925] } }
};
const RESCALED_4_105 = ['calcium', 'phosphate', 'magnesium', 'zinc', 'copper', 'vitamin-a', 'vitamin-c', 'uric-acid',
  'bilirubin-total', 'bilirubin-direct', 'free-t3', 'testosterone-free', 'aldosterone'].map((k) => S + k);

// 4.105.0: what each envelope does against a power-of-ten misread of its item's number.rescale entries
// (CONVERSATION.md § A value rescaled by its item: the shifted value is checked against number.plausible). Per entry,
// a typical value printed in `from` (an illustrative mid-reference figure, not a source) and two misreads:
// `unshifted`, the printed figure stored without the rescale (off by 1 / factor); `shifted`, a figure printed in the
// item's unit `to` read as `from` and rescaled (off by factor). true = outside the envelope (caught), false = inside
// (NOT caught, documented in the item's comment and BLOOD-CHEMISTRY.md § Plausible range). A change here is a
// reviewed diff.
const MISREADS = [
  // [item, from, factor, printed, caught unshifted, caught shifted]
  [S + 'calcium', 'mg/L', 0.1, 95, true, false],
  [S + 'phosphate', 'mg/L', 0.1, 35, false, false],
  [S + 'magnesium', 'mg/L', 0.1, 20, false, false],
  [S + 'vitamin-c', 'mg/L', 0.1, 10, false, false],
  [S + 'uric-acid', 'mg/L', 0.1, 50, false, false],
  [S + 'uric-acid', 'mg/L', 0.1, 60, true, false],
  [S + 'bilirubin-total', 'mg/L', 0.1, 8, false, true],
  [S + 'bilirubin-direct', 'mg/L', 0.1, 2, false, false],
  [S + 'zinc', 'mg/L', 100, 0.9, true, true],
  [S + 'zinc', 'ug/L', 0.1, 900, false, false],
  [S + 'copper', 'mg/L', 100, 1.0, true, true],
  [S + 'copper', 'ug/L', 0.1, 1000, true, false],
  [S + 'copper', 'ug/L', 0.1, 800, false, false],
  [S + 'vitamin-a', 'mg/L', 100, 0.5, true, true],
  [S + 'free-t3', 'pg/dL', 0.01, 320, true, true],
  [S + 'testosterone-free', 'ng/dL', 10, 10, false, true],
  [S + 'aldosterone', 'pg/mL', 0.1, 150, false, false]
];

// A minimal valid number item, for the schema and loader refusals.
const numberItem = (plausible) => ({
  version: 'v1',
  label: { en: 'x' },
  description: { en: 'x' },
  streamId: 'x',
  type: 'number',
  repeatable: 'any',
  variations: { eventType: { options: [{ value: C('mg-dl'), label: { en: 'mg/dL' } }, { value: C('mmol-l'), label: { en: 'mmol/L' } }] } },
  number: { plausible }
});
const SRC = { minSource: 'a source', maxSource: 'another source' };

describe('[PLAUS] number.plausible, the plausibility envelope per eventType', () => {
  describe('[PLAUS-SCHEMA] the published item schema', () => {
    const published = toBePublished().find((f) => f.filename === 'item.json').content;
    const numberBranch = published.allOf.find((b) => b.if.properties.type.const === 'number');
    const entry = Object.values(numberBranch.then.properties.number.properties.plausible.patternProperties)[0];

    it('[PLAUS-SCHEMA-1] declares number.plausible, derivedFrom included, since it describes the items in pack.json', () => {
      assert.deepStrictEqual(Object.keys(entry.properties).sort(), ['derivedFrom', 'max', 'maxSource', 'min', 'minSource']);
      assert.deepStrictEqual(entry.required, ['min', 'max']);
    });

    it('[PLAUS-SCHEMA-2] an entry carries both sources or derivedFrom, never both, never neither', () => {
      assert.doesNotThrow(() => checkItem(numberItem({ [C('mg-dl')]: { min: 1, max: 2, ...SRC } })));
      assert.doesNotThrow(() => checkItem(numberItem({ [C('mg-dl')]: { min: 1, max: 2, derivedFrom: C('mmol-l') } })));
      assert.throws(() => checkItem(numberItem({ [C('mg-dl')]: { min: 1, max: 2, ...SRC, derivedFrom: C('mmol-l') } })), /invalid/);
      assert.throws(() => checkItem(numberItem({ [C('mg-dl')]: { min: 1, max: 2, minSource: 'a', derivedFrom: C('mmol-l') } })), /invalid/);
      assert.throws(() => checkItem(numberItem({ [C('mg-dl')]: { min: 1, max: 2 } })), /invalid/);
      assert.throws(() => checkItem(numberItem({ [C('mg-dl')]: { min: 1, max: 2, minSource: 'a' } })), /invalid/);
    });

    it('[PLAUS-SCHEMA-3] closed: no other field, no key that is not an eventType id', () => {
      assert.throws(() => checkItem(numberItem({ [C('mg-dl')]: { min: 1, max: 2, ...SRC, unit: 'mg/dL' } })), /invalid/);
      assert.throws(() => checkItem(numberItem({ 'mg/dL': { min: 1, max: 2, ...SRC } })), /invalid/);
      assert.throws(() => checkItem(numberItem({ [C('mg-dl')]: { min: '1', max: 2, ...SRC } })), /invalid/);
    });

    it('[PLAUS-SCHEMA-4] never empty: minProperties 1', () => {
      assert.throws(() => checkItem(numberItem({})), /must NOT have fewer than 1 properties/);
    });
  });

  describe('[PLAUS-AUTH] what an author may write', () => {
    it('[PLAUS-AUTH-1] an authored derivedFrom is refused (the loader sets it)', () => {
      assert.throws(() => checkPlausibleAuthored('x', numberItem({ [C('mmol-l')]: { min: 1, max: 2, derivedFrom: C('mg-dl') } })), /declares "derivedFrom"/);
      assert.throws(() => checkPlausibleAuthored('x', numberItem({ [C('mmol-l')]: { min: 1, max: 2, ...SRC, derivedFrom: C('mg-dl') } })), /declares "derivedFrom"/);
    });

    it('[PLAUS-AUTH-2] each authored bound names its source', () => {
      assert.throws(() => checkPlausibleAuthored('x', numberItem({ [C('mg-dl')]: { min: 1, max: 2, minSource: 'a' } })), /needs "maxSource"/);
      assert.throws(() => checkPlausibleAuthored('x', numberItem({ [C('mg-dl')]: { min: 1, max: 2, minSource: ' ', maxSource: 'b' } })), /needs "minSource"/);
      assert.doesNotThrow(() => checkPlausibleAuthored('x', numberItem({ [C('mg-dl')]: { min: 1, max: 2, ...SRC } })));
    });

    it('[PLAUS-AUTH-3] only on a number item, and never empty', () => {
      assert.throws(() => checkPlausibleAuthored('x', { ...numberItem({ [C('mg-dl')]: { min: 1, max: 2, ...SRC } }), type: 'slider' }), /only a "number" item/);
      assert.throws(() => checkPlausibleAuthored('x', numberItem({})), /at least one eventType/);
      assert.doesNotThrow(() => checkPlausibleAuthored('x', { type: 'number' }));
    });
  });

  describe('[PLAUS-ROUND] outward rounding to 4 significant figures', () => {
    it('[PLAUS-ROUND-1] a minimum rounds down, a maximum up', () => {
      assert.strictEqual(roundOutward(0.0197619, 'down'), 0.01976);
      assert.strictEqual(roundOutward(0.0197619, 'up'), 0.01977);
      assert.strictEqual(roundOutward(47.68584, 'up'), 47.69);
      assert.strictEqual(roundOutward(47.68584, 'down'), 47.68);
      assert.strictEqual(roundOutward(6523.92, 'up'), 6524);
      assert.strictEqual(roundOutward(6523.92, 'down'), 6523);
      assert.strictEqual(roundOutward(380.77783, 'up'), 380.8);
      assert.strictEqual(roundOutward(123456, 'up'), 123500);
      assert.strictEqual(roundOutward(123456, 'down'), 123400);
    });

    it('[PLAUS-ROUND-2] a value already on 4 figures stays, floating-point noise included', () => {
      assert.strictEqual(roundOutward(0.12930000000000003, 'up'), 0.1293);
      assert.strictEqual(roundOutward(0.12929999999999997, 'down'), 0.1293);
      assert.strictEqual(roundOutward(5 * 0.02586, 'down'), 0.1293);
      assert.strictEqual(roundOutward(5 * 0.02586, 'up'), 0.1293);
      assert.strictEqual(roundOutward(0.1 * 88.4, 'down'), 8.84);
      assert.strictEqual(roundOutward(1000, 'up'), 1000);
      assert.strictEqual(roundOutward(0.001, 'down'), 0.001);
      assert.strictEqual(roundOutward(0, 'down'), 0);
    });

    it('[PLAUS-ROUND-3] negative values round away from the inside too (floor / ceil)', () => {
      assert.strictEqual(roundOutward(-1.23456, 'down'), -1.235);
      assert.strictEqual(roundOutward(-1.23456, 'up'), -1.234);
    });
  });

  describe('[PLAUS-DERIVE] derivation through a direct factor only', () => {
    const ETS = [C('mg-dl'), C('mmol-l')];
    const UC = { factors: [{ from: C('mg-dl'), to: C('mmol-l'), factor: 0.02586, source: 's' }] };

    it('[PLAUS-DERIVE-1] from `from` to `to`: × factor, outward, derivedFrom set, no sources', () => {
      const out = derivePlausible('x', { [C('mg-dl')]: { min: 5, max: 1844, ...SRC } }, ETS, UC);
      assert.deepStrictEqual(Object.keys(out), ETS);
      assert.deepStrictEqual(out[C('mmol-l')], { min: 0.1293, max: 47.69, derivedFrom: C('mg-dl') });
    });

    it('[PLAUS-DERIVE-2] from `to` back to `from`: ÷ factor, outward', () => {
      const out = derivePlausible('x', { [C('mmol-l')]: { min: 0.13, max: 47.7, ...SRC } }, ETS, UC);
      // 0.13 / 0.02586 = 5.0270…, 47.7 / 0.02586 = 1844.5…
      assert.deepStrictEqual(out[C('mg-dl')], { min: 5.027, max: 1845, derivedFrom: C('mmol-l') });
    });

    it('[PLAUS-DERIVE-3] two authored eventTypes with a factor between them are refused: author one', () => {
      assert.throws(() => derivePlausible('x', { [C('mg-dl')]: { min: 5, max: 1844, ...SRC }, [C('mmol-l')]: { min: 0.1, max: 48, ...SRC } }, ETS, UC), /which have a factor/);
    });

    it('[PLAUS-DERIVE-4] no chains: A-B and B-C factors do not derive C from A, so the item is left partly covered and refused', () => {
      const ets = [C('ng-dl'), C('ug-l'), C('nmol-l')];
      const uc = {
        factors: [
          { from: C('ng-dl'), to: C('ug-l'), factor: 0.01, source: 's' },
          { from: C('ug-l'), to: C('nmol-l'), factor: 3.467, source: 's' }
        ]
      };
      const out = derivePlausible('x', { [C('ng-dl')]: { min: 1, max: 100, ...SRC } }, ets, uc);
      assert.strictEqual(out[C('nmol-l')], undefined);
      assert.throws(() => checkPlausible('x', { number: { plausible: out } }, ets), /but not concentration\/nmol-l/);
    });

    it('[PLAUS-DERIVE-5] a pair with no factor (notConvertible or none) is hand-authored, with sources', () => {
      const ets = [C('ug-l'), C('uiu-ml')];
      const uc = { notConvertible: [{ from: C('ug-l'), to: C('uiu-ml'), reason: 'r' }] };
      const authored = { [C('ug-l')]: { min: 1, max: 2, ...SRC }, [C('uiu-ml')]: { min: 10, max: 20, ...SRC } };
      const out = derivePlausible('x', authored, ets, uc);
      assert.deepStrictEqual(out, authored);
      assert.doesNotThrow(() => checkPlausible('x', { number: { plausible: out } }, ets));
    });

    it('[PLAUS-DERIVE-6] an eventType with factors to two authored eventTypes is ambiguous and refused', () => {
      const ets = [C('ng-dl'), C('ug-l'), C('nmol-l')];
      const uc = {
        factors: [
          { from: C('ng-dl'), to: C('nmol-l'), factor: 0.03467, source: 's' },
          { from: C('ug-l'), to: C('nmol-l'), factor: 3.467, source: 's' }
        ]
      };
      assert.throws(() => derivePlausible('x', { [C('ng-dl')]: { min: 1, max: 2, ...SRC }, [C('ug-l')]: { min: 0.01, max: 0.02, ...SRC } }, ets, uc), /ambiguous/);
    });
  });

  describe('[PLAUS-CHECK] loader checks on the published entries', () => {
    const ETS = [C('ng-dl'), C('nmol-l')];
    const both = (a, b) => ({ number: { plausible: { [C('ng-dl')]: { min: a[0], max: a[1], ...SRC }, [C('nmol-l')]: { min: b[0], max: b[1], derivedFrom: C('ng-dl') } } } });

    it('[PLAUS-CHECK-1] min < max', () => {
      assert.throws(() => checkPlausible('x', both([2, 2], [1, 3]), ETS), /min < max/);
      assert.throws(() => checkPlausible('x', both([3, 2], [1, 3]), ETS), /min < max/);
      assert.doesNotThrow(() => checkPlausible('x', both([1, 2], [1, 3]), ETS));
    });

    it('[PLAUS-CHECK-2] inside the eventType schema bounds (concentration/* has minimum 0)', () => {
      assert.throws(() => checkPlausible('x', both([-1, 2], [1, 3]), ETS), /below the eventType minimum 0/);
    });

    it('[PLAUS-CHECK-3] inside the item min / max when it declares them', () => {
      assert.throws(() => checkPlausible('x', { ...both([1, 50], [1, 3]), min: 0, max: 40 }, ETS), /above the item max 40/);
      assert.throws(() => checkPlausible('x', { ...both([1, 5], [1, 3]), min: 2 }, ETS), /below the item min 2/);
    });

    it('[PLAUS-CHECK-4] every eventType of the item or none, and no other key', () => {
      assert.throws(() => checkPlausible('x', { number: { plausible: { [C('ng-dl')]: { min: 1, max: 2, ...SRC } } } }, ETS), /but not concentration\/nmol-l/);
      assert.throws(() => checkPlausible('x', { number: { plausible: { ...both([1, 2], [1, 3]).number.plausible, [C('pmol-l')]: { min: 1, max: 2, ...SRC } } } }, ETS), /not one of the item's eventTypes/);
    });
  });

  describe('[PLAUS-ITEMS] the analytes of site-agents#94 (ten in 4.97.0, 17-OH progesterone in 4.98.0, DHEA-S and free T4 in 4.99.0), the thirteen rescaled items (4.105.0) and body-height (4.107.0)', () => {
    it('[PLAUS-ITEMS-1] twenty-eight items carry an envelope (glucose on its fasting and untimed items, body-height since 4.107.0), no other', () => {
      const carrying = Object.keys(itemsById).filter((k) => itemsById[k].number?.plausible).sort();
      assert.deepStrictEqual(carrying, Object.keys(ENVELOPES).sort());
    });

    it('[PLAUS-ITEMS-2] each envelope: the authored anchor with both sources, every other unit derived, as published', () => {
      for (const [key, { anchor: [et, min, max], derived }] of Object.entries(ENVELOPES)) {
        const item = itemsById[key];
        const p = item.number.plausible;
        assert.deepStrictEqual(Object.keys(p), item.variations.eventType.options.map((o) => o.value), `${key}: in the item's unit order`);
        assert.strictEqual(p[et].min, min, key);
        assert.strictEqual(p[et].max, max, key);
        assert.ok(p[et].minSource && p[et].maxSource, `${key}: both sources`);
        assert.strictEqual(p[et].derivedFrom, undefined, key);
        for (const [d, [dMin, dMax]] of Object.entries(derived)) {
          assert.deepStrictEqual(p[d], { min: dMin, max: dMax, derivedFrom: et }, `${key} ${d}`);
        }
        assert.strictEqual(Object.keys(p).length, 1 + Object.keys(derived).length, key);
      }
    });

    it('[PLAUS-ITEMS-3] every derived envelope contains the exact conversion of the authored one, within one 4-figure step', () => {
      for (const [key, { anchor: [et, min, max], derived }] of Object.entries(ENVELOPES)) {
        const factors = itemsById[key].unitConversions.factors;
        for (const [d, [dMin, dMax]] of Object.entries(derived)) {
          const f = factors.find((x) => (x.from === et && x.to === d) || (x.from === d && x.to === et));
          assert.ok(f, `${key}: a direct factor ${et} ↔ ${d}`);
          const conv = (v) => (f.from === et ? v * f.factor : v / f.factor);
          const step = (v) => 10 ** (Math.floor(Math.log10(v)) - 3);
          assert.ok(dMin <= conv(min) * (1 + 1e-12) && conv(min) - dMin < step(conv(min)), `${key} ${d} min ${dMin} vs ${conv(min)}`);
          assert.ok(dMax >= conv(max) * (1 - 1e-12) && dMax - conv(max) < step(conv(max)) * 1.0001, `${key} ${d} max ${dMax} vs ${conv(max)}`);
        }
      }
    });

    it('[PLAUS-ITEMS-4] out: reverse T3, capillary glucose', () => {
      for (const key of [S + 'reverse-t3', 'body-blood-glucose-capillary']) {
        assert.ok(itemsById[key], `${key} exists`);
        assert.strictEqual(itemsById[key].number?.plausible, undefined, key);
      }
    });

    it('[PLAUS-ITEMS-5] glucose: the untimed item authors its own envelope, the same as fasting (no inheritance)', () => {
      const f = itemsById[S + 'glucose-fasting'].number.plausible;
      const r = itemsById[S + 'glucose-random'].number.plausible;
      assert.notStrictEqual(f, r);
      assert.deepStrictEqual(f, r);
    });

    it('[PLAUS-ITEMS-6] the published items validate against the published schema, derived entries included', () => {
      for (const key of Object.keys(ENVELOPES)) assert.doesNotThrow(() => checkItem(itemsById[key], key));
    });

    it('[PLAUS-ITEMS-7] the Ito cross-check falls inside: free T4 160.0 pmol/L (Ito 2020, ultrafiltration LC-MS/MS)', () => {
      const { min, max } = itemsById[S + 'free-t4'].number.plausible[C('pmol-l')];
      const ito = 160.0;
      assert.ok(min <= ito && ito <= max);
    });

    it('[PLAUS-ITEMS-8] 4.105.0 cross-checks fall inside: the next highest values found, cited in the definitions', () => {
      const inside = (key, et, v) => {
        const { min, max } = itemsById[S + key].number.plausible[C(et)];
        assert.ok(min <= v && v <= max, `${key} ${et} ${v} in [${min}, ${max}]`);
      };
      inside('calcium', 'mmol-l', 7.6); // Keeling 1987, fatal hyperparathyroid crisis
      inside('bilirubin-total', 'mg-dl', 75.7); // Place 2007
      inside('bilirubin-total', 'mg-dl', 63.71); // Garegrat 2021, the direct bilirubin case's total
      inside('magnesium', 'mg-dl', 41.2); // Tofil 2005
      inside('testosterone-free', 'pg-ml', 423); // Bhasin 2005, equilibrium dialysis
      inside('uric-acid', 'mg-dl', 47.6); // Kim 2017, Table 1, day 1
      inside('bilirubin-total', 'mg-dl', 59.7); // Costa 2006, sickle-cell intrahepatic cholestasis
      inside('bilirubin-direct', 'mg-dl', 0.04); // Abbott K022180, LoQ
      inside('aldosterone', 'ng-dl', 623.5); // Okubo 2016, the same patient by LC-MS/MS
      inside('aldosterone', 'ng-dl', 1.45); // K130321, immunoassay LoD
      inside('aldosterone', 'pmol-l', 20); // Le Goff 2018, LC-MS/MS LoD 0.02 nmol/L
    });

    it('[PLAUS-ITEMS-9] direct bilirubin never exceeds total: its maximum sits under the total one, per unit', () => {
      // only the maximum: the direct minimum (0.01 mg/dL, one assay's detection limit) sits below the total minimum
      // (0.1 mg/dL, another assay's), which is two assays' limits, not a direct value above a total one
      const t = itemsById[S + 'bilirubin-total'].number.plausible;
      const d = itemsById[S + 'bilirubin-direct'].number.plausible;
      for (const et of [C('mg-dl'), C('umol-l')]) assert.ok(d[et].max <= t[et].max, et);
    });

    it('[PLAUS-ITEMS-10] body-height (4.107.0): its sources\' own prints inside, and both misreads of the cm rescale caught', () => {
      const p = itemsById['body-height'].number.plausible;
      const inside = (et, v) => p[et].min <= v && v <= p[et].max;
      assert.ok(inside('length/m', 0.22), 'Shitara 2021, 22 cm');
      assert.ok(inside('length/m', 2.72), 'Wadlow, 2.72 m as Guinness prints it');
      assert.ok(inside('length/ft', 107.1 / 12), 'Wadlow, 8 ft 11.1 in as measured');
      assert.ok(inside('length/ft', 0.22 / 0.3048), 'Shitara 2021, in ft');
      assert.strictEqual(itemsById['body-height'].number.rescale.length, 1);
      const [{ from, to, factor }] = itemsById['body-height'].number.rescale;
      assert.deepStrictEqual([from, to, factor], ['cm', 'length/m', 0.01]);
      // an adult and a newborn: rescaled right inside; unshifted (175 cm stored as 175 m) and shifted (1.75 m read as cm) out
      for (const printed of [175, 50]) {
        assert.ok(inside(to, printed * factor), `${printed} cm rescaled`);
        assert.ok(!inside(to, printed), `${printed} cm stored unshifted`);
        assert.ok(!inside(to, printed * factor * factor), `${printed * factor} m read as cm`);
      }
    });
  });

  describe('[PLAUS-RESCALE] 4.105.0: an envelope against a power-of-ten misread of its item\'s number.rescale', () => {
    const outside = (key, to, v) => {
      const { min, max } = itemsById[key].number.plausible[to];
      return v < min || v > max;
    };
    const entryOf = (key, from) => itemsById[key].number.rescale.find((e) => e.from === from);

    it('[PLAUS-RESCALE-1] every rescale entry of the thirteen 4.105.0 items is listed, with its item\'s factor', () => {
      const keys = [...new Set(MISREADS.map(([k]) => k))];
      assert.deepStrictEqual(keys.sort(), [...RESCALED_4_105].sort());
      for (const key of keys) {
        for (const e of itemsById[key].number.rescale) {
          assert.ok(MISREADS.some(([k, from]) => k === key && from === e.from), `${key} ${e.from} listed`);
        }
      }
      for (const [key, from, factor] of MISREADS) {
        const e = entryOf(key, from);
        assert.ok(e, `${key}: an entry from ${from}`);
        assert.strictEqual(e.factor, factor, `${key} ${from}`);
      }
    });

    it('[PLAUS-RESCALE-2] the value rescaled right is inside its envelope', () => {
      for (const [key, from, factor, printed] of MISREADS) {
        const { to } = entryOf(key, from);
        assert.strictEqual(outside(key, to, printed * factor), false, `${key}: ${printed} ${from} rescaled`);
      }
    });

    it('[PLAUS-RESCALE-3] unshifted (the rescale missed, off by 1 / factor) and shifted (a figure in the item\'s unit read as `from`, off by factor): caught as documented', () => {
      for (const [key, from, factor, printed, caughtUnshifted, caughtShifted] of MISREADS) {
        const { to } = entryOf(key, from);
        const right = printed * factor;
        assert.strictEqual(outside(key, to, printed), caughtUnshifted, `${key}: ${printed} ${from} stored unshifted`);
        assert.strictEqual(outside(key, to, right * factor), caughtShifted, `${key}: ${right} in ${to} read as ${from}`);
      }
    });
  });
});
