const assert = require('assert');

// 4.90.0 (site-agents#80, #82, #84, #86): round 2 of missing analytes, the first set of urine chemistry, capillary
// glucose and walking sessions. See documentation/BLOOD-CHEMISTRY.md and PHYSICAL-ACTIVITY.md.

describe('[LABR2] analytes round 2, urine chemistry, capillary glucose, walking', () => {
  const { itemsById, findItemForEvent } = require('../src/items');
  const streams = require('../src/streams');
  const S = 'body-blood-serum-';
  const SERUM = {
    'uric-acid': [['concentration/mg-dl', '3084-1'], ['concentration/umol-l', '14933-6']],
    'creatine-kinase': [['catalytic-activity/u-l', '2157-6']],
    holotranscobalamin: [['concentration/pmol-l', '72160-5']],
    transferrin: [['concentration/mg-dl', '3034-6'], ['concentration/g-l', '3034-6']],
    procalcitonin: [['concentration/ug-l', '33959-8']],
    'igf-1': [['concentration/ug-l', '2484-4'], ['concentration/nmol-l', '29775-4']],
    'growth-hormone': [['concentration/ug-l', '2963-7']],
    'cystatin-c': [['concentration/mg-l', '33863-2']],
    'nt-probnp': [['concentration/pg-ml', '33762-6']],
    'troponin-i': [['concentration/ug-l', '10839-9'], ['concentration/pg-ml', '10839-9']],
    'troponin-i-hs': [['concentration/pg-ml', '89579-7']],
    afp: [['concentration/ug-l', '1834-1']],
    hcg: [['concentration/iu-l', '21198-7']],
    ammonia: [['concentration/umol-l', '16362-6']],
    'amylase-pancreatic': [['catalytic-activity/u-l', '1805-1']],
    aldolase: [['catalytic-activity/u-l', '1761-6']],
    ctx: [['concentration/pg-ml', '41171-0'], ['concentration/ug-l', '41171-0']],
    p1np: [['concentration/ug-l', '47255-5']]
  };
  const URINE = {
    sodium: [['concentration/mmol-l', '2955-3']],
    potassium: [['concentration/mmol-l', '2828-2']],
    chloride: [['concentration/mmol-l', '2078-4']],
    calcium: [['concentration/mmol-l', '2004-0']],
    phosphate: [['concentration/mmol-l', '13539-2']],
    urea: [['concentration/mmol-l', '22700-9']],
    protein: [['concentration/mg-l', '2888-6'], ['concentration/g-l', '2888-6']],
    albumin: [['concentration/mg-l', '1754-1']]
  };
  const OTHER = {
    'body-blood-rbc-folate': [['concentration/ug-l', '2283-0'], ['concentration/nmol-l', '14731-4']],
    'body-blood-glucose-capillary': [['concentration/mg-dl', '41653-7'], ['concentration/mmol-l', '14743-9']],
    'body-blood-coagulation-thrombin-time': [['time/s', '3243-3']],
    'body-blood-coagulation-factor-viii': [['ratio/percent', '3209-4']],
    'body-blood-coagulation-factor-ix': [['ratio/percent', '3187-2']],
    'body-blood-coagulation-factor-xi': [['ratio/percent', '3226-8']],
    'body-blood-cbc-blasts': [['ratio/proportion', '26446-5']],
    'body-blood-cbc-promyelocytes': [['ratio/proportion', '26524-9']],
    'body-blood-cbc-plasma-cells': [['ratio/proportion', '13047-6']],
    'body-blood-cbc-immature-granulocytes': [['ratio/proportion', '38518-7']]
  };
  const ALL = {
    ...Object.fromEntries(Object.entries(SERUM).map(([k, v]) => [S + k, v])),
    ...Object.fromEntries(Object.entries(URINE).map(([k, v]) => ['body-urine-chemistry-' + k, v])),
    ...OTHER
  };
  const unitsOf = (item) => item.variations
    ? item.variations.eventType.options.map((o) => [o.value, o.loinc])
    : [[item.eventType, item.references.loinc[0]]];

  it('[LABR2-1] every item: its units in their permanent order, each with the code it stores', () => {
    assert.strictEqual(Object.keys(ALL).length, 36);
    for (const [key, units] of Object.entries(ALL)) {
      const item = itemsById[key];
      assert.ok(item, key);
      assert.strictEqual(item.type, 'number', key);
      assert.deepStrictEqual(unitsOf(item), units, key);
      assert.deepStrictEqual(item.references.loinc, [...new Set(units.map((u) => u[1]))], key);
      for (const [et] of units) assert.strictEqual(findItemForEvent(et, item.streamId), item, `${key} ${et}`);
    }
  });

  it('[LABR2-2] each sits on its own stream under its specimen (key = streamId)', () => {
    const parents = { [S]: 'body-blood-serum', 'body-urine-chemistry-': 'body-urine-chemistry', 'body-blood-cbc-': 'body-blood-cbc', 'body-blood-coagulation-': 'body-blood-coagulation', 'body-blood-rbc-': 'body-blood-rbc' };
    for (const key of Object.keys(ALL)) {
      assert.strictEqual(itemsById[key].streamId, key);
      const prefix = Object.keys(parents).find((p) => key.startsWith(p));
      assert.strictEqual(streams.streamsById[key].parentId, prefix ? parents[prefix] : 'body-blood', key);
    }
    assert.strictEqual(streams.streamsById['body-blood-glucose-capillary'].parentId, 'body-blood', 'capillary whole blood, placed like HbA1c');
  });

  it('[LABR2-3] the immature granulocytes: percentage and count on one stream, the stream labelled', () => {
    const stream = 'body-blood-cbc-immature-granulocytes';
    const count = itemsById[`${stream}-count`];
    assert.strictEqual(count.streamId, stream);
    assert.ok(!streams.streamsById[`${stream}-count`]);
    assert.deepStrictEqual(unitsOf(count), [['concentration/megacount-ml', '51584-1'], ['concentration/count-ul', '51584-1']]);
    assert.strictEqual(findItemForEvent('ratio/proportion', stream), itemsById[stream]);
    assert.strictEqual(findItemForEvent('concentration/count-ul', stream), count);
    assert.deepStrictEqual(streams.streamsById[stream].label, { en: 'Immature granulocytes', fr: 'Granulocytes immatures' });
    // the exported code is the methodless one; the automated-count codes are owned and never exported
    assert.deepStrictEqual(itemsById[stream].references.loincMethod, ['71695-1']);
    assert.deepStrictEqual(count.references.loincMethod, ['53115-2']);
  });

  it('[LABR2-4] an assay whose method changes the number is its own item: hs-troponin I beside troponin I', () => {
    const [std, hs] = [itemsById[S + 'troponin-i'], itemsById[S + 'troponin-i-hs']];
    assert.notStrictEqual(std.streamId, hs.streamId);
    assert.deepStrictEqual(hs.references, { loinc: ['89579-7'] });
    assert.deepStrictEqual(hs.number.display.suffix, { en: 'ng/L', fr: 'ng/L' });
    // capillary glucose is not a serum glucose item, and owns the glucometer codes only
    const owned = Object.values(itemsById).flatMap((i) => [...(i.references?.loinc || []), ...(i.references?.loincMethod || [])]);
    for (const code of ['2339-0', '15074-8', '41604-0', '14770-2', '59813-6', '30243-0', '19180-9', '53959-3', '49865-9', '68325-0', '53092-3', '48586-2', '1839-0']) assert.ok(!owned.includes(code), code);
    assert.strictEqual(itemsById['body-blood-glucose-capillary'].repeatable, 'unlimited');
  });

  it('[LABR2-9] owned codes (loincMethod) are import keys, never exported', () => {
    const OWNED = {
      'body-blood-cbc-blasts': ['709-6'],
      'body-blood-cbc-promyelocytes': ['783-1'],
      'body-blood-cbc-plasma-cells': ['79426-3'],
      'body-urine-chemistry-albumin': ['14957-5'],
      [S + 'hcg']: ['19080-1', '45194-8']
    };
    for (const [key, codes] of Object.entries(OWNED)) {
      const item = itemsById[key];
      assert.deepStrictEqual(item.references.loincMethod, codes, key);
      assert.deepStrictEqual(item.fhir.alsoMatch.map((c) => c.code), codes, key);
      assert.ok(!codes.includes(item.fhir.code.code), key);
    }
  });

  it('[LABR2-10] serum hCG is offered unticked, like the urine assay and the home pregnancy test', () => {
    assert.strictEqual(streams.streamsById[S + 'hcg'].consentOptIn, true);
    assert.strictEqual(streams.streamsById['body-urine-hormones-hcg'].consentOptIn, true);
    assert.strictEqual(itemsById[S + 'hcg-beta'], undefined);
    // no other stream of this release is opt-in
    for (const key of Object.keys(ALL)) if (key !== S + 'hcg') assert.strictEqual(streams.streamsById[key].consentOptIn, undefined, key);
  });

  it('[LABR2-5] factors: the molar ones match their molar mass, the others are exact', () => {
    const f = (key) => itemsById[key].unitConversions.factors;
    assert.deepStrictEqual(f(S + 'uric-acid').map((x) => [x.factor, x.molarMass]), [[59.48, 168.11]]);
    assert.strictEqual(Math.round(10000 / 168.11 * 100) / 100, 59.48);
    assert.deepStrictEqual(f(S + 'igf-1').map((x) => [x.factor, x.molarMass]), [[0.1307, 7648.7]]);
    assert.strictEqual(Math.round(1000 / 7648.7 * 10000) / 10000, 0.1307);
    assert.deepStrictEqual(f('body-blood-rbc-folate')[0].factor, itemsById[S + 'folate'].unitConversions.factors[0].factor);
    assert.deepStrictEqual(f('body-blood-glucose-capillary')[0].factor, itemsById[S + 'glucose-random'].unitConversions.factors[0].factor);
    assert.deepStrictEqual(f(S + 'transferrin').map((x) => x.factor), [0.01]);
    assert.deepStrictEqual(f(S + 'troponin-i').map((x) => x.factor), [1000]);
    assert.deepStrictEqual(f(S + 'ctx').map((x) => x.factor), [0.001]);
    assert.deepStrictEqual(f('body-urine-chemistry-protein').map((x) => x.factor), [0.001]);
  });

  it('[LABR2-6] the factor activities are stored as printed in %, like the Quick', () => {
    for (const n of ['viii', 'ix', 'xi']) {
      const item = itemsById[`body-blood-coagulation-factor-${n}`];
      assert.strictEqual(item.eventType, 'ratio/percent');
      assert.strictEqual(item.number.display.multiplier, undefined);
      assert.deepStrictEqual(item.fhir.value, { kind: 'quantity', units: { 'ratio/percent': '%' } });
    }
  });

  it('[LABR2-7] every block is Observation|laboratory under its own LOINC code', () => {
    for (const [key, units] of Object.entries(ALL)) {
      const fhir = itemsById[key].fhir;
      assert.deepStrictEqual([fhir.resourceType, fhir.category], ['Observation', 'laboratory'], key);
      const codes = fhir.code.from === 'eventType' ? Object.values(fhir.code.codings).map((c) => c.code) : [fhir.code.code];
      assert.deepStrictEqual([...new Set(codes)], [...new Set(units.map((u) => u[1]))], key);
    }
  });

  it('[LABR2-8] walking: a presence marker and its graded twin on one stream, as the nine sports', () => {
    const [presence, graded] = [itemsById['activity-walking'], itemsById['activity-walking-intensity']];
    assert.strictEqual(presence.deprecated, true);
    assert.strictEqual(graded.deprecated, undefined);
    assert.deepStrictEqual([presence.streamId, graded.streamId], ['activity-walking', 'activity-walking']);
    assert.deepStrictEqual([presence.eventType, graded.eventType], ['activity/plain', 'ratio/proportion']);
    assert.deepStrictEqual(graded.options.map((o) => o.value), itemsById['activity-jogging-intensity'].options.map((o) => o.value));
    assert.strictEqual(streams.streamsById['activity-walking'].parentId, 'activity');
    assert.deepStrictEqual(graded.fhir.value.codings.map((c) => c.code), ['LA11834-1', '870595007']);
    assert.strictEqual(graded.fhir.value.component.absent, 'activity-walking');
  });
});
