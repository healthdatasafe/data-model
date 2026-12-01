const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const AjvDraft04 = require('ajv-draft-04');

// Vaccinations (plan 133 Part C, 4.65.0): `immunization/coded-v1`, the item `immunization-coded` on the `immunization`
// root, an `Immunization` block under a bare scope key, the vaccine from a labelled concept of the content. See
// documentation/IMMUNIZATION.md and FHIR-MAPPING.md § Immunization.

describe('[IMM] vaccinations', () => {
  const { itemsById, fhirScopes, checkItemVsEvenType } = require('../src/items');
  const { eventTypesById } = require('../src/eventTypes');
  const { streamsById } = require('../src/streams');
  const { checkItem } = require('../src/schemas/items');
  const { checkFhirMapping, checkFhirImportKeys, checkFhirScopes, readLock, fhirMapping, IMMUNIZATION_FIELDS } = require('../src/fhir');
  const { loadLocales, checkConsentLabelLocales } = require('../src/l10n');

  const TYPE = 'immunization/coded-v1';
  const KEY = 'immunization-coded';
  const CVX = 'http://hl7.org/fhir/sid/cvx';
  const vaccine = () => ({ label: { en: 'Influenza, seasonal, injectable, preservative free' }, codes: [{ system: CVX, code: '140', display: 'Influenza, seasonal, injectable, preservative free' }] });
  const minimal = () => ({ vaccine: vaccine() });
  const item = (k = KEY) => structuredClone(itemsById[k]);
  const eventTypesOf = (it) => it.variations?.eventType ? it.variations.eventType.options.map((o) => o.value) : [it.eventType];
  const check = (it, key = 'x') => checkFhirMapping(key, it, eventTypesOf(it));
  const profiles = {
    us: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-immunization',
    ips: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Immunization-uv-ips'
  };
  // Mutate a registered eventType for one assertion, then put it back as it was.
  const tamper = (type, change, it, re) => {
    const et = eventTypesById(type);
    const saved = structuredClone(et);
    try {
      change(et);
      assert.throws(() => check(it()), re);
    } finally {
      for (const k of Object.keys(et)) delete et[k];
      Object.assign(et, saved);
    }
  };

  describe('[IMM-STR] the stream', () => {
    it('[IMM-STR-1] a root of its own, plain: no explicitGrantOnly, no consentOptIn; labelled in every locale of the pack', () => {
      const s = streamsById.immunization;
      assert.strictEqual(s.parentId, null);
      assert.strictEqual(s.explicitGrantOnly, undefined);
      assert.strictEqual(s.consentOptIn, undefined);
      assert.deepStrictEqual(s.label, { en: 'Vaccinations', fr: 'Vaccinations' });
      assert.deepStrictEqual(s.children ?? [], []);
      const { locales } = loadLocales();
      for (const l of ['de', 'it', 'pt-BR', 'es']) {
        const e = locales[l]['streamsTree.json']['[id="immunization"]/label'];
        assert.ok(e?.en === 'Vaccinations' && typeof e.text === 'string' && e.text !== '', l);
      }
    });

    it('[IMM-STR-2] the root label is the consent row: one locale without it fails the build', () => {
      const stream = { id: 'immunization', name: 'Vaccinations', label: { en: 'Vaccinations', fr: 'Vaccinations', de: 'Impfungen', it: 'Vaccinazioni', 'pt-BR': 'Vacinas', es: 'Vacunas' } };
      const items = { [KEY]: itemsById[KEY] };
      const locales = { de: {}, it: {}, 'pt-BR': {}, es: {} };
      assert.doesNotThrow(() => checkConsentLabelLocales([stream], items, locales));
      const { it: _it, ...noItalian } = stream.label;
      assert.throws(() => checkConsentLabelLocales([{ ...stream, label: noItalian }], items, locales), /immunization → streamsTree\.json \[id="immunization"\]\/label \(it\)/);
    });
  });

  for (const [flavour, make] of [
    ['draft-04 (the cores)', () => new AjvDraft04({ strict: false, allErrors: true, coerceTypes: false, logger: false })],
    ['draft-07', () => new Ajv({ strict: false, allErrors: true, coerceTypes: false, logger: false })]
  ]) {
    describe(`[IMM-ET] ${TYPE} under ${flavour}`, () => {
      let validate;
      before(() => { validate = make().compile(eventTypesById(TYPE)); });
      const ok = (c, why) => assert.ok(validate(c), `${why}: ${JSON.stringify(validate.errors)}`);
      const ko = (c, why) => assert.ok(!validate(c), why);

      it('[IMM-ET-1] accepts a vaccine alone, and with primarySource, lotNumber and notes', () => {
        ok(minimal(), 'the vaccine alone');
        ok({ ...minimal(), primarySource: true }, 'primarySource true');
        ok({ ...minimal(), primarySource: false }, 'primarySource false');
        ok({ ...minimal(), primarySource: true, lotNumber: 'AB1234', notes: 'Left arm\n\nNo reaction' }, 'every field');
        ok({ vaccine: { label: { en: 'MMR' }, codes: [{ system: CVX, code: '03' }, { system: 'http://snomed.info/sct', code: '871831003', version: 'http://snomed.info/sct/900000000000207008/version/20260201', display: 'MMR', hdsId: 'x' }] } }, 'two codings, a full one');
        const label = { en: 'Flu', fr: 'Grippe', 'pt-BR': 'Gripe', de: 'Grippe', 'zh-Hant': '流感', 'es-419': 'Gripe' };
        ok({ vaccine: { ...vaccine(), label } }, 'any language tag in canonical case');
      });

      it('[IMM-ET-2] rejects a malformed vaccination', () => {
        ko({}, 'no vaccine');
        ko('Influenza', 'content a string');
        ko(null, 'content null');
        ko({ vaccine: { ...vaccine(), codes: [] } }, 'no coding: a vaccine by text alone is not stored');
        ko({ vaccine: { label: vaccine().label } }, 'no codes');
        ko({ vaccine: { codes: vaccine().codes } }, 'no label');
        ko({ vaccine: { ...vaccine(), codes: [{ code: '140' }] } }, 'a coding without system');
        ko({ vaccine: { ...vaccine(), codes: [{ system: CVX }] } }, 'a coding without code');
        ko({ vaccine: { ...vaccine(), codes: [{ system: 'CVX', code: '140' }] } }, 'a system that is not a URI');
        ko({ vaccine: { ...vaccine(), codes: [{ system: CVX, code: '' }] } }, 'an empty code');
        ko({ vaccine: { ...vaccine(), codes: [{ system: CVX, code: '140', version: '' }] } }, 'an empty version');
        ko({ vaccine: { ...vaccine(), codes: [{ system: CVX, code: '140', hdsId: '' }] } }, 'an empty hdsId');
        ko({ vaccine: { ...vaccine(), codes: [{ system: CVX, code: '140', userSelected: true }] } }, 'a coding is closed');
        ko({ vaccine: { ...vaccine(), text: 'Flu shot' } }, 'the vaccine is closed');
        ko({ vaccine: { ...vaccine(), label: { fr: 'Grippe' } } }, 'a label without en');
        ko({ vaccine: { ...vaccine(), label: { en: '' } } }, 'an empty label.en');
        for (const key of ['EN', 'pt-br', 'zh-hant', 'x', '']) ko({ vaccine: { ...vaccine(), label: { en: 'x', [key]: 'x' } } }, `label: ${key} is not a language tag`);
        ko({ ...minimal(), primarySource: null }, 'primarySource null: absent means not stated');
        ko({ ...minimal(), primarySource: 'yes' }, 'primarySource a boolean');
        ko({ ...minimal(), lotNumber: '' }, 'an empty lotNumber');
        ko({ ...minimal(), notes: '' }, 'empty notes');
        for (const k of ['status', 'statusReason', 'doseNumber', 'site', 'route', 'reportOrigin', 'isSubpotent']) ko({ ...minimal(), [k]: 'x' }, `no ${k}`);
      });
    });
  }

  it('[IMM-ET-3] uses no if/then/const and no $ref (the cores compile draft-04)', () => {
    assert.ok(!/"(if|then|else|const|\$ref)"/.test(JSON.stringify(eventTypesById(TYPE))));
  });

  it('[IMM-ET-4] the description states the meaning: one administered dose, never not given, never subpotent, never undated', () => {
    const d = eventTypesById(TYPE).description;
    for (const s of ['one administered dose', 'Never a vaccination not given', 'never a dose that does not count (subpotent)', 'never one with no date', "never 'unknown'"]) assert.ok(d.includes(s), s);
  });

  describe('[IMM-ITEM] the item', () => {
    it('[IMM-ITEM-1] imported, unlimited, no duration, no references, on the immunization root; it passes the item checks', () => {
      const i = itemsById[KEY];
      assert.strictEqual(i.type, 'imported');
      assert.strictEqual(i.repeatable, 'unlimited');
      assert.strictEqual(i.streamId, 'immunization');
      assert.strictEqual(i.eventType, TYPE);
      assert.strictEqual(i.duration, undefined);
      assert.strictEqual(i.references, undefined);
      assert.deepStrictEqual(i.label, { en: 'Vaccination', fr: 'Vaccination' });
      checkItem(item(), KEY);
      assert.ok(checkItemVsEvenType(KEY, item(), eventTypesById(TYPE)));
      assert.deepStrictEqual(Object.entries(itemsById).filter(([, x]) => x.streamId === 'immunization').map(([k]) => k), [KEY]);
    });
  });

  describe('[IMM-FHIR] the Immunization block', () => {
    it('[IMM-FHIR-1] a bare scope key on the immunization root, locked; no category table', () => {
      assert.deepStrictEqual(itemsById[KEY].fhir, { resourceType: 'Immunization', code: { from: 'concept', field: 'vaccine' }, profiles });
      assert.strictEqual(fhirMapping.categories.Immunization, undefined, 'no category table: a bare scope key, for good');
      assert.deepStrictEqual(fhirScopes.Immunization, ['immunization']);
      assert.deepStrictEqual(readLock().streams.immunization, { pair: 'Immunization', parent: null, items: [KEY] });
      assert.deepStrictEqual(Object.entries(readLock().streams).filter(([, e]) => e.pair === 'Immunization').map(([k]) => k), ['immunization']);
      assert.deepStrictEqual(Object.keys(IMMUNIZATION_FIELDS), Object.keys(eventTypesById(TYPE).properties));
    });

    it('[IMM-FHIR-2] the shipped block passes; nothing but resourceType, code and profiles', () => {
      check(item(), KEY);
      const held = (k) => new RegExp(`an Immunization block holds resourceType, code and profiles only .*; remove "${k}"`);
      const fields = {
        value: [{ kind: 'lab-result' }, held('value')],
        split: [{ notes: { code: { system: 'http://x.org', code: 'x', display: 'x' }, unit: '1', profiles: {} } }, held('split')],
        ignore: [['notes'], held('ignore')],
        alsoMatch: [[{ system: CVX, code: '140', display: 'Influenza' }], held('alsoMatch')],
        // refused before the Immunization rules, by the generic ones
        alsoMatchCategories: [['laboratory'], /resourceType "Immunization" takes no category, so no "alsoMatchCategories"/],
        alsoEmit: [[{ system: CVX, code: '140', display: 'Influenza' }], /"alsoEmit" applies to a static code only/],
        dosage: [itemsById['medication-intake-basic'].fhir.dosage, held('dosage')],
        status: [{ from: 'span' }, held('status')],
        effective: [{ from: 'span' }, held('effective')]
      };
      for (const [k, [v, re]] of Object.entries(fields)) {
        const a = item();
        a.fhir[k] = v;
        assert.throws(() => check(a), re, k);
      }
      const c = item();
      c.fhir.category = 'laboratory';
      assert.throws(() => check(c), /resourceType "Immunization" takes no category/);
    });

    it('[IMM-FHIR-3] an Immunization takes its vaccine from a concept, and no other code source', () => {
      const sources = [
        { system: CVX, code: '140', display: 'Influenza' },
        { from: 'datasource', field: 'vaccine' },
        { from: 'text', field: 'notes' },
        { from: 'eventType', codings: { [TYPE]: { system: CVX, code: '140', display: 'x' }, other: { system: CVX, code: '141', display: 'y' } } },
        { from: 'enum', field: 'lotNumber', codings: { a: { system: CVX, code: '1', display: 'a' }, b: { system: CVX, code: '2', display: 'b' } } },
        { from: 'content', field: 'vaccine', translate: { 'http://x.org|1': { system: CVX, code: '1', display: 'a' } }, unknown: { system: CVX, code: '999', display: 'unknown' } }
      ];
      for (const code of sources) {
        const a = item();
        a.fhir.code = code;
        assert.throws(() => check(a), /an Immunization takes its vaccine from the content: code: \{ from: concept, field: vaccine \}/, JSON.stringify(code));
      }
    });

    it('[IMM-FHIR-4] the item and its eventType: imported, one eventType, the vaccine field, no duration, no LOINC', () => {
      const a = item();
      a.fhir.code.field = 'analyte';
      assert.throws(() => check(a), /code.field "analyte" is not the vaccine of "immunization\/coded-v1"/);
      const b = item();
      b.type = 'system';
      assert.throws(() => check(b), /an Immunization block sits on an "imported" item/);
      const c = item();
      c.eventType = 'lab-result/coded-v1';
      assert.throws(() => check(c), /needs an item whose one eventType is "immunization\/coded-v1"/);
      const d = item();
      d.variations = { eventType: { label: { en: 'Kind' }, options: [{ value: TYPE, label: { en: 'A' } }, { value: 'lab-result/coded-v1', label: { en: 'B' } }] } };
      assert.throws(() => check(d), /needs an item whose one eventType is "immunization\/coded-v1"/);
      const e = item();
      e.duration = { mandatory: false, canBeNull: false };
      assert.throws(() => check(e), /an Immunization item declares no "duration"/);
      const f = item();
      f.references = { loinc: ['30956-7'] };
      assert.throws(() => check(f), /an Immunization item owns no LOINC code/);
    });

    it('[IMM-FHIR-5] the field-list guard: the content read by name, each of its type; vaccine required, the texts never empty', () => {
      tamper(TYPE, (t) => { t.properties.doseNumber = { type: 'integer' }; }, item, /reads the content \{ vaccine, primarySource, lotNumber, notes \}; eventType "immunization\/coded-v1" adds doseNumber, which no renderer places/);
      tamper(TYPE, (t) => { delete t.properties.lotNumber; }, item, /reads the content .* lacks lotNumber/);
      tamper(TYPE, (t) => { t.required = []; }, item, /must require "vaccine"/);
      tamper(TYPE, (t) => { t.properties.primarySource.type = 'string'; }, item, /content property "primarySource" .* is not of type boolean/);
      tamper(TYPE, (t) => { delete t.properties.notes.minLength; }, item, /content property "notes" .* needs minLength 1/);
      tamper(TYPE, (t) => { t.properties.vaccine.properties.text = { type: 'string' }; }, item, /reads vaccine \{ label, codes \}; .* adds text/);
      tamper(TYPE, (t) => { t.properties.vaccine.properties.codes.items.properties.userSelected = { type: 'boolean' }; }, item, /reads vaccine.codes\[\] .* adds userSelected/);
      tamper(TYPE, (t) => { delete t.properties.vaccine.properties.label.additionalProperties; }, item, /places vaccine.label languages .* leaves other keys open/);
      check(item(), KEY);
    });

    it('[IMM-FHIR-6] the vaccine and the lab analyte are one shape: changing either alone fails the build (descriptions aside)', () => {
      const lab = () => structuredClone(itemsById['body-blood-coded']);
      tamper('lab-result/coded-v1', (t) => { t.properties.analyte.properties.codes.items.properties.code.minLength = 0; }, item, /"vaccine" of eventType "immunization\/coded-v1" differs from "analyte" of "lab-result\/coded-v1"/);
      tamper(TYPE, (t) => { t.properties.vaccine.properties.codes.items.properties.code.minLength = 0; }, item, /"vaccine" of eventType "immunization\/coded-v1" differs from "analyte"/);
      tamper(TYPE, (t) => { t.properties.vaccine.properties.codes.minItems = 0; }, item, /differs from "analyte"/);
      // a description is free text: changing it changes nothing a renderer reads
      const et = eventTypesById(TYPE);
      const saved = et.properties.vaccine.properties.codes.description;
      try {
        et.properties.vaccine.properties.codes.description = 'reworded';
        check(item(), KEY);
      } finally {
        et.properties.vaccine.properties.codes.description = saved;
      }
      check(lab(), 'body-blood-coded');
    });

    it('[IMM-FHIR-7] the concept stays fenced: no other resourceType, and the lab pair unchanged on an Observation', () => {
      for (const [resourceType, category] of [['Condition', 'problem-list-item'], ['Procedure', undefined], ['AllergyIntolerance', undefined]]) {
        const a = item();
        a.fhir.resourceType = resourceType;
        if (category != null) a.fhir.category = category;
        assert.throws(() => check(a), /a concept code source applies to an Observation \(a lab-result\/coded-v1 analyte\) or an Immunization \(an immunization\/coded-v1 vaccine\) only|takes its code from the content/, resourceType);
      }
      const b = structuredClone(itemsById['body-blood-coded']);
      delete b.fhir.value;
      assert.throws(() => check(b), /a concept code source and value.kind "lab-result" go together on an Observation/);
      const c = item();
      c.fhir.resourceType = 'Observation';
      c.fhir.category = 'laboratory';
      assert.throws(() => check(c), /a concept code source and value.kind "lab-result" go together on an Observation/);
      for (const k of ['body-blood-coded', 'body-urine-coded', 'body-csf-coded']) check(structuredClone(itemsById[k]), k);
    });

    it('[IMM-FHIR-8] import keys: the resourceType, claimed by one active item; the lab concept items still claim none', () => {
      const lab = Object.fromEntries(['body-blood-coded', 'body-urine-coded', 'body-csf-coded'].map((k) => [k, { fhir: structuredClone(itemsById[k].fhir) }]));
      checkFhirImportKeys({ ...lab, [KEY]: { fhir: item().fhir } });
      checkFhirImportKeys(lab);
      assert.throws(() => checkFhirImportKeys({ a: { fhir: item().fhir }, b: { fhir: item().fhir } }), /fhir import key Immunization is claimed by both "a" and "b"/);
      assert.doesNotThrow(() => checkFhirImportKeys({ a: { fhir: item().fhir }, b: { fhir: item().fhir, deprecated: true } }));
      assert.doesNotThrow(() => checkFhirImportKeys({ a: { fhir: item().fhir }, b: { fhir: itemsById['questionnaire-answer'].fhir } }));
      checkFhirImportKeys(itemsById);
    });

    it('[IMM-FHIR-9] the lock: an item or a companion added on the stream needs a reviewed entry; an unmapped one breaks the invariant', () => {
      const withItem = (extra) => ({ ...itemsById, extra: { streamId: 'immunization', ...extra } });
      assert.throws(() => checkFhirScopes(withItem({ fhir: { companionOf: KEY } })), /item "extra" is new under the published stream "immunization": every grant already issued for Immunization would read it/);
      assert.throws(() => checkFhirScopes(withItem({ fhir: item().fhir })), /item "extra" is new under the published stream "immunization"/);
      assert.throws(() => checkFhirScopes(withItem({})), /stream "immunization" carries a mapped or companion item but its subtree spans \(unmapped\), Immunization/);
    });
  });

  describe('[IMM-PACK] built pack.json', () => {
    let pack;
    before(() => {
      const packPath = path.join(__dirname, '../dist/pack.json');
      if (!fs.existsSync(packPath)) return;
      pack = JSON.parse(fs.readFileSync(packPath, 'utf-8'));
    });

    it('[IMM-PACK-1] the pack carries the eventType, the stream, the item and the scope key', function () {
      if (!pack || !pack.items[KEY]) return this.skip(); // pack built before this change
      assert.ok(pack.eventTypes.types[TYPE]);
      assert.strictEqual(pack.items[KEY].type, 'imported');
      assert.deepStrictEqual(pack.fhirScopes.Immunization, ['immunization']);
      const root = pack.streams.find((r) => r.id === 'immunization');
      assert.ok(root, 'immunization root in pack');
      for (const l of ['en', 'fr', 'de', 'it', 'pt-BR', 'es']) assert.ok(typeof root.label[l] === 'string' && root.label[l] !== '', l);
    });
  });
});
