const assert = require('assert');
const Ajv = require('ajv');

// Coded conditions (plan 115 GAP H-6, 4.1.0): `condition/coded-v1` carries an optional clinical status and the item a
// duration block (time + duration = abatement). See documentation/CONDITION.md § status and abatement.

describe('[COND] condition-coded status and abatement', () => {
  const { itemsById } = require('../src/items');
  const { eventTypesById } = require('../src/eventTypes');
  const { readLock } = require('../src/fhir');

  const STATUSES = ['active', 'recurrence', 'relapse', 'inactive', 'remission', 'resolved'];
  const SELECTION = {
    condition: {
      label: { en: 'Endometriosis' },
      codes: [{ code: '129103003', system: 'SNOMED-CT', source: { key: 'SNOMED-CT-HDS' }, hdsId: 'S:SNOMED-CT/k:SNOMED-CT-HDS/C:129103003' }]
    }
  };
  let validate;
  before(() => {
    const ajv = new Ajv({ strict: false, allErrors: true });
    validate = ajv.compile(eventTypesById('condition/coded-v1'));
  });

  it('[COND-1] status is optional and one of the six FHIR condition-clinical codes', () => {
    assert.ok(validate(SELECTION), 'no status: the events written before 4.1.0');
    for (const status of STATUSES) assert.ok(validate({ ...SELECTION, status }), status);
    assert.ok(!validate({ ...SELECTION, status: 'ongoing' }), 'not a FHIR code');
    assert.ok(!validate({ ...SELECTION, status: null }), 'null is not "not stated"');
    const schema = eventTypesById('condition/coded-v1');
    assert.deepStrictEqual(schema.required, ['condition']);
    assert.deepStrictEqual(schema.properties.status.enum, STATUSES);
  });

  it('[COND-2] the duration block: optional, never null (no duration is abatement unknown, not ongoing)', () => {
    assert.deepStrictEqual(itemsById['condition-coded'].duration, { mandatory: false, canBeNull: false, maxSeconds: 100 * 365 * 86400 });
    assert.strictEqual(itemsById['procedure-coded'].duration, undefined, 'procedure-coded: a procedure has no abatement');
  });

  it('[COND-2b] finding-coded: optional duration, null while a status is held (4.107.0, FINDING.md)', () => {
    assert.deepStrictEqual(itemsById['finding-coded'].duration, { mandatory: false, canBeNull: true, maxSeconds: 50 * 365 * 86400 });
  });

  it('[COND-3] the fhir block, the scope entry and the lock are the 4.0.x ones', () => {
    const item = itemsById['condition-coded'];
    assert.strictEqual(item.eventType, 'condition/coded-v1');
    assert.deepStrictEqual(item.fhir.code, { from: 'datasource', field: 'condition' });
    assert.strictEqual(item.fhir.value, undefined);
    assert.deepStrictEqual(readLock().streams.condition, { pair: 'Condition|problem-list-item', parent: null, items: ['condition-coded'] });
  });
});

// 4.83.0 (plan 133): `codes[].hdsId` is optional on condition/coded-v1 only, so an importer copying a source coding
// can write it as it is. See documentation/CONDITION.md § `codes[].hdsId`: who writes it, who may omit it.
describe('[COND-HDSID] condition codes without hdsId', () => {
  const { eventTypesById } = require('../src/eventTypes');
  let ajv;
  before(() => { ajv = new Ajv({ strict: false, allErrors: true }); });
  const valid = (type, content) => ajv.validate(eventTypesById(type), content);
  const withCodes = (codes) => ({ condition: { label: { en: 'Endometriosis' }, codes } });

  it('[COND-HDSID-1] a code without hdsId is valid (an imported source coding)', () => {
    assert.ok(valid('condition/coded-v1', withCodes([{ system: 'SNOMED-CT', code: '129103003' }])));
    assert.ok(valid('condition/coded-v1', withCodes([{ system: 'SNOMED-CT', code: '129103003' }, { system: 'ICD-10', code: 'N80.9' }])), 'SNOMED CT and ICD-10');
    assert.ok(valid('condition/coded-v1', withCodes([{ system: 'ICD-10', code: 'N80.9' }])), 'ICD-10 only');
  });

  it('[COND-HDSID-2] a code with its hdsId is still valid (a datasets-service selection)', () => {
    assert.ok(valid('condition/coded-v1', withCodes([{ code: '129103003', system: 'SNOMED-CT', source: { key: 'SNOMED-CT-HDS' }, hdsId: 'S:SNOMED-CT/k:SNOMED-CT-HDS/C:129103003' }])));
    assert.ok(!valid('condition/coded-v1', withCodes([{ code: '129103003', system: 'SNOMED-CT', hdsId: 7 }])), 'hdsId stays a string');
  });

  it('[COND-HDSID-3] a code still needs its code and its system', () => {
    assert.ok(!valid('condition/coded-v1', withCodes([{ system: 'SNOMED-CT' }])), 'no code');
    assert.ok(!valid('condition/coded-v1', withCodes([{ code: '129103003' }])), 'no system');
    assert.ok(!valid('condition/coded-v1', withCodes([{ code: '129103003', hdsId: 'S:SNOMED-CT/k:SNOMED-CT-HDS/C:129103003' }])), 'an hdsId does not replace the system');
  });

  it('[COND-HDSID-4] the schema change is the required list only', () => {
    const codeItem = eventTypesById('condition/coded-v1').properties.condition.properties.codes.items;
    assert.deepStrictEqual(codeItem.required, ['code', 'system']);
    assert.strictEqual(codeItem.properties.hdsId.type, 'string', 'the property is kept');
    assert.strictEqual(codeItem.additionalProperties, undefined);
    assert.deepStrictEqual(eventTypesById('condition/coded-v1').properties.condition.required, ['label', 'codes']);
  });

  it('[COND-HDSID-5] treatment, procedure, finding, allergy and medication codes still require hdsId', () => {
    const siblings = {
      'treatment/coded-v1': 'regimen',
      'procedure/coded-v1': 'procedure',
      'finding/coded-v1': 'finding',
      'allergy/coded-v1': 'allergen',
      'medication/coded-v1': 'drug',
      'medication/prescription-v1': 'drug'
    };
    for (const [type, field] of Object.entries(siblings)) {
      const fieldSchema = eventTypesById(type).properties[field];
      assert.deepStrictEqual(fieldSchema.properties.codes.items.required, ['code', 'system', 'hdsId'], type);
      assert.ok(!ajv.validate(fieldSchema, { label: { en: 'X' }, codes: [{ system: 'SNOMED-CT', code: '1' }] }), `${type}: a code without hdsId is invalid`);
      assert.ok(ajv.validate(fieldSchema, { label: { en: 'X' }, codes: [{ system: 'SNOMED-CT', code: '1', hdsId: 'h' }] }), `${type}: with hdsId`);
    }
  });
});
