const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');

describe('[FHIR] item fhir blocks (plan 115)', () => {
  const { itemsById, fhirScopes, toBePublished } = require('../src/items');
  const { checkItem, toBePublished: schemasToBePublished } = require('../src/schemas/items');
  const { checkMappingTable, checkScopeClassTable, checkFhirMapping, checkFhirScopes, checkScopeClasses, computeFhirScopes, readLock, emptyLock, lockEntries, lockClassEntries, mergeLock, ucumKey, ucumUnitKey, fhirMapping, fhirScopeClasses, UNMAPPED, PATIENT_ELEMENTS, LOCK_FORMAT, LOCK_FILE_PATH } = require('../src/fhir');

  const MAPPED = ['body-weight', 'body-blood-pressure', 'body-heart-rate', 'lifestyle-tobacco-smoking', 'condition-coded', 'wellbeing-general-health'];
  const item = (k) => structuredClone(itemsById[k]);
  const eventTypesOf = (it) => it.variations?.eventType ? it.variations.eventType.options.map((o) => o.value) : [it.eventType];
  const check = (it, key = 'x') => checkFhirMapping(key, it, eventTypesOf(it));
  const coding = (code, system = 'http://loinc.org') => ({ system, code, display: `display ${code}` });
  // plan 133 fertility: the 10 grant roots of Observation|fertility, all offered unticked, with the two home tests and the
  // five quantitative urine hormones of Observation|laboratory (hCG; LH, E3G, PdG, FSH: perki 2026-11-27, F5)
  // Phase 2 adds 8: the cervical fluid (its observation and count), the cervix, the four averages, regularity, time trying.
  const FERTILITY_ROOTS_P2 = ['body-vulva-cervix-position', 'body-vulva-mucus-inspect', 'fertility-cycles-average-length', 'fertility-cycles-average-luteal-phase', 'fertility-cycles-average-peak-day', 'fertility-cycles-average-period', 'fertility-cycles-regularity', 'fertility-ttc-duration'];
  const FERTILITY_ROOTS = ['body-vulva-bleeding', 'body-vulva-menstrual-cup', 'fertility-cycles-fertile-window', 'fertility-cycles-lh-peak-day', 'fertility-cycles-ovulation', 'fertility-cycles-peak-day', 'fertility-cycles-period', 'fertility-cycles-start', 'fertility-genital-contact', 'fertility-sexual-activity', ...FERTILITY_ROOTS_P2].sort();
  const URINE_HORMONES = ['body-urine-hormones-lh', 'body-urine-hormones-e3g', 'body-urine-hormones-pdg', 'body-urine-hormones-fsh', 'body-urine-hormones-hcg'];
  const FERTILITY_OPT_IN = [...FERTILITY_ROOTS, 'fertility-test-opk', 'fertility-test-pregnancy', ...URINE_HORMONES];
  // 4.90.0: the quantitative serum pregnancy test, opt-in as the urine one
  const SERUM_HCG = 'body-blood-serum-hcg';
  // 4.91.0 (site-agents#79): the infection and drug-level coded streams, each offered unticked
  const CODED_OPT_IN = ['body-blood-infection-coded', 'body-blood-drugs-coded', 'body-urine-infection-coded', 'body-urine-drugs-coded', 'body-csf-infection-coded', 'body-semen-infection-coded', 'body-stool-infection-coded', 'body-other-infection-coded', 'body-other-drugs-coded'];

  describe('[FHIR-ITEM] the shipped blocks', () => {
    it('[FHIR-ITEM-1] the mapped items load and keep their blocks; the VAS slider is unmapped', () => {
      for (const k of MAPPED) assert.ok(itemsById[k].fhir, `${k} has no fhir block`);
      assert.strictEqual(itemsById['wellbeing-self-rated-health'].fhir, undefined);
    });

    it('[FHIR-ITEM-7] lab: one LOINC code per unit when mass and moles differ, else a static code; lab profiles', () => {
      const g = itemsById['body-blood-serum-glucose-fasting'].fhir;
      assert.deepStrictEqual(g.code, {
        from: 'eventType',
        codings: {
          'concentration/mg-dl': { system: 'http://loinc.org', code: '1558-6', display: 'Fasting glucose [Mass/volume] in Serum or Plasma' },
          'concentration/mmol-l': { system: 'http://loinc.org', code: '14771-0', display: 'Fasting glucose [Moles/volume] in Serum or Plasma' }
        }
      });
      assert.deepStrictEqual(g.value.units, { 'concentration/mg-dl': 'mg/dL', 'concentration/mmol-l': 'mmol/L' });
      assert.deepStrictEqual(g.profiles, {
        us: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-lab',
        ips: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-results-laboratory-pathology-uv-ips'
      });
      assert.deepStrictEqual(itemsById['body-blood-serum-ferritin'].fhir.code, { system: 'http://loinc.org', code: '2276-4', display: 'Ferritin [Mass/volume] in Serum or Plasma' });
      // CA-125 is an arbitrary-unit property: UCUM U is the catalytic enzyme unit.
      assert.deepStrictEqual(itemsById['body-blood-serum-ca-125'].fhir.value.units, { 'concentration/u-ml': "[arb'U]/mL" });
    });

    it('[FHIR-ITEM-12] lab (plan 115 labs slice): a differential percentage and its count map together on their stream; two units of one property share their code; a unit or an item LOINC has no code for takes the HDS item coding, the owned method codes as import keys; eGFR exports the equation-neutral 69405-9; the INR is a ratio-quantity', () => {
      const lab = {
        us: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-lab',
        ips: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-results-laboratory-pathology-uv-ips'
      };
      const percent = { kind: 'scaled-quantity', units: { 'ratio/proportion': { unit: '%', factor: 100 } } };
      const loinc = (code, display) => ({ system: 'http://loinc.org', code, display });
      const hds = (key) => ({ system: 'https://hds.ngo/fhir/CodeSystem/item', code: key, display: itemsById[key].label.en });
      const codes = (list) => (list || []).map((c) => c.code);

      // The eight differential streams: both items mapped, the percentage in %, the count in its printed unit.
      const pairs = { neutrophils: ['26511-6', '26499-4'], 'neutrophils-segmented': ['26505-8', '30451-9'], 'neutrophils-band': ['26508-2', '26507-4'], lymphocytes: ['26478-8', '26474-7'], monocytes: ['26485-3', '26484-6'], eosinophils: ['26450-7', '26449-9'], basophils: ['30180-4', '26444-0'], reticulocytes: ['4679-7', '14196-0'] };
      for (const [name, [pct, count]] of Object.entries(pairs)) {
        const stream = `body-blood-cbc-${name}`;
        const p = itemsById[stream];
        const c = itemsById[`${stream}-count`];
        assert.deepStrictEqual([p.streamId, c.streamId], [stream, stream], name);
        assert.deepStrictEqual([p.fhir.category, p.fhir.code.code, p.fhir.value, p.fhir.profiles], ['laboratory', pct, percent, lab], name);
        assert.deepStrictEqual([c.fhir.category, c.fhir.code.code, c.fhir.value.kind, c.fhir.profiles], ['laboratory', count, 'quantity', lab], name);
        // Every method code an item owns is an import key of its block, and nothing else is.
        for (const i of [p, c]) assert.deepStrictEqual(codes(i.fhir.alsoMatch), i.references.loincMethod, name);
        assert.ok(fhirScopes['Observation|laboratory'].includes(stream), `${stream} is a laboratory grant root`);
        assert.deepStrictEqual([...computeFhirScopes(itemsById).subtree.get(stream)], ['Observation|laboratory'], `${stream} holds one pair`);
      }
      assert.deepStrictEqual(itemsById['body-blood-cbc-neutrophils-count'].fhir.value.units, { 'concentration/megacount-ml': '10*6/mL', 'concentration/count-ul': '/uL' });
      assert.deepStrictEqual(itemsById['body-blood-cbc-reticulocytes-count'].fhir.value.units, { 'concentration/megacount-ml': '10*6/mL', 'concentration/count-ul': '/uL', 'concentration/gigacount-ml': '10*9/mL' });

      // Percentages on a stream of their own.
      const alone = { 'body-blood-cbc-reticulocytes-immature-fraction': '33516-6', 'body-semen-motility-progressive': '14194-5', 'body-semen-motility-total': '6800-7', 'body-semen-vitality': '10613-8', 'body-semen-morphology-normal': '10622-9' };
      for (const [k, code] of Object.entries(alone)) {
        assert.deepStrictEqual([itemsById[k].fhir.code.code, itemsById[k].fhir.value, itemsById[k].references.loinc], [code, percent, [code]], k);
      }

      // Two units of one property store one code: the coding names both eventTypes, the units stay distinct.
      const testo = itemsById['body-blood-serum-testosterone-total'].fhir;
      assert.deepStrictEqual(Object.fromEntries(Object.entries(testo.code.codings).map(([t, c]) => [t, c.code])), { 'concentration/ng-dl': '2986-8', 'concentration/nmol-l': '14913-8', 'concentration/ug-l': '2986-8' });
      assert.deepStrictEqual(testo.value.units, { 'concentration/ng-dl': 'ng/dL', 'concentration/nmol-l': 'nmol/L', 'concentration/ug-l': 'ug/L' });
      const cpep = itemsById['body-blood-serum-c-peptide'].fhir;
      assert.deepStrictEqual(Object.fromEntries(Object.entries(cpep.code.codings).map(([t, c]) => [t, c.code])), { 'concentration/ug-l': '1986-9', 'concentration/nmol-l': '14633-2', 'concentration/pmol-l': '14633-2' });
      for (const k of ['body-blood-serum-testosterone-total', 'body-blood-serum-c-peptide']) {
        for (const o of itemsById[k].variations.eventType.options) assert.strictEqual(itemsById[k].fhir.code.codings[o.value].code, o.loinc, `${k} ${o.value}`);
      }

      // The one unit LOINC has no code for (1,25-dihydroxyvitamin D in pmol/L: 14566-4 is calcitriol alone): the HDS
      // item coding on that eventType, the LOINC code on the other. Every other `null` option is gone.
      const vitD = itemsById['body-blood-serum-vitamin-d-125oh'];
      assert.deepStrictEqual(vitD.fhir.code.codings['concentration/pmol-l'], hds('body-blood-serum-vitamin-d-125oh'));
      assert.strictEqual(vitD.fhir.code.codings['concentration/pg-ml'].code, '62290-2');
      assert.deepStrictEqual(vitD.references.loinc, ['62290-2'], 'the HDS coding is not a LOINC claim');
      const nullUnits = Object.entries(itemsById).filter(([, i]) => !i.deprecated && (i.variations?.eventType?.options || []).some((o) => o.loinc === null)).map(([k]) => k);
      assert.deepStrictEqual(nullUnits, ['body-blood-serum-vitamin-d-125oh']);
      // Fasting insulin in pmol/L has a LOINC code, 59179-2 (the model said it had none until this slice).
      assert.deepStrictEqual(itemsById['body-blood-serum-insulin-fasting'].fhir.code.codings['concentration/pmol-l'], loinc('59179-2', 'Insulin [Moles/volume] in Serum or Plasma --fasting'));

      // No exportable LOINC code (none, or only codes that state a method or a direction the item does not store, or
      // mean something else): the HDS item coding, and the codes the item owns as import keys.
      const owned = { 'body-blood-serum-ldh': 'U/L', 'body-blood-coagulation-prothrombin-activity': '%', 'body-semen-dna-fragmentation': null, 'body-semen-tmc': '10*6' };
      for (const [k, unit] of Object.entries(owned)) {
        const i = itemsById[k];
        assert.deepStrictEqual(i.fhir.code, hds(k), k);
        assert.strictEqual(i.references?.loinc, undefined, `${k} asserts no LOINC code`);
        assert.deepStrictEqual(codes(i.fhir.alsoMatch), i.references?.loincMethod || [], k);
        if (unit != null) assert.deepStrictEqual(Object.values(i.fhir.value.units), [unit], k);
      }
      // eGFR exports the equation-neutral 69405-9; the ten per-equation codes it owns import, the equation is not kept
      // (Schwartz and the sex-specific MDRD codes since 4.10.0, B-2026-11-14-6).
      const egfr = itemsById['body-blood-serum-egfr'];
      assert.deepStrictEqual(egfr.fhir.code, loinc('69405-9', 'Glomerular filtration rate [Volume Rate/Area] in Serum, Plasma or Blood by based on 1.73 sq M'));
      assert.deepStrictEqual(egfr.references.loinc, ['69405-9']);
      assert.deepStrictEqual(codes(egfr.fhir.alsoMatch), ['98979-8', '62238-1', '77147-7', '88293-6', '88294-4', '48643-1', '48642-3', '50384-7', '50044-7', '70969-1']);
      assert.deepStrictEqual(codes(egfr.fhir.alsoMatch), egfr.references.loincMethod);
      assert.deepStrictEqual(egfr.fhir.value, { kind: 'quantity', units: { 'rate/ml-min-173m2': 'mL/min/{1.73_m2}' } });
      assert.deepStrictEqual(itemsById['body-semen-dna-fragmentation'].fhir.value, percent);
      // Quick % is stored as printed on ratio/percent (it exceeds 100 %): a plain quantity, never a factor.
      assert.deepStrictEqual(itemsById['body-blood-coagulation-prothrombin-activity'].fhir.value, { kind: 'quantity', units: { 'ratio/percent': '%' } });

      // The INR: `{ value, relativeTo: 1 }`, the block states the denominator the item fixes.
      const inr = itemsById['body-blood-coagulation-inr'];
      assert.deepStrictEqual(inr.fhir, { resourceType: 'Observation', category: 'laboratory', code: loinc('6301-6', 'INR in Platelet poor plasma by Coagulation assay'), alsoMatch: [loinc('38875-1', 'INR in Platelet poor plasma or blood by Coagulation assay')], value: { kind: 'ratio-quantity', units: { 'ratio/generic': '{INR}' }, relativeTo: 1 }, profiles: lab });
      assert.deepStrictEqual(inr.references.loincMethod, ['38875-1'], 'the PPP-or-blood INR imports (4.10.0, B-2026-11-14-6)');
      assert.strictEqual(inr.fhir.value.relativeTo, inr.ratioRelativeTo);

      // Every HDS item coding in a block is the item's own key with its English label (a deprecated alias carries its replacement's).
      for (const [k, i] of Object.entries(itemsById)) {
        const f = i.fhir;
        if (f == null || f.code == null) continue;
        const own = f.code.from === 'eventType' ? Object.values(f.code.codings) : f.code.from == null ? [f.code] : [];
        for (const c of own.filter((x) => x.system === 'https://hds.ngo/fhir/CodeSystem/item')) {
          if (!i.deprecated) assert.strictEqual(c.code, k, k);
          assert.strictEqual(c.display, itemsById[c.code].label.en, k);
        }
      }
    });

    it('[FHIR-ITEM-10] urine hormones (4.0.0): LH on 15079-7 with its legacy item, E3G and PdG on the HDS item coding, each legacy item rendering in the true unit', () => {
      const lab = {
        us: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-lab',
        ips: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-results-laboratory-pathology-uv-ips'
      };
      const lhCode = { system: 'http://loinc.org', code: '15079-7', display: 'Lutropin [Units/volume] in Urine' };
      const lh = itemsById['body-urine-hormones-lh'].fhir;
      assert.deepStrictEqual(lh, { resourceType: 'Observation', category: 'laboratory', code: lhCode, value: { kind: 'quantity', units: { 'concentration/iu-l': '[IU]/L' } }, profiles: lab });
      // The legacy LH item (mg-l, B-2026-07-15-1) holds IU/L numbers: same block, its own eventType rendering in [IU]/L.
      const lhLegacy = itemsById['fertility-hormone-lh'];
      assert.strictEqual(lhLegacy.deprecated, true);
      assert.deepStrictEqual(lhLegacy.fhir, { ...lh, value: { kind: 'quantity', units: { 'concentration/mg-l': '[IU]/L' } } });
      // No LOINC or SNOMED for the glucuronides: the code is the item's own coding, the unit is UCUM.
      const hds = (key, display) => ({ system: 'https://hds.ngo/fhir/CodeSystem/item', code: key, display });
      const e3g = itemsById['body-urine-hormones-e3g'].fhir;
      assert.deepStrictEqual(e3g, { resourceType: 'Observation', category: 'laboratory', code: hds('body-urine-hormones-e3g', 'E3G (urine)'), value: { kind: 'quantity', units: { 'concentration/ug-l': 'ng/mL' } }, profiles: lab });
      const pdg = itemsById['body-urine-hormones-pdg'].fhir;
      // μg/mL stores on the legacy mg-l (the same quantity), so the block's UCUM unit is ug/mL on concentration/mg-l.
      assert.deepStrictEqual(pdg, { resourceType: 'Observation', category: 'laboratory', code: hds('body-urine-hormones-pdg', 'PdG (urine)'), value: { kind: 'quantity', units: { 'concentration/mg-l': 'ug/mL' } }, profiles: lab });
      // The legacy PdG item (iu-l) holds μg/mL numbers: same block, rendering in ug/mL.
      const pdgLegacy = itemsById['fertility-hormone-pdg'];
      assert.strictEqual(pdgLegacy.deprecated, true);
      assert.deepStrictEqual(pdgLegacy.fhir, { ...pdg, value: { kind: 'quantity', units: { 'concentration/iu-l': 'ug/mL' } } });
      for (const k of ['body-urine-hormones-lh', 'body-urine-hormones-e3g', 'body-urine-hormones-pdg']) {
        assert.ok(fhirScopes['Observation|laboratory'].includes(k), `${k} is a laboratory grant root`);
      }
      // E3G and PdG stay without LOINC: the HDS coding is not a LOINC claim.
      assert.strictEqual(itemsById['body-urine-hormones-e3g'].references?.loinc, undefined);
      assert.strictEqual(itemsById['body-urine-hormones-pdg'].references?.loinc, undefined);
    });

    it('[FHIR-ITEM-8] proportions render in % with factor 100: SpO2 emits 2708-6 beside 59408-5; the lab percentages on their own stream', () => {
      const percent = { kind: 'scaled-quantity', units: { 'ratio/proportion': { unit: '%', factor: 100 } } };
      const spo2 = itemsById['body-oxygen-saturation'].fhir;
      assert.deepStrictEqual(spo2.code, { system: 'http://loinc.org', code: '59408-5', display: 'Oxygen saturation in Arterial blood by Pulse oximetry' });
      assert.deepStrictEqual(spo2.alsoEmit, [{ system: 'http://loinc.org', code: '2708-6', display: 'Oxygen saturation in Arterial blood' }]);
      assert.strictEqual(spo2.alsoMatch, undefined, '2708-6 alone is a blood-gas SaO2, never imported here');
      assert.deepStrictEqual(spo2.value, percent);
      assert.strictEqual(spo2.profiles.us, 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-pulse-oximetry');
      const lab = { 'body-blood-hba1c': '4548-4', 'body-blood-serum-transferrin-saturation': '2502-3', 'body-blood-cbc-hematocrit': '4544-3', 'body-blood-cbc-rdw': '30385-9', 'body-blood-cbc-myelocytes': '26498-6', 'body-blood-cbc-metamyelocytes': '28541-1' };
      for (const [k, code] of Object.entries(lab)) {
        const f = itemsById[k].fhir;
        assert.deepStrictEqual([f.category, f.code.code, f.value], ['laboratory', code, percent], k);
      }
    });

    it('[FHIR-ITEM-9] body height: 8302-2, metres in cm and feet in inches (the profiles take cm or [in_i] only)', () => {
      const h = itemsById['body-height'].fhir;
      assert.deepStrictEqual(h.code, { system: 'http://loinc.org', code: '8302-2', display: 'Body height' });
      assert.deepStrictEqual(h.alsoMatch, [{ system: 'http://loinc.org', code: '3137-7', display: 'Body height Measured' }]);
      assert.deepStrictEqual(h.value, { kind: 'scaled-quantity', units: { 'length/m': { unit: 'cm', factor: 100 }, 'length/ft': { unit: '[in_i]', factor: 12 } } });
      assert.deepStrictEqual(h.profiles, { us: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-height', ips: 'http://hl7.org/fhir/StructureDefinition/bodyheight' });
    });

    it('[FHIR-ITEM-16] body temperature (plan 133): 8310-5 in Cel with the body temperature profiles; basal is SNOMED 300076005 emitting 8310-5, same profiles (B2); the disturbance flag is its companion; the stream is consentOptIn', () => {
      const t = itemsById['body-temperature'].fhir;
      const profiles = { us: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-temperature', ips: 'http://hl7.org/fhir/StructureDefinition/bodytemp' };
      assert.deepStrictEqual([t.resourceType, t.category], ['Observation', 'vital-signs']);
      assert.deepStrictEqual(t.code, { system: 'http://loinc.org', code: '8310-5', display: 'Body temperature' });
      assert.deepStrictEqual(t.value, { kind: 'quantity', units: { 'temperature/c': 'Cel' } });
      assert.deepStrictEqual(t.profiles, profiles);
      const b = itemsById['body-temperature-basal'].fhir;
      assert.deepStrictEqual([b.resourceType, b.category], ['Observation', 'vital-signs']);
      assert.deepStrictEqual(b.code, { system: 'http://snomed.info/sct', code: '300076005', display: 'Basal body temperature' });
      assert.deepStrictEqual(b.alsoEmit, [t.code], 'bodytemp requires 8310-5 on every vital-signs Observation in Cel');
      assert.deepStrictEqual(b.value, { kind: 'quantity', units: { 'temperature/c': 'Cel' } });
      assert.deepStrictEqual(b.profiles, profiles);
      assert.deepStrictEqual(itemsById['body-temperature-basal-disturbance'].fhir, { companionOf: 'body-temperature-basal' });
      const { streamsById } = require('../src/streams');
      assert.strictEqual(streamsById['body-temperature'].consentOptIn, true);
      // with the fertility rows, the two home tests and the urine hCG (plan 133 fertility, FHIR-ITEM-20)
      assert.deepStrictEqual(Object.values(streamsById).filter((s) => s.consentOptIn !== undefined).map((s) => s.id).sort(), ['body-temperature', SERUM_HCG, ...CODED_OPT_IN, ...FERTILITY_OPT_IN].sort());
      // the consent row is "Body temperature"; its description says what else ticking it discloses
      assert.match(streamsById['body-temperature'].description.en, /basal.*fertility.*disturbed/);
      assert.match(streamsById['body-temperature'].description.fr, /basales.*fertilité.*perturbée/);
    });

    it('[FHIR-ITEM-17] the built pack: body-temperature carries consentOptIn and its description in every locale of the pack', function () {
      const packPath = path.join(__dirname, '../dist/pack.json');
      if (!fs.existsSync(packPath)) return this.skip(); // npm run build has not run yet
      const pack = JSON.parse(fs.readFileSync(packPath, 'utf-8'));
      const find = (list, id) => {
        for (const s of list) {
          if (s.id === id) return s;
          const r = find(s.children ?? [], id);
          if (r) return r;
        }
      };
      const t = find(pack.streams, 'body-temperature');
      assert.strictEqual(t.consentOptIn, true);
      assert.deepStrictEqual(Object.keys(t.description).sort(), ['de', 'en', 'es', 'fr', 'it', 'pt-BR']);
      for (const [lang, text] of Object.entries(t.description)) assert.ok(text.length > 0, lang);
      assert.match(t.description.es, /basales/);
      assert.match(t.description.it, /basali/);
      assert.match(t.description['pt-BR'], /basais/);
      assert.match(t.description.de, /Basal/);
      assert.strictEqual(find(pack.streams, 'body-temperature-basal').consentOptIn, undefined);
    });

    it('[FHIR-ITEM-18] physical activity (plan 133): a session is 73985-4 with the sport as a fixed-coded value, the intensity as a 74008-4 component naming its presence twin; the daily totals are a day (effective.day); 23 blocks under Observation|activity', () => {
      const SCT = 'http://snomed.info/sct';
      const LOINC = 'http://loinc.org';
      const ACT = 'https://hds.ngo/fhir/CodeSystem/activity';
      const c = (system, code) => [system, code];
      // design § 2 (V1): LA where LL734-5 has it, SNOMED where a fitting concept exists, the HDS activity system otherwise
      const sports = {
        yoga: [[c(SCT, '229224000')], []],
        stretching: [[c(SCT, '53061000087100')], [c(SCT, '229070002')]],
        pilates: [[c(SCT, '404928000')], []],
        hiit: [[c(ACT, 'hiit')], []],
        weights: [[c(LOINC, 'LA11839-0'), c(SCT, '6397004')], [c(SCT, '1386230000')]],
        swimming: [[c(LOINC, 'LA11838-2'), c(SCT, '20461001')], []],
        cycling: [[c(LOINC, 'LA11837-4'), c(SCT, '54391000087108')], []],
        jogging: [[c(LOINC, 'LA11835-8'), c(SCT, '1968006')], [c(LOINC, 'LA11836-6')]],
        hiking: [[c(ACT, 'hiking')], [c(LOINC, 'LA26655-3')]],
        walking: [[c(LOINC, 'LA11834-1'), c(SCT, '870595007')], []]
      };
      const pairs = (list) => (list ?? []).map((x) => [x.system, x.code]);
      const blocks = Object.entries(itemsById).filter(([, i]) => i.streamId?.startsWith('activity-') && i.fhir != null);
      assert.strictEqual(blocks.length, 23);
      for (const [sport, [codings, also]] of Object.entries(sports)) {
        const presence = itemsById[`activity-${sport}`];
        const intensity = itemsById[`activity-${sport}-intensity`];
        for (const i of [presence, intensity]) {
          assert.deepStrictEqual([i.fhir.resourceType, i.fhir.category], ['Observation', 'activity'], sport);
          assert.deepStrictEqual(i.fhir.code, { system: LOINC, code: '73985-4', display: 'Exercise activity' }, sport);
          assert.strictEqual(i.fhir.value.kind, 'fixed-coded');
          assert.deepStrictEqual(pairs(i.fhir.value.codings), codings, sport);
          assert.deepStrictEqual(pairs(i.fhir.value.alsoMatch), also, sport);
          assert.deepStrictEqual(i.fhir.effective, { from: 'span' });
          assert.deepStrictEqual(i.fhir.profiles, {});
        }
        assert.strictEqual(presence.deprecated, true);
        assert.strictEqual(presence.fhir.value.component, undefined, `${sport}: the presence item has no component`);
        assert.deepStrictEqual(intensity.fhir.value.component, {
          absent: `activity-${sport}`,
          code: { system: LOINC, code: '74008-4', display: 'Exercise intensity' },
          options: {
            0.25: { system: LOINC, code: 'LA20164-2', display: 'Light exercise intensity' },
            0.5: { system: LOINC, code: 'LA20165-9', display: 'Moderate exercise intensity' },
            1: { system: LOINC, code: 'LA20166-7', display: 'Vigorous exercise intensity' }
          }
        }, sport);
      }
      const day = { from: 'span', day: true };
      const steps = itemsById['activity-steps'].fhir;
      assert.deepStrictEqual(steps.code, { system: LOINC, code: '41950-7', display: 'Number of steps in 24 hour Measured' });
      assert.deepStrictEqual([steps.value, steps.effective, steps.category], [{ kind: 'quantity', units: { 'count/steps': '/d' } }, day, 'activity']);
      const dist = itemsById['activity-distance-walking-running'].fhir;
      assert.deepStrictEqual(dist.code, { system: LOINC, code: '41953-1', display: 'Walking distance 24 hour Calculated' });
      assert.deepStrictEqual(dist.alsoMatch, [{ system: LOINC, code: '93849-8', display: 'Exercise distance in 24 hour' }]);
      assert.deepStrictEqual([dist.value, dist.effective], [{ kind: 'quantity', units: { 'length/m': 'm' } }, day]);
      const active = itemsById['activity-duration-active'].fhir;
      assert.deepStrictEqual(active.code, { system: 'https://hds.ngo/fhir/CodeSystem/item', code: 'activity-duration-active', display: 'Daily active time' });
      assert.deepStrictEqual([active.value, active.effective], [{ kind: 'quantity', units: { 'time/s': 's' } }, day]);
      // the 12 streams are the grant roots; the activity root holds no item and is never one
      assert.deepStrictEqual(fhirScopes['Observation|activity'], [...Object.keys(sports).map((s) => `activity-${s}`), 'activity-steps', 'activity-distance-walking-running', 'activity-duration-active'].sort());
    });

    it('[FHIR-ITEM-19] symptoms (plan 133): 75325-1 with the finding as a fixed-coded value, the grade as a 64750-3 component (LL4051-0) whose "0" renders as 111551-8; pain severity coded under 38208-5; every symptom leaf a grant root of Observation|symptom', () => {
      const SCT = 'http://snomed.info/sct';
      const LOINC = 'http://loinc.org';
      const { streamsById } = require('../src/streams');
      const leaves = Object.values(streamsById).filter((s) => s.id.startsWith('symptom-') && (s.children ?? []).length === 0).map((s) => s.id).sort();
      assert.strictEqual(leaves.length, 51);
      assert.deepStrictEqual(fhirScopes['Observation|symptom'], leaves, 'every leaf, never the root or a body-system group');
      const items = Object.entries(itemsById).filter(([, i]) => i.streamId?.startsWith('symptom-'));
      assert.strictEqual(items.length, 101);
      for (const [k, i] of items) {
        assert.deepStrictEqual([i.fhir?.resourceType, i.fhir?.category, i.fhir?.alsoMatchCategories, i.fhir?.effective, i.fhir?.profiles], ['Observation', 'symptom', ['survey', 'exam'], { from: 'span' }, {}], k);
      }
      const symptom = { system: LOINC, code: '75325-1', display: 'Symptom' };
      const options = {
        0: { system: LOINC, code: 'LA137-2', display: 'None' },
        0.25: { system: LOINC, code: 'LA6752-5', display: 'Mild' },
        0.5: { system: LOINC, code: 'LA6751-7', display: 'Moderate' },
        0.75: { system: LOINC, code: 'LA6750-9', display: 'Severe' },
        1: { system: LOINC, code: 'LA11912-5', display: 'Extreme' }
      };
      const answers = (list) => list.map((c) => `${c.system === SCT ? 'SCT' : 'LOINC'} ${c.code}`);
      const severe = itemsById['symptom-gastrointestinal-nausea-severity'].fhir.value.component;
      assert.deepStrictEqual(Object.fromEntries(Object.entries(severe.alsoMatch).map(([k, l]) => [k, answers(l)])), {
        0: ['SCT 260413007'],
        0.25: ['LOINC LA11910-9', 'SCT 255604002', 'SCT 255510006', 'SCT 162468002'],
        0.5: ['SCT 6736007', 'SCT 162469005'],
        0.75: ['SCT 24484000', 'SCT 162470006'],
        1: ['LOINC LA13958-6', 'SCT 12565001', 'SCT 162471005']
      }, 'by label: an incoming Severe is 0.75, Trivial and the ranges have no level');
      const pairs = items.filter(([k]) => k.endsWith('-severity') && k !== 'symptom-pain-severity').map(([k]) => k.replace(/-severity$/, ''));
      assert.strictEqual(pairs.length, 50);
      for (const presenceKey of pairs) {
        const presence = itemsById[presenceKey];
        const severity = itemsById[`${presenceKey}-severity`];
        assert.strictEqual(presence.deprecated, true, presenceKey);
        for (const i of [presence, severity]) {
          assert.deepStrictEqual(i.fhir.code, symptom, presenceKey);
          assert.strictEqual(i.fhir.value.kind, 'fixed-coded');
        }
        assert.deepStrictEqual(presence.fhir.value, { kind: 'fixed-coded', codings: severity.fhir.value.codings, ...(severity.fhir.value.alsoMatch ? { alsoMatch: severity.fhir.value.alsoMatch } : {}) }, presenceKey);
        assert.deepStrictEqual(severity.fhir.value.component, {
          absent: presenceKey,
          code: { system: LOINC, code: '64750-3', display: 'Severity of symptoms' },
          options,
          alsoMatch: severe.alsoMatch,
          negation: { option: '0', code: { system: LOINC, code: '111551-8', display: 'Symptom absent' } }
        }, presenceKey);
        // references.snomed states the rendered concept, on the severity item and on its presence twin alike (F11)
        const rendered = severity.fhir.value.codings[0];
        if (rendered.system === SCT) {
          assert.deepStrictEqual(severity.references.snomed, [rendered.code], presenceKey);
          assert.deepStrictEqual(presence.references, severity.references, presenceKey);
        } else {
          assert.strictEqual(presence.references, undefined, presenceKey);
        }
      }
      const value = (k) => [answers(itemsById[k].fhir.value.codings), answers(itemsById[k].fhir.value.alsoMatch ?? [])];
      // perki 2026-11-27: cramps renders the common parent 55300003; Fable F9: sore throat renders 267102003
      assert.deepStrictEqual(value('symptom-gastrointestinal-cramps-severity'), [['SCT 55300003'], ['SCT 51197009', 'SCT 431416001']]);
      assert.deepStrictEqual(value('symptom-respiratory-sore-throat-severity'), [['SCT 267102003'], ['SCT 162397003']]);
      assert.deepStrictEqual(value('symptom-gastrointestinal-gas-severity'), [['SCT 308698004'], ['SCT 249504006', 'SCT 80301007']]);
      // hot flashes: no active SNOMED CT concept, the HDS symptom system; the qualified disorders import only
      const hot = itemsById['symptom-thermoregulation-hot-flashes-severity'].fhir.value;
      assert.deepStrictEqual(hot.codings, [{ system: 'https://hds.ngo/fhir/CodeSystem/symptom', code: 'hot-flashes', display: 'Hot flashes' }]);
      assert.deepStrictEqual(answers(hot.alsoMatch), ['SCT 198436008', 'SCT 143661000119109', 'SCT 141631000119100']);
      assert.strictEqual(itemsById['symptom-thermoregulation-hot-flashes-severity'].references, undefined);
      // pain severity: no twin, so a coded block under its own LOINC; the question names it, so no negation
      const pain = itemsById['symptom-pain-severity'].fhir;
      assert.deepStrictEqual(pain.code, { system: LOINC, code: '38208-5', display: 'Pain severity - Reported' });
      assert.deepStrictEqual(pain.value, { kind: 'coded', options, alsoMatch: severe.alsoMatch });
    });

    it('[FHIR-ITEM-20] fertility charting (plan 133, phase 1): 16 blocks; cycle start and ovulation as event-date under 8665-2 and 11976-8; value-less markers on the HDS item coding; the HDS fertility answers; the home tests under laboratory; every row opt-in', () => {
      const SCT = 'http://snomed.info/sct';
      const LOINC = 'http://loinc.org';
      const FERT = 'https://hds.ngo/fhir/CodeSystem/fertility';
      const hds = (key) => ({ system: 'https://hds.ngo/fhir/CodeSystem/item', code: key, display: itemsById[key].label.en });
      const block = (k) => itemsById[k].fhir;
      for (const [k, code] of [['fertility-cycles-start', { system: LOINC, code: '8665-2', display: 'Last menstrual period start date' }], ['fertility-cycles-ovulation', { system: LOINC, code: '11976-8', display: 'Ovulation date' }]]) {
        assert.deepStrictEqual(block(k), { resourceType: 'Observation', category: 'fertility', alsoMatchCategories: ['social-history', 'exam'], code, value: { kind: 'event-date' }, profiles: {} }, k);
        assert.deepStrictEqual(itemsById[k].references.loinc, [code.code]);
      }
      for (const k of ['fertility-cycles-period-end', 'fertility-cycles-peak-day', 'fertility-cycles-lh-peak-day', 'fertility-genital-contact', 'body-vulva-bleeding-miscarriage']) {
        assert.deepStrictEqual(block(k), { resourceType: 'Observation', category: 'fertility', code: hds(k), profiles: {} }, k);
      }
      assert.deepStrictEqual(block('fertility-cycles-fertile-window'), { resourceType: 'Observation', category: 'fertility', code: hds('fertility-cycles-fertile-window'), effective: { from: 'span' }, profiles: {} });
      assert.deepStrictEqual(block('body-vulva-bleeding-browndark'), { resourceType: 'Observation', category: 'fertility', code: hds('body-vulva-bleeding-browndark'), alsoMatch: [{ system: SCT, code: '289537009', display: 'Passing altered blood from vagina' }], profiles: {} });
      assert.deepStrictEqual(block('body-vulva-bleeding-clots').code, { system: SCT, code: '289532003', display: 'Passing clots vaginally' });
      assert.deepStrictEqual(block('body-vulva-bleeding-postpartum').code, { system: SCT, code: '289576005', display: 'Lochia present' });
      const codes = (options) => Object.fromEntries(Object.entries(options).map(([k, c]) => [k, `${c.system === FERT ? 'FERT' : c.system === SCT ? 'SCT' : c.system} ${c.code}`]));
      const bleeding = block('body-vulva-bleeding');
      assert.deepStrictEqual(bleeding.code, hds('body-vulva-bleeding'));
      // 0.5, the amount not stated (B-2026-11-27-55, FHIR-ITEM-22), is the one SNOMED CT answer
      assert.deepStrictEqual(codes(bleeding.value.options), { 0: 'FERT bleeding-none', 0.08: 'FERT bleeding-spotting', 0.2: 'FERT bleeding-very-light', 0.35: 'FERT bleeding-light', 0.55: 'FERT bleeding-moderate', 0.75: 'FERT bleeding-heavy', 0.95: 'FERT bleeding-very-heavy', 0.5: 'SCT 289530006' });
      assert.deepStrictEqual(Object.fromEntries(Object.entries(bleeding.value.alsoMatch).map(([k, l]) => [k, l.map((c) => c.code)])), { 0.08: ['9126005'], 0.55: ['289539007'] });
      assert.deepStrictEqual(codes(block('body-vulva-menstrual-cup').value.options), { 0.35: 'FERT cup-fill-light', 0.55: 'FERT cup-fill-moderate', 0.75: 'FERT cup-fill-heavy' });
      const sex = block('fertility-sexual-activity');
      assert.deepStrictEqual(sex.code, { system: SCT, code: '364316005', display: 'Sexual intercourse observable' });
      assert.deepStrictEqual(codes(sex.value.options), { fertile: 'SCT 2314005', protected: 'SCT 63537005', incomplete: 'FERT intercourse-without-ejaculation', withdrawal: 'FERT intercourse-withdrawal', condom: 'FERT intercourse-condom', 'cervical-barrier': 'FERT intercourse-cervical-barrier', unspecified: 'SCT 70256003' });
      const lab = { us: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-lab', ips: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-results-laboratory-pathology-uv-ips' };
      const preg = block('fertility-test-pregnancy');
      assert.deepStrictEqual([preg.category, preg.code.code, preg.alsoMatch.map((c) => c.code), preg.profiles], ['laboratory', '2106-3', ['80384-1'], lab]);
      assert.deepStrictEqual(codes(preg.value.options), { '-1': 'SCT 260385009', 0: 'SCT 82334004', 1: 'SCT 10828004' });
      const opk = block('fertility-test-opk');
      assert.deepStrictEqual([opk.category, opk.code, opk.profiles], ['laboratory', hds('fertility-test-opk'), lab]);
      assert.deepStrictEqual(codes(opk.value.options), { '-1': 'SCT 260385009', 0: 'SCT 82334004', 0.5: 'FERT ovulation-test-high', 1: 'SCT 10828004' });
      assert.deepStrictEqual(itemsById['fertility-test-opk'].options.find((o) => o.value === 0.5).label, { en: 'High (approaching peak)', fr: 'Élevé (approche du pic)' });
      // 16 blocks; 10 grant roots of Observation|fertility; the two tests join the laboratory key. Phase 2 adds 9
      // fertility blocks and 8 roots (FHIR-ITEM-22).
      const fertility = Object.entries(itemsById).filter(([, i]) => i.fhir?.category === 'fertility').map(([k]) => k);
      assert.strictEqual(fertility.length, 14 + 9);
      assert.deepStrictEqual(fhirScopes['Observation|fertility'], FERTILITY_ROOTS);
      for (const k of ['fertility-test-opk', 'fertility-test-pregnancy']) assert.ok(fhirScopes['Observation|laboratory'].includes(k), k);
      // every new row is offered unticked; the bleeding row says what else it grants
      const { streamsById } = require('../src/streams');
      for (const s of FERTILITY_OPT_IN) assert.strictEqual(streamsById[s].consentOptIn, true, s);
      // the five quantitative urine hormones (F5): each its own laboratory row, unticked; their group is no row
      for (const s of URINE_HORMONES) assert.ok(fhirScopes['Observation|laboratory'].includes(s), s);
      assert.strictEqual(streamsById['body-urine-hormones'].consentOptIn, undefined);
      assert.match(streamsById['body-vulva-bleeding'].description.en, /brown or dark.*clots.*childbirth.*pregnancy loss/);
      assert.match(streamsById['body-vulva-bleeding'].description.fr, /bruns ou foncés.*caillots.*accouchement.*perte de grossesse/);
    });

    it('[FHIR-ITEM-21] the built pack: body-vulva-bleeding carries consentOptIn and its description in every locale of the pack; the OPK 0.5 label too', function () {
      const packPath = path.join(__dirname, '../dist/pack.json');
      if (!fs.existsSync(packPath)) return this.skip(); // npm run build has not run yet
      const pack = JSON.parse(fs.readFileSync(packPath, 'utf-8'));
      const find = (list, id) => {
        for (const s of list) {
          if (s.id === id) return s;
          const r = find(s.children ?? [], id);
          if (r) return r;
        }
      };
      const b = find(pack.streams, 'body-vulva-bleeding');
      if (b.consentOptIn == null) return this.skip(); // dist/pack.json predates this release
      assert.strictEqual(b.consentOptIn, true);
      assert.deepStrictEqual(Object.keys(b.description).sort(), ['de', 'en', 'es', 'fr', 'it', 'pt-BR']);
      for (const [lang, text] of Object.entries(b.description)) assert.ok(text.length > 0, lang);
      assert.deepStrictEqual(Object.keys(pack.items['fertility-test-opk'].options.find((o) => o.value === 0.5).label).sort(), ['de', 'en', 'es', 'fr', 'it', 'pt-BR']);
      assert.strictEqual(pack.fhirScopes['Observation|symptom'].length, 51);
      assert.strictEqual(pack.fhirScopes['Observation|fertility'].length, 18);
    });

    it('[FHIR-ITEM-22] fertility charting (plan 133, phase 2): the cervical fluid as a vector, its count, the cervix as coded components, the four averages, regularity and time trying; 8 opt-in roots; the two "unspecified" options (B-2026-11-27-55)', () => {
      const SCT = 'http://snomed.info/sct';
      const FERT = 'https://hds.ngo/fhir/CodeSystem/fertility';
      const ITEM = 'https://hds.ngo/fhir/CodeSystem/item';
      const block = (k) => itemsById[k].fhir;
      const fert = (code, display) => ({ system: FERT, code, display });
      // the cervical fluid: 364286003, one component per dimension of the eventType, cf-<dimension in kebab case>
      const mucus = block('body-vulva-mucus-inspect');
      assert.deepStrictEqual([mucus.resourceType, mucus.category, mucus.code, mucus.profiles], ['Observation', 'fertility', { system: SCT, code: '364286003', display: 'Cervical mucus feature' }, {}]);
      assert.strictEqual(mucus.value.kind, 'vector');
      const kebab = (k) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
      const { eventTypesById } = require('../src/eventTypes');
      const dims = Object.keys(eventTypesById('vulva-mucus-inspect/9d-vector').properties.vectors.properties);
      assert.deepStrictEqual(Object.keys(mucus.value.components), dims);
      for (const d of dims) assert.deepStrictEqual([mucus.value.components[d].system, mucus.value.components[d].code], [FERT, `cf-${kebab(d)}`], d);
      assert.strictEqual(mucus.value.components.sensation.display, 'Vulvar sensation');
      assert.deepStrictEqual(itemsById['body-vulva-mucus-inspect'].references.snomed, ['364286003']);
      // its count: a quantity in {#}, the HDS item coding, on the same stream (one consent row)
      assert.deepStrictEqual(block('body-vulva-mucus-inspect-count'), { resourceType: 'Observation', category: 'fertility', code: { system: ITEM, code: 'body-vulva-mucus-inspect-count', display: 'Cervical fluid observation count' }, value: { kind: 'quantity', units: { 'count/generic': '{#}' } }, profiles: {} });
      // the cervix: 364279006, SNOMED CT firm / soft and closed / open, HDS codes for height, tilt and the medium answers
      const cervix = block('body-vulva-cervix-position');
      assert.deepStrictEqual([cervix.code, cervix.value.kind], [{ system: SCT, code: '364279006', display: 'Uterine cervix feature' }, 'coded-components']);
      const short = (c) => `${c.system === FERT ? 'FERT' : c.system === SCT ? 'SCT' : c.system} ${c.code}`;
      const table = Object.fromEntries(Object.entries(cervix.value.components).map(([k, c]) => [k, { code: short(c.code), options: Object.fromEntries(Object.entries(c.options).map(([v, o]) => [v, short(o)])) }]));
      assert.deepStrictEqual(table, {
        height: { code: 'FERT cervix-height', options: { 0: 'FERT cervix-height-low', 0.5: 'FERT cervix-height-medium', 1: 'FERT cervix-height-high' } },
        firmness: { code: 'SCT 364282001', options: { 0: 'SCT 289774005', 0.5: 'FERT cervix-firmness-medium', 1: 'SCT 289773004' } },
        openness: { code: 'SCT 248924005', options: { 0: 'SCT 281128000', 0.5: 'FERT cervix-os-medium', 1: 'SCT 281127005' } },
        tilt: { code: 'FERT cervix-tilt', options: { 0: 'FERT cervix-tilt-straight', 0.5: 'FERT cervix-tilt-medium', 1: 'FERT cervix-tilt-tilted' } }
      });
      // the averages: dated when reported, quantities; the peak day a cycle day number, never a duration
      const quantity = (unit) => ({ kind: 'quantity', units: { 'time/d': unit } });
      assert.deepStrictEqual([block('fertility-cycles-average-length').code, block('fertility-cycles-average-length').value], [{ system: SCT, code: '161716008', display: 'Usual length of menstrual cycle' }, quantity('d')]);
      assert.deepStrictEqual([block('fertility-cycles-average-period').code, block('fertility-cycles-average-period').value], [{ system: SCT, code: '161715007', display: 'Usual duration of menstrual flow' }, quantity('d')]);
      assert.deepStrictEqual([block('fertility-cycles-average-luteal-phase').code.system, block('fertility-cycles-average-luteal-phase').value], [ITEM, quantity('d')]);
      assert.deepStrictEqual([block('fertility-cycles-average-peak-day').code.system, block('fertility-cycles-average-peak-day').value], [ITEM, quantity('{cycle-day}')]);
      for (const k of ['fertility-cycles-average-length', 'fertility-cycles-average-period', 'fertility-cycles-average-luteal-phase', 'fertility-cycles-average-peak-day']) assert.strictEqual(block(k).effective, undefined, k);
      // regularity: the SNOMED CT observable and findings, no-periods an HDS code and never 14302001 Amenorrhea
      const reg = block('fertility-cycles-regularity');
      assert.deepStrictEqual(reg.code, { system: SCT, code: '364307006', display: 'Regularity of menstrual cycle' });
      assert.deepStrictEqual(reg.value.options, { regular: { system: SCT, code: '302757007', display: 'Regular periods' }, irregular: { system: SCT, code: '80182007', display: 'Irregular periods' }, 'no-periods': fert('no-current-periods', 'No current periods (as reported)') });
      assert.ok(!JSON.stringify(reg).includes('14302001'));
      // time trying: the HDS item coding (169449001 is a reference, not the code), one ttc-<option value> code per band
      const ttc = block('fertility-ttc-duration');
      assert.deepStrictEqual(ttc.code, { system: ITEM, code: 'fertility-ttc-duration', display: 'Time trying to conceive' });
      assert.deepStrictEqual(Object.entries(ttc.value.options).map(([k, c]) => [k, c.system, c.code]), itemsById['fertility-ttc-duration'].options.map((o) => [o.value, FERT, `ttc-${o.value}`]));
      assert.deepStrictEqual(itemsById['fertility-ttc-duration'].references.snomed, ['169449001']);
      // 8 new roots, each its own row, offered unticked
      const { streamsById } = require('../src/streams');
      for (const s of FERTILITY_ROOTS_P2) {
        assert.ok(fhirScopes['Observation|fertility'].includes(s), s);
        assert.strictEqual(streamsById[s].consentOptIn, true, s);
      }
      // the cervical fluid row reads "Cervical fluid › Cervical fluid observations"
      assert.deepStrictEqual(streamsById['body-vulva-mucus'].label, { en: 'Cervical fluid', fr: 'Glaire cervicale' });
      assert.deepStrictEqual(streamsById['body-vulva-mucus-inspect'].label, { en: 'Cervical fluid observations', fr: 'Observations de la glaire cervicale' });
      // B-2026-11-27-55: the two options are marked unspecified, the bleeding one listed last; the eventType admits the new value
      const bleeding = itemsById['body-vulva-bleeding'];
      assert.deepStrictEqual(bleeding.options.at(-1), { value: 0.5, label: { en: 'Bleeding (amount not stated)', fr: 'Saignement (intensité non précisée)' }, unspecified: true });
      assert.deepStrictEqual(bleeding.options.filter((o) => o.unspecified).map((o) => o.value), [0.5]);
      const sex = itemsById['fertility-sexual-activity'];
      assert.deepStrictEqual(sex.options.find((o) => o.value === 'unspecified'), { value: 'unspecified', label: { en: 'Intercourse, protection not stated', fr: 'Rapport sexuel, protection non précisée' }, unspecified: true });
      assert.deepStrictEqual(sex.options.filter((o) => o.unspecified).map((o) => o.value), ['unspecified']);
      assert.ok(eventTypesById('reproductive-sexuality/detailed').enum.includes('unspecified'));
      // no other item carries the marker
      const marked = Object.entries(itemsById).filter(([, i]) => (i.options ?? []).some((o) => o.unspecified)).map(([k]) => k).sort();
      assert.deepStrictEqual(marked, ['body-vulva-bleeding', 'fertility-sexual-activity']);
    });

    it('[FHIR-ITEM-23] the built pack: the two "unspecified" options and the relabelled cervical fluid streams have a text in every locale of the pack (plan 133, phase 2)', function () {
      const packPath = path.join(__dirname, '../dist/pack.json');
      if (!fs.existsSync(packPath)) return this.skip(); // npm run build has not run yet
      const pack = JSON.parse(fs.readFileSync(packPath, 'utf-8'));
      const option = pack.items['fertility-sexual-activity'].options.find((o) => o.value === 'unspecified');
      if (option == null) return this.skip(); // dist/pack.json predates this release
      const locales = ['de', 'en', 'es', 'fr', 'it', 'pt-BR'];
      assert.deepStrictEqual(Object.keys(option.label).sort(), locales);
      assert.strictEqual(option.unspecified, true);
      const bleed = pack.items['body-vulva-bleeding'].options.find((o) => o.value === 0.5);
      assert.deepStrictEqual([Object.keys(bleed.label).sort(), bleed.unspecified], [locales, true]);
      const find = (list, id) => {
        for (const s of list) {
          if (s.id === id) return s;
          const r = find(s.children ?? [], id);
          if (r) return r;
        }
      };
      for (const id of ['body-vulva-mucus', 'body-vulva-mucus-inspect']) assert.deepStrictEqual(Object.keys(find(pack.streams, id).label).sort(), locales, id);
      assert.strictEqual(find(pack.streams, 'body-vulva-mucus-inspect').label.de, 'Beobachtungen des Zervixschleims');
    });

    it('[FHIR-ITEM-2] wellbeing-general-health: 5 levels, higher is better, LOINC answers on every option', () => {
      const gh = itemsById['wellbeing-general-health'];
      assert.strictEqual(gh.eventType, 'ratio/proportion');
      assert.deepStrictEqual(gh.options.map((o) => [o.value, o.label.en]), [[1, 'Excellent'], [0.75, 'Very good'], [0.5, 'Good'], [0.25, 'Fair'], [0, 'Poor']]);
      assert.deepStrictEqual(gh.fhir.code, { system: 'http://loinc.org', code: '61577-3', display: 'In general, would you say your health is [PROMIS]' });
      // keyed by String(option value): 1.0 is "1", 0.0 is "0"
      assert.deepStrictEqual(Object.fromEntries(Object.entries(gh.fhir.value.options).map(([k, c]) => [k, c.code])),
        { 1: 'LA9206-9', 0.75: 'LA13913-1', 0.5: 'LA8967-7', 0.25: 'LA8968-5', 0: 'LA8969-3' });
      assert.strictEqual(gh.fhir.profiles.ips, undefined, 'no IPS profile: base resource');
    });

    it('[FHIR-ITEM-3] condition-coded takes its code from the datasource selection and has no value', () => {
      const c = itemsById['condition-coded'].fhir;
      assert.deepStrictEqual(c.code, { from: 'datasource', field: 'condition' });
      assert.strictEqual(c.value, undefined);
    });

    it('[FHIR-ITEM-4] the Patient is assembled from profile items; the other profile items stay unmapped', () => {
      const elements = Object.fromEntries(Object.entries(itemsById).filter(([, it]) => it.fhir?.element != null).map(([k, it]) => [k, it.fhir.element]));
      assert.deepStrictEqual(elements, {
        'profile-addresscountry': 'address.country',
        'profile-date-of-birth': 'birthDate',
        'profile-name': 'name.given',
        'profile-surname': 'name.family',
        'profile-sex': 'gender'
      });
      for (const k of ['profile-birthcountry', 'profile-ethnicity', 'profile-avatar', 'profile-display-name', 'profile-reproductive-stage']) {
        assert.strictEqual(itemsById[k].fhir, undefined, `${k} is mapped`);
      }
      assert.deepStrictEqual(Object.fromEntries(Object.entries(itemsById['profile-sex'].fhir.value.options).map(([k, c]) => [k, c.code])), { male: 'male', female: 'female', other: 'other' });
    });

    it('[FHIR-ITEM-5] import-only codings: 55284-4 on blood pressure, the finer US Core smoking answers on `current`, survey and encounter-diagnosis categories', () => {
      const bp = itemsById['body-blood-pressure'].fhir;
      assert.deepStrictEqual(bp.alsoMatch, [{ system: 'http://loinc.org', code: '55284-4', display: 'Blood pressure systolic and diastolic' }]);
      const smoke = itemsById['lifestyle-tobacco-smoking'].fhir;
      assert.deepStrictEqual(Object.keys(smoke.value.alsoMatch), ['current']);
      assert.deepStrictEqual(smoke.value.alsoMatch.current.map((c) => [c.code, c.display]), [
        ['449868002', 'Smokes tobacco daily'],
        ['428041000124106', 'Occasional tobacco smoker'],
        ['428071000124103', 'Heavy tobacco smoker'],
        ['428061000124105', 'Light tobacco smoker']
      ]);
      assert.deepStrictEqual(smoke.alsoMatchCategories, ['survey']);
      assert.deepStrictEqual(itemsById['condition-coded'].fhir.alsoMatchCategories, ['encounter-diagnosis']);
    });

    it('[FHIR-ITEM-6] body-heart-rate: 8867-4 in /min, the same code the blood-pressure split renders the pulse with', () => {
      const hr = itemsById['body-heart-rate'].fhir;
      assert.deepStrictEqual(hr.code, { system: 'http://loinc.org', code: '8867-4', display: 'Heart rate' });
      assert.deepStrictEqual(hr.value, { kind: 'quantity', units: { 'frequency/bpm': '/min' } });
      assert.deepStrictEqual(hr.code, itemsById['body-blood-pressure'].fhir.split.rate.code);
      assert.deepStrictEqual(hr.profiles, itemsById['body-blood-pressure'].fhir.split.rate.profiles);
    });

    it('[FHIR-ITEM-11] medications (plan 115): the intake items are a MedicationStatement, the prescriptions a MedicationRequest; coded items take the drug from the datasource, basic ones the name as text; one Dosage shape', () => {
      const sct = (code, display) => ({ system: 'http://snomed.info/sct', code, display });
      const intake = itemsById['medication-intake-coded'].fhir;
      assert.strictEqual(intake.resourceType, 'MedicationStatement');
      assert.strictEqual(intake.category, undefined, 'a bare scope key: no category table');
      assert.deepStrictEqual(intake.code, { from: 'datasource', field: 'drug' });
      assert.strictEqual(intake.dosage.field, 'intake');
      assert.deepStrictEqual(intake.dosage.doseUnits, { 'dose/tablet': '{tbl}', 'dose/drop': '[drp]', 'dose/puff': '{puff}', 'dose/application': '{application}', 'dose/suppository': '{suppository}', 'dose/unit': '[IU]', 'dose/sachet': '{sachet}', 'dose/patch': '{patch}', 'dose/ampoule': '{ampoule}', 'mass/mg': 'mg', 'mass/mcg': 'ug', 'mass/g': 'g', 'volume/ml': 'mL' });
      assert.deepStrictEqual(intake.dosage.routes.oral, sct('26643006', 'Oral route'));
      assert.deepStrictEqual(intake.dosage.routes.inhalation, sct('447694001', 'Respiratory tract route'));
      assert.deepStrictEqual(intake.dosage.routes.parenteral, { text: 'Parenteral' }, 'no active SNOMED CT route concept');
      assert.deepStrictEqual(Object.keys(intake.dosage.routes).sort(), ['inhalation', 'intramuscular', 'intravenous', 'nasal', 'ophthalmic', 'oral', 'otic', 'parenteral', 'rectal', 'subcutaneous', 'sublingual', 'topical', 'transdermal', 'vaginal']);
      assert.deepStrictEqual(intake.profiles, { ips: 'http://hl7.org/fhir/uv/ips/StructureDefinition/MedicationStatement-uv-ips' }, 'US Core has no MedicationStatement profile');
      const basic = itemsById['medication-intake-basic'].fhir;
      assert.deepStrictEqual(basic, { ...intake, code: { from: 'text', field: 'name' } });
      const rx = itemsById['medication-prescription-coded'].fhir;
      assert.strictEqual(rx.resourceType, 'MedicationRequest');
      assert.deepStrictEqual(rx.code, { from: 'datasource', field: 'drug' });
      assert.deepStrictEqual(rx.dosage, { ...intake.dosage, field: 'posology' });
      assert.deepStrictEqual(rx.profiles, {
        us: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-medicationrequest',
        ips: 'http://hl7.org/fhir/uv/ips/StructureDefinition/MedicationRequest-uv-ips'
      });
      assert.deepStrictEqual(itemsById['medication-prescription-basic'].fhir, { ...rx, code: { from: 'text', field: 'name' } });
      // CIS: the ANS SMT's BDPM CodeSystem (its specialite concepts are the CIS codes; evidence in mapping.yaml), not an HDS namespace
      assert.deepStrictEqual(fhirMapping.productSystems, { Swissmedic: 'https://hds.ngo/fhir/sid/swissmedic', CIS: 'https://smt.esante.gouv.fr/terminologie-bdpm' });
    });

    it('[FHIR-ITEM-13] procedures (plan 115): both procedure items are a Procedure under a bare scope key; the coded item takes its code from the datasource, the basic one the name as text; count is never rendered', () => {
      const profiles = {
        us: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-procedure',
        ips: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Procedure-uv-ips'
      };
      assert.deepStrictEqual(itemsById['procedure-coded'].fhir, { resourceType: 'Procedure', code: { from: 'datasource', field: 'procedure' }, profiles });
      assert.deepStrictEqual(itemsById['procedure-basic'].fhir, { resourceType: 'Procedure', code: { from: 'text', field: 'name' }, ignore: ['count', 'robotAssisted'], profiles });
      // 4.8.0 (B-2026-11-16-1): robotAssisted is on the form, still not rendered; findings is not a form field (an array).
      assert.deepStrictEqual(Object.keys(itemsById['procedure-basic'].composite), ['name', 'count', 'robotAssisted', 'notes']);
      assert.strictEqual(itemsById['procedure-basic'].composite.robotAssisted.type, 'checkbox');
      assert.strictEqual(fhirMapping.categories.Procedure, undefined, 'no category table: a bare scope key, for good');
      for (const k of ['procedure-basic', 'procedure-coded']) {
        assert.strictEqual(itemsById[k].streamId, 'procedure');
        assert.strictEqual(itemsById[k].duration, undefined, `${k}: a point event, no duration declared`);
      }
    });

    it('[FHIR-ITEM-15] treatments (plan 133): both treatment items are a Procedure under the same bare key, with their status from the span; count is never rendered', () => {
      const profiles = itemsById['procedure-coded'].fhir.profiles;
      assert.deepStrictEqual(itemsById['treatment-coded'].fhir, { resourceType: 'Procedure', code: { from: 'datasource', field: 'regimen' }, status: { from: 'span' }, profiles });
      assert.deepStrictEqual(itemsById['treatment-basic'].fhir, { resourceType: 'Procedure', code: { from: 'text', field: 'name' }, status: { from: 'span' }, ignore: ['count'], profiles });
      for (const k of ['treatment-basic', 'treatment-coded']) {
        assert.strictEqual(itemsById[k].streamId, 'treatment');
        assert.strictEqual(itemsById[k].duration.canBeNull, true, `${k}: a span may still run`);
      }
    });

    it('[FHIR-ITEM-14] questionnaire answers (plan 115): the answer item is a QuestionnaireResponse under a bare scope key, with no code and no profile claimed; the request item is a Questionnaire under a bare scope key of its own, on a sibling stream; the root is explicitGrantOnly and the consent text names everything a grant shows', () => {
      const answer = itemsById['questionnaire-answer'];
      const request = itemsById['questionnaire-request'];
      // no profile on any flavour: the US Core profile is not claimed (FHIR-MAPPING.md § No profile is claimed)
      assert.deepStrictEqual(answer.fhir, { resourceType: 'QuestionnaireResponse', profiles: {} });
      assert.strictEqual(fhirMapping.categories.QuestionnaireResponse, undefined, 'no category table: a bare scope key, for good');
      assert.deepStrictEqual([answer.streamId, answer.eventType, answer.type], ['questionnaire-answer', 'questionnaire/answer-v1', 'system']);
      assert.deepStrictEqual([request.streamId, request.eventType, request.type], ['questionnaire-request', 'questionnaire/request-v1', 'system']);
      // the request (Questionnaire slice): the same shape of block, its own bare key, no profile either
      assert.deepStrictEqual(request.fhir, { resourceType: 'Questionnaire', profiles: {} });
      assert.strictEqual(fhirMapping.categories.Questionnaire, undefined, 'no category table: a bare scope key, for good');
      const { streamsById } = require('../src/streams');
      assert.deepStrictEqual(streamsById.questionnaire.children.map((c) => c.id), ['questionnaire-request', 'questionnaire-answer']);
      // the consent text says what a bare label hides: answers on any health topic, with the qualifier the person
      // added and the reason typed when declining (both free content the grant shows)
      for (const id of ['questionnaire', 'questionnaire-answer']) {
        assert.match(streamsById[id].description.en, /any health topic/);
        assert.match(streamsById[id].description.fr, /tout sujet de santé/);
        assert.match(streamsById[id].description.en, /any detail you added and the reason you gave for not answering/);
        assert.match(streamsById[id].description.fr, /les précisions que vous avez ajoutées et la raison que vous avez donnée pour ne pas répondre/);
      }
      // granted on purpose only: the marker is on the root (the whole subtree), and every description says so
      assert.strictEqual(streamsById.questionnaire.explicitGrantOnly, true);
      for (const id of ['questionnaire', 'questionnaire-request', 'questionnaire-answer']) {
        assert.match(streamsById[id].description.en, /Never included when you share all your data: shared only when you name them\.$/);
        assert.match(streamsById[id].description.fr, /Jamais inclus(es)? quand vous partagez toutes vos données : partagée?s seulement si vous les nommez\.$/);
      }
      // one French form for the consent row, the stream and the group: the plural
      assert.strictEqual(answer.label.fr, 'Réponses aux questionnaires');
      assert.strictEqual(streamsById['questionnaire-answer'].label.fr, answer.label.fr);
    });
  });

  describe('[FHIR-SCH] the schema', () => {
    it('[FHIR-SCH-1] refuses a label instead of a canonical system URI, a coding without display, and unknown keys', () => {
      const a = item('body-weight');
      a.fhir.code.system = 'loinc';
      assert.throws(() => checkItem(a, 'w'), /pattern/);
      const b = item('body-weight');
      delete b.fhir.code.display;
      assert.throws(() => checkItem(b, 'w'), /display/);
      const c = item('body-weight');
      c.fhir.extra = 1;
      assert.throws(() => checkItem(c, 'w'), /additional properties/);
    });

    it('[FHIR-SCH-2] discriminates by value kind: a field of another kind is refused', () => {
      const a = item('body-weight');
      a.fhir.value.options = { 1: coding('1') };
      assert.throws(() => checkItem(a, 'w'), /additional properties/);
      const b = item('lifestyle-tobacco-smoking');
      b.fhir.value.units = { x: 'kg' };
      assert.throws(() => checkItem(b, 's'), /additional properties/);
      const c = item('body-blood-pressure');
      c.fhir.value.units = { x: 'kg' };
      assert.throws(() => checkItem(c, 'bp'), /additional properties/);
      const d = item('body-weight');
      delete d.fhir.value.units;
      assert.throws(() => checkItem(d, 'w'), /units/);
    });

    it('[FHIR-SCH-3] removed shapes are refused: scaled, datasource-codes, split pair, null profile, empty unit', () => {
      const a = item('wellbeing-general-health');
      a.fhir.value = { kind: 'scaled', multiplier: 100 };
      assert.throws(() => checkItem(a, 'gh'), /allowed values/);
      const b = item('condition-coded');
      b.fhir.value = { kind: 'datasource-codes', field: 'condition' };
      assert.throws(() => checkItem(b, 'c'), /allowed values/);
      const c = item('body-blood-pressure');
      c.fhir.split.rate.category = 'vital-signs';
      assert.throws(() => checkItem(c, 'bp'), /additional properties/);
      const d = item('wellbeing-general-health');
      d.fhir.profiles.ips = null;
      assert.throws(() => checkItem(d, 'gh'), /must be string/);
      const e = item('body-weight');
      e.fhir.value.units['mass/kg'] = '';
      assert.throws(() => checkItem(e, 'w'), /fewer than 1 characters/);
    });

    it('[FHIR-SCH-8] scaled-quantity: each eventType takes a UCUM unit and a positive factor, nothing else; alsoEmit is a list of codings', () => {
      const s = () => item('body-blood-hba1c');
      checkItem(s(), 'a');
      const a = s();
      a.fhir.value.units['ratio/proportion'] = '%';
      assert.throws(() => checkItem(a, 'a'), /must be object/);
      const b = s();
      delete b.fhir.value.units['ratio/proportion'].factor;
      assert.throws(() => checkItem(b, 'a'), /must have required property 'factor'/);
      const c = s();
      c.fhir.value.units['ratio/proportion'].factor = 0;
      assert.throws(() => checkItem(c, 'a'), /must be > 0/);
      const d = s();
      d.fhir.value.units['ratio/proportion'].offset = 1;
      assert.throws(() => checkItem(d, 'a'), /additional properties/);
      const e = s();
      e.fhir.value.scale = 100;
      assert.throws(() => checkItem(e, 'a'), /additional properties/);
      const f = item('body-weight');
      f.fhir.value.units['mass/kg'] = { unit: 'kg', factor: 1 };
      assert.throws(() => checkItem(f, 'w'), /must be string/);
      const g = item('body-oxygen-saturation');
      g.fhir.alsoEmit = [];
      assert.throws(() => checkItem(g, 'o'), /fewer than 1 items/);
      g.fhir.alsoEmit = [{ system: 'http://loinc.org', code: '2708-6' }];
      assert.throws(() => checkItem(g, 'o'), /display/);
    });

    it('[FHIR-SCH-9] fixed-coded: codings (a non-empty list), an optional alsoMatch list and an optional component { absent, code, options }, nothing else; effective is { from: span } with an optional day: true (plan 133)', () => {
      const s = () => item('activity-yoga-intensity');
      checkItem(s(), 'y');
      checkItem(item('activity-yoga'), 'y');
      const a = s();
      a.fhir.value.codings = [];
      assert.throws(() => checkItem(a, 'y'), /fewer than 1 items/);
      const b = s();
      delete b.fhir.value.codings;
      assert.throws(() => checkItem(b, 'y'), /must have required property 'codings'/);
      const c = s();
      c.fhir.value.alsoMatch = [];
      assert.throws(() => checkItem(c, 'y'), /fewer than 1 items/);
      const d = s();
      delete d.fhir.value.component.absent;
      assert.throws(() => checkItem(d, 'y'), /must have required property 'absent'/);
      const e = s();
      e.fhir.value.component.unit = '1';
      assert.throws(() => checkItem(e, 'y'), /additional properties/);
      const f = s();
      f.fhir.value.options = {};
      assert.throws(() => checkItem(f, 'y'), /additional properties/);
      const g = s();
      g.fhir.value.component.options = {};
      assert.throws(() => checkItem(g, 'y'), /fewer than 1 properties/);
      const h = s();
      h.fhir.effective = { from: 'period' };
      assert.throws(() => checkItem(h, 'y'), /allowed values/);
      const i = s();
      i.fhir.effective = { from: 'span', day: false };
      assert.throws(() => checkItem(i, 'y'), /must be equal to constant/);
      const j = s();
      j.fhir.effective = { from: 'span', required: true };
      assert.throws(() => checkItem(j, 'y'), /additional properties/);
      const k = s();
      k.fhir.effective = {};
      assert.throws(() => checkItem(k, 'y'), /must have required property 'from'/);
      checkItem(item('activity-steps'), 's');
    });

    it('[FHIR-SCH-10] fixed-coded component.alsoMatch (option → codings) and component.negation { option, code }; value kind event-date holds kind only (plan 133 symptoms, fertility)', () => {
      const s = () => item('symptom-gastrointestinal-nausea-severity');
      checkItem(s(), 'n');
      const a = s();
      a.fhir.value.component.alsoMatch = {};
      assert.throws(() => checkItem(a, 'n'), /fewer than 1 properties/);
      const b = s();
      b.fhir.value.component.alsoMatch = { 0: [] };
      assert.throws(() => checkItem(b, 'n'), /fewer than 1 items/);
      const b2 = s();
      b2.fhir.value.component.alsoMatch = { 0: coding('X') };
      assert.throws(() => checkItem(b2, 'n'), /must be array/);
      const c = s();
      delete c.fhir.value.component.negation.code;
      assert.throws(() => checkItem(c, 'n'), /must have required property 'code'/);
      const d = s();
      delete d.fhir.value.component.negation.option;
      assert.throws(() => checkItem(d, 'n'), /must have required property 'option'/);
      const e = s();
      e.fhir.value.component.negation.alsoMatch = [coding('X')];
      assert.throws(() => checkItem(e, 'n'), /additional properties/);
      const f = s();
      f.fhir.value.component.negation.option = 0;
      assert.throws(() => checkItem(f, 'n'), /must be string/);
      // event-date: the kind alone
      const g = item('fertility-cycles-start');
      checkItem(g, 'g');
      g.fhir.value.units = { 'activity/plain': 'd' };
      assert.throws(() => checkItem(g, 'g'), /additional properties/);
    });

    it('[FHIR-SCH-11] vector: components (dimension → coding), nothing else; coded-components: components (field → { code, options }), nothing else; the option marker unspecified is true only (plan 133 fertility, phase 2)', () => {
      const v = () => item('body-vulva-mucus-inspect');
      checkItem(v(), 'v');
      const a = v();
      a.fhir.value.components = {};
      assert.throws(() => checkItem(a, 'v'), /fewer than 1 properties/);
      const b = v();
      b.fhir.value.components.wetness = { code: coding('X') };
      assert.throws(() => checkItem(b, 'v'), /must have required property 'system'/);
      const c = v();
      c.fhir.value.unit = '1';
      assert.throws(() => checkItem(c, 'v'), /additional properties/);
      const d = v();
      d.fhir.value.components['Bad-key'] = coding('X');
      assert.throws(() => checkItem(d, 'v'), /property name must be valid/);
      const cc = () => item('body-vulva-cervix-position');
      checkItem(cc(), 'c');
      const e = cc();
      delete e.fhir.value.components.tilt.options;
      assert.throws(() => checkItem(e, 'c'), /must have required property 'options'/);
      const f = cc();
      f.fhir.value.components.tilt.options = {};
      assert.throws(() => checkItem(f, 'c'), /fewer than 1 properties/);
      const g = cc();
      g.fhir.value.components.tilt.unit = '1';
      assert.throws(() => checkItem(g, 'c'), /additional properties/);
      // no per-option alsoMatch (v2 item 7, F12)
      const h = cc();
      h.fhir.value.components.tilt.alsoMatch = { 0: [coding('X')] };
      assert.throws(() => checkItem(h, 'c'), /additional properties/);
      // the option marker: true or absent
      const i = item('body-vulva-bleeding');
      i.options.at(-1).unspecified = false;
      assert.throws(() => checkItem(i, 'b'), /must be equal to constant/);
      const j = item('wellbeing-general-health');
      j.options[0].unspecified = true;
      checkItem(j, 'gh');
    });

    it('[FHIR-SCH-4] a code source is `{ from: datasource, field }`, `{ from: eventType, codings }`, `{ from: content, field, translate, unknown }` or `{ from: text, field }` and nothing else', () => {
      const a = item('condition-coded');
      a.fhir.code.from = 'stream';
      assert.throws(() => checkItem(a, 'c'), /allowed values/);
      const txt = item('medication-intake-basic');
      checkItem(txt, 'm');
      txt.fhir.code.translate = {};
      assert.throws(() => checkItem(txt, 'm'), /additional properties/);
      const txt2 = item('medication-intake-basic');
      delete txt2.fhir.code.field;
      assert.throws(() => checkItem(txt2, 'm'), /must have required property 'field'/);
      const proc = item('procedure-basic');
      checkItem(proc, 'p');
      proc.fhir.resourceType = 'ServiceRequest';
      assert.throws(() => checkItem(proc, 'p'), /allowed values/);
      // a QuestionnaireResponse block has no code and nothing else; every other resourceType needs its code
      const qr = item('questionnaire-answer');
      checkItem(qr, 'q');
      qr.fhir.code = coding('1');
      assert.throws(() => checkItem(qr, 'q'), /must NOT have more than 2 properties/);
      const qn = item('questionnaire-request');
      checkItem(qn, 'q');
      qn.fhir.code = coding('1');
      assert.throws(() => checkItem(qn, 'q'), /must NOT have more than 2 properties/);
      const noCode = item('procedure-basic');
      delete noCode.fhir.code;
      assert.throws(() => checkItem(noCode, 'p'), /must have required property 'code'/);
      const ct = item('condition-coded');
      ct.fhir.code.from = 'content';
      assert.throws(() => checkItem(ct, 'c'), /must have required property 'translate'/);
      const doc = item('document');
      checkItem(doc, 'document');
      const noUnknown = item('document');
      delete noUnknown.fhir.code.unknown;
      assert.throws(() => checkItem(noUnknown, 'document'), /must have required property 'unknown'/);
      const badKey = item('document');
      badKey.fhir.code.translate['SNOMED-CT|1'] = { system: 'http://loinc.org', code: '1', display: 'x' };
      assert.throws(() => checkItem(badKey, 'document'), /propertyNames|pattern/);
      const extra = item('document');
      extra.fhir.code.codings = {};
      assert.throws(() => checkItem(extra, 'document'), /additional properties/);
      const b = item('condition-coded');
      b.fhir.code.display = 'x';
      assert.throws(() => checkItem(b, 'c'), /additional properties/);
      const g = () => item('body-blood-serum-glucose-fasting');
      checkItem(g(), 'g');
      const c = g();
      c.fhir.code.field = 'x';
      assert.throws(() => checkItem(c, 'g'), /additional properties/);
      const d = g();
      delete d.fhir.code.codings;
      assert.throws(() => checkItem(d, 'g'), /must have required property 'codings'/);
      const e = g();
      delete e.fhir.code.codings['concentration/mmol-l'];
      assert.throws(() => checkItem(e, 'g'), /fewer than 2 properties/);
      const f = g();
      f.fhir.code.codings['concentration/mg-dl'] = { system: 'LOINC', code: '1558-6', display: 'x' };
      assert.throws(() => checkItem(f, 'g'), /must match pattern/);
      const h = item('condition-coded');
      h.fhir.code = { from: 'datasource', codings: {} };
      assert.throws(() => checkItem(h, 'c'), /must have required property 'field'/);
    });

    it('[FHIR-SCH-5] a companion block holds companionOf only', () => {
      const a = item('body-temperature-basal');
      a.fhir = { companionOf: 'body-weight' };
      checkItem(a, 't');
      a.fhir.category = 'vital-signs';
      assert.throws(() => checkItem(a, 't'), /additional properties/);
    });

    it('[FHIR-SCH-7] a Patient element block holds resourceType, element and value only; the element list is the checker\'s', () => {
      const a = item('profile-name');
      a.fhir.element = 'name.prefix';
      assert.throws(() => checkItem(a, 'n'), /allowed values/);
      const b = item('profile-name');
      b.fhir.category = 'demographics';
      assert.throws(() => checkItem(b, 'n'), /additional properties/);
      const c = item('profile-name');
      c.fhir.profiles = {};
      assert.throws(() => checkItem(c, 'n'), /additional properties/);
      const d = item('profile-name');
      d.fhir.resourceType = 'Practitioner';
      assert.throws(() => checkItem(d, 'n'), /allowed values/);
      const [, defsSchema] = schemasToBePublished().map((f) => f.content);
      assert.deepStrictEqual(defsSchema.definitions.fhirElement.properties.element.enum, Object.keys(PATIENT_ELEMENTS));
    });

    it('[FHIR-SCH-6] round trip: every published item validates against the published schema, compiled afresh', () => {
      const [itemSchema, defsSchema] = schemasToBePublished().map((f) => JSON.parse(JSON.stringify(f.content)));
      const ajv = new Ajv({ schemas: [itemSchema, defsSchema], allowUnionTypes: true });
      const validate = ajv.getSchema(itemSchema.$id);
      const published = JSON.parse(JSON.stringify(toBePublished()[0].content));
      for (const [key, it] of Object.entries(published)) {
        assert.ok(validate(it), `${key}: ${ajv.errorsText(validate.errors)}`);
      }
    });
  });

  describe('[FHIR-MAP] the block agrees with its item', () => {
    it('[FHIR-MAP-1] quantity units cover exactly the item eventTypes, on number items only', () => {
      const a = item('body-weight');
      delete a.fhir.value.units['mass/lb'];
      assert.throws(() => check(a), /missing \[mass\/lb\]/);
      const b = item('body-weight');
      b.fhir.value.units['mass/g'] = 'g';
      assert.throws(() => check(b), /unknown \[mass\/g\]/);
      const c = item('wellbeing-general-health');
      c.fhir.value = { kind: 'quantity', units: { 'ratio/proportion': '1' } };
      assert.throws(() => check(c), /applies to "number" items only/);
    });

    it('[FHIR-MAP-16] two eventTypes of one quantity block never share a UCUM unit, annotations aside and powers of ten alike', () => {
      assert.deepStrictEqual(['{beats}/min', '/min', '{score}', '1', 'kg'].map(ucumKey), ['/min', '/min', '1', '1', 'kg']);
      const a = item('body-weight');
      a.fhir.value.units['mass/lb'] = 'kg';
      assert.throws(() => check(a), /eventTypes "mass\/kg" and "mass\/lb" share the UCUM unit "kg"/);
      const b = item('body-weight');
      b.fhir.value.units['mass/kg'] = '{net}kg';
      b.fhir.value.units['mass/lb'] = 'kg{gross}';
      assert.throws(() => check(b), /share the UCUM unit "kg" \(annotations aside\)/);
      // one unit written with other powers of ten is one, as the importer reads it (hds-fhir-js `sameUcum`)
      for (const [x, y] of [['10*3/uL', '10*6/mL'], ['10*9/L', '10*6/mL'], ['10*12/l', '10*9/mL'], ['/uL', '10*6/L'], ['m[IU]/L', 'u[IU]/mL'], ['[iU]/L', 'm[IU]/mL'], ['ug/L', 'ng/mL'], ['ug/mg', 'mg/g'], ['10*-3.g/L', 'mg/L'], ['10^3/uL', '10*6/mL'], ['10*/L', '10*1/L'], ['10*+3/uL', '10*6/mL'], ['{cells}/uL', '10*6/L'], ['meq/L', 'ueq/mL'], ['mol/L', 'mmol/mL'], ['kU/L', 'U/mL']]) {
        assert.strictEqual(ucumUnitKey(x), ucumUnitKey(y), `${x} is ${y}`);
      }
      for (const [x, y] of [['10*3/uL', '10*9/mL'], ['mg/dL', 'mg/L'], ['mmol/L', 'mg/dL'], ['U/L', '[IU]/L'], ['meq/L', 'mmol/L'], ['mg/g', '10*-3'], ['mg/ML', 'pg/mL'], ['mg//L', 'mg/L'], ['10*123/L', '10*123/l'], ['g/L.g', 'g/L/g'], ['mm[Hg]', 'cm[Hg]'], ['mL/min', 'mL/min/{1.73_m2}']]) {
        assert.notStrictEqual(ucumUnitKey(x), ucumUnitKey(y), `${x} is not ${y}`);
      }
      const c = item('body-blood-cbc-wbc');
      c.fhir.value.units['concentration/count-ul'] = '10*9/L';
      assert.throws(() => check(c), /eventTypes "concentration\/megacount-ml" and "concentration\/count-ul" share the UCUM unit "10\*9\/L" \("10\*6\/mL", powers of ten alike\)/);
      // a code read as powers of ten and one compared as written are never one, whatever they look like
      assert.notStrictEqual(ucumUnitKey('10^3 g/L'), ucumUnitKey('kg/L'));
    });

    it('[FHIR-MAP-2] coded options match the item options and codings are unique within the item', () => {
      const a = item('lifestyle-tobacco-smoking');
      delete a.fhir.value.options.current;
      assert.throws(() => check(a), /missing \[current\]/);
      const b = item('lifestyle-tobacco-smoking');
      b.fhir.value.options.current = b.fhir.value.options.former;
      assert.throws(() => check(b), /appears more than once/);
    });

    it('[FHIR-MAP-3] coded is refused on a multi-select', () => {
      const ms = Object.entries(itemsById).find(([, it]) => it.type === 'multi-select');
      assert.ok(ms, 'the model has a multi-select item');
      const it = structuredClone(ms[1]);
      it.fhir = { resourceType: 'Observation', category: 'survey', code: coding('1'), value: { kind: 'coded', options: {} }, profiles: {} };
      for (const o of it.options) it.fhir.value.options[String(o.value)] = coding(String(o.value));
      assert.throws(() => check(it), /multi-select is not supported/);
    });

    it('[FHIR-MAP-4] category is required for Observation and Condition, and checked against its resourceType table', () => {
      const a = item('body-weight');
      a.fhir.category = 'vital-sign';
      assert.throws(() => check(a), /unknown Observation category "vital-sign"/);
      const b = item('body-weight');
      delete b.fhir.category;
      assert.throws(() => check(b), /needs a "category"/);
      const c = item('body-weight');
      c.fhir.category = 'problem-list-item';
      assert.throws(() => check(c), /unknown Observation category/);
      const d = item('condition-coded');
      d.fhir.category = 'health-concern';
      check(d);
      d.fhir.category = 'vital-signs';
      assert.throws(() => check(d), /unknown Condition category/);
    });

    it('[FHIR-MAP-5] split and component fields are numeric composite fields, never both', () => {
      const a = item('body-blood-pressure');
      a.fhir.split.pulse = a.fhir.split.rate;
      assert.throws(() => check(a), /split "pulse" is not a composite field/);
      const b = item('body-blood-pressure');
      b.fhir.value.components.rate = { code: coding('8867-4'), unit: '/min' };
      assert.throws(() => check(b), /both a component and a split/);
      const c = item('body-blood-pressure');
      c.composite.rate.type = 'text';
      assert.throws(() => check(c), /must be a numeric composite field/);
    });

    it('[FHIR-MAP-6] every composite field is mapped or listed in ignore', () => {
      const a = item('body-blood-pressure');
      delete a.fhir.split;
      assert.throws(() => check(a), /composite field "rate" is neither mapped nor listed in "ignore"/);
      a.fhir.ignore = ['rate'];
      check(a);
      a.fhir.ignore = ['rate', 'systolic'];
      assert.throws(() => check(a), /both mapped and ignored/);
      a.fhir.ignore = ['rate', 'mean'];
      assert.throws(() => check(a), /ignore "mean" is not a composite field/);
    });

    it('[FHIR-MAP-7] a split code differs from the parent code and components', () => {
      const a = item('body-blood-pressure');
      a.fhir.split.rate.code = a.fhir.value.components.systolic.code;
      assert.throws(() => check(a), /appears more than once/);
    });

    it('[FHIR-MAP-8] Condition rules: no value, a datasource source must name a datasource field', () => {
      const a = item('condition-coded');
      a.fhir.value = { kind: 'coded', options: { x: coding('x') } };
      assert.throws(() => check(a), /a Condition has no value\[x\]/);
      const b = item('condition-coded');
      b.fhir.code.field = 'notes';
      assert.throws(() => check(b), /does not hold a datasets-service "codes" array|is not a content property/);
      const c = item('condition-coded');
      c.fhir.code.field = 'nothing';
      assert.throws(() => check(c), /is not a content property of eventType "condition\/coded-v1"/);
      const d = item('condition-coded');
      delete d.fhir.code;
      assert.throws(() => checkItem(d, 'c'), /required property 'code'/);
    });

    it('[FHIR-MAP-9] a datasource source on a non-datasource item is refused', () => {
      const a = item('body-weight');
      a.fhir = { resourceType: 'Observation', category: 'vital-signs', code: { from: 'datasource', field: 'x' }, profiles: {} };
      assert.throws(() => check(a), /datasource code source needs an item with exactly one eventType/);
      const b = item('wellbeing-general-health');
      b.fhir = { resourceType: 'Observation', category: 'survey', code: { from: 'datasource', field: 'x' }, profiles: {} };
      assert.throws(() => check(b), /is not a content property/);
    });

    it('[FHIR-MAP-10] alsoMatch: static or eventType code only, and not a repeat of the code', () => {
      const a = item('body-weight');
      a.fhir.alsoMatch.push(a.fhir.code);
      assert.throws(() => check(a), /appears more than once/);
      const b = item('condition-coded');
      b.fhir.alsoMatch = [coding('1')];
      assert.throws(() => check(b), /"alsoMatch" applies to a static or eventType code only/);
    });

    it('[FHIR-MAP-17] eventType code source: one coding per item eventType, each the LOINC code its unit option stores; one code for every eventType is a static code', () => {
      const g = () => item('body-blood-serum-glucose-fasting');
      check(g());
      const a = g();
      delete a.fhir.code.codings['concentration/mmol-l'];
      assert.throws(() => check(a), /code.codings keys vs the item eventTypes must match exactly; missing \[concentration\/mmol-l\]/);
      const b = g();
      b.fhir.code.codings['concentration/mmol-l'] = b.fhir.code.codings['concentration/mg-dl'];
      assert.throws(() => check(b), /code.codings give every eventType the same coding: that is a static code/);
      const c = g();
      c.fhir.code.codings['concentration/mmol-l'] = coding('2345-7');
      assert.throws(() => check(c), /code.codings "concentration\/mmol-l": http:\/\/loinc.org\|2345-7 is not the LOINC code its unit option stores \(14771-0\)/);
      const d = g();
      d.fhir.alsoMatch = { 'concentration/mg-dl': [d.fhir.code.codings['concentration/mmol-l']] };
      assert.throws(() => check(d), /appears more than once/);
    });

    it('[FHIR-MAP-23] eventType code source: two units of one property share their coding, with one display, never the code of another property, and only on an item whose options store it; a unit without a LOINC code takes the HDS item coding and nothing else; an item coding is the item\'s own key; an item that asserts LOINC never carries a static code of another system', () => {
      const t = () => item('body-blood-serum-testosterone-total');
      check(t(), 'body-blood-serum-testosterone-total');
      // The shared code is still never an alsoMatch of the block.
      const a = t();
      a.fhir.alsoMatch = { 'concentration/ug-l': [a.fhir.code.codings['concentration/ng-dl']] };
      assert.throws(() => check(a), /code.codings and alsoMatch: the coding http:\/\/loinc.org\|2986-8 appears more than once/);
      const b = t();
      b.fhir.code.codings['concentration/ug-l'] = { ...b.fhir.code.codings['concentration/ug-l'], display: 'Testosterone' };
      assert.throws(() => check(b), /the coding http:\/\/loinc.org\|2986-8 has two displays/);
      // The moles unit never takes the mass code: its option stores another one.
      const c = t();
      c.fhir.code.codings['concentration/nmol-l'] = c.fhir.code.codings['concentration/ng-dl'];
      assert.throws(() => check(c), /code.codings give every eventType the same coding/);
      const d = item('body-blood-serum-c-peptide');
      d.fhir.code.codings['concentration/pmol-l'] = d.fhir.code.codings['concentration/ug-l'];
      assert.throws(() => check(d), /code.codings "concentration\/pmol-l": http:\/\/loinc.org\|1986-9 is not the LOINC code its unit option stores \(14633-2\)/);
      // Two eventTypes that share a code still never share a unit: the unit is what tells them apart on import.
      const e = t();
      e.fhir.value.units['concentration/ug-l'] = 'ng/dL';
      assert.throws(() => check(e), /eventTypes "concentration\/ng-dl" and "concentration\/ug-l" share the UCUM unit "ng\/dL"/);

      // The one unit LOINC has no code for: the pmol/L of 1,25-dihydroxyvitamin D (14566-4 is calcitriol alone).
      const ITEM = 'https://hds.ngo/fhir/CodeSystem/item';
      const K = 'body-blood-serum-vitamin-d-125oh';
      const f = () => item(K);
      check(f(), K);
      const g = f();
      g.fhir.code.codings['concentration/pmol-l'] = coding('14566-4');
      assert.throws(() => check(g, K), /code.codings "concentration\/pmol-l": its unit option stores no LOINC code, so its coding is the HDS item coding \(https:\/\/hds.ngo\/fhir\/CodeSystem\/item\|body-blood-serum-vitamin-d-125oh\), not http:\/\/loinc.org\|14566-4/);
      // The unit that has a LOINC code never takes the item coding.
      const i = f();
      i.fhir.code.codings['concentration/pg-ml'] = i.fhir.code.codings['concentration/pmol-l'];
      assert.throws(() => check(i, K), /code.codings give every eventType the same coding/);
      // The HDS item coding is the item's own key, on a null unit and as a static code alike; a deprecated alias keeps its replacement's.
      const h = f();
      h.fhir.code.codings['concentration/pmol-l'] = coding('body-blood-serum-vitamin-d-25oh', ITEM);
      assert.throws(() => check(h, K), /the HDS item coding https:\/\/hds.ngo\/fhir\/CodeSystem\/item\|body-blood-serum-vitamin-d-25oh is not the item's own key/);
      const l = item('body-blood-serum-ldh');
      l.fhir.code = coding('body-semen-tmc', ITEM);
      assert.throws(() => check(l, 'body-blood-serum-ldh'), /the HDS item coding https:\/\/hds.ngo\/fhir\/CodeSystem\/item\|body-semen-tmc is not the item's own key/);
      check(item('fertility-hormone-pdg'), 'fertility-hormone-pdg');
      // An item that asserts LOINC exports it: a static code in another system is refused, its own item coding included.
      const k = item('body-blood-serum-egfr');
      k.fhir.code = coding('body-blood-serum-egfr', ITEM);
      assert.throws(() => check(k, 'body-blood-serum-egfr'), /the item asserts LOINC \(references.loinc\): its static code is the LOINC code every unit option stores, not https:\/\/hds.ngo\/fhir\/CodeSystem\/item\|body-blood-serum-egfr/);
      // Two eventTypes share a coding only where the unit options bind it.
      const m = t();
      delete m.references.loinc;
      assert.throws(() => check(m), /two eventTypes share a coding only on an item whose unit options store it \(references.loinc\)/);
    });

    it('[FHIR-MAP-24] ratio-quantity: a number item whose eventTypes store { value, relativeTo }, units covering them, the denominator the item fixes', () => {
      const K = 'body-blood-coagulation-inr';
      const r = () => item(K);
      check(r(), K);
      checkItem(r(), K);
      const a = r();
      a.fhir.value.relativeTo = 100;
      assert.throws(() => check(a), /value.relativeTo 100 is not the item's ratioRelativeTo \(1\)/);
      const b = r();
      b.fhir.value.units = { 'ratio/percent': '%' };
      assert.throws(() => check(b), /value.units keys vs the item eventTypes must match exactly; missing \[ratio\/generic\], unknown \[ratio\/percent\]/);
      // An eventType that stores a bare number is a quantity, and an object eventType is never one.
      const c = item('body-blood-serum-ferritin');
      c.fhir.value = { kind: 'ratio-quantity', units: { 'concentration/ug-l': 'ug/L' }, relativeTo: 1 };
      assert.throws(() => check(c), /value.kind "ratio-quantity": eventType "concentration\/ug-l" does not store \{ value, relativeTo \}/);
      const d = r();
      d.fhir.value = { kind: 'quantity', units: { 'ratio/generic': '{INR}' } };
      assert.throws(() => check(d), /value.kind "quantity": eventType "ratio\/generic" is not a number/);
      const e = item('wellbeing-general-health');
      e.fhir.value = { kind: 'ratio-quantity', units: { 'ratio/generic': '1' }, relativeTo: 1 };
      assert.throws(() => check(e), /value.kind "ratio-quantity" applies to "number" items only/);
      // The schema: units and a positive relativeTo, nothing else.
      const f = r();
      delete f.fhir.value.relativeTo;
      assert.throws(() => checkItem(f, K), /must have required property 'relativeTo'/);
      const g = r();
      g.fhir.value.relativeTo = 0;
      assert.throws(() => checkItem(g, K), /must be > 0/);
      const h = r();
      h.fhir.value.factor = 1;
      assert.throws(() => checkItem(h, K), /additional properties/);
    });

    it('[FHIR-MAP-19] alsoMatch is a list with a static code, keyed by the item eventType it names with an eventType code', () => {
      const ldl = item('body-blood-serum-cholesterol-ldl');
      assert.deepStrictEqual(Object.fromEntries(Object.entries(ldl.fhir.alsoMatch).map(([t, cs]) => [t, cs.map((c) => c.code)])),
        { 'concentration/mg-dl': ['13457-7', '18262-6'], 'concentration/mmol-l': ['39469-2'] });
      check(ldl);
      checkItem(ldl, 'ldl');
      const a = item('body-blood-serum-cholesterol-ldl');
      a.fhir.alsoMatch = Object.values(a.fhir.alsoMatch).flat();
      assert.throws(() => check(a), /with an eventType code, "alsoMatch" is keyed by eventType/);
      const b = item('body-blood-serum-cholesterol-ldl');
      b.fhir.alsoMatch['concentration/ug-l'] = [coding('1')];
      assert.throws(() => check(b), /alsoMatch "concentration\/ug-l" is not one of the item eventTypes/);
      const c = item('body-weight');
      c.fhir.alsoMatch = { 'mass/kg': c.fhir.alsoMatch };
      assert.throws(() => check(c), /"alsoMatch" keyed by eventType applies to an eventType code only/);
      const e = item('body-blood-serum-cholesterol-ldl');
      e.fhir.alsoMatch['concentration/mg-dl'] = [];
      assert.throws(() => checkItem(e, 'ldl'), /fewer than 1 items/);
    });

    it('[FHIR-MAP-20] scaled-quantity: units cover the item eventTypes, distinct; a proportion in % is factor 100 and never a plain quantity', () => {
      check(item('body-height'));
      const a = item('body-height');
      delete a.fhir.value.units['length/ft'];
      assert.throws(() => check(a), /missing \[length\/ft\]/);
      const b = item('body-height');
      b.fhir.value.units['length/ft'].unit = 'cm';
      assert.throws(() => check(b), /eventTypes "length\/m" and "length\/ft" share the UCUM unit "cm"/);
      const c = item('wellbeing-general-health');
      c.fhir.value = { kind: 'scaled-quantity', units: { 'ratio/proportion': { unit: '%', factor: 100 } } };
      assert.throws(() => check(c), /value.kind "scaled-quantity" applies to "number" items only/);
      const d = item('body-blood-hba1c');
      d.fhir.value = { kind: 'quantity', units: { 'ratio/proportion': '%' } };
      assert.throws(() => check(d), /a proportion \(0..1\) renders in % with value.kind "scaled-quantity" and factor 100, not as stored/);
      const e = item('body-blood-hba1c');
      e.fhir.value.units['ratio/proportion'].factor = 10;
      assert.throws(() => check(e), /factor 100, not factor 10/);
      // A proportion as the dimensionless 1, or a ratio/percent stored as printed, stays a plain quantity.
      const f = item('body-blood-hba1c');
      f.fhir.value = { kind: 'quantity', units: { 'ratio/proportion': '1' } };
      check(f);
      check(item('body-blood-cbc-nucleated-rbc'));
    });

    it('[FHIR-MAP-21] alsoEmit: with a static code only, never a repeat of the code, an alsoMatch, a component or a split code', () => {
      check(item('body-oxygen-saturation'));
      const a = item('body-oxygen-saturation');
      a.fhir.alsoEmit.push(a.fhir.code);
      assert.throws(() => check(a), /code, alsoMatch and alsoEmit: the coding http:\/\/loinc.org\|59408-5 appears more than once/);
      const b = item('body-height');
      b.fhir.alsoEmit = [b.fhir.alsoMatch[0]];
      assert.throws(() => check(b), /appears more than once/);
      const c = item('body-blood-serum-glucose-fasting');
      c.fhir.alsoEmit = [coding('9')];
      assert.throws(() => check(c), /"alsoEmit" applies to a static code only/);
      const d = item('body-blood-pressure');
      d.fhir.alsoEmit = [d.fhir.split.rate.code];
      assert.throws(() => check(d), /code, components and split codes: the coding http:\/\/loinc.org\|8867-4 appears more than once/);
      // Every deployed renderer knows alsoEmit (hds-fhir-js 0.1.0): a plain quantity takes it (plan 133), other kinds not.
      const e = item('body-heart-rate');
      e.fhir.alsoEmit = [coding('9')];
      check(e);
      const g = item('wellbeing-general-health');
      g.fhir.alsoEmit = [coding('9')];
      assert.throws(() => check(g), /"alsoEmit" applies to value kind "quantity" or "scaled-quantity" only/);
    });

    it('[FHIR-MAP-18] a static LOINC code must be the code every unit option stores', () => {
      const a = item('body-blood-serum-glucose-fasting');
      a.fhir.code = a.fhir.code.codings['concentration/mg-dl'];
      assert.throws(() => check(a), /code 1558-6 is a static code, but eventType concentration\/mmol-l stores 14771-0: use a code from eventType/);
      const b = item('body-blood-serum-ferritin');
      b.fhir.code = coding('2345-7');
      assert.throws(() => check(b), /code 2345-7 is a static code, but eventType concentration\/ug-l stores 2276-4/);
      // An item that asserts no LOINC is not held to it: the vital signs carry their codes in the block only.
      check(item('body-heart-rate'));
    });

    it('[FHIR-MAP-11] a Patient element takes an item of its type, and the content as written unless coded', () => {
      const a = item('profile-name');
      a.fhir.element = 'birthDate';
      assert.throws(() => check(a), /element "birthDate" takes a "date" item; item type is "text"/);
      const b = item('profile-date-of-birth');
      b.fhir.value = { kind: 'coded', options: { x: coding('x') } };
      assert.throws(() => check(b), /takes the content as written; remove "value"/);
      const c = item('profile-sex');
      delete c.fhir.value;
      assert.throws(() => check(c), /needs value.kind "coded"/);
      const d = item('profile-ethnicity');
      d.fhir = { resourceType: 'Patient', element: 'gender' };
      assert.throws(() => check(d), /takes a "select" item; item type is "multi-select"/);
    });

    it('[FHIR-MAP-12] gender: one administrative-gender coding per option, with its official display', () => {
      const a = item('profile-sex');
      a.fhir.value.options.female = { system: 'http://hl7.org/fhir/administrative-gender', code: 'female', display: 'Woman' };
      assert.throws(() => check(a), /option "female": .* is not a code of http:\/\/hl7.org\/fhir\/administrative-gender with its display/);
      const b = item('profile-sex');
      b.fhir.value.options.female = { system: 'http://snomed.info/sct', code: '248152002', display: 'Female' };
      assert.throws(() => check(b), /is not a code of/);
      const c = item('profile-sex');
      c.fhir.value.options.female = c.fhir.value.options.male;
      assert.throws(() => check(c), /appears more than once/);
      const d = item('profile-sex');
      delete d.fhir.value.options.female;
      assert.throws(() => check(d), /missing \[female\]/);
      const e = item('profile-sex');
      e.options.push({ value: 'not-stated', label: { en: 'Not stated' } });
      e.fhir.value.options['not-stated'] = { system: 'http://hl7.org/fhir/administrative-gender', code: 'unknown', display: 'Unknown' };
      check(e);
      const f = item('profile-sex');
      f.fhir.value.alsoMatch = { female: [{ system: 'http://hl7.org/fhir/administrative-gender', code: 'other', display: 'Other' }] };
      checkItem(f, 'sex');
      assert.throws(() => check(f), /takes no value.alsoMatch/);
    });

    it('[FHIR-MAP-13] value.alsoMatch: per option, keys are options, codings unique across options and alsoMatch, coded only', () => {
      const ok = item('lifestyle-tobacco-smoking');
      check(ok);
      const a = item('lifestyle-tobacco-smoking');
      a.fhir.value.alsoMatch.sometimes = [coding('1', 'http://snomed.info/sct')];
      assert.throws(() => check(a), /value.alsoMatch "sometimes" is not an option of the block/);
      const b = item('lifestyle-tobacco-smoking');
      b.fhir.value.alsoMatch.former = [b.fhir.value.options.never];
      assert.throws(() => check(b), /value.options and value.alsoMatch: the coding http:\/\/snomed.info\/sct\|266919005 appears more than once/);
      const c = item('lifestyle-tobacco-smoking');
      c.fhir.value.alsoMatch.former = [c.fhir.value.alsoMatch.current[0]];
      assert.throws(() => check(c), /appears more than once/);
      const d = item('body-weight');
      d.fhir.value.alsoMatch = { 'mass/kg': [coding('1')] };
      assert.throws(() => checkItem(d, 'w'), /additional properties/);
      const e = item('lifestyle-tobacco-smoking');
      e.fhir.value.alsoMatch.current = [];
      assert.throws(() => checkItem(e, 's'), /fewer than 1 items/);
      const g = item('lifestyle-tobacco-smoking');
      delete g.fhir.value.alsoMatch.current[0].display;
      assert.throws(() => checkItem(g, 's'), /display/);
    });

    it('[FHIR-MAP-17] a DocumentReference takes its type from the content: one eventType, a field holding codings, translate keys "<system>|<code>" not to themselves, no value (plan 115 GAP H-8)', () => {
      const doc = () => item('document');
      check(doc(), 'document');
      const a = doc();
      a.fhir.code = coding('1');
      assert.throws(() => check(a, 'document'), /a DocumentReference takes its type from the content/);
      const b = item('condition-coded');
      b.fhir.code = doc().fhir.code;
      assert.throws(() => check(b, 'c'), /a content code source applies to a DocumentReference only/);
      const c = doc();
      c.fhir.code.field = 'title';
      assert.throws(() => check(c, 'document'), /code.field "title" does not hold a FHIR Coding or a list of them/);
      const c2 = doc();
      c2.fhir.code.field = 'class';
      check(c2, 'document'); // one Coding, not a list: also a coding field
      const d = doc();
      d.fhir.code.field = 'nope';
      assert.throws(() => check(d, 'document'), /code.field "nope" is not a content property/);
      const e = doc();
      e.fhir.code.translate = { 'SNOMED-CT|1': coding('1') };
      assert.throws(() => check(e, 'document'), /code.translate "SNOMED-CT\|1": a key is "<canonical system>\|<code>"/);
      const f = doc();
      f.fhir.code.translate = { 'http://loinc.org|1': coding('1') };
      assert.throws(() => check(f, 'document'), /translates to itself/);
      const g = doc();
      g.fhir.value = { kind: 'coded', options: {} };
      assert.throws(() => check(g, 'document'), /a DocumentReference has no value\[x\]/);
      const h = doc();
      h.fhir.alsoMatch = [coding('2')];
      assert.throws(() => check(h, 'document'), /"alsoMatch" applies to a static or eventType code only/);
      const two = doc();
      two.eventType = undefined;
      two.variations = { eventType: { options: [{ value: 'file/xds-v1' }, { value: 'file/attached' }] } };
      assert.throws(() => checkFhirMapping('document', two, ['file/xds-v1', 'file/attached']), /exactly one eventType/);
      // The import key: one content-coded item per (resourceType, category).
      const { checkFhirImportKeys } = require('../src/fhir');
      assert.throws(() => checkFhirImportKeys({ a: { fhir: doc().fhir }, b: { fhir: doc().fhir } }), /fhir import key DocumentReference\|clinical-note from content is claimed by both "a" and "b"/);
    });

    it('[FHIR-MAP-22] a medication block: a datasource or text code, a dosage naming the regimen and covering its doseUnit and route enums exactly (codes distinct as written), no value; text and dosage on a medication only (plan 115)', () => {
      const med = (k = 'medication-intake-basic') => item(k);
      for (const k of ['medication-intake-basic', 'medication-intake-coded', 'medication-prescription-coded', 'medication-prescription-basic']) check(med(k), k);
      const a = med();
      a.fhir.code = coding('1');
      assert.throws(() => check(a, 'm'), /takes its medication from the content: code: \{ from: datasource, field \} .* or \{ from: text, field \}/);
      const b = med();
      delete b.fhir.dosage;
      assert.throws(() => check(b, 'm'), /needs "dosage": \{ field, doseUnits, routes \}/);
      const c = med();
      c.fhir.value = { kind: 'coded', options: { x: coding('x') } };
      assert.throws(() => check(c, 'm'), /a MedicationStatement has no value\[x\]/);
      const d = med();
      d.fhir.dosage.field = 'name';
      assert.throws(() => check(d, 'm'), /dosage.field "name" does not hold a regimen/);
      const e = med();
      e.fhir.dosage.field = 'nope';
      assert.throws(() => check(e, 'm'), /dosage.field "nope" is not a content property/);
      const f = med();
      delete f.fhir.dosage.doseUnits['mass/mg'];
      assert.throws(() => check(f, 'm'), /dosage.doseUnits keys vs the intake.doseUnit enum must match exactly; missing \[mass\/mg\]/);
      const g = med();
      g.fhir.dosage.doseUnits['dose/puff'] = '{tbl}';
      assert.throws(() => check(g, 'm'), /two dose units share a UCUM code/);
      const h = med();
      h.fhir.dosage.routes.nasal = h.fhir.dosage.routes.oral;
      assert.throws(() => check(h, 'm'), /dosage.routes: the coding .* appears more than once/);
      const i = med();
      i.fhir.dosage.routes.extra = coding('9');
      assert.throws(() => check(i, 'm'), /dosage.routes keys vs the intake.route enum must match exactly; missing \[\], unknown \[extra\]/);
      const j = med();
      j.fhir.dosage.routes.nasal = { text: 'parenteral' };
      assert.throws(() => check(j, 'm'), /two routes share a text/);
      // the text code names a text field of the composite; the dosage field a composite field
      const k = med();
      k.fhir.code.field = 'intake';
      assert.throws(() => check(k, 'm'), /code.field "intake" is not a string/);
      const k2 = med();
      k2.composite.name.type = 'textarea';
      assert.throws(() => check(k2, 'm'), /code.field "name" is not a text field of the composite/);
      // the composite accounting: name is the code, intake the dosage; neither may be ignored twice
      const l = med();
      l.fhir.ignore = ['intake'];
      assert.throws(() => check(l, 'm'), /field "intake" is both mapped and ignored/);
      // text and dosage are a medication's
      const m = item('condition-coded');
      m.fhir.code = { from: 'text', field: 'notes' };
      assert.throws(() => check(m, 'c'), /a text code source applies to a MedicationStatement, a MedicationRequest, a Procedure or an AllergyIntolerance only/);
      const n = item('body-weight');
      n.fhir.dosage = med().fhir.dosage;
      assert.throws(() => check(n, 'w'), /"dosage" applies to a MedicationStatement or MedicationRequest only/);
      // a coded medication's product systems are all in the table
      const o = med('medication-intake-coded');
      const { fhirMapping: table } = require('../src/fhir');
      const saved = table.productSystems;
      table.productSystems = { Swissmedic: saved.Swissmedic };
      try {
        assert.throws(() => check(o, 'm'), /drug.product.system admits CIS, which definitions\/fhir\/mapping.yaml productSystems gives no URI for/);
      } finally {
        table.productSystems = saved;
      }
      // the import keys: one datasource-coded and one text-coded item per resourceType
      const { checkFhirImportKeys } = require('../src/fhir');
      checkFhirImportKeys({ a: { fhir: med('medication-intake-coded').fhir }, b: { fhir: med().fhir } });
      assert.throws(() => checkFhirImportKeys({ a: { fhir: med().fhir }, b: { fhir: med().fhir } }), /fhir import key MedicationStatement from text is claimed by both "a" and "b"/);
    });

    it('[FHIR-MAP-25] a Procedure block: a datasource or text code, no category, no value, no dosage, no split; notes is the note and count is ignored, each of its type; one datasource-coded and one text-coded item (plan 115)', () => {
      const proc = (k = 'procedure-basic') => item(k);
      for (const k of ['procedure-basic', 'procedure-coded']) {
        checkItem(proc(k), k);
        check(proc(k), k);
      }
      const a = proc();
      a.fhir.code = coding('80146002', 'http://snomed.info/sct');
      assert.throws(() => check(a, 'p'), /a Procedure takes its code from the content: code: \{ from: datasource, field \} .* or \{ from: text, field \}/);
      const b = proc();
      b.fhir.category = 'surgical';
      assert.throws(() => check(b, 'p'), /resourceType "Procedure" takes no category/);
      const c = proc();
      c.fhir.value = { kind: 'coded', options: { x: coding('x') } };
      assert.throws(() => check(c, 'p'), /a Procedure has no value\[x\]/);
      const d = proc();
      d.fhir.dosage = item('medication-intake-basic').fhir.dosage;
      assert.throws(() => check(d, 'p'), /"dosage" applies to a MedicationStatement or MedicationRequest only/);
      const e = proc();
      e.fhir.split = { count: { code: coding('1'), unit: '1', profiles: {} } };
      assert.throws(() => check(e, 'p'), /a Procedure has no numeric field to split/);
      // the composite accounting: name is the code, notes the note, count ignored
      const f = proc();
      delete f.fhir.ignore;
      assert.throws(() => check(f, 'p'), /composite field "count" is neither mapped nor listed in "ignore"/);
      const g = proc();
      g.fhir.ignore = ['count', 'notes'];
      assert.throws(() => check(g, 'p'), /field "notes" is both mapped and ignored/);
      const h = proc();
      h.composite.notes.type = 'number';
      assert.throws(() => check(h, 'p'), /composite field "notes" is not a text field/);
      const j = proc();
      j.fhir.code.field = 'count';
      assert.throws(() => check(j, 'p'), /code.field "count" is not a string/);
      // the coded twin names the datasource field
      const k = proc('procedure-coded');
      k.fhir.code.field = 'notes';
      assert.throws(() => check(k, 'p'), /code.field "notes" does not hold a datasets-service "codes" array/);
      const l = proc('procedure-coded');
      l.fhir.alsoMatch = [coding('1')];
      assert.throws(() => check(l, 'p'), /"alsoMatch" applies to a static or eventType code only/);
      // the import keys: one datasource-coded and one text-coded item for the bare key
      const { checkFhirImportKeys } = require('../src/fhir');
      checkFhirImportKeys({ a: { fhir: proc('procedure-coded').fhir }, b: { fhir: proc().fhir } });
      assert.throws(() => checkFhirImportKeys({ a: { fhir: proc('procedure-coded').fhir }, b: { fhir: proc('procedure-coded').fhir } }), /fhir import key Procedure from datasource is claimed by both "a" and "b"/);
    });

    it('[FHIR-MAP-28] a Procedure whose status comes from the span: exactly on an item whose duration may be null, on a Procedure only, from: span only, and with no import key (plan 133)', () => {
      const treat = (k = 'treatment-basic') => item(k);
      for (const k of ['treatment-basic', 'treatment-coded']) {
        checkItem(treat(k), k);
        check(treat(k), k);
      }
      const a = treat();
      delete a.fhir.status;
      assert.throws(() => check(a, 't'), /needs "status: \{ from: span \}" on its Procedure block/);
      for (const duration of [undefined, { mandatory: false, canBeNull: false }, { mandatory: false }]) {
        const b = treat();
        b.duration = duration;
        assert.throws(() => check(b, 't'), /needs an item whose duration may be null/);
      }
      // a duration that is never null keeps the procedure rendering
      const c = item('procedure-basic');
      c.duration = { mandatory: false, canBeNull: false };
      check(c, 'p');
      const d = item('procedure-basic');
      d.fhir.status = { from: 'span' };
      assert.throws(() => check(d, 'p'), /needs an item whose duration may be null/);
      const e = item('condition-coded');
      e.fhir.status = { from: 'span' };
      assert.throws(() => check(e, 'c'), /"status" applies to a Procedure only/);
      for (const status of [{ from: 'field' }, {}, { from: 'span', field: 'x' }, 'span', true]) {
        const g = treat();
        g.fhir.status = status;
        assert.throws(() => checkItem(g, 't'), JSON.stringify(status));
      }
      const h = treat();
      delete h.fhir.ignore;
      assert.throws(() => check(h, 't'), /composite field "count" is neither mapped nor listed in "ignore"/);
      // no import key: the procedure items stay the only ones a Procedure is matched to
      const { checkFhirImportKeys } = require('../src/fhir');
      checkFhirImportKeys({ a: { fhir: item('procedure-coded').fhir }, b: { fhir: item('procedure-basic').fhir }, c: { fhir: treat('treatment-coded').fhir }, d: { fhir: treat().fhir } });
      assert.throws(() => checkFhirImportKeys({ a: { fhir: item('procedure-coded').fhir }, c: { fhir: { ...treat('treatment-coded').fhir, status: undefined } } }), /fhir import key Procedure from datasource is claimed by both/);
    });

    it('[FHIR-MAP-29] fixed-coded (plan 133): a static code with no code alsoMatch, no HDS item coding as a value; without a component, an item with no content; with one, a select whose options are exactly the component\'s; every coding once in the item', () => {
      const s = () => item('activity-weights-intensity');
      const p = () => item('activity-weights');
      check(s(), 'activity-weights-intensity');
      check(p(), 'activity-weights');
      // a value alsoMatch is now allowed on fixed-coded too, still refused on a quantity
      const q = item('body-weight');
      q.fhir.value.alsoMatch = [coding('9')];
      assert.throws(() => check(q), /value.alsoMatch applies to value.kind "coded" or "fixed-coded" only/);
      // the code is the family's question: no import-only code
      const a = s();
      a.fhir.alsoMatch = [coding('9')];
      assert.throws(() => check(a), /the code is no import key, so the block takes no "alsoMatch"/);
      // a resource with no value[x] refuses it before the kind is read
      const b = s();
      Object.assign(b.fhir, { resourceType: 'Condition', category: 'problem-list-item' });
      delete b.fhir.effective;
      assert.throws(() => check(b), /a Condition has no value\[x\]/);
      // the HDS item coding names the item that carries it, never a value or a component option
      const c = s();
      c.fhir.value.codings = [coding('activity-hiit', 'https://hds.ngo/fhir/CodeSystem/item')];
      assert.throws(() => check(c), /is the HDS item coding, which names the item that carries it, never a value/);
      const c2 = s();
      c2.fhir.value.component.options['1'] = coding('activity-weights-intensity', 'https://hds.ngo/fhir/CodeSystem/item');
      assert.throws(() => check(c2), /is the HDS item coding/);
      // no component: the item holds no content
      const d = s();
      delete d.fhir.value.component;
      assert.throws(() => check(d), /without a component needs an item whose eventType holds no content \(activity\/plain\); "ratio\/proportion" does/);
      // a component: a select item, its options exactly
      const e = p();
      e.fhir.value.component = structuredClone(s().fhir.value.component);
      assert.throws(() => check(e), /with a component applies to "select" items only/);
      const f = s();
      delete f.fhir.value.component.options['1'];
      assert.throws(() => check(f), /value.component.options keys vs the item options must match exactly; missing \[1\]/);
      const g = s();
      g.fhir.value.component.options['0'] = coding('LA0');
      assert.throws(() => check(g), /unknown \[0\]/);
      // every coding once: the code, the value codings, their alsoMatch, the component code and options
      const h = s();
      h.fhir.value.component.code = structuredClone(h.fhir.code);
      assert.throws(() => check(h), /the coding http:\/\/loinc.org\|73985-4 appears more than once/);
      const i = s();
      i.fhir.value.alsoMatch.push(structuredClone(i.fhir.value.codings[0]));
      assert.throws(() => check(i), /http:\/\/loinc.org\|LA11839-0 appears more than once/);
      const j = s();
      j.fhir.value.component.options['0.5'] = structuredClone(j.fhir.value.component.options['1']);
      assert.throws(() => check(j), /LA20166-7 appears more than once/);
    });

    it('[FHIR-MAP-31] fixed-coded component.alsoMatch and component.negation (plan 133 symptoms): alsoMatch keyed by component options, its codings unique across options and every other coding of the item; negation names an option and a code that is not the block\'s', () => {
      const s = () => item('symptom-gastrointestinal-cramps-severity');
      check(s(), 'symptom-gastrointestinal-cramps-severity');
      // alsoMatch: keys are options
      const a = s();
      a.fhir.value.component.alsoMatch = { ...a.fhir.value.component.alsoMatch, 0.1: [coding('X')] };
      assert.throws(() => check(a), /value.component.alsoMatch "0.1" is not an option of the component/);
      // unique across options, and against an option coding, the value codings and the codes
      const b = s();
      b.fhir.value.component.alsoMatch = { ...b.fhir.value.component.alsoMatch, 1: [...b.fhir.value.component.alsoMatch['0.75']] };
      assert.throws(() => check(b), /the coding http:\/\/snomed.info\/sct\|24484000 appears more than once/);
      const c = s();
      c.fhir.value.component.alsoMatch = { 0.25: [structuredClone(c.fhir.value.component.options['0.5'])] };
      assert.throws(() => check(c), /LA6751-7 appears more than once/);
      const d = s();
      d.fhir.value.component.alsoMatch = { 0.25: [structuredClone(d.fhir.value.codings[0])] };
      assert.throws(() => check(d), /55300003 appears more than once/);
      // the HDS item coding is never an answer
      const e = s();
      e.fhir.value.component.alsoMatch = { 0.25: [coding('symptom-gastrointestinal-cramps-severity', 'https://hds.ngo/fhir/CodeSystem/item')] };
      assert.throws(() => check(e), /is the HDS item coding/);
      // negation: an option of the component, a code that is not the block's, and once in the item
      const f = s();
      f.fhir.value.component.negation.option = '0.1';
      assert.throws(() => check(f), /value.component.negation.option "0.1" is not an option of the component/);
      const g = s();
      g.fhir.value.component.negation.code = structuredClone(g.fhir.code);
      assert.throws(() => check(g), /value.component.negation.code http:\/\/loinc.org\|75325-1 is the block's own code/);
      const h = s();
      h.fhir.value.component.negation.code = structuredClone(h.fhir.value.component.code);
      assert.throws(() => check(h), /64750-3 appears more than once/);
      // a component without the two still passes (the activity shape)
      const i = s();
      delete i.fhir.value.component.alsoMatch;
      delete i.fhir.value.component.negation;
      check(i);
    });

    it('[FHIR-MAP-32] event-date (plan 133 fertility): an Observation with a static code, on an item whose one eventType holds no content; no alsoEmit, split or effective', () => {
      const s = () => item('fertility-cycles-start');
      check(s(), 'fertility-cycles-start');
      const a = s();
      Object.assign(a.fhir, { resourceType: 'Condition', category: 'problem-list-item' });
      delete a.fhir.alsoMatchCategories;
      assert.throws(() => check(a), /a Condition has no value\[x\]/);
      const b = s();
      b.fhir.alsoEmit = [coding('X')];
      assert.throws(() => check(b), /value.kind "event-date" takes no "alsoEmit"/);
      const c = s();
      c.fhir.effective = { from: 'span' };
      assert.throws(() => check(c), /value.kind "event-date" takes no "effective"/);
      // the event is the date: an item that holds content is refused
      const d = item('body-vulva-bleeding');
      d.fhir.value = { kind: 'event-date' };
      assert.throws(() => check(d, 'body-vulva-bleeding'), /value.kind "event-date" needs an item whose one eventType holds no content \(activity\/plain\)/);
      // the item asserts 8665-2, so the block's static code is that code (checkLoincAgreement)
      const e = s();
      e.fhir.code = coding('fertility-cycles-start', 'https://hds.ngo/fhir/CodeSystem/item');
      assert.throws(() => check(e, 'fertility-cycles-start'), /the item asserts LOINC/);
    });

    it('[FHIR-MAP-34] vector (plan 133 fertility, phase 2): an Observation with a static code, no alsoEmit, split or effective; the components name every dimension of the eventType; the content is exactly { vectors, source }, source exactly the five fields (the field-list guard)', () => {
      const s = () => item('body-vulva-mucus-inspect');
      const run = (it_) => check(it_, 'body-vulva-mucus-inspect');
      run(s());
      const a = s();
      Object.assign(a.fhir, { resourceType: 'Condition', category: 'problem-list-item' });
      assert.throws(() => run(a), /a Condition has no value\[x\]/);
      const b = s();
      b.fhir.alsoEmit = [coding('X')];
      assert.throws(() => run(b), /value.kind "vector" takes no "alsoEmit"/);
      const c = s();
      c.fhir.effective = { from: 'span' };
      assert.throws(() => run(c), /value.kind "vector" takes no "effective"/);
      // every dimension, no other
      const d = s();
      delete d.fhir.value.components.color;
      assert.throws(() => run(d), /value.components keys vs the eventType vectors must match exactly; missing \[color\], unknown \[\]/);
      const e = s();
      e.fhir.value.components.viscosity = coding('cf-viscosity', 'https://hds.ngo/fhir/CodeSystem/fertility');
      assert.throws(() => run(e), /missing \[\], unknown \[viscosity\]/);
      // codes unique in the block, none the block's own code, none the HDS item coding
      const f = s();
      f.fhir.value.components.color = structuredClone(f.fhir.value.components.wetness);
      assert.throws(() => run(f), /the coding https:\/\/hds.ngo\/fhir\/CodeSystem\/fertility\|cf-wetness appears more than once/);
      const g = s();
      g.fhir.value.components.color = structuredClone(g.fhir.code);
      assert.throws(() => run(g), /the coding http:\/\/snomed.info\/sct\|364286003 appears more than once/);
      const h = s();
      h.fhir.value.components.color = coding('body-vulva-mucus-inspect', 'https://hds.ngo/fhir/CodeSystem/item');
      assert.throws(() => run(h), /is the HDS item coding, which names an item, never a dimension/);
      // an item whose eventType is not a { vectors, source } object
      const i = item('fertility-cycles-average-length');
      i.fhir.value = s().fhir.value;
      assert.throws(() => check(i, 'fertility-cycles-average-length'), /value.kind "vector": eventType "time\/d" is not an object/);
      // the field-list guard: a field added to the content or to source fails the build until the renderers place it
      const { eventTypesById } = require('../src/eventTypes');
      const et = eventTypesById('vulva-mucus-inspect/9d-vector');
      const saved = structuredClone(et);
      const mutate = (fn, re) => {
        try {
          fn(et);
          assert.throws(() => run(s()), re);
        } finally {
          for (const k of Object.keys(et)) delete et[k];
          Object.assign(et, structuredClone(saved));
        }
      };
      mutate((t) => { t.properties.notes = { type: 'string' }; }, /the content properties of eventType "vulva-mucus-inspect\/9d-vector" vs the fields the kind reads must match exactly; missing \[\], unknown \[notes\]/);
      mutate((t) => { t.properties.source.properties.confidence = { type: 'number' }; }, /the source properties of eventType "vulva-mucus-inspect\/9d-vector" vs the fields the vector-source extension carries must match exactly; missing \[\], unknown \[confidence\]/);
      mutate((t) => { delete t.properties.source.properties.annotations; }, /missing \[annotations\], unknown \[\]/);
      mutate((t) => { t.properties.vectors.properties.color.maximum = 2; }, /dimension "color" of eventType "vulva-mucus-inspect\/9d-vector" is not a number from 0 to 1/);
      run(s());
      const { VECTOR_CONTENT_FIELDS, VECTOR_SOURCE_FIELDS } = require('../src/fhir');
      assert.deepStrictEqual([VECTOR_CONTENT_FIELDS, VECTOR_SOURCE_FIELDS], [['vectors', 'source'], ['key', 'sourceData', 'engineVersion', 'modelVersion', 'annotations']]);
    });

    it('[FHIR-MAP-35] coded-components (plan 133 fertility, phase 2): an Observation with a static code on a composite of selects, every option of each field mapped, answer codings unique per component, component codes unique and not the block code; no alsoEmit, split or effective', () => {
      const s = () => item('body-vulva-cervix-position');
      const run = (it_) => check(it_, 'body-vulva-cervix-position');
      run(s());
      const a = s();
      a.fhir.alsoEmit = [coding('X')];
      assert.throws(() => run(a), /value.kind "coded-components" takes no "alsoEmit"/);
      const b = s();
      b.fhir.effective = { from: 'span' };
      assert.throws(() => run(b), /value.kind "coded-components" takes no "effective"/);
      const c = s();
      c.fhir.split = { tilt: { code: coding('X'), unit: '1', profiles: {} } };
      assert.throws(() => run(c), /value.kind "coded-components" takes no "split"/);
      // hds-fhir-js refuses an ignore on the kind (Fable diff review F1): a field is a component, never ignored
      const ig = s();
      delete ig.fhir.value.components.tilt;
      ig.fhir.ignore = ['tilt'];
      assert.throws(() => run(ig), /value.kind "coded-components" takes no "ignore"/);
      // a field left out is neither mapped nor ignored; an unknown component is no field
      const d = s();
      delete d.fhir.value.components.tilt;
      assert.throws(() => run(d), /composite field "tilt" is neither mapped nor listed in "ignore"/);
      const e = s();
      e.fhir.value.components.position = structuredClone(e.fhir.value.components.tilt);
      assert.throws(() => run(e), /component "position" is not a composite field/);
      // every option mapped, no other
      const f = s();
      delete f.fhir.value.components.height.options['0.5'];
      assert.throws(() => run(f), /value.components.height.options keys vs the field options must match exactly; missing \[0.5\]/);
      const g = s();
      g.fhir.value.components.height.options['0.25'] = coding('X');
      assert.throws(() => run(g), /unknown \[0.25\]/);
      // one answer coding per option within a component
      const h = s();
      h.fhir.value.components.height.options['1'] = structuredClone(h.fhir.value.components.height.options['0']);
      assert.throws(() => run(h), /value.components.height.options: the coding https:\/\/hds.ngo\/fhir\/CodeSystem\/fertility\|cervix-height-low appears more than once/);
      // component codes unique in the block and never the block's own code
      const i = s();
      i.fhir.value.components.tilt.code = structuredClone(i.fhir.value.components.height.code);
      assert.throws(() => run(i), /the coding https:\/\/hds.ngo\/fhir\/CodeSystem\/fertility\|cervix-height appears more than once/);
      const j = s();
      j.fhir.value.components.tilt.code = structuredClone(j.fhir.code);
      assert.throws(() => run(j), /the coding http:\/\/snomed.info\/sct\|364279006 appears more than once/);
      const k = s();
      k.fhir.value.components.tilt.options['1'] = coding('body-vulva-cervix-position', 'https://hds.ngo/fhir/CodeSystem/item');
      assert.throws(() => run(k), /is the HDS item coding/);
      // a select field only, on a composite item only
      const l = item('fertility-delivery');
      l.fhir = structuredClone(s().fhir);
      l.fhir.value.components = { birthWeight: structuredClone(s().fhir.value.components.tilt) };
      assert.throws(() => check(l, 'fertility-delivery'), /component "birthWeight" must be a "select" composite field, it is "number"/);
      const m = item('body-vulva-bleeding');
      m.fhir.value = s().fhir.value;
      assert.throws(() => check(m, 'body-vulva-bleeding'), /value.kind "coded-components" needs a composite item/);
    });

    it('[FHIR-MAP-33] an Observation block without a value sits on an item whose eventType holds no content (plan 133 fertility, F1): the renderer would drop the content', () => {
      check(item('fertility-cycles-peak-day'), 'fertility-cycles-peak-day');
      check(item('body-vulva-bleeding-clots'), 'body-vulva-bleeding-clots');
      const a = item('body-vulva-bleeding');
      delete a.fhir.value;
      assert.throws(() => check(a, 'body-vulva-bleeding'), /an Observation block without "value" renders no content, but eventType ratio\/proportion holds content/);
      const b = item('body-weight');
      delete b.fhir.value;
      assert.throws(() => check(b, 'body-weight'), /without "value" renders no content/);
      // other resourceTypes have no value at all: untouched
      check(item('condition-coded'), 'condition-coded');
      // the model: every value-less Observation block is on a no-content item
      const { eventTypesById } = require('../src/eventTypes');
      for (const [k, i] of Object.entries(itemsById)) {
        if (i.fhir?.resourceType !== 'Observation' || i.fhir.value != null) continue;
        for (const t of eventTypesOf(i)) assert.strictEqual(eventTypesById(t).type, 'null', k);
      }
    });

    it('[FHIR-MAP-30] effective (plan 133): on an Observation only, never beside a split or a concept code; day: true exactly on an item whose duration is one day (mandatory, never null, maxSeconds <= 90000)', () => {
      const a = item('condition-coded');
      a.fhir.effective = { from: 'span' };
      assert.throws(() => check(a), /"effective" applies to an Observation only/);
      const bp = item('body-blood-pressure');
      bp.fhir.effective = { from: 'span' };
      assert.throws(() => check(bp), /"effective" and "split" do not go together/);
      const lab = item('body-blood-coded');
      check(lab);
      lab.fhir.effective = { from: 'span' };
      assert.throws(() => check(lab), /"effective" does not apply to a concept code \(lab-result\) block/);
      const b = item('activity-steps');
      check(b);
      delete b.fhir.effective.day;
      assert.throws(() => check(b), /an item whose duration is one day \(mandatory, never null, maxSeconds <= 90000\) needs "effective: \{ from: span, day: true \}"/);
      delete b.fhir.effective;
      assert.throws(() => check(b), /needs "effective: \{ from: span, day: true \}"/);
      const c = item('activity-yoga-intensity');
      c.fhir.effective.day = true;
      assert.throws(() => check(c), /"effective.day" applies to an item whose duration is one day only/);
      // a mandatory duration that is no day: a fertile window (up to 6 days), a pregnancy (null while running)
      for (const k of ['fertility-cycles-fertile-window', 'fertility-pregnancy']) {
        const steps = item('activity-steps');
        const x = { ...steps, duration: itemsById[k].duration };
        assert.strictEqual(x.duration.mandatory, true, k);
        delete x.fhir.effective.day;
        check(x);
        x.fhir.effective.day = true;
        assert.throws(() => check(x), /"effective.day" applies to an item whose duration is one day only/, k);
      }
      // an Observation without effective keeps its point date; with { from: span } it may state a period
      const d = item('body-weight');
      check(d);
      d.fhir.effective = { from: 'span' };
      check(d);
    });

    it('[FHIR-MAP-26] a QuestionnaireResponse block: resourceType and profiles only (no code, no category, no value), on a system item whose one eventType holds requestEventId and answers; one item maps the resourceType (plan 115)', () => {
      const qr = () => item('questionnaire-answer');
      checkItem(qr(), 'questionnaire-answer');
      check(qr(), 'questionnaire-answer');
      const a = qr();
      a.fhir.category = 'survey';
      assert.throws(() => check(a, 'q'), /resourceType "QuestionnaireResponse" takes no category/);
      for (const [k, v] of [['code', coding('1')], ['value', { kind: 'coded', options: { x: coding('x') } }], ['ignore', ['answers']], ['alsoMatch', [coding('2')]]]) {
        const b = qr();
        b.fhir[k] = v;
        assert.throws(() => check(b, 'q'), new RegExp(`a QuestionnaireResponse block holds "resourceType" and "profiles" only .* remove "${k}"`));
      }
      const c = qr();
      c.type = 'text';
      assert.throws(() => check(c, 'q'), /a QuestionnaireResponse block applies to a "system" item/);
      // the renderer reads requestEventId and answers by name: an eventType without them cannot carry the block
      const d = qr();
      d.eventType = 'questionnaire/request-v1';
      assert.throws(() => check(d, 'q'), /eventType "questionnaire\/request-v1" has no string content property "requestEventId"/);
      assert.throws(() => checkFhirMapping('q', qr(), ['questionnaire/answer-v1', 'questionnaire/request-v1']), /needs an item with exactly one eventType/);
      // the import key: the resourceType alone, one item
      const { checkFhirImportKeys } = require('../src/fhir');
      checkFhirImportKeys({ a: { fhir: qr().fhir } });
      assert.throws(() => checkFhirImportKeys({ a: { fhir: qr().fhir }, b: { fhir: qr().fhir } }), /fhir import key QuestionnaireResponse is claimed by both "a" and "b"/);
    });

    it('[FHIR-MAP-27] a Questionnaire block: resourceType and profiles only (no code, no category, no value), on a system item whose one eventType holds questions, each with a label and an itemRef; the key grammar, the sub-field types and the types of title, description, templateRef and subField are held; one item maps the resourceType (plan 115)', () => {
      const qn = () => item('questionnaire-request');
      checkItem(qn(), 'questionnaire-request');
      check(qn(), 'questionnaire-request');
      const a = qn();
      a.fhir.category = 'survey';
      assert.throws(() => check(a, 'q'), /resourceType "Questionnaire" takes no category/);
      for (const [k, v] of [['code', coding('1')], ['value', { kind: 'coded', options: { x: coding('x') } }], ['ignore', ['questions']], ['alsoMatch', [coding('2')]]]) {
        const b = qn();
        b.fhir[k] = v;
        assert.throws(() => check(b, 'q'), new RegExp(`a Questionnaire block holds "resourceType" and "profiles" only .* remove "${k}"`));
      }
      const c = qn();
      c.type = 'text';
      assert.throws(() => check(c, 'q'), /a Questionnaire block applies to a "system" item/);
      // the renderer reads questions, and each question's label and itemRef, by name
      const d = qn();
      d.eventType = 'questionnaire/answer-v1';
      assert.throws(() => check(d, 'q'), /eventType "questionnaire\/answer-v1" has no object content property "questions"/);
      assert.throws(() => checkFhirMapping('q', qn(), ['questionnaire/answer-v1', 'questionnaire/request-v1']), /needs an item with exactly one eventType/);
      // what a renderer holding the block alone depends on in the eventType: the key grammar (no dot, so the child
      // linkIds stay distinct), the sub-field types it knows, and the type of each name it reads when declared
      const { eventTypesById } = require('../src/eventTypes');
      const { QUESTION_KEY_PATTERN, QUESTIONNAIRE_SUB_FIELD_TYPES, QUESTIONNAIRE_OPTION_VALUE_TYPES } = require('../src/fhir');
      const schema = eventTypesById('questionnaire/request-v1');
      const question = schema.properties.questions.additionalProperties;
      assert.strictEqual(schema.properties.questions.propertyNames.pattern, QUESTION_KEY_PATTERN);
      assert.deepStrictEqual(question.properties.subField.properties.type.enum, QUESTIONNAIRE_SUB_FIELD_TYPES);
      assert.deepStrictEqual(question.properties.subField.properties.options.items.properties.value.type, QUESTIONNAIRE_OPTION_VALUE_TYPES);
      const withSchema = (change, expected) => {
        const saved = structuredClone(schema.properties);
        try {
          change();
          assert.throws(() => check(qn(), 'q'), expected);
        } finally {
          schema.properties = saved;
        }
        check(qn(), 'q');
      };
      const questionOf = () => schema.properties.questions.additionalProperties;
      withSchema(() => { schema.properties.questions.propertyNames.pattern = '^[a-zA-Z0-9_.-]+$'; }, /the keys of "questions" must follow exactly \^\[a-zA-Z0-9_-\]\+\$/);
      withSchema(() => { delete schema.properties.questions.propertyNames; }, /the keys of "questions" must follow exactly/);
      withSchema(() => { questionOf().properties.subField.properties.type.enum.push('date'); }, /the "subField.type" enum must be exactly select-segmented, text, number/);
      withSchema(() => { questionOf().properties.subField.properties.type.enum.pop(); }, /the "subField.type" enum must be exactly/);
      withSchema(() => { questionOf().properties.subField = { type: 'string' }; }, /a question's "subField" is not an object/);
      withSchema(() => { questionOf().properties.subField.properties.options = { type: 'object' }; }, /a question's "subField.options" is not an array/);
      withSchema(() => { questionOf().properties.subField.properties.options.items.properties.value.type.push('boolean'); }, /the option "value" types of "subField.options" must be exactly number, string/);
      withSchema(() => { questionOf().properties.subField.properties.options.items.properties.value.type = 'string'; }, /the option "value" types of "subField.options" must be exactly number, string/);
      withSchema(() => { schema.properties.title = { type: 'string' }; }, /content property "title" of eventType "questionnaire\/request-v1" is not an object/);
      withSchema(() => { schema.properties.description = { type: 'string' }; }, /content property "description" of eventType "questionnaire\/request-v1" is not an object/);
      withSchema(() => { schema.properties.templateRef = { type: 'object' }; }, /content property "templateRef" of eventType "questionnaire\/request-v1" is not a string/);
      // each of the optional names may be absent from the eventType
      const saved = structuredClone(schema.properties);
      try {
        delete questionOf().properties.subField.properties.options;
        check(qn(), 'q');
        for (const k of ['title', 'description', 'templateRef']) delete schema.properties[k];
        delete questionOf().properties.subField;
        check(qn(), 'q');
      } finally {
        schema.properties = saved;
      }
      // the import key: the resourceType alone, one item; it never collides with the answers' key
      const { checkFhirImportKeys } = require('../src/fhir');
      checkFhirImportKeys({ a: { fhir: qn().fhir }, b: { fhir: item('questionnaire-answer').fhir } });
      assert.throws(() => checkFhirImportKeys({ a: { fhir: qn().fhir }, b: { fhir: qn().fhir } }), /fhir import key Questionnaire is claimed by both "a" and "b"/);
    });

    it('[FHIR-MAP-14] alsoMatchCategories: known keys of the resourceType table, never the block\'s own, refused without a table', () => {
      const a = item('lifestyle-tobacco-smoking');
      a.fhir.alsoMatchCategories = ['surveys'];
      assert.throws(() => check(a), /alsoMatchCategories: unknown Observation category "surveys"/);
      const b = item('lifestyle-tobacco-smoking');
      b.fhir.alsoMatchCategories = ['social-history'];
      assert.throws(() => check(b), /"social-history" is the block's own category/);
      const c = item('condition-coded');
      c.fhir.alsoMatchCategories = ['survey'];
      assert.throws(() => check(c), /unknown Condition category "survey"/);
      const d = item('lifestyle-tobacco-smoking');
      d.fhir.alsoMatchCategories = ['survey', 'survey'];
      assert.throws(() => checkItem(d, 's'), /duplicate items/);
      const e = item('profile-name');
      e.fhir.alsoMatchCategories = ['survey'];
      assert.throws(() => checkItem(e, 'n'), /additional properties/);
    });

    it('[FHIR-MAP-15] the resource code\'s alsoMatch never repeats a component or split code', () => {
      const a = item('body-blood-pressure');
      a.fhir.alsoMatch.push(a.fhir.split.rate.code);
      assert.throws(() => check(a), /code, components and split codes: the coding http:\/\/loinc.org\|8867-4 appears more than once/);
    });

    it('[FHIR-MAP-16] category keys fit a scope key, and one coding names one category per resourceType', () => {
      checkMappingTable(fhirMapping);
      const withCategory = (key, c) => {
        const t = structuredClone(fhirMapping);
        t.categories.Observation[key] = c;
        return t;
      };
      const fresh = { system: 'http://example.org/cat', code: 'new-cat', display: 'X' };
      checkMappingTable(withCategory('new-cat', fresh));
      for (const bad of ['a|b', 'a b', 'Vital', '-a', '']) {
        assert.throws(() => checkMappingTable(withCategory(bad, fresh)), /a category key is lowercase letters, digits and dashes/, bad);
      }
      const badType = structuredClone(fhirMapping);
      badType.categories['observation|x'] = { a: fresh };
      assert.throws(() => checkMappingTable(badType), /"observation\|x" is not a FHIR resourceType name/);
      const dup = structuredClone(fhirMapping.categories.Observation['vital-signs']);
      assert.throws(() => checkMappingTable(withCategory('vitals', dup)), /categories Observation\/vital-signs and Observation\/vitals share the coding/);
    });

    it('[FHIR-MAP-16b] the key is the code, and one code has one system per resourceType (plan 133, F11, H4)', () => {
      const withCategory = (key, c) => {
        const t = structuredClone(fhirMapping);
        t.categories.DocumentReference[key] = c;
        return t;
      };
      // every key of the model's table is its code
      for (const [type, table] of Object.entries(fhirMapping.categories)) {
        for (const [key, c] of Object.entries(table)) assert.strictEqual(c.code, key, `${type}/${key}`);
      }
      assert.throws(() => checkMappingTable(withCategory('filed-other', { system: 'https://hds.ngo/fhir/CodeSystem/document-filing', code: 'other', display: 'X' })), /category DocumentReference\/filed-other: the key must be the code \("other"\)/);
      // `filed-clinical` again, under another system: a scope `?category=filed-clinical` could not tell them apart
      assert.throws(() => checkMappingTable(withCategory('other-key', { system: 'http://example.org/other', code: 'filed-clinical', display: 'X' })), /categories DocumentReference\/filed-clinical and DocumentReference\/other-key share the code "filed-clinical" under two systems/);
    });
  });

  describe('[FHIR-LABC] lab results with no item of their own: a concept code and value kind lab-result (plan 133)', () => {
    const CODED = ['body-blood-coded', 'body-blood-infection-coded', 'body-blood-immunity-coded', 'body-blood-drugs-coded', 'body-urine-coded', 'body-urine-infection-coded', 'body-urine-drugs-coded', 'body-csf-coded', 'body-csf-infection-coded', 'body-semen-coded', 'body-semen-infection-coded', 'body-stool-coded', 'body-stool-infection-coded', 'body-other-coded', 'body-other-infection-coded', 'body-other-drugs-coded'];
    const { eventTypesById } = require('../src/eventTypes');

    it('[FHIR-LABC-1] the coded items carry the same block: the analyte as code, the content as value, lab profiles', () => {
      for (const k of CODED) {
        assert.deepStrictEqual(itemsById[k].fhir, {
          resourceType: 'Observation',
          category: 'laboratory',
          code: { from: 'concept', field: 'analyte' },
          value: { kind: 'lab-result' },
          profiles: {
            us: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-lab',
            ips: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-results-laboratory-pathology-uv-ips'
          }
        }, k);
        assert.ok(fhirScopes['Observation|laboratory'].includes(itemsById[k].streamId), k);
      }
    });

    it('[FHIR-LABC-2] the schema: a concept code takes a field only, value kind lab-result no field', () => {
      const a = item('body-blood-coded');
      a.fhir.code.translate = { 'http://loinc.org|1': coding('2') };
      assert.throws(() => checkItem(a, 'c'), /additional properties/);
      const b = item('body-blood-coded');
      delete b.fhir.code.field;
      assert.throws(() => checkItem(b, 'c'), /required property 'field'/);
      const c = item('body-blood-coded');
      c.fhir.value.units = { 'lab-result/coded-v1': 'mg/dL' };
      assert.throws(() => checkItem(c, 'c'), /additional properties/);
    });

    it('[FHIR-LABC-3] the two go together, on an Observation, on lab-result/coded-v1 and its analyte', () => {
      check(item('body-blood-coded'), 'body-blood-coded');
      const a = item('body-blood-coded');
      a.fhir.value = { kind: 'quantity', units: { 'lab-result/coded-v1': 'mg/dL' } };
      assert.throws(() => check(a), /a concept code source and value.kind "lab-result" go together/);
      const b = item('body-blood-serum-ferritin');
      b.fhir.value = { kind: 'lab-result' };
      assert.throws(() => check(b), /a concept code source and value.kind "lab-result" go together/);
      const c = item('body-blood-coded');
      c.fhir.resourceType = 'Condition';
      c.fhir.category = 'problem-list-item';
      delete c.fhir.value;
      assert.throws(() => check(c), /a concept code source applies to an Observation \(a lab-result\/coded-v1 analyte\) or an Immunization \(an immunization\/coded-v1 vaccine\) only/);
      const d = item('body-blood-coded');
      d.fhir.code.field = 'notes';
      assert.throws(() => check(d), /code.field "notes" is not the analyte of "lab-result\/coded-v1"/);
      const e = item('body-blood-coded');
      e.eventType = 'genetic-variant/coded-v1';
      assert.throws(() => check(e), /needs an item whose one eventType is "lab-result\/coded-v1"/);
      const g = item('body-blood-coded');
      g.type = 'number';
      assert.throws(() => check(g), /a concept code source sits on an "imported" item/);
    });

    it('[FHIR-LABC-4] a key added or removed at any level of lab-result/coded-v1 fails the build until the renderers place it', () => {
      const et = eventTypesById('lab-result/coded-v1');
      const tamper = (change, re) => {
        const saved = structuredClone(et);
        change(et);
        try {
          assert.throws(() => check(item('body-blood-coded')), re);
        } finally {
          for (const k of Object.keys(et)) delete et[k];
          Object.assign(et, saved);
        }
      };
      tamper((t) => { t.properties.specimen = { type: 'string' }; }, /reads the content \{ .* \}; eventType "lab-result\/coded-v1" adds specimen, which no renderer places/);
      tamper((t) => { delete t.properties.notes; }, /reads the content .* lacks notes/);
      tamper((t) => { t.properties.analyte.properties.method = { type: 'string' }; }, /reads analyte \{ label, codes \}; .* adds method/);
      tamper((t) => { t.properties.analyte.properties.label.properties.de = { type: 'string' }; }, /reads analyte.label \{ en \}; .* adds de/);
      tamper((t) => { t.properties.analyte.properties.label.patternProperties = { '^[a-z]+$': { type: 'string' } }; }, /places analyte.label languages matching .* declares \^\[a-z\]\+\$/);
      tamper((t) => { delete t.properties.analyte.properties.label.patternProperties; }, /declares no patternProperties/);
      tamper((t) => { delete t.properties.analyte.properties.label.additionalProperties; }, /leaves other keys open/);
      tamper((t) => { Object.values(t.properties.analyte.properties.label.patternProperties)[0].minLength = 0; }, /with another text schema/);
      tamper((t) => { Object.values(t.properties.analyte.properties.label.patternProperties)[0].type = 'object'; }, /with another text schema/);
      tamper((t) => { t.properties.analyte.properties.codes.items.properties.userSelected = { type: 'boolean' }; }, /reads analyte.codes\[\] .* adds userSelected/);
      tamper((t) => { t.properties.valueCodes.items.properties.hdsId = { type: 'string' }; }, /reads valueCodes\[\] .* adds hdsId/);
      tamper((t) => { t.properties.comparator.enum.push('~'); }, /renders comparator as Quantity.comparator \(< <= > >=\); .* allows < <= > >= ~/);
      check(item('body-blood-coded'));
    });

    it('[FHIR-LABC-6] nothing makes a concept-coded item an import key or a code owner', () => {
      const a = item('body-blood-coded');
      a.fhir.alsoMatch = [coding('20447-9')];
      assert.throws(() => check(a), /"alsoMatch" applies to a static or eventType code only/);
      const b = item('body-blood-coded');
      b.fhir.alsoMatchCategories = ['vital-signs'];
      assert.throws(() => check(b), /a concept code source claims no import key: no "alsoMatchCategories"/);
      const c = item('body-blood-coded');
      c.references = { loinc: ['20447-9'] };
      assert.throws(() => check(c), /a concept-coded item owns no LOINC code/);
    });

    it('[FHIR-LABC-5] the concept-coded items claim no import key: the importer is told the specimen', () => {
      const { checkFhirImportKeys } = require('../src/fhir');
      // Three items of one (resourceType, category) would otherwise clash on one key.
      const three = Object.fromEntries(CODED.map((k) => [k, item(k)]));
      checkFhirImportKeys(three);
      checkFhirImportKeys(itemsById);
    });
  });

  describe('[FHIR-SCOPE] the SMART scope grant table', () => {
    const obs = (category, code = '1') => ({ resourceType: 'Observation', category, code: coding(code), value: { kind: 'quantity', units: { 'mass/kg': 'kg' } }, profiles: {} });
    const it_ = (streamId, fhir, extra = {}) => ({ streamId, ...(fhir ? { fhir } : {}), ...extra });
    const tree = [
      { id: 'body', children: [{ id: 'body-a', children: [{ id: 'body-a-flag' }] }, { id: 'body-b' }] },
      { id: 'mood' }
    ];
    const run = (items, lock = emptyLock(), roots = tree) => checkFhirScopes(items, { roots, lock });
    /** The lock `npm run fhir:lock` would write for these items, from an empty one. */
    const lockOf = (items, roots = tree) => mergeLock(emptyLock(), lockEntries(items, computeFhirScopes(items, roots).grants, roots));

    it('[FHIR-SCOPE-1] grants minimal roots: each mapped item\'s own stream, never an ancestor that merely holds them', () => {
      const grants = run({ a: it_('body-a', obs('vital-signs', 'a')), f: it_('body-a-flag', obs('vital-signs', 'f')), b: it_('body-b', obs('vital-signs', 'b')) });
      assert.deepStrictEqual(grants, { 'Observation|vital-signs': ['body-a', 'body-b'] }, 'body-a-flag is inside body-a; "body" is not granted');
    });

    it('[FHIR-SCOPE-2] a root that carries no item descends into its children', () => {
      const grants = run({ a: it_('body-a', obs('vital-signs', 'a')), b: it_('body-b', obs('survey', 'b')), m: it_('mood') });
      assert.deepStrictEqual(grants, { 'Observation|survey': ['body-b'], 'Observation|vital-signs': ['body-a'] });
    });

    it('[FHIR-SCOPE-3] a mapped parent with an unmapped child fails, with another pair too', () => {
      assert.throws(() => run({ a: it_('body-a', obs('vital-signs')), f: it_('body-a-flag') }), /stream "body-a" carries a mapped or companion item but its subtree spans \(unmapped\), Observation\|vital-signs/);
      assert.throws(() => run({ a: it_('body-a', obs('vital-signs', 'a')), f: it_('body-a-flag', obs('survey', 'f')) }), /spans Observation\|survey, Observation\|vital-signs/);
    });

    it('[FHIR-SCOPE-4] unmapped streams are never granted and do not fail on their own', () => {
      const { grants, violations } = computeFhirScopes({ a: it_('body-a'), f: it_('body-a-flag', obs('vital-signs')) }, tree);
      assert.deepStrictEqual(grants, { 'Observation|vital-signs': ['body-a-flag'] });
      assert.deepStrictEqual(violations, []);
    });

    it('[FHIR-SCOPE-5] deprecated items count: with their mapping, or as unmapped', () => {
      assert.throws(() => run({ a: it_('body-a', obs('vital-signs')), old: it_('body-a', null, { deprecated: true }) }), /\(unmapped\)/);
      // a deprecated mapped item keeps its stream in the table: its past events are there
      const grants = run({ a: it_('body-a', obs('vital-signs', 'a')), old: it_('body-b', obs('vital-signs', 'o'), { deprecated: true }) });
      assert.deepStrictEqual(grants, { 'Observation|vital-signs': ['body-a', 'body-b'] });
    });

    it('[FHIR-SCOPE-6] a companion counts as its parent\'s pair', () => {
      const grants = run({ a: it_('body-a', obs('vital-signs')), f: it_('body-a-flag', { companionOf: 'a' }), b: it_('body-b') });
      assert.deepStrictEqual(grants, { 'Observation|vital-signs': ['body-a'] });
    });

    it('[FHIR-SCOPE-7] a companion needs a mapped parent and a stream inside the parent\'s subtree', () => {
      assert.throws(() => run({ a: it_('body-a'), f: it_('body-a-flag', { companionOf: 'a' }) }), /the parent must carry a mapping/);
      assert.throws(() => run({ f: it_('body-a-flag', { companionOf: 'nope' }) }), /no such item/);
      assert.throws(() => run({ a: it_('body-a-flag', obs('vital-signs')), f: it_('body-a', { companionOf: 'a' }) }), /is not inside the parent's stream subtree/);
      assert.throws(() => run({ a: it_('body-a', obs('vital-signs')), c: it_('body-a-flag', { companionOf: 'a' }), d: it_('body-a-flag', { companionOf: 'c' }) }), /the parent must carry a mapping/);
    });

    describe('[FHIR-SCOPE-24] consentOptIn (plan 133): offered unticked by a SMART consent, so it must be a row of one', () => {
      const items = { a: it_('body-a', obs('vital-signs', 'a')), f: it_('body-a-flag', { companionOf: 'a' }), b: it_('body-b', obs('vital-signs', 'b')) };
      /** The test tree with `marks` ({ streamId: { consentOptIn, explicitGrantOnly } }) set on its streams. */
      const marked = (marks) => {
        const t = structuredClone(tree);
        const visit = (n) => { Object.assign(n, marks[n.id] ?? {}); for (const c of n.children ?? []) visit(c); };
        for (const r of t) visit(r);
        return t;
      };

      it('[FHIR-SCOPE-24a] a boolean, checked when the stream tree loads', () => {
        const { checkConsentOptIn } = require('../src/streams');
        assert.doesNotThrow(() => checkConsentOptIn({ id: 's', consentOptIn: true }));
        assert.doesNotThrow(() => checkConsentOptIn({ id: 's', consentOptIn: false }));
        assert.throws(() => checkConsentOptIn({ id: 's', consentOptIn: 'yes' }), /stream s: consentOptIn must be a boolean/);
      });

      it('[FHIR-SCOPE-24b] it must be a grant root of a scope key', () => {
        assert.deepStrictEqual(run(items, emptyLock(), marked({ 'body-a': { consentOptIn: true } })), { 'Observation|vital-signs': ['body-a', 'body-b'] });
        // an ancestor that merely holds grant roots is no row
        assert.throws(() => run(items, emptyLock(), marked({ body: { consentOptIn: true } })), /stream "body" is consentOptIn but is not a grant root of any fhirScopes key/);
        // nor is a stream inside a grant root (it rides under the root's row)
        assert.throws(() => run(items, emptyLock(), marked({ 'body-a-flag': { consentOptIn: true } })), /stream "body-a-flag" is consentOptIn but is not a grant root/);
        // false marks nothing
        run(items, emptyLock(), marked({ body: { consentOptIn: false } }));
      });

      it('[FHIR-SCOPE-24c] it is refused under an explicitGrantOnly root', () => {
        run(items, emptyLock(), marked({ 'body-a': { consentOptIn: true }, mood: { explicitGrantOnly: true } }));
        assert.throws(() => run(items, emptyLock(), marked({ 'body-a': { consentOptIn: true }, body: { explicitGrantOnly: true } })), /stream "body-a" is consentOptIn but sits under the explicitGrantOnly root "body"/);
      });

      it('[FHIR-SCOPE-24d] it is refused under another consentOptIn stream', () => {
        // two sibling rows, each its own opt-in
        run(items, emptyLock(), marked({ 'body-a': { consentOptIn: true }, 'body-b': { consentOptIn: true } }));
        assert.throws(() => run(items, emptyLock(), marked({ 'body-a': { consentOptIn: true }, 'body-a-flag': { consentOptIn: true } })), /stream "body-a-flag" is consentOptIn but sits under the consentOptIn stream "body-a"/);
      });
    });

    it('[FHIR-SCOPE-8] the lock records every stream a grant reaches: pair, parent, items', () => {
      const items = { a: it_('body-a', obs('vital-signs', 'a')), f: it_('body-a-flag', { companionOf: 'a' }), b: it_('body-b', obs('survey', 'b')) };
      assert.deepStrictEqual(lockOf(items), {
        formatVersion: 3,
        streams: {
          'body-a': { pair: 'Observation|vital-signs', parent: 'body', items: ['a'] },
          'body-a-flag': { pair: 'Observation|vital-signs', parent: 'body-a', items: ['f'] },
          'body-b': { pair: 'Observation|survey', parent: 'body', items: ['b'] }
        },
        classes: {},
        reviewed: { items: {}, streams: {} }
      });
      run(items, lockOf(items));
      // a new grant root passes
      const more = { ...items, m: it_('mood', obs('survey', 'm')) };
      assert.deepStrictEqual(run(more, lockOf(items)), { 'Observation|survey': ['body-b', 'mood'], 'Observation|vital-signs': ['body-a'] });
    });

    it('[FHIR-SCOPE-14] the lock fails a removed, re-parented or re-paired stream', () => {
      const items = { a: it_('body-a', obs('vital-signs', 'a')), f: it_('body-a-flag', { companionOf: 'a' }) };
      const lock = lockOf(items);
      const moved = [{ id: 'body', children: [{ id: 'body-b', children: [{ id: 'body-a', children: [{ id: 'body-a-flag' }] }] }] }, { id: 'mood' }];
      assert.throws(() => run(items, lock, moved), /stream "body-a", published under Observation\|vital-signs, was a child of "body" and is now a child of "body-b"/);
      const gone = [{ id: 'body', children: [{ id: 'body-a' }] }, { id: 'mood' }];
      assert.throws(() => run({ a: items.a }, lock, gone), /stream "body-a-flag", published under Observation\|vital-signs, is no longer a stream/);
      assert.throws(() => run({ a: it_('body-a', obs('survey', 'a')), f: items.f }, lock), /stream "body-a", published under Observation\|vital-signs, now also holds Observation\|survey/);
    });

    it('[FHIR-SCOPE-15] the lock fails a removed or moved item; deprecating it passes', () => {
      const items = { a: it_('body-a', obs('vital-signs', 'a')), f: it_('body-a-flag', { companionOf: 'a' }) };
      const lock = lockOf(items);
      assert.throws(() => run({ a: items.a }, lock), /stream "body-a-flag", published under Observation\|vital-signs, held item "f", which is gone: an item on a published stream is deprecated, never removed/);
      assert.throws(() => run({ a: items.a, f: it_('body-a', { companionOf: 'a' }) }, lock), /held item "f", which is now on stream "body-a"/);
      run({ a: items.a, f: it_('body-a-flag', { companionOf: 'a' }, { deprecated: true }) }, lock);
    });

    it('[FHIR-SCOPE-16] a new item or companion under a locked stream needs an acknowledgement in "reviewed"', () => {
      const items = { a: it_('body-a', obs('vital-signs', 'a')) };
      const lock = lockOf(items);
      const flag = { ...items, f: it_('body-a-flag', { companionOf: 'a' }) };
      assert.throws(() => run(flag, lock), /item "f" is new under the published stream "body-a-flag": every grant already issued for Observation\|vital-signs would read it\. .*"reviewed": \{ "items": \{ "f": \{ "under": "body-a-flag", "why": "YYYY-MM-DD <why>" \} \} \}/);
      const same = { ...items, a2: it_('body-a', obs('vital-signs', 'a2')) };
      assert.throws(() => run(same, lock), /item "a2" is new under the published stream "body-a"/, 'a new item on the locked stream itself');
      const ack = (why = '2026-10-29 the disturbance flag qualifies the reading', under = 'body-a-flag') => ({ ...lock, reviewed: { items: { f: { under, why } }, streams: {} } });
      run(flag, ack());
      // fhir:lock then records it; the acknowledgement stays as the record of the review
      assert.deepStrictEqual(lockOf(flag).streams['body-a-flag'].items, ['f']);
      assert.throws(() => run(flag, ack('looks fine')), /reviewed items "f": "why" must read "YYYY-MM-DD <why>"/);
      assert.throws(() => run(items, { ...lock, reviewed: { items: { nope: { under: 'body-a', why: '2026-10-29 x' } } } }), /reviewed items "nope" is not an item/);
      assert.throws(() => run(flag, ack(undefined, 'body-b')), /reviewed items "f": "under" must name a locked stream/);
      // the old flat form is refused, not read as an acknowledgement
      assert.throws(() => run(flag, { ...lock, reviewed: { f: '2026-10-29 x' } }), /"reviewed" holds "items" and "streams" only, not "f"/);
      // outside every locked stream, nothing to acknowledge
      run({ ...items, b: it_('body-b', obs('survey', 'b')) }, lock);
    });

    it('[FHIR-SCOPE-19] an acknowledgement holds under its own locked stream only', () => {
      const items = { a: it_('body-a', obs('vital-signs', 'a')), b: it_('body-b', obs('survey', 'b')) };
      const lock = lockOf(items);
      const flag = { ...items, f: it_('body-a-flag', { companionOf: 'a' }) };
      // reviewed for a reader of Observation|survey (under body-b), then placed under the vital-signs stream
      const elsewhere = { ...lock, reviewed: { items: { f: { under: 'body-b', why: '2026-10-29 fine for survey readers' } }, streams: {} } };
      assert.throws(() => run(flag, elsewhere), /reviewed items "f": "under" is "body-b", which is not its stream nor above it/);
      // under an outer locked stream while a nearer one is found: not an acknowledgement for the nearer one
      const outer = { ...lock, reviewed: { items: { f: { under: 'body-a', why: '2026-10-29 fine for vital-signs readers' } }, streams: {} } };
      assert.throws(() => run(flag, outer), /item "f" is new under the published stream "body-a-flag"/);
    });

    it('[FHIR-SCOPE-20] a stream added or moved under a locked stream needs an acknowledgement, items or not', () => {
      const items = { a: it_('body-a', obs('vital-signs', 'a')) };
      const lockTree = [{ id: 'body', children: [{ id: 'body-a' }, { id: 'body-b' }] }, { id: 'mood' }];
      const lock = lockOf(items, lockTree);
      // a new item-less child, and a deeper one
      const added = [{ id: 'body', children: [{ id: 'body-a', children: [{ id: 'body-a-notes' }, { id: 'body-a-ctx', children: [{ id: 'body-a-ctx-deep' }] }] }, { id: 'body-b' }] }, { id: 'mood' }];
      assert.throws(() => run(items, lock, added), /stream "body-a-notes" is new under the published stream "body-a": every grant already issued for Observation\|vital-signs would read it\. .*"reviewed": \{ "streams": \{ "body-a-notes": \{ "under": "body-a"/);
      // an existing item-less stream re-parented into the locked one
      const moved = [{ id: 'body', children: [{ id: 'body-a', children: [{ id: 'body-b' }] }] }, { id: 'mood' }];
      assert.throws(() => run(items, lock, moved), /stream "body-b" is new under the published stream "body-a"/);
      // acknowledged under its locked stream: passes; fhir:lock then records it
      const ack = (under) => ({ ...lock, reviewed: { items: {}, streams: { 'body-b': { under, why: '2026-10-29 empty container' } } } });
      run(items, ack('body-a'), moved);
      assert.deepStrictEqual(lockOf(items, moved).streams['body-b'], { pair: 'Observation|vital-signs', parent: 'body-a', items: [] });
      assert.throws(() => run(items, { ...lock, reviewed: { items: {}, streams: { nope: { under: 'body-a', why: '2026-10-29 x' } } } }), /reviewed streams "nope" is not a stream/);
      // acknowledging a stream does not acknowledge its children: each needs its own entry
      const deep = [{ id: 'body', children: [{ id: 'body-a', children: [{ id: 'body-a-ctx', children: [{ id: 'body-a-ctx-deep' }] }] }, { id: 'body-b' }] }, { id: 'mood' }];
      const ctxOnly = { ...lock, reviewed: { items: {}, streams: { 'body-a-ctx': { under: 'body-a', why: '2026-10-29 context' } } } };
      assert.throws(() => run(items, ctxOnly, deep), /stream "body-a-ctx-deep" is new under the published stream "body-a"/);
    });

    it('[FHIR-SCOPE-22] an acknowledgement must sit on or above where its item or stream is now', () => {
      const items = { a: it_('body-a', obs('vital-signs', 'a')) };
      const lock = lockOf(items);
      // written for body-a while the item sits outside every locked subtree: refused, so it never pre-approves a move
      const stale = { ...lock, reviewed: { items: { m: { under: 'body-a', why: '2026-10-29 for later' } }, streams: {} } };
      assert.throws(() => run({ ...items, m: it_('mood', obs('survey', 'm')) }, stale), /reviewed items "m": "under" is "body-a", which is not its stream nor above it/);
      const streamStale = { ...lock, reviewed: { items: {}, streams: { mood: { under: 'body-a', why: '2026-10-29 for later' } } } };
      assert.throws(() => run(items, streamStale), /reviewed streams "mood": "under" is "body-a", which is not above it/);
    });

    it('[FHIR-SCOPE-21] renaming a mapped key: the deprecated alias keeps the block (or is a companion), the new key is reviewed', () => {
      const items = { a: it_('body-a', obs('vital-signs', 'a')) };
      const lock = lockOf(items);
      const ack = { ...lock, reviewed: { items: { a2: { under: 'body-a', why: '2026-10-29 rename of a' } }, streams: {} } };
      run({ a: it_('body-a', obs('vital-signs', 'a'), { deprecated: true }), a2: it_('body-a', obs('vital-signs', 'a')) }, ack);
      run({ a: it_('body-a', { companionOf: 'a2' }, { deprecated: true }), a2: it_('body-a', obs('vital-signs', 'a')) }, ack);
      assert.throws(() => run({ a: it_('body-a', null, { deprecated: true }), a2: it_('body-a', obs('vital-signs', 'a')) }, ack), /spans \(unmapped\), Observation\|vital-signs/);
      assert.throws(() => run({ a: it_('body-a', obs('vital-signs', 'a'), { deprecated: true }), a2: it_('body-a', obs('vital-signs', 'a')) }, lock), /item "a2" is new under the published stream "body-a"/);
    });

    it('[FHIR-SCOPE-17] an old-format lock is refused, format 2 (before the classes) included; an older build refuses format 3', () => {
      assert.throws(() => checkFhirScopes({}, { roots: tree, lock: { 'Observation|survey': ['x'] } }), /formatVersion undefined, this build reads 3/);
      assert.throws(() => checkFhirScopes({}, { roots: tree, lock: { formatVersion: 2, streams: {}, reviewed: { items: {}, streams: {} } } }), /formatVersion 2, this build reads 3/);
      // a build reading format 2 compares the version exactly (`checkedLock`), so it refuses the committed lock
      assert.strictEqual(LOCK_FORMAT, 3);
      assert.strictEqual(JSON.parse(fs.readFileSync(LOCK_FILE_PATH, 'utf-8')).formatVersion, 3);
    });

    it('[FHIR-SCOPE-12] Patient elements: a bare scope key, one active item per element, never a companion parent', () => {
      const el = (element) => ({ resourceType: 'Patient', element });
      const grants = run({ a: it_('body-a', el('name.given')), f: it_('body-a-flag', el('name.family')), b: it_('body-b') });
      assert.deepStrictEqual(grants, { Patient: ['body-a'] });
      assert.throws(() => run({ a: it_('body-a', el('gender')), b: it_('body-b', el('gender')) }), /fhir import key Patient\.gender is claimed by both "a" and "b"/);
      run({ a: it_('body-a', el('gender')), b: it_('body-b', el('gender'), { deprecated: true }) });
      assert.throws(() => run({ a: it_('body-a', el('gender')), f: it_('body-a-flag', { companionOf: 'a' }) }), /the parent is a Patient element/);
      assert.throws(() => run({ a: it_('body-a', el('gender')), f: it_('body-a-flag') }), /spans \(unmapped\), Patient/);
    });

    it('[FHIR-SCOPE-9] mergeLock adds and never removes, never rewrites a pair or parent, keeps "reviewed"', () => {
      const reviewed = { items: { j: { under: 'x', why: '2026-10-29 ok' } }, streams: {} };
      const lock = { formatVersion: 2, streams: { x: { pair: 'Observation|survey', parent: null, items: ['i'] } }, reviewed };
      const merged = mergeLock(lock, {
        x: { pair: 'Observation|vital-signs', parent: 'p', items: ['j'] },
        c: { pair: 'Condition|problem-list-item', parent: null, items: ['c'] }
      });
      assert.deepStrictEqual(merged, {
        formatVersion: 3,
        streams: {
          c: { pair: 'Condition|problem-list-item', parent: null, items: ['c'] },
          x: { pair: 'Observation|survey', parent: null, items: ['i', 'j'] }
        },
        classes: {},
        reviewed
      });
      assert.deepStrictEqual(mergeLock(merged, {}), merged);
      // classes: added, never removed, never rewritten (stream and since stay as first locked)
      const withClass = mergeLock(merged, {}, lockClassEntries({ 'A|b': 'x' }, '2026-11-27'));
      assert.deepStrictEqual(withClass.classes, { 'A|b': { stream: 'x', since: '2026-11-27' } });
      const later = mergeLock(withClass, {}, lockClassEntries({ 'A|a': 'c', 'A|b': 'y' }, '2027-01-01'));
      assert.deepStrictEqual(later.classes, { 'A|a': { stream: 'c', since: '2027-01-01' }, 'A|b': { stream: 'x', since: '2026-11-27' } });
      assert.deepStrictEqual(mergeLock(later, {}).classes, later.classes);
    });

    it('[FHIR-SCOPE-10] import keys are unique across active items', () => {
      assert.throws(() => run({ a: it_('body-a', obs('vital-signs', 'same')), b: it_('body-b', obs('vital-signs', 'same')) }), /claimed by both "a" and "b"/);
      const withAlso = obs('vital-signs', 'b');
      withAlso.alsoMatch = [coding('a')];
      assert.throws(() => run({ a: it_('body-a', obs('vital-signs', 'a')), b: it_('body-b', withAlso) }), /claimed by both/);
      run({ a: it_('body-a', obs('vital-signs', 'same')), b: it_('body-b', obs('vital-signs', 'same'), { deprecated: true }) });
    });

    it('[FHIR-SCOPE-13] datasource import keys are per category the block accepts; a split code is no import key', () => {
      const { checkFhirImportKeys } = require('../src/fhir');
      const ds = (category, also) => ({ resourceType: 'Condition', category, ...(also ? { alsoMatchCategories: also } : {}), code: { from: 'datasource', field: 'x' }, profiles: {} });
      checkFhirImportKeys({ a: { fhir: ds('problem-list-item') }, b: { fhir: ds('health-concern') } });
      assert.throws(() => checkFhirImportKeys({ a: { fhir: ds('problem-list-item') }, b: { fhir: ds('problem-list-item') } }), /Condition\|problem-list-item from datasource is claimed by both "a" and "b"/);
      assert.throws(() => checkFhirImportKeys({ a: { fhir: ds('problem-list-item', ['encounter-diagnosis']) }, b: { fhir: ds('encounter-diagnosis') } }), /Condition\|encounter-diagnosis from datasource is claimed by both/);
      // the heart-rate item claims 8867-4; the blood-pressure split renders with it and still loads
      assert.strictEqual(itemsById['body-heart-rate'].fhir.code.code, itemsById['body-blood-pressure'].fhir.split.rate.code.code);
      checkFhirImportKeys(itemsById);
    });

    it('[FHIR-SCOPE-19] eventType codes are import keys; a LOINC import key is never a code another item owns ([LABC-LOINC-1])', () => {
      const { checkFhirImportKeys } = require('../src/fhir');
      const lab = (codes) => ({ resourceType: 'Observation', category: 'laboratory', code: { from: 'eventType', codings: Object.fromEntries(codes.map((c, i) => [`t${i}`, coding(c)])) }, profiles: {} });
      checkFhirImportKeys({ a: { fhir: lab(['1', '2']), references: { loinc: ['1', '2'] } }, b: { fhir: lab(['3', '4']) } });
      assert.throws(() => checkFhirImportKeys({ a: { fhir: lab(['1', '2']) }, b: { fhir: lab(['2', '3']) } }), /Observation http:\/\/loinc.org\|2 is claimed by both "a" and "b"/);
      assert.throws(() => checkFhirImportKeys({ a: { fhir: lab(['1', '2']) }, b: { references: { loincMethod: ['2'] } } }), /http:\/\/loinc.org\|2 of "a" is a LOINC code item "b" owns/);
      const also = { ...lab(['1', '2']), alsoMatch: [coding('9')] };
      assert.throws(() => checkFhirImportKeys({ a: { fhir: also }, b: { references: { loinc: ['9'] } } }), /http:\/\/loinc.org\|9 of "a" is a LOINC code item "b" owns/);
      checkFhirImportKeys({ a: { fhir: also }, b: { references: { loinc: ['9'] }, deprecated: true } });
    });

    it('[FHIR-SCOPE-23] an alsoEmit coding is no import key, and never one of another item nor a LOINC code another item owns', () => {
      const { checkFhirImportKeys } = require('../src/fhir');
      const emits = (code, also) => ({ ...obs('vital-signs', code), alsoEmit: [coding(also)] });
      // Not an import key: another item may not claim it either, but two items may emit the same one.
      checkFhirImportKeys({ a: { fhir: emits('1', '9') }, b: { fhir: emits('2', '9') } });
      assert.throws(() => checkFhirImportKeys({ a: { fhir: emits('1', '9') }, b: { fhir: obs('vital-signs', '9') } }), /alsoEmit Observation http:\/\/loinc.org\|9 of "a" is an import key of "b"/);
      const withAlso = { ...obs('vital-signs', '2'), alsoMatch: [coding('9')] };
      assert.throws(() => checkFhirImportKeys({ a: { fhir: emits('1', '9') }, b: { fhir: withAlso } }), /is an import key of "b"/);
      assert.throws(() => checkFhirImportKeys({ a: { fhir: emits('1', '9') }, b: { references: { loinc: ['9'] } } }), /alsoEmit Observation http:\/\/loinc.org\|9 of "a" is a LOINC code item "b" owns/);
      checkFhirImportKeys({ a: { fhir: emits('1', '9'), references: { loinc: ['9'] } } });
      checkFhirImportKeys({ a: { fhir: emits('1', '9') }, b: { fhir: obs('vital-signs', '9'), deprecated: true } });
      // The model: 2708-6 (a blood-gas SaO2) is emitted by SpO2 and claimed by no item.
      assert.ok(Object.values(itemsById).every((i) => !(i.references?.loinc || []).includes('2708-6')));
    });

    it('[FHIR-SCOPE-25] an alsoEmit coding may be the code of a more general item: its stream a strict ancestor, the same pair (plan 133)', () => {
      const { checkFhirImportKeys } = require('../src/fhir');
      const general = it_('body-a', obs('vital-signs', 'a'), { references: { loinc: ['a'] } });
      const emits = (streamId, category = 'vital-signs') => it_(streamId, { ...obs(category, 's'), alsoEmit: [coding('a')] });
      // allowed: under the owner, in its pair; the build passes and grants the owner's stream alone
      assert.deepStrictEqual(run({ a: general, s: emits('body-a-flag') }), { 'Observation|vital-signs': ['body-a'] });
      // allowed: the owner is the emitter's grandparent
      const grand = it_('body', obs('vital-signs', 'a'), { references: { loinc: ['a'] } });
      assert.deepStrictEqual(run({ a: grand, s: emits('body-a-flag') }), { 'Observation|vital-signs': ['body'] });
      // refused: a sibling of the owner's stream
      assert.throws(() => run({ a: general, s: emits('body-b') }), /fhir alsoEmit Observation http:\/\/loinc.org\|a of "s" is an import key of "a" .*; it is allowed only from an item whose stream is under "a"'s stream, in the same scope pair/);
      // refused: the owner on the emitter's own stream is not more general
      assert.throws(() => run({ a: general, s: emits('body-a') }), /fhir alsoEmit Observation http:\/\/loinc.org\|a of "s" is an import key of "a"/);
      // refused: under the owner, in another pair (the scope invariant refuses it first in a build, so checked here alone)
      assert.throws(() => checkFhirImportKeys({ a: general, s: emits('body-a-flag', 'survey') }, tree), /of "s" is an import key of "a" .*; "a" is another scope pair/);
      // refused: the owner above, but the emitted code owned by an unrelated item
      assert.throws(() => checkFhirImportKeys({ a: general, s: emits('body-a-flag'), o: { references: { loinc: ['a2'] } }, s2: it_('body-a-flag', { ...obs('vital-signs', 's2'), alsoEmit: [coding('a2')] }) }, tree), /of "s2" is a LOINC code item "o" owns/);
      // the model: the basal body temperature emits body-temperature's 8310-5
      assert.deepStrictEqual(itemsById['body-temperature-basal'].fhir.alsoEmit, [{ system: 'http://loinc.org', code: '8310-5', display: 'Body temperature' }]);
      checkFhirImportKeys(itemsById);
    });

    it('[FHIR-SCOPE-26] fixed-coded families (plan 133): the named presence twin, one component per stream, one category per shared code, the shared code never an import key, the value codings the keys', () => {
      const { checkFhirImportKeys } = require('../src/fhir');
      const fixed = (codings, value = {}, block = {}) => ({ resourceType: 'Observation', category: 'activity', code: coding('Q'), value: { kind: 'fixed-coded', codings, ...value }, profiles: {}, ...block });
      const component = (absent) => ({ absent, code: coding('I'), options: { 0.5: coding('LA1'), 1: coding('LA2') } });
      const presence = (streamId, codings, value, block, extra = {}) => it_(streamId, fixed(codings, value, block), { eventType: 'activity/plain', deprecated: true, ...extra });
      const intensity = (streamId, codings, absent, value = {}) => it_(streamId, fixed(codings, { ...value, component: component(absent) }), { eventType: 'ratio/proportion' });
      const family = { ia: intensity('body-a', [coding('A')], 'pa'), pa: presence('body-a', [coding('A')]), ib: intensity('body-b', [coding('B')], 'pb', { alsoMatch: [coding('B2')] }), pb: presence('body-b', [coding('B')], { alsoMatch: [coding('B2')] }) };
      // two sports, two grant roots; the deprecated twins are counted with their mapping
      assert.deepStrictEqual(run(family), { 'Observation|activity': ['body-a', 'body-b'] });
      // the twin: an item, not the item itself, on the same stream, activity/plain, a fixed-coded block without a component, same code, category, codings, alsoMatch
      assert.throws(() => run({ ...family, ia: intensity('body-a', [coding('A')], 'nope') }), /item "ia" fhir: value.component.absent "nope": no such item/);
      assert.throws(() => run({ ...family, ia: intensity('body-a', [coding('A')], 'ia') }), /value.component.absent "ia" is the item itself/);
      assert.throws(() => run({ ...family, ia: intensity('body-a', [coding('A')], 'pb') }), /value.component.absent "pb" is on stream "body-b", not on "body-a"/);
      assert.throws(() => run({ ...family, pa: presence('body-a', [coding('A')], {}, {}, { eventType: 'ratio/proportion' }) }), /value.component.absent "pa" has eventType "ratio\/proportion": the presence twin is "activity\/plain"/);
      assert.throws(() => run({ ...family, pa: presence('body-a', [coding('A')], { component: component('ia') }) }), /value.component.absent "pa" must carry a fixed-coded block without a component/);
      assert.throws(() => run({ ...family, pa: it_('body-a', obs('activity', 'P'), { eventType: 'activity/plain', deprecated: true }) }), /value.component.absent "pa" must carry a fixed-coded block without a component/);
      assert.throws(() => run({ ...family, pa: presence('body-a', [coding('A')], {}, { code: coding('Q2') }) }), /value.component.absent "pa" must carry the same code and category/);
      assert.throws(() => run({ ...family, pa: presence('body-a', [coding('A'), coding('A3')]) }), /value.component.absent "pa" must carry the same value.codings and value.alsoMatch/);
      assert.throws(() => run({ ...family, pb: presence('body-b', [coding('B')]) }), /value.component.absent "pb" must carry the same value.codings and value.alsoMatch/);
      assert.throws(() => run({ ...family, pa: presence('body-a', [coding('A')], {}, { effective: { from: 'span' } }) }), /value.component.absent "pa" must carry the same "effective"/);
      run({ ...family, ia: it_('body-a', fixed([coding('A')], { component: component('pa') }, { effective: { from: 'span' } }), { eventType: 'ratio/proportion' }), pa: presence('body-a', [coding('A')], {}, { effective: { from: 'span' } }) });
      // one item with a component per stream
      assert.throws(() => run({ ...family, ia2: intensity('body-a', [coding('A4')], 'pa') }), /stream "body-a" already holds "ia", a fixed-coded block with a component: one per stream/);
      // every block sharing the code has one category
      assert.throws(() => run({ ...family, m: presence('mood', [coding('M')], {}, { category: 'survey' }) }), /item "m" fhir: the fixed-coded code http:\/\/loinc.org\|Q is "ia"'s under category "activity": every block sharing it has one category/);
      // the shared code is never an import key: a static code, an alsoMatch, an active item only
      assert.throws(() => checkFhirImportKeys({ ...family, o: { fhir: obs('activity', 'Q') } }, tree), /fhir import key Observation http:\/\/loinc.org\|Q of "o" is the fixed-coded code of "(ia|pa|ib|pb)"/);
      assert.throws(() => checkFhirImportKeys({ ...family, o: { fhir: { ...obs('activity', 'O'), alsoMatch: [coding('Q')] } } }, tree), /fhir import key Observation http:\/\/loinc.org\|Q of "o" is the fixed-coded code/);
      checkFhirImportKeys({ ...family, o: { fhir: obs('activity', 'Q'), deprecated: true } }, tree);
      // the value codings are the keys: unique across the family, alsoMatch included
      assert.throws(() => checkFhirImportKeys({ ...family, ib: intensity('body-b', [coding('A')], 'pb'), pb: presence('body-b', [coding('A')]) }, tree), /fhir import key Observation http:\/\/loinc.org\|Q value http:\/\/loinc.org\|A is claimed by both "ia" and "ib"/);
      assert.throws(() => checkFhirImportKeys({ ...family, ib: intensity('body-b', [coding('B')], 'pb', { alsoMatch: [coding('A')] }), pb: presence('body-b', [coding('B')], { alsoMatch: [coding('A')] }) }, tree), /value http:\/\/loinc.org\|A is claimed by both "ia" and "ib"/);
      // the named twin claims nothing, deprecated or not (the item with the component claims for both); any other
      // component-less block claims its own value keys when active, nothing when deprecated
      checkFhirImportKeys({ ...family, pa: presence('body-a', [coding('A')], {}, {}, { deprecated: false }) }, tree);
      assert.throws(() => checkFhirImportKeys({ ...family, s: { fhir: fixed([coding('A')]) } }, tree), /value http:\/\/loinc.org\|A is claimed by both "ia" and "s"/);
      checkFhirImportKeys({ ...family, s: { fhir: fixed([coding('A')]), deprecated: true } }, tree);
      // the same value under another shared code is another key
      checkFhirImportKeys({ ...family, r: { fhir: fixed([coding('A')], {}, { code: coding('R') }) } }, tree);
      // the model: 73985-4 is no import key, each sport's codings are
      checkFhirImportKeys(itemsById);
      assert.ok(Object.values(itemsById).every((i) => i.fhir?.value?.kind === 'fixed-coded' || i.fhir?.code?.code !== '73985-4'));
    });

    it('[FHIR-SCOPE-27] a fixed-coded negation code (plan 133 symptoms): reserved like the shared code, one category across every block using it, the value codings keys under it too', () => {
      const { checkFhirImportKeys } = require('../src/fhir');
      const negation = { option: '0', code: coding('N') };
      const fixed = (codings, value = {}, block = {}) => ({ resourceType: 'Observation', category: 'survey', code: coding('Q'), value: { kind: 'fixed-coded', codings, ...value }, profiles: {}, ...block });
      const component = (absent, extra = {}) => ({ absent, code: coding('S'), options: { 0: coding('LA0'), 1: coding('LA1') }, alsoMatch: { 1: [coding('SEV')] }, negation, ...extra });
      const presence = (streamId, codings, block) => it_(streamId, fixed(codings, {}, block), { eventType: 'activity/plain', deprecated: true });
      const severity = (streamId, codings, absent, extra, block) => it_(streamId, fixed(codings, { component: component(absent, extra) }, block), { eventType: 'ratio/proportion' });
      const family = { sa: severity('body-a', [coding('A')], 'pa'), pa: presence('body-a', [coding('A')]), sb: severity('body-b', [coding('B')], 'pb'), pb: presence('body-b', [coding('B')]) };
      assert.deepStrictEqual(run(family), { 'Observation|survey': ['body-a', 'body-b'] });
      // the negation code keeps one category, even under another shared code
      assert.throws(() => run({ ...family, m: severity('mood', [coding('M')], 'mp', {}, { category: 'exam', code: coding('Q2') }), mp: presence('mood', [coding('M')], { category: 'exam', code: coding('Q2') }) }), /item "m" fhir: the fixed-coded code http:\/\/loinc.org\|N is "sa"'s under category "survey"/);
      // ... and a shared code of one family is never another family's negation code under another category
      assert.throws(() => run({ ...family, m: severity('mood', [coding('M')], 'mp', { negation: { option: '0', code: coding('Q') } }, { category: 'exam', code: coding('Q2') }), mp: presence('mood', [coding('M')], { category: 'exam', code: coding('Q2') }) }), /item "m" fhir: the fixed-coded code http:\/\/loinc.org\|Q is "sa"'s under category "survey"/);
      // every block with a component sharing a code carries the same negation, or all none (F10): one zero shape per
      // shared code; the presence twins carry no component and are not compared
      assert.throws(() => run({ ...family, sb: severity('body-b', [coding('B')], 'pb', { negation: undefined }) }), /item "sb" fhir: value.component.negation is absent but "sa", sharing the code http:\/\/loinc.org\|Q, has \{"option":"0","code":\{"system":"http:\/\/loinc.org","code":"N","display":"display N"\}\}: every block with a component sharing a code carries the same negation, or all none/);
      assert.throws(() => run({ ...family, sb: severity('body-b', [coding('B')], 'pb', { negation: { option: '0', code: coding('N2') } }) }), /item "sb" fhir: value.component.negation \{"option":"0","code":\{"system":"http:\/\/loinc.org","code":"N2","display":"display N2"\}\} but "sa", sharing the code http:\/\/loinc.org\|Q, has/);
      assert.throws(() => run({ ...family, sb: severity('body-b', [coding('B')], 'pb', { negation: { option: '1', code: coding('N') } }) }), /item "sb" fhir: value.component.negation .* but "sa", sharing the code http:\/\/loinc.org\|Q/);
      // all none under one shared code passes; another shared code may hold its own (or none)
      run({ ...family, sa: severity('body-a', [coding('A')], 'pa', { negation: undefined }), sb: severity('body-b', [coding('B')], 'pb', { negation: undefined }) });
      run({ ...family, m: severity('mood', [coding('M')], 'mp', { negation: undefined }, { code: coding('Q2') }), mp: presence('mood', [coding('M')], { code: coding('Q2') }) });
      // the model: every 75325-1 block with a component carries the 111551-8 negation
      const withComponent = Object.values(itemsById).filter((i) => i.fhir?.value?.kind === 'fixed-coded' && i.fhir.code.code === '75325-1' && i.fhir.value.component != null);
      assert.strictEqual(withComponent.length, 50);
      for (const i of withComponent) assert.strictEqual(i.fhir.value.component.negation?.code.code, '111551-8');
      // never an import key: a static code or an alsoMatch of any active item
      assert.throws(() => checkFhirImportKeys({ ...family, o: { fhir: obs('survey', 'N') } }, tree), /fhir import key Observation http:\/\/loinc.org\|N of "o" is the fixed-coded code of "(sa|sb)" \(its shared code or its negation code\)/);
      assert.throws(() => checkFhirImportKeys({ ...family, o: { fhir: { ...obs('survey', 'O'), alsoMatch: [coding('N')] } } }, tree), /fhir import key Observation http:\/\/loinc.org\|N of "o" is the fixed-coded code/);
      // the value codings are keys under the negation code too: another family using N with the same value collides
      assert.throws(() => checkFhirImportKeys({ ...family, m: severity('mood', [coding('A')], 'mp', {}, { code: coding('Q2') }), mp: presence('mood', [coding('A')], { code: coding('Q2') }) }, tree), /fhir import key Observation http:\/\/loinc.org\|N value http:\/\/loinc.org\|A is claimed by both "sa" and "m"/);
      checkFhirImportKeys({ ...family, m: severity('mood', [coding('M')], 'mp', {}, { code: coding('Q2') }), mp: presence('mood', [coding('M')], { code: coding('Q2') }) }, tree);
      // the model: 75325-1 and 111551-8 are no import key; 38208-5 is (pain severity, coded)
      const keys = Object.values(itemsById).filter((i) => !i.deprecated && i.fhir?.value?.kind !== 'fixed-coded').flatMap((i) => [i.fhir?.code, ...(Array.isArray(i.fhir?.alsoMatch) ? i.fhir.alsoMatch : [])]).filter(Boolean).map((c) => c.code);
      for (const c of ['75325-1', '111551-8']) assert.ok(!keys.includes(c), c);
      assert.ok(keys.includes('38208-5'));
    });

    it('[FHIR-SCOPE-28] an opt-in grant root whose subtree holds other mapped streams carries a description in every language of the pack (plan 133 fertility, F8)', () => {
      const { checkConsentOptInDescriptions } = require('../src/fhir');
      const items = { a: it_('body-a', obs('vital-signs', 'a')), f: it_('body-a-flag', obs('vital-signs', 'f')), b: it_('body-b', obs('vital-signs', 'b')) };
      const t = (marks) => {
        const out = structuredClone(tree);
        const visit = (n) => { Object.assign(n, marks[n.id] ?? {}); for (const c of n.children ?? []) visit(c); };
        for (const r of out) visit(r);
        return out;
      };
      const langs = ['en', 'fr', 'es'];
      // body-a also grants body-a-flag: a description in every language
      assert.throws(() => checkConsentOptInDescriptions(t({ 'body-a': { consentOptIn: true } }), items, langs), /stream "body-a" is consentOptIn and its row also grants body-a-flag: it needs a description saying so in every language of the pack, missing en, fr, es/);
      assert.throws(() => checkConsentOptInDescriptions(t({ 'body-a': { consentOptIn: true, description: { en: 'x', fr: 'y', es: ' ' } } }), items, langs), /missing es/);
      checkConsentOptInDescriptions(t({ 'body-a': { consentOptIn: true, description: { en: 'x', fr: 'y', es: 'z' } } }), items, langs);
      // a row with nothing mapped below needs none; nor does a stream that is not opt-in
      checkConsentOptInDescriptions(t({ 'body-b': { consentOptIn: true } }), items, langs);
      checkConsentOptInDescriptions(t({ 'body-a': { consentOptIn: true } }), { a: items.a }, langs);
      checkConsentOptInDescriptions(t({}), items, langs);
      // the model, in its source languages (the build checks the pack's, FHIR-ITEM-21)
      const streams = require('../src/streams');
      checkConsentOptInDescriptions(streams.roots, itemsById, ['en', 'fr']);
    });

    it('[FHIR-SCOPE-11] the model\'s table; the committed lock is up to date (run npm run fhir:lock)', () => {
      const labBlocks = Object.entries(itemsById).filter(([, i]) => i.fhir?.category === 'laboratory');
      // 135 active items, plus the two legacy urine-hormone items (LH, PdG) whose stream is their replacement's. The
      // eight differential streams hold two items each (the percentage and the absolute count). 4.29.0 adds PSA total
      // and urine creatinine. The three lab-result/coded-v1 items (blood, urine, cerebrospinal fluid), one stream each.
      // Plan 133 fertility adds the two home tests (OPK, pregnancy), one stream each. 4.90.0 (site-agents#80, #82, #84)
      // adds 37 items on 36 streams (the immature granulocytes hold the percentage and the count).
      // 4.91.0 (site-agents#79, #83): thirteen coded items and the total sperm count, one stream each.
      // 4.96.0 (site-agents#90): five items, one stream each.
      assert.strictEqual(labBlocks.length, 198);
      const lab = [...new Set(labBlocks.map(([, i]) => i.streamId))].sort();
      assert.strictEqual(lab.length, 187);
      const symptomRoots = Object.entries(itemsById).filter(([, i]) => i.fhir?.category === 'symptom').map(([, i]) => i.streamId);
      assert.deepStrictEqual(fhirScopes, {
        AllergyIntolerance: ['allergy'],
        'Condition|problem-list-item': ['condition'],
        'DocumentReference|clinical-note': ['documents'],
        Immunization: ['immunization'],
        MedicationRequest: ['medication-prescription'],
        MedicationStatement: ['medication-intake'],
        'Observation|activity': ['activity-cycling', 'activity-distance-walking-running', 'activity-duration-active', 'activity-hiit', 'activity-hiking', 'activity-jogging', 'activity-pilates', 'activity-steps', 'activity-stretching', 'activity-swimming', 'activity-walking', 'activity-weights', 'activity-yoga'],
        'Observation|fertility': FERTILITY_ROOTS,
        'Observation|laboratory': lab,
        'Observation|symptom': [...new Set(symptomRoots)].sort(),
        'Observation|social-history': ['lifestyle-tobacco-smoking'],
        'Observation|survey': ['wellbeing-general-health'],
        'Observation|vital-signs': ['body-blood-pressure', 'body-heart-rate', 'body-height', 'body-oxygen-saturation', 'body-temperature', 'body-weight'],
        Patient: ['profile-address', 'profile-date-of-birth', 'profile-name', 'profile-sex'],
        Procedure: ['procedure', 'treatment'],
        Questionnaire: ['questionnaire-request'],
        QuestionnaireResponse: ['questionnaire-answer']
      });
      // physical activity (plan 133; walking since 4.90.0): the 13 streams are grant roots, each with its items; the root holds none and is not locked
      assert.deepStrictEqual(readLock().streams['activity-yoga'], { pair: 'Observation|activity', parent: 'activity', items: ['activity-yoga', 'activity-yoga-intensity'] });
      assert.deepStrictEqual(readLock().streams['activity-steps'], { pair: 'Observation|activity', parent: 'activity', items: ['activity-steps'] });
      assert.strictEqual(readLock().streams.activity, undefined);
      // each of the two streams is a grant of its own, under its own pair; the root above them is in no grant
      assert.deepStrictEqual(readLock().streams['questionnaire-answer'], { pair: 'QuestionnaireResponse', parent: 'questionnaire', items: ['questionnaire-answer'] });
      assert.deepStrictEqual(readLock().streams['questionnaire-request'], { pair: 'Questionnaire', parent: 'questionnaire', items: ['questionnaire-request'] });
      assert.strictEqual(readLock().streams.questionnaire, undefined);
      // the Procedure grant reaches the context stream under its root, which holds no item of its own
      assert.deepStrictEqual(readLock().streams['procedure-fertility'], { pair: 'Procedure', parent: 'procedure', items: [] });
      // the treatment root is its second grant root, context stream included
      assert.deepStrictEqual(readLock().streams.treatment, { pair: 'Procedure', parent: null, items: ['treatment-basic', 'treatment-coded'] });
      assert.deepStrictEqual(readLock().streams['treatment-fertility'], { pair: 'Procedure', parent: 'treatment', items: [] });
      // body temperature (plan 133): one grant root, the basal stream and its flag locked under it
      assert.deepStrictEqual(readLock().streams['body-temperature'], { pair: 'Observation|vital-signs', parent: 'body', items: ['body-temperature'] });
      assert.deepStrictEqual(readLock().streams['body-temperature-basal'], { pair: 'Observation|vital-signs', parent: 'body-temperature', items: ['body-temperature-basal'] });
      assert.deepStrictEqual(readLock().streams['body-temperature-basal-disturbance'], { pair: 'Observation|vital-signs', parent: 'body-temperature-basal', items: ['body-temperature-basal-disturbance'] });
      // symptoms (plan 133): each leaf a grant root with its pair; the root and the body-system groups are never locked
      assert.deepStrictEqual(readLock().streams['symptom-gastrointestinal-nausea'], { pair: 'Observation|symptom', parent: 'symptom-gastrointestinal', items: ['symptom-gastrointestinal-nausea', 'symptom-gastrointestinal-nausea-severity'] });
      assert.deepStrictEqual(readLock().streams['symptom-pain-severity'], { pair: 'Observation|symptom', parent: 'symptom-pain', items: ['symptom-pain-severity'] });
      for (const s of ['symptom', 'symptom-gastrointestinal', 'symptom-pain']) assert.strictEqual(readLock().streams[s], undefined, s);
      // fertility (plan 133): the bleeding root and its four qualifier streams under Observation|fertility; the tests under laboratory
      assert.deepStrictEqual(readLock().streams['body-vulva-bleeding-miscarriage'], { pair: 'Observation|fertility', parent: 'body-vulva-bleeding', items: ['body-vulva-bleeding-miscarriage'] });
      assert.deepStrictEqual(readLock().streams['fertility-cycles-period'], { pair: 'Observation|fertility', parent: 'fertility-cycles', items: ['fertility-cycles-period-end'] });
      assert.deepStrictEqual(readLock().streams['fertility-test-opk'], { pair: 'Observation|laboratory', parent: 'fertility', items: ['fertility-test-opk'] });
      for (const s of ['fertility', 'fertility-cycles', 'body-vulva']) assert.strictEqual(readLock().streams[s], undefined, s);
      // phase 2: the cervical fluid stream with its two items, its parent never locked; the cervix and the summaries
      assert.deepStrictEqual(readLock().streams['body-vulva-mucus-inspect'], { pair: 'Observation|fertility', parent: 'body-vulva-mucus', items: ['body-vulva-mucus-inspect', 'body-vulva-mucus-inspect-count'] });
      assert.deepStrictEqual(readLock().streams['body-vulva-cervix-position'], { pair: 'Observation|fertility', parent: 'body-vulva', items: ['body-vulva-cervix-position'] });
      assert.deepStrictEqual(readLock().streams['fertility-ttc-duration'], { pair: 'Observation|fertility', parent: 'fertility', items: ['fertility-ttc-duration'] });
      for (const s of FERTILITY_ROOTS_P2) assert.strictEqual(readLock().streams[s].pair, 'Observation|fertility', s);
      assert.strictEqual(readLock().streams['body-vulva-mucus'], undefined);
      assert.deepStrictEqual(mergeLock(readLock(), lockEntries(itemsById, fhirScopes)), readLock(), 'definitions/fhir/scopes.lock.json is not up to date');
      assert.ok(!JSON.stringify(fhirScopes).includes(UNMAPPED));
    });

    it('[FHIR-SCOPE-18] CI: the published fhirScopes and fhirScopeClasses are contained in the lock, each root under its pair, each class with its stream', () => {
      const lock = readLock();
      const contained = (l, table, classes) => {
        for (const [pair, roots] of Object.entries(table)) {
          for (const root of roots) assert.strictEqual(l.streams[root]?.pair, pair, `grant root "${root}" of ${pair} is not in the lock under that pair`);
        }
        for (const [key, stream] of Object.entries(classes)) assert.strictEqual(l.classes[key]?.stream, stream, `class "${key}" on stream "${stream}" is not in the lock with that stream`);
      };
      contained(lock, fhirScopes, fhirScopeClasses);
      const p = path.join(__dirname, '../dist/pack.json');
      if (fs.existsSync(p)) {
        const pack = JSON.parse(fs.readFileSync(p, 'utf-8'));
        contained(lock, pack.fhirScopes ?? {}, pack.fhirScopeClasses ?? {});
      }
      // a class entry deleted from the lock by hand fails
      const cut = structuredClone(lock);
      delete cut.classes['DocumentReference|filed-clinical'];
      assert.throws(() => contained(cut, fhirScopes, fhirScopeClasses), /class "DocumentReference\|filed-clinical" on stream "documents-clinical" is not in the lock with that stream/);
    });
  });

  describe('[FHIR-CLASS] SMART scope classes: pack.fhirScopeClasses (plan 133, documents)', () => {
    const CLASSES = {
      'DocumentReference|filed-administrative': 'documents-admin',
      'DocumentReference|filed-clinical': 'documents-clinical',
      'DocumentReference|filed-insurance': 'documents-admin-insurance'
    };
    const obs = (category, code = '1') => ({ resourceType: 'Observation', category, code: coding(code), value: { kind: 'quantity', units: { 'mass/kg': 'kg' } }, profiles: {} });
    const doc = (category = 'clinical-note') => ({ resourceType: 'DocumentReference', category, code: { from: 'content', field: 'type' }, profiles: {} });
    const it_ = (streamId, fhir, extra = {}) => ({ streamId, ...(fhir ? { fhir } : {}), ...extra });
    const tree = [
      { id: 'docs', children: [{ id: 'docs-c' }, { id: 'docs-a', children: [{ id: 'docs-a-i' }] }] },
      { id: 'body', children: [{ id: 'body-a', children: [{ id: 'body-a-flag' }] }] },
      { id: 'other' }
    ];
    const classes = {
      'DocumentReference|filed-administrative': 'docs-a',
      'DocumentReference|filed-clinical': 'docs-c',
      'DocumentReference|filed-insurance': 'docs-a-i'
    };
    const items = { d: it_('docs', doc()), a: it_('body-a', obs('vital-signs', 'a')) };
    const grants = { 'DocumentReference|clinical-note': ['docs'], 'Observation|vital-signs': ['body-a'] };
    const lockOf = (its = items, cls = classes, roots = tree) => mergeLock(emptyLock(), lockEntries(its, computeFhirScopes(its, roots).grants, roots), lockClassEntries(cls, '2026-11-27'));
    const run = (its = items, lock = lockOf(), cls = classes, roots = tree) => checkFhirScopes(its, { roots, lock, classes: cls });

    it('[FHIR-CLASS-1] the model: three filing classes, published apart; fhirScopes is unchanged and holds no class key', () => {
      assert.deepStrictEqual(fhirScopeClasses, CLASSES);
      assert.deepStrictEqual(Object.keys(fhirScopeClasses), Object.keys(CLASSES), 'sorted keys');
      assert.deepStrictEqual(require('../src/items').fhirScopeClasses, CLASSES);
      // fhirScopes as before plan 133's classes: the one documents key on the root, nothing else touched ([FHIR-SCOPE-11])
      assert.deepStrictEqual(fhirScopes['DocumentReference|clinical-note'], ['documents']);
      for (const key of Object.keys(CLASSES)) assert.strictEqual(fhirScopes[key], undefined, key);
      assert.deepStrictEqual(Object.keys(fhirScopes).filter((k) => k.startsWith('DocumentReference')), ['DocumentReference|clinical-note']);
      // the codes, in the category table, under the HDS filing system
      const system = 'https://hds.ngo/fhir/CodeSystem/document-filing';
      assert.deepStrictEqual(fhirMapping.categories.DocumentReference, {
        'clinical-note': { system: 'http://hl7.org/fhir/us/core/CodeSystem/us-core-documentreference-category', code: 'clinical-note', display: 'Clinical Note' },
        'filed-clinical': { system, code: 'filed-clinical', display: 'Filed as clinical' },
        'filed-administrative': { system, code: 'filed-administrative', display: 'Filed as administrative' },
        'filed-insurance': { system, code: 'filed-insurance', display: 'Filed as insurance' }
      });
      // the `document` block is untouched: an older renderer keeps rendering documents (F3)
      assert.deepStrictEqual(Object.keys(itemsById.document.fhir), ['resourceType', 'category', 'code', 'profiles']);
      assert.strictEqual(itemsById.document.fhir.category, 'clinical-note');
      // published beside fhirScopes
      const byPack = Object.fromEntries(toBePublished().filter((f) => f.includeInPack).map((f) => [f.includeInPack, f]));
      assert.deepStrictEqual(byPack.fhirScopeClasses.content, CLASSES);
      assert.strictEqual(byPack.fhirScopeClasses.path + byPack.fhirScopeClasses.filename, './fhir/scope-classes.json');
      assert.deepStrictEqual(byPack.fhirScopes.content, fhirScopes);
    });

    it('[FHIR-CLASS-2] the model\'s lock holds each class with its stream, each stream locked under DocumentReference|clinical-note', () => {
      const lock = readLock();
      assert.deepStrictEqual(Object.fromEntries(Object.entries(lock.classes).map(([k, e]) => [k, e.stream])), CLASSES, 'run npm run fhir:lock');
      for (const [key, e] of Object.entries(lock.classes)) assert.match(e.since, /^\d{4}-\d{2}-\d{2}$/, key);
      for (const stream of Object.values(CLASSES)) assert.strictEqual(lock.streams[stream].pair, 'DocumentReference|clinical-note', stream);
      assert.deepStrictEqual(mergeLock(lock, lockEntries(itemsById, fhirScopes), lockClassEntries(fhirScopeClasses, '2099-01-01')), lock, 'definitions/fhir/scopes.lock.json is not up to date');
    });

    it('[FHIR-CLASS-3] the table: a key is ResourceType|code of the category table, its value one stream id', () => {
      checkScopeClassTable(classes);
      checkScopeClassTable({});
      // a digit in the code too: hds-fhir-js's SCOPE_KEY_RE refuses it, so such a class could never be asked for
      for (const bad of ['DocumentReference', 'documentReference|filed-clinical', 'DocumentReference|Filed', 'DocumentReference|filed|x', 'DocumentReference|filed-2', 'DocumentReference|filed2']) {
        assert.throws(() => checkScopeClassTable({ [bad]: 'docs-c' }), /is not a class key "ResourceType\|category"/, bad);
      }
      assert.throws(() => checkScopeClassTable({ 'Patient|x': 'docs-c' }), /Patient has no category table/);
      assert.throws(() => checkScopeClassTable({ 'DocumentReference|filed-other': 'docs-c' }), /"filed-other" is not a DocumentReference category/);
      assert.throws(() => checkScopeClassTable({ 'DocumentReference|filed-clinical': '' }), /must name one stream id/);
      assert.throws(() => checkScopeClassTable({ 'DocumentReference|filed-clinical': ['docs-c'] }), /must name one stream id/);
      assert.throws(() => checkScopeClassTable([]), /the table is class key → stream id/);
      // one class key per stream: a class reads exactly one stream, and one stream is read by one class
      assert.throws(() => checkScopeClassTable({ 'DocumentReference|filed-clinical': 'docs-c', 'DocumentReference|filed-insurance': 'docs-c' }), /"DocumentReference\|filed-insurance" reads stream "docs-c", already read by "DocumentReference\|filed-clinical": one class key per stream/);
      // a key whose code is not the table's code (the table check refuses such a table first: belt and braces)
      const t = structuredClone(fhirMapping);
      t.categories.DocumentReference['filed-clinical'].code = 'clinical';
      assert.throws(() => checkScopeClassTable({ 'DocumentReference|filed-clinical': 'docs-c' }, t), /the category's code is "clinical", not "filed-clinical"/);
    });

    it('[FHIR-CLASS-4] each class stream is a stream strictly below a grant root of the same resourceType', () => {
      assert.deepStrictEqual(run(), grants, 'the classes change no grant');
      const with1 = (stream) => ({ ...classes, 'DocumentReference|filed-clinical': stream });
      assert.throws(() => run(items, lockOf(items, {}), with1('nope')), /fhir scope class "DocumentReference\|filed-clinical" \(stream "nope"\): no such stream/);
      assert.throws(() => run(items, lockOf(items, {}), with1('docs')), /the stream is a grant root of DocumentReference\|clinical-note; a class reads a stream strictly below a grant root/);
      assert.throws(() => run(items, lockOf(items, {}), with1('other')), /\(stream "other"\): the stream is not below a grant root of a DocumentReference key of fhirScopes$/);
      assert.throws(() => run(items, lockOf(items, {}), with1('body-a-flag')), /the stream is not below a grant root of a DocumentReference key of fhirScopes \(it is below "body-a", granted for Observation\|vital-signs\)/);
    });

    it('[FHIR-CLASS-5] each class stream is locked under its grant root\'s pair; a class not published yet may wait for fhir:lock', () => {
      const lock = lockOf();
      const repaired = structuredClone(lock);
      repaired.streams['docs-a'].pair = 'Observation|survey';
      assert.throws(() => run(items, repaired), /class "DocumentReference\|filed-administrative" \(stream "docs-a"\): the stream is locked under Observation\|survey, not under DocumentReference\|clinical-note, the pair of its grant root "docs"/);
      // a new grant root with its class, nothing locked yet: passes, and fhir:lock locks both
      run(items, emptyLock());
      assert.deepStrictEqual(lockOf().streams['docs-c'], { pair: 'DocumentReference|clinical-note', parent: 'docs', items: [] });
      assert.deepStrictEqual(lockOf().classes['DocumentReference|filed-clinical'], { stream: 'docs-c', since: '2026-11-27' });
    });

    it('[FHIR-CLASS-6] no item on or under a class stream holds another pair; no item block carries a class category', () => {
      // in a build the one-pair invariant refuses it first; checked here alone
      const foreign = { ...items, x: it_('docs-a-i', obs('survey', 'x')) };
      assert.throws(() => run(foreign, emptyLock()), /fhir scope invariant/);
      assert.throws(() => checkScopeClasses(classes, foreign, grants, emptyLock(), tree), /class "DocumentReference\|filed-administrative" \(stream "docs-a"\): item "x" on stream "docs-a-i" is Observation\|survey, not DocumentReference\|clinical-note/);
      assert.throws(() => checkScopeClasses(classes, { ...items, u: it_('docs-c') }, grants, emptyLock(), tree), /item "u" on stream "docs-c" is \(unmapped\)/);
      // an item of the root's pair under the class stream is read by the root's grants too: fine
      checkScopeClasses(classes, { ...items, y: it_('docs-c', doc(), { deprecated: true }) }, grants, emptyLock(), tree);
      // a class category on an item block, anywhere
      assert.throws(() => checkScopeClasses(classes, { ...items, e: it_('other', doc('filed-clinical')) }, grants, emptyLock(), tree), /class "DocumentReference\|filed-clinical" \(stream "docs-c"\): item "e" carries the category "filed-clinical"; a class category is never an item block's/);
      assert.throws(() => checkScopeClasses(classes, { ...items, e: it_('other', { ...doc(), alsoMatchCategories: ['filed-insurance'] }) }, grants, emptyLock(), tree), /item "e" carries the category "filed-insurance"/);
      // and the per-item check refuses it on the model's `document`
      const d = item('document');
      d.fhir.category = 'filed-clinical';
      assert.throws(() => check(d, 'document'), /"filed-clinical" is a scope class category \(definitions\/fhir\/scope-classes.yaml\), never an item block's category/);
      const d2 = item('document');
      d2.fhir.alsoMatchCategories = ['filed-administrative'];
      assert.throws(() => check(d2, 'document'), /"filed-administrative" is a scope class category/);
    });

    it('[FHIR-CLASS-7] the lock: a published class key never disappears nor changes stream; a new one is added', () => {
      const lock = lockOf();
      run(items, lock);
      const { 'DocumentReference|filed-insurance': gone, ...fewer } = classes;
      assert.ok(gone);
      assert.throws(() => run(items, lock, fewer), /fhir scope lock: class "DocumentReference\|filed-insurance", published on stream "docs-a-i", is gone from definitions\/fhir\/scope-classes.yaml: a published class key is never removed/);
      assert.throws(() => run(items, lock, { ...classes, 'DocumentReference|filed-insurance': 'docs-a' }), /class "DocumentReference\|filed-insurance", published on stream "docs-a-i", now reads stream "docs-a": a published class key never changes stream/);
      // a class added later passes against the older lock
      run(items, lockOf(items, fewer));
      // the lock's class entries are checked for shape
      assert.throws(() => run(items, { ...lock, classes: { 'DocumentReference|filed-clinical': { stream: 'docs-c' } } }), /class "DocumentReference\|filed-clinical" must read \{ "stream": "<stream id>", "since": "YYYY-MM-DD" \}/);
    });

    it('[FHIR-CLASS-8] a new stream or item under a class stream names the class keys that would read it', () => {
      const lock = lockOf();
      const added = [{ id: 'docs', children: [{ id: 'docs-c' }, { id: 'docs-a', children: [{ id: 'docs-a-i', children: [{ id: 'docs-a-i-new' }] }] }] }, tree[1], tree[2]];
      assert.throws(() => run(items, lock, classes, added), /stream "docs-a-i-new" is new under the published stream "docs-a-i": every grant already issued for DocumentReference\|clinical-note and for the classes DocumentReference\|filed-administrative, DocumentReference\|filed-insurance would read it\. If a reader of DocumentReference\|clinical-note or of the classes DocumentReference\|filed-administrative, DocumentReference\|filed-insurance may see it, acknowledge/);
      const beside = [{ id: 'docs', children: [{ id: 'docs-c' }, { id: 'docs-new' }, { id: 'docs-a', children: [{ id: 'docs-a-i' }] }] }, tree[1], tree[2]];
      assert.throws(() => run(items, lock, classes, beside), /stream "docs-new" is new under the published stream "docs": every grant already issued for DocumentReference\|clinical-note would read it\. If a reader of DocumentReference\|clinical-note may see it/);
      assert.throws(() => run({ ...items, n: it_('docs-c', doc(), { deprecated: true }) }, lock), /item "n" is new under the published stream "docs-c": every grant already issued for DocumentReference\|clinical-note and for the class DocumentReference\|filed-clinical would read it/);
    });

    it('[FHIR-CLASS-9] a class stream is not, holds no and sits under no explicitGrantOnly or consentOptIn stream', () => {
      /** The test tree with `marks` ({ streamId: { consentOptIn, explicitGrantOnly } }) set on its streams. */
      const marked = (marks) => {
        const t = structuredClone(tree);
        const visit = (n) => { Object.assign(n, marks[n.id] ?? {}); for (const c of n.children ?? []) visit(c); };
        for (const r of t) visit(r);
        return t;
      };
      const checkMarked = (marks, cls = classes) => checkScopeClasses(cls, items, grants, emptyLock(), marked(marks));
      checkMarked({});
      checkMarked({ 'body-a': { consentOptIn: true }, other: { explicitGrantOnly: true } });
      checkMarked({ 'docs-c': { consentOptIn: false, explicitGrantOnly: false } });
      // is
      assert.throws(() => checkMarked({ 'docs-c': { explicitGrantOnly: true } }), /class "DocumentReference\|filed-clinical" \(stream "docs-c"\): the stream is explicitGrantOnly; a published class is never taken back/);
      assert.throws(() => checkMarked({ 'docs-c': { consentOptIn: true } }), /\(stream "docs-c"\): the stream is consentOptIn/);
      // sits under
      assert.throws(() => checkMarked({ docs: { explicitGrantOnly: true } }), /class "DocumentReference\|filed-administrative" \(stream "docs-a"\): the stream sits under "docs", which is explicitGrantOnly/);
      assert.throws(() => checkMarked({ 'docs-a': { consentOptIn: true } }, { 'DocumentReference|filed-insurance': 'docs-a-i' }), /\(stream "docs-a-i"\): the stream sits under "docs-a", which is consentOptIn/);
      // holds
      assert.throws(() => checkMarked({ 'docs-a-i': { consentOptIn: true } }), /class "DocumentReference\|filed-administrative" \(stream "docs-a"\): the stream holds "docs-a-i", which is consentOptIn/);
      // and in a build
      assert.throws(() => run(items, lockOf(), classes, marked({ docs: { explicitGrantOnly: true } })), /the stream sits under "docs", which is explicitGrantOnly/);
    });
  });

  describe('[FHIR-PACK] what readers download', () => {
    it('[FHIR-PACK-1] the pack carries fhirScopes and fhirMapping (in memory, as build.js assembles them)', () => {
      const byPack = Object.fromEntries(toBePublished().filter((f) => f.includeInPack).map((f) => [f.includeInPack, f.content]));
      assert.deepStrictEqual(byPack.fhirScopes, fhirScopes);
      const m = byPack.fhirMapping;
      assert.strictEqual(m.formatVersion, 1);
      assert.strictEqual(m.fhirVersion, '4.0.1');
      assert.deepStrictEqual(m.flavours, { us: 'hl7.fhir.us.core#6.1.0', ips: 'hl7.fhir.uv.ips#2.0.1', ch: 'ch.fhir.ig.ch-core#6.0.0' });
      assert.deepStrictEqual(Object.keys(m.categories.Observation), ['vital-signs', 'social-history', 'survey', 'laboratory', 'exam', 'imaging', 'procedure', 'therapy', 'activity', 'symptom', 'fertility']);
      // plan 133: the two HDS categories share one HDS system, which also names the generic rendering's hds-item
      for (const k of ['symptom', 'fertility']) assert.deepStrictEqual(m.categories.Observation[k].system, 'https://hds.ngo/fhir/CodeSystem/observation-category');
      const withHdsItem = structuredClone(m);
      withHdsItem.categories.Observation['hds-item'] = { system: 'https://hds.ngo/fhir/CodeSystem/observation-category', code: 'hds-item', display: 'HDS item' };
      assert.throws(() => checkMappingTable(withHdsItem), /Observation\/hds-item: https:\/\/hds.ngo\/fhir\/CodeSystem\/observation-category\|hds-item is the category of the generic rendering, never a key/);
      assert.deepStrictEqual(Object.keys(m.categories.Condition), ['problem-list-item', 'encounter-diagnosis', 'health-concern']);
      assert.strictEqual(m.systems['SNOMED-CT'], 'http://snomed.info/sct');
      assert.strictEqual(m.systems['ICD-10'], 'http://hl7.org/fhir/sid/icd-10');
      assert.deepStrictEqual(Object.keys(m.productSystems), ['Swissmedic', 'CIS']);
      assert.strictEqual(fhirMapping, m);
    });

    it('[FHIR-PACK-2] the built dist/pack.json carries them', () => {
      const p = path.join(__dirname, '../dist/pack.json');
      if (!fs.existsSync(p)) return; // npm run build has not run yet
      const pack = JSON.parse(fs.readFileSync(p, 'utf-8'));
      assert.deepStrictEqual(pack.fhirScopes, fhirScopes);
      assert.deepStrictEqual(pack.fhirScopeClasses, fhirScopeClasses);
      assert.strictEqual(pack.fhirMapping.formatVersion, 1);
    });
  });
});
