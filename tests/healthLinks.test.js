const assert = require('assert');
const fs = require('fs');
const path = require('path');
const AjvDraft04 = require('ajv-draft-04');
const addFormats = require('ajv-formats');

// SMART Health Links (plan 133 Part D): one `system` item on a `health-links` root with no child, one closed
// eventType. See documentation/HEALTH-LINKS.md.

const FULL = {
  label: 'For Dr Martin',
  exp: 1767225600,
  scopeKeys: ['MedicationStatement', 'AllergyIntolerance', 'Condition|problem-list-item'],
  demographics: true,
  passcode: { kid: 'k1', salt: 'c2FsdHNhbHRzYWx0c2FsdA', iter: 100000, verifier: 'dmVyaWZpZXJ2ZXJpZmllcnZlcmlmaWVy' },
  attempts: { max: 10, left: 9 },
  accessId: 'cm0accesslink000000000001',
  apiAccessId: 'cm0accessapi0000000000001',
  opened: { count: 3, lastAt: 1766620800, lastRecipient: 'Clinique du Lac' }
};
const MINIMAL = {
  label: 'Trip',
  exp: 1767225600,
  scopeKeys: ['AllergyIntolerance'],
  demographics: false,
  accessId: 'cm0accesslink000000000002'
};

describe('[SHL] Shared health links: health-links (plan 133)', () => {
  const { itemsById, findItemForEvent, checkItemVsEvenType } = require('../src/items');
  const streams = require('../src/streams');
  const { eventTypesById } = require('../src/eventTypes');

  describe('[SHL-STR] stream', () => {
    it('[SHL-STR-1] health-links is a root with no children, localised and explicitGrantOnly', () => {
      const root = streams.streamsById['health-links'];
      assert.ok(root, 'health-links must exist');
      assert.strictEqual(root.parentId, null);
      assert.ok(streams.roots.find((r) => r.id === 'health-links'));
      assert.ok(!root.children || root.children.length === 0, 'records sit on the root: no child stream');
      assert.strictEqual(root.name, 'Shared health links');
      assert.strictEqual(root.label.en, root.name);
      assert.ok(root.label.fr && root.description.en && root.description.fr);
      assert.strictEqual(root.explicitGrantOnly, true, 'no * grant reaches the records');
      const de = require('../src/l10n').loadLocales().locales.de['streamsTree.json'];
      assert.ok(de['[id="health-links"]/label'] && de['[id="health-links"]/description']);
    });
  });

  describe('[SHL-ITM] item', () => {
    it('[SHL-ITM-1] health-link loads as a system item on the root', () => {
      const item = itemsById['health-link'];
      assert.ok(item, 'health-link must exist');
      assert.strictEqual(item.type, 'system');
      assert.strictEqual(item.streamId, 'health-links');
      assert.strictEqual(item.eventType, 'health-link/shl-v1');
      assert.strictEqual(item.repeatable, 'any');
      assert.ok(item.label.fr && item.description.fr, 'label and description are localised');
      const es = require('../src/l10n').loadLocales().locales.es['items.json'];
      assert.ok(es['health-link/label'] && es['health-link/description']);
      assert.strictEqual(checkItemVsEvenType('health-link', item, eventTypesById('health-link/shl-v1')), true);
    });

    it('[SHL-ITM-2] an event on health-links resolves to health-link', () => {
      assert.strictEqual(findItemForEvent('health-link/shl-v1', 'health-links'), itemsById['health-link']);
    });

    it('[SHL-ITM-3] no fhir block, and no SMART scope reaches the root', () => {
      assert.strictEqual(itemsById['health-link'].fhir, undefined);
      const lock = JSON.parse(fs.readFileSync(path.join(__dirname, '../definitions/fhir/scopes.lock.json'), 'utf-8'));
      assert.ok(!JSON.stringify(lock).includes('health-link'), 'the SMART scope lock names no health-links stream');
    });
  });

  describe('[SHL-ET] health-link/shl-v1', () => {
    let validate;

    before(() => {
      // Validate under the cores' flavour (ajv-draft-04): the schema must stay in the portable subset.
      const ajv = new AjvDraft04({ strict: false, allErrors: true, coerceTypes: false, validateFormats: true, logger: false });
      addFormats(ajv);
      validate = ajv.compile(eventTypesById('health-link/shl-v1'));
    });

    it('[SHL-ET-1] accepts a full and a minimal record', () => {
      assert.ok(validate(FULL), JSON.stringify(validate.errors));
      assert.ok(validate(MINIMAL), JSON.stringify(validate.errors));
      assert.ok(validate({ ...MINIMAL, opened: { count: 0, lastAt: 1766620800 } }), JSON.stringify(validate.errors));
      assert.ok(validate({ ...MINIMAL, label: 'x'.repeat(80) }));
    });

    it('[SHL-ET-2] refuses a missing required key and any extra key', () => {
      for (const key of ['label', 'exp', 'scopeKeys', 'demographics', 'accessId']) {
        const record = { ...MINIMAL };
        delete record[key];
        assert.ok(!validate(record), `${key} is required`);
      }
      for (const key of ['k', 'id', 'token', 'flags', 'files', 'disabled', 'v', 'families']) {
        assert.ok(!validate({ ...MINIMAL, [key]: 'x' }), `${key} must be refused`);
      }
      assert.ok(!validate({ ...MINIMAL, opened: { count: 1, lastAt: 1766620800, recipient: 'x' } }));
      assert.ok(!validate({ ...MINIMAL, opened: {} }), 'opened needs count and lastAt');
      assert.ok(!validate({ ...MINIMAL, opened: { count: 1 } }));
    });

    it('[SHL-ET-3] refuses an empty or too-long label and bad scope keys', () => {
      assert.ok(!validate({ ...MINIMAL, label: '' }));
      assert.ok(!validate({ ...MINIMAL, label: 'x'.repeat(81) }));
      assert.ok(!validate({ ...MINIMAL, scopeKeys: [] }));
      assert.ok(!validate({ ...MINIMAL, scopeKeys: ['Immunization', 'Immunization'] }));
      assert.ok(!validate({ ...MINIMAL, scopeKeys: [''] }));
      assert.ok(!validate({ ...MINIMAL, opened: { count: 1, lastAt: 1766620800, lastRecipient: 'x'.repeat(81) } }));
    });

    it('[SHL-ET-4] refuses a bad passcode or attempts object', () => {
      const attempts = { max: 10, left: 10 };
      const passcode = FULL.passcode;
      assert.ok(!validate({ ...MINIMAL, attempts, passcode: { ...passcode, iter: 0 } }));
      assert.ok(!validate({ ...MINIMAL, attempts, passcode: { ...passcode, iter: 1.5 } }));
      assert.ok(!validate({ ...MINIMAL, attempts, passcode: { kid: 'k1', salt: 's', iter: 1 } }));
      assert.ok(!validate({ ...MINIMAL, attempts, passcode: { ...passcode, passcode: '123456' } }));
      assert.ok(!validate({ ...MINIMAL, passcode, attempts: { max: 10, left: -1 } }));
      assert.ok(!validate({ ...MINIMAL, passcode, attempts: { max: 10 } }));
      assert.ok(!validate({ ...MINIMAL, passcode, attempts: { max: 0, left: 0 } }), 'max is at least 1');
      assert.ok(validate({ ...MINIMAL, passcode, attempts: { max: 10, left: 0 } }), 'a locked link is a valid record');
    });

    it('[SHL-ET-5] passcode and attempts come together', () => {
      assert.ok(!validate({ ...MINIMAL, passcode: FULL.passcode }));
      assert.ok(!validate({ ...MINIMAL, attempts: FULL.attempts }));
    });

    it('[SHL-ET-7] times are Unix seconds: a string, a negative or a millisecond time is refused', () => {
      assert.ok(!validate({ ...MINIMAL, exp: '1767225600' }));
      assert.ok(!validate({ ...MINIMAL, exp: -1 }));
      assert.ok(!validate({ ...MINIMAL, exp: 1767225600000 }), 'millisecond exp');
      assert.ok(!validate({ ...MINIMAL, opened: { count: 1, lastAt: 1766620800000 } }), 'millisecond lastAt');
      assert.ok(validate({ ...MINIMAL, exp: 100000000000 }));
    });

    it('[SHL-ET-6] uses no if/then (the cores compile draft-04)', () => {
      const text = JSON.stringify(eventTypesById('health-link/shl-v1'));
      assert.ok(!/"(if|then|else)"/.test(text));
    });
  });

  describe('[SHL-PACK] built pack.json', () => {
    let pack;

    before(() => {
      const packPath = path.join(__dirname, '../dist/pack.json');
      if (!fs.existsSync(packPath)) return; // npm run build has not run yet
      pack = JSON.parse(fs.readFileSync(packPath, 'utf-8'));
    });

    it('[SHL-PACK-1] the pack carries the item, the root and the eventType, and no SMART scope names them', () => {
      if (!pack) return;
      assert.strictEqual(pack.items['health-link']?.type, 'system');
      assert.ok(pack.streams.find((r) => r.id === 'health-links'), 'health-links root in pack');
      assert.ok(pack.eventTypes.types['health-link/shl-v1']);
      assert.ok(!JSON.stringify(pack.fhirScopes ?? {}).includes('health-link'), 'not in fhirScopes');
    });
  });
});
