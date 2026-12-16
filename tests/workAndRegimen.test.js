const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const AjvDraft04 = require('ajv-draft-04');

// Prescribed nutrition (site-agents#85) and work (site-agents#87): `nutrition-regimen` on `nutrition/regimen-v1`, the
// three `lifestyle-work-*` statements and the certified `function-work-incapacity`.
// See documentation/NUTRITION.md § Prescribed nutrition, LIFESTYLE.md § Work, FUNCTION.md § Work incapacity.

describe('[WKRG] prescribed nutrition and work', () => {
  const { itemsById, findItemForEvent, fhirScopes } = require('../src/items');
  const streams = require('../src/streams');
  const { eventTypesById } = require('../src/eventTypes');
  const { vocabulariesById, resolveEnum } = require('../src/vocabularies');
  const { loadLocales } = require('../src/l10n');

  const REGIMEN = 'nutrition/regimen-v1';
  const STATUS = 'lifestyle/employment-status-v1';
  const KINDS = ['diet', 'supplement', 'enteral'];
  const DIETS = ['normal', 'high-energy', 'high-protein', 'low-fiber', 'low-fat', 'low-protein', 'low-potassium', 'high-potassium', 'low-sodium', 'low-microbial', 'lactose-free', 'gluten-free', 'alcohol-free'];
  const STATUSES = ['employed', 'self-employed', 'unemployed', 'student', 'retired', 'homemaker', 'unable-to-work', 'other'];
  // item key → [stream (= key), eventType, parent stream]
  const ITEMS = {
    'nutrition-regimen': [REGIMEN, 'nutrition'],
    'lifestyle-work-employment-status': [STATUS, 'lifestyle-work'],
    'lifestyle-work-occupation': ['note/txt', 'lifestyle-work'],
    'lifestyle-work-time-share': ['ratio/proportion', 'lifestyle-work'],
    'function-work-incapacity': ['ratio/proportion', 'function']
  };
  const SPAN = { mandatory: false, canBeNull: true, maxSeconds: 1576800000 };

  describe('[WKRG-STR] streams', () => {
    it('[WKRG-STR-1] one leaf per item, under nutrition, lifestyle-work and function; each item is alone on its stream', () => {
      for (const [key, [eventType, parent]] of Object.entries(ITEMS)) {
        const item = itemsById[key];
        assert.ok(item, key);
        assert.strictEqual(item.streamId, key, `${key}: the stream has the item's key`);
        assert.strictEqual(item.eventType, eventType, key);
        assert.strictEqual(streams.streamsById[key].parentId, parent, key);
        assert.strictEqual(streams.streamsById[key].children, undefined, `${key} is a leaf`);
        assert.deepStrictEqual(Object.keys(itemsById).filter((k) => itemsById[k].streamId === key), [key], `${key} is alone on its stream`);
        assert.strictEqual(findItemForEvent(eventType, key), item, `${key}:${eventType} resolves to the item`);
        assert.strictEqual(streams.streamsById[key].name, item.label.en, `${key}: the stream is named as the item`);
      }
    });

    it('[WKRG-STR-2] lifestyle-work is a group with a label and no item; function-work-incapacity is flat, no group above it', () => {
      const work = streams.streamsById['lifestyle-work'];
      assert.strictEqual(work.parentId, 'lifestyle');
      assert.deepStrictEqual(work.label, { en: 'Work', fr: 'Travail' });
      assert.deepStrictEqual(work.children.map((c) => c.id), ['lifestyle-work-employment-status', 'lifestyle-work-occupation', 'lifestyle-work-time-share']);
      assert.deepStrictEqual(Object.keys(itemsById).filter((k) => itemsById[k].streamId === 'lifestyle-work'), []);
      assert.strictEqual(streams.streamsById['function-work'], undefined);
      assert.strictEqual(streams.streamsById['function-work-incapacity-adapted'], undefined);
      assert.strictEqual(streams.streamsById['function-work-incapacity-usual'], undefined);
    });

    it('[WKRG-STR-3] the three roots and the regimen leaf say what a grant reads, en and fr', () => {
      for (const id of ['nutrition', 'function', 'lifestyle', 'nutrition-regimen']) {
        const d = streams.streamsById[id].description;
        assert.ok(d?.en && d?.fr, id);
      }
      assert.match(streams.streamsById['nutrition-regimen'].description.en, /names and notes, which can reveal an illness/);
      assert.match(streams.streamsById['nutrition-regimen'].description.fr, /peuvent révéler une maladie/);
      // neither is a consent opt-in or an explicit-grant root: plain children of their roots
      for (const key of Object.keys(ITEMS)) {
        assert.strictEqual(streams.streamsById[key].consentOptIn, undefined, key);
        assert.strictEqual(streams.streamsById[key].explicitGrantOnly, undefined, key);
      }
    });

    it('[WKRG-STR-4] no fhir block, so no SMART grant root and no scope lock entry', () => {
      for (const key of Object.keys(ITEMS)) assert.strictEqual(itemsById[key].fhir, undefined, key);
      const granted = JSON.stringify(fhirScopes);
      for (const key of [...Object.keys(ITEMS), 'lifestyle-work']) assert.ok(!granted.includes(`"${key}"`), `${key} is in the SMART scope table`);
    });

    it('[WKRG-STR-5] es, it, pt-BR and de drafts for every label and description', () => {
      const { locales } = loadLocales();
      for (const locale of ['de', 'es', 'it', 'pt-BR']) {
        const tree = locales[locale]['streamsTree.json'];
        const items = locales[locale]['items.json'];
        const vocabularies = locales[locale]['vocabularies.json'];
        for (const at of ['[id="nutrition"]/description', '[id="function"]/description', '[id="lifestyle"]/description', '[id="lifestyle"]/children[id="lifestyle-work"]/label', '[id="nutrition"]/children[id="nutrition-regimen"]/description']) {
          assert.strictEqual(tree[at]?.status, 'draft', `${locale} ${at}`);
        }
        for (const key of Object.keys(ITEMS)) {
          assert.ok(items[`${key}/label`]?.text, `${locale} ${key} label`);
          assert.ok(items[`${key}/description`]?.text, `${locale} ${key} description`);
        }
        for (const v of STATUSES) assert.ok(items[`lifestyle-work-employment-status/options[value="${v}"]/label`]?.text, `${locale} ${v}`);
        for (const v of DIETS) {
          assert.ok(vocabularies[`nutrition-diet/values/${v}/label`]?.text, `${locale} ${v}`);
          assert.strictEqual(items[`nutrition-regimen/composite/diets/options[value="${v}"]/label`]?.text, vocabularies[`nutrition-diet/values/${v}/label`].text, `${locale} ${v}: one wording`);
        }
        for (const v of KINDS) assert.ok(vocabularies[`nutrition-regimen-kind/values/${v}/label`]?.text, `${locale} ${v}`);
      }
      // Swiss Standard German: ss, never ß, in the whole file
      const de = fs.readFileSync(path.join(__dirname, '../definitions/l10n/de.json'), 'utf8');
      assert.ok(!de.includes('ß'), 'de.json holds an ß');
    });
  });

  for (const [flavour, make] of [
    ['draft-04 (the cores)', () => new AjvDraft04({ strict: false, allErrors: true, coerceTypes: false, logger: false })],
    ['draft-07', () => new Ajv({ strict: false, allErrors: true, coerceTypes: false, logger: false })]
  ]) {
    describe(`[WKRG-ET] eventTypes under ${flavour}`, () => {
      const validators = {};
      before(() => {
        for (const t of [REGIMEN, STATUS, 'ratio/proportion', 'note/txt']) validators[t] = make().compile(eventTypesById(t));
      });
      const ok = (t, c, why) => assert.ok(validators[t](c), `${t} ${why}: ${JSON.stringify(validators[t].errors)}`);
      const ko = (t, c, why) => assert.ok(!validators[t](c), `${t} ${why}: accepted`);

      it('[WKRG-ET-1] a regimen line: a kind alone, a diet with modifiers, a supplement, tube feeding with its energy per day', () => {
        ok(REGIMEN, { kind: 'enteral' }, 'a kind and a span say everything');
        ok(REGIMEN, { kind: 'diet', diets: ['normal'] }, 'the base diet');
        ok(REGIMEN, { kind: 'diet', name: 'Régime GvHD gastro', diets: ['low-fiber', 'low-fat', 'lactose-free'], notes: 'à poursuivre au moins 3 mois' }, 'one diet, three modifiers');
        ok(REGIMEN, { kind: 'diet', diets: ['high-protein', 'high-energy'], notes: 'fractionnée en 3 repas + collations' }, 'high protein and high energy');
        ok(REGIMEN, { kind: 'diet', name: 'Régime de la clinique' }, 'a diet the list does not cover: its name alone');
        ok(REGIMEN, { kind: 'supplement', name: 'Supplement as printed', notes: '2x/j' }, 'a supplement, its frequency in notes');
        ok(REGIMEN, { kind: 'enteral', name: 'Formula as printed', dailyEnergyValue: 800, dailyEnergyUnit: 'energy/kcal' }, 'tube feeding');
        ok(REGIMEN, { kind: 'enteral', dailyEnergyValue: 0, dailyEnergyUnit: 'energy/kcal' }, 'zero is a number');
        for (const d of DIETS) ok(REGIMEN, { kind: 'diet', diets: [d] }, d);
      });

      it('[WKRG-ET-5] what the schema holds and what it leaves to the written rules, pinned so that neither moves unnoticed', () => {
        // held by the schema (cannot be added after the first event that breaks it)
        ko(REGIMEN, { kind: 'supplement', diets: ['high-protein'] }, 'diets only on kind diet: a modifier on a supplement line is refused');
        ko(REGIMEN, { kind: 'enteral', diets: ['normal'] }, 'diets only on kind diet: refused on tube feeding');
        ko(REGIMEN, { kind: 'diet', name: ' ' }, 'a name of spaces only is no name');
        ko(REGIMEN, { kind: 'supplement', name: '\t\n ' }, 'a name of white space only is no name');
        ko(REGIMEN, { kind: 'diet', diets: ['normal'], notes: '   ' }, 'notes of spaces only are no notes');
        ok(REGIMEN, { kind: 'diet', name: ' Régime sans résidu ', diets: ['low-fiber'] }, 'a name with spaces around it is a name');
        // left to the written rules (NUTRITION.md § Fields): the schema accepts them, a writer must not produce them
        ok(REGIMEN, { kind: 'diet' }, 'a diet with neither diets nor name: a writer\'s error the schema does not hold');
        ok(REGIMEN, { kind: 'diet', diets: ['normal', 'low-fat'] }, 'normal beside another value: a written rule, a reader drops normal');
        ok(REGIMEN, { kind: 'diet', diets: ['high-protein', 'low-protein'] }, 'two opposite values: a writer\'s error the schema does not hold');
        ok(REGIMEN, { kind: 'supplement' }, 'a kind alone is valid on every kind');
      });

      it('[WKRG-ET-2] refused: no kind, parenteral, an unknown diet, an empty list, a duplicate, energy without its unit, a cut field', () => {
        ko(REGIMEN, {}, 'no kind');
        ko(REGIMEN, { diets: ['normal'] }, 'diets without a kind');
        ko(REGIMEN, { kind: 'parenteral' }, 'parenteral nutrition is a medication period');
        ko(REGIMEN, { kind: 'diet', diets: [] }, 'an empty list (no key instead)');
        ko(REGIMEN, { kind: 'diet', diets: ['low-fat', 'low-fat'] }, 'a duplicate');
        ko(REGIMEN, { kind: 'diet', diets: ['other'] }, 'no other value: the name alone');
        ko(REGIMEN, { kind: 'diet', diets: ['low-fibre'] }, 'the value is low-fiber');
        ko(REGIMEN, { kind: 'diet', diets: 'normal' }, 'a string');
        ko(REGIMEN, { kind: 'enteral', dailyEnergyValue: 800 }, 'a value with no unit');
        ko(REGIMEN, { kind: 'enteral', dailyEnergyUnit: 'energy/kcal' }, 'a unit with no value');
        ko(REGIMEN, { kind: 'enteral', dailyEnergyValue: 3350, dailyEnergyUnit: 'energy/kj' }, 'kJ is not a unit yet');
        ko(REGIMEN, { kind: 'enteral', dailyEnergyValue: -1, dailyEnergyUnit: 'energy/kcal' }, 'a negative energy');
        ko(REGIMEN, { kind: 'enteral', dailyEnergyValue: '800', dailyEnergyUnit: 'energy/kcal' }, 'a string');
        ko(REGIMEN, { kind: 'diet', name: '' }, 'an empty name');
        ko(REGIMEN, { kind: 'diet', notes: '' }, 'empty notes');
        // the fields of the first draft, cut before release: each is additive later, none is silently accepted now
        for (const cut of [{ note: 'x' }, { product: { name: 'x' } }, { energyValue: 800, energyUnit: 'energy/kcal' }, { volumeValue: 500, volumeUnit: 'volume/ml' }, { frequency: { times: 2, period: 1, periodUnit: 'd' } }, { intent: 'order' }, { status: 'active' }]) {
          ko(REGIMEN, { kind: 'supplement', ...cut }, Object.keys(cut)[0]);
        }
      });

      it('[WKRG-ET-3] the employment status is one of eight values', () => {
        for (const s of STATUSES) ok(STATUS, s, s);
        ko(STATUS, 'on-sick-leave', 'sick leave is not a status: still employed');
        ko(STATUS, ['employed', 'student'], 'a single select');
        ko(STATUS, '', 'empty');
        ko(STATUS, null, 'null');
      });

      it('[WKRG-ET-4] a share is a proportion: 1 is 100 %, 70 is refused', () => {
        ok('ratio/proportion', 1, 'fully unable to work, or full time');
        ok('ratio/proportion', 0.5, 'half');
        ko('ratio/proportion', 70, 'a percentage');
        ko('ratio/proportion', -0.1, 'negative');
        ok('note/txt', 'infirmière', 'an occupation as written');
        ko('note/txt', { title: 'infirmière' }, 'an object');
      });
    });
  }

  describe('[WKRG-REG] nutrition-regimen', () => {
    const item = () => itemsById['nutrition-regimen'];
    const schema = () => eventTypesById(REGIMEN);

    it('[WKRG-REG-1] a closed object: kind required, six fields, the energy pair bound by dependencies (array form)', () => {
      assert.strictEqual(schema().additionalProperties, false);
      assert.deepStrictEqual(schema().required, ['kind']);
      assert.deepStrictEqual(Object.keys(schema().properties), ['kind', 'diets', 'name', 'dailyEnergyValue', 'dailyEnergyUnit', 'notes']);
      assert.deepStrictEqual(schema().dependencies, {
        dailyEnergyValue: ['dailyEnergyUnit'],
        dailyEnergyUnit: ['dailyEnergyValue'],
        // the schema form, as medication/coded-v1 holds skipReason: in the portable subset
        diets: { properties: { kind: { enum: ['diet'] } } }
      });
      for (const f of ['name', 'notes']) {
        assert.strictEqual(schema().properties[f].minLength, 1, f);
        assert.strictEqual(schema().properties[f].pattern, '\\S', f);
      }
      assert.match(schema().description, /null only while it is in force, and only from the person's own statement/);
      assert.deepStrictEqual(schema().properties.kind.enum, KINDS);
      assert.deepStrictEqual(schema().properties.diets.items.enum, DIETS);
      // portable subset (the cores validate under draft-04): no $ref, const, if / then
      const text = JSON.stringify(schema());
      for (const word of ['"$ref"', '"const"', '"if"', '"then"', '"exclusiveMinimum"']) assert.ok(!text.includes(word), word);
    });

    it('[WKRG-REG-2] the energy unit is an eventType, the first and only one: kcal, per day by the field name', () => {
      assert.deepStrictEqual(schema().properties.dailyEnergyUnit.enum, ['energy/kcal']);
      assert.strictEqual(eventTypesById('energy/kcal').type, 'number');
      assert.match(schema().properties.dailyEnergyValue.description, /per day/);
      assert.match(schema().properties.dailyEnergyValue.description, /Never a per-serving figure, never a whole-day target/);
    });

    it('[WKRG-REG-3] the composite covers every field of the type; all but kind may be absent; a period item, null while in force', () => {
      assert.strictEqual(item().type, 'composite');
      assert.deepStrictEqual(Object.keys(item().composite), Object.keys(schema().properties));
      assert.strictEqual(item().composite.kind.canBeNull, undefined, 'kind is required');
      for (const f of ['diets', 'name', 'dailyEnergyValue', 'dailyEnergyUnit', 'notes']) assert.strictEqual(item().composite[f].canBeNull, true, f);
      assert.deepStrictEqual(item().composite.kind.options.map((o) => o.value), KINDS);
      assert.deepStrictEqual(item().composite.diets.options.map((o) => o.value), DIETS);
      assert.strictEqual(item().composite.diets.type, 'multi-select');
      assert.deepStrictEqual(item().composite.dailyEnergyUnit.options.map((o) => o.value), ['energy/kcal']);
      // two fields a form shows one after the other do not read the same
      assert.deepStrictEqual([item().composite.kind.label.en, item().composite.kind.label.fr], ['Kind', 'Catégorie']);
      assert.deepStrictEqual([item().composite.diets.label.en, item().composite.diets.label.fr], ['Type of diet', 'Type de régime']);
      const labels = Object.values(item().composite).map((f) => f.label.en);
      assert.strictEqual(new Set(labels).size, labels.length, 'one label per field');
      assert.deepStrictEqual(item().duration, SPAN);
      assert.deepStrictEqual(item().duration, itemsById['treatment-basic'].duration, 'the treatment declaration');
      assert.strictEqual(item().repeatable, 'unlimited');
    });

    it('[WKRG-REG-4] references: the SNOMED CT concept only, no LOINC code asserted', () => {
      assert.deepStrictEqual(item().references, { snomed: ['1217192003'] });
    });

    it('[WKRG-REG-5] the two vocabularies equal the enums, carry en / fr labels and a distinct SNOMED CT code per value', () => {
      assert.deepStrictEqual(Object.keys(vocabulariesById).filter((k) => k.startsWith('nutrition-')).sort(), ['nutrition-diet', 'nutrition-regimen-kind']);
      const expected = { 'nutrition-regimen-kind': ['kind', KINDS], 'nutrition-diet': ['diets', DIETS] };
      for (const [key, [field, values]] of Object.entries(expected)) {
        const v = vocabulariesById[key];
        assert.deepStrictEqual(v.binds, [{ eventType: REGIMEN, path: field }], key);
        assert.deepStrictEqual(Object.keys(v.values), values, key);
        assert.deepStrictEqual(resolveEnum(REGIMEN, field), values, key);
        assert.strictEqual(v.fhirElement, undefined, `${key}: no FHIR element before a fhir block`);
        const codes = Object.values(v.values).map((d) => d.snomed);
        assert.ok(codes.every((c) => /^\d{6,18}$/.test(c)), key);
        assert.strictEqual(new Set(codes).size, codes.length, `${key}: one code per value`);
        // the item's option labels are the vocabulary's: one wording for a form and for a reader
        for (const o of item().composite[field].options) {
          assert.strictEqual(o.label.en, v.values[o.value].label.en, `${key} ${o.value} en`);
          assert.strictEqual(o.label.fr, v.values[o.value].label.fr, `${key} ${o.value} fr`);
        }
      }
      assert.strictEqual(vocabulariesById['nutrition-diet'].values['high-protein'].snomed, '14627000');
      assert.strictEqual(vocabulariesById['nutrition-diet'].values['low-microbial'].label.en, 'Low-microbial', 'no condition named in the label');
      // the three diets the lifestyle snapshot also has export the same concept (LIFESTYLE.md)
      const diet = vocabulariesById['nutrition-diet'].values;
      assert.deepStrictEqual([diet['gluten-free'].snomed, diet['lactose-free'].snomed, diet['low-sodium'].snomed], ['437651000124104', '425458000', '386619000']);
    });

    it('[WKRG-REG-6] the lifestyle snapshot is untouched: what the person follows stays another item', () => {
      assert.deepStrictEqual(eventTypesById('lifestyle/diet-restriction-v1').items.enum, ['gluten-free', 'lactose-free', 'nut-free', 'low-sodium', 'halal', 'kosher', 'other']);
      assert.strictEqual(itemsById['lifestyle-diet-restriction'].duration, undefined);
    });
  });

  describe('[WKRG-WRK] work', () => {
    it('[WKRG-WRK-1] employment status: a single select over the eight values, labels without a median dot', () => {
      const item = itemsById['lifestyle-work-employment-status'];
      assert.strictEqual(item.type, 'select');
      assert.deepStrictEqual(eventTypesById(STATUS).enum, STATUSES);
      assert.deepStrictEqual(item.options.map((o) => o.value), STATUSES);
      for (const o of item.options) {
        assert.ok(o.label.en && o.label.fr, o.value);
        assert.ok(!/·/.test(o.label.fr), `${o.value}: the repo writes (e), never a median dot`);
      }
      const label = (v) => item.options.find((o) => o.value === v).label;
      assert.deepStrictEqual(label('employed'), { en: 'Employee', fr: 'Salarié(e)' });
      assert.deepStrictEqual(label('self-employed'), { en: 'Self-employed', fr: 'Indépendant(e)' });
      assert.strictEqual(item.repeatable, 'any');
      assert.strictEqual(item.duration, undefined, 'a statement at a date');
      assert.deepStrictEqual(item.references, { snomed: ['224362002'] }, 'no LOINC code pre-committed');
    });

    it('[WKRG-WRK-2] occupation: a text on note/txt, the one model item on that type, resolved by stream and type', () => {
      const item = itemsById['lifestyle-work-occupation'];
      assert.strictEqual(item.type, 'text');
      assert.strictEqual(eventTypesById('note/txt').type, 'string');
      assert.deepStrictEqual(Object.keys(itemsById).filter((k) => itemsById[k].eventType === 'note/txt'), ['lifestyle-work-occupation']);
      assert.strictEqual(findItemForEvent('note/txt', 'lifestyle-work-occupation'), item);
      // an app's note elsewhere is no occupation
      assert.strictEqual(findItemForEvent('note/txt', 'lifestyle-work'), null);
      assert.strictEqual(findItemForEvent('note/txt', 'lifestyle-work-employment-status'), null);
      // nor is a note on a stream the model does not know (an app's own stream)
      assert.strictEqual(findItemForEvent('note/txt', 'some-app-notes'), null);
      assert.strictEqual(findItemForEvent('note/txt', 'lifestyle'), null);
      assert.strictEqual(item.repeatable, 'any');
      assert.strictEqual(item.duration, undefined);
      // no LOINC code pre-committed: 11341-5 is nominal, 11340-7 narrative (LIFESTYLE.md § Occupation)
      assert.deepStrictEqual(item.references, { snomed: ['14679004'] });
    });

    it('[WKRG-WRK-3] working time: a share of full time in [0, 1], shown as %, a statement with no duration', () => {
      const item = itemsById['lifestyle-work-time-share'];
      assert.strictEqual(item.type, 'number');
      assert.strictEqual(item.min, 0);
      assert.strictEqual(item.max, 1);
      assert.strictEqual(item.number.display.multiplier, 100);
      assert.strictEqual(item.number.display.precision, undefined, 'part-time rates are not always whole (62.5 %)');
      assert.strictEqual(item.description.en, 'How much you usually work, as a percentage of full time, for example 70 %.');
      assert.strictEqual(item.description.fr, 'Votre temps de travail habituel, en pourcentage d\'un plein temps, par exemple 70 %.');
      assert.match(item.devNotes, /One event per statement/);
      assert.match(item.devNotes, /A total above 100 % is not written/);
      assert.match(item.devNotes, /Never 0/);
      assert.ok(!/contract, not/.test(item.devNotes), 'the usual working time as printed, not "the contract"');
      assert.strictEqual(item.label.en, 'Working time');
      assert.strictEqual(item.label.fr, 'Taux d\'activité');
      assert.strictEqual(item.repeatable, 'any');
      assert.strictEqual(item.duration, undefined, 'a contract share at a date, not a period');
      assert.strictEqual(item.references, undefined, 'no SNOMED CT concept for a share of full time');
    });

    it('[WKRG-WRK-4] work incapacity: a certified share over a period, incapacity stored, one item only', () => {
      const item = itemsById['function-work-incapacity'];
      assert.strictEqual(item.type, 'number');
      assert.strictEqual(item.min, 0);
      assert.strictEqual(item.max, 1);
      assert.strictEqual(item.number.display.multiplier, 100);
      assert.strictEqual(item.number.display.precision, 0, 'certificates print whole percents');
      assert.deepStrictEqual(item.duration, SPAN);
      assert.strictEqual(item.repeatable, 'unlimited');
      assert.deepStrictEqual(item.references, { snomed: ['302119000'] });
      assert.match(item.description.en, /a doctor certified you unable to work/);
      assert.match(item.description.fr, /un médecin a attesté/);
      // no capacity twin, no adapted-activity item: an insurer's assessment stays in its document
      for (const key of ['function-work-capacity', 'function-work-capacity-usual', 'function-work-capacity-adapted', 'function-work-incapacity-usual', 'function-work-incapacity-adapted']) {
        assert.strictEqual(itemsById[key], undefined, key);
      }
      // not one of the 5-level severity selects it sits beside
      for (const key of ['function-mobility', 'function-self-care', 'function-usual-activities']) assert.strictEqual(itemsById[key].type, 'select', key);
    });

    it('[WKRG-WRK-6] published devNotes state the model\'s own rules, never what another repo\'s code does today', () => {
      for (const key of Object.keys(ITEMS)) {
        assert.ok(!/NumberInput|hds-forms-js|hds-lib|hds-fhir-js/.test(itemsById[key].devNotes ?? ''), key);
      }
    });

    it('[WKRG-WRK-5] the two shares are separate facts on separate roots', () => {
      assert.strictEqual(streams.getRootOfById('function-work-incapacity').id, 'function');
      assert.strictEqual(streams.getRootOfById('lifestyle-work-time-share').id, 'lifestyle');
      assert.notStrictEqual(itemsById['function-work-incapacity'].streamId, itemsById['lifestyle-work-time-share'].streamId);
    });
  });
});
