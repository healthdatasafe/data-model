const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const AjvDraft04 = require('ajv-draft-04');

// clientData.hdsCuration (4.59.0): a third party curated a value's current version. See documentation/PROVENANCE.md
// § clientData.hdsCuration and documentation/CORRECTIONS.md § A correction and the live entry.

const keys = require('../src/schemas/clientDataKeys');
const { vocabulariesById } = require('../src/vocabularies');

const FLAVOURS = [
  ['draft-04 (the cores)', () => new AjvDraft04({ strict: false, allErrors: true, coerceTypes: false, logger: false })],
  ['draft-07', () => new Ajv({ strict: false, allErrors: true, coerceTypes: false, logger: false })]
];
const PORTABLE = /"(if|then|else|const|not|\$ref)"/;

const CURATOR = { activity: 'correct', role: 'health-educator', appliedBy: 'curator', accessId: 'ckq3w8n1x0900', recorded: 1773400000, reason: 'misread', changed: ['content'], replacesModified: 1773320000.5 };
const PERSON = { activity: 'correct', role: 'physician', appliedBy: 'person', basedOn: 'ckq3w8n1x0777', recorded: 1773400000, reason: 'method-rule', changed: ['time'] };
const CONFIRM = { activity: 'confirm', role: 'other', appliedBy: 'curator', accessId: 'ckq3w8n1x0901', recorded: 1773400000, changed: [] };
const APPLIED_ADD = { activity: 'confirm', role: 'health-educator', appliedBy: 'person', basedOn: 'ckq3w8n1x0778', recorded: 1773400000, changed: [] };

const doc = (file) => fs.readFileSync(path.join(__dirname, '../documentation', file), 'utf-8').replace(/\s+/g, ' ');

