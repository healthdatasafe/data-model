const assert = require('assert');
const Ajv = require('ajv');
const AjvDraft04 = require('ajv-draft-04');

// 4.98.0 (site-agents#95): the estimated conception date of a pregnancy (`fertility-conception` on
// `pregnancy/conception-v1`) and the contrast medium of a procedure (`contrast` on `procedure/basic` and
// `procedure/coded-v1`). See documentation/MENSTRUAL-CYCLE.md § Pregnancy dating, TREATMENT-PROCEDURE.md § Contrast.

describe('[CNCT] conception date and procedure contrast', () => {
  const { itemsById, findItemForEvent, fhirScopes } = require('../src/items');
  const streams = require('../src/streams');
  const { eventTypesById } = require('../src/eventTypes');
  const { loadLocales } = require('../src/l10n');

  const CONCEPTION = 'pregnancy/conception-v1';
  const PROCEDURES = ['procedure/basic', 'procedure/coded-v1'];

  describe('[CNCT-ITM] the conception item and its stream', () => {
    it('[CNCT-ITM-1] fertility-conception: a composite on pregnancy/conception-v1, under fertility-pregnancies beside the deliveries', () => {
      const item = itemsById['fertility-conception'];
      assert.ok(item);
      assert.strictEqual(item.streamId, 'fertility-conceptions');
      assert.strictEqual(item.eventType, CONCEPTION);
      assert.strictEqual(item.type, 'composite');
      assert.strictEqual(item.repeatable, 'any');
      assert.strictEqual(item.duration, undefined, 'no duration');
      assert.strictEqual(findItemForEvent(CONCEPTION, 'fertility-conceptions'), item);
      const s = streams.streamsById['fertility-conceptions'];
      assert.strictEqual(s.parentId, 'fertility-pregnancies');
      const siblings = streams.streamsById['fertility-pregnancies'].children.map((c) => c.id);
      assert.deepStrictEqual(siblings, ['fertility-miscarriages', 'fertility-deliveries', 'fertility-conceptions']);
    });

    it('[CNCT-ITM-2] one optional basis select, its options exactly the eventType enum, no lmp', () => {
      const { composite } = itemsById['fertility-conception'];
      assert.deepStrictEqual(Object.keys(composite), ['basis']);
      assert.strictEqual(composite.basis.type, 'select');
      assert.strictEqual(composite.basis.canBeNull, true);
      const values = composite.basis.options.map((o) => o.value);
      assert.deepStrictEqual(values, eventTypesById(CONCEPTION).properties.basis.enum);
      assert.ok(!values.includes('lmp'));
    });

    it('[CNCT-ITM-3] owns LOINC 33067-0, no fhir block, so no SMART scope reaches the stream', () => {
      const item = itemsById['fertility-conception'];
      assert.deepStrictEqual(item.references.loinc, ['33067-0']);
      assert.strictEqual(item.fhir, undefined);
      const owners = Object.keys(itemsById).filter((k) => (itemsById[k].references?.loinc || []).includes('33067-0'));
      assert.deepStrictEqual(owners, ['fertility-conception']);
      assert.ok(!JSON.stringify(fhirScopes).includes('"fertility-conceptions"'));
    });

    it('[CNCT-ITM-4] the dating rules are on the items: related link, derivation, hdsBasis lmp / conception', () => {
      const notes = itemsById['fertility-conception'].devNotes;
      assert.match(notes, /clientData\.related\.<eventId>: true/);
      assert.match(notes, /hdsTimePrecision/);
      assert.match(notes, /never writes `fertility-cycles-start` nor `fertility-cycles-ovulation`/);
      const p = itemsById['fertility-pregnancy'].devNotes;
      assert.match(p, /'lmp'/);
      assert.match(p, /'conception'/);
      assert.match(p, /conception − 14 days/);
    });

    it('[CNCT-ITM-5] es, it, pt-BR and de drafts for the label, description, field and options', () => {
      const { locales } = loadLocales();
      const paths = ['label', 'description', 'composite/basis/label',
        ...itemsById['fertility-conception'].composite.basis.options.map((o) => `composite/basis/options[value="${o.value}"]/label`)];
      for (const locale of ['de', 'es', 'it', 'pt-BR']) {
        for (const p of paths) assert.ok(locales[locale]['items.json'][`fertility-conception/${p}`]?.text, `${locale} ${p}`);
      }
    });

    it('[CNCT-ITM-6] a correction cannot set the pregnancy hdsBasis values (closed enum unchanged)', () => {
      const corr = eventTypesById('correction/entry-v1');
      const e = corr.properties.corrected.properties.clientData.properties.hdsBasis.enum;
      assert.deepStrictEqual(e, ['predicted', 'confirmed', 'auto', 'manual']);
    });
  });

  for (const [flavour, make] of [
    ['draft-04 (the cores)', () => new AjvDraft04({ strict: false, allErrors: true, coerceTypes: false, logger: false })],
    ['draft-07', () => new Ajv({ strict: false, allErrors: true, coerceTypes: false, logger: false })]
  ]) {
    describe(`[CNCT-ET] eventTypes under ${flavour}`, () => {
      const validators = {};
      before(() => {
        for (const t of [CONCEPTION, ...PROCEDURES]) validators[t] = make().compile(eventTypesById(t));
      });
      const ok = (t, c, why) => assert.ok(validators[t](c), `${t} ${why}: ${JSON.stringify(validators[t].errors)}`);
      const ko = (t, c, why) => assert.ok(!validators[t](c), `${t} ${why}: accepted`);

      it('[CNCT-ET-1] conception: empty or a basis; closed', () => {
        ok(CONCEPTION, {}, 'basis not stated');
        for (const b of ['ovulation-markers', 'ultrasound', 'assisted-reproduction']) ok(CONCEPTION, { basis: b }, b);
        ko(CONCEPTION, { basis: 'lmp' }, 'no lmp value');
        ko(CONCEPTION, { basis: null }, 'omitted, never null');
        ko(CONCEPTION, { date: '2024-03-12' }, 'the date is event.time');
      });

      const agent = () => ({
        label: { en: 'iohexol' },
        codes: [{ code: 'V08AB02', system: 'ATC', hdsId: 'atc:V08AB02' }],
        ingredient: 'iohexol',
        strength: null
      });
      const base = { 'procedure/basic': { name: 'HSG' }, 'procedure/coded-v1': { procedure: { label: { en: 'HSG' }, codes: [{ code: '418120006', system: 'SNOMED-CT', hdsId: 'x' }] } } };

      it('[CNCT-ET-2] contrast: a medium, an agent, or both, on both procedure eventTypes', () => {
        for (const t of PROCEDURES) {
          ok(t, base[t], 'no contrast');
          ok(t, { ...base[t], contrast: { medium: 'oil-based' } }, 'medium alone');
          ok(t, { ...base[t], contrast: { medium: 'water-soluble', agent: agent() } }, 'medium and agent');
          ok(t, { ...base[t], contrast: { agent: { label: { en: 'ethiodized oil' }, codes: [{ code: 'c', system: 'ATC', hdsId: 'h' }] } } }, 'agent alone');
        }
      });

      it('[CNCT-ET-3] contrast refusals: empty, unknown key, unknown medium, an agent with no code, no en label or an unpicked code', () => {
        for (const t of PROCEDURES) {
          const c = (contrast) => ({ ...base[t], contrast });
          ko(t, c({}), 'empty contrast');
          ko(t, c({ medium: 'oil-based', volume: 10 }), 'unknown key');
          ko(t, c({ medium: 'iodinated' }), 'medium outside the enum');
          ko(t, c({ agent: { ...agent(), codes: [] } }), 'no code');
          ko(t, c({ agent: { ...agent(), label: { en: '' } } }), 'empty en label');
          ko(t, c({ agent: { ...agent(), label: { fr: 'iohexol' } } }), 'no en label');
          ko(t, c({ agent: { ...agent(), codes: [{ code: 'V08AB02', system: 'ATC' }] } }), 'a code without hdsId');
        }
      });
    });
  }
});
