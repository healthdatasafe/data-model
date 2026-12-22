const assert = require('assert');

// 4.96.0 (site-agents#90): five analytes of a reproductive-health clinic's panels. Four are items; the 24-hour urine
// iodine stays a coded result. See documentation/BLOOD-CHEMISTRY.md § Round 3.

describe('[LAB90] small dense LDL-C, whole-blood histamine, vitamin E, RBC omega-3 and omega-6, 24-hour urine iodine', () => {
  const { itemsById, findItemForEvent } = require('../src/items');
  const streams = require('../src/streams');
  const { labResultThemes } = require('../src/labResultThemes');
  const S = 'body-blood-serum-';
  const UNITS = {
    [S + 'cholesterol-ldl-small-dense']: [['concentration/mg-dl', '90364-1'], ['concentration/mmol-l', '96959-2']],
    [S + 'vitamin-e']: [['concentration/mg-l', '1823-4'], ['concentration/umol-l', '14590-4']],
    'body-blood-histamine': [['concentration/ug-l', '2415-8'], ['concentration/nmol-l', '46436-2']]
  };
  const FATTY = ['body-blood-rbc-fatty-acids-omega-3-total', 'body-blood-rbc-fatty-acids-omega-6-total'];
  const owned = () => {
    const map = new Map();
    for (const [key, item] of Object.entries(itemsById)) {
      for (const c of [...(item.references?.loinc || []), ...(item.references?.loincMethod || [])]) map.set(c, key);
    }
    return map;
  };

  it('[LAB90-1] the unit items: their units in their permanent order, each with the code it stores', () => {
    for (const [key, units] of Object.entries(UNITS)) {
      const item = itemsById[key];
      assert.ok(item, key);
      assert.strictEqual(item.type, 'number', key);
      assert.deepStrictEqual(item.variations.eventType.options.map((o) => [o.value, o.loinc]), units, key);
      assert.deepStrictEqual(item.references.loinc, units.map((u) => u[1]), key);
      assert.strictEqual(item.references.loincMethod, undefined, key);
      for (const [et] of units) assert.strictEqual(findItemForEvent(et, item.streamId), item, `${key} ${et}`);
      assert.deepStrictEqual(Object.values(item.fhir.code.codings).map((c) => c.code), units.map((u) => u[1]), key);
    }
  });

  it('[LAB90-2] each on its own stream under its specimen (key = streamId), none opt-in', () => {
    const parents = {
      [S + 'cholesterol-ldl-small-dense']: 'body-blood-serum',
      [S + 'vitamin-e']: 'body-blood-serum',
      'body-blood-histamine': 'body-blood',
      [FATTY[0]]: 'body-blood-rbc',
      [FATTY[1]]: 'body-blood-rbc'
    };
    for (const [key, parent] of Object.entries(parents)) {
      assert.strictEqual(itemsById[key].streamId, key);
      assert.strictEqual(streams.streamsById[key].parentId, parent, key);
      assert.strictEqual(streams.streamsById[key].consentOptIn, undefined, key);
      assert.deepStrictEqual([itemsById[key].fhir.resourceType, itemsById[key].fhir.category], ['Observation', 'laboratory'], key);
    }
    // a sibling of LDL cholesterol, not its child: a grant on LDL cholesterol does not read it
    assert.ok(!streams.streamsById[S + 'cholesterol-ldl'].children?.length);
  });

  it('[LAB90-3] factors: from the molar mass; small dense LDL takes the cholesterol factor', () => {
    const f = (key) => itemsById[key].unitConversions.factors;
    assert.deepStrictEqual(f(S + 'cholesterol-ldl-small-dense'), f(S + 'cholesterol-ldl'));
    assert.deepStrictEqual(f(S + 'vitamin-e').map((x) => [x.from, x.to, x.factor, x.molarMass]), [['concentration/mg-l', 'concentration/umol-l', 2.322, 430.72]]);
    assert.strictEqual(Math.round(1000 / 430.72 * 1000) / 1000, 2.322);
    assert.deepStrictEqual(f('body-blood-histamine').map((x) => [x.from, x.to, x.factor, x.molarMass]), [['concentration/ug-l', 'concentration/nmol-l', 8.997, 111.15]]);
    assert.strictEqual(Math.round(1000 / 111.15 * 1000) / 1000, 8.997);
  });

  it('[LAB90-4] RBC total omega-3 and omega-6: a share of the total fatty acids, 0..1 shown in %, no LOINC code', () => {
    // the keys say "total": the Omega-3 Index (EPA + DHA) is another observation, not modelled yet
    assert.strictEqual(itemsById['body-blood-rbc-fatty-acids-omega-3'], undefined);
    assert.strictEqual(itemsById['body-blood-rbc-fatty-acids-omega-6'], undefined);
    for (const key of FATTY) {
      const item = itemsById[key];
      assert.ok(/^Total omega-[36] fatty acids \(RBC\)$/.test(item.label.en), key);
      assert.strictEqual(item.eventType, 'ratio/proportion', key);
      assert.strictEqual(item.variations, undefined, key);
      assert.strictEqual(item.number.display.multiplier, 100, key);
      assert.deepStrictEqual(item.number.display.suffix, { en: '%', fr: '%' }, key);
      assert.strictEqual(item.references, undefined, key);
      assert.deepStrictEqual(item.fhir.code, { system: 'https://hds.ngo/fhir/CodeSystem/item', code: key, display: item.label.en }, key);
      assert.deepStrictEqual(item.fhir.value, { kind: 'scaled-quantity', units: { 'ratio/proportion': { unit: '%', factor: 100 } } }, key);
    }
    // the LOINC codes nearest to them state other observations, and none is owned
    const map = owned();
    for (const c of ['99620-7', '99621-5', '90911-9', '90915-0', '88998-0', '90910-1', '48382-6']) assert.ok(!map.has(c), `${c} is owned by ${map.get(c)}`);
  });

  it('[LAB90-5] histamine owns its DRUG/TOX molar code, so a result coded with it never lands on a drugs stream', () => {
    assert.strictEqual(owned().get('46436-2'), 'body-blood-histamine');
    assert.strictEqual(labResultThemes.codes['46436-2'], undefined);
    // other specimens and other tocopherols stay coded
    const map = owned();
    for (const c of ['2416-6', '34316-0', '2417-4', '33290-8', '47791-9', '29747-3', '63370-1', '59205-5', '11038-7', '59250-1', '74513-3']) assert.ok(!map.has(c), `${c} is owned by ${map.get(c)}`);
  });

  it('[LAB90-6] 24-hour urine iodine has no item: a timed collection stays on body-urine-coded, with no theme', () => {
    const map = owned();
    for (const c of ['2492-7', '25449-0', '26842-5', '25936-6', '2495-0', '34320-2']) {
      assert.ok(!map.has(c), `${c} is owned by ${map.get(c)}`);
      assert.strictEqual(labResultThemes.codes[c], undefined, c);
    }
    assert.ok(!Object.keys(itemsById).some((k) => /iodine/.test(k)));
    assert.ok(itemsById['body-urine-coded']);
  });
});