describe('[CUR] clientData.hdsCuration (4.59.0)', () => {
  for (const [flavour, make] of FLAVOURS) {
    describe(`[CUR-KEY] the schema, ${flavour}`, () => {
      let check;
      before(() => { check = make().compile(keys.hdsCuration); });

      it('[CUR-KEY-1] accepts a curator\'s correction and an applied correction', () => {
        for (const c of [
          CURATOR, PERSON, { ...PERSON, replacesModified: 1773320000 },
          { ...CURATOR, changed: ['type', 'content', 'time', 'duration', 'streamIds', 'clientData'] }
        ]) {
          assert.ok(check(c), JSON.stringify(c) + ' ' + JSON.stringify(check.errors));
        }
      });

      it('[CUR-KEY-2] refuses a missing field, an unknown code, free text, a previous value', () => {
        const without = (o, k) => { const c = { ...o }; delete c[k]; return c; };
        for (const bad of [
          ...['activity', 'role', 'appliedBy', 'recorded', 'reason', 'changed'].map((k) => without(CURATOR, k)),
          { ...CURATOR, activity: 'amend' }, { ...CURATOR, activity: 'verify' }, { ...CURATOR, role: 'researcher' }, { ...CURATOR, appliedBy: 'delegate' },
          { ...CURATOR, reason: 'typo' }, { ...CURATOR, changed: [] }, { ...CURATOR, changed: ['attachments'] }, { ...CURATOR, changed: ['content', 'content'] },
          { ...CURATOR, accessId: 'a b' }, { ...CURATOR, accessId: 'x'.repeat(65) }, { ...CURATOR, recorded: '1773400000' }, { ...CURATOR, recorded: -1 },
          { ...CURATOR, note: 'The stamp is green.' }, { ...CURATOR, previous: { content: 1 } }, { ...CURATOR, name: 'Dr X' }, [CURATOR], null
        ]) {
          assert.ok(!check(bad), JSON.stringify(bad));
        }
      });

      it('[CUR-KEY-3] a curator carries accessId and replacesModified, never basedOn; the person basedOn, never accessId', () => {
        const without = (o, k) => { const c = { ...o }; delete c[k]; return c; };
        for (const bad of [
          without(CURATOR, 'accessId'), without(CURATOR, 'replacesModified'), { ...CURATOR, basedOn: 'ckq3w8n1x0777' },
          without(PERSON, 'basedOn'), { ...PERSON, accessId: 'ckq3w8n1x0900' }
        ]) {
          assert.ok(!check(bad), JSON.stringify(bad));
        }
      });

      it('[CUR-KEY-8] a delegate\'s confirm (4.63.0): accessId and an empty changed, never reason, replacesModified or basedOn', () => {
        const without = (o, k) => { const c = { ...o }; delete c[k]; return c; };
        assert.ok(check(CONFIRM), JSON.stringify(check.errors));
        assert.ok(check({ ...CONFIRM, role: 'health-educator' }), JSON.stringify(check.errors));
        for (const bad of [
          ...['activity', 'role', 'appliedBy', 'accessId', 'recorded', 'changed'].map((k) => without(CONFIRM, k)),
          { ...CONFIRM, appliedBy: 'person' }, { ...CONFIRM, changed: ['content'] }, { ...CONFIRM, reason: 'misread' },
          { ...CONFIRM, replacesModified: 1773320000 }, { ...CONFIRM, basedOn: 'ckq3w8n1x0777' }, { ...CONFIRM, role: 'parent' },
          { ...CURATOR, activity: 'confirm' }, { ...PERSON, activity: 'confirm' }, without(PERSON, 'reason'), { ...PERSON, changed: [] }
        ]) {
          assert.ok(!check(bad), JSON.stringify(bad));
        }
      });

      it('[CUR-KEY-9] hdsExtraction.confirmedBy takes delegate (4.63.0) and contact (4.64.0), never another role', () => {
        const ext = make().compile(keys.hdsExtraction);
        const base = { engine: 'hds-reader', engineVersion: '0.9.0', kbVersion: '0.4.0', backend: 'bedrock:sonnet' };
        assert.ok(ext({ ...base, confirmedBy: 'delegate' }), JSON.stringify(ext.errors));
        assert.ok(ext({ ...base, confirmedBy: 'delegate', corrected: true }), JSON.stringify(ext.errors));
        assert.ok(ext({ ...base, confirmedBy: 'contact', corrected: true }), JSON.stringify(ext.errors));
        for (const role of ['professional', 'curator', 'health-educator']) assert.ok(!ext({ ...base, confirmedBy: role }), role);
      });

      it('[CUR-KEY-10] a contact\'s checked value she applied (4.64.0): confirm, person, basedOn, an empty changed', () => {
        assert.ok(check(APPLIED_ADD), JSON.stringify(check.errors));
        assert.ok(check({ ...APPLIED_ADD, role: 'other' }), JSON.stringify(check.errors));
      });

      it('[CUR-KEY-11] the applied add refuses accessId, reason, replacesModified, a non-empty changed, no basedOn', () => {
        const without = (o, k) => { const c = { ...o }; delete c[k]; return c; };
        for (const bad of [
          { ...APPLIED_ADD, accessId: 'ckq3w8n1x0900' }, { ...APPLIED_ADD, reason: 'misread' }, { ...APPLIED_ADD, replacesModified: 1773320000 },
          { ...APPLIED_ADD, changed: ['content'] }, without(APPLIED_ADD, 'basedOn'), without(APPLIED_ADD, 'changed'), { ...APPLIED_ADD, appliedBy: 'contact' }
        ]) {
          assert.ok(!check(bad), JSON.stringify(bad));
        }
      });
    });
  }

  describe('[CUR-SHAPE] pinned', () => {
    it('[CUR-KEY-4] closed, portable, these fields, these required', () => {
      const s = keys.hdsCuration;
      assert.strictEqual(s.additionalProperties, false);
      assert.ok(!PORTABLE.test(JSON.stringify(s)));
      assert.deepStrictEqual(Object.keys(s.properties), ['activity', 'role', 'appliedBy', 'accessId', 'recorded', 'reason', 'changed', 'replacesModified', 'basedOn']);
      assert.deepStrictEqual(s.required, ['activity', 'role', 'appliedBy', 'recorded', 'changed']);
      assert.deepStrictEqual(s.properties.activity.enum, ['correct', 'confirm']);
      assert.strictEqual(s.oneOf.length, 4);
      for (const b of s.oneOf) assert.strictEqual(b.additionalProperties, false);
      assert.strictEqual(s.$id, 'https://model.datasafe.dev/json-schemas/hds-curation.json');
    });

    it('[CUR-KEY-5] role is the vocabulary professional-role, in order', () => {
      assert.deepStrictEqual(keys.hdsCuration.properties.role.enum, Object.keys(vocabulariesById['professional-role'].values));
    });

    it('[CUR-KEY-6] PROVENANCE.md indexes and documents it; its example validates', () => {
      const prov = fs.readFileSync(path.join(__dirname, '../documentation/PROVENANCE.md'), 'utf-8');
      assert.ok(prov.includes('| `clientData.hdsCuration` (4.59.0) |'));
      assert.ok(prov.includes('## `clientData.hdsCuration` — a third party curated a value (4.59.0)'));
      const examples = [...prov.matchAll(/```json\n([\s\S]*?)\n```/g)].map((m) => JSON.parse(m[1])).filter((e) => e.clientData?.hdsCuration);
      assert.deepStrictEqual(examples.map((e) => e.clientData.hdsCuration.activity), ['correct', 'confirm']);
      const ajv = new Ajv({ strict: false });
      for (const e of examples) assert.ok(ajv.validate(keys.hdsCuration, e.clientData.hdsCuration), JSON.stringify(ajv.errors));
      const confirmed = examples[1].clientData;
      assert.strictEqual(confirmed.hdsExtraction.confirmedBy, 'delegate');
      assert.ok(ajv.validate(keys.hdsExtraction, confirmed.hdsExtraction), JSON.stringify(ajv.errors));
      const flat = prov.replace(/\s+/g, ' ');
      for (const s of [
        'The value she had is not here: it is the version the event history keeps',
        'any writer that changes `type`, `content`, `time`, `duration` or `streamIds` without curating writes `hdsCuration: null`',
        'a write of other `clientData` keys (her app\'s index writes) leaves it',
        'A re-run by `sourceKey` never overwrites an event that carries `hdsCuration`',
        '**A re-run never overwrites a curated value** (4.59.0)',
        'Her value is the latest history version that carries no `hdsCuration`',
        'after the update it reads the event\'s history once and checks that the replaced version is there',
        'An HDS app never requests `contribute` on a clinical stream to curate',
        'shows the role only when the version the key describes has `modifiedBy` = `accessId`',
        'A reading program never writes or reads it.',
        '`hdsExtraction` keeps describing the event as it was created',
        'or when the event carries `hdsCuration` (4.59.0)',
        'A third party never trashes or deletes',
        'A reader never validates the key on read.',
        '**No free text:**',
        '### `confirm`: her delegate confirmed a value before it was written (4.63.0)',
        'is trusted only when the event\'s `createdBy` = `accessId`',
        'A delegate is never stamped `person`',
        'other than a `confirm` written at create (4.63.0, 4.64.0)',
        'A walk that ends on a `confirm` version (4.63.0) finds no value of hers'
      ]) assert.ok(flat.includes(s), s);
      const conv = doc('CONVERSATION.md');
      for (const s of [
        '## A delegate in the conversation (4.63.0)',
        '`not-mine` is refused to a delegate once a value of the document is written',
        'an HDS app never attempts it from a delegated token',
        'A contact (a CMC relationship) is never a delegate'
      ]) assert.ok(conv.includes(s), s);
      assert.ok(doc('DOCUMENTS.md').includes('**A delegate shares too (4.63.0).**'));
    });

    it('[CUR-KEY-7] CORRECTIONS.md: applying a change writes it; a direct curation is not a correction', () => {
      const corr = doc('CORRECTIONS.md');
      assert.ok(corr.includes('**A correction never changes the entry, and a contact that only reads her entries never does.**'));
      assert.ok(corr.includes('Applying a `change` also writes `clientData.hdsCuration` on the entry (4.59.0,'));
      assert.ok(corr.includes('`appliedBy: person`, `basedOn` = the correction\'s id, `role` = its `authorRole` when the correction counts'));
      assert.ok(corr.includes('The correction\'s `comment` is never copied to the entry.'));
      assert.ok(corr.includes('**A direct curation is not a correction.**'));
    });
  });
});
