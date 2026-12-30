# Changelog

## [4.108.0] - 2026-12-30

Contract (minor): additive. Three dose units, `dose/sachet`, `dose/patch`, `dose/ampoule`, appended to the closed
`doseUnit` enum of the four medication types, with their unit eventTypes, form options and FHIR units; three option
labels say what their unit already counts. B-2026-11-19-2 pass 2 (B-19, D-12); decisions perki 2026-12-30 (D1 relabel
only, D2-D4 add, D5 relabels, D6 not added, D7 UCUM annotations), after a Fable design review whose fixes are folded
in. Fable-reviewed (ship after fixes, applied).

### Added
- **`dose/sachet`, `dose/patch`, `dose/ampoule`** (`type: number`; extras Sachets / Sachets `sach`, Patches / Patchs
  `patch`, Ampoules / Ampoules `amp.`, not `amp`, which reads as the ampere), appended after `mass/g` to `doseUnit.enum` on `medication/basic`,
  `medication/coded-v1`, `medication/prescription-v1` and `medication/prescription-basic-v1` (the four copies stay
  identical, `[MED-TIM-1]`; first value `dose/tablet` unchanged). Evidence: Swissmedic OGD packs (ampoule 751, plaster
  198, sachet 141 + bag 234) and BDPM pack texts (ampoule 614, sachet 454); transdermal contraception and HRT are in
  scope, and "1 application" of a patch read wrong.
- **Form options** on the shared regimen (`medication-intake-basic` v5 → v6, `medication-prescription-basic` v2 → v3),
  after `dose/suppository`: Sachet / Sachet, Patch / Patch, Ampoule / Ampoule. The coded forms take the list from the
  eventType.
- **FHIR dose units** (anchor `medication-dose-units`, all four blocks): `{sachet}`, `{patch}`, `{ampoule}`, UCUM
  annotations in full words like `{puff}` and `{suppository}`, compared as written on import; no alias (`{amp}`,
  `{cap}`) and no SNOMED CT unit-of-presentation coding (D7, deferred: the block takes one UCUM string per unit).
- **l10n drafts** (de, es, it, pt-BR) for the three options on both paths and the three extras names: de Sachet /
  Sachets, Pflaster, Ampulle / Ampullen; es Sobre, Parche, Ampolla; it Bustina, Cerotto, Fiala; pt-BR Sachê,
  Adesivo, Ampola.
- Test `[MED-LBL-3]` (the enum order on the four types, the unit types and extras, the relabels); `[FHIR-ITEM-11]`
  pins the three units.

### Changed
- **Option labels** (both typed-name items, all locales): `dose/tablet` "Tablet or capsule" / « Comprimé ou gélule »,
  `dose/puff` "Puff or spray" / « Bouffée ou pulvérisation », `dose/suppository` "Suppository or pessary" /
  « Suppositoire ou ovule » (de Tablette oder Kapsel, Hub oder Sprühstoss, Zäpfchen oder Vaginalzäpfchen; es, it,
  pt-BR alike, drafts). No value changes: a capsule was and stays a `dose/tablet` (D1, no `dose/capsule`), whose
  eventType description already reads "Tablets or capsules count". The extras names are unchanged, so **a locked
  companion field (prefilled from a datasource pick) shows the extras name, "Puffs" or "Tablets", while a typed one
  shows the option label, "Puff or spray"**: two wordings of one unit, by design.

### Not added
- **`dose/capsule`** (D1): the relabel covers it. **Lozenge, chewing gum, film, wafer** stay `dose/tablet`.
- **Pen, pre-filled syringe, injection, vial:** no count unit. **Rule (MEDICATION.md § The regimen): a pen or
  pre-filled-syringe dose is written in mL (`volume/ml`, or the mass or IU the source states), or `doseValue` is left
  empty and the dose stated in `note`.**
- **Spoonful (mesurette), single-dose container, mmol / mEq:** the dose stays in `note`, never converted.

### Documentation
- MEDICATION.md § The regimen: the dose-unit list and what each unit counts (a `dose/tablet` may be a capsule, so a
  reader never contrasts the two), the pen and syringe rule; § Vocabularies and FHIR-MAPPING.md § Forward
  compatibility: hds-fhir-js reads dose units from the pack it is given; a facade still pinned to an older pack answers
  an OperationOutcome for a new unit, and the hds-fhir-js release is what lets `check:pack` pass for the re-pin and
  gives the unit a display; § FHIR the three UCUM units and the deferred SNOMED codings; § The regimen, what events
  written before 4.108.0 carry (not migrated). FHIR-MAPPING.md § Medications example.
- L10N.md: the eventType `extras` names a locale file lists are translated (39 drafts per locale); the doc said
  none were.

### Release order
- **Release window (Fable S1, accepted):** hds-mcp-js reads the live pack, so it may write the new units as soon as
  this pack is deployed. A facade still pinned to a pack before 4.108.0 (`PACK_HASH`) answers an OperationOutcome
  for an event carrying a new unit until its pack re-pin. The hds-fhir-js release (`src/mappings/draft.ts`
  `MEDICATION_DOSE_UNITS`, `src/medication.ts` `DOSE_UNIT_DISPLAY`) is what lets `check:pack` pass for that re-pin
  and gives the unit a display; an older library on the new pack renders `unit: "{sachet}"` (HDS1 to be notified of
  that change). Then the hds-forms-js, hds-webapp (`doseText.ts` `DOSE_WORDS`) re-pins.
  A writer validating against an older pack refuses the new values until its re-pin.
- **datasets-service no longer maps oral powder, granules and implant to `dose/unit`** (they were labelled "Unit
  (IU)" and exported `[IU]`, so "1 sachet of Movicol" saved as "1 IU"): it maps them to null, shipping alongside this
  release (F1). Mapping a sachet to `dose/sachet` and a patch to `dose/patch` there comes after the re-pins.
- No stored event changes: capsules stored as `dose/tablet` stay; a patch written before 4.108.0 stays
  `dose/application`, and a `dose/unit` on an oral powder or granules from before the datasets-service 1.7.1 fix is
  not IU (MEDICATION.md § The regimen). Not migrated.

## [4.107.0] - 2026-12-30

Contract (minor): additive. A height printed in cm is rescaled onto `length/m` (DM-3), the first `number.rescale`
entry on a `scaled-quantity` item, with the loader rule relaxed to allow it, and the UCUM reading extended to the
metre. No new eventType, option, stream, schema or FHIR rule; no change to an existing entry, factor or code.
B-2026-11-19-2 (DM-3, C-25); decisions perki 2026-12-30 (D1 ship, D2 no inches, D3 km deferred, D4 miles deferred, D5
doc fix), after a Fable design review whose fixes are folded in. Fable-reviewed (ship after fixes, applied).

### Added
- **`body-height` `number.rescale: [{ from: cm, to: length/m, factor: 0.01 }]`:** a print of `175 cm` is stored as
  `1.75` on `length/m` with `clientData.hdsRescaledFrom: { value: 175, unit: cm }` (decimal shift, never a float
  product). A FHIR `175 cm` already landed as `1.75` through the block's factor and still does, with no key: two
  valid paths to one stored value (PROVENANCE.md § `hdsRescaledFrom`). Manual entry stays in m (forms do not rescale).
- **`body-height` `number.plausible`**, authored on m, 0.22 – 2.72034 (Shitara 2021, birth length 22 cm of a 293 g
  survivor; Wadlow, 8 ft 11.1 in measured 27 June 1940, Guinness World Records, converted exactly), ft 0.7217 – 8.925
  derived. Both misreads of the cm entry are caught (`[PLAUS-ITEMS-10]`).
- **`body-height` `unitConversions.factors`:** `length/m` → `length/ft` × 3.280839895013123 (1 ft = 0.3048 m, exact,
  the `conversions/length.yaml` figure), so the ft envelope derives.
- **Test vectors** (`test-vectors/rescale.json`): shifts `175` and `172.5` by −2; readings `cm` = `10*-2.m`, `cm` ≠
  `mm`, `m` ≠ `min`, `cm` ≠ `[in_i]`; reader checks and printed lines on `body-height` (a print in `m` stored as
  printed with no key, a print in `cm` rescaled).

### Changed
- **UCUM reading (`ucumUnitKey`) reads the metre `m`** with a prefix (`cm` is `10^-2 m/`, `km` `10^3 m/`); `min` and
  `[in_i]` stay as written. Only body-height and the walking distance carry length units; no `distinctUnits` collision.
- **`checkRescale` accepts a `scaled-quantity` item** and checks every entry against the unit each option **stores**:
  a `quantity` unit as read; a `scaled-quantity` `{ unit, factor }` as the rendered unit's reading shifted by k when
  factor is 10^k (`cm` × 100 stores `10^0 m`). An option whose factor is not a power of ten (`length/ft`, `[in_i]` ×
  12) has no stored reading, so a rescale into it is refused; a `from` that reads as a stored unit (`m` on
  body-height) is refused. `[RESCALE-SCHEMA-3]` pins 26 items, 28 entries; `[RESCALE-SCHEMA-4]` allows a length on
  body-height; `[RESCALE-REJ-7]`, `[RESCALE-REJ-SQ-*]` cover the scaled-quantity rule.

### Considered and rejected
- **D1-E, a reader that treats a scaled-quantity item's rendered unit as its stored scale** (store `175` on
  `length/m` because the block renders `cm`): rejected. The rendered unit is a FHIR rendering, not a stored unit, and
  a print matched against it is a hundredfold error. A writer matches a print against the unit each option stores.
- **A `length/cm` option** (D1-B): two eventTypes on one UCUM unit would need a shared-unit FHIR rule and would split
  height over three eventTypes. Not added.

### Not added
- **Inches** (D2): no print seen (US prints are `5' 7"`, a compound), and `[in_i]` → ft is × 1/12, never a power of
  ten. A FHIR `[in_i]` still lands on `length/ft`.
- **Walking distance in km or miles** (D3, D4): deferred until a writer and a print or a source exist.

### Documentation
- BLOOD-CHEMISTRY.md § Units (the rule on a scaled-quantity item, the body-height entry) and § Plausible range (the
  body-height row, the anchor and bound choices, the misread row); PROVENANCE.md § `hdsRescaledFrom` (the two paths
  on a scaled-quantity item); FHIR-MAPPING.md § Import, Values (the metre in the UCUM reading); AGENTS.md § 2.
- **PHYSICAL-ACTIVITY.md (D5, C-25):** "one length unit, per the equivalent-twin rule" was a misapplied reason (km
  is 1000 × m, not a twin): one stored unit, `length/m`, so daily totals add up; `km` stays refused until a writer and
  evidence exist.

### Release order
- **hds-lib 2.148.0 (the metre in `ucumUnitKey`) and 2.148.1 (`[RSC-V4]` matches the unit an option stores) are on
  main before this pack is deployed** (both released): its CI runs the live vectors, and the new `cm` = `10*-2.m`
  reading and body-height cases fail against a reading without the metre. Then hds-fhir-js (`ucumPowerKey` / `sameUcum` read `m`), and reader-core last (drops the D28 refusal for
  listed entries).
- hds-forms-js keeps its own entry-warning ranges (`schema/plausibility.ts`: 0.25 – 2.6 m, adult 1.2 – 2.6 m; ft
  0.8 – 8.5): narrower than the envelope, and they win at entry in the forms, which do not read `number.plausible`.

## [4.106.0] - 2026-12-30

Contract (minor): the scope of the `finding` root, decided by perki on 2026-12-30 (plan `XX-finding-root-scope-later`,
site-agents#91). No key, stream, schema property or code changes; what writers may store under `finding` widens, so it is a
contract change, not a patch. Fable-reviewed (ship after fixes, applied: the exclusion of facts other items record, the
no-duration reading, the genetics and family-history wording).

### Changed
- **`finding/coded-v1` and `finding-coded` scope**, bounded by exclusion: what a clinician, an examination, surgery or
  imaging established, or a health-related status (uses intrauterine contraception), that is not a diagnosis
  (`condition`), a reported symptom (`symptom`), a measured value or its abnormality (`body`), a genetic result
  (`genetics`) nor a fact another item already records (lifestyle, fertility, profile, function, allergy: Smoker is
  `lifestyle-tobacco-smoking`, never a finding). Was: found at surgery or on imaging. Not the whole SNOMED CT clinical
  finding hierarchy, which holds disorders and symptoms too. The item description changes in en and fr, and in the de,
  es, it and pt-BR drafts.
- **`FINDING.md` rewritten**: the precedence table and rule, the seed rule (`/finding` never seeds a concept equal to an
  item's option), the lab-abnormality, examination, genetics and family-history cases, and which layer answers "what
  contraception have you used" (the finding; the procedure dates the act). `CONDITION.md`'s row and a `LIFESTYLE.md`
  line follow.

### Added
- **`finding-coded.duration`**: optional, `canBeNull: true`, 50 years as a UI hint. No duration key: held at
  `event.time`, span not stated (a point finding; a recalled status with no end, neither ended nor ongoing). A status
  over a known span carries one, null while still held. Tense is time and duration, never the code. hds-forms-js writes
  no key for an untouched optional duration, so a finding entered in a form stays a point finding.

## [4.105.0] - 2026-12-29

Contract (minor): additive. `number.plausible` envelopes on the thirteen items that carry a `number.rescale` list
without one (4.101.0 Follow-ups); twenty-seven items carry it. New published advisory data, as in 4.97.0 and 4.99.0;
no change to an existing key, stream, schema, eventType, option, factor, rescale entry or code. B-2026-11-19-2.
Fable-reviewed (ship after fixes, applied: direct bilirubin and aldosterone minima from lower documented limits, Okubo 2016 read in full, calcium and magnesium maxima still abstract-only and marked so; vitamin C kept at 78 mM, perki 2026-12-29).

### Added
- **Envelopes** (anchor, as authored; the other unit derived), each bound read in its source document (the minimum the
  lowest limit it states, the maximum the highest value found in a cited source):
  - calcium mg/dL 0.8 – 32.3 (NHANES 2017-2018 Cobas c501 LoD; Sim 2008, calcium chloride infusion, abstract)
  - phosphate mg/dL 0.3 – 74.7 (NHANES 2017-2018 LoD; Helikson 1997, phosphate enemas, abstract)
  - magnesium mmol/L 0.008228 – 22.5 (FDA K162399 LoD 0.02 mg/dL × 0.4114; Ali 2003, 45 mEq/L, abstract)
  - zinc μg/dL 2.9 – 4184 (NHANES CUSEZN_G LLOD; Brocks 1977, IV zinc sulphate)
  - copper μg/dL 2.5 – 874 (NHANES CUSEZN_G LLOD; Carvalho 2021, copper sulphate ingestion)
  - vitamin A μg/dL 1 – 435 (NHANES 2005-2006 retinol linear range; Sammartano 2023, serum retinol)
  - vitamin C μmol/L 1.7034 – 78000 (NHANES 2017-2018 LoD 0.03 mg/dL × 56.78; Stephenson 2013, 78 mM IV ascorbate)
  - uric acid mg/dL 0.2 – 55.2 (NHANES 2017-2018 LoD; Kim 2017, spontaneous tumour lysis)
  - total bilirubin mg/dL 0.1 – 89 (NHANES 2017-2018 LoD; Peralta-Zagal 1990, abstract, no DOI)
  - direct bilirubin mg/dL 0.01 – 62.49 (FDA K080435 lowest detectable limit, so "1 µmol/L" stays inside; Garegrat
    2021, neonate)
  - free T3 pmol/L 0.4 – 330 (FDA K963127 lower detection limit; Khan 2018, ≃330 by dilution)
  - free testosterone pg/mL 0.0519 – 810.5 (FDA K181017 LoD; Adhikari 2022, method not stated)
  - aldosterone ng/dL 0.5 – 901 (LC-MS/MS LoD 5 pg/mL, Lin 2021; Okubo 2016, Table 1, peripheral)

### Not caught
- **An envelope catches a rescale misread only where it leaves the possible range**, and is never narrowed to do so.
  For a typical value, neither misread (the rescale missed, or a figure in the item's unit read as the printed unit)
  is caught on 6 of the 15 entries: phosphate, magnesium, vitamin C and direct bilirubin `mg/L`, zinc `ug/L`, and
  aldosterone `pg/mL`. One direction is caught on calcium and total bilirubin, and on uric acid, copper `ug/L` and
  free testosterone above a threshold; both on zinc, copper and vitamin A `mg/L` and on free T3 `pg/dL`. Where one is
  not, the rescale rests on the unit check and her eye (BLOOD-CHEMISTRY.md § Plausible range).

### Documentation
- BLOOD-CHEMISTRY.md § Plausible range: thirteen rows, the anchor choices (magnesium, vitamin C, aldosterone), the low
  minima (direct bilirubin, aldosterone), the caveats (iatrogenic maxima, abstract-only values, free T3 by dilution),
  the cross-checks and a misread table. Tests: `[PLAUS-ITEMS-*]` cover the thirteen, `[PLAUS-ITEMS-8]` the
  cross-checks, `[PLAUS-ITEMS-9]` direct under total bilirubin, `[PLAUS-RESCALE-*]` each rescale entry against both
  misreads.

## [4.104.0] - 2026-12-28

Contract (minor): an additive item field and a writer rule. B-2026-12-28-4; decisions perki 2026-12-28 (keep aside
for now, the pregnancy hCG forms guarded, results stored before left in place); design by a Fable subagent,
Fable-reviewed (ship after fixes, all folded in: a guarded code is refused in `alsoEmit`, on an item that owns no
LOINC code and on a deprecated item; guard codes in the check-digit test).

### Added
- **`references.loincGuard`** on an item whose stream (or an ancestor) is `consentOptIn`: codes of the same analyte
  the item does not store. Owned by no item, never exported, never an import key nor a theme code, one guard per
  code (loader, `checkFhirImportKeys`, `[LABC-LOINC-1g]`). `body-blood-serum-hcg` guards intact hCG `30243-0`, free
  beta `19180-9` and the presence assays `2118-8`, `2110-5`, `2116-2`, `80385-8` (LOINC 2.83, checked in loinc-db);
  not the tumour marker `53959-3`.

### Changed
- **BLOOD-CHEMISTRY.md § Results with no item of their own, new rule "An opt-in item keeps its results behind its
  opt-in":** the interim and the result with no figure of an opt-in item, and a result under a guarded code, are kept
  aside and reported, never written to a coded stream (residual or theme). Replaces the 4.103.0 sentence on
  `consentOptIn`, which covered figure-less results only. Results stored before stay where they are. § Serum hCG,
  § Which coded stream and the `labResultThemes.yaml` header follow.

### Writers (follow this release)
- hds-lib 2.147.0 (`opt-in-on-coded-stream`, `codedStreamFor` refuses), hds-fhir-js 0.49.0 import (refuses an opt-in
  interim, figure-less or guarded result into a coded item), hds-mcp-js 0.32.2 `get_lab_result_stream` (keep aside).
  Until they ship, a writer reading only `references.loinc` / `loincMethod` routes a guarded code to the residual
  coded stream as before.

## [4.103.0] - 2026-12-28

Contract (minor): writer rules in BLOOD-CHEMISTRY.md, no item, stream, eventType or schema change. A result with no
figure of an owned analyte, coded with the HDS item coding, is a new content shape (no LOINC, so no US Core or IPS lab
profile on export). B-2026-12-26-1; decisions perki 2026-12-28; Fable-reviewed (ship after fixes, all folded in).

### Changed
- **§ Results with no item of their own, "Never an analyte an item owns":** a second exception, **a result with no
  figure** (`valueText` without `value` on a quantitative assay: `< LOQ`, `indétectable`): it stays coded for good,
  on the specimen's residual stream (never a theme stream), coded with the item's code for the property the printed
  unit states (the reference range's unit counts as printed), or, when the item stores two or more property codes and
  no unit is printed, with the HDS item coding (`https://hds.ngo/fhir/CodeSystem/item`, the item key), never one of
  the property codes. When the item's stream is `consentOptIn` the result is kept aside and reported, never written
  to the residual stream. A qualitative assay with its own LOINC is not this exception. § A censored value, § Which
  coded stream and the `labResultThemes.yaml` header point to it.
- **§ Moving a result to its item: every result with a `value` moves** (until 4.102.0 a `value` with a `valueText`
  stayed coded); the `valueText` goes to `description`. hds-lib already warned `owned-by-item` on such results.

### Writers
- hds-lib 2.146.0 `checkLabResultCoded` follows (no `owned-by-item` on a figure-less result, the item coding counted
  as its code). The hds-mcp-js routing guidance (`routeLabResults`) still states the old rule: to follow.
  hds-fhir-js `labResultFromFhir` does not yet keep aside a figure-less result of a `consentOptIn` item: to follow.
- **Item keys:** from 4.103.0 the key of an item that stores two or more property codes is never renamed (stored
  figure-less results may carry it in their item coding).

## [4.102.0] - 2026-12-28

Contract (minor): validation tightening. The Pryv mirror (`eventTypes-legacy.json`) is refreshed to pryv/data-types
**1.6.3** (B-2026-12-23-1, `minimum: 0` part): a writer may no longer emit what 4.101.1 accepted (a negative value on
seven types), the counterpart of 4.83.0's loosening. No key, stream, item, option or HDS eventType changes, and no
stored value on ch1 or us1 breaks it. Fable-reviewed.

### Changed
- **`minimum: 0` on the seven Pryv concentration types:** `concentration/mmol-l`, `iu-l`, `g-dl`, `g-l`, `mg-l`, `ug-l`
  and `mg-dl`. Pryv ruled this upstream at HDS's request; until now only HDS's own concentration types had the bound.
  A negative concentration on these types no longer validates against the published schema. Nothing else differs
  (types, extras, classes and sets deep-compared; `version` 1.6.2 → 1.6.3).
- **Consumer effect on the next pack fetch** (no consumer release needed): `pack.eventTypes` publishes the bound, which
  hds-reader-core reads (`pack-index.ts` `boundsOf` / `inBounds`): on these seven types a negative printed value is
  now set aside as `implausible-value` instead of becoming a candidate (`lab-report.ts`), and a reference range with
  a negative limit keeps its text only (`boundedRange`). This matches HDS's own concentration types.
- **Stored data:** a count over all `concentration/*` on 2026-12-23 found no negative value on ch1 or us1, and one
  negative `concentration/ug-l` of 8536 on demo (test data, not migrated). Cores validate on create and update, so that
  one demo event would be refused on a later update.
- **Provenance:** `https://pryv.github.io/event-types/flat.json`, fetched 2026-12-28 ~09:09Z: sha256
  `597e81efdbb88c5a2e9e7f14dcb74bb2e101a494fd71998ee80d3f0e37240b7a`, 185668 bytes, etag `"6b321f11-2d544"`,
  last-modified Mon, 28 Dec 2026 08:34:25 GMT; byte-faithful copy, re-fetched and re-compared before the commit;
  `https://api.pryv.com/event-types/flat.json` answers 301 to it (same sha256). Upstream anchor: pryv/data-types `publish/transfer-free`
  `09e39b3` (master `6bc1048`). open-pryv.io vendors it from 2.0.0-rc.114 (`8409b1cd0`); a running core downloads the live
  catalogue.

## [4.101.1] - 2026-12-24

Text only (patch). The float example in BLOOD-CHEMISTRY.md § Units and in the description of `test-vectors/rescale.json` read "4.35 × 0.1 is 0.43499999999999994"; in JavaScript 4.35 × 0.1 is 0.435 (the error is 4.35 / 10). Now "1.15 × 100 is 114.99999999999999", which is true. No vector case, item or schema changes (`test-vectors/rescale.json` changes in its description only). Found by the hds-lib 2.144.0 vector tests.

## [4.101.0] - 2026-12-24

Contract (minor): additive. A new documented `clientData` key with its schema (`hdsRescaledFrom`), the first
`number.rescale` lists (27 entries on 25 existing items), the key added to the closed `proposal.clientData` of
`message/hds-conversation-v1` (not to the superseded `message/hds-reader-v1`), a new published file of shared test
vectors, and the 4.100.0 loader gate on `number.rescale` removed. No item key, stream, item eventType or unit option,
conversion factor or exported code changes; what changes is a new `clientData` key and the `message/hds-conversation-v1`
schema (one optional property in a closed object). **Release order:** no contact writes the key before the cores carry
this pack and hds-lib, hds-forms-js and hds-webapp (and embedders of hds-forms-js) read it, nor a professional's
hand-over app on an `add` before her apps apply it; an app before 4.101.0 ignores the key, so it would confirm a
rescaled proposal and write it without the key (CONVERSATION.md § A value rescaled by its item). D28 round 2, B-2026-11-19-2 (A-9,
A-10); decisions Q1-Q4 (perki, 2026-12-24); proposal rev. 2 reviewed by a Fable subagent (sound, ship after fixes,
every factor checked: F1-F12 folded in).

### Added
- **`clientData.hdsRescaledFrom`** `{ value, unit }`, closed, both required (`json-schemas/hds-rescaled-from.json`,
  `rescaledFromSchema()` in `src/schemas/clientDataKeys.js`, portable subset): the figure (dot decimal) and the UCUM unit
  as printed of a value rescaled by its item's `number.rescale`; with `hdsComparator`, the printed limit. No factor, no
  version field. Invariant: `content` is `value` with its decimal point moved by the entry's k, on the digits
  (`Number(shiftDecimal(String(value), k)) === content`), never a float product; **`content` wins**, and a reader MUST
  check the key (an entry whose `from` reads as `unit` and whose `to` is the event type, and the invariant) before it
  shows "printed …", ignoring it otherwise. `unit` is the UCUM code of the unit as printed (`ng/L` stays `ng/L` on an
  entry written `pg/mL`); the entry only fixes spellings (`µg` is `ug`); readers compare by reading. Stale
  key: any writer that changes `type`, `content` or `streamIds` writes `hdsRescaledFrom: null` (a curation, an applied
  correction, her `correct` on the stored scale), except a correction typed in the printed unit, which rewrites it;
  "Restore my value" writes that version's key back; nulling it is not counted in `hdsCuration.changed`. Not rendered
  to FHIR.
- **`number.rescale` lists** (D28; every `(item, from, to, factor)` pinned by `[RESCALE-SCHEMA-3]`), under the evidence
  rule (a unit only where a report was seen printing it):
  - A-9, hormones: 17-OH progesterone, androstenedione, total T3 `ng/mL` → ng/dL × 100; cortisol `ng/mL` → µg/dL ×
    0.1; free T4, aldosterone `pg/mL` → ng/dL × 0.1; free T3 `pg/dL` → pg/mL × 0.01; free testosterone `ng/dL` →
    pg/mL × 10. Not added: free T3 `ng/dL` and free testosterone `pg/dL` (no report seen).
  - A-10, French conventional units: total, HDL, LDL cholesterol and triglycerides `g/L` → mg/dL × 100; creatinine,
    calcium, phosphate (phosphorus mass only), magnesium, vitamin C `mg/L` → mg/dL × 0.1; zinc and copper `mg/L` →
    µg/dL × 100 and `ug/L` → µg/dL × 0.1; vitamin A `mg/L` → µg/dL × 100.
  - The same convention outside A-10's list (Q4 b): fasting and untimed glucose `g/L` → mg/dL × 100; uric acid, total
    and direct bilirubin `mg/L` → mg/dL × 0.1.
  - None on a urea or urea-nitrogen item (`[RESCALE-SCHEMA-4]`, A-1): a rescale never changes the item.
- **`message/hds-conversation-v1`**: `proposed-value.proposal.clientData.hdsRescaledFrom` (the key's shape inlined, a
  test pins it to the schema). `message/hds-reader-v1` is unchanged.
- **`test-vectors/rescale.json`** (`src/rescaleVectors.js`): shared cases for hds-lib's `shiftDecimal` and
  `ucumUnitKey`, the reader's check of a stored key, and printed lines with the event stored (limits shifted, a range in
  a third unit as text only, a comparator, a unit the item offers stored as printed with no key). Checked against a
  reference implementation and the loaded items (`[RSV-*]`).

### Changed
- **The loader gate is gone**: `checkRescaleGate` and `RESCALE_PROVENANCE_KEY` removed (`src/items.js`), now that the
  key is defined. `checkRescale` keys the "listed once" rule on the parsed reading (`fhir.ucumUnitKey`), not the
  string: `ng/mL` with `ug/L`, or `g/L` with `g/l`, on one item is refused (`[RESCALE-REJ-5b]`).
- **Fixed: calcium and magnesium devNotes** said a value printed in mEq/L "is halved for the mmol/L option", which
  contradicts store-as-printed; they now say it goes to `lab-result/coded-v1`, as printed, never halved (as
  BLOOD-CHEMISTRY.md says for urine calcium). F12 named calcium; magnesium carried the same sentence.

### Documentation
- PROVENANCE.md: index row and § `clientData.hdsRescaledFrom` (shape, invariant, reader check, spelling, limits and
  comparator, stale key, Restore my value, a contact's `add`, writers, display); "No printed value here" rewritten;
  § `hdsCuration` (a curator nulls the key; Restore my value writes the version's key).
- BLOOD-CHEMISTRY.md: § Units row lists the items and units; § printed reference range (limits shifted on the printed
  digits, `text` as printed, a third unit `text` only); § `hdsComparator` (a rescaled limit); § Not keys.
- CONVERSATION.md: § A value rescaled by its item (what it carries, plausibility against `number.plausible` →
  `implausible-value`, her `correct` typed in the printed unit (Q3 a), the hand-over (Q2 a), release order); the
  proposed-value row; R8 row (`proposal.clientData.hdsRescaledFrom`: ignored before 4.101.0, hence the release order;
  not confirmable on a later app that does not implement the rescale); R9 (the confirmability check);
  § Writing a value (the key list); § `correct`; § A value handed over; a writer MUST row.
- CORRECTIONS.md § A value a contact checked (4.64.0): `hdsRescaledFrom` in the `add` table (Q2 a: beside
  `hdsExtraction`, never on a value handed over corrected), copied on apply under the check, a writer MUST row. The
  event `clientData` of an `add` is not schema-closed, so no schema changes there.
- AGENTS.md §2 aligned. Tests: `[RESCALE-SCHEMA-3]` (the pinned table, replacing "no item uses it yet"),
  `[RESCALE-SCHEMA-4]`, `[RESCALE-REJ-5b]`, `[RSF-*]`, `[RSV-*]`; `[CNV-SHAPE-4]` loosened (conversation-v1's proposal is
  reader-v1's plus the key); `[RDR-KEY-6]` and `[RDR-KEY-7]` count the new example and published schema.

### Follow-ups (not in this release)
- **hds-lib:** ship `ucumUnitKey` (the importer's reading) and `shiftDecimal`, run against `test-vectors/rescale.json`;
  the R9 check of a proposal with the key; a display form for a UCUM code that is not an item option ("printed 1.85
  g/L"), stated as coming from `hdsRescaledFrom`; the key in its conversation writer's copied list.
- **hds-reader-engine:** apply the lists, check the shifted value against `number.plausible` (`implausible-value`),
  emit the key, and stop returning `unit-not-offered` on these rows; only after the apps (release order).
- **hds-forms-js:** the correction screen of a rescaled proposal takes the printed unit (Q3 a) and rewrites the key.
- **hds-webapp:** the "printed …" display, with the reader check.
- **hds-mcp-js:** the import guide documents the key; `update_event` writes `hdsRescaledFrom: null` on a change of
  type, content or item.
- **Every curator and edit-form writer** (not only hds-mcp-js): a change of type, content or item writes
  `hdsRescaledFrom: null`; "Restore my value" writes the restored version's key back (or `null`).
- **Her app's apply of a checked `add`** (hds-lib / webapp, CORRECTIONS.md § Applying a checked `add`): copies the key
  under the check, drops it when the check fails.
- **The professional's hand-over writer:** puts the proposal's key on the `add` of a value handed over as proposed,
  only after her apps apply it (release order); none on `handed-over-corrected`.
- **Open: a professional's correction typed in the printed unit** has no Q3 a path yet: a value handed over corrected
  carries no key.
- **Open: `number.plausible` envelopes** for the 13 rescaled items without one (calcium, phosphate, magnesium, zinc,
  copper, vitamins A and C, uric acid, total and direct bilirubin, free T3, free testosterone, aldosterone): until then
  a shifted value there is not checked against an envelope.
- **hds-fhir-js:** an import may apply an item's list, shifting the decimal text of the delivered value.
- **hds-reader-kb:** per-item unit spellings (µg/L as `ug/L`, mcg never), and phosphorus-only routing to
  `body-blood-serum-phosphate`.
- **Item schema:** no consumer may validate against a bundled `item.json` older than 4.100.0, which would refuse
  `number.rescale`.
- **B-2026-11-19-2:** close A-9 and A-10; move C-25 (km, mi) to the DM-3 session (`ucumUnitKey` does not read metres,
  and miles are never a power of ten).

## [4.100.0] - 2026-12-24

Contract (minor): additive. A third unit on an existing item (mmol/L on hemoglobin, appended, the first option
unchanged); a new optional item field `number.rescale` (schema and loader only, no item uses it); LOINC codes added to
`references.loinc` of three items that already exported them; a loader check that holds the two together. No key,
stream, eventType, option value, factor or exported code changes; four existing options gain `loinc` (kg and lb on
`body-weight`, m and ft on `body-height`). **One consumer-visible shape change:** hemoglobin's `fhir.code` moves from
a static coding to `from: eventType` codings, so `fhir.code.code` is now undefined on that item (read
`fhir.code.codings[<eventType>]`). Decisions DM-4, DM-7 and D28 (perki). Reviewed by a Fable subagent (ship after
fixes, applied: the right rescale factor checked against the exported units, factor enum, the loader gate, the
decimal-shift writer rule, the contract wording, the not-convertible reason, this header).

### Added
- **Hemoglobin in mmol/L** (`body-blood-cbc-hemoglobin`, DM-4): option 3 `concentration/mmol-l` ("mmol/L"), LOINC
  `59260-0` "Hemoglobin [Moles/volume] in Blood" (ACTIVE, property SCnc, system Bld, verified in loinc-db, LOINC 2.83,
  2026-12-24), stored as printed. `references.loinc` is now `718-7`, `59260-0`; `fhir.code` moves to `from: eventType`
  (g/dL and g/L keep `718-7`), `fhir.value.units` exports `mmol/L`. `unitConversions.notConvertible`: g/dL ↔ mmol/L and
  g/L ↔ mmol/L: LOINC `59260-0` does not state the basis (monomer or tetramer, a fourfold difference) and a report
  rarely does, so no single factor is safe to publish. es / it / pt-BR / de drafts of the option label.
- **`number.rescale`** (D28): the allow-list of exact power-of-ten rescales of a printed unit into one of the item's
  units, `[{ from: <printed UCUM unit>, to: <one of the item's eventTypes>, factor: 10^k }]`, in the published item
  schema (`json-schemas/item.json`; `factor` an `enum` of 10^-9 … 10^9 without 1; `from` is a UCUM code, unlike
  `unitConversions`, where it is an eventType). The loader (`checkRescale`) takes it on a `number` item exported as a
  `quantity` only, and refuses a `to` that is not one of the item's eventTypes, a factor outside the enum (so ×60 time
  conversions never qualify), a `from` that is not a UCUM code (printable ASCII, no space) or is listed twice, units
  that do not read as 10^n of one dimension (`fhir.ucumUnitKey`), a `from` that reads as a unit the item exports
  (`g/l`, `mg/mL` read as `g/L`: stored on its own option), and **a wrong factor**: it must be 10^(n_from − n_to)
  against `fhir.value.units[to]` (dg/L → g/L is 0.1, never 10). **Gated:** the loader refuses any item that declares
  it (`checkRescaleGate`) until the as-printed provenance key is defined. **No item declares it.** Writer rule
  (BLOOD-CHEMISTRY.md § Units): a rescale shifts the decimal point of the printed figure, never a float multiplication.
- **The LOINC contract, checked** (`checkFhirLoincListed`): every LOINC code of an item's `fhir.code` (static, or the
  codings of `from: eventType` / `from: enum`) is listed in its `references.loinc`; `alsoEmit`, component and split
  codes are outside it. Exempt: a `fixed-coded` block (the shared question codes `75325-1` Symptom, 100 symptom items,
  and `73985-4` Exercise activity, 20 activity items: never import keys, the item is named by its value coding) and
  every deprecated item, of which `[LOINC-CT-3]` holds that some active item lists each code it exports
  (`fertility-hormone-lh`: `15079-7`, listed by `body-urine-hormones-lh`).

### Changed
- **`references.loinc` brought in line with the exported code** (flagged by the new check; each verified ACTIVE in
  loinc-db, LOINC 2.83, 2026-12-24): `body-weight` `29463-7` (both options, kg and lb, state it), `body-height`
  `8302-2` (m and ft) and `lifestyle-tobacco-smoking` `72166-2`. Their exports do not change; the items now own these
  codes for search and coded-result ownership.

### Not added
- **µkat/L** (DM-7): no enzyme item offers a catalytic unit in µkat/L. Added when a real report shows it; meanwhile such
  a value goes to `lab-result/coded-v1` as printed.

### Documentation
- BLOOD-CHEMISTRY.md § Units: rows for hemoglobin in mmol/L, µkat/L (not added) and the store-as-printed rule with its
  one exception, the item's `number.rescale` allow-list (never per unit globally: urea printed in g/L rescaled to mg/dL
  would land on BUN, another analyte; ×60 and drinks → grams never qualify). "Never rescaled" on coded counts and § Not
  keys aligned with it. § Codes: the LOINC contract (`fhir.code` / `fhir.value.units` are the export contract,
  `references.loinc` the search and ownership list that lists every LOINC code of `fhir.code`). AGENTS.md §2 and the
  LOINC paragraph, PROVENANCE.md "No printed value here" aligned: the printed value and unit of a rescaled value get
  their own key, defined before the first item declares `number.rescale`, which the loader refuses until then.
- Tests: `[HB-MMOL-*]`, `[RESCALE-*]` (the gate in `[RESCALE-SCHEMA-3]`, a wrong factor in `[RESCALE-REJ-3b]`),
  `[LOINC-CT-*]` (`tests/rescaleLoincContract.test.js`); `[UCNV-VAR-1]` lists hemoglobin's third unit, `[UCNV-FAC-9]`
  skips its not-convertible pairs.

### Follow-up (not in this release)
- hds-reader-kb: the hemoglobin aliases (`entries/alias/alias.fr.hemoglobine.yaml`, `alias.en.hemoglobin.yaml`) map to
  `718-7` only; reading hemoglobin in mmol/L needs `59260-0` added there.
- hds-fhir-js: `src/mappings/lab.ts` is generated from pack 4.96.0 and still holds hemoglobin's static `718-7` block
  with two units; regenerating it from this pack is what exports and imports hemoglobin in mmol/L.
- **Open: the as-printed provenance key** of a rescaled value, to be defined in PROVENANCE.md and
  `src/schemas/clientDataKeys.js` before the loader gate is lifted. Proposal only, not decided: `clientData.hdsAsPrinted:
  { value, unit }` (not `hdsPrinted…`, which would collide with `hdsPrintedIn`).
- **Open: `hdsRefRange` limits and `hdsComparator` on a rescaled value** (are the printed limits rescaled with the
  value, and kept as printed where?): to settle with the provenance key.

## [4.99.0] - 2026-12-23

Contract (minor): additive. `number.plausible` envelopes on two more existing items (`body-blood-serum-dhea-s`,
`body-blood-serum-free-t4`); fourteen items carry it. New published advisory data, as in 4.97.0; no change to an
existing key, stream, schema, eventType, option, factor or code. site-agents#94, the two maxima deferred in 4.97.0, now
quoted from the full texts by PRH. Reviewed by a Fable subagent (approve with changes, applied: K181233 document named,
LoD wording, PRH-quoted maximum marked, Varma cross-check dropped, release wording).

### Added
- **DHEA-S envelope** (`body-blood-serum-dhea-s`): authored on μg/dL, 0.22 (CDC Method 1036, Table 12 LOD) – 4060
  (Babaya N et al., J Endocr Soc 2021;5(11):bvab143, PMC8423427, Table 1, plasma or serum, oncocytic adrenocortical
  carcinoma; checked against the PMC full text). μmol/L derived 0.00597 – 110.2. The 1007 µg/dL first offered
  (Endocrine Abstracts 2022;85:P51) is not used.
- **Free T4 envelope** (`body-blood-serum-free-t4`): authored on ng/dL, 0.04 (FDA 510(k) K181233, Elecsys FT4 III,
  510(k) Summary, Table 1: LoD 0.04 ng/dL, 0.5 pmol/L as printed; the decision summary's 0.05 ng/dL, highest of 3
  lots, is not taken) – 14.42 (Jung Y et al., Korean J Med 2015;88(3):313-317, PDF p. 2, massive levothyroxine
  intoxication; immunoassay, dilution not stated). The maximum is the one bound not checked by us: quoted from the full
  text by PRH on site-agents#94 (full text not readable by us; cross-checked against Ito 2020). pmol/L derived
  0.5148 – 185.6. Cross-check: Ito Y et al., Thyroid Res 2020;13:4, PMC7193347, 160.0 pmol/L by ultrafiltration
  LC-MS/MS, inside.

### Documentation
- BLOOD-CHEMISTRY.md § Plausible range: both rows in the table, their anchor and source notes (the free T4 minimum's
  rounding against K181233's 0.5 pmol/L, the ng/dL-as-pmol/L error the envelope cannot catch), removed from "Not
  covered". Tests: `[PLAUS-ITEMS-*]` cover both, `[PLAUS-ITEMS-7]` the Ito cross-check.

## [4.98.3] - 2026-12-23

Contract (patch): display data only, no key, schema, item or option change. Pryv mirror
(`eventTypes-legacy.json`) refreshed to pryv/data-types **1.6.2** (B-2026-12-23-1, typo part).

### Changed
- **`concentration/ug-l`**: description "Micrograms per liter" (was "Microrams per liter") and English name
  "Micrograms/liter" (was "Micorgrams/liter"); symbol `µg/L` and schema unchanged. Nothing else differs (types, extras,
  classes and sets deep-compared).
- **Provenance:** `https://pryv.github.io/event-types/flat.json` (`https://api.pryv.com/event-types/flat.json`
  redirects to it), fetched 2026-12-23 ~17:30Z: sha256 `4fdfdd43808880e47c241fc221b0a03b19248e733cb888b109f42e1604f74574`,
  185528 bytes, etag `"6b2bfb31-2d4b8"`, last-modified Wed, 23 Dec 2026 16:47:45 GMT (pryv.github.io `7cfa6e82`). It
  matches no branch's `dist/flat.json`: `publish/transfer-free` (`316dbe7`) still holds 1.6.1, and `master`
  (`026d02d`, the 1.6.2 fix) carries the account-transfer fields the published catalogue leaves out.

## [4.98.2] - 2026-12-23

Contract (patch): texts only, no key, stream, eventType, option value or schema change. The last English-only item
labels, descriptions and option labels in `definitions/items` (B-2026-11-19-6, left after 4.98.1). Fable-reviewed.

### Changed
- **`body-vulva-mucus-stretch`** (deprecated): label "Cervical fluid stretch" (was "Cervical Fluid Stretch") / "Filance
  de la glaire cervicale"; fr description, as `body-vulva-wetness-wiping` has it; option labels No stretch / Short /
  Long → "Aucune filance" / "Courte" / "Longue".
- **`body-vulva-wetness-feeling`** (deprecated): label "Vulva wetness feeling" (was "Vulva Wetness feeling") /
  "Sensation d'humidité vulvaire"; fr description, as above; option labels Dry / Wet / Very wet → "Sèche" / "Humide" /
  "Très humide".
- **`body-vulva-wetness-wiping`** (deprecated): the same three option labels in fr.
- **`fertility-cycles-charted-count`** (deprecated): label "Number of charted cycles" (was "Nb of charted cycles") /
  "Nombre de cycles observés" (the stream's wording); description now says it is deprecated: "Deprecated. Total number
  of cycles charted up to this date; the charted cycles themselves now carry this." / "Obsolète. …".
- **Translations:** es, it, pt-BR and de drafts of every changed text (6 labels and descriptions, 9 option labels).

## [4.98.1] - 2026-12-23

Patch. Texts only: labels, descriptions and devNotes, no key, stream, eventType, option or schema change (audit pass 2,
B-2026-11-19-6 rows B-32 and C-36, the twin wording).

### Changed
- **Presence twins say what they are in words** (C-36, B-32): the 63 presence markers (`activity/plain`, hidden from
  pickers: 10 activities, 50 symptoms, 3 wellbeing) no longer name their graded twin's key in the description. Each
  description is now the twin's description (for activities, without its ", with intensity"), then "Without a
  severity, for sources that only note that the symptom occurred. When the severity is known, use the version with a
  severity." (activities: "No intensity level recorded, for sources that only note that the activity took place. When
  the intensity level is known, use the version with an intensity level."); en and fr ("utilisez …"), es / it /
  pt-BR / de drafts. The twin's key moved to a new `devNotes` ("Presence twin of `<key>` (same stream). Written only
  when the source gives no grade; hidden from pickers (deprecated), still written by presence-only sources."), so the
  site-agents#13 contract stays published.
- **29 presence markers had English-only texts** (plain-string label and description): they now carry `fr` and the four
  locale drafts; their label is the twin's (the two `wellbeing-mental-distress-*-presence` items keep the name without
  "severity"; six case fixes, "Sore Breasts" → "Sore breasts", "Hair Loss" → "Hair loss", …).
- **Deprecated items name their replacement by its label**: `fertility-hormone-lh` / `-pdg` ("Deprecated: an older
  version of LH (urine). Use LH (urine) instead."; the key and the unit history moved to their devNotes);
  `fertility-miscarriages-count` (English only before: label "Number of miscarriages" / "Nombre de fausses couches",
  description "Record each miscarriage as a pregnancy with its outcome instead", the migration rule in devNotes).
- **One wording for the free-text twins** (B-32): `medication-intake-basic` and `medication-prescription-basic` are
  "Medication intake (free-text)" / "Prise de médicament (texte libre)" and "Medication prescription (free-text)" /
  "Prescription de médicament (texte libre)", like allergy, procedure and treatment (were "… basic" / "(simple)");
  locale drafts updated.

### Documentation
- AGENTS.md: a deprecated item's description names the replacement by its label, the key goes in devNotes; the
  presence-marker wording. Test `tests/descriptionNoKeys.test.js` (`[DESCKEY-*]`): no en or fr item description names
  an item key; every presence twin names an existing twin on its stream in devNotes. `[MSOH-1]` updated.

## [4.98.0] - 2026-12-23

Contract (minor): additive. One new eventType, one item on one new stream, an optional `contrast` property on the two
procedure eventTypes, a `number.plausible` envelope on one more item, and a new per-item `clientData.hdsBasis`
vocabulary on `fertility-pregnancy`. No change to an existing key, stream, option, code owner or SMART grant (no new
`fhir` block, the scope lock is unchanged). site-agents#95 (conception date, contrast) and #94 (17-OH progesterone).
Design approved by the operator after a Fable review.

### Added
- **`pregnancy/conception-v1`**: an object with one optional `basis` (`ovulation-markers`, `ultrasound`,
  `assisted-reproduction`; absent = not stated; no `lmp` value), closed (`additionalProperties: false`). The
  estimated conception date is `event.time`.
- **`fertility-conception`** ("Estimated conception date" / "Date de conception estimée"), a `composite` with one
  nullable `basis` select, `repeatable: any`, on the new stream **`fertility-conceptions`** under
  `fertility-pregnancies`, beside `fertility-deliveries`. LOINC `33067-0` "Conception date" (ACTIVE in loinc-db, OB,
  Reported), owned by this item. No `fhir` block, as for `fertility-pregnancy` and `fertility-delivery`. Rules
  (devNotes): `time` at 12:00 UTC with `hdsTimePrecision` day / month / year / approx, no duration; MUST carry
  `clientData.related.<pregnancy eventId>: true` for each fetus event, an unlinked one is ignored; one per pregnancy,
  updated in place, no precedence between estimates; a pure LMP + 14 d conception is not stored; never written to
  `fertility-cycles-start` or `-ovulation`; a source's 33067-0 lands here, 11976-8 stays on the ovulation.
- **`fertility-pregnancy` dating** (devNotes): `clientData.hdsBasis` `'lmp'` (stated LMP, written explicitly, since
  clientData merges one level deep) or `'conception'` (time derived from the conception: − 14 d at day precision;
  at month / year / approx the anchor, precision and `hdsTimeText` copied); absent = not stated (existing events).
  The `correction/entry-v1` `hdsBasis` enum is not extended: a correction cannot set the pregnancy values.
- **`contrast`** on `procedure/basic` and `procedure/coded-v1`: `{ medium?, agent? }`, at least one
  (`minProperties: 1`), closed. `medium`: `oil-based` or `water-soluble`, as the source states it; `agent`: a coded
  medication pick with the allergy `allergen`'s strictness (`label.en` non-empty, `codes` minItems 1, each with
  `code`, `system`, `hdsId`) and the drug's informative fields (`ingredient`, `strength`, `doseForm`) optional. No
  form field: hds-forms-js 0.102.1+ hides it on the `procedure-coded` form (an older hds-forms-js shows it as a raw
  companion fieldset); not rendered to FHIR (future target `Procedure.usedCode`).
- **17-OH progesterone envelope** (`body-blood-serum-17-oh-progesterone`): authored on nmol/L, 0.012 (CDC Method
  1036, Table 12 LOD) – 4406 (O'Sullivan 2007, Arch Dis Child, Table 1 patient 22: a boy aged 13 days, salt-wasting
  CAH; specimen and assay not stated); ng/dL derived 0.3965 – 145700. Twelve items now carry `number.plausible`.
- **Translations:** es, it, pt-BR and de drafts of the conception item's texts.

### Not added
- No `ignore` entry for `contrast` in the two Procedure blocks: `ignore` lists composite fields only, and `contrast`
  is not one (the build refuses it), the same as `findings`.
- No `fhir` block on `fertility-conception`: it would make the leaf a SMART grant root, a consent decision of its own.

### Documentation
- MENSTRUAL-CYCLE.md: § Pregnancy dating. PROVENANCE.md: `hdsBasis` as a per-item vocabulary, the pregnancy's
  values, the correction limit; CORRECTIONS.md likewise. FAMILY.md: the conception row. TREATMENT-PROCEDURE.md:
  § Contrast (HSG example, SNOMED CT `418120006`, checked active in snomed-db). FHIR-MAPPING.md: `contrast` not
  rendered. BLOOD-CHEMISTRY.md: 17-OHP in the plausible table, its specimen caveat, removed from "Not covered".
  README and AGENTS.md: counts. Tests: `tests/conceptionContrast.test.js` (`[CNCT-*]`); `[PLAUS-ITEMS-*]` updated.

## [4.97.0] - 2026-12-23

Contract (minor): additive. A new optional field, `number.plausible`, in the closed `number` block of a `number` item,
declared in the published item schema; eleven items carry it. No change to an existing key, stream, eventType,
option, factor or code. site-agents#94: the physiologically possible values per unit, so a reader can flag a likely
unit or typing error for review. Reviewed by a Fable subagent: the design before the sources were requested, then the
implementation (approve with changes, applied: the lowest stated assay limit as the cortisol minimum, DHEA-S and free T4
deferred until their maxima are confirmed, `minProperties: 1`, "highest value found in a cited source").

### Added
- **`number.plausible`**: `{ <eventType>: { min, max, minSource, maxSource } }` as authored, on one anchor eventType
  with one citable source per bound. The loader derives every other eventType of the item through a direct
  `unitConversions` factor (either direction, no chains), rounds outward to 4 significant figures and sets
  `derivedFrom` (declared in the published schema, refused when authored). Advisory, inclusive, on the stored scale,
  for any age and any assay; never a write refusal, never a reference interval. Never empty (`minProperties: 1`).
  Loader checks: min < max, inside the eventType's schema bounds and the item's `min` / `max`, every eventType covered
  or none, both sources on an authored entry, no authored pair that has a factor.
- **Envelopes for ten analytes** (eleven items): total, HDL and LDL cholesterol, triglycerides, glucose (fasting and
  untimed, each authored), creatinine, cortisol (authored on nmol/L, 0.5 – 6275.9), total testosterone (ng/dL; nmol/L
  and ng/mL derived), androstenedione and total T3. Minima from NHANES laboratory manuals, CDC Method 1036 and FDA
  510(k) summaries (the lowest limit each states); maxima, the highest value found in a cited source, from case
  reports. Every value checked against its source document.

### Not added
- **17-OH progesterone: deferred.** Its documented maximum is an adult case; the envelope must hold at any age,
  neonates included.
- **DHEA-S and free T4: deferred.** Their maxima could not be confirmed in their documents; they ship in a patch once
  the value is confirmed from the source or by PRH on site-agents#94.
- **Reverse T3: out** (a series maximum is not an envelope). Capillary glucose: none.

### Documentation
- BLOOD-CHEMISTRY.md: § Plausible range (meaning, build rules, the ten analytes with their sources, what is not
  covered and why); "Deliberately absent" points to it. AGENTS.md: flag, never refuse. Tests:
  `tests/plausibleRange.test.js` (`[PLAUS-*]`).

## [4.96.0] - 2026-12-22

Contract (minor): additive. Five items on five new streams, no new eventType, no change to an existing key, stream,
option or code owner; the SMART scope lock gains the five streams under `Observation|laboratory`. site-agents#90: five
analytes printed on a reproductive-health clinic's laboratory panels. Each LOINC code checked in loinc-db (LOINC 2.83):
ACTIVE, not replaced, component, property and system read, owned by no item before; each SNOMED CT code checked active
in snomed-db (International Edition 20260201). Reviewed by a Fable subagent (approve with changes, applied: the omega
keys and labels say "total", the sdLDL French label, the µg/mL note on vitamin E).

### Added
- **`body-blood-serum-cholesterol-ldl-small-dense`** ("Small dense LDL cholesterol" / "Cholestérol des LDL petites et
  denses"), a sibling of `body-blood-serum-cholesterol-ldl` under `body-blood-serum`: mg/dL (`90364-1`) then mmol/L
  (`96959-2`), the cholesterol factor 0.02586. No SNOMED CT measurement concept exists.
- **`body-blood-serum-vitamin-e`** ("Vitamin E" / "Vitamine E"), the alpha-tocopherol assay: mg/L (`1823-4`) then
  μmol/L (`14590-4`), factor 2.322 (alpha-tocopherol, 430.72 g/mol); SNOMED CT `270991001` Serum vitamin E measurement.
- **`body-blood-histamine`** ("Histamine (whole blood)" / "Histamine (sang total)"), a leaf under `body-blood` like
  HbA1c: ng/mL on `concentration/ug-l` (`2415-8`) then nmol/L (`46436-2`), factor 8.997 (111.15 g/mol); SNOMED CT
  `28846007` Histamine measurement (none for whole blood). `46436-2` is class DRUG/TOX: owned by the item, a result
  coded with it no longer falls to `body-blood-drugs-coded` by the class rule.
- **`body-blood-rbc-fatty-acids-omega-3-total`**, **`body-blood-rbc-fatty-acids-omega-6-total`** ("Total omega-3 /
  omega-6 fatty acids (RBC)" / "Acides gras oméga-3 / oméga-6 totaux (globules rouges)") under `body-blood-rbc`: all
  the fatty acids of each family together, as a share of the red-cell membrane's total fatty acids, `ratio/proportion`
  0..1 shown in %. No LOINC code states either share in red cells, so they assert none and export the HDS item coding;
  no SNOMED CT concept. The Omega-3 Index (EPA + DHA) is a separate twin, not modelled yet.
- **Translations:** es, it, pt-BR and de drafts of the five items' texts.

### Not added
- **Iodine, 24-hour urine:** no item. A timed urine collection stays `lab-result/coded-v1`, and no eventType holds a
  mass per 24 hours. Stored on `body-urine-coded` as printed: `2492-7` (µg/24 h, UCUM `ug/(24.h)`) or `25449-0`
  (μmol/24 h, `umol/(24.h)`); no theme.
- The omega-6/omega-3 ratio (a printed index, kept coded) and the Omega-3 Index (EPA + DHA; no item yet).

### Documentation
- BLOOD-CHEMISTRY.md: § Round 3 (the five analytes, the iodine pointer and its codes), the stream tree, four items owning
  DRUG/TOX codes, the ng/mL row, "Deliberately absent". AGENTS.md and README: counts. Tests:
  `tests/labAnalytes90.test.js` (`[LAB90-*]`); `[FHIR-SCOPE-11]` counts 198 lab blocks on 187 streams.

## [4.95.3] - 2026-12-22

Display text only (patch, as 4.95.2): same keys, streams, eventTypes, codes, option values and order, same five-level
meaning. The follow-up of 4.95.2: the three self-rated `function-*` severities and the split anxiety and depression
items still followed the EQ-5D-5L wording. The doctor-dashboard `eq5d5l` preset overrides the question and every
option of `function-mobility`, `function-self-care` and `function-usual-activities` in en and fr, so the questionnaire
shows the same text as before; it does not override their descriptions, which it now shows in HDS's wording.

### Changed
- **`function-mobility`, `function-self-care`, `function-usual-activities` options** (0 / 0.25 / 0.5 / 0.75 / 1): "No
  difficulty", "Mild difficulty", "Moderate difficulty", "Severe difficulty", "Not possible" (were "No problems /
  Slight / Moderate / Severe problems / Unable"); fr "Aucune difficulté", "Difficulté légère / modérée / sévère",
  "Impossible". Same five levels as the ICF generic qualifier; the wording is HDS's own (FUNCTION.md).
- **Their descriptions:** "How hard it is for you to walk." (was "Problems with walking."); "How hard it is for you to
  care for yourself, such as bathing or getting dressed." (was "Problems washing or dressing yourself."); "How hard it
  is for you to do what you usually do day to day, at work, at home or in your free time." (was "Problems doing your
  usual activities — work, study, housework, family, leisure.", the EQ-5D-5L example list); fr to match. The labels
  are unchanged.
- **`wellbeing-mental-distress-anxiety` options:** "No anxiety", "Mild / Moderate / Severe / Very severe anxiety"
  (were "Not / Slightly / Moderately / Severely / Extremely anxious"); fr "Pas d'anxiété", "Anxiété légère / modérée /
  sévère / très sévère".
- **`wellbeing-mental-distress-depression` options:** "No depression", "Mild / Moderate / Severe / Very severe
  depression" (were "Not / Slightly / Moderately / Severely / Extremely depressed"); fr "Pas de dépression",
  "Dépression légère / modérée / sévère / très sévère".
- **Translations:** 28 texts leave `definitions/l10n/do-not-translate.json`, the 21 of the three `function-*`
  severities (label, description, options) and the 7 of `wellbeing-self-rated-health` (generic since 3.49.1). es, it,
  pt-BR and de carry them as drafts. The es, it, pt-BR and de drafts of the split anxiety and depression options follow
  the new English; the pt-BR `wellbeing-mental-distress` description reads "humor baixo", as its options.
- FUNCTION.md: the ICF qualifier table and design decision 4 carry the new wording.

## [4.95.2] - 2026-12-22

Display text only (patch, as 3.49.1 for the EQ VAS anchors): same keys, streams, eventTypes, option values and order,
same five-level meaning. Fable-reviewed. The options of
two items copied the EQ-5D-5L answers almost word for word; the data model is published under CC BY 4.0, and EuroQol
licenses its wording "or parts thereof". They now carry HDS's own wording. The EuroQol text stays only in the form
template that asks EQ-5D-5L (`itemCustomizations.labels`, AGENTS.md § 6b): the doctor-dashboard `eq5d5l` preset
overrides every option of these items in en and fr, so the questionnaire shows the same text as before.

### Changed
- **`symptom-pain-severity` options** (0 / 0.25 / 0.5 / 0.75 / 1): "No pain", "Mild pain", "Moderate pain", "Severe
  pain", "Very severe pain" (were "No / Slight / Moderate / Severe / Extreme pain or discomfort"); fr "Pas de douleur",
  "Douleur légère", "Douleur modérée", "Douleur sévère", "Douleur très sévère". The description is now "How strong
  your pain is overall." / "L'intensité globale de votre douleur." (was "Overall pain or discomfort."); its es, it,
  pt-BR and de drafts follow.
- **`wellbeing-mental-distress` options** (same values): "No anxiety or low mood", "Mild / Moderate / Severe / Very
  severe anxiety or low mood" (were "Not / Slightly / Moderately / Severely / Extremely anxious or depressed"); fr "Ni
  anxiété ni humeur basse", "Anxiété ou humeur basse légère / modérée / sévère / très sévère". The words follow the
  item's own description ("Anxiety and low mood, combined.").
- **Translations:** the ten option labels leave `definitions/l10n/do-not-translate.json`: they are no longer a
  licensed instrument's text. es, it, pt-BR and de carry them as drafts.

## [4.95.1] - 2026-12-21

Documentation only; pack content unchanged. Two writer-guard notes catch up with the libraries that now hold them, and
the HEALTH-LINKS.md change of 2026-12-18 (`8fdcfe90`, after 4.95.0) is recorded.

### Documentation
- **NUTRITION.md § Fields:** the rules the schema cannot hold are no longer "not written yet". hds-lib
  `checkNutritionRegimen` (2.137.0) reports the first three (`diet-says-nothing`, `normal-not-alone`,
  `opposite-diets`), plus `unknown-time-precision` and `diets-not-on-diet`; the two rules no check can see stay the
  writer's own.
- **BLOOD-CHEMISTRY.md § Which coded stream:** hds-lib (2.137.0) holds writers to `pack.labResultThemes` for the
  listed codes (`codedStreamFor`, `checkLabResultCoded`). The hds-fhir-js importer (0.41.0) refuses a result with a
  listed code on the wrong coded item only when the caller passes `ImportContext.labResultThemes`. Neither checks the
  class rule: an unlisted code is the writer's. The two `codedStreamFor` functions (data-model's, hds-lib's with
  `classTheme`) are told apart. § Codes lists the four new `checkLabResultCoded` issues.
- **HEALTH-LINKS.md** (2026-12-18, hds-shl security review): on a link with a passcode, the link service writes
  `opened` before it answers every successful opening, so a guess is never answered without a write. On a link without
  one, it still writes at most once a minute.

## [4.95.0] - 2026-12-18

Contract (minor): additive. One root, one item, one eventType; no change to an existing key, stream or option, nor to
the SMART scope lock. Plan 133 Part D (SMART Health Links), step 2: the record a link service reads to answer a
viewer. Fable-reviewed (ship with fixes, applied).

### Added: `health-links` root, `health-link` item, `health-link/shl-v1` eventType

- **Root `health-links`** ("Shared health links" / "Liens de santé partagés"; de, es, it, pt-BR as drafts), a
  non-clinical root like `consents`, with **no children**: every record sits on the root, so no undeclared stream
  reaches hds-lib's `forEvent`. **`explicitGrantOnly`** (the seventh marked root): no `*` grant and no grant on another
  root reaches it, so a `*` access at contribute or manage cannot reset a link's passcode budget or delete a record
  before its accesses. Before the first production link: the minters of `*` accesses load 4.95.0, then the existing
  `*` accesses are masked or the residual accepted (HEALTH-LINKS.md § Before the first write); the mask makes the core
  create the stream, so the webapp tolerates it existing. `[GEN-STR-2]` lists the new root.
- **Item `health-link`** on that root, `type: system`, `repeatable: any`, eventType `health-link/shl-v1`. Never in a
  `fhir` block or `fhirScopes`.
- **EventType `health-link/shl-v1`**: a closed object, draft-04, times in Unix seconds. Required `label` (1 to 80
  characters), `exp` (seconds, 0 to 10^11: a millisecond time is refused), `scopeKeys` (data-model `fhirScopes` keys,
  at least one, unique), `demographics`, `accessId`; optional `passcode` `{ kid, salt, iter, verifier }`, `attempts`
  `{ max (at least 1), left }`, `apiAccessId`, `opened` `{ count, lastAt, lastRecipient? }`. `passcode` and `attempts` require each other (`dependencies`, no `if`/`then`).
  The encrypted files are attachments by name (`ips.jwe`, `api.jwe`, `application/jose`); the key, the link id, the
  link's token and the passcode are never stored.
- **Writer rule:** the person's app creates the record (with its attachments) and afterwards only deletes it; the link
  service is the only updater (`attempts`, `opened`), sending the whole content under its per-link lock. No app requests
  access to the root: only the person's own apps and each link's shared access (`contribute` on the root) name it.
- Docs: `documentation/HEALTH-LINKS.md` (new), GENETICS.md (seven marked roots, the `health-links` sweep), AGENTS.md
  (eight non-clinical roots besides `profile`, the marked roots, the system items, counts), README (counts, files,
  docs). Tests: `tests/healthLinks.test.js` (`[SHL-*]`).

Consumers hide it through the generic `type: system` marker, as they hide `sync-status` and `consent-record`: no
consumer names those by key to hide them (HEALTH-LINKS.md § Consumers).

## [4.94.0] - 2026-12-16

Contract (minor): additive. 64 LOINC codes added to `pack.labResultThemes.codes` (23 `infection`, 41 `immunity`; 242
to 306) and to the lab result themes lock; two import-only LOINC codes on `body-semen-tmc`; the Pryv mirror
refreshed to 1.6.1 (`energy/kcal` prints `kcal`). No new item, stream, eventType, key or option; no change to the SMART scope lock; no
exported code changes. Plan 158, round 3: the gaps the health-files importer reported after routing a real hospital
archive with the 4.91.0 table. Each code checked in loinc-db (LOINC 2.83): ACTIVE, not replaced, component, property
and system read, owned by no item. Reviewed by a Fable subagent on the diff (go with changes, all applied: the three
polio complement-fixation titres left out of the closed list; the method-twin rule worded once, with
its exception, in the four places that state it; the serotype 19 entry held to what loinc-db shows; "no
`[Units/volume]` code that states a neutralisation" said of polio only; the reversal of the earlier choice on
`107482-2` said as one, with its method twin `81282-6`; one spelling of the index unit; three statements about other
repositories' code corrected; tests on the names of the closed theme and on the rule's wording, no pinned totals).
Decided by the owner: the three complement-fixation titres stay unlisted; the 41 immunity additions, a consent
change; `107482-2` and `81282-6` on import only; an index goes under the `[Units/volume]` code; a serotype 19 with no
subtype takes 19F in two cases only.

### Added: coded lab results, round 3

- **`infection`, 23 codes** (116 to 139), all infection serology:
  - the figure of a screen, `[Units/volume]`: HBsAg `58452-4`; anti-HBc `106938-4`, `22316-4`; anti-HBc IgM
    `5185-4`; HBeAg `5191-2`, `31845-1`; anti-HCV `5198-7`, `22327-1`; HIV 1+2 antibodies only `5223-3`, `22357-8`;
    treponemal antibodies `63464-2`, `11597-2`; VZV IgM `5404-9`, `8048-1` (a "by Immunoassay" code and, for the
    seven screens of the rule below, its methodless twin; anti-HBc IgM has the immunoassay code only);
  - EBV EBNA IgG `30083-0`, HSV 1+2 IgM `41399-7`, toxoplasma IgG `5388-4`, IgM `5390-0`, IgA `10723-5`
    (`[Units/volume]` by immunoassay); HHV-6 IgG `25416-9`, IgM `25417-7` and parvovirus B19 IgG `25729-5`, IgM
    `25730-3` (titres by immunofluorescence).

  The class rule already filed each of them as `infection`: no result changes stream.
- **`immunity`, 41 codes** (63 to 104): the closed list held one method per vaccine antigen where labs send several,
  so one person's vaccine serology was split over two consent units by her lab's choice of code.
  - **the method twins of the listed codes, 38** (same component, so the same vaccine antigen and antibody class;
    same property and scale; a blood system; another method or none): the 24 pneumococcal serotype IgG codes "by
    Immunoassay" (`85955-3`, `86038-7`, `86081-7`, `86108-8`, `86129-4`, `86138-5`, `40905-2`, `40911-0`, `86148-4`,
    `86166-6`, `40926-8`, `86099-9`, `86123-7`, `85974-4`, `85992-6`, `47356-1`, `86010-6`, `40913-6`, `40915-1`,
    `86021-3`, `86046-0`, `86053-6`, `86061-9`, `47349-6`); anti-HBs `5194-6`, `39535-0` (RIA), `75409-3` (rapid
    test); tetanus IgG `58770-9`; diphtheria IgG `49189-4`, `58787-3`; mumps IgG `7966-5`; rubella IgG `40667-8`,
    `63462-6`; VZV IgG `17763-4`, `41512-5`; hepatitis A IgG `22313-1`, `5180-5`; pneumococcal IgG `5368-6`;
  - **polio antibodies in units per volume, 3**: `7985-5`, `7986-3`, `7987-1` (one per type, method not stated).

  **Not listed:** the polio titres by complement fixation (`5282-9`, `5284-5`, `5286-0`), method twins by the
  letter: a complement-fixation titre was a test of recent infection, not a measure of protection, so they stay
  `infection` by the class rule, like an IgM. The rule says so wherever it is stated (the table's header,
  LAB-CODES.md, BLOOD-CHEMISTRY.md § Which coded stream, AGENTS.md).

  **A consent change**, as every `immunity` addition: new results of these 41 codes go to
  `body-blood-immunity-coded`, a ticked row of a SMART consent, where the class rule sent them to
  `body-blood-infection-coded`, an unticked one. After an importer's move, every grant already given on the immunity
  stream reads those results; no new consent is asked.
- **LAB-CODES.md, four rules:**
  - **a screen printed as a figure** (an index, S/CO, UA/mL, with or without a verdict) takes the `[Units/volume]`
    code of its component, never the `[Presence]` one: the figure in `value`, its unit in `unit` (`{Index_val}` for an
    index, in that spelling whatever LOINC's example), the verdict of the same line in `valueText` (and `valueCodes`)
    of the same event. **This reverses the note 4.91.0 gave `58900-2`** ("an index printed beside the verdict goes
    with value + valueText on 56888-1"), which put a number under a code whose LOINC scale is ordinal. `5223-3` /
    `22357-8` state HIV antibodies only (third generation), taken only when the report says so; the index of the
    combined antigen and antibody test is `58900-2`;
  - **a figure with no unit printed** (a CMV or EBV viral load) takes a quantitative code only when the report or
    the lab's source code states the unit; never inferred from the size of the figure;
  - **a pneumococcal serotype 19 printed with no subtype** has no code (LOINC's four are DEPRECATED as ambiguous);
    it takes 19F only when the panel itself settles it (it also prints a 19A line, or it prints the old type numbers
    LOINC maps: 26, 51 or 56);
  - **polio antibodies printed in UI/mL** take the `[Units/volume]` code of their type; a titre takes a titre code.
    LOINC has no polio `[Units/volume]` code that states a neutralisation.
- **`body-semen-tmc` owns LOINC `107482-2`** "Spermatozoa Motile [#] in Semen" **and its method twin `81282-6`** "by
  Automated count" **on import only** (`references.loincMethod`, `fhir.alsoMatch`): a result coded with one imports
  into the item instead of staying a coded result on `body-semen-coded`. The export is unchanged, the HDS item
  coding: the codes state all motile spermatozoa, and labs compute a total motile count from the total or from the
  progressive motility, which the event does not say. This reverses the earlier choice to leave `107482-2` unowned
  (B-2026-11-14-6): the item's label and description ("moving spermatozoa") are what the code states, and the item
  already holds counts computed either way. One-way for data: an item event carries no code, so a figure imported
  under either code can no longer be told from a progressive-based one. Only a figure in `10*6` imports; a plain
  count in `{#}` (the example unit LOINC gives `107482-2`) is not the block's unit and stays a coded result on
  `body-semen-coded`. `81319-6` (progressive, by automated count) stays unowned. AGENTS.md's `loincMethod`
  definition names this case (one of two readings the item does not tell apart).
- Docs: LAB-CODES.md (rows, counts, the four rules, § No code fits), BLOOD-CHEMISTRY.md (§ Which coded stream: the
  method-twin rule; § Verified codes, round 2: 393 codes checked, 139, 104 and 63 themed, 87 with no theme),
  FHIR-MAPPING.md (the total motile count), AGENTS.md.
- **For consumers:**
  - a writer of coded results reads the new table and writes each new result of these codes on the stream it gives;
  - **an importer that filed the 41 `immunity` codes by the class rule** (on `body-blood-infection-coded`) moves its
    own events to `body-blood-immunity-coded` with `events.update` (the stream only: same id, same `sourceKey`,
    contribute on both streams, `hdsCuration: null` when the event carries one; BLOOD-CHEMISTRY.md § Which coded
    stream). Until it does, a grant on the immunity stream does not read them, and hds-lib `labSeriesKey` shows one
    analyte as two series. The 23 `infection` codes need no move;
  - an importer that wrote an index under a `[Presence]` code writes new lines under the `[Units/volume]` code; a
    series already written is another code, so a reader shows two series unless the importer rewrites its own events;
  - no released library holds writers to the closed theme yet; one that does must read this table, since the 4.91.0
    table does not list these codes;
  - an importer that stored a `107482-2` or `81282-6` result in `10*6` as a coded result on `body-semen-coded` moves
    it to the item (BLOOD-CHEMISTRY.md § Moving a result to its item); hds-lib `checkLabResultCoded` reports such an
    event `owned-by-item` once it reads this pack;
  - hds-fhir-js: its `check:pack` is red until its lab mappings are synced with the `alsoMatch` of `body-semen-tmc`
    (its release follows this publish); an older importer ignores the import keys and accepts less.
- Tests `[LABT-R3-1]` to `[LABT-R3-7]`; `[LABT-7]` holds the page, the table and the printed counts equal.

### Changed: `eventTypes-legacy.json` mirror refreshed to pryv/data-types 1.6.1

Display data and one description; no schema change, no type added or removed (366 → 366 types, 260 → 260 extras).

- **`eventTypes-legacy.json` mirrors pryv/data-types 1.6.1.** Byte-faithful copy of the published document
  (`pryv.github.io/event-types/flat.json`, byte-identical to `api.pryv.com/event-types/flat.json` after its
  redirect), fetched and re-fetched 2026-12-16: sha256
  `c91cd05fc2e567cb4a933c2c2e34785b868e61702bc8ce462f0c9ace640023ca`, 185,527 bytes, `last-modified` 16 Dec 2026
  17:53:01 GMT, etag `"6b22cffd-2d4b7"`. **Source commit:** pryv/data-types
  `316dbe7cbf684da9e9b4d3ddd0989585dbf705d8` (2026-12-16, branch `publish/transfer-free`, "Merge master (1.6.1:
  energy/kcal symbol kcal) into the transfer-free catalogue"), whose `dist/flat.json` is that document.
- **Changed, four lines in three places** (deep-compared with the 1.6.0 mirror; nothing else differs):
  - **`energy/kcal` prints `kcal`**: its display symbol was `kg·cal` and its English name "Kilogram-calories", now
    `kcal` and "Kilocalories" (`pack.eventTypes.extras`). The one field that names the unit, `dailyEnergyUnit` of
    `nutrition-regimen`, already printed `kcal` from its option label;
  - **`audit-log/account`**: the description of `record.trigger` lists one more word the erasure ledger keeps,
    `creation-undone` (upstream `dd4fec9`, 2026-12-09, published with no version bump). A description only: the
    property stays a free `string`, the platform writes the record, and no HDS definition, test or translation
    reads that text;
  - the `version` field, `1.6.1`.
- NUTRITION.md no longer calls the symbol an upstream oddity. Test `[DSET-SYM-4]`.

## [4.93.0] - 2026-12-16

Contract (minor): additive. One reason code on `message/hds-conversation-v1` `proposed-value`; no new eventType, item,
stream, key or option. B-2026-12-15-11 (HDS Reader).

### Added: a box outside the picture, reason `not-visible`

A box of a dated grid that lies outside the picture (past its edge, or in the blank around a turned photo) produced
nothing, so her app could not tell it from a day she left blank.

- **`reason: 'not-visible'`**, with `status: 'unmapped'` only: `printed.label` only, `grid`, `anchor` (its `bbox`
  clipped to her attachment as displayed; none when nothing of the box is in it or the clip has no width or height),
  nothing else: no `printed.value` (now absent with `not-read` or `not-visible`), `proposal`, `requestKey`, `mismatch`,
  `replaces`. The schema enforces this shape (a third `anyOf` branch, portable, draft-04 and draft-07); nothing changes
  for any other reason. Only on a row the contact read (one value or `not-read` at least). One per box, never beside
  another value of the same `grid`: a box cut by the picture's edge with anything seen in it (if only a stamp or a
  written date) is proposed for what is read and carries a `not-read`.
- **Answers and retention.** Never `confirm`, `correct`, `request-item` or `duplicate`; a `skip` settles it, as a
  `not-read`, and it stays until she answers it (R10). In none of `task-status.counts`, never a day; counted in the
  `proposed-values` alert's `count`. No value and no box of its row in any row rule (pre-filled day, after today,
  10 % hand-back, overlap); `not-visible` boxes after a row's last value may make the next row's pre-filled day early.
- **R5.** Its record is the box, shared with that box's `not-read`; `reason` is part of its `candidateId`, so a re-read
  that turns one into the other supersedes it.
- **The grid's edge.** A grid partly outside the picture is read when the contact is still sure of every box's row and
  column (its boxes outside are `not-visible`), else `grid-not-located`.
- **Release order.** A contact writes it only once its relationship's apps are at least hds-lib 2.135.0, hds-forms-js
  0.96.0, hds-reader-ui 0.28.0 and hds-feminine-cycle-ui 0.27.0. An older app reads it as a generic "not saved" (R8),
  and may `skip` or `request-item` it, read as a `skip`. CONVERSATION.md § A dated grid.

## [4.92.0] - 2026-12-16

Contract (minor): additive. 5 items on 6 new streams (one group), 2 eventTypes (`nutrition/regimen-v1`,
`lifestyle/employment-status-v1`), 2 vocabularies, 3 root descriptions (one new text for `lifestyle`). No changed key,
option, value, eventType or stream; no `fhir` block, so no change to the SMART scope lock nor to the lab result themes
lock. Plan 158 (site-agents#85, #87). Reviewed by a Fable subagent on the design (build less: a regimen over a span,
not an order; six fields instead of eleven, no parenteral kind; one certified incapacity item, no conversion of an
insurer's assessed capacity) and on the diff (go with changes, all applied: one definition of the working time and
its four open cases; three statements about other repositories' code corrected; `diets` on a diet line only and no
blank `name` or `notes`, held by the schema; no LOINC code on the occupation; no display precision on the working
time; the two field labels told apart; tests that pin what the schema holds and what it leaves to the rules).
Decided by the owner: the name `nutrition-regimen`; the reduced slice; the working time as an item of its own, the
usual working time as the source states it, under the key `lifestyle-work-time-share`, nothing above 100 %; `diets`
on a diet line only, in the schema.

### Added: prescribed nutrition (site-agents#85)

A hospital record states dated lines of prescribed nutrition (a base diet, a supplement, tube feeding), and the only
home was `lifestyle-diet-restriction`, a snapshot of what the person follows, which cannot hold one stated diet
without asserting that no other is in force.

- **`nutrition-regimen`** "Prescribed nutrition" on the new stream `nutrition-regimen` (under `nutrition`), eventType
  **`nutrition/regimen-v1`**: one event per line, `kind` (`diet`, `supplement`, `enteral`), `diets` (13 values:
  `normal`, `high-energy`, `high-protein`, `low-fiber`, `low-fat`, `low-protein`, `low-potassium`, `high-potassium`,
  `low-sodium`, `low-microbial`, `lactose-free`, `gluten-free`, `alcohol-free`), `name` (as printed: the diet's own
  name, or the supplement's or formula's product name), `dailyEnergyValue` + `dailyEnergyUnit` (`energy/kcal`),
  `notes`. A closed object in the portable subset (draft-04 and draft-07). The schema refuses `diets` on a kind
  other than `diet` (allowing it later stays additive) and a `name` or `notes` of spaces only.
- **A regimen over a span, the shape of `treatment-*`**, not of a prescription: `time` is the day the line took
  effect, `duration` how long it was in force; no duration when the end is not known (never read as in force now),
  `null` only while in force and only from the person's own statement; a new line never ends another one;
  `hdsTimePrecision: unknown` is not allowed. No stored status.
- **Vocabularies** `nutrition-regimen-kind` and `nutrition-diet` (labels en / fr, SNOMED CT per value, verified
  active on 20260201; `gluten-free`, `lactose-free`, `low-sodium` carry the codes of the same lifestyle options).
- **Refused, each with what covers the need:** extending `lifestyle/diet-restriction-v1` (it stays what the person
  follows; a prescribed and a followed diet are two events, neither derived from the other); `treatment-*` for a
  diet or tube feeding (locked under `Procedure`, and it holds no kind, modifier or energy: NUTRITION.md § One fact,
  one home); **parenteral nutrition as a `kind`** (a medicine: a `medication-intake-*` period, `name` as printed); a
  **whole-day energy target**, needs and intake (assessments over several lines: the line's `notes` and the
  document); `product`, a volume, a structured frequency and order-or-advice as fields (`name` and `notes`; each is
  additive later); an `other` diet value (the diet's `name` alone); a LOINC reference (`81663-7` has another answer
  list).
- The `nutrition` root gains a description (a root grant now reads care data), and the leaf says that names and
  notes can reveal an illness. `consentOptIn` cannot be declared before a `fhir` block exists: an access on the
  `nutrition` root or on `*` reads the stream from the first event.

### Added: work (site-agents#87)

- **`lifestyle-work`** (group "Work") with three statements at a date, as smoking status:
  **`lifestyle-work-employment-status`** on the new string enum **`lifestyle/employment-status-v1`** (`employed`,
  `self-employed`, `unemployed`, `student`, `retired`, `homemaker`, `unable-to-work`, `other`; a single select);
  **`lifestyle-work-occupation`** (the job as written, a text on the legacy `note/txt`: the first model item on that
  type, resolved by stream and type); **`lifestyle-work-time-share`** "Working time" (how much the person usually
  works, as a share of full time, as the source states it; `ratio/proportion` in `[0, 1]`, shown as %).
- **Working time, the rules:** written as printed (contract or lasting reduction, a writer does not ask); one event
  per statement, never one per job, and a writer never adds figures; a total above 100 % is not written; never `0`
  (not working is a status); a running certificate never changes it; a reader shows it with its date, and not as
  current once a later status is neither `employed` nor `self-employed`.
- **`function-work-incapacity`** "Work incapacity", flat under `function`: a doctor's certificate of incapacity for
  the person's own job, the certified share (`ratio/proportion`, `1` is fully unable to work) over its period (a
  `duration`, `null` only while running and only from the person). A share of her own working time, as the
  certificate states it.
- **Refused, each with what covers the need:** an item for an insurer's "capacité de travail exigible" (usual or
  adapted activity) and the `1 − capacity` conversion onto the incapacity item (another statement: its document; if
  it ever becomes a value, `function-work-capacity-*`, stored as printed); the disability-pension degree (its
  document); a composite with a `direction` (two stored forms of one fact); a LOINC reference on the status
  (`74165-2` has a normative three-value answer list) and on the occupation (LOINC has a nominal `11341-5` and a
  narrative `11340-7`: chosen with a `fhir` block); the items under `profile` (they change, and a `profile` grant
  is more common). One conversion is defined: a certificate worded as a remaining capacity for the same job is
  written as `(100 − p) / 100`.
- The `function` root gains a description and the `lifestyle` description names work: a grant on either root reads
  the new children from the first event.

### For consumers

- **hds-lib, to add** (helpers for what the schemas cannot hold; none exists yet): for `nutrition/regimen-v1`, a `diet` line carries `diets` or
  `name`, `normal` alone, no two opposite values, and the state of a line from its span (in force: `null` or a span
  covering today; ended; end not known), never from a newer line; a short text for a line. For the two shares, a
  value above `1` is refused, never divided.
- **Importers, what goes wrong reading cold:** `time` of a regimen is the day it took effect, not the letter's date;
  "Nutrition entérale" is never a `treatment-basic`, parenteral nutrition never a regimen line; the whole-day target
  or a per-bottle figure is never `dailyEnergyValue`; one event per diet, never per modifier; never `duration: null`
  from a document; "capacité de travail 70 %" is never `0.7` on the incapacity item, nor is the insurer's figure or
  the pension degree; 50 % is `0.5`, never `50`; a status or an occupation is written only when stated; "retraitée
  depuis 2019" is a status at the letter's date.
- **Readers:** a start-only event reads "from <date>, end not stated"; "on a diet now?" and "can she work?" are
  answered from `null` or a span covering today only; `function-work-incapacity` is never averaged with the three
  severity items; a gluten-free regimen and the lifestyle snapshot are two facts, each named with its source;
  `energy/kcal` prints `kcal`.
- A writer pins this pack before the first write (closed object, new types). No hds-fhir-js release is needed to
  load this pack. Until the items have a `fhir` block, the generic Observation carries the start date only (no
  period), the shares as a bare proportion (`0.5`), and no value for a regimen line.
- es, it, pt-BR and de texts are drafts. Tests `[WKRG-*]` (`tests/workAndRegimen.test.js`), `[STRL-3]` extended.
  Docs: NUTRITION.md (rewritten), LIFESTYLE.md § Work, FUNCTION.md § Work incapacity, PARTIAL-DATES.md,
  TREATMENT-PROCEDURE.md § Boundary, MEDICATION.md, AGENTS.md, README.
- Corrected in passing: the devNotes of `lifestyle-alcohol-typical-quantity` and LIFESTYLE.md § Lower bound no longer
  say that a form ignores the item's `min` (it does not); the rule for readers is unchanged.

## [4.91.0] - 2026-12-16

Contract (minor): additive. 14 items on 16 streams, nine of them `consentOptIn`; one new pack key
(`labResultThemes`) with its schema; no new eventType, no changed key, option, value or stream id. Plan 158
(site-agents#79, #81, #83). Reviewed by a Fable subagent before the build (the design: three sibling streams, no
molecular stream, the table in the pack) and on the diff (go with changes, all applied: the canonical example on the
infection stream, one rule for what the table does not list, the lock that holds "a code never changes theme", the
false statements of the docs, the page's generator jargon, `Object.hasOwn`, the import keys as owners), then a delta review (go with changes, all applied: the rule for unlisted
codes names the other LOINC classes that hold infection and drug results, a drugs stream for other samples, stale
texts). Decided by the owner on their findings: an infection stream for every specimen and a drugs stream for urine
and for other samples now, not later; total anti-HAV stays in the closed immunity list.

### Added: coded lab results by theme, and for semen, stool and other specimens

A hospital record put in one coded blood stream, so in one consent unit, a blood-gas potassium, an HIV viral load, a
tacrolimus level and an anti-HBs titre. Lab values on semen, stool or any other specimen had no stream at all.

- **Theme streams beside each specimen's coded stream** (siblings, each with one `type: imported` item on
  `lab-result/coded-v1`, key = stream id, the block of `body-blood-coded`):
  - **infection**, for every specimen, all `consentOptIn`: **`body-blood-infection-coded`**,
    **`body-urine-infection-coded`**, **`body-csf-infection-coded`**, **`body-semen-infection-coded`**,
    **`body-stool-infection-coded`**, **`body-other-infection-coded`**;
  - **drugs** (drug levels and toxicology), `consentOptIn`: **`body-blood-drugs-coded`**,
    **`body-urine-drugs-coded`**, **`body-other-drugs-coded`** (saliva, hair);
  - **immunity** (antibodies to a vaccine antigen), plain: **`body-blood-immunity-coded`**.

  A grant on a specimen's coded stream does not reach the streams beside it; a grant on the specimen, `body`, Pryv
  `*` or the SMART laboratory scope reads them all. The residual stream keeps everything else (blood gases, printed
  indices, lymphocyte subsets, free light chains, fusion transcripts, chimerism). `body-blood-coded`,
  `body-urine-coded` and `body-csf-coded` now say that results recorded earlier can include infection tests and drug
  levels or screening.
- **No molecular stream** (asked in #79): a method is not a consent unit, and LOINC's molecular class mixes somatic
  markers with constitutional tests. Somatic markers and chimerism stay on `body-blood-coded`; a germline result goes
  to `genetics`, never to a coded lab stream (GENETICS.md).
- **`pack.labResultThemes`** (new: `definitions/labResultThemes.yaml`, `labResultThemes.json`, schema
  `json-schemas/labResultThemes.json`): `themes` (`infection`, `immunity`, `drugs`; `immunity` is closed), `streams`
  (each specimen's coded stream → the stream of each theme beside it) and `codes` (LOINC code → theme, 242 codes,
  permanent). A writer picks the specimen's coded stream as before, then the theme stream of the result when there
  is one. The table is the model's because it is a consent boundary, and so is the rule for what it does not list: a
  LOINC code of class MICRO or ABXBACT (or their panels) is `infection`, of class DRUG/TOX (or its panel) or DRUGDOSE
  `drugs`, of any other class `infection` when its component names an infectious agent, never `immunity`; a result with no LOINC code
  takes the theme the definitions give it; a code an item owns never goes to a theme stream; a writer that cannot
  reach the theme stream keeps the result aside (BLOOD-CHEMISTRY.md § Which coded stream). The loader refuses a coded
  stream that is not named, a stream named twice, a theme stream that is not a sibling, theme streams that do not
  agree on `consentOptIn`, a wrong check digit and a code an item owns.
- **`definitions/labResultThemes.lock.json`** (`npm run labthemes:lock`): what a release published. The build fails
  when a locked code changes theme or is removed, a theme changes its `closed` flag, or a theme stream is removed or
  replaced.
- **Other specimens** (#83): **`body-semen-coded`**; **`body-stool`** with **`body-stool-coded`**; **`body-other`**
  ("Other samples": lavage, pleural, peritoneal or synovial fluid, tissue, saliva, a swab) with
  **`body-other-coded`**; each with its infection stream, the last with a drugs stream too.
- **`body-semen-count-total`** "Total sperm count" (`count/mega`, LOINC `107184-4`, SNOMED CT `167804000`), the WHO
  core parameter beside the total motile count (#83).
- **Verified codes, round 2** (#81): new `documentation/LAB-CODES.md`, 329 LOINC codes checked in loinc-db 2.83 (ACTIVE,
  name, property, system, owned by no item): 116 infection tests, 63 vaccine antibodies, 63 drug levels and toxicology
  (these 242 are the pack table), 87 with no theme (blood gases, free light chains, fusion transcripts, lymphocyte
  subsets beyond CD3 / CD4 / CD8), what no code fits, and the constitutional tests never coded on a lab stream.
- Docs: BLOOD-CHEMISTRY.md (stream tree, § Which coded stream: themes, § Verified codes, round 2), FHIR-MAPPING.md,
  TERMINOLOGY.md (the pack as a local lookup), GENETICS.md, AGENTS.md, README (the stream count was 2 short since an
  earlier release: 414). es, it, pt-BR and de texts are drafts.
- The FHIR scope lock gains 14 streams under `Observation|laboratory`, each its own grant root. No SMART grant
  already issued, and no access issued on a list of streams, reaches them; an access on `body-blood`, `body` or `*`
  does. A SMART consent offers nine more rows unticked and five ticked.
- **Release order:** this pack ships first (thirteen blocks use the `concept` code and the `lab-result` kind, one `quantity`, which hds-fhir-js already renders and imports; its `check:pack` is red until its lab mappings are
  synced); then the writers (hds-lib, the hds-mcp-js guide, the Reader, the importers), hds-fhir-js, the facade pin,
  and the cores' extension options **last**: the unticked rows protect only what is written or moved after the
  writers follow the table.
- **For consumers:** a writer of coded results reads `pack.labResultThemes` and writes each new result on the stream
  it gives; results already stored stay where they are (an importer may move its own with `events.update`,
  BLOOD-CHEMISTRY.md § Which coded stream). hds-lib `checkLabResultCoded` and the hds-fhir-js importer are to hold
  writers to the table (not yet: releases after this one); hds-lib `labSeriesKey` keys a series by item, so one
  analyte written on two streams reads as two series. A consumer that names the three coded streams of 4.31.0 (a
  guide, a specimen map) keeps writing themed results to the residual stream until it reads the table.
- Tests `[LABT-1]` to `[LABT-8]`, `[LABT-REJ-1]` to `[LABT-REJ-5]`, `[LABT-LOCK-1]` to `[LABT-LOCK-4]`;
  `[LABC-ITM-1]`, `[FHIR-LABC-1]`, `[FHIR-SCOPE-11]`, `[STRL-3]` extended.

## [4.90.0] - 2026-12-16

Contract (minor): additive. 39 items on 37 streams, one of them `consentOptIn`; no new eventType, no changed key,
option, value or stream. Plan 158 (site-agents#80, #82, #84, #86). Reviewed by a Fable subagent (go with changes, all
applied: serum hCG generic and opt-in, as the urine assay, owning the two other codes labs send; the capillary
glucose item owns the unqualified glucometer pair only; stream counts; unit notes for urine and the factors; tests for
the owned codes).

### Added: round 2 of missing items (site-agents#80, #82, #84, #86)

Additive: 39 items, 37 streams (two pairs share a stream); no new eventType, no changed key, option or stream. From a real archive exported to
HDS (health-files), where these results had no item.

- **Serum or plasma** (`body-blood-serum-*`, site-agents#80): `-uric-acid` (mg/dL `3084-1`, μmol/L `14933-6`),
  `-creatine-kinase` (`2157-6`), `-holotranscobalamin` (pmol/L, `72160-5`), `-transferrin` (mg/dL, g/L, `3034-6`),
  `-procalcitonin` (`33959-8`), `-igf-1` (μg/L `2484-4`, nmol/L `29775-4`), `-growth-hormone` (`2963-7`),
  `-cystatin-c` (`33863-2`), `-nt-probnp` (pg/mL, `33762-6`), `-troponin-i` (μg/L, ng/L, `10839-9`),
  `-troponin-i-hs` (ng/L, `89579-7`: the high-sensitivity assay is its own item, as hs-CRP), `-afp` (`1834-1`),
  `-hcg` (IU/L, `21198-7`; `19080-1` and `45194-8` owned; its stream is `consentOptIn`, like urine hCG), `-ammonia` (μmol/L, `16362-6`), `-amylase-pancreatic` (`1805-1`), `-aldolase`
  (`1761-6`), `-ctx` (ng/L, μg/L, `41171-0`), `-p1np` (`47255-5`); and `body-blood-rbc-folate` (ng/mL `2283-0`,
  nmol/L `14731-4`).
- **Blood count extras** (`body-blood-cbc-*`, `ratio/proportion`): `-blasts` (`26446-5`), `-promyelocytes`
  (`26524-9`), `-plasma-cells` (`13047-6`), `-immature-granulocytes` (`38518-7`) with
  `-immature-granulocytes-count` on the same stream (10⁹/L, /μL, `51584-1`). The manual or automated count codes
  (`709-6`, `783-1`, `79426-3`, `71695-1`, `53115-2`) are owned, never exported.
- **Coagulation** (`body-blood-coagulation-*`): `-thrombin-time` (s, `3243-3`); `-factor-viii`, `-factor-ix`,
  `-factor-xi` (activity in % of normal on `ratio/percent`, as the Quick %; `3209-4`, `3187-2`, `3226-8`).
- **Urine chemistry, first set** (`body-urine-chemistry-*`, site-agents#82), spot samples: `-sodium` (`2955-3`),
  `-potassium` (`2828-2`), `-chloride` (`2078-4`), `-calcium` (`2004-0`), `-phosphate` (`13539-2`), `-urea`
  (`22700-9`), all mmol/L; `-protein` (mg/L, g/L, `2888-6`); `-albumin` (mg/L, `1754-1`; `14957-5` owned).
- **Capillary glucose** (site-agents#84): `body-blood-glucose-capillary`, a glucose meter reading, a leaf under
  `body-blood` like HbA1c; mg/dL `41653-7`, mmol/L `14743-9`, `repeatable: unlimited`. One item whatever the meal; a reading coded as fasting (`41604-0`, `14770-2`) stays coded.
- **Walking sessions** (site-agents#86): `activity-walking-intensity` and its presence twin `activity-walking`
  (deprecated, still written by presence-only sources), as the nine sports; FHIR `73985-4` with Walking `LA11834-1`
  and SNOMED CT `870595007`. A FHIR Walking session was refused on import until now.
- Unit conversions: uric acid 59.48 (168.11 g/mol), IGF-1 0.1307 (7648.7 g/mol), red-cell folate 2.266, capillary
  glucose 0.05551; exact factors for the two-unit mass items.
- Every LOINC code checked in loinc-db (LOINC 2.83: ACTIVE, component, property, system) and every SNOMED CT code in
  snomed-db (20260201, active), 2026-12-16. es, it, pt-BR and de texts are drafts.
- The FHIR scope lock gains 37 streams: 36 under `Observation|laboratory` and `activity-walking` under
  `Observation|activity`, each its own grant root, like every sibling. No grant already issued reaches them.
- **For consumers:** results stored as `lab-result/coded-v1` under one of these codes are now owned by an item and
  can move to it (BLOOD-CHEMISTRY.md § Moving a result to its item). hds-fhir-js needs these mappings before its
  `check:pack` passes on this pack.
- Tests `[LABR2-1]` to `[LABR2-8]`. BLOOD-CHEMISTRY.md § Stream tree, PHYSICAL-ACTIVITY.md.

### Documentation: a Condition's rendered `recordedDate` (B-2026-12-09-20)

- FHIR-MAPPING.md § Import, Time: the rendering's `recordedDate` is the event's `created` (when the record was made in
  HDS, as its Provenance `recorded`); the source's own `recordedDate` is not kept. Documentation only (hds-fhir-js
  0.36.0): no key, stream, eventType or schema change.

## [4.89.0] - 2026-12-15

Contract (minor): an additive, optional select-option field and reworded labels. No key, stream, value, eventType or
converter change. Reviewed by a Fable subagent (go with changes, applied: the field named `clinicalDescription`, not
`description`, so no form shows it by symmetry with slider tooltips; value 8 "even if needed"; first person for 6 in
FR/DE; two DE wordings; distinct-label test; AGENTS.md and MENSTRUAL-CYCLE.md notes).

### Changed: `fertility-ttc-tta` in plain words (plan 157)

The intention options read as the clinical TTA/TTW/TTC scale (ending a pregnancy, adoption, unprotected intercourse),
shown as is in the person's set-up and entry forms. Each option's `label` is now plain, first-person wording, in
en/fr/de/es/it/pt-BR ("Trying to conceive, open to some fertility treatments"); the scale's text moves to the new
option field **`clinicalDescription`** (schema: select options), for clinicians and exports, never shown to the person
by default. The item records her current intention as she states it; HDS gives no advice on it. Values 0-10 are
unchanged, so stored events read with the new words. Test `[FIN-TTA-1]`.

## [4.88.0] - 2026-12-14

Contract (minor, documentation only): a normative change in CONVERSATION.md § A dated grid. No key, stream, item,
eventType or converter change. Reviewed by a Fable subagent (go with changes, applied: first and last days over the boxes
with a value, only "starts later" on column 1; only boxes with a value judged; her app still refuses after-today; only the
next dated row below compared; a row with a written value judged on its written days).

### Changed: rows that overlap on paper (B-2026-12-02-17, plan 156)

A woman who starts a new cycle on the next row while the row above still runs had her chart blocked: the contact handed
back whichever row's day she answered last, and her app refused the overlap before sending. Now:

- **Rows that overlap on paper (4.88.0)**, new in § A dated grid: the contact keeps both rows when the paper backs it (the
  row below starts later and ends no earlier; each row has at least three boxes with a value whose written day and month
  are her day, crossing a ten or a month, none disagreeing; the row above has such a box on or after the row below's
  first). A shared day has a box on each row, each its own candidate; she confirms each. A row with a written value is
  judged only when her latest answer gives its written days; its question is never rewritten.
- **A day handed back (4.66.0)**: "two rows that overlap or run backwards" becomes "two rows that run backwards, or that
  overlap where the paper does not back it".
- **Her app** (HDS's: hds-lib 2.130.0) refuses before sending a day after today and a row that does not start after the
  row above starts, or whose row below does not start after it; no longer a tail overlap. An app before 4.88.0 that refuses any overlap stays conformant.
- **Implemented in:** hds-reader-core #85 (`overlapWritten`, `rowDayBacked`), hds-reader-engine #193 and #195
  (`datedRows`), hds-lib #210 (2.130.0, `rowDayRefusal`), hds-forms-js 0.93.0 (refusal texts).

## [4.87.0] - 2026-12-14

Additive (minor): two enum values on `message/hds-conversation-v1` `answer.basis`. No key, stream, item, eventType
or converter change. Reviewed by a Fable subagent (go with changes, applied: "as proposed" includes a day answered for the
value; an `ask` only under the rules of an `ask`; a plain `skip` on values handed over stays valid; the latest hand-over
basis wins over a later plain `skip`; `handed-over-corrected` on a `not-read` box or an `ask` without proposal means typed;
R3 names its three bases; the R8 row says what an older professional's app shows).

### Added: `basis: handed-over` and `handed-over-corrected`, a value handed over (B-2026-12-09-15, plan 156 A-3)

A professional who checks a person's document on its own copy (plan 128 D70, Mater Fecunda) hands each checked value to
her as a `correction/entry-v1` `add` and answered its copy's proposed values with a plain `skip`, so the reading program
read a value checked and sent exactly as a value set aside: any count built on answers (a reading kept as proposed or
corrected, the trainer's contribution) was wrong for hand-over partners. The `skip` now says why:

- `handed-over`: sent as proposed (its item, type, content and day, the day answered for it included);
  `handed-over-corrected`: sent corrected, or typed for a box the contact did not read.
- A plain `skip` on values handed over (a writer before 4.87.0, an older pack) stays valid: skipped, not known whether
  handed over. Among a value's counting skips, the latest with a hand-over basis says it; a later plain `skip` does not
  take it back.
- Only with `skip`, on proposed values the hand-over sent; never on a question or a proposed document; never from her own
  app on her own documents. The action stays `skip`: the value is skipped, nothing waits for it, the contact deletes it
  at `done` (R10), as before. CONVERSATION.md § A value handed over (new), the `answer` row, § Answers by what they
  answer, § What a writer MUST include, R3, the R8 fallback row; CORRECTIONS.md § A value a contact checked
  (cross-reference).
- **Release order** (R8: an unknown `basis` never counts, so the value would stay open and the document never reach
  `done`): this pack on the cores (they check a conversation event at creation against the eventTypes they loaded), then
  the contacts (the HDS Reader engine on hds-lib with the new bases), then the hand-over writers (hds-lib's
  `handOverProposedValues`, the partner apps).

## [4.86.0] - 2026-12-11

Additive (minor): one JSON kind more where a proposed value's event is carried. No key, stream, option, eventType or converter
pack changes. Reviewed by a Fable subagent before publish (ship with changes, applied: the pattern widened to the numeric-led options, the
reader-v1 tests, the compatibility row, the release order, the I row).

### Changed: a proposed value may carry a string `proposal.content`

`message/hds-conversation-v1` (`proposed-value.proposal.content`) and `message/hds-reader-v1` (`reading.proposal.content`)
allowed only a number or an object (and null in the conversation), so no item whose eventType's content is a string could be
proposed: a select on `reproductive-sexuality/detailed` (`fertility-sexual-activity`) or `fertility/monitor-reading-v1`
(`fertility-monitor-reading`, 4.85.0) was refused by the envelope, and hds-lib's `writeProposedValues` refused the whole
batch. Both now also allow a **code**: lowercase letters, digits and single hyphens, a word starting with a letter, optionally
after numeric parts, at most 64 characters (`^([0-9]+-)*[a-z][a-z0-9]*(-[a-z0-9]+)*$`). It fits every string option the
pack's items offer (98 on 371 items, `6-12-months` and `2-4-per-month` included; checked on the built pack). Free text stays
refused (`[CNV-ET-5]` / `[RDR-ET-5]`: "48", a date, a capitalised or spaced value are still not a content). The content's shape is still checked
against `proposal.type` (R9), so only a valid value of that type is accepted.

- First use: the HDS Reader's Creighton intercourse mark (plan 128 D118, core round 19): the chart's `I` proposed as
  `fertility-sexual-activity`, content `unspecified` ("Intercourse, protection not stated"), one more part of its box on a dated
  grid. CONVERSATION.md: the R9 note on `proposal.content`, and the row for that part in the checks table.
- **Release order:** the cores check a `message/hds-conversation-v1` event at creation against the eventTypes they loaded, so
  their eventTypes must be at 4.86.0 before any contact proposes a code (the Reader: before any relationship goes on
  `reader.chart.intercourse`). An app on an older pack still shows such an item: it checks the content against the item's
  type, and `reproductive-sexuality/detailed` has had `unspecified` since 4.58.0 (CONVERSATION.md, the compatibility table).

## [4.85.0] - 2026-12-10

Additive (minor): one item, three streams, one eventType, one converter version. No existing key, stream, option or
eventType changes; the published converter packs v0 to v3 and `pack-latest.json` are byte-identical. Reviewed twice
by a Fable subagent before publish (first verdict: ship with changes, applied; second: ship with nits, applied).

### Added: the fertility monitor reading, `fertility-monitor-reading`

The daily Low / High / Peak a home fertility monitor shows (the Clearblue Fertility Monitor; any monitor or app with
the same three levels), the gap left open in 3.24.0. `select` on the new **`fertility/monitor-reading-v1`** (string
`low` | `high` | `peak`), `repeatable: P1D`, on the new streams **`fertility-monitor`** → **`fertility-monitor-reading`**
under `fertility`; the `fertility` consent description now names "fertility monitor readings" (en, fr, de, es, it, pt-BR).
See MENSTRUAL-CYCLE.md § Fertility monitor reading.

- Not the LH peak day (`fertility-cycles-lh-peak-day`, one mark per cycle: a `peak` reading never writes it by itself),
  not an LH strip (`fertility-test-opk`), not a hormone value, not a mucus level.
- **A missed test is no reading**: no event is written, an import keeps it in its raw record.
- The device is `clientData.hdsInstrument` and `fertility-tracking-method`, never a value or a key.
- A reading is the device's display (programmed, possibly entered by hand), not a hormone event: a cycle can hold
  several Peak runs or start at Peak. A single-use test, digital sticks included, stays `fertility-test-opk`.
- HealthKit `HKCategoryValueOvulationTestResult`, export only: `low` / `high` / `peak` → `negative` / `estrogenSurge` /
  `luteinizingHormoneSurge`. HealthKit import is unchanged: every ovulation test result, `estrogenSurge` included, is
  `fertility-test-opk`. No LOINC or SNOMED CT concept, no `fhir` block yet (deferred).
- **Not Cycle Intelligence's overlay key** `fertility-monitor-lh-marquette` (`ratio/generic` 0 / 1 / 2), deferred in
  3.24.0 and blocked since on that overlay (B-2026-10-28-5). A different key and stream, so that overlay still loads;
  `[CYC-2]` now pins that its key and stream stay out of the model. **For consumers** that point at the overlay key
  (hds-feminine-cycle-ui `monitorItem`, model-cervical-fluid `method-rules.json`, hds-webapp's monitor row): read
  `fertility-monitor-reading`, string values, `low` < `high` < `peak` in option order. Cycle Intelligence: write the
  canonical item (`0` → `low`, `1` → `high`, `2` → `peak`).

### Added: cervical-fluid converter v4, Marquette mucus as Low / High / Peak

`converter/v4.yaml` (v3 with `version: v4`) and `models/marquette/v4.json`: the 1 to 8 options unchanged, plus `L`, `H`,
`P`, the levels the method's own app offers beside the scale (1–2 Low, 3–6 High, 7–8 Peak). Each level's vector is the
centroid of the scale values it stands for; `produce: false` (a conversion to `marquette` keeps answering 1 to 8) and
`offer: false` (read from imports, not proposed by pickers). The levels' labels follow the app's own legend (its CSV
export: Low also covers scant, thick, opaque mucus). The method description names both notations. Every other
method is unchanged. Test `[CNVV9]`; `pack-v4.json` pinned. de / es / it / pt-BR: the pack-v3 block copied to pack-v4, with
the new description and the three levels (drafts). See MENSTRUAL-CYCLE.md § Marquette mucus as Low / High / Peak.

- **hds-lib** reads it once `SUPPORTED_CONVERTER_VERSIONS['cervical-fluid']` is `v4` (no other change: it already reads
  `produce` and `offer`). An older hds-lib keeps reading pack-v3, where `L` / `H` / `P` are unknown source codes: the
  stored vector still converts.
- **model-cervical-fluid** owns the method files: `models/marquette/v4.json` is to be copied there
  (`src/definitions/v0/marquette.json`), and its `method-rules.json` needs the category of `L` / `H` / `P` (dry,
  non-peak, peak-type).

### Added: `sync-status-marquette-nfppro`, the Marquette NFP Pro importer's connection status leaf

One new stream, no item, eventType, field or enum change.

- **`sync-status-marquette-nfppro`** ("Marquette NFP Pro connection status"), a `role: context` leaf under
  `sync-status`, for the Marquette NFP Pro file importer in bridge-cycles-files (catalogue id
  `bridge-marquette-nfppro`; the leaf is the catalogue id minus `bridge-`, as every other leaf), on the pattern of
  `sync-status-femm`, `-ryb` and `-cyclefeminin`: its `sync-status/connector-v1` event resolves to the `sync-status`
  item through the walk-up. Labels: en, fr; de, es, it, pt-BR as drafts.
- SYNC-STATUS.md: the tree lists the leaf. Tests: `[SYNC-STR-2]`, `[SYNC-STR-3]`, `[SYNC-PACK-1]` include it.
- Consumers: none needs a code release; the catalogue entry names the leaf in its `statusStreamId` (to add once this
  pack is published: hds-lib refuses a context stream it does not know), and apps resolve it from the published pack.

### Documentation: who may mint the requester's profile share (B-2026-12-09-3)

`documentation/APP-DESCRIPTION.md` § The requester's profile. No reader outcome changes (an extra entry always failed
"exactly"); no build input changes.

- **Who mints it:** the personal token, or an access that passes nothing on. An access with forced streams
  (open-pryv.io 2.0.0-rc.102 and later) or `forbidden` restrictions gives the share those entries, and every reader
  refuses it; the minter sees them in its own `access-info`; a refused share is deleted and minted again
  (`accesses.update` cannot repair it, and its name is taken until then).
- **Binding:** "no feature entry (`forcedStreams` or any other)" said explicitly; the core's own entries that do not
  count are named (`:_system:account` at `none`, `read` on the access's own `:_audit:access-<id>`).

## [4.84.0] - 2026-12-10

### Changed: English labels and stream names in sentence case; "Conditions", "Procedures", "Treatments", "Findings" (B-2026-12-09-17)

Minor (labels alone would be a patch, AGENTS.md; stream `name` and FHIR `code.display` change too). No key, id, event
type, schema, French text or translation changes.

- **Sentence case** for every English item label, stream label and stream `name` that capitalised a non-first word:
  "Menstrual Cup" → "Menstrual cup", "Average Cycle Length" → "Average cycle length", "Ovulation Day", "New Cycle",
  "Fertile Window", "Basal Body Temperature", "Physical Activity", the symptom rows ("Hot Flashes", "Sore Throat", …),
  "Date of Birth", "Display Name", the app-stream names ("Chat messages", "Sync status", "System in / out"), about 90 in
  all. Proper nouns and acronyms keep their capitals (Health Data Safe, Apple Health, Read Your Body, LH, OPK, HIIT,
  FEMM). The consent screen, hds-webapp, doctor-dashboard and the MCP showed the two styles side by side.
- **Plural root names, as their siblings** ("Vaccinations", "Allergies and intolerances"; the French labels were already
  plural): `condition` "Condition" → "Conditions", `procedure` → "Procedures", `treatment` → "Treatments", `finding` →
  "Findings".
- Stream `name` follows its label (the build requires `label.en == name`). `name` is only the name a stream is created
  with: **existing accounts keep their old stream names**; everything resolves streams by id and shows labels from the
  pack, so this is cosmetic there.
- Item FHIR `code.display` copies follow their label (5 items). The `en` source recorded in `definitions/l10n/{de,es,it,
  pt-BR}.json` follows (all changed entries are drafts; translations untouched).
- Kept on purpose: "mucus Peak Day" in the average-peak-day description (term of art, [CYC-AVG-PEAK]).
- Consumers' tests that pin an old English label against the live pack (hds-lib `hdsModel.test.js`: "Date of Birth",
  "Vulva Mucus Stretch") are updated with this release.
- Reviewed by a Fable subagent before publish (verdict: publish; its plural and versioning notes applied).

## [4.83.0] - 2026-12-09

### Changed: `condition/coded-v1` codes no longer require `hdsId` (plan 133)

Minor: a writer may now emit what 4.82.0 refuses (a condition code without `hdsId`). Every event written before stays
valid. One schema edit; no item, stream, key or eventType name changes.

- **`condition/coded-v1`:** `hdsId` leaves `required` of `condition.codes[].items` (now `code`, `system`); the property
  stays, described "datasets-service id; absent when an importer copied a source coding". The eventType and `condition`
  descriptions say the identity is a datasets-service selection or the source codings an importer copied, and the
  `condition-coded` item's `devNotes` state the rule. Nothing else in the schema changes (no `minItems`, no
  `additionalProperties`, systems stay short labels).
- **Sibling coded types unchanged:** the codes of `treatment/`, `procedure/`, `finding/`, `allergy/`,
  `medication/coded-v1` and `medication/prescription-v1` still require `hdsId`. CONDITION.md § A concept in no seed: the `k:IHTSDO`
  fallback is for a writer that coded the concept itself (verified active), never for an importer copying a source
  coding.
- **CONDITION.md § `codes[].hdsId`: who writes it, who may omit it** (normative): a writer selecting from
  datasets-service always writes `hdsId`; only an importer copying a source coding (the event carries
  `clientData.sourceKey`) may omit it, and then omits it on every code and writes no top-level `condition.hdsId`; it
  never constructs one; systems stay short labels; readers identify a condition by `system` + `code`, `hdsId` being a
  hint. **FHIR-MAPPING.md § Import, Datasource codes** says the same for `condition-coded`.
- **Why:** EHR Conditions coded in SNOMED CT or WHO ICD-10 outside the datasets-service seed could not be imported
  (about 1,000 on one Oracle account). The lab and vaccine coded types already carry an optional `hdsId` an importer
  never writes. An exact-code lookup in datasets-service may come later and fill `hdsId` through the importer's
  re-derivation.
- **Compatibility:** a writer validating with a pack up to 4.82.0 (hds-mcp-js `create`, `update`, `import_batch`,
  hds-lib `schemaCheck`) rejects an event without `hdsId` until it re-pins to 4.83.0. The cores do not validate HDS event
  types, so storage accepts such events either way. No reader needs `codes[].hdsId` (hds-lib `eventToShortText`,
  hds-forms-js `DatasetSearch`, hds-fhir-js render and the facade use the label or `system` + `code`).
- Tests: `[COND-HDSID-1]` to `[COND-HDSID-5]`.

## [4.82.0] - 2026-12-09

### Changed: a stamp beside a `not-read`, proposed as seen (plan 128 D116)

Minor: a writer may now emit what no 4.81.x text allows (a `check` stamp that differs from the part read, beside a
`not-read`). No schema change: no field, enum value, status, kind, event type, stream or item changes, and the alert
schema is unchanged. Reverses 4.78.0's "in a box with a `not-read`, a stamp that differs from the part read is not
proposed".

- **A stamp beside a `not-read`** (CONVERSATION.md § A dated grid, A box's stamp): in a box read in part, the stamp the
  contact saw is proposed as seen, `check`, also when it differs from the part read; the parts read keep their status,
  and the box keeps its `not-read` for the part not read. Such a box is still never asked `stamp-differs` (an `ask` never
  sits beside a `not-read`, 4.77.0). Why: the difference is with a partial reading, which is no reason to hold a stamp
  seen clearly; the same stamp was already proposed when it agreed (D116: the method's rules never hold a clear reading
  on their own). Her `confirm` of the stamp answers the stamp only: the `not-read` stays open.
- **The MUST table:** a stamp in a box with a `not-read` has `status: check`, whether or not it agrees with the part read.
- **Consumers:** nothing changes on the wire: a stamp `check` beside a `not-read` is a shape 4.78.0 already allows (a
  stamp that agrees), and no rule has an app compare a stamp with the writing (hds-lib, hds-forms-js,
  hds-feminine-cycle-ui and hds-reader-ui do not). Her app shows it, with its colour and the box's crop, and
  confirms it only as any stamp. No release order of its own: the one of 4.78.0 (and 4.79.0 for a yellow) holds.
- Tests: `[CNV-STAMP-3]`, `[CNV-STAMP-5]`.
- Fable review of the diff (go with changes, all applied).

## [4.81.1] - 2026-12-09

Documentation only; pack content unchanged. Records the APP-DESCRIPTION.md change of #167 (2026-12-01), which shipped
without a CHANGELOG entry.

### Documentation
- **APP-DESCRIPTION.md § The requester's profile: `hdsProfile = { apiEndpoint }`** (2026-12-01, plan 147, #167): a
  CMC requester, a group account or a user account, can show its own name and picture from its account profile. Its
  invites carry `requesterMeta.hdsProfile`, the endpoint of one `shared` access on its account, `read` on
  `profile-display-name` and `profile-avatar` only (never `profile`), long-lived and reused by every invite. The
  person's app reads it from the offer before consent, and at accept mirrors it as `content.hdsProfile` on her
  `consent/accept-cmc` event, only when it passes the binding check: an `https:` endpoint on the counterparty's host or
  `<username>.` + that host, whose `access-info` names the counterparty's username, type `shared`, and exactly those two `read` permissions. The
  name is a `contact/display-name` event; the picture a `picture/attached` or `picture/base64` raster (png, jpeg,
  webp, at most 512 KB; SVG and `picture/url` refused), drawn round as an account picture, never in an app-icon frame,
  always beside the counterparty `username@host` and the not-listed note. Order for a CMC requester's name and
  picture: a vouched entry, then the profile, then `requesterMeta.displayName` / the mirrored `requesterName`, then
  the counterparty username. Opt-in; only invites sent after the requester opted in carry it. The endpoint is a bearer
  secret in every invite and on every accept event: whoever holds either reads the name and picture, live, until the
  access is deleted. § The pointer, § The requester behind a relationship and the "must mirror" list in § CMC app
  codes cross-reference it. hds-lib 2.96.0 implements it.
- **APP-DESCRIPTION.md § The rule, tier `declared`** (2026-12-01, #167): a plain access request (`/auth`) carrying
  `requesterDisplay.name` (open-pryv.io 2.0.0-rc.94+), with no catalogue entry, no registration and no readable
  manifest, is headed by the declared name with a fixed "not verified" note and the raw id beside it; its declared
  purpose only inside an attributed frame; its `logoUri` only when the core lists its host in `access:logoHosts` (none
  on HDS).

## [4.81.0] - 2026-12-09

### Changed: `eventTypes-legacy.json` mirror refreshed to pryv/data-types 1.6.0

Minor: one event type's optional property changes shape (accepts a pseudonym-only `sentBy`, constrains two new keys). No
item, stream or HDS eventType change.

- **`eventTypes-legacy.json` mirrors pryv/data-types 1.6.0** (366 → 366 types). Byte-faithful copy of the published
  document (`pryv.github.io/event-types/flat.json`, byte-identical to `api.pryv.com/event-types/flat.json` after its
  redirect), fetched and re-fetched 2026-12-09: sha256 `9132e8de9154dc74e8c85cad2634a0f8620737fda551969ad094163533494cdc`,
  185,516 bytes, `last-modified` 8 Dec 2026 16:18:45 GMT, etag `"6b182de5-2d4ac"`. **Source commit:** pryv/data-types
  `4793e3521534f400ce62250da041504af1948251` (2026-12-03, branch `publish/transfer-free`, "Merge master (1.6.0: chat-cmc
  sentBy pseudonym and disclosure) into the transfer-free catalogue"). `master`'s `5f385ff` (1.6.0) and `df1ae06`
  differ: they still carry the account-transfer fields the published catalogue leaves out.
- **Changed:** `message/chat-cmc` `sentBy` (platform-set, a group member's reply) no longer requires `username` /
  `host`: it holds the member's account, or on the receiving account a `pseudonym` only (`^mp_[A-Za-z0-9_-]{22}$`,
  stable per member within one group), or is absent, as the group's `memberAttribution` setting decides. On the group
  account it always names the account and adds `disclosure` (`pseudonym` / `none`) when less was forwarded; `dependencies`
  and an `allOf` of `anyOf` pin those shapes. The type's description says so. `required` unchanged (`content`), no
  `additionalProperties`, so every content the platform wrote under 1.5.0 (`sentBy: { username, host }`, or none) is
  valid now. Strictly, a 1.5.0 `sentBy` carrying a stray `disclosure` or `pseudonym` key was unconstrained and can now be
  rejected; `sentBy` is platform-set and a client value is discarded on create, so no such content exists. The group
  setting defaults to `member` (the account, as under 1.5.0). No HDS code reads `content.sentBy` (git grep over apps,
  libs, services, bridges); hds-support's console attributes by `hdsSupport.agent`.
- No addition or removal, `extras`, `classes` and `sets` unchanged. No `$ref`, no key shared with `eventTypes-hds.json`,
  still 14 `*-cmc` types; `KNOWN_DRAFT07_INCOMPATIBLE` unchanged.
- Test `[ETLM-CMC-6]` also accepts a pseudonym-only `sentBy` and the group-side `disclosure` forms, and refuses a
  `sentBy` with `username` alone, a `disclosure: pseudonym` without a pseudonym, and a malformed pseudonym, under both
  validator flavours.
- Fable review: ship with edits (the 1.5.0-compatibility wording, the refused shapes pinned, the test's version comment,
  the `memberAttribution` default in SUPPORT.md), all applied.
- SUPPORT.md § Which member wrote a line: from open-pryv.io 2.0.0-rc.99 the group decides what `sentBy` discloses
  (account, pseudonym or nothing), so a reader of the person's copy must not assume `sentBy.username`.

## [4.80.0] - 2026-12-09

### Added: `sync-status-ehr-patient-access`, the EHR bridge's connection status leaf (plan 133)

Minor: one new stream, no item, eventType, field or enum change.

- **`sync-status-ehr-patient-access`** ("Patient portal connection status"), a `role: context` leaf under
  `sync-status`, for bridge-ehr-patient-access (catalogue id `bridge-ehr-patient-access`, so the leaf is the catalogue
  id minus `bridge-`, as every other leaf): its `sync-status/connector-v1` event resolves to the `sync-status` item
  through the walk-up. One leaf for the connector, whichever health system the person connects: the name says what she
  connected (her patient portal), not a vendor. With several portals connected, the leaf carries the worst of their
  statuses. Labels: en, fr; de, es, it, pt-BR as drafts.
- SYNC-STATUS.md: the tree lists the leaf. Tests: `[SYNC-STR-2]`, `[SYNC-STR-3]`, `[SYNC-PACK-1]` include it.
- Consumers: none needs a code release; the bridge and the catalogue entry read the leaf from the published pack.

## [4.79.0] - 2026-12-08

### Changed: a yellow stamp is proposed as any other, per relationship (plan 128 D116)

Minor: a writer may now emit what no 4.78.x text allows (a contact's `yellow` or `yellow-baby` stamp). No schema change: no
field, enum value, status, kind, event type, stream or item changes, and the alert schema is unchanged. Reverses 4.78.0's
"never `yellow` or `yellow-baby`".

- **A yellow stamp, as any other.** The contact reports the chart as it is: a `yellow` or `yellow-baby` stamp it saw is
  proposed and confirmed under the rules of any stamp (`check`, or `ask` with `stamp-differs`; shown before it is confirmed;
  no wording of its own). A method's rule never holds a stamp the contact sees clearly. CONVERSATION.md § A dated grid, A
  box's stamp.
- **When a yellow differs** (§ A value the document marks unsure, `stamp-differs`): only where any stamp that is not red
  would (a bleeding code), never because the code would draw another stamp. The examples of a differing box are corrected
  (4.78.0 read "a dry code with a green one", which agrees): a mucus code with a green stamp, a dry code with a red one.
- **Per relationship.** A contact proposes them only in a relationship where it turned them on: a setting of the contact for
  that relationship (a reading service may keep it per partner), off unless set, not on the wire. Where they are off it
  proposes neither and nothing says one was seen; a stamp not proposed for this reason is logged as any stamp not proposed
  (no colour, no code of its own). Her app reads no setting.
- **Release order.** A contact turns them on in a relationship only once every app that renders its conversation shows and
  confirms a yellow stamp as any other: for HDS's, hds-lib 2.123.0, hds-forms-js 0.89.0 and hds-reader-ui 0.18.0 or later;
  a third party's app only once it does the same. hds-lib 2.122.x shows a yellow stamp, not confirmable (she may `skip` it).
- **Correcting a stamp (4.79.0).** When she corrects a proposed stamp, her app offers every stamp of the method, yellow
  included, whatever her preference: the correction is what her chart shows, and a correction to yellow does not change her
  preference. Her app's own stamp control still offers yellow only to a person who asked for it (MENSTRUAL-CYCLE.md §
  Charted stamp; `fertility-cycles-chart-stamp` devNotes). "An app never stores a stamp it drew itself" is unchanged.
- Tests: `[CNV-STAMP-3]` (no longer "never yellow"), `[CNV-STAMP-4]`.

## [4.78.0] - 2026-12-08

### Added: a box's stamp, proposed by a contact; the reason `stamp-differs` (plan 128 D97, D111)

Minor: additive. One enum value in `message/hds-conversation-v1`, kind `proposed-value`, `reason`: `stamp-differs`. No
other field, status, kind, event type, stream or item changes, and the alert schema is unchanged.

- **A box's stamp.** A contact that read a stamp-based paper chart (Creighton) may propose the stamp it saw in a box as one
  more part of that box, on the existing item `fertility-cycles-chart-stamp` (4.32.0): `fertility/chart-stamp-v1`,
  `{ method, stamp }`, the box's `grid` and `anchor`, `printed.value` the stamp's id, status `check`, never `clear`: never
  confirmed with the written values; one act may confirm several stamps only when each was shown with its box. Seen on the
  picture, never drawn from the code; never `yellow` or `yellow-baby`; one per box; none in a box asked `marked-unsure`.
  CONVERSATION.md § A dated grid, A box's stamp.
- **Her app never confirms a stamp it does not show** (its colour and the box's crop), and never in a confirmation that
  names only the written values (a row's or a day's confirm of the codes).
- **`reason: stamp-differs`** (status `ask` only): the stamp and the box's writing differ, so the box is asked whole,
  every part `ask` with this reason and its `proposal`, both shown to her; a `confirm` names every open part of the box;
  after a `correct` of one part, the others stay asked. A box with a `not-read` is never asked so: in a box with a
  `not-read`, a stamp that differs from the part read is not proposed. CONVERSATION.md § A value the document marks
  unsure, generalised to the two reasons.
- `counts.proposed` counts a stamp; a stamp is a part that was read for a row's pre-filled day.
- `fertility-cycles-chart-stamp` devNotes and MENSTRUAL-CYCLE.md § Charted stamp: a contact may propose the stamp it saw;
  an app never proposes one it would draw; neither ever proposes a yellow one. "An app never stores a stamp it drew
  itself" is unchanged.
- **Consumers:** an app before 4.78.0 should read `stamp-differs` as an unknown `reason` on an `ask` (R8: a generic
  "check this against your document", answerable under the rules of an `ask`). hds-forms-js 0.87.x does not follow that
  fallback: it labels the box marked "?", and can write the stamp (its row confirm, its ask card's "Yes, as read"). Hence
  the release order.
- **Release order:** no contact writes a stamp, nor `stamp-differs`, before every app that renders this conversation,
  embedding hds-forms-js or not (a partner's own chart check included), shows a stamp and confirms it only as the rule
  says: for HDS's, hds-lib 2.122.0 (refuses a confirm that covers a stamp without `stampsShown`), hds-feminine-cycle-ui
  0.23.0 (its `sameLayer` fix), hds-forms-js 0.88.0 and hds-reader-ui 0.17.0. Why (plan 128 D97 step
  0, on released code): hds-forms-js 0.87.1's row confirm writes a box's stamp with its codes without naming it, and its
  ask card labels any `ask` as marked "?"; hds-feminine-cycle-ui 0.22.0's `sameLayer` turns a day she already has into
  `differs` when only a proposed stamp is new.
- Tests: `[CNV-STAMP-*]`, `[CNV-DOC-1]` (the example), `[CNV-DOC-2]` (one stamp per box, a box asked with one reason,
  `stamp-differs` with a stamp, no stamp in a `marked-unsure` box), `[CNV-SHAPE-4]`.

## [4.77.0] - 2026-12-07

### Added: a value the document marks unsure, status `ask` (plan 128 D110)

Minor: additive. Two enum values in `message/hds-conversation-v1`, kind `proposed-value`; no other field, kind, event
type, stream or item changes, and the alert schema is unchanged.

- **`status: ask`** with **`reason: marked-unsure`**: the document itself marks what is written unsure (a "?" in a chart's
  box). The contact read it and does not propose it as a value to confirm: she is asked about that one item, beside its
  crop, never in a batch. It carries `printed.value` as written, the mark included, and a `proposal` (the reading without
  the mark) only when the contact has one single reading. She answers with the existing actions: `confirm` and `correct`
  (with a `proposal`), `skip`. CONVERSATION.md § A value the document marks unsure: the rules the schema cannot say (one
  box per `confirm`, every part of the box `ask`, no `not-read` beside it, an `ask` without `proposal` alone in its box,
  no automatic `duplicate`, `askOneByOne` implied, `counts`), with an example.
- `counts.notRead` counts each `ask` without `proposal` (CONVERSATION.md, CUSTOM-FIELDS-AND-SYSTEM.md); R10: such an
  `ask` stays until she answers it, as a `not-read`.
- **Consumers:** an app before 4.77.0 shows an `ask` as not confirmable (R8: an unknown `status`) and may `skip` it,
  which settles it.
- **Release order:** no contact writes `ask` before hds-forms-js 0.87.0 and the hds-reader-ui release that follows it are
  out, nor for a third party's app embedding hds-forms-js below 0.87.0. Why (plan 128 D110 step 0, on released code):
  hds-forms-js 0.86.0 puts an `ask` with a `proposal` in its box's `candidateIds` and offers that day's Confirm and Change
  on it (hds-lib 2.120.0 refuses both, `status`: nothing is written); hds-reader-ui 0.14.1 records that Confirm as the
  operator's decision (shown confirmed, exported `as-proposed`). The row and batch confirms already leave it out.
- `message/hds-reader-v1` is unchanged: `proposed-value.status` is its `reading.status` plus `ask` (test `[CNV-SHAPE-4]`).
- Tests: `[CNV-ASK-*]`, `[CNV-DOC-1]` (the example), `[CNV-DOC-2]` (a box asked whole), `[CNV-SHAPE-4]`.
- Fable review of the diff (go with changes, all applied).

## [4.76.1] - 2026-12-04

Patch: a writer's rule changes, in documentation only. No key, kind, field, value, event type or schema changes; readers
are unaffected (the highest `version` still wins).

- CONVERSATION.md § What the contact can be asked now, how often a contact posts `service-state` (plan 128 Q2): a
  tightening (a limit where her app holds none, one that withholds more, a lasting state said again) is always posted;
  every other change (a lift, a state that withholds less, or as much with other codes or another `until`) is a
  loosening, capped at 2 per relationship in any 24 h, and when they are spent her app keeps the state told. Replaces
  4.75.0's "one limit per 24 h, then its lift", which swallowed a second pause the same day.
- R10: what a contact keeps to apply it adds the `until` told and the times of the loosenings of the last 24 h.
- Fable review of the diff (go with changes, all applied).

## [4.76.0] - 2026-12-03

### Added: a chart photo prepared on the device, `clientData.hdsChartPrep` (plan 149)

Minor: additive. No event type, item or stream change; an event without the key reads as before.

- **`clientData.hdsChartPrep`** on a chart photo (`file/xds-v1`): the file names of the original, the reprocessed picture
  and the payload, and how the check on the device ended. Closed, published as `json-schemas/hds-chart-prep.json`.
- DOCUMENTS.md § A chart photo prepared on the device; indexed in PROVENANCE.md. The payload's format is the library's.
- FHIR: the original only (rule; hds-fhir-js and the facade follow).
- Tests: `[CHP-*]`.

## [4.75.0] - 2026-12-03

### Added: the conversation alert kind `service-state` (plan 128 phase Q2, D102, D103)

Minor: additive. One new `notification/alert-cmc` kind in `json-schemas/hds-conversation-alert.json`; no event type, stream,
item or stored value changes. `usage/ai-v1` and `budget/ai-v1` unchanged.

- **`service-state`** (contact to person, about no document): `state` (`available`, `limited`, `paused`), `version`,
  `reason?` (a `holdCode`), `what?` (`chart`, `picture`), `scope?` (`person`, `relationship`, `system`), `until?`. What the
  contact can be asked now, said before she shares, and its lift. Never a number of hers or anyone's. The highest `version`
  wins; how long it is trusted, who is told and how often: CONVERSATION.md § What the contact can be asked now.
- AI-USAGE.md § What she sees: how her app works out a pause and her month from the managed store.
- **Consumers:** an app before 4.75.0 skips the kind (R8) and shows nothing for it. A writer with an older closed copy of the
  schema refuses it: release order data-model, hds-lib, lib-bridge-js, the apps, then the contact that posts it.
- Fable review of the diff (go with changes, all applied; `busy` refused by the writer's MUST, in prose, checked by
  hds-lib: `not` and lookaround are outside the portable subset).
- Tests `[CNV-SVC-1]` to `[CNV-SVC-4]`.

## [4.74.1] - 2026-12-03

Patch: notes only. No key, event type, code, unit or label changes.

- TSI `devNotes`: why LOINC 30567-2 stays with IU/L, and which code the index form would take (B-2026-12-03-15).
- MEDICATION.md § Which row: the route spellings as datasets-service maps them (B-2026-12-03-13).

## [4.74.0] - 2026-12-03

### Added: a second unit on seven lab items (B-2026-11-19-2, A-8)

Minor: additive. No key, existing event type or stored value changes; the unit each item had stays the first option and
the default. As in 4.30.0, the seven items now name their event types in `variations.eventType` instead of a top-level
`eventType`.

- selenium μmol/L, vitamin B6 nmol/L, vitamin C μmol/L, homocysteine mg/L, aldosterone pmol/L, ACTH pmol/L, red-cell
  magnesium mmol/L, each with its own LOINC code, conversion factor and UCUM unit. Stored events
  keep resolving: the `streamId:eventType` pair of option 1 is the old one. Locale drafts for the unit labels (de, es,
  it, pt-BR).
- **Consumers:** the seven items no longer carry a top-level `eventType`, so a writer picks the option (hds-lib
  `eventTemplate()` needs an explicit choice), and `labSeriesKey` gives `<itemKey>|<eventType>` for them. Results already
  stored as `lab-result/coded-v1` under `25521-6`, `62236-5`, `14622-5`, `2428-1`, `14586-2`, `14674-6` or `2597-3` are
  now owned by an item and can move to it (BLOOD-CHEMISTRY.md § Moving a result to its item).
- Fable review of the diff (go with changes, all applied).
- Tests: the third slice in `[UCNV-VAR-1]` and `[UCNV-VAR-4]`, `[UCNV-FAC-5C]`.

### Changed (labels, descriptions, documentation)

- Weight and height unit labels `lb` and `ft` (were Lbs / Livres, Feet / Pieds; all locales); "Number of children" (was
  "Nb of children"); the pelvic pain description no longer names another item (devNotes).
- TSI: the assumed unit is in `devNotes`, no longer a YAML comment. Procedure and treatment datasources and `codes`
  descriptions no longer name ICD-10-PCS and CPT, which datasets-service does not serve (B-2026-11-19-3).
- CONDITION, SKIN, MEDICATION, LIFESTYLE, BLOOD-CHEMISTRY: lines that no longer matched the model (B-2026-11-19-6).

## [4.73.2] - 2026-12-03

### Fixed: four lines about her `skip` no longer read against R3's `skip` without `basis` (plan 128)

Patch: documentation only. No schema, item, stream or event type change; the wire is unchanged and contacts read the
same things. No new rule.

- **A `skip` her app sends without `basis` counts as her `skip`** (CONVERSATION.md § A dated grid, "What she does with
  it" and "A row set aside"; § A table read per column, "A column not dated"; § A document dated per page, "A page not
  dated"). 4.73.1 allowed that `skip` in R3; these four lines still read as if every `skip` were her own tap. Each now
  points at R3.
- On a dated grid that `skip` is on the row's question only, and R3 now says so: an undated value still gets no answer
  from her app and is deleted at `done`, as before.
- Fable wording (provisional, D64) and Fable review of the diff (its required R3 sentence and two wording suggestions
  applied).
- Tests: `[CNV-C89-6]` asserts the five 4.73.2 sentences.

## [4.73.1] - 2026-12-02

### Fixed: R3's "No day without her act" no longer reads as forbidding a `skip` without `basis` (plan 128)

Patch: documentation only. No schema, item, stream or event type change; the wire is unchanged and contacts read the
same things.

- **A `skip` without `basis`** (CONVERSATION.md R3, "No day without her act"). 4.73.0 said the three `basis` values are
  the only answers her app gives by itself; read to the letter, that forbade every `skip` an app sends without a tap on
  that item. Clarified: the three `basis` values stay the only `confirm` (`profile-match`), `duplicate`
  (`existing-value`) and `basis`-carrying `skip` (`not-pending`) her app gives by itself. A `skip` without `basis` stays
  allowed on one act of hers that covers several open items (a "Done"), once her app has told her which questions and
  proposed values that act sets aside, and by itself on a professional's copy of a person's document: an open
  `is-this-yours`, and what is still open when the check ends, before the copy is unshared. The rule on
  `which-row-date` is unchanged: no `confirm` without her saved day. The Normative list says "no `which-row-date`
  confirmed without her act" (was "answered": a `skip` is an answer).
- `package-lock.json` carries the package version again (it still said 4.72.0).
- Fable wording (provisional, D64) and Fable review of the diff.
- Tests: `[CNV-C89-6]` follows the bullet's first sentence and the Normative line, and asserts the 4.73.1 clause.

## [4.73.0] - 2026-12-02

### Changed: C-8's printed day and month takes its year from the chart, never from today; no row day without her act; one `is-this-yours` per document (plan 128)

Minor: three contract rules tightened (two for her apps, one for contacts). No schema, item, stream or event type
change; the wire is unchanged.

- **C-8, the year of a printed day and month never comes from today** (CONVERSATION.md § A dated grid, "The printed day
  and month"). Before, a row with no kept row above took the latest such date not after today: a chart started in 2025
  and read in 2026 got 2026 days. Now the year comes from the nearest row before it that has a day, on the same
  attachment, whichever its page: her day, else the day her app pre-fills for that row in the same pass; with none, from
  the first day her app was given for the chart, on the attachment of the first asked row only; with none given,
  nothing is pre-filled. A chart longer than a year gets its later rows in the following year. The 100-day bound of
  4.72.0 applies to whichever day gives the year, and the row must start after the last box of the row that gives it;
  a row with no day is passed over when looking for the row that gives the year; once a drop applies, no other year is
  tried and no row further up is used. Known limit: a sheet scanned out of the chart's order may get the year after
  its own. Her apps on hds-lib 2.108.0.
- **No day without her act** (R3). Her app sends a `confirm` on a `which-row-date` only after she saved that day for
  that row, shown to her with its day and its box (several rows in one act, each shown so), whatever pre-filled it;
  the three `basis` values stay the only answers her app gives by itself. 4.66.0
  already said a pre-filled day is never an answer; an app that sent one by itself kept wrong-year days.
- **One `is-this-yours` per document** (§ Question codes): while one exists on `received`, the contact writes no other.
  Readers are unchanged. hds-lib 2.108.0's `writeQuestion` refuses a second one.
- Fable ruling (provisional, D64) and Fable review of the diff (its four required wording changes applied).
- Tests: `[CNV-C89-6]` (the year rule, today never, the two 4.73.0 clauses, R3, one `is-this-yours`, the Normative
  list); `[CNV-C89-5]` and `[CNV-C89-2]` follow the paragraph's new heading and year sentence.

## [4.72.0] - 2026-12-02

### Changed: C-8's printed day and month never pre-fills a day her app would refuse; Added: the root `reader-checks` (plan 128)

Minor: a contract rule tightened for her apps (contacts and the wire unchanged) and one root stream added. No item and no
event type change.

- **C-8, the printed day and month never pre-fills a day her app would refuse** (CONVERSATION.md § A dated grid, "The
  printed day and month"). Before, with a row above, the year rule could give a day after today (row above 2026-11-20, a
  printed 15.11 → 2027-11-15), a row overlapping the row above or below, or a date a year after the row above. Now nothing
  is pre-filled when a box of the row would fall after today, when the row would overlap the nearest dated row above or
  below, or when the date found is more than 100 days after her day for the row above's asked box; no other year is tried
  and the day that follows the row above is not pre-filled in its place. The question stays asked. Contacts and the wire
  are unchanged; her apps on hds-lib 2.107.0. Fable ruling (provisional, D64).
- **Root `reader-checks`** ("Charts checked for others" / "Tableaux vérifiés pour d'autres personnes"; de, es, it, pt-BR
  as drafts in `definitions/l10n`), **`explicitGrantOnly`**, no item, no child (plan 128 D70). On a professional's own
  account, the record of each chart checked for another person with HDS Reader (which copy, the person's accept event
  and username, the role), written by hds-webapp and partner apps, which already create it at the root under this id
  and name; a partner app names it in its access request. The record's shape is the writing app's (`clientData`), not
  a model contract. In the model, consent screens (the account app's `streamLabels`) show its localised `label` and
  `description` instead of the English name the app created it with. Marked because a record names another person:
  a `*` consent request, expanded into the model roots minus the marked ones, does not reach it (as before, when it was
  not a model root); a directly minted `*` access gets a `level: none` mask from minters on 4.72.0; existing `*`
  accesses are swept before the first production write (GENETICS.md). The marker covers the record only: the chart
  copy sits on `documents-clinical` (B-2026-12-01-16). GENETICS.md § `explicitGrantOnly` (six roots), AGENTS.md.
- Tests: `[CNV-C89-5]` (the four drop conditions, no other year, no deduction in its place, the Normative list),
  `[STRL-4]` (reader-checks), `[GEN-STR-2]` (the marked roots). README and AGENTS.md counts: 30 roots, 358 streams.

## [4.71.0] - 2026-12-02

### Changed: `eventTypes-legacy.json` mirror refreshed to pryv/data-types 1.5.0

Minor: one event type added by the mirror, one gains optional properties. No item, stream or HDS eventType change.

- **`eventTypes-legacy.json` mirrors pryv/data-types 1.5.0** (365 → 366 types). Byte-faithful copy of the published
  document (`pryv.github.io/event-types/flat.json`, byte-identical to `api.pryv.com/event-types/flat.json` after its
  redirect), fetched and re-fetched 2026-12-02: sha256 `aec10ddd33d2d5d0e2926131a57139591b4381e680f43d66bf3e2852bcaf3013`,
  183,267 bytes, `last-modified` 2 Dec 2026 08:09:41 GMT, etag `"6b0fd245-2cbe3"`. **Source commit:** pryv/data-types
  `5bfca981c3acd54c2570784f82c052b763d57081` (2026-12-01, branch `publish/transfer-free`, "Merge master (1.5.0 …) into
  the transfer-free catalogue"). `master`'s `1546a62` (1.5.0) differs: it still carries the account-transfer fields on
  `audit-log/account-auto-deletion` and `audit-log/account`, which the published catalogue leaves out. The 4.53.0
  content (1.4.0) is that branch's `4cbd716`.
- **Added:** `consent/relationship-cmc`, the requester core's record of one accepted relationship (`counterparty`,
  `scopeStreamId`, `appCode`, `state` `live` / `ended`, …). Platform-written (a client write is refused), so no HDS writer
  and not in the test's CMC list; 14 `*-cmc` types now.
- **Changed:** `message/chat-cmc` gains two optional, platform-set properties, `from` (the counterparty's
  `username` / `host` on a received message) and `sentBy` (the group member who wrote a group account's reply), and a
  description saying so. `required` unchanged (`content`), no `additionalProperties`, so every content valid before is
  valid now. hds-support-js already reads `content.from` to tell a received line from the user's own.
- No removal, `extras`, `classes` and `sets` unchanged. No `$ref`, no key shared with `eventTypes-hds.json`;
  `KNOWN_DRAFT07_INCOMPATIBLE` unchanged.
- Test `[ETLM-CMC-6]`: `message/chat-cmc` keeps `required: ['content']` and no `additionalProperties`, and accepts a
  line without `from`, with `from`, and with `from` and `sentBy`, under both validator flavours. Readers tell the
  user's own line by the absence of `from`.
- SUPPORT.md § Which member wrote a line: from open-pryv.io 2.0.0-rc.97 (which bundles event types 1.5.0) a member can
  reply directly on the person's chat, sent as the group with `content.sentBy` (the member's account) forwarded to the
  person, so such a reply discloses the member's account identity; the console still attributes by
  `hdsSupport.agent`, not `sentBy`. HDS prod runs rc.96 (members still refused), demo rc.97.
- Fable review: ship with these changes (docs and tests only). README counts recounted from the loaders as of 4.71.0:
  370 items (301 active, 69 deprecated), 29 roots and 357 streams, 102 HDS event types (said 369 / 300, 28 / 356, 98);
  AGENTS.md's file tree likewise (and 28 item YAML files).

## [4.70.0] - 2026-12-02

### Added: the notice `picture-too-small` (plan 128, C-8/C-9 round)

A chart photo under the HDS Reader's floor today (its own preparation threshold, not part of the contract) was read with
no model call and ended `done` with `no-result-found`, so neither she nor a calling app was told why (seen by a partner on
engine 0.55.1). Additive. Fable review: ship with changes, all applied (sent only when nothing of the document is read
for that reason, `pages-not-read` for one small page among others, the neighbouring rows point back, the release order,
a larger picture added as a new document, never what the document is).

- **Notice `picture-too-small`** (CONVERSATION.md § Notice and error codes): a picture of the document has fewer pixels
  than the contact needs and nothing of the document was read for that reason; nothing proposed, no question, the work
  ends `done` with zero counts. The floor is the contact's own and the notice names no size (R6). Sent instead of
  `no-result-found` and `grid-not-located`; listed among the notices that end the work (§ The flow). An app that does not
  know it shows the generic notice text (R8); apps first, then the engine.
- Tests `[CNV-DOC-9]` (the registered notices, the ending ones), `[CNV-SMALL-1]`.

## [4.69.0] - 2026-12-02

### Added: a row's printed day and month, a written date that disagrees, a reading's progress, `not-accepted`, a remark on an entry (plan 128 C-8, C-9, C-10)

Requests from a partner app (Easy-Monitor), accepted by the product owner. Additive. Fable review of this diff, two
passes: ship with changes, all applied (names `printedDate` / `dayOfMonth` and `progress.done` / `total`, a
`not-read` box's `mismatch` part of its `candidateId`, a per-document cap on progress, the stale-mismatch reader rule,
the year rule, `not-accepted` on a share again, the alert duplicate key, the release order of `annotate`, `replaces`
across kinds, a remark never counted as a correction).

- **C-8 (1), `which-row-date` `context.printedDate`** `{ dayOfMonth, month }`: the date written in the asked box, as
  read, never a year (the contact infers none); absent when not read whole or not trusted. Her app may pre-fill the day,
  the year computed the same way by every app (CONVERSATION.md § A dated grid, "The printed day and month").
- **C-8 (2), a written date that disagrees:** a kept row's `not-read` box carries `mismatch`
  `{ printedDate, day }` (part of its `candidateId`, R5); a handed-back `which-row-date` carries `context.mismatches`
  (`column`, `printedDate`, `day`), the one change a rewrite in place may make (R3). Her app shows it while the voided
  `confirm` is the latest answer; nothing when a box falls after today or two rows overlap.
- **C-9, `task-status.progress`** `{ step, done?, total? }` with `reading` only: `grid-found` (`total` rows) and
  `rows-read` (`done` of `total`), an open step code (`x-<vendor>-` for a third party's). At most 5 per attempt and 10 per
  document per 24 h, 15 s apart, never on a read for her answers or while something waits for her answer, outside the
  twice-per-24-h limit; at equal time and attempt a status without `progress` wins. R6 states that a step and counts go
  over CMC. Alert schema `hds-conversation-alert.json`; CUSTOM-FIELDS-AND-SYSTEM.md: the duplicate key adds
  `progress.step` and `progress.done`, and of two alerts with one key the latest by `time` is kept.
- **`task-status.errorCode` `not-accepted`:** a document the contact is set never to read (an exclusion list): never
  which rule or why, not retried, posted again on a share again while still not accepted (at most twice per 24 h).
  Before 4.69.0 a contact sent `no-attachment`.
- **A share again after an `error` restarts the work** (attempts from 1), `not-accepted` apart.
- **C-10, `correction/entry-v1` kind `annotate`** (CORRECTIONS.md § A remark on an entry): an entry and a remark in
  `comment` (required), no `corrected`, never applied, never altering her entry; shown beside it as "Remark from
  {role}", never counted as a correction. `about` and the anchor as for any correction; `hdsSourceGrid` and
  `hdsExtraction` stay `add`-only. States `open` / `outdated` / `entry-gone`, never `applied`. `replaces` across
  `change`, `remove` and `annotate` of one entry; never with an `add`. A contact writes it once her apps are on hds-lib
  2.104.0.
- Tests `[CNV-C89-*]`, `[COR-ET-6]`, `[COR-ANN-*]`.

## [4.68.1] - 2026-12-02

### Changed

Documentation only: no schema, pack or eventType change. Closes B-2026-12-02-15 (Fable's ruling).

- **An importer never adds a file to an event it found** (DOCUMENTS.md § A document already held), also when the event
  has no attachment: files are attached only in the create that writes the event, so it cannot tell a failed upload
  from a file she removed, and a re-run never restores what the person removed. Replaces "adds its file only when the
  event has no attachment", which re-attached a file after she had deleted every attachment.
- **A failed import** (DOCUMENTS.md § No attachment): only the writer whose upload failed repairs it, by uploading the
  file again in its own run; any other writer leaves the event as it is. If she deletes it for good, the next import
  writes the document again.
- PROVENANCE.md § `hdsFileSourceKeys`: a run never adds a file to a found document, so a file she deleted is not
  attached again. Tests `[FSK-DOC-2]` pin the new sentences and the removal of the old rule.
- Checked on the demo core: one `events.create` with two files is all-or-nothing (a second file over the upload limit
  is refused with `payload-too-large` and no event is created).

## [4.68.0] - 2026-12-02

### Added: every file known to be an imported document, `clientData.hdsFileSourceKeys` (plan 133 DESIGN-FROMFHIR-C1.md § 7)

Closes the residual of the file-keyed document `sourceKey` (T5, hds-fhir-js test RPRT-41): a document stored under its
key file A, and a later pull naming only another of its files B (A gone from the source), became a second document.
Additive; no eventType, item or stream change.

Fable review of the draft: go with changes, all applied (the cap rule, a deterministic lookup, trashed documents, other
writers' events, the wording, visibility, the charset, false merges, the tests). The digit-leading hex path was
checked on the demo core: found by `eq` and `exists`, a `sourceKey` `in` found too.

- **`clientData.hdsFileSourceKeys`** on an imported `file/xds-v1` event: `{ "<sha256 hex of the key>": "<a file's
  sourceKey>" }`, one entry per file known to be this document, the key file's included; an entry does not mean the
  file is attached. 1 to 50 entries; values printable ASCII without spaces, at most 256 characters. Keyed by the hash
  because `events.get` reaches a `clientData` value only through object keys of `[a-zA-Z0-9_:-]` (no array lookup),
  and a file's key holds `/` and `.`.
- **Lookup:** `sourceKey` `in` all the candidate's keys (older documents too) and `hdsFileSourceKeys.<hex>` `eq` every
  key; the union of the hits, the oldest `created`, so the result does not depend on the order of the calls.
- **Rules** (PROVENANCE.md § `hdsFileSourceKeys`): written by the importer with `sourceKey`, which stays the document's
  identity and is unchanged. Entries are added on a later hit and never removed, also when she deletes a file. **A
  trashed document** still gets its keys added and stays trashed. **Another writer's event** (found by `uniqueId`):
  a tool adds only entries with its own `<tool>:` prefix and never touches the others. **Cap:** at 50 entries nothing
  is added or evicted, and the importer counts it; a candidate with more than 50 files writes its key file's key
  first, then the others in sorted key order. A document written before 4.68.0 gets the map from the first run that
  finds it by `sourceKey`. `<tool>:sha256:` keys have no source, so identical bytes in two reports make them one
  document. Visible to every reader; not rendered to FHIR. A candidate with more than 100 keys splits the `sourceKey`
  `in` call (the platform takes at most 100 values).
- **Not changed:** what a run does to a found document's attachments. The importer re-adding a file to a document
  she emptied is a known open issue (B-2026-12-02-15), not fixed here.
- **Schema** `json-schemas/hds-file-source-keys.json` (draft-04 and draft-07), tests `[FSK-*]`.
- **Docs:** PROVENANCE.md (index row, new section), DOCUMENTS.md § FHIR and § A document already held, FHIR-MAPPING.md
  § DocumentReference.

## [4.67.0] - 2026-12-02

### Added: AI usage and allowance on the managed store (plan 128 D87)

Design: plan 128 `MANAGED-USAGE.md` (Fable); Fable review of this diff: ship with fixes, all applied (per-writer month
sums, a `service` on both types, `chf` meaning on work with no model call and a rounding rule, `engineVersion`, the
generic `usage/ai-v1` name and `steps`, no CHF cap in v1, a cap of at least 1, `resumed`, `writer` a registered code,
`pricing` with `chf`, the compatibility and retention notes, the hold row's wording). Additive.

- **EventType `usage/ai-v1`**: one record per step of work of an AI service for the person (the HDS Reader: a read, an
  answer that reads again, a preparation), the step's cost records summed: `service`, `writer`, `engineVersion`,
  `task`, `kind`, `model`, `backend`, `device`, `calls`, tokens, `ms`, `chf` with `pricing`, `period` and the writer's
  `monthToDate`. Closed; nothing of a document's content. Written on `:_managed:ai-usage` of open-pryv managed storage.
- **EventType `budget/ai-v1`**: activation and monthly cap in model calls, set by HDS only, one event per change, the
  latest per `service` rules; on `:_managed:ai-budget`.
- **`task-status.holdCode` `monthly-limit`** (CONVERSATION.md § Notice and error codes): a monthly allowance of her
  account is reached; order `paused`, `monthly-limit`, `daily-limit`, `busy`. An app that does not know it shows the
  generic on-hold text.
- **Docs:** AI-USAGE.md (new: the two types, the registered `service` and `writer` codes, what she sees, compatibility,
  retention).

## [4.66.0] - 2026-12-02

### Changed: a dated grid read in one pass (plan 128 D84, C-5)

No schema change (`proposal.time` was already optional); documentation, an example and the tests updated. Design: plan
128 `C5-WHOLE-PAGE.md` (provisional, Fable, D64); Fable review of this diff: ship with fixes, all applied (the writer
rule on a written row, a re-share after `done`, the hand-back conditions, `done` and undated values, the pre-fill
conditions, an old app's view, the tests and an undated example). CONVERSATION.md § A dated grid:

- **Undated values.** A contact may propose a row's values before her `which-row-date` answer: `grid`, `anchor` and
  `proposal` without `proposal.time`. Her app shows them as waiting for their row's day; never confirmable,
  correctable or matched, no answer on them. After her `confirm` the row is proposed again with its days and the
  undated candidates are deleted (one candidate per record). A contact that proposes nothing before the answer stays
  conformant; every released hds-lib already refuses to write such a value (`no-date`).
- **A row's pre-filled day**: the one rule every app uses to pre-fill a row's question from the row above, with its
  conditions; a pre-filled day is never an answer. Replaces "a row that continues the one above is not asked" (never
  built).
- **A day handed back**: a `confirm` the contact cannot keep (written dates, after today, overlapping rows) is voided by
  rewriting the question in place, unchanged (a named exception to R3's "never updated"); the row's values stay
  undated instead of becoming `not-read`. A row set aside (`skip`) keeps its values undated. `not-read` no longer means
  "row not dated"; a reader meeting the older shape shows the day as not kept.
- Writer rule for a `which-row-date` document's values: `proposal.time` only after her counting `confirm`, her day by
  column; a rule for the rewritten question. R10: undated values are deleted with their row's question at `done`.
  `counts.proposed` counts values dated or not.

## [4.65.0] - 2026-12-01

### Added: vaccinations (plan 133 Part C)

Fable review of the design: go with changes, all applied (`concept` widened to Immunization with one shared shape
check, the import key by resourceType, `minLength` on the texts, the profile claims, the import refusals, renderer
first). Fable diff review: ship with fixes, applied. Meaning decided by perki (2026-12-01): a root of its own with
plain consent, one administered dose, codes as received, no undated dose, four fields now. Additive. **Release order:
renderer first** (FHIR-MAPPING.md § Forward compatibility): hds-fhir-js 0.26.0 with the Immunization renderer and
importer, then this pack, then the facade, then the cores' extension options.

- **Stream `immunization`**, a root labelled "Vaccinations" (the consent row; de, it, pt-BR, es drafts), plain: no
  `explicitGrantOnly`, no `consentOptIn`.
- **Item `immunization-coded`** (`type: imported`, `repeatable: unlimited`, no duration) and **eventType
  `immunization/coded-v1`**: one administered dose, never one not given, never a dose that does not count, never one
  with no date. `vaccine` (required, `{ label, codes }`, the lab analyte's shape, codes as the source sent them,
  `hdsId` optional and never written by an importer), `primarySource`, `lotNumber`, `notes`.
- **FHIR:** an `Immunization` block, `code: { from: concept, field: vaccine }`, US Core and IPS profiles; the bare scope
  key `Immunization: ["immunization"]`, locked. The `concept` source now applies to an Observation (with
  `value.kind: lab-result`, unchanged) or an Immunization (no value), nothing else. The Immunization block claims the
  resourceType as its import key. Build checks: `checkImmunizationContent` (the field list, the types, the vaccine
  held deep-equal to the lab analyte, descriptions aside); the concept-shape test shared with the lab items
  (`checkConceptContent`).
- **Docs:** IMMUNIZATION.md (new); FHIR-MAPPING.md § code, § Immunization (new), § SMART scopes, § Forward
  compatibility, § Import, § Build checks; PROVENANCE.md § `related`: a value and its document, read from it **or
  came with it** (an imported result delivered with its report, plan 133 D-M7); PARTIAL-DATES.md: a vaccination is
  never `unknown`.

### Changed
- **Docs, documents from FHIR:** DOCUMENTS.md § FHIR and FHIR-MAPPING.md § DocumentReference no longer say a
  DocumentReference import is not implemented: hds-fhir-js 0.25.0 imports it with `documentFromFhir`, and a
  DiagnosticReport's `presentedForm` through `reportFromFhir`'s `plan.document`; one document per file key (the key
  file is the `application/pdf` file with the lowest file key, else the file with the lowest file key), a
  `DiagnosticReport.identifier` never a `uniqueId`, inline data never in `_raw`.
- **Docs, the import context:** FHIR-MAPPING.md § Import gives `fromFhir`'s real context (`item` the pack item object,
  `itemKey` and `mappings` for the concept-coded lab items, `now`, `defaultCategory` from `reportFromFhir`), and says
  where a DiagnosticReport and a DocumentReference go instead. Fixes B-2026-12-01-22.
- Dev dependencies: eslint 9 to ^10.16.0 and neostandard 0.12 to ^0.14.1 (B-2026-11-27-59); cross-spawn 7.0.6 to 7.1.2
  (GHSA-ghv9-86vm-4v8m), lockfile only. Lint only: no change to the model, the pack or any published file (Fable
  review: ship).

## [4.64.0] - 2026-12-01

### Added: a value handed over by a contact says who read and checked it (plan 128, D76)

Fable review: ship with edits, all applied (a non-`contact` or invalid `hdsExtraction` on an `add` is ignored whole,
her app never writes `person` or `delegate` from a correction; no apply in a managed session; `about` kept without an
anchor when she reads the document; the entry written exactly as the `add` says; wording of `confirmedBy`, `role` and
the reader versions; the release order). Additive. A contact (a professional under her consent) who read her chart with
HDS Reader and checked its values hands each over as a `correction/entry-v1` `add`; the `add`, and the entry she
applies from it, say "read by HDS Reader, checked by {role}" and point at the box of her own chart document.

- **`hdsExtraction.confirmedBy: contact`** (schema `json-schemas/hds-extraction.json`): on the contact's `add`, copied
  as it is onto the entry she applies; never rewritten to `person`.
- **`hdsCuration` `confirm` with `appliedBy: person`** (a fourth closed branch, `json-schemas/hds-curation.json`):
  `role` (the correction's `authorRole` when it counts, else `other`), `basedOn` (the `add`), `recorded`,
  `changed: []`; never `accessId`, `reason` or `replacesModified`. Written exactly when the copied `hdsExtraction` is
  `contact`.
- **CORRECTIONS.md § A value a contact checked:** on an `add` only, event-level `hdsSourceGrid` (only beside an
  `hdsSourceAnchor` whose `eventId` is `about`, her `file/xds-v1` document; the anchor only when the contact read a
  copy of her attachment's bytes, unchanged) and `hdsExtraction`; no `sourceKey`, no candidate id, no row date.
  § Applying: what her app copies, the `hdsCuration`, `hdsDocumentValues` best effort, never `hdsPrintedIn` for a
  related document; an `hdsExtraction` that is not `contact`, or fails its schema, is ignored whole (a plain `add`);
  in a managed session a checked `add` is not offered to apply; a contact writes one only once her apps read 4.64.0.
  Two examples. PROVENANCE.md (the keys, § A contact checked a value she applied), CONVERSATION.md
  (a pointer).
- `correction/entry-v1`, `message/hds-conversation-v1` and `message/hds-reader-v1` unchanged.
- Tests `[RDR-KEY-3]`, `[RDR-KEY-5]`, `[CUR-KEY-4]`, `[CUR-KEY-9]`, `[CUR-KEY-10]`, `[CUR-KEY-11]`, `[COR-PRV-1..4]`.

## [4.63.0] - 2026-11-30

### Added: a delegate confirms a value before it is written (plan 128, D69)

Fable review: ship with edits, all applied (the "originally read by" and "Restore my value" rules, the wording of
`confirmedBy` and `corrected`, the FHIR mapping as a creating Provenance with a verifier agent, test pins). Additive. An
account delegate acting for her account (managed session) who declared a role may confirm or correct a document
conversation's proposed value; the value says so.

- **`hdsExtraction.confirmedBy: delegate`** (schema `json-schemas/hds-extraction.json`). `person` stays hers only; a
  delegate is never stamped `person`, whatever its role.
- **`hdsCuration.activity: confirm`** (un-reserved; schema `json-schemas/hds-curation.json`, a third closed branch):
  `role` (the role declared), `appliedBy: curator`, `accessId` (the event's `createdBy`), `recorded`, `changed: []`;
  never `reason`, `replacesModified` or `basedOn`. Written at create, nothing replaced, no history needed. Trusted only
  when `createdBy` = `accessId`. A 4.59.0 to 4.62.0 reader shows it as "Checked by {role}". The top-level `required`
  no longer lists `reason` (the `correct` branches still require it), and `changed`'s `minItems: 1` moved into them.
  Reserved: `amend`, `verify` (a check of a value already written), `retract`.
- **CONVERSATION.md § A delegate in the conversation:** answers questions; confirms and corrects with a declared role
  only; `not-mine` refused once a value of the document is written; no "replace her records with the document's"; the
  first grant to a contact (`consent/scope-update-cmc`) is hers, an HDS app never attempts it from a delegated token
  (the platform refuses it, seen on demo); `hdsDocumentValues` and `hdsPrintedIn` written in the managed session as in
  hers. PROVENANCE.md (the two keys, the index keys' writers), DOCUMENTS.md (a delegate shares on a granted child),
  CORRECTIONS.md (the role).
- Tests `[CUR-KEY-8]`, `[CUR-KEY-9]`, `[CUR-KEY-4]`, `[CUR-KEY-6]`, `[RDR-KEY-5]`, `[RDR-KEY-6]`.

## [4.62.0] - 2026-11-30

### Added: `settings/preferred-instrument`, the default instrument of an item (B-2026-11-21-12)

Fable review: ship with edits, all applied (reader rules, per-app scope, registry sentence, wording).

- **New event type `settings/preferred-instrument`**, written by hds-lib HDSSettings (2.91.0) for the dynamic setting
  `preferred-instrument-<itemKey>`, content `{ itemKey, value }`, closed envelope. `value` is an instrument `id` as on
  `clientData.hdsInstrument` (`^[A-Za-z0-9_-]{1,64}$`): unlike its two siblings, whose value belongs to the app, this
  shape is the model's. The entry form of the item starts with that instrument while the person still has it (it is in
  the reader's list of her instruments); otherwise the setting counts as none. A reader never clears it on its own and
  ignores a value that is not an id. Only a named instrument is kept. A setting of the writing app; ids are account-level.
- **`rememberNever`** gains the prompt id `instrument:<item key>` (the offer to keep the instrument chosen in a measure's
  entry form); "ask again" removes it with the other forms.
- PROVENANCE.md § `hdsInstrument` describes the default and says the future registry carries no per-item default;
  `settings.yaml` names the third dynamic type. Tests `[DSET-DYN-4]`, `[DSET-SET-2]`.

Additive: one event type, a description. No item, stream or existing type changes; a minor release.

## [4.61.0] - 2026-11-30

### Added: LOINC Hiking accepted on import (plan 133)

- `activity-hiking` and `activity-hiking-intensity`: LOINC `LA26655-3` "Hiking" (answer list LL4118-7 "Outdoor
  activities") as `alsoMatch`, import only. The rendered coding stays `https://hds.ngo/fhir/CodeSystem/activity|hiking`.
  LA status not verified locally (B-2026-11-27-3); the code and its display are in LOINC 2.83's answer list table.
  No key, stream, eventType or exported code changes. hds-fhir-js adds the same `alsoMatch` to its draft mappings
  (`check:pack`). Fable review: ship.

## [4.60.0] - 2026-11-30

### Added: why a document is on hold, `task-status.holdCode` (CONVERSATION.md, B-2026-11-30-12, plan 128 SUB-F)

Fable review: ship with edits, all applied. Additive: one optional field in the conversation alert's `hds` block.

- **`holdCode`** on a `task-status` `on-hold`, a code like `errorCode` (vendor `x-` codes allowed), never a message:
  `daily-limit` (a reading limit, hers or everyone's, that resets at least once per 24 h; no day or hour promised),
  `busy` (the reading service is busy or briefly unavailable), `paused` (reading paused; no time promised). Names no
  service, provider, limit value, count or reset time (R6). Several reasons: the longest (`paused`, `daily-limit`,
  `busy`). A document that needs more than a whole limit is never `daily-limit`. A new reason may be posted within the
  status rate limit; the code is the reason when posted, never a promise. Readers: absent or unknown, the generic text;
  ignored on any other status.
- Schema `json-schemas/hds-conversation-alert.json` (`src/schemas/conversationAlert.js`). Tests `[CNV-HOLD-1]`,
  `[CNV-DOC-9]` (the hold table), `[CNV-SHAPE-2]`.

## [4.59.1] - 2026-11-30

Patch, documentation only (B-2026-11-30-10, plan 128 SUB-F).

### Changed

- CONVERSATION.md § A dated grid: **a code without its frequency is not a `not-read`.** A Creighton observation proposed
  without `source.annotations.frequency` has no frequency read in its box; everything in the box is proposed, so the
  contact writes no `not-read` for it, and her app says so on that value, never that the box was not read. `not-read`
  keeps its two meanings (nothing of the box proposed; part of it), told apart from the box's proposed values as before.
  A first draft (an optional `notRead` sub-code, 4.60.0) was dropped on the Fable review: the fact belongs on the
  proposed observation, and a stored sub-code would duplicate what readers already derive. Test `[CNV-GRID-FREQ]`.

## [4.59.0] - 2026-11-29

### Added: `clientData.hdsCuration`, a third party curated a value (PROVENANCE.md, plan 128 SUB-F, D66)

Design by Fable (D64, PRO-CURATION); Fable review: ship with edits, all applied (no `note`, `amend` and `verify`
reserved, `replacesModified` required for a curator, `changed` widened, closed branches, the null and re-run rules).
Additive: one documented `clientData` key with a published schema; no eventType or item change.

- **`clientData.hdsCuration`** on a value event: `activity` (`correct`; `amend`, `verify`, `confirm`, `retract`
  reserved), `role` (`professional-role`), `appliedBy` (`curator` with `accessId` and `replacesModified`, `person` with
  `basedOn`), `recorded`, `reason` (`misread`, `entry-error`, `method-rule`, `date-misplaced`, `other`), `changed` (1 to
  6 of `type`, `content`, `time`, `duration`, `streamIds`, `clientData`). No free text. Describes the current version;
  the value replaced is the event history's version, never copied into the key; a writer that changes the value
  without curating writes `hdsCuration: null`; a `sourceKey` re-run never overwrites a curated value; "Restore my
  value" walks back to the latest version without the key. A reader trusts a curator's key only when `modifiedBy`
  matches `accessId`. A reading program never writes or reads it. FHIR: `Observation.status` corrected and a
  `Provenance`, not exported.
- Schema `json-schemas/hds-curation.json` (`src/schemas/clientDataKeys.js`), draft-04 and draft-07.
- CORRECTIONS.md: applying a `change` writes it (`appliedBy: person`, `basedOn`, the comment never copied); a direct
  curation is not a correction, and no app requests `contribute` on a clinical stream to curate. PROVENANCE.md:
  `hdsExtraction` "as created" and `hdsSourceGrid` "kept" name the curation.
- Tests (`tests/curation.test.js`): `[CUR-KEY-1..7]`; `[RDR-KEY-6]` and `[RDR-KEY-7]` count the new example and file.
## [4.58.1] - 2026-11-29

Patch, documentation only: a clarification of how a cycle day is counted, implemented by hds-lib 2.86.0 and later.

### Changed

- **MENSTRUAL-CYCLE.md, cycle day:** an event known only to the day (`hdsTimePrecision` `day`) is on the UTC date of
  its `time` (and a span on the UTC date of its end), whatever the patient's zone; any other event on its date in the
  patient's zone; "today" is always the patient's local date. It restates PARTIAL-DATES.md "Read the calendar fields
  in UTC" for the cycle helpers, and names the sources that write `day` (Mira, FEMM, Read Your Body, Cyclefem) and
  the timed facts they keep (B-2026-11-27-56).

## [4.58.0] - 2026-11-28

Minor, additive: fertility charting in FHIR, phase 2 (plan 133), two "unspecified" options (B-2026-11-27-55) and the
consent label check fix (B-2026-11-28-10). hds-fhir-js 0.23.0 renders the two new value kinds; 0.22.0 and older serve
the cervical fluid and the cervix generically and the other phase 2 blocks as mapped (checked), so the pack can ship
first.

### Added

- **Value kind `vector`**: an object eventType `{ vectors, source }` as one component per dimension (valueQuantity,
  unit `1`), no `value[x]`, and `source` as the extension `https://hds.ngo/fhir/StructureDefinition/vector-source`
  (sub-extensions `method`, `reading`, `annotations`, `modelVersion`, `engineVersion`). The block names every dimension
  (`components`: dimension → coding). Build checks: an Observation with a static code, no `alsoEmit`, `split` or
  `effective`; one eventType holding exactly `vectors` and `source`, `source` exactly the five fields (the field-list
  guard, twin of hds-fhir-js `check:pack`), every dimension a number from 0 to 1; components exactly the dimensions,
  codes unique and none the block's code or the HDS item coding.
- **Value kind `coded-components`**: a composite of selects as one coded component per field stated
  (`components`: field → `{ code, options }`). Build checks: an Observation with a static code, no `alsoEmit`, `split`
  or `effective`; every component a `select` composite field with every option mapped, answer codings unique per
  component, component codes unique and none the block's code; no HDS item coding.
- **Option marker `unspecified: true`** on a `select` option: an answer that states the observation without its grade
  or detail. Readers matching a number to its nearest option leave it out; a form hides a marked option of a numeric
  select (a scale) and offers a marked option of a string select.
- **Nine `fhir` blocks, all `Observation|fertility`:** `body-vulva-mucus-inspect` (SNOMED CT 364286003, `vector`,
  `cf-*` codes of the HDS fertility system), `body-vulva-mucus-inspect-count` (`{#}`), `body-vulva-cervix-position`
  (SNOMED CT 364279006, `coded-components`: 364282001 firm 289774005 / soft 289773004, 248924005 closed 281128000 /
  open 281127005, HDS codes for height, tilt and the three medium answers), `fertility-cycles-average-length`
  (161716008, `d`), `-average-period` (161715007, `d`), `-average-luteal-phase` (HDS item coding, `d`),
  `-average-peak-day` (HDS item coding, `{cycle-day}`), `fertility-cycles-regularity` (364307006: 302757007,
  80182007, HDS `no-current-periods`) and `fertility-ttc-duration` (HDS item coding, HDS `ttc-<option value>`).
  `references.snomed` on the mucus, cervix and the two SNOMED CT averages.
- **`consentOptIn: true`** on the 8 new grant roots (`body-vulva-mucus-inspect`, `body-vulva-cervix-position`, the four
  `fertility-cycles-average-*`, `fertility-cycles-regularity`, `fertility-ttc-duration`): 18 fertility rows offered
  unticked. `scopes.lock.json`: the 8 streams under `Observation|fertility`, the mucus stream with its two items.
- **`body-vulva-bleeding` option `0.5`** "Bleeding (amount not stated)" / "Saignement (intensité non précisée)", listed
  last, `unspecified: true`, SNOMED CT 289530006 Bleeding from vagina. Period-level for hds-lib `cyclePhaseAt` and
  doctor-dashboard `cycleModel` (above 0.14). Importer-only for now.
- **`fertility-sexual-activity` option `unspecified`** "Intercourse, protection not stated" / "Rapport sexuel,
  protection non précisée", `unspecified: true`, SNOMED CT 70256003 Finding of sexual intercourse; added to the
  `reproductive-sexuality/detailed` enum. A writer validating against an older pack refuses it until its re-pin.
- es, it, pt-BR, de drafts for the two option labels.

### Changed

- **Streams relabelled:** `body-vulva-mucus` "Vulva Mucus" → "Cervical fluid" (fr "Glaire cervicale" unchanged),
  `body-vulva-mucus-inspect` "Vulva Mucus Inspect" → "Cervical fluid observations" (fr "Observations de la glaire
  cervicale"); `name` follows `label.en`. The consent row reads "Cervical fluid › Cervical fluid observations". The
  four locale entries carry the new English, as drafts.
- devNotes of `fertility-cycles-regularity` and `fertility-ttc-duration` name their codes (they said "no fhir block").
- FHIR-MAPPING.md (value kinds, the HDS fertility system now answer and component codes, the extension, import, build
  checks, forward compatibility), MENSTRUAL-CYCLE.md (the `0.5` option and its period-level rule, phase 2 table,
  recalled summaries), CERVICAL-POSITION.md (the SNOMED CT findings and the FHIR table).

### Fixed

- `checkConsentLabels` and `checkConsentLabelLocales` follow the hds-fhir-js rule: a root is named by its own label, a
  child's parent prefix by the parent's own label first (B-2026-11-28-10).

## [4.57.0] - 2026-11-28

Minor, additive: one option value (B-2026-11-27-60, perki's decision of 2026-11-28).

### Added

- **`profile-sex` option `other`** { en "Other", fr "Autre"; de, es, it, pt-BR drafts }, the third value HealthKit
  `biologicalSex` has. FHIR renders it as `Patient.gender` `other` (administrative-gender). `notSet`, which the
  eventType also admits, stays out: having no event already means not set. Writers that check options (hds-mcp-js
  since 0.29.1) accept `other` once they load this pack; the account app and hds-webapp offer it at their next re-pin.
- **Eligibility** (hds-lib `researchEligibility`): a stored `other` under an `in` rule on `profile-sex` is now `not-met`
  (it was `no-data`, which asked the fallback question), and a rule may name `other` in its `values`.
- ELIGIBILITY.md, FHIR-MAPPING.md and PROFILE.md say so; an imported `Patient.gender` `other` lands on the option.

## [4.56.3] - 2026-11-28

Patch, documentation only. No key, type, option value or schema change.

### Fixed

- `AGENTS.md` and `documentation/DESIGN-NOTES.md` follow the severity label rule SYMPTOMS.md already states
  (B-2026-11-27-47): an incoming "Severe" is `0.75` whatever its source. Apple HealthKit's 4-level scale is
  `0.0 / 0.25 / 0.5 / 0.75` (it was `… / 1.0`), a 3-level severity source is `0.25 / 0.5 / 0.75` (it was `… / 1.0`), and
  AGENTS.md no longer recommends mapping Apple's Severe up to `1.0`. DESIGN-NOTES rule 2 says only the 5-level family's
  ceiling is `1.0`; the 3-level relative row (`wellbeing-sex-drive`, `nutrition-appetite`) stays its own row, and
  `<activity>-intensity` (`0.25 / 0.5 / 1.0`) is listed as an exception. Fable-reviewed.

## [4.56.2] - 2026-11-28

Patch. The definitions carry `en` and `fr` only (B-2026-11-28-9). The published texts are the same in every locale: no
key, type, option value, schema or text change; only the key order inside some text maps differs.

### Changed

- **Texts of other locales moved out of the definitions** into `definitions/l10n`, as drafts (`"status": "draft"`) with
  their English source, so that each one carries its review mark like every other locale text. Until now they shipped
  with none, and a reader of the pack could not tell them from a reviewed text:
  - `es.json`: items `body-blood-coded`, `body-urine-coded`, `body-csf-coded`, `consent-record`, `document`,
    `entry-correction`, `genetics-variant` (label, description), `other-name` (label, description, composite labels and
    its five `use` options); streams `entry-corrections`, `other-names` (label, description); vocabularies `lab-result`
    (11 values) and `professional-role` (9);
  - `de.json` and `it.json`: the 46 document-kind labels (45 kinds, 1 detail kind).
- **The build refuses a text of a locale other than `en` and `fr` in the definitions** (`checkInlineLocales`,
  `src/l10n.js`), naming each one by locale, published file and path (the key its entry takes in the locale file).
  Tests L10N16, L10N17.
- L10N.md: the rule and the move (it said the inline `es` stays); DOCUMENTS.md: the planned `document` item without
  `es`, and where the document-kind de and it labels live.

## [4.56.1] - 2026-11-28

Patch. Texts no locale file translated (B-2026-11-28-6), and a build check that keeps them translated. No key, type,
option value or schema change.

### Added

- **Locale drafts** (`"status": "draft"`, machine translation, Fable-reviewed) for texts that read English (or only
  inline `es`) in it, pt-BR and de:
  - streams `hds-research`, `hds-research-eligibility`, `hds-research-topics` (label and description; es too: they had
    en / fr only), `entry-corrections`, `other-names` (label and description; their inline `es` stays in the
    definitions);
  - items `entry-correction` and `other-name` (label, description, `other-name` composite labels and its five `use`
    options);
  - `treatment-basic` composite labels `name`, `count`, `notes` (es too);
  - vocabularies `lab-result` (11 values), `professional-role` (9) and `research-topic` (15; es too).
- **`checkConsentLabelLocales`** (`src/l10n.js`, run by the build): a stream whose consent-screen label (its only active
  item's, else its own) has no text in a locale of `definitions/l10n` fails the build, listing every such stream. A
  label held in `do-not-translate.json` (the licensed questionnaires) is exempt. Tests L10N14, L10N15.

### Changed

- `treatment-basic` composite labels carry `fr` (they were English only): "Nom du traitement", "Nombre de fois (au cours
  de la vie)", "Notes" (part of B-2026-11-19-6 B-32).
- L10N.md: the new build check; `datasources.json` and the eventType `extras` unit names stay untranslated for now
  (technical texts), an open decision.

## [4.56.0] - 2026-11-28

Minor. A new locale: German (B-2026-11-27-46).

### Added

- **`de`, a sixth full locale**: `definitions/l10n/de.json`, the same paths es / it / pt-BR translate (streams, items
  with their descriptions and option labels, eventTypes, vocabularies, document-kind descriptions, the cervical-fluid
  and mood converter sidecars `converters/{key}/l10n-de.json`, app streams). The document-kind labels keep their `de`
  in the definitions. Swiss Standard German (`ss`, formal *Sie*, Swiss clinical terms: Austritt, Zuweisung, Spital,
  ALAT / ASAT, Quick-Wert). **All drafts** (`pack.json` `l10n.de.status: "draft"`, machine translation, Fable-reviewed,
  not yet reviewed by a German-speaking clinician): a reader that shows texts to a third party reads that mark.
  Licensed questionnaires (`do-not-translate.json`) stay English, as in the other locales.
- `src/l10n.js` `LOCALES` accepts `de`. hds-lib `supportedLocales` does not offer `de` yet; the SMART consent screen of
  the cores does (hds-fhir-js extension options carry every language of a label), at the next re-pin.

### Changed

- L10N.md: six full locales; the German orthography rule; pack size with `de` (1.84 MB raw, 241 KB gzip); a seventh
  locale, not a sixth, now goes to files loaded on demand.

## [4.55.2] - 2026-11-28

Patch. Texts only, no key, type, option value or schema changes (audit pass 2, rows of B-2026-11-19-6).

### Changed

- **Descriptions that described the search widget** (B-33): `condition-coded`, `finding-coded`, `procedure-coded`,
  `treatment-coded`, `allergy-coded`, `medication-intake-coded` now say what the entry is ("A diagnosis a clinician
  gave you.", "Something found during surgery or on imaging."), en and fr; es, it, pt-BR drafts updated.
- **Units out of descriptions** (C-36, the DM-17 rule): `fertility-cycles-average-length`, `-average-period`,
  `-average-luteal-phase` no longer say "in days"; locale drafts updated.
- **Deprecated vulva items** (B-34): `body-vulva-mucus-stretch` and `body-vulva-wetness-feeling` descriptions say they
  are deprecated and point to the cervical-fluid observation; the option label "No Strech" is now "No stretch".
- **`dose/*` eventType descriptions** (D-24): drops, puffs, applications and suppositories name the unit only. The
  mood vector's `source.key` example names existing methods (`mira`, `appleHealth`), not the removed `hds`.

### Documentation

- BLOOD-CHEMISTRY.md stream tree lists `body-blood-esr` (A-22). AGENTS.md: key qualifier as a suffix for new keys
  (A-21), the bleeding and menstrual-cup anchor exception (B-36), the read-list and tree name every domain doc (B-38).
  L10N.md: where locale texts go (A-23). ENCOUNTER, CONDITION, SKIN, SYMPTOMS, PHYSICAL-ACTIVITY, MOOD, QUESTIONNAIRE,
  MENSTRUAL-CYCLE and TAGS docs now agree with the definitions (B-38, C-45 to C-48).

## [4.55.1] - 2026-11-27

Patch. A label only (plan 144, Bug C).

### Added

- **`documents` root `label`** { en "Medical documents", fr "Documents médicaux"; es, it, pt-BR drafts }. The item
  `document` still names the root alone ("Medical document"); a consent naming a filing stream prefixes the parent's
  own label, which the root lacked, so it read "Medical document › Clinical documents". hds-lib `dataName` (qualified)
  and the account app read the parent's stream label first.

## [4.55.0] - 2026-11-27

Minor. Plan 133 (DESIGN-SYMPTOMS.md v2, DESIGN-FERTILITY.md v2 phase 1, perki's decisions of 2026-11-27). **Renderer
first:** the hds-fhir-js release that knows the two categories, the two component fields and `event-date` is released
before this pack; then the facade pin, then each core's extension options (FHIR-MAPPING.md § Forward compatibility).

### Added: symptoms as FHIR Observations (`Observation|symptom`)

- **Category `symptom`** in a new HDS system, `https://hds.ngo/fhir/CodeSystem/observation-category` (HL7 has no
  symptom category; the system also names `hds-item`, the generic rendering's category, which the build now refuses as
  a key). Import also accepts `survey`, `exam` or none (`alsoMatchCategories`).
- **101 blocks** on the 51 `symptom-*` leaf streams: the 50 pairs are LOINC `75325-1` "Symptom" with the finding as a
  `fixed-coded` value and, on the `-severity` item, a `64750-3` "Severity of symptoms" component answered from
  LL4051-0 (None, Mild, Moderate, Severe, Extreme; "Slight" renders as Mild), naming its presence twin;
  `symptom-pain-severity` is `coded` under `38208-5`. `effective: { from: span }`, `profiles: {}`. Cramps renders
  `55300003` Cramp (Stomach cramps, Menstrual cramp import only), sore throat `267102003` (Pain in throat import only),
  hot flashes `https://hds.ngo/fhir/CodeSystem/symptom|hot-flashes` (a new HDS code system; the menopausal,
  non-menopausal and male hot flash disorders import only). Oily hair (4.52.0, after the design) is mapped with the
  family (`67295004` Greasy hair).
- **`fixed-coded` component fields:** `component.alsoMatch` (option → answer codings accepted on import only: the SNOMED
  CT severities by label, so an incoming "Severe" is 0.75, and LA11910-9 Slight, LA13958-6 Very severe) and
  `component.negation` (`{ option: "0", code: 111551-8 "Symptom absent" }`: the zero grade renders as that code with
  the finding as value and no component; the HL7 validator accepts it, hds-fhir-js `validate:fhir` on tx.fhir.org, US
  Core and IPS, 2026-11-27; both zero shapes import). Build checks: alsoMatch keyed by options, its codings unique in
  the item; the negation option an option, its code not the block's, reserved like the shared code (never an import
  key, one category, value keys under it too); every block with a component sharing a code carries the same negation,
  or all none.
- **Corrected `references.snomed`** of the symptom items to the rendered concept (cramps was 21522001 Abdominal pain,
  gas 271835004 a distension, hair growth 66520009 Female hirsutism, and the pairs that asserted two concepts), and
  **added** on the 47 presence twins that had none, the same concept as their `-severity` item (hot flashes render an
  HDS code: neither item carries one).
- Not opt-in: the 51 rows are offered ticked.

### Added: fertility charting as FHIR Observations (`Observation|fertility`, phase 1)

- **Category `fertility`** in the same HDS system.
- **New value kind `event-date`**: `valueDateTime` is the event's own date. `fertility-cycles-start` is LOINC `8665-2`
  "Last menstrual period start date", `fertility-cycles-ovulation` `11976-8` "Ovulation date" (`references.loinc`
  added); both accept `social-history` and `exam` on import. Build check: an Observation with a static code, a
  no-content item, no `alsoEmit`, `split` or `effective`.
- **Value-less markers** on the HDS item coding: period end, fertile window (`effective: { from: span }`), mucus peak
  day, LH peak day, genital contact, brown or dark bleeding (289537009 import only), miscarriage bleeding; clots
  `289532003` and postpartum bleeding `289576005`. Frozen once shipped. The HL7 validator accepts them, and the
  `valueDateTime` under `8665-2` and `11976-8` (US Core and IPS; no Swiss flavour in the script).
- **`body-vulva-bleeding`** (seven grades), **`body-vulva-menstrual-cup`** and **`fertility-sexual-activity`**
  (`364316005`) as `coded`, with a new HDS answer system `https://hds.ngo/fhir/CodeSystem/fertility` (bleeding,
  cup fill, intercourse variants, `ovulation-test-high`); 9126005 spotting and 289539007 moderate bleeding import only.
- **The home tests under `Observation|laboratory`:** `fertility-test-pregnancy` `2106-3` (`80384-1` import only,
  `references.loinc`/`loincMethod` added), `fertility-test-opk` the HDS item coding; SNOMED CT Negative, Indeterminate,
  Positive (Not detected, Equivocal, Detected import only); lab profiles.
- **`fertility-test-opk` option 0.5 "High (approaching peak)"** (fr "Élevé (approche du pic)"; es, it, pt-BR drafts),
  the value HealthKit's `estrogenSurge` already writes. Additive.
- **Opt-in:** `consentOptIn` on the 10 fertility grant roots, the two home tests and the five quantitative urine
  hormones `body-urine-hormones-lh`, `-e3g`, `-pdg`, `-fsh`, `-hcg` (17 rows offered unticked; LH, E3G, PdG and FSH were
  offered ticked before, a grant already given keeps reading them). `body-vulva-bleeding` gets a stream description in
  every pack language (en, fr; es, it, pt-BR drafts, AI-written and unreviewed): its row also grants clots, brown,
  postpartum and miscarriage bleeding. No German: `de` covers document kinds only (L10N.md, B-2026-11-27-46).

### Added: build checks

- An Observation block without `value` only on an item whose eventTypes hold no content (the renderer would drop it).
- A `consentOptIn` grant root whose subtree holds other mapped streams carries a description in every language of the
  pack (`npm run build`).
- `fixed-coded` blocks with a component sharing a code carry the same `component.negation`, or all none.

### Lock

`scopes.lock.json`: 51 streams under `Observation|symptom`, 14 under `Observation|fertility` (10 roots and the 4
bleeding qualifiers), 2 more under `Observation|laboratory`. Permanent.

### Docs

FHIR-MAPPING.md (Symptoms and Fertility charting paragraphs, the HDS category, symptom and fertility code systems,
`event-date`, the component fields, Import, Forward compatibility, Build checks); SYMPTOMS.md (HDS rendering in FHIR;
the stale bloating codes and the nonexistent HL7 `symptom` category removed; Apple "Severe" now maps by label to 0.75,
closing the doc side of B-2026-11-27-47); MENSTRUAL-CYCLE.md (§ FHIR / HL7: the rendering, imported starts are recalled
dates, `11976-8` is an OB dating term).

## [4.54.0] - 2026-11-27

Fable review: go with changes, applied (canonical-case language keys, the notes below, the closed settings envelopes
explained, the dynamic types named in `settings.yaml`, the counts).

### Added: the settings types hds-lib writes, `settings/preferred-display` and `settings/preferred-input` (B-2026-11-25-17)

hds-lib `HDSSettings.setDynamic` stores the dynamic settings `preferred-display-<itemKey>` and `preferred-input-<itemKey>`
(the charting method, the stamp input, a remembered unit or input method, the practitioner's view preferences) as events
of these two types, which the pack did not declare. Both are now declared with the content hds-lib writes, exactly:
`{ itemKey, value }`, both required, nothing else. `itemKey` is the key after the prefix (an item key, a converter model
key or an app-defined view key such as `cervical-cycle`), a non-empty string. `value` is any JSON value but `null`: its
shape belongs to the app that sets it, and a null clears the setting, which deletes the event. The envelope is closed on
purpose, being hds-lib's own, unlike the app-owned settings types kept open by `[DSET-SET-1]`. Additive (minor). Not
entries of `definitions/settings/settings.yaml`, which lists the typed settings with their default (a dynamic setting has
neither a fixed key nor a default); its header comment now names the two types, so a `pack.settings` reader knows of them.

### Changed: a coded lab result's analyte name takes any language (B-2026-11-26-3)

`lab-result/coded-v1` → `analyte.label` accepted `en` (required), `fr` and `es` only, so a test name could not be stored
in Italian, Brazilian Portuguese or German. Its keys are now any BCP 47 language tag in canonical case,
language[-Script][-REGION] (`patternProperties` `^[a-z]{2,3}(-[A-Z][a-z]{3})?(-([A-Z]{2}|[0-9]{3}))?$`: `pt-BR`,
`zh-Hant`, `es-419`; `pt-br` or `zh-hant` refused), still closed to any other key, each a non-empty string, `en` still
required. **Writers:** the cores do not validate HDS event types (AGENTS.md § What the cores actually enforce); only a
client validating its content against an earlier pack refuses a label key other than `en`, `fr`, `es`. Such a writer
must be on this pack (or later) before it writes `it`, `pt-BR`, `de` or another language; until then, keep to `en`,
`fr`, `es`. **Readers** do not break; a language shows only where the reader's hds-lib supports it (`localizeText`
supports `en`, `fr`, `es`, `it`, `pt`, `pt-BR`), the others fall back as any localized text does. The key set is a
subset of the keys hds-fhir-js `localized` keeps on export as `translation` extensions (`LANGUAGE` in `render.ts`,
`^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$`), and the build check of the `lab-result` kind (`src/fhir.js`, `[FHIR-LABC-4]`) now
holds the label to `en` plus exactly this pattern, each `{ type: string, minLength: 1 }`, closed. hds-fhir-js import
still keeps only `fr` and `es` from a FHIR `translation` extension (`src/import.ts`), to open in its own release.

### Fixed: pt-BR, one name for the cervical-fluid observation (B-2026-11-27-33)

The pt-BR stream `body-vulva-mucus-inspect` read "Inspeção do muco vulvar" while its item reads "Observação do muco
cervical" and its parent "Muco cervical", so the consent screen and the app named one thing twice. The stream label is
now "Observação do muco cervical"; its sibling `body-vulva-mucus-stretch` goes from "Elasticidade do muco vulvar" to
"Elasticidade do muco cervical", as in es and it. Both stay drafts. es and it had no such split.

### Docs

AGENTS.md and README.md: the count of HDS event types (98).

## [4.53.0] - 2026-11-27

### Changed: legacy mirror refreshed to pryv/data-types 1.4.0; untimed glucose label; docs (B-2026-11-19-4 DM-1, B-2026-11-19-6)

Minor: seven event types added by the mirror; everything else is labels, descriptions and docs. No key, stream id or
eventType changes.

- **`eventTypes-legacy.json` mirrors pryv/data-types 1.4.0** (358 → 365 types): `audit-log/access`, `audit-log/account`,
  `audit-log/account-auto-deletion`, `audit-log/external-id`, `audit-log/mfa`, `audit-log/oauth`, `audit-log/sso`
  (server-written audit records; no HDS writer), and a reworded `consent/member-revoke-cmc` (`state` description, a new
  `reason` property description; platform-written, not in the HDS CMC list). No removal. Still 13 `*-cmc` types, no
  `$ref`. **Source:** the published document (`pryv.github.io/event-types/flat.json`, byte-identical to
  `api.pryv.com/event-types/flat.json`), fetched and re-fetched 2026-11-27: sha256
  `bc3041fd820cf24998893afdc64f038a1f48a42c7e935849d37ee1025d802702`, 177,566 bytes, `last-modified` 27 Nov 2026
  14:04:27–28 GMT (etag `"6b098deb-2b59e"` / `"6b098dec-2b59e"`, the CDN edges differ by a second). It matches **no** `dist/flat.json` on pryv/data-types `master`: `master` (`6d3a2bb`, 2026-11-26)
  already carries further changes its commits call "the unpublished 1.4.0" (account transfer fields on
  `audit-log/account-auto-deletion`). The mirror follows what the cores validate against, the published URL; expect a
  second 1.4.0 content, which the version-string upstream check will not flag.
- **DM-1: `body-blood-serum-glucose-random` is labelled "Glucose (untimed)" / "Glycémie (jeûne non précisé)"** (was
  "Glucose (random)" / "Glycémie (non à jeun)", which asserted *not fasting* on every result whose report simply did not
  say). Now the same wording as its insulin twin `body-blood-serum-insulin`; stream name, es, it, pt-BR aligned, and es /
  it say "fasting not specified" for both twins ("ayuno no especificado", "digiuno non precisato"; was "moment not
  specified"). Both twins' descriptions now state the real criterion, "when the report does not say whether you were
  fasting" (was "measured at any time of day"), in all five languages; BLOOD-CHEMISTRY.md and the yaml comment say
  untimed. The key and SNOMED 167086002 ("random") reference stay (keys are permanent). Plan 128 D25: fasting only when
  printed, otherwise untimed. Existing accounts keep the old stream name until a consumer syncs names.
- **DM-17: no unit in item descriptions:** `body-blood-pressure`, `body-heart-rate`, `body-oxygen-saturation`,
  `body-semen-volume` (en, fr, es, it, pt-BR). The unit is the eventType's.
- **DM-18: README and AGENTS counts** refreshed (369 items, 300 active; 28 roots, 356 streams; 96 HDS and 365 legacy
  types; the per-file table gains the six files added since 2026-10-28); README example `Kg` / `Lbs` → `kg` / `lb`.
  AGENTS: 12 cervical-fluid methods, not "15+" (D-29).
- **C-44: a composite field's `canBeNull: true` means "may be omitted"**, never JSON `null`: true of all 41 such fields,
  none required by its schema nor typed `null` (hds-forms-js deletes the key; no writer sends null). Stated in AGENTS
  after § `type: system` items and pinned by `[ITCN-1]`; `delivery/composite-v1` `neonatalDeathDays` description no
  longer says "Absent / null". AGENTS § mirror refresh step 3: record sha256, size, etag and last-modified when the
  published document matches no upstream commit.
- Fable review: go with changes, all applied (test fixed to call `eventTypesById()`, null check added, stale counts in
  `eventTypesLegacyMirror.test.js`, "random" leftovers, descriptions and es/it parity).

## [4.52.0] - 2026-11-27

### Added: mood swings and oily hair or scalp as symptoms (site-agents#68, #69)

An intake form's premenstrual checklist had two boxes with no item, "Mood swings" and "Greasy Hair", hidden in the form
since. Additive (minor): two streams, four items, no eventType. The items are not PMS-specific; no key carries the
premenstrual context yet. Fable review: go with changes, applied.

- **Stream `wellbeing-mood-swings`** ("Mood swings") under `wellbeing`, after `wellbeing-mental-distress-stress`: beside
  the mental-distress items, not under them (not a validated distress rating). Items **`wellbeing-mood-swings`**
  (presence, `activity/plain`, checkbox, `deprecated: true` as every symptom presence marker: hidden from pickers,
  written by presence-only sources) and **`wellbeing-mood-swings-severity`** (`ratio/proportion`, the 5-level symptom
  scale None / Slight / Moderate / Severe / Extreme). `wellbeing-mood` (`mood/5d-vectors`) holds a state, not its
  variability. SNOMED `18963009` "Mood swings (finding)" (synonyms "Labile mood", "Emotional lability"). A "Mood
  swings" tag from any source and Apple HealthKit `moodChanges` write it; no mood converter method carries that label.
  The stream id is string-prefixed by `wellbeing-mood`: no consumer reads a stream's parent from its id outside
  `documents-…` (hds-lib walks the tree), checked in hds-lib-js, hds-webapp, doctor-dashboard, hds-react-timeline,
  hds-forms-js and the bridges.
- **Stream `symptom-dermatological-hair-oily`** ("Oily Hair") under `symptom-dermatological`, after hair growth. Items
  **`symptom-dermatological-hair-oily`** (presence, `activity/plain`, `deprecated: true`) and
  **`symptom-dermatological-hair-oily-severity`** (`ratio/proportion`, `severity5`), the shape of
  `symptom-dermatological-hair-loss` and its severity variant. Not `body-skin-oily` (skin). SNOMED `67295004` "Greasy
  hair (finding)" (synonym "Oily hair"; no concept names the scalp). Cross-system match: Clue's Hair "Oily".
- SNOMED codes verified active in snomed-db (International 20260201), each a `(finding)`. No LOINC, as on the siblings.
- **Root `wellbeing` `description`** (consent screens) names the new child: "Your mood and mood swings, …" / "Votre
  humeur et vos sautes d'humeur, …"; es, it, pt-BR updated with it.
- Translations es, it, pt-BR of the four items (labels, descriptions, options), marked draft like their siblings'.
- Tests: `tests/moodSwingsOilyHair.test.js` (`[MSOH-1..3]`); `[STRL-3]` lists the new `wellbeing` child.

### Docs
- SYMPTOMS.md design decisions 6 (mood swings: a symptom, not a mood state; HealthKit `moodChanges` maps to it, no
  longer to anxiety; femm's `mood_swings` mapping in bridge-cycles-files to be migrated) and 7 (oily hair or scalp);
  SKIN.md: hair symptoms live under `symptom-dermatological`.
- AGENTS.md: the presence-marker meaning of `deprecated: true` (hidden from pickers, still written); design decisions 6
  and 7; item and stream counts.

## [4.51.0] - 2026-11-27

### Added: `clientData.hdsSourceGrid`, the box of a dated grid a written value was read from (PROVENANCE.md, plan 128 SUB-F)

Design by Fable (D64); Fable review: ship with edits, applied. Additive: one documented `clientData` key with a
published schema; no eventType or item change.

- **`clientData.hdsSourceGrid` = `{ row, column }`**, integers 1 to 99, both required, closed for writers (readers
  ignore a field they do not know): the proposed value's `grid`, copied as it is, only from `grid` (never a per-column
  `column`, never on a page-dated value). Written by her app with `hdsSourceAnchor` (the page is the anchor's), never
  without it, removed with the anchor and whenever it is rewritten; a reader ignores it on an event with no anchor. The
  row is identified by the anchor's ids and `row`, even when the document cannot be read. Where it was read, not which
  day it is: a reader places a value by its box and shows its day from `time`, never derives a row's days from one
  value, and never infers a box from `time`. Kept on her `correct` and on an applied `correction/entry-v1` `change`;
  not retroactive; not rendered in FHIR. Not in `hdsSourceAnchor` nor in `sourceKey`.
- Schema `json-schemas/hds-source-grid.json` (`src/schemas/clientDataKeys.js`), draft-04 and draft-07.
- PROVENANCE.md: index row, § `clientData.hdsSourceGrid` with an example. CONVERSATION.md § Writing a value writes it;
  § A dated grid: a contact writes `anchor` on every grid value; header "4.51.0 a written value's box". CORRECTIONS.md:
  applying a `change` keeps it.
- Tests (`tests/hdsReader.test.js`): `[RDR-GRID-1..4]` (valid; missing field, 0, extra field refused; both flavours;
  pinned to the proposed value's `grid`, nested descriptions included; every rule's text), `[RDR-KEY-5]` and
  `[RDR-KEY-6]` cover it, `[RDR-KEY-7]` lists the published file.

## [4.50.0] - 2026-11-27

### Added: curated codes of a qualitative lab result, vocabulary `lab-result` (BLOOD-CHEMISTRY.md, plan 128 SUB-E L7 § A)

Additive: one vocabulary in `pack.vocabularies`, two optional properties in the vocabulary schema. No eventType, item or
`hdsInterpretation` change. Fable review: ship with edits, applied (label wording kept).

- **Vocabulary `lab-result`** (`definitions/vocabularies/lab-result.yaml`): `negative`, `trace`, `plus-1` to `plus-4`
  (labelled 1+ to 4+), `positive`, `detected`, `not-detected`, `absent`, `present`, each with en / fr / es labels and one SNOMED CT qualifier
  value (260385009, 260405006, 260347006 to 260350009, 10828004, 260373001, 260415000, 2667000, 52101004; all verified
  active in snomed-db, International 20260201). `absent` ≠ `negative` and `detected` ≠ `positive` stay distinct keys.
  Keys are permanent: append-only.
- **Scales:** `presence` (negative, positive), `detection` (not-detected, detected), `crosses` (negative, trace, 1+ to
  4+, `ranked`), `occurrence` (absent, present). The rank is the position in a ranked scale, lowest first, in the pack
  being read; it lives in the scale only, never on a value, and is never stored or exported. A ranked scale may gain a
  value at any position; a scale is never renamed, never loses a value, and `ranked` never changes.
- **Vocabulary schema (`json-schemas/vocabulary.json`):** a vocabulary now labels an enum (`binds`) or the codes of a
  Coding field (`codings`: eventType, path, `system`), exactly one of the two; optional `scales` (`values`, `ranked`);
  value keys and scale values are lowercase, a letter first (`propertyNames`, every existing vocabulary passes). The
  loader checks that a `codings` field is an array of Codings, that every value carries its own distinct code, that no
  two vocabularies claim one field and system, and that every scale lists values only and every value is on a scale.
  `lab-result` codes `lab-result/coded-v1` `valueCodes` (SNOMED CT). A reader that iterates `binds` finds none on it
  (hds-lib's `binds?.some` is safe). hds-lib types lag: `VocabularyDef.binds` is typed required (follow-up).
- **BLOOD-CHEMISTRY.md:** § Qualitative results: curated result codes (the keys, `valueText` stays as printed, crosses
  in the value cell only and only on a four-cross field, when each scale applies, no polarity grouping, the printed
  spellings are the writer's table, the rank, `normal` not coded yet, the FHIR export and import, a vocabulary and not a
  content field); under § Verified codes, the urine test-strip LOINC codes (LOINC 2.83, verified
  ACTIVE in loinc-db, owned by no item): leukocyte esterase 5799-2, nitrite 5802-4, protein 20454-5, glucose 25428-4,
  ketones 2514-8, hemoglobin 5794-3, bilirubin 5770-3, urobilinogen 5818-0; pH 5803-2, specific gravity 5811-5.
  MEDICATION.md § Vocabularies describes a vocabulary of codes.
- Tests: `tests/labResultVocabulary.test.js` (`[LABV-*]`).

## [4.49.0] - 2026-11-27

### Added: a document dated per page, question code `which-page-date` (CONVERSATION.md, plan 128 SUB-F)

Design by Fable (D64); Fable review: ship with edits, applied. A question code is a free code (pattern) and `context.anchor` already exists: no
structural schema change; descriptions, documentation and tests. An app that does not know the code shows it, not
answerable (R8).

- **§ A document dated per page:** one `which-page-date` per page that holds result lines and has no day the contact
  holds certain, with `context.anchor` naming the page (`attachmentId`, `page`; `bbox` = the page's top band when the contact has
  it, else her app shows the whole page). No date is shown or offered: no date a model read, no other page's date. She
  gives a full day with its year (`confirm` + `time` at 12:00 UTC, `timePrecision: day`) or `skip`. Nothing of the page
  is proposed before her answer; then its values, each anchored on the page, with `proposal.time` = her day. Her answer
  dates that page only. No `which-date` on such a document; a page whose day the contact holds certain (printed on it in
  its text layer, or continuing such a page) is proposed with that day; a page skipped sends `pages-not-read`; a later
  `confirm` replaces the day until a value of the page is written. Her app refuses a day later than today, and answers
  the code before any contact asks it (release order: hds-lib, forms and the webapp, then the engine). The record of R5
  is the attachment, the page, the printed line and the `itemKey`, never the day. `counts.proposed` counts values
  proposed once their page is dated, `counts.questions` each `which-page-date`. Never on a dated grid or a table read
  per column; `not-mine` stays the whole document's.
- § Question codes row and context bullet, § Answers row, the "writes no value" paragraph, two MUST rows (the question;
  a value on such a document: `anchor`, never `grid` or `column`), the `context.anchor` and confirm-answer MUST rows, R10, § Writing a value, and the
  `pages-not-read` causes name `which-page-date`.
- `message/hds-conversation-v1`: the `code`, `options` and `context` descriptions name `which-page-date`.
- Tests (`tests/conversation.test.js`): `HDS_CODES`, the allowed answers, the anchor codes, page fixtures (two
  questions, a value, a `confirm` and a `skip`), a `which-page-date` block in `[CNV-DOC-2]`, `[CNV-DOC-14]`.

## [4.48.0] - 2026-11-27

### Added: SMART scope classes for filed documents, `pack.fhirScopeClasses` (plan 133)

Minor, additive in the pack. A SMART app can ask for one class of documents with a standard scope:
`patient/DocumentReference.rs?category=filed-clinical` reads `documents-clinical`, `filed-administrative` reads
`documents-admin` (insurance papers included), `filed-insurance` reads `documents-admin-insurance`. A class reads
filed documents only, never one on the root (not filed yet). The US Core `clinical-note` scope keeps reading every
document (perki, 2026-11-27). Design: B′ of plan 133 DESIGN-DOC-CLASSES (Fable review "go with changes").

- **Categories** (`definitions/fhir/mapping.yaml`): `DocumentReference` gains `filed-clinical`, `filed-administrative`,
  `filed-insurance`, system `https://hds.ngo/fhir/CodeSystem/document-filing` ("Filed as clinical", ...). They are
  scope classes only: the build refuses them as an item block's `category` or `alsoMatchCategories`. The `document`
  block is unchanged.
- **`pack.fhirScopeClasses`** (and `fhir/scope-classes.json`): class key → the one stream it reads, from the new
  `definitions/fhir/scope-classes.yaml`. **`pack.fhirScopes` is unchanged**, byte for byte: still one key per stream
  tree, disjoint.
- **Build checks:** a category key is its code, and one code has one system per resourceType (both hold for every
  existing category); a class key is `ResourceType|code` of the table; each class stream exists, is strictly below a
  grant root of the same resourceType, is locked under that root's pair, and holds no item of another pair; it is not,
  holds no and sits under no `explicitGrantOnly` or `consentOptIn` stream; one class key per stream; a class code is
  lowercase letters and dashes only (hds-fhir-js refuses a digit in a scope key's category).
- **Lock** (`definitions/fhir/scopes.lock.json`, `formatVersion` 3): a new append-only `classes` section,
  `{ "<key>": { "stream", "since" } }`. The build fails when a locked class key disappears or reads another stream. A
  new stream or item under a class stream names the class keys that would read it. A build that reads format 2
  refuses the new lock.
- **Readers:** hds-fhir-js consults `fhirScopeClasses` for a scope with `?category=` only, and renders one filing
  coding per class whose stream holds the document; the facade unions the classes for a category search. Until they
  re-pin, no reader uses the new member. hds-fhir-js `check:pack` holds its category copy equal to the pack, so it
  takes the three codes in the same release that reads the classes.
- Docs: DOCUMENTS.md § FHIR (the passage saying no resource scope would ever be narrower than the root is rewritten)
  and § Filing; FHIR-MAPPING.md § Categories, § DocumentReference, § SMART scopes (new § Scope classes), § Permanence,
  § Build checks.

## [4.47.0] - 2026-11-27

### Added: her other names, and the match against them (PROFILE.md, CONVERSATION.md R3, plan 128 SUB-F L6)

Additive: one root, one item, one eventType. Fable review: ship with edits, applied.

- **Root `other-names`** ("Other names" / "Autres noms" / "Otros nombres"), **`explicitGrantOnly`**, no child. A birth
  or former name can say a marriage, a divorce or a change of gender, so no grant on `profile` reads it, nor one on `*`
  once the sweep below is done; the marker is root-only, hence a root. Not named `profile-…`: in a list of grants, a
  `profile-` id reads as a child of `profile`. Its description makes no consent-screen promise until the sweep.
- **Item `other-name`**, `type: composite` (given, family, use), `repeatable: unlimited` (several hold at once), en / fr
  / es labels, no `fhir` block (`Patient.name` stays `profile-name` and `profile-surname`). `time` is when she recorded
  it; changed by update, removed by delete; a trashed one never matches.
- **eventType `contact/other-name-v1`**, closed: `given?`, `family?` (at least one, not blank), `use?` (`official`,
  `usual`, `maiden`, `old`, `nickname`: FHIR HumanName.use). A missing part is her profile's.
- **R3 `basis: profile-match`:** her app also confirms without a tap when the printed name equals one of her other
  names, its `given` else her profile's, with its `family` else her profile's. A part empty after normalisation,
  `nickname`, or a `use` her app does not know never matches; birth date condition unchanged. The contact never reads
  her other names nor learns which one matched. After her own manual `confirm` on a name that matched none, her app may
  offer to save it ("Remember this name"), never automatically.
- **Before the first write, in this order** (PROFILE.md): (a) every minter of `*` accesses loads pack ≥ 4.47.0
  (app-web-user-account `maskExplicitGrantOnly`, hds-mcp-js, hds-lib CMC); (b) then the production cores ch1 and us1
  are swept with `mask-star-accesses` (`{ streamId: 'other-names', level: 'none' }`), recorded in GENETICS.md § Before
  the first write; demo stays unswept; (c) only then may hds-webapp ship the profile screen or "Remember this name".
  GENETICS.md lists five marked roots.

### Added: a date's anchor, and no name read on a picture (CONVERSATION.md)

- **`question.context.dates[].anchor`** (the `hdsSourceAnchor` shape; reserved until now): a date not copied from a
  text layer MUST carry it, with its `bbox` and `eventId` = `about`, and is not offered without one; such a date
  carries no `label` (its `role` says what it is, the crop shows the printed label) and a `text` holding only the date
  as read. Her app shows the crop of her own copy beside the date. An older app ignores it and shows the date as before
  (R8); her app shows the crop before any contact lists such a date (release order: forms and the webapp, then the
  engine). § A table read per
  column now reads "copied from a text layer, or with its anchor"; § Not in this version and the reserved note in §
  Question codes are removed.
- **Identity on a picture:** R7 unchanged (identity copied verbatim from a text layer only). MUST row: `is-this-yours`
  carries `context.identity` only when copied verbatim from the text layer; otherwise none, and `context.anchor` with
  its `bbox` (the identity block) when the contact located it; she answers by tap.
- **"`is-this-yours` is asked only on doubt"** reworded, descriptively: the contact has no profile, so a contact that
  reads values typically asks it; her app answers it without a tap on a match (R3), so she is asked only on doubt.
- R3's `profile-match` sentences (at most one per document, the card, `not-mine`, an unknown `basis`) stay on the parent
  bullet, before the two new sub-bullets.

### Added: notice `pages-not-read`

- A document read page by page: at least one page was not read (not readable, or not dated), and its values are not
  proposed; the other pages' values stand. Also sent when no page's value is proposed, and `no-result-found` is then
  not sent. Once per document, does not end the work, names no page and no date (R6).
  `columns-not-read` stays for a table read per column. A notice code is a free code (pattern): an older app shows the
  generic text.

### Tests

- `tests/otherNames.test.js` (`[ONM-*]`): the root and its marker, the item, the eventType's valid and invalid shapes
  under draft-04 and draft-07, the docs. `[GEN-STR-2]` lists `other-names`. `tests/conversation.test.js`: picture
  fixtures (a date with its anchor, an `is-this-yours` with the identity box), invalid date anchors (`[CNV-ET-4]`), the
  date anchor pinned to `hdsSourceAnchor` (`[CNV-SHAPE-4]`), the MUST rows (`[CNV-DOC-2]`), `pages-not-read`
  (`[CNV-DOC-9]`, `VALID_ALERTS`), the reworded texts (`[CNV-DOC-13]`).

## [4.46.0] - 2026-11-27

### Added: cervical-fluid converter v3, Creighton model v3 (plan 136)

- `converter/v3.yaml` (v2 with `version: v3`) and `models/creighton/v3.json` (model-cervical-fluid 1.5.0): only
  `produce` changes. The 11 incomplete codes (6, 8, 10, 6G, 6GL, 6L, 6P, 8L, 8P, 10L, 10P) are no longer produced by a
  conversion from another method, and `6CL`, `8KL`, `8CKL`, `6PY` become producible, so no conversion that was
  peak-type with v2 becomes non-peak or dry (ChartNeo lubricative without stretch → `6CL`, not `2W`; watery → `8KL`;
  colourless lubricative → `8CKL`, not `8YL`; Mira Gray → `6PY`, not `4`). Decided by perki on 2026-11-27 from the
  conversion tables (no practitioner answer), after a Fable review. Vectors, labels, the option list and every other
  method unchanged ([CNVV8]); `pack-v3.json` pinned; es / it / pt-BR blocks copied from pack-v2.
- Readers: hds-lib 2.82.0 fetches `pack-v3.json`; earlier ones keep their pack. Stored events do not change; a
  conversion made from now on may land on another code than before.

## [4.45.0] - 2026-11-27

### Added: four notice codes of the HDS Reader (CONVERSATION.md, plan 128 SUB-F)

Fable review: ship with edits, all applied. Notice codes are free codes (pattern): additive, documentation and tests
only. An older app shows the generic notice text (R8). Release order: hds-lib `NOTICE_CODES`, hds-forms-js texts and
the webapp before a contact sends `grid-not-located`, which replaces a code older apps know.

- **`several-result-columns`** (ends the work): several value columns and fewer than two sampling days told apart (two
  samples of one day, or no heading); nothing proposed. Said `several-sampling-dates` before, which stays for two days or
  more. A document read per column sends `columns-not-read` instead, also when no column is proposed.
- **`lines-may-be-missing`**: values read from a picture, a dated grid apart; the contact has evidence that the page
  prints more result lines than it read (the engine's `rowsSeen`, PICTURE-COMPLETENESS item 2). Once per document, with
  or after its first `proposed-values` alert; no count; changes no status.
- **`grid-not-located`** (ends the work): a dated grid, or a document that may be one, whose grid cannot be located with
  certainty (cut, folded, hidden, kind in doubt). § A dated grid sent `no-result-found` for it before; a dated-grid
  document is now read whole or not at all.
- **`kind-not-read`** (ends the work): the contact recognises the document's kind and does not read that kind. Not
  `on-hold`, not `no-result-found`, not `no-attachment`.
- **A notice speaks of one read:** her app shows a notice about a document only when it is later than the contact's
  latest `received` about it, so a document shared again keeps none of the earlier read's notices.

### Fixed: the 4.39.0 tables

- § Answers, by what they answer gains the `which-column-date` row; § What a writer MUST include gains the
  `which-column-date` question and value rows (`column`, never `grid`; `proposal.time` when there is a `proposal`), and
  its `context.anchor` row names `which-column-date`; the kinds table lists `context.column` and `proposed-value.column`;
  R10 and § Writing a value name `which-column-date` beside `which-row-date` (the prose of § A table read per column
  already said so).

## [4.44.0] - 2026-11-27

### Added: cervical-fluid converter v2, Creighton model v2 (plan 136)

- `converter/v2.yaml` (v1 with `version: v2`) and `models/creighton/v2.json`: model v1 plus `notFor: ['0']` on the
  frequency annotation. The dry `0` takes no frequency at entry; `2`, `2W`, `4` still do (Creighton practitioner,
  2026-11-26, Q1). Generated by model-cervical-fluid 1.4.0. Every other method and every vector is unchanged
  ([CNVV7]); `pack-v2.json` pinned in the freeze fixture.
- `notFor` (`NotationAnnotation`): the codes an annotation is neither asked with nor stored on; an entry rule like
  `requiredAtEntry`, so a stored `0` with a frequency stays valid. The `source.annotations` description says so.
- es / it / pt-BR: `pack-v2.json` carries the translations of `pack-v1.json` (a new pack has none until copied;
  AGENTS.md §6, L10N.md).
- Readers: hds-lib 2.77.0 fetches `pack-v2.json`; earlier ones keep `pack-v1.json`. hds-forms-js 0.57.0 honours
  `notFor`; an older forms on hds-lib 2.77.0 still asks a frequency with `0` and stores it, as before.

## [4.43.0] - 2026-11-27

### Added: a professional's correction of an entry (plan 143, documentation/CORRECTIONS.md)

Additive in the pack. A contact holding a CMC relationship (a fertility-awareness method instructor, a clinician) says
that one of her entries should have been different, should exist or should not exist, and why. The entry itself is
never changed by the contact; she applies a correction with her own app.

- **Root `entry-corrections`** ("Corrections from your contacts"), not `explicitGrantOnly`, with **one `corr-` child
  per relationship** (12 lowercase base36, not in the model), granted to that contact at `contribute`. A child is minted
  by her app (the contact asks with the item at `contribute`; her app grants a child by scope update instead) or named by
  the contact on a single-use invite only. Stream key `clientData.hdsEntryCorrections = { relationship }`.
- **Item `entry-correction`** on the root, `type: system`: a grant on it reads every contact's corrections. A `corr-`
  child resolves to it (`src/items.js` `findItemForEvent`; hds-lib 2.76.0 `forEvent` does the same).
- **eventType `correction/entry-v1`**, closed: `kind` (`change`, `add`, `remove`), `authorRole`, `itemKey`, `entryId`,
  `entryModified`, `corrected` (`{ type?, content?, time?, clientData? }`, the shape of a conversation proposal; a wrong
  day is a `change` of `time`), `comment` (1 to 4000), `about`, `replaces`. Event `time` is the corrected entry's.
  Readers join by `entryId`, never by time. Immutable: superseded by a new correction naming it in `replaces`, withdrawn
  by trashing it.
- **Vocabulary `professional-role`** (`definitions/vocabularies/professional.yaml`): `physician`, `midwife`, `nurse`,
  `pharmacist`, `psychologist`, `dietitian`, `physiotherapist`, `health-educator`, `other`, labels en/fr/es, each with
  its SNOMED CT occupation (verified active, International 20260201). A role a reader does not know reads as `other`.
- **`clientData.hdsTextFormat: 'text/markdown'`** (PROVENANCE.md): the text of a `note/txt` (`content`) or of a
  correction (`comment`) is CommonMark; readers render no raw HTML, load no remote image, link `http`, `https` and
  `mailto` only with the destination visible.
- Rules the schema cannot say (which fields go with which kind, published-pack items only, nothing under an
  `explicitGrantOnly` root, where a correction counts, the state against the live entry) are in CORRECTIONS.md.
- **Release order:** the person's apps move to hds-lib 2.76.0 before any contact writes corrections (an older
  `forEvent` throws on a `corr-` child unless told not to).
- Tests `[COR-*]`.

## [4.42.0] - 2026-11-27

### Added: physical activity in FHIR (plan 133, DESIGN-ACTIVITY.md v2)

Additive in the pack. **Release order: renderer first.** The hds-fhir-js release that knows `fixed-coded` and
`effective` goes out before this pack, then the facade pin, then each core's extension options: the blocks add 12
streams to `Observation|activity`, so a facade `category=activity` search under an older library would scan their
events and drop them. Until this pack is published, that release's `check:pack` against the published pack is red.

- **21 FHIR blocks** (`definitions/items/activity.yaml`), all `Observation|activity`, no profile claimed:
  - **A session** (yoga, stretching, pilates, HIIT, weights, swimming, cycling, jogging, hiking; the deprecated
    presence item and the `-intensity` item of each) is LOINC `73985-4` "Exercise activity" with the sport as the
    value (S2). Sport codings (V1): the LL734-5 answer where there is one, then SNOMED CT: yoga `229224000`,
    stretching `53061000087100` (`229070002` import only), pilates `404928000`, weights `LA11839-0` + `6397004`
    (`1386230000` Weightlifting import only), swimming `LA11838-2` + `20461001`, cycling `LA11837-4` +
    `54391000087108`, jogging `LA11835-8` + `1968006` (`LA11836-6` Running import only); HIIT and hiking take the new
    HDS code system `https://hds.ngo/fhir/CodeSystem/activity` (`hiit`, `hiking`), permanent once shipped. The
    intensity item adds a `74008-4` "Exercise intensity" component, its options `LA20164-2` / `LA20165-9` /
    `LA20166-7`.
  - **The daily totals:** `activity-steps` `41950-7` in `/d`, `activity-distance-walking-running` `41953-1` in `m`
    (`93849-8` "Exercise distance in 24 hour" import only), `activity-duration-active` the HDS item coding in `s`.
- **New value kind `fixed-coded`** (`codings`, value `alsoMatch`, optional `component { absent, code, options }`):
  the item is the answer to a question its family shares. **New block field `effective`** (`{ from: span }`,
  optional `day: true`): an Observation's date from the event's span, `day: true` for an event that is one local day
  (23 to 25 h, exact start and end), required exactly on an item whose duration is one day (mandatory, never null,
  `maxSeconds` at most 90000).
- **Build checks** (`src/fhir.js`): `fixed-coded` on an Observation with a static code and no code `alsoMatch`, no HDS
  item coding as a value, a component only on a `select` item with exactly its options; without a component, an item
  whose eventType holds no content; the named presence twin on the same stream, `activity/plain`, with the same code,
  category, codings, `alsoMatch` and `effective`; one component per stream; one category per shared code; the shared
  code never an import key of any item; import keys by value (`<resourceType> <code> value <coding>`), claimed by the
  intensity item for itself and its twin. `effective` on an Observation only, never beside a `split` or a `concept`
  code; `day` exactly when the duration is one day.
- **Import (P1):** a session without the 74008-4 component imports into the presence item, the one deprecated import
  target, named by `component.absent` (FHIR-MAPPING.md § Import states the exception). The PA IG never states
  intensity, so every IG-shaped session imports into the presence item.
- **Now refused, no longer served:** an intensity event whose value is not 0.25, 0.5 or 1, and a daily total whose span
  is outside 23 to 25 h (a partial "today", for example), used to render as a generic Observation; with the blocks
  they are refused, not served.
- **`pack.fhirScopes['Observation|activity']`**: the 12 `activity-*` streams, each its own grant root (the `activity`
  root holds no item). Not opt-in. `definitions/fhir/scopes.lock.json` locks them with their 21 items, for good.
- FHIR-MAPPING.md (Physical activity, the block table, the activity code system, Value kinds, Import, Forward
  compatibility, Build checks); PHYSICAL-ACTIVITY.md (the SNOMED table corrected against the International Edition
  20260201: `229033006` was a radioisotope scan, five codes were not in it; the PA IG paragraph rewritten; HDS
  rendering; Design Decisions for the `-intensity` items). The `activity-distance-walking-running` devNotes now name
  `112427-0` (point in time) and `93849-8`.

## [4.41.0] - 2026-11-26

### Added: body temperature as an opt-in vital sign (plan 133, DESIGN-BODY-TEMP.md v2)

Additive in the pack. **Release order:** this pack and the hds-fhir-js release whose `extensionOptionsFromPack` reads
`consentOptIn` go out back to back, as the treatment slice did (hds-fhir-js `check:pack` is red against the published
pack until the pack carries the blocks; that window is accepted). **The real gate:** the cores' extension options are
generated by that hds-fhir-js release or later; options generated by an older one offer body temperature ticked.

- **Three FHIR blocks** (`definitions/items/body.yaml`), all `Observation|vital-signs`: `body-temperature` is LOINC
  `8310-5` "Body temperature" in `Cel`, profiles `us-core-body-temperature` (us) and base R4 `bodytemp` (ips; IPS has
  no body temperature profile of its own);
  `body-temperature-basal` is SNOMED CT `300076005` "Basal body temperature" in `Cel`, emitting `8310-5` (`alsoEmit`)
  with the same two profiles (option B2, perki 2026-11-26, after the HL7 validator refuted B1: base R4 holds every
  vital-signs Observation in `Cel` to `bodytemp`, which requires `8310-5`). An app asking for `code=8310-5` sees the
  basal readings, and `300076005` tells them apart; the SNOMED code, the item's import key, is a deliberate exception
  to the HDS item coding of a LOINC-less item. `body-temperature-basal-disturbance` is
  `{ companionOf: body-temperature-basal }`, the first companion, never rendered, so a FHIR reader of the basal
  readings, `code=8310-5` readers included, loses the disturbance flag.
- **Build checks relaxed, narrowly** (`src/fhir.js`): `alsoEmit` is allowed on value kind `quantity` as well as
  `scaled-quantity` (the guard kept older renderers, which predate `alsoEmit`, from dropping the coding while claiming
  the profile; `alsoEmit` came in hds-fhir-js 0.1.0, and the three consumers, facade v0.15.0, hds-webapp and
  doctor-dashboard v0.10.2 by their package.json pins, are past it); other kinds stay refused. An `alsoEmit` coding
  may be another item's import key or owned LOINC code **only** when that item's stream is a strict ancestor of the
  emitter's, in the same scope pair. Import rule, implemented in hds-fhir-js: of several items a resource matches by
  code, the winner is the one that also emits every code of the others that the resource carries. Older importers
  **throw** on a resource coded `8310-5` + `300076005` (`matchMapping: … matches several items`): they never misplace
  it, and a caller must catch per resource.
- **`pack.fhirScopes['Observation|vital-signs']`** gains `body-temperature`; the basal stream sits inside it and is no
  grant root of its own. `definitions/fhir/scopes.lock.json` locks the three streams under the pair.
- **New stream property `consentOptIn: true`**, on `body-temperature`, published in `pack.streams`: a SMART consent
  offers the stream unticked. It binds the SMART consent offer only, with no Pryv `*` exclusion and no root needed
  (unlike `explicitGrantOnly`). A boolean (`src/streams.js`); `checkFhirScopes` refuses it on a stream that is not a
  grant root of a scope key, under an `explicitGrantOnly` root, or under another `consentOptIn` stream.
- **Stream description of `body-temperature`**, shown under the consent row: "Includes basal (waking) temperatures
  recorded for fertility charting, and whether a reading was disturbed." en / fr in `definitions/streams/body.yaml`,
  drafts in `definitions/l10n/{es,it,pt-BR}.json`.
- FHIR-MAPPING.md (Vital signs, Qualifiers, SMART scopes) and GENETICS.md (a pointer from `explicitGrantOnly`).

## [4.40.0] - 2026-11-26

Additive in the pack.

### Added: labels of the root streams `condition` and `finding`

Both had a `name` only, so they showed in English whatever the language (the item groups of the French form builder,
hds-forms-js#77; B-2026-11-25-15). `label` en / fr in `definitions/streams/`, drafts in `definitions/l10n/{es,it,pt-BR}`:
`condition` "Condition" / "Affections" / "Afecciones" / "Condizioni" / "Condições", `finding` "Finding" /
"Constatations cliniques" / "Hallazgos" / "Reperti" / "Achados". Plural outside English like the sibling roots
(`procedure`, `treatment`, `medication`); `label.en` equals `name`. They follow the coded items' wording and decide
nothing about `finding`'s open scope (`documentation/FINDING.md`). A consent screen still names each root by its only
item ("Condition (coded)"). Fable-reviewed (ship with edits, applied).

### Changed: `eventTypes-legacy.json` mirror refreshed to pryv/data-types 1.3.4

Upstream commit `798bac0d71` (2026-11-25, "consent/request-cmc: request.requireVerifiedEmail … version 1.3.4"), fetched
2026-11-26 and byte-verified against `https://pryv.github.io/event-types/flat.json` and `api.pryv.com/event-types/flat.json`
(after its redirect); upstream `master` is already past it (unpublished 1.4.0). Byte-faithful copy. 358 → 358 types.
**Changed**, one optional property only: `consent/request-cmc` gains `request.requireVerifiedEmail` (boolean: accepting
takes a proved primary email address, pryv/open-pryv.io#173). It is enforced only by a platform whose service info has
`features.cmcRequireVerifiedEmail`; hds-lib 2.73.0 passes it through `createInviteWithFormSpec`. No `required` changed;
no `$ref`, no key shared with `eventTypes-hds.json`; `KNOWN_DRAFT07_INCOMPATIBLE` unchanged. Fable-reviewed.

## [4.39.0] - 2026-11-26

Plan 128, PER-COLUMN-READING.md § 9 (Fable review: ship with edits, applied; perki: her day must be the day read). Additive.

- **Question code `which-column-date`:** a picture of a cumulative report read column by column asks the person the day of each
  column, which a model can misread the same way twice. `context.column` (`index`, the result column from the left) and
  `context.anchor` with the heading's `bbox`, only; no date a model read. Answers `confirm` (+ `time` at 12:00 UTC,
  `timePrecision: day`) or `skip`. The contact proposes the column's values, each with its own status, only when her day is the
  day it read; otherwise the column is not dated. CONVERSATION.md § A table read per column.
- **`proposed-value.column`** (`index`, the same shape as `context.column`): the value's result column; part of the R5 record
  (attachment, page, `column.index`, printed line, `itemKey`).
- **Notice `columns-not-read`:** a column of such a table is not proposed (skipped, her day not the day read, or not read on its own).
- **R8:** hds-lib mirrors the code and its checks, and must follow at once: `QUESTION_CODES`, `questionActions`,
  `checkConversationItem` (`column` and `anchor.bbox` required), `checkAnswerFor` (noon, `day`), and `isDatedGrid` /
  `answeredDateOf` (a value of such a document takes its day from `proposal.time` only). The engine keys an asked question by
  attachment, page and `column.index`.

## [4.38.0] - 2026-11-26

Plan 142: the research opt-in and the eligibility test of a study. Additive in the pack.

- **`consent/record-v1` action `declined`**: the user was asked an optional choice and said no. CONSENTS.md § Optional
  choices: a document the account does not depend on (the research opt-in first). Yes is `given`; no is `withdrawn`
  when the latest event is `given`, else `declined`; only a latest `given` at or above `materialSince` means yes, a no is
  never asked again, and no event means not asked yet. Method is always `button`. `withdrawn` is no longer reserved: it
  is written for an optional choice, never for `health-processing` or `us-chd-consent`.
- `consent-record` description names the choices (en, fr, es; the it and pt-BR drafts follow the new English).
- **Older readers stay safe only through the manifest kind**: an optional choice is never published under `contract`,
  `consent` or `notice`, so an account app older than this release drops the document and never reads its events.
  Published as `consent`, that app would hold a user who said no at the sign-in gate and offer deletion for a `withdrawn`.
- **Eligibility test of a study:** eventType `research/eligibility-band-v1` (`requestId` and `band`, `0-49` or `50-100`,
  closed) and the published schema `json-schemas/hds-eligibility-request.json` (criteria with a requester-set weight, a
  declarative rule, an optional question). No item. documentation/ELIGIBILITY.md; tests `[ELIG-*]`.
- **The research relationship (documentation/RESEARCH.md):** root `hds-research`, `explicitGrantOnly` (the research
  invite's one `read` permission; holds no event; exactly two children, for good) with `hds-research-eligibility` (the
  band events) and `hds-research-topics`. eventType `research/topics-v1` (`topics`, keys of the new append-only
  `research-topic` vocabulary, uncoded, closed). `notification/alert-cmc` kinds `research-invitation` (`studyId`) and
  `research-eligibility-request` (`requestId`), ids only, schema `json-schemas/hds-research-alert.json`. Tests `[RES-*]`.
- **Before the first write** to `hds-research`, consumers honour its marker as for `genetics`, and existing `*` accesses
  on each core get the `level: none` mask.

## [4.37.0] - 2026-11-25

Plan 138. Additive in the pack: more languages in the text maps and one new top-level key, `l10n`; no key, path or English
changed.

- **Brazilian Portuguese (`pt-BR`), Italian (`it`) and Spanish (`es`)**, machine drafts not reviewed yet, in
  `definitions/l10n/{locale}.json`: 3,123 `pt-BR`, 3,077 `it`, 3,111 `es` texts (streams, items, eventTypes, vocabularies,
  document kinds, app streams). The texts of the frozen converter packs (cervical fluid, mood) are in the new
  `converters/{key}/l10n-{locale}.json`, which hds-lib 2.70.0 and later read. `pack.json` grows from 1.13 MB to 1.39 MB (151 KB
  to 199 KB gzip).
- **A draft may be published when marked** (L10N.md): an entry is reviewed (`reviewedBy`, `reviewedOn`) or `"status": "draft"`
  with no reviewer; the build refuses any other shape. A reviewed text replaces the draft.
- **`pack.json` `l10n`**: `{ "<locale>": { "status": "draft" | "reviewed" } }` for the locales of `definitions/l10n`, `draft`
  when one of its texts is; here `pt-BR`, `it` and `es` are `draft`. The converter sidecars carry the same `status`. A text map
  itself does not mark drafts: `{ "en", "it" }` reads the same either way, so a reader that must know looks at `l10n`.
- **`definitions/l10n/do-not-translate.json`**: the 58 texts of licensed or validated questionnaires on nine items (the
  EQ-5D-5L dimensions, alcohol frequency, pain severity, mental distress, self-rated and general health), left in English in
  these languages until an official wording is given. A translation of one is reviewed and names its `official` source:
  the build refuses a draft there, and an `official` that is not a non-empty string.
- **To review first**, with an instructor of each method: the standardised charting vocabularies (Creighton, Billings,
  Sensiplan, Marquette, Justisse) and the vendor mood labels are machine drafts like the rest, and their wording is the
  method's own. Method names stay in English (STM / TCOYF, Bigelow Mucus Score), as the other method names.
- **Documentation: a lifetime tally in FHIR** (plan 133, no pack change): FHIR-MAPPING.md § A lifetime tally, TREATMENT-PROCEDURE.md
  § FHIR. An event carrying `count` is an Observation of the count (hds-fhir-js after 0.14.0); as before, never a Procedure.

## [4.36.0] - 2026-11-25

Plan 128 (D59). Additive in the pack.

- **A dated grid (a paper cycle chart), CONVERSATION.md § A dated grid.** `grid` (`row`, `column`) on a proposed value: its box. Reason
  `not-read` on an `unmapped` one: the contact sees writing in a box and proposes nothing from it; `printed.value` is then absent
  (the schema asks for it with any other reason or none), `grid` and `anchor` required. `task-status.counts.notRead`. Question code
  `which-row-date`, with `context.grid`: the day of one box of a row, with its year; the values of the row are proposed after it,
  each with its day. On such a document no `which-date`, no value without a day, and her app takes the day from the proposal only.
- **`proposal.content` may be `null`**: an item whose eventType has no content (`activity/plain`: `fertility-cycles-peak-day`,
  `body-vulva-bleeding-browndark`) can be proposed. It could not: the schema asked for a number or an object.
- **A value she already has**: the value of a convertible item (cervical fluid, mood) is compared by its method, reading and annotations, not by its
  vectors or versions; `null` equals absent. As hds-lib-js#94.
- An app older than 4.36.0 shows a `not-read` box as not saved and `which-row-date` as a question it cannot answer (R8): the
  work on such a document does not reach `done` there. hds-lib mirrors the code, the count and the checks, and must follow at once (CNV10).

## [4.35.0] - 2026-11-25

Plan 140: filing documents by who may read them. Additive; no stored event moves.

- **Streams `documents-clinical`, `documents-admin` and `documents-admin-insurance`** below `documents`, with consent texts.
  They carry access, never a kind. No item on them: a filed document resolves to `document` by walk-up. The root now means
  not filed yet, has a consent text, and a grant on it reads everything as before. Same SMART key as the root
  (`reviewed.streams`), for good. From now on an OAuth consent on `documents` creates the three empty streams, and a consent
  row on one reads "Medical document › Clinical documents".
- **`stream` on a document kind** (`documentKinds`, both sections, optional): where it is filed by default. All kinds but
  `other` and `access-log` have one, clinical except `administrative-document`. A reader that does not know it files nothing.
- **Documentation:** DOCUMENTS.md § Filing; a `received` share child at `contribute` (uploader), open and frozen documents,
  group offers and the checks before an accept; CONVERSATION.md: filing is a second write; FHIR-MAPPING.md, HDS-READER.md,
  AGENTS.md.
- **Gates** (DOCUMENTS.md § Filing): nothing files or grants with this release. Before a writer files, a facade pinned to an
  older pack is raised; before a filing stream is granted, every app in use runs hds-lib 2.68.0; before `contribute`, no app
  below 2.65.0 and freezing in her app. An older app reads a filed document as before.
- hds-lib test `[CNVD2b]` assumes a pack without `stream`: it is fixed with this release.
- Tests `[DOCS-STR-1]` to `[DOCS-STR-3]`, `[DKND-7]`, `[DKND-10]`, `[DKND-11]`, `[STRL-3]`.

Documentation only:

- **CONVERSATION.md § Her note**: removed once a `done` is later than the answer, whatever status follows; it said the latest
  status is `done`, so a document shared again and on hold kept her note for days. As hds-lib `latestDoneOf` does.

## [4.34.0] - 2026-11-25

Plan 133 (FHIR after plan 115, Part A): the treatment items. Additive in the pack; the SMART grant table widens.

- **`treatment-basic` and `treatment-coded` carry a `Procedure` block** with the new block field `status: { from: span }`: the
  status comes from the event's span (open `in-progress`, ended `completed`, a planned end `in-progress`, a point `unknown`).
  A tally (`count`) is still no Procedure. FHIR-MAPPING.md § Treatments.
- **SMART grant table and consent:** `fhirScopes.Procedure` is `[procedure, treatment]`, for good (`treatment-fertility`, later
  context streams and the tallies included). A new consent to `patient/Procedure.rs` offers the treatments; a grant already
  issued does not follow.
- **No import key:** a Procedure is imported into a treatment item by the `meta.tag` of an HDS export or by name only.
- Build: `status` on a Procedure only, required when the item's duration may be null and refused otherwise. Tests
  `[FHIR-ITEM-15]`, `[FHIR-MAP-28]`.
- **Needs hds-fhir-js 0.14.0 to render:** an older one skips the two blocks and keeps serving the events as generic
  Observations. The facade is re-pinned only with that renderer.

## [4.33.0] - 2026-11-25

Plan 128. Additive.

- **`task-status.status` `on-hold`.** The contact has the document and cannot work on it now; she has nothing to do; posted only
  while none of her answers is awaited; it carries the attempt of the work it holds back, no `counts`, no `errorCode`. A later
  `task-status` supersedes it (R4). An app that does not know it reads it as in progress, not settled (R8). Posted again at
  least once per 24 h while it lasts, any current status at most twice per 24 h per document. CONVERSATION.md § The flow;
  tests `[CNV-SHAPE-3]`, `[CNV-DOC-STATUS]`. hds-lib mirrors the enum (`TASK_STATUSES`) and must follow at once: its `CNV10` compares with
  the published schema.

## [4.32.0] - 2026-11-24

Plan 141 (site-agents#67). Additive.

- **Item `fertility-cycles-chart-stamp`** on the new stream of that name under `fertility-cycles` and the new eventType
  `fertility/chart-stamp-v1` (`{ method, stamp }`): the stamp put on one day of a stamp-based chart (Creighton, Billings),
  as charted; `stamp` is one of `red`, `green`, `green-baby`, `white-baby`, `yellow`, `yellow-baby`. Chart notation, never a
  fertility verdict. `type: imported`, `repeatable: P1D`, no `fhir` block. **Consent:** stream permissions are recursive, so
  an app holding `fertility` or `fertility-cycles` also receives it. MENSTRUAL-CYCLE.md § Charted stamp; tests `[CYC-STAMP]`.
- **Document kind `menstrual-cycle-chart`**, the first of the new section `documentKinds.detailKinds`: the class and type of
  `other-patient-record` plus `detail`, a Coding of `https://hds.ngo/fhir/CodeSystem/document-kind`, the second entry of a
  document's `type`. `documentKinds.kinds` is unchanged (45). A reader of `kinds` alone (hds-lib before
  `documentKinds.codingsFor`) never offers it and reads a chart as `other-patient-record`. DOCUMENTS.md § Document kinds;
  tests `[DKND-8]`, `[DKND-9]`.
- `type: imported` also covers an object entered in a control made for that item alone.

Build check and documentation; the published pack is unchanged by these:

- **PARTIAL-DATES.md and FHIR-MAPPING.md § Time name the allergy exceptions** (B-2026-11-21-7): with `unknown`, an
  allergen item (`allergy-coded`, `allergy-basic`) renders no `onset[x]` (not a `data-absent-reason`), an import with no
  readable onset date writes `unknown` and is not refused for it, and the two items are in the list of items that may
  carry `unknown` (since 4.21.0); a "no known allergy" never does. As ALLERGY.md and hds-fhir-js already had it.
- **FHIR-MAPPING.md § Time, a laboratory result or US Core screening answer known only to the month or the year**
  (B-2026-11-23-15): exported with that date and without its US Core profile claim (us-core-1), not refused.
- **PARTIAL-DATES.md, `approx` in FHIR**: the year and a note, as FHIR-MAPPING.md and hds-fhir-js have it; the row said
  `onsetString` / `performedString`.
- **Two eventTypes of one FHIR block never share a unit written with other powers of ten** (B-2026-11-23-14): the
  `distinctUnits` build check reads `ug/L` and `ng/mL`, or `10*9/L` and `10*6/mL`, as one unit (`ucumUnitKey`), as
  hds-fhir-js `sameUcum` does on import. No block of the pack is affected. FHIR-MAPPING.md § Import states the rule.

Plan 138: a place for more languages. No text is added: the pack is unchanged.

- `definitions/l10n/{locale}.json`: reviewed translations (`es`, `it`, `pt`, `pt-BR`) added by the build, checked against the
  English they translate (`documentation/L10N.md`). Converter packs stay frozen: their texts go to
  `converters/{key}/l10n-{locale}.json`.
- `json-schemas/vocabulary.json` and `documentKinds.json`: labels accept `pt` and `pt-BR` (vocabularies also `de`, `it`).

## [4.31.0] - 2026-11-23

Plan 133 (FHIR after plan 115, Part A): the FHIR mapping of the lab results with no item of their own. Additive in
the pack; the SMART grant table widens (below).

### Added: FHIR blocks on `body-blood-coded`, `body-urine-coded` and `body-csf-coded`

- **Code source `{ from: concept, field }`** (Observation only): the content's labelled concept `{ label, codes }`,
  its codings as stored, `label.en` as text. **Value kind `lab-result`** (no fields): the value read from a
  `lab-result/coded-v1` content. The two go together (build check), on `lab-result/coded-v1` and its `analyte` only;
  the eventType's properties must be the ones the kind reads, so a property added later fails the build.
- The three items render as `Observation|laboratory` (US Core and IPS lab profiles when the analyte has a LOINC
  coding), as BLOOD-CHEMISTRY.md § The three items, Cross-system, now states it in full: the printed result of a
  semi-quantitative result in the `printed-result` extension, the UCUM code itself as `unit` when there is no
  `unitText`, the item key as `meta.tag`.
- **No import key:** a concept-coded item is never matched by code or category; the importer names the item (the
  specimen) or reads it from the `meta.tag` of an HDS export (FHIR-MAPPING.md § Import). `checkFhirImportKeys` skips
  the source.
- Tests `[FHIR-LABC-1]` to `[FHIR-LABC-5]`; `[FHIR-SCOPE-11]` counts 140 lab blocks on 130 streams.

### Changed: SMART grant table and consent text

- `pack.fhirScopes['Observation|laboratory']` gains the three streams (lock updated with `npm run fhir:lock`), so a
  laboratory grant covers infectious serology, viral loads and drug levels. Their stream `label` and `description`
  (en, fr) say so on the consent screen (perki, 2026-11-23).
- **Release order:** hds-fhir-js that renders the source and the kind, then this pack, then the facade re-pin, then
  each core's extension re-pin, where the scope widens; never the pack ahead of the renderer (FHIR-MAPPING.md §
  Forward compatibility). A concept block admits no `alsoMatch` or `alsoMatchCategories`, its item no LOINC
  ownership; the build pins every key of `lab-result/coded-v1`, at every level, and the comparator enum (`[FHIR-LABC-4]`,
  `[FHIR-LABC-6]`).

## [4.30.0] - 2026-11-23

Data-model gaps reported through the HDS MCP (site-agents#54 to #63). Additive: one unit option on three items, a
verified-codes table, docs; no new item, stream or eventType; a minor release.

### Added: counts per mm³ on WBC, platelets and RBC (site-agents#60)

French reports print counts per mm³, which is per μL (1 mm³ = 1 μL).
- `body-blood-cbc-wbc`, `body-blood-cbc-platelets` and `body-blood-cbc-rbc` move from an item-level `eventType` to
  `variations.eventType`: their unit stays option 1 (10⁹/L, 10⁹/L, 10¹²/L), **`concentration/count-ul`** is option 2,
  same LOINC per option. Factors: × 1000 (WBC, platelets), × 10⁶ (RBC), exact. FHIR exports the count in UCUM `/uL`.
  Stored events keep resolving: the `streamId:eventType` pair of option 1 is the old one. **Consumers:** the three
  items no longer carry a top-level `eventType`, so a writer picks the option (hds-lib `eventTemplate()` needs an
  explicit choice). Only a full count per mm³ goes to option 2: a scaled count (6,5 10³/mm³) is option 1's number.
- Every `count-ul` option (the eight `-count` items too) is labelled "/μL (/mm³)".
- Tests `[LAB60-OPT-1]`, `[LAB60-CNV-1]`, `[LAB60-LBL-1]`, `[LAB60-FHIR-1]`.

### Added: verified codes for frequent coded results (site-agents#54 to #59)

BLOOD-CHEMISTRY.md § Verified codes for frequent coded results: 27 LOINC codes, checked in loinc-db (LOINC 2.83), for
results that importers kept aside for want of a code: indirect bilirubin, prealbumin, the serum protein electrophoresis
fractions (% and g/L), the albumin/globulin ratio, the CD3, CD4 and CD8 lymphocyte subsets (% and count) and the
CD4/CD8 ratio. They stay `lab-result/coded-v1` results, as the long-tail and derived-index rules already said; no item
is added. A coded percentage is stored as printed, never as a fraction; ratios are written `{ratio}`. Test
`[LAB54-TBL-1]` keeps the table's codes valid and owned by no item.

### Docs: emergency contacts, trusted person, advance directives (site-agents#61 to #63)

PROFILE.md § Not modelled: emergency contacts and the trusted person are a third person's contact details, kept out;
advance directives and organ donation are stored as documents (`advance-directive`, `organ-donor-card`).

## [4.29.0] - 2026-11-22

Plan 128 (HDS Reader reading coverage, package 7). Additive: two items, three streams; no new eventType.

### Added: total PSA and urine creatinine

Two analytes a hospital report prints often and the model had no item for (they went to `lab-result/coded-v1`):
- **`body-blood-serum-psa-total`** "Total PSA" (stream under `body-blood-serum`), `concentration/ug-l` (ng/mL is the
  same unit), LOINC `2857-1`, SNOMED CT `63476009` *Prostate specific antigen measurement*. Total PSA only: free PSA
  (`10886-0`) and the free/total ratio (`12841-3`) stay coded.
- **`body-urine-chemistry-creatinine`**, in a new group **`body-urine-chemistry`** ("Urine chemistry" / "Chimie
  urinaire") under `body-urine`, beside `body-urine-hormones`: a spot urine concentration, `concentration/mg-dl`
  (LOINC `2161-8`) first and `concentration/mmol-l` (`14683-7`) second, with the molar-mass factor mg/dL → mmol/L
  0.0884 (113.12 g/mol); SNOMED CT `271260009` *Urine creatinine measurement*. Any timed collection stays coded: the
  24-hour rate (`2162-6`, `14684-5`) and the 24-hour concentration (`20624-3`, `25886-3`).
- Codes checked in loinc-db (LOINC 2.83, ACTIVE, property and system) and snomed-db (20260201, active). Fable review:
  ship with edits, all applied (the group and key, the option order, the label, devNotes, the 24-hour codes).
- The FHIR scope lock gains the two leaf streams, each its own `Observation|laboratory` grant root, like every
  sibling. BLOOD-CHEMISTRY.md § Stream tree.
- **For consumers:** results already stored as `lab-result/coded-v1` under `2857-1`, `2161-8` or `14683-7` are now
  owned by an item and can move to it (BLOOD-CHEMISTRY.md § Moving a result to its item).
- Tests `[LAB429-1]` to `[LAB429-4]`.

## [4.28.0] - 2026-11-22

Plan 133. Additive: one item, one eventType, one code source; no new stream and no new scope key; a minor release.

### Added: "no known allergy" (ALLERGY.md § No known allergy, FHIR-MAPPING.md § No known allergy)

A blank allergy list is not the same as "none", and HDS had no way to say it (an import refused it).
- **Item `allergy-none-known`** (`definitions/items/allergy.yaml`), eventType **`allergy/none-known-v1`**, on the
  `allergy` stream, under the same bare scope key `AllergyIntolerance`: no new consent unit (the scope lock
  acknowledges the item under `allergy`). A composite, `repeatable: unlimited`, no duration. Content
  `{ scope, verificationStatus?, notes? }`: `scope` required, one of `all`, `medication`, `food`, `environment`
  (en and fr labels); `verificationStatus` and `notes` shared with the allergies. The eventType refuses `status`,
  `categories`, `type`, `criticality`, `lastOccurrence` and `reactions`. `event.time` is when the statement was made,
  never an onset.
- **Code source `{ from: enum, field, codings }`** (an `AllergyIntolerance` only): one coding per value of a
  required string enum of the content. The block gives each scope its SNOMED CT code: `716186003`, `409137002`,
  `429625007`, `428607008` (all active in the 20260201 International Edition). The build requires the `codings` keys
  to equal the enum and the `select` field's options, each a SNOMED CT coding, unique, each key `all` or an allergy
  category; it refuses the source on any other resourceType.
- **Checker:** an `AllergyIntolerance` with a code from an enum is a "no known allergy": exempt from the `status`
  rule, checked against its own field set (`ALLERGY_NONE_KNOWN_FIELDS`), and refused if its eventType or composite
  declares an allergen field. The allergen items keep every existing check. Tests `[ALG-NKA-1]` to `[ALG-NKA-7]`.
- **Rendering and import** are hds-fhir-js work, documented here: `code` from the scope, `clinicalStatus` active,
  `recordedDate` the event time, no onset; the "No known allergy first" import rule now places the four codes, the
  retired `160244002` and the IPS no-known codes on the item, and still refuses latex and the other narrower
  concepts, `no-allergy-info`, a contradicting allergen coding and an `inactive` or `resolved` clinical status.
- Docs: ALLERGY.md and FHIR-MAPPING.md no longer say "drug" for the medication scope or "static code" for its code.

## [4.27.0] - 2026-11-21

Plan 128. Additive: one notice code; no schema, item, stream or alert-kind change; a minor release.

### Added: the notice `ready` (CONVERSATION.md § Notice and error codes)

perki's live test: a new connection's chat was empty, so she did not know what to do with it. A contact that reads
documents now tells her once, right after it receives her accept, that it is ready to read the documents she shares
in the conversation (notice `ready`, no `about`).
- **Once per relationship.** A contact that starts sending it later sends it once to each relationship it already
  has. It deletes its alert copies within 24 h (R10), so it keeps a marker per relationship (the relationship id and
  the fact, nothing else) until the relationship ends.
- **Rendering.** Her app renders it at its place in time (first in a new relationship), as a fixed text with the
  contact's name. For a `vouched` app it adds the app's catalogue or manifest `description`; an unvouched description
  is never shown. en and fr examples are given. No text of the contact's travels (R6, R12).
- Optional; listed in § The flow (before the steps) and in § What a counterparty implements. Test `[CNV-DOC-9]` registers it.
  Reviewed by Fable: "ship with listed changes", all applied.

## [4.26.0] - 2026-11-21

Plan 128. Additive: one conversation kind, two question codes, one notice code, a basis value, two
answer fields, three `clientData` keys; no item, stream or alert-kind change; a minor release.

### Added: a document's date and kind, asked in the conversation (CONVERSATION.md, DOCUMENTS.md)

perki: the import form no longer asks Day and Kind. The document sits on her timeline at the moment she added it, as
"Other document", until she confirms the date and kind a contact proposes in the chat.

- **The placeholder** (DOCUMENTS.md § A document waiting for its date and kind): kind `other`, `time` the moment she
  added it with no precision, and `clientData.hdsDocumentPending: ['time', 'kind']`. Readers show "date not confirmed"
  and "Other document"; the FHIR rendering omits `date` while `time` is pending (FHIR-MAPPING.md). Any write that sets
  a field removes its entry. One sentence of exception to "never the upload date".
- **`proposed-document`**, a new kind on `received`: `proposal` with a `documentKind` (a `documentKinds` key) and/or a
  date (`time`, `timePrecision` day, month or year, never unknown), `status` clear or check, optional `anchor` and
  `extraction` (no vouching: only a key and a date reach the document, on her tap). At most one open per contact and
  document, and only onto a document whose `hdsDocumentPending` holds a proposed field, so an older app never gets one.
- **A stale flag** (an older app set the date or kind and left the flag) is recognised and ignored: `time` is pending
  only without `hdsTimePrecision`, `kind` only while the kind is still `other`.
- **Two question codes**, `which-document-kind` (2 to 8 kind keys) and `which-document-date` (`context.dates`), each
  naming its `proposed-document`; neither writes nor triggers a re-proposal.
- **§ Writing a document's date and kind**: one `events.update` of the document, only the fields still pending (the
  first confirmation wins, her own edit is never overwritten). Her answer lists the fields in the new
  `answer.applied` (`time`, `kind`), never in `written`, which stays the list of values to delete on `not-mine`. When
  nothing is pending any more, her app answers `skip` with the new `basis: not-pending`.
- R2, R3, R5, R8, R9 and R10 say how the new kind is counted, checked, kept and deleted. The `proposed-values` alert is
  reused as its wake-up. A contact does not wait for it, nor for the two document questions, to post `done`, and does
  not count them in `task-status.counts`.

### Added: her note on an answer (CONVERSATION.md § Her note)

perki's one-by-one conversation: she may comment on what she answers. `answer.note`, plain text, at most 1000
characters, on any action (a comment alone is a `skip` with a `note`, with every effect of a skip). It never changes
the action, travels in no alert (R6), is never echoed, and her app removes it after `done`, or 24 h after the answer
when the work was already done, on `not-mine` or on unshare (R10). New notice `note-not-read` (about the document,
once per document) for a contact that does not read notes.

### Added: a document's values, `hdsDocumentValues` and `hdsPrintedIn` (PROVENANCE.md)

perki: the document lists the values tied to it, those read from it and, apart, those she already had that it prints
("listed, but not as the original source"). Shape chosen on Fable's review, so that no contact the document is shared
with learns which older events of hers match (4.25.0's "never which event" holds):

- **`clientData.hdsDocumentValues`** on the document: `{ <value event id>: "source" }`, the values written from it.
  An index, not the link (`related` on the value stays authoritative), written by her app best effort after the
  answer. Its ids are already in her answers' `written`, so its readers learn nothing new.
- **`clientData.hdsPrintedIn.<document event id>: true`** on a value she already had, written by her app when an
  automatic `duplicate` matches it. Not its source; the document's view finds them with one `clientData` query.
- Dangling ids are skipped by readers and dropped on the next write; `not-mine` removes both. The `related` rule now
  names the index.

### Added: specimen codes (CONVERSATION.md § Specimen codes)

The options of `which-specimen` are registered with en, fr and es labels: `serum-plasma`, `whole-blood`,
`citrated-plasma`, `rbc`, `urine`, `urine-24h`, `semen`, `csf`, `stool`, `saliva`.

### Published

`json-schemas/hds-document-pending.json`, `hds-document-values.json` and `hds-printed-in.json` (source
`src/schemas/clientDataKeys.js`). Tests `[CNV-*]`: the new kind under draft-04 and draft-07, the MUST rows, the
examples, the specimen table and both keys.

## [4.25.0] - 2026-11-21

Additive (plan 128): the conversation's automatic `duplicate`, a printed sampling time, and a self-contained document
anchor. One enum value and two optional fields; no item, stream, alert or `fhir` change; a minor release.

### Added: `basis: existing-value`, a value she already has (CONVERSATION.md, plan 128)

perki, on a cumulative report read per column: "You should be able to process a multi day report (and skip duplicates)".
A cumulative report repeats days already read from earlier reports, and the contact cannot see her record (D17).

- **What her app does.** It answers `duplicate` itself, `basis: existing-value`, for proposed values already in her
  record. One answer per comparison run (`inReplyTo` the first matched, `candidateIds` all), no tap.
  - Any contact's proposals, never one contact's only.
  - Only proposals she could confirm (vouched engine, R9), and only while no `is-this-yours` is open or `not-mine`.
  - The disclosure to the contact is stated.
- **What counts as already there**, new § A value she already has:
  - **Same item,** and not written from this document (by `sourceKey`).
  - **Same day,** only at `day` precision. An exact-time event in `[D 00:00 UTC − 14 h, D+1 00:00 UTC + 12 h)`, or on
    day D in its `hdsTimeZone`.
  - **Equal value.** Same type to 12 significant digits, with the comparator. Another type converted into the
    proposal's unit, within half the last printed digit; an unreadable printed value never matches. Coded lab results
    by the same `system` and `code`.
  - **One for one, per document,** with a deterministic tie-break.
- **What she sees.** The value is shown as already in her record and can be added anyway while it exists (until
  `done`). § Answers now says a `written` entry settles for good, otherwise the latest answer that counts, so a later
  `confirm` wins.
- **Writer-MUST rows** split by basis. R3 gains the rule; the `profile-match` normalisation now also ignores commas
  ("DUPONT, MARIE").
- **R5:** a column is part of the record. **R6:** "a time" added. **R8:** an app or contact that does not know the
  basis does not count the answer, which is why contacts read it before any app sends it. **§ minimum:** a contact reads
  it.
- A documented example of the automatic answer.

### Added: `proposed-value.printed.samplingTime`

`HH:MM` (24 h, normalised), display only: the sampling time printed over the value's column on a report with one
column per sampling, so two same-day draws can be told apart. Never the value's time, never over CMC.

### Added: `hdsSourceAnchor.eventId`, a self-contained anchor (PROVENANCE.md)

perki: the anchor "should send the event.id + attachment id of the document, and the zone to highlight <= one module
that can be reused for other purposes".

- `hdsSourceAnchor` gains optional `eventId`, the `file/xds-v1` document; `related` keeps naming it for queries.
- Whoever may read the event and the document finds the zone from the anchor alone.
- One shape for any event pointing at a zone of a document: a value, a note, a conversation item (proposed value
  `anchor`, `is-this-yours` `context.anchor`, which carry the same field).
- Writers set it from 4.25.0. A reader takes the document from `eventId`, else from `related`, and ignores an anchor
  whose `eventId` disagrees.
- Her app sets it on every value it writes from a proposal.
- `message/hds-reader-v1` (superseded) keeps its earlier shape.

### Tests and review

- **Tests:** the automatic `duplicate` per basis; `samplingTime` (valid, and `25:00`, `8h30`, a number rejected; the
  pattern pinned); `eventId` in the anchor and its copies; the documented examples.
- **Fable review, two rounds:** "ship with edits" each time, all taken, except published test vectors for the
  comparison, which live in hds-lib's tests. The second round brought:
  - a MUST row: a conversation anchor carries `eventId` = `about`;
  - R11: an anchor whose `eventId` is not `about` is ignored, and dropped when the value is written;
  - PROVENANCE.md: `eventId` must be a key of `related`;
  - one for one across comparison runs;
  - the cross-type tolerance scaled from the printed unit;
  - the `sourceKey` exclusion for any engine.

## [4.24.0] - 2026-11-21

Additive: two registered conversation codes (plan 128) and two more documented `rememberNever` prompt ids. No item,
stream, eventType, option value, schema or `fhir` block change; a minor release.

### Documented: two more `rememberNever` prompt ids

`rememberNever` (4.23.0) gains two prompt ids (B-2026-11-20-17): `input-method:<item key>` (keep the method chosen in
the entry form of a convertible item other than cervical fluid, such as mood) and `unit:<item key>` (keep the unit
chosen in the entry form of an item with variations), each kept as the item's `preferred-input-` setting on Yes. The
item key is everything after the first `:` and only names the prompt's item; a reader ignores an id whose item key it
does not know. When the person asks for a prompt again, a writer removes only ids of the forms the description names
and keeps every other. `[DSET-SET-2]` validates both forms. Fable-reviewed (clean with edits, applied).

### Added: notice `several-sampling-dates` and error code `reading-failed` (CONVERSATION.md, plan 128)

Two bare HDS codes registered in § Notice and error codes, both met by the HDS Reader on real reports.
- **Notice `several-sampling-dates`** (`about` the document). A cumulative report prints one value column per sampling
  day, and the contact proposes no value from it: nothing proposed, no question, `done` with zero counts, and no date
  in the notice (R6). It is sent instead of `no-result-found`, never with it; it is not `which-date`, which asks for the
  one day all the waiting values share. Until now the Reader sent `no-result-found`, which reads as "no result printed".
- **`task-status.errorCode` `reading-failed`.** The attachment is of a type the contact reads, but fetching or reading
  it failed. The contact retries on its own, and a later `task-status` supersedes the error (R4).
- **Wording tightened on two 4.22.0 codes, meaning unchanged:**
  - `no-result-found`: the read completed and recognised no line; a failed read is `reading-failed`.
  - `no-attachment`: no attachment, or none of a type the contact reads; not retried.
- **Schema and tests.** The alert schema is unchanged: codes were already open patterns, so an app that does not know
  them still shows a generic text (R8). `[CNV-DOC-9]` pins the registered codes, checks that every table row is parsed,
  and validates each code in its alert.
- **Review.** Fable-reviewed ("ship with edits", all taken). The HDS Reader engine switches to the new notice once
  hds-webapp renders it.

## [4.23.0] - 2026-11-21

Additive: two documented `settings/hds-webapp-diary` keys (plan 134); one datasource and one vocabulary for allergy
reactions (plan 133); cervical-fluid converter v1, the Creighton notation as the book's grammar generates it, with one
converter pack per version (plan 131). No item, stream, option value or `fhir` block change; one eventType description
(`source.annotations`). `pack-latest.json` is unchanged (JSON-equal to the pack published before); the converter
index gains `versions`, and cervical-fluid's `latestVersion` becomes `v1`. A minor release.

### Added: `stars` and `rememberNever` documented on `settings/hds-webapp-diary`

hds-webapp's Add data offers ⭐ entries: several items entered together on one page, one event per item filled, all at
the same time (plan 134). `stars`, an array of `{ id, group?, name?, items }`, is now a documented key. `id` is `cycle`
(the app's cycle entry: mucus and vaginal bleeding) or `star-` and 8 base36 characters; `group` is the hds-webapp kind
whose list shows the row (optional; else the app's own for its id, or the kind of the first item); `items` are item
keys of this model, in order (a reader keeps the first 8), and an empty array hides the entry. An app-defined id absent
from the key reads as the app's default, so the key is written only once the person changes something. A ⭐ entry id is
not a card id. The event's description now counts ⭐ entry ids among its values and their names among the labels the
person gave. Documentation only: the shape stays owned by hds-webapp (no `required`, open). `[DSET-SET-2]` validates an
event with `stars` (draft-07 and draft-04). Fable-reviewed (clean with edits, applied).
`rememberNever`, an array of prompt ids, holds the "remember it?" prompts the person declined for good
(`charting-method`: the offer, in an entry form, to make the method of a cervical-fluid observation the person's
charting method). Later is not stored; an id names a prompt, never a value; a reader ignores an id it does not know.
`methodLater`'s description now says it is the set-up's deferral only. The event's description counts prompt ids among
its values.

### Added: allergy reactions, what an entry UI needs to enter them (plan 133)

- **Datasource `manifestation`** (`datasets://manifestation`, result key `manifestations`, value fields `label` and
  `codes`): the coded choices for an allergy reaction's `manifestations[]` (ALLERGY.md § Datasource), served by
  datasets-service 1.4.0. No item field names it.
- **Vocabulary `allergy-reaction-severity`** (`definitions/vocabularies/allergy.yaml`): en/fr labels of
  the binding path `reactions.severity` on `allergy/coded-v1` and `allergy/basic-v1`, FHIR code = the stored value.
- The vocabulary loader resolves a path through an array of objects (`reactions.severity`), not only an array at
  its end. Fable-reviewed (ship with fixes, applied).

### Added: one converter pack per converter version
- `dist/converters/{itemKey}/pack-{version}.json` for every converter version. The pack of converter vN holds each
  method at its newest model version not above vN, and every method carries that `modelVersion`.
- The converter index (`converters` in `pack.json`) lists `versions` per item key. hds-lib 2.60.0 fetches the highest
  one it supports; `latestVersion` is informational.
- `pack-latest.json` is the v0 pack without `modelVersion`, as published before, and stays so: hds-lib before 2.60.0
  fetches only that URL.
- A published pack is frozen: `tests/fixtures/converter-packs.sha256.json` pins each one, and `scripts/deploy.sh`
  refuses a build that changes or drops a deployed `pack-latest.json` / `pack-vN.json`. The build refuses a version not
  named `v<number>`, a converter yaml whose `version` is not its file name, and a model version with no converter
  version of the same name (AGENTS.md §6).
- Cervical-fluid converter **v1** (`converter/v1.yaml`): same dimensions, weights, colours and temperature rules as v0.
  Its pack differs from v0 only by Creighton.

### Added: Creighton model v1
- `models/creighton/v1.json`, a byte copy of model-cervical-fluid `src/definitions/v0/creighton.json`: 106 codes
  from the book's grammar and the practitioner's answers. The 36 codes of v0 keep their vectors. The 70 new codes
  are `produce: false` (offered for entry, never produced by a conversion); 11 of the 36 are `offer: false` (not
  offered for entry, still read and produced). Every option has
  `parts` (its parsed code), and the method has a `notation` block (the rows a picker shows, and the frequency
  annotation X1, X2, X3, AD, required with a code).
- `models/creighton/v0.json` is unchanged (the 36 codes, model-cervical-fluid `tools/creighton-original-v0.json`).

### Changed: `vulva-mucus-inspect/9d-vector` documents `source.annotations`
- `content.source.annotations`, an object of strings: qualifiers of the record in the source method that the vector
  does not carry (Creighton `frequency`). Scoped to `source.key`; written at entry only; a reader that does not
  know it keeps it as is.

## [4.22.0] - 2026-11-21

A conversation between a person and any contact (plan 128): the HDS Reader becomes a standard counterparty, and
the contract is public so a third party can plug in its own. Additive: one root stream, one eventType, five alert
kinds and one published schema; `message/hds-reader-v1` is unchanged and marked superseded.

### Added
- **Stream `conversation-items`** (root, `explicitGrantOnly`, no children in the model, label "Conversation items" /
  "Éléments de conversation"; CONVERSATION.md): two children per relationship created by the person's app, `conv-` +
  12 lowercase base36, name = id, `clientData.hdsConversationItems = { relationship, direction }`: `received` (the
  contact's questions and proposed values, granted `contribute`) and `sent` (her answers, granted `read`). No item in
  the subtree. The third marked root, after `genetics` and `questionnaire`.
- **eventType `message/hds-conversation-v1`**: three closed kinds discriminated by `content.kind`. `question`
  (`about`, `code` as an open code with the six HDS codes registered and `x-<vendor>-` reserved for third parties,
  `candidateId?`, `options?` (codes up to 128 characters, so any item key), `context?` with `identity` and `dates`
  from H2 rev. 2 and `anchor`); `proposed-value` (the reader-v1 `reading` fields without `confidence` and
  `kbEntries`, plus `about`, `replaces?` and a required `extraction`); `answer` (`inReplyTo`, `about`, `action`,
  `candidateIds?`, `option?`, `time?`, `timePrecision?`, `basis?` (`profile-match`), `written?` as
  `[{ candidateId, eventId }]`; no value travels). Only `confirm` / `correct` on a proposed value write a value; an
  answer to a question writes nothing and the contact re-proposes with `replaces`. Every id has the `related` path
  pattern and at most 64 characters.
- **`notification/alert-cmc` kinds `task-status`, `notice`, `question`, `proposed-values`, `answer`**
  (CUSTOM-FIELDS-AND-SYSTEM.md): value-free pointers with fixed localised titles and bodies; their `hds` block is
  published as **`json-schemas/hds-conversation-alert.json`** (source `src/schemas/conversationAlert.js`, draft-04 and
  draft-07).
- **CONVERSATION.md**, normative: the by-reference principle, the children and their grants, the flow, the question
  codes and allowed answers, the writer MUSTs, rules R1 to R12 (child decides the writer, binding and void, the
  automatic `profile-match` answer, never over CMC, dropped lines and identity, fallbacks, proposal and engine checks,
  retention, pointer containment, fixed alert words), how the person's app writes a value (`sourceKey`
  `<engine>:document:<document event id>:<candidateId>`), chat, and the minimum a counterparty implements.

### Changed
- **`message/hds-reader-v1`**: description and HDS-READER.md marked superseded; schema unchanged. GENETICS.md,
  PROVENANCE.md (index row `hdsConversationItems`, the `related` mirror list, the conversation `sourceKey`), README and
  AGENTS updated.

## [4.21.0] - 2026-11-20

Allergies and intolerances (plan 133). Additive: one root stream, two items, two eventTypes, one datasource, an
`AllergyIntolerance` block under a new bare scope key, and two composite field types; no existing key, stream, option
value or `fhir` block changes.

### Added
- **Stream `allergy`** (root, no children; label "Allergies and intolerances" / "Allergies et intolérances") and
  **items `allergy-coded` and `allergy-basic`** (ALLERGY.md): composites, `repeatable: unlimited`, no `duration`
  (time + duration is reserved for an abatement, refused in v1). The coded twin selects its `allergen` through a
  `datasource-search` field (datasource `allergen`), the basic twin takes a `name` as written. Both share one field
  set through YAML anchors: `status` (required select), `verificationStatus`, `categories` (multi-select), `type`,
  `criticality` (selects), `lastOccurrence` (date), `notes`. `reactions` is not a form field (an array of objects, as
  procedure `findings`). event.time is the onset; `status` is stated by every writer, never defaulted;
  `verificationStatus` is never defaulted to `confirmed`.
- **eventTypes `allergy/coded-v1` and `allergy/basic-v1`**, identical but for `allergen` (a datasets-service
  selection with at least one code and a non-empty `label.en`, no `drug.product`) and `name` (non-empty): `status` required (`active`, `inactive`,
  `resolved`), `verificationStatus` (`unconfirmed`, `confirmed`), `categories` (unique, at least one, `food`,
  `medication`, `environment`, `biologic`), `type`, `criticality`, `reactions` (at least one, each with at least one
  manifestation holding a text or a label, `codes` only with a label, `severity` `mild` / `moderate` / `severe`,
  `notes`), `lastOccurrence` (`YYYY`, `YYYY-MM` or `YYYY-MM-DD`, month and day in range), `notes`. Both flavours (draft-04, draft-07).
- **Datasource `allergen`** (`datasets://allergen`, result key `allergens`): substances only in v1. The datasets-service
  kind ships separately; until then the coded item's search returns nothing.
- **`fhir` blocks: `AllergyIntolerance`** (US Core `us-core-allergyintolerance` on `us`, IPS `AllergyIntolerance-uv-ips`
  on `ips`, no `ch`), a **bare scope key** granted on `allergy` (`fhirScopes.AllergyIntolerance: ["allergy"]`, locked).
  No category table: the content `categories` is never a scope category, for good. The coded twin's code comes from
  the datasource, the basic twin's as text: the `{ from: text, field }` code source now applies to an
  AllergyIntolerance too. FHIR-MAPPING.md § AllergyIntolerance has the render and import rules (onset, statuses and
  their systems, refused verification values, reactions, `lastOccurrence` truncation, what is not carried), with the
  import decisions of 2026-11-20: no `clinicalStatus` refused; an out-of-set category, type, criticality or severity
  dropped and reported; an `onsetPeriod` start as the onset, the period in `notes`; the no-known-allergy codes refused
  before placement.
- **Build (`src/fhir.js`, `checkAllergyIntolerance`):** an AllergyIntolerance takes a datasource or text code, no
  category, value, split or dosage, and its item no `duration`; its eventType declares and requires `status` (never a
  nullable form field), and the content the
  renderer reads by name keeps its JSON types and exactly its enums (`ALLERGY_FIELDS`, `ALLERGY_REACTION_SEVERITIES`,
  exported); on a composite each is a field of its type and counts as mapped, and a `reactions` field is refused.
- **Composite field types `datasource-search` (with `datasource`) and `multi-select`** (`src/schemas/items.js`,
  `src/items.js`): a `datasource-search` field names a known datasource, takes no `options` and matches an object
  property; a `multi-select` field has string option values and matches an array property whose `items.enum` holds
  them; `datasource` on any other field type is refused.
- Tests `[ALG-*]` (`tests/allergy.test.js`).

### Consumers
- hds-fhir-js renders and imports the block in its next release (plan 133 phase 3); until then a renderer from 0.8.0
  serves an allergy event as the generic Observation of its item. Release order: data-model, hds-fhir-js, the facade
  pin and the extension options, then the apps.
- hds-forms-js and hds-lib meet a `datasource-search` and a `multi-select` field inside a composite for the first time;
  the entry UI (plan 133 phase 5) checks both before the items are offered in a form. It must also write no empty
  `categories` and a `lastOccurrence` at its precision (`YYYY`, `YYYY-MM`, `YYYY-MM-DD`), never a full datetime.
- hds-lib `eventToShortText` skips object and array content fields, so an allergy displays as its first string field
  until plan 133 phase 5 teaches it the allergen: display work for the entry-UI phase.

### Fixed
- **eGFR: one result per time on import** (B-2026-11-19-34): FHIR-MAPPING.md § Import now also covers a report that
  states two different eGFR equations for one subject and time: after the population-pair rule, the result first in
  a fixed equation order (`69405-9`, CKD-EPI 2021, CKD-EPI 2009, MDRD, Schwartz) is kept and the others are left
  out. None is imported for a tie at the best rank with different values, for Schwartz beside an adult equation
  without `69405-9`, or for a per-population result beside a dropped pair. hds-fhir-js 0.10.6 `egfrSetAside`
  implements it.
- **A medication or procedure period within one period, on import** (B-2026-11-16-19): FHIR-MAPPING.md now says what
  PARTIAL-DATES.md § Spans already implied. A `stopped` or `completed` MedicationStatement period within one period
  imports as one intake (its regimen kept, a `statusReason` refused), listed as the second lossy medication mapping.
  A Procedure start within its end's period is a point event, like an end within the start's. hds-fhir-js 0.10.7
  implements both.

## [4.20.0] - 2026-11-19

The HDS Reader: provenance of a value read from a document, and the dialogue that confirms it. Additive: one
eventType, two `clientData` keys; no item, stream, option value or `fhir` block change.

### Added
- **`clientData.hdsSourceAnchor`** (PROVENANCE.md § Values read from a document by a program): where a value read from
  a document is printed in it, `{ attachmentId, page, bbox? }`. `attachmentId` the document event's Pryv attachment
  id; `page` the page within it, from 1 (an image is 1); `bbox` `[x, y, width, height]` in percent of the page as
  displayed (a PDF's CropBox after `/Rotate`), origin top left, absent when the reader has no box it trusts. Closed: no
  text, no value, no OCR output. A reader ignores an anchor whose attachment it cannot find.
- **`clientData.hdsExtraction`** (same section): `{ engine, engineVersion, kbVersion, backend, confirmedBy,
  corrected? }`, the first five required. Program id (lowercase, the `<tool>` of its `sourceKey`), semver versions,
  an opaque id of the backend configuration (no spaces, never parsed), the **role** that confirmed the value
  (`person` only in this version), never a name or account id, and `corrected: true` when the person changed the
  value, the item or the unit. Written only on a confirmed value, under `create-only`, so it
  describes the event as created ("originally read by" once another access modified it).
- Both keys are closed objects, published as `json-schemas/hds-source-anchor.json` and
  `json-schemas/hds-extraction.json` (source `src/schemas/clientDataKeys.js`, draft-04 and draft-07); PROVENANCE.md
  indexes them. A printed value and unit of a rescaled value, if ever written, get their own key, never
  `hdsExtraction`.
- **eventType `message/hds-reader-v1`** (HDS-READER.md): the dialogue between the Reader and the person, on
  `hds-reader-dialogue` in the Reader's own app tree (not a model stream; the placement is decided again before the
  first production write). `content.kind` discriminates nine closed kinds: `job`, `notice`, `reading`, `question`,
  `answer`, `access-request`, `access-result`, `written`, `summary`. `reading` carries what the document prints;
  `answer` may carry the corrected number (and the date given in answer to `which-date`); everything else is codes, ids
  and counts. No free-text kind. Event ids in content (`inReplyTo`, `eventId`) are mirrored in `clientData.related`
  (PROVENANCE.md list extended). One encoding per answer (`choose` + `option` for the which-* and is-fasting
  questions, `confirm` + `time` / `timePrecision` for which-date, `confirm` or `not-mine` for is-this-yours, and
  `candidateIds` on every answer to a reading); `kept-aside` is set by the Reader at reading time, never after an
  answer. Writers validate, readers dispatch on `kind` and fall back on unknown values; an answer counts only when
  written by the person's app and is void if a reading it covers changed after it; retention rules delete readings
  once written, skipped, or disowned. Printed flags and `hdsFlag` up to 16 characters.
- Tests `[RDR-*]` (`tests/hdsReader.test.js`): both flavours, every kind valid, closed objects, free text rejected in
  codes, ids, options and dates, exact enums and field lists, the inlined copies pinned to the key schemas, the
  published files, the model's ids fitting the patterns, the documentation examples valid.

### Consumers
- Nothing reads these yet. The Reader engine writes them; hds-webapp shows the dialogue and the anchor crop. A reader
  that does not know the keys ignores them, as any `clientData` key.

## [4.19.2] - 2026-11-19

Documentation only. No key, stream, eventType, option value, schema or `fhir` block change.

### Fixed
- **eGFR population pairs on import** (B-2026-11-16-17): FHIR-MAPPING.md § Import now states the rule for a report
  that sends both codes of a population pair (MDRD female / male, MDRD and CKD-EPI black / non black) for one subject
  and time: both are left out, the report's population-neutral eGFR result at that time standing for them, or none
  imported when it has none. hds-fhir-js 0.10.5 `pairedEgfr` implements it for the importing bridge.

## [4.19.1] - 2026-11-19

Documentation only. No key, stream, eventType, option value, schema or `fhir` block change.

### Fixed
- **The FHIR import of a qualified Condition** (B-2026-11-19-15): FHIR-MAPPING.md § Import and CONDITION.md § The
  second status now state that a Condition whose `verificationStatus` is `provisional`, `differential` or
  `unconfirmed`, or any stated value other than `confirmed`, is refused, as hds-fhir-js 0.10.3 does. CONDITION.md no
  longer records the importer as a known gap to its rule that a qualified diagnosis is never written as
  `condition-coded`.

## [4.19.0] - 2026-11-19

A value for a date nobody knows. Documentation only: no key, stream, item, eventType, option value, schema or `fhir`
block change; `hdsTimePrecision` is a documented `clientData` convention, not a schema.

### Added
- **`clientData.hdsTimePrecision: unknown`** (PARTIAL-DATES.md § A date nobody knows): the person was asked for the
  date and does not know it at all. `time` is then only the moment the event was recorded and makes no claim about
  the event. Written only from the person's answer, never by an importer on its own. Allowed on a closed list of
  history items (`condition-coded`, `finding-coded`, `procedure-*`, `treatment-*`, `encounter-visit`,
  `medication-intake-*`, `document`), never on a measured value or a prescription. The end may be known, the length
  never is: `duration: null` for a running span, a finite `duration` only as an end after the recording moment,
  with `hdsEndPrecision` required (stopping a medication period, a condition's abatement); no `unknown` for
  `hdsEndPrecision`; no `hdsTimeText` / `hdsTimeZone`. Readers show "date unknown", keep the event off any time axis
  (charts, timeline positions, latest value, "since", age at onset), and keep an ongoing period current. An edit
  that withdraws a date sets `unknown`.
- **FHIR rendering of `unknown`:** the date element carries only the `data-absent-reason` extension, code
  `asked-unknown` (`_onsetDateTime`, `_performedDateTime`, `_effectiveDateTime`, `effectivePeriod._start` with a
  known end as `end`); a DocumentReference has no `date` and takes `attachment.creation` only from `creation`; a
  vital-sign, laboratory or screening event with `unknown` is refused, and so is a procedure with `unknown` and a
  `duration`. The recording moment is an exact instant in the period tests: only an end after it is written. A date
  learned later keeps the end (duration recomputed); withdrawing a date drops a finite duration, and is refused on
  an ended medication period.
  FHIR import still refuses a resource with no date (open point), and a Condition onset stated absent no longer
  falls through to `recordedDate`. CONDITION.md, DOCUMENTS.md, MEDICATION.md and FHIR-MAPPING.md link to it.

### Changed
- PARTIAL-DATES.md § Spans: `hdsEndPrecision` takes the same values except `unknown`, and an `unknown` start never
  lends its precision to an end.

### Consumers
- A reader written before 4.19.0 reads the new value as absent and shows the recording moment as the event's date.
  hds-lib's `formatEventDate` and the timeline / chart readers need to learn it before a writer uses it.
- hds-fhir-js renders and refuses as above only once it implements this release (`toFhir` data-absent-reason,
  DocumentReference `date`, the Condition `recordedDate` fall-through in `fromFhir`).

## [4.18.1] - 2026-11-19

Text fixes from a review of the model against printed lab reports and documents. No key, stream, eventType, option
value, schema or `fhir` block change.

### Fixed
- **Two wrong SNOMED CT references:** `function-usual-activities` carried 413156007 (Left ankle circumference), now
  284545001 Ability to perform activities of everyday life; `symptom-pain-sore-breasts-severity` carried 290077003
  (Edema of breast), now 53430007 Pain of breast and 55222007 Tenderness of breast. FUNCTION.md and SYMPTOMS.md
  aligned; FUNCTION.md no longer lists the invalid 284774004 and the unused 228127002.
- **Labels that read as another measurement:** BUN option "BUN mg/dL" / "Azote uréique mg/dL" (urea nitrogen, not
  urea mass); `profile-name` en "First name" (fr was already "Prénom"); "Mucus peak day" / "Jour sommet de la glaire"
  and "Average mucus peak day" / "Jour sommet moyen de la glaire"; `fertility-pregnancy` option `abortion` en
  "Induced abortion (termination)"; vulva items "Vaginal bleeding intensity", "Brown/dark vaginal bleeding",
  "Blood clots in vaginal bleeding", en "Cervix position". Stream names are deliberately unchanged (already written
  into accounts), so these items' label and stream name now differ. Labels reach FHIR output as the HDS item
  coding's `display`.

### Added
- **devNotes on items a printed label can be mistaken for:** urea mass vs BUN (×2.14 in the same unit); mEq/L
  (also "mval/L") = mmol/L for sodium, potassium, chloride, bicarbonate, but 2 × mmol/L for calcium and magnesium;
  ESR first hour only; "not this item" notes on calcium (ionised, corrected), vitamin B12 (holoTC), 25-OH vitamin D
  (D3 / D2 fractions, a lone "25-OH D3" line), PTH (PTHrP, third-generation, fragments; "1-84" alone does not
  exclude), progesterone (17-OH), DHEA-S (DHEA), globulin (electrophoresis fractions, immunoglobulins, SHBG, TBG,
  thyroglobulin).
- **Documentation rules:** a product's strength stays in `name`, never in `doseValue` (MEDICATION.md); French
  "déjeuner" / "dîner" by country (MEDICATION.md); a qualified or negated diagnosis is never `condition-coded`, the
  FHIR import's `provisional` / `differential` / `unconfirmed` noted as a known gap (CONDITION.md); one rule for time
  and duration: absent duration = point event, `null` = ongoing, an unknown date is asked and never taken from the
  document (PARTIAL-DATES.md, linked from CONDITION.md, TREATMENT-PROCEDURE.md and FHIR-MAPPING.md); wild type and a
  bare genotype are never `present`, `zygosity` only with `present` (GENETICS.md).

### Removed
- FINDING.md no longer lists "a genetic test result" as a finding (GENETICS.md).

## [4.18.0] - 2026-11-18

Licence change, and a terminology-lookup page. No stream, item, eventType or `fhir` block changes.

### Changed
- **The model content is licensed under CC BY 4.0** from this release: `definitions/`, `documentation/` and the
  published pack. The code (`src/`, `scripts/`, `tests/`) stays BSD-3-Clause; `package.json` declares
  `BSD-3-Clause AND CC-BY-4.0`. Releases up to 4.17.1 remain available under BSD-3-Clause in their entirety, content
  included; that grant is not withdrawn. CC BY 4.0 applies to the content as published from this release. The JSON
  Schemas may be used under either licence.
- LICENSE carves out third-party material (LOINC, SNOMED CT with the CH Term value sets and Swiss extension, other
  code systems, third-party product names), and adds a notice on the model's name
  and on conformance: a modified version is not the HDS Data Model, and "compatible with the HDS Data Model
  `<version>`" stays allowed.
- The SNOMED CT notice uses SNOMED International's standard attribution ("used by permission", College of American
  Pathologists origin). It states that Health Data Safe holds a SNOMED CT Affiliate Licence obtained through eHealth
  Suisse and grants no licence or sublicence in SNOMED CT: users need their own.

### Added
- `TERMS.md`: terms of use of the hosted service at model.datasafe.dev (open to all, attribution, fair use, no
  warranty, Swiss law). The build publishes `LICENSE.txt` and `TERMS.txt` next to the pack, links them from the landing
  page, and adds `license` and `attribution` to `version.json`.
- `CONTRIBUTING.md`: contributions are signed off under the Developer Certificate of Origin (DCO).

### Docs
- **`documentation/TERMINOLOGY.md`** (site-agents#36 A8): terminology lookups when a writer codes a person's record.
  A lookup sent to a third party carries one bare code at most, never a name from the record. A third-party
  terminology service only checks a code the record prints (`$lookup` by code); a text search there or on the web is
  not allowed. Local lookups come first: the pack, the local MCP's `search_items`, a terminology copy the writer
  holds. HDS datasets-service searches send the name only, with the person told. With no code found: no code, never a
  guess. BLOOD-CHEMISTRY.md § Codes and AGENTS.md now say their tx.fhir.org procedures are for curating definitions.
  No pack change.

## [4.17.1] - 2026-11-18

### Changed
- `documentKinds` descriptions of `image-reference` and `media-recording` now decide between the two (the open point
  of 4.17.0), by an HDS convention.
  - **`image-reference`** is every picture an HDS writer files: an X-ray, ultrasound or MRI image (DICOM included),
    or a photo of a wound or of the skin.
  - **`media-recording`** is a video, a sound recording, or a picture of a specimen.
  - **Readers** accept either code for a picture.
  - **Sources** (DOCUMENTS.md Open points): EPDV-EDI Annex 3 edition 7 lists both codes as legal and does not define
    them. eHealth Suisse's non-binding 2022 implementation aid offers `900000000000471006` as "Bild".
  - Descriptions only: no code, key or schema change.

## [4.17.0] - 2026-11-18

Additive, site-agents#36 A9: a published document-kind table. No stream, item, eventType or `fhir` block changes.

### Added
- **`documentKinds`** (pack section, `documentKinds.json`, schema `json-schemas/documentKinds.json`): 45 kinds of
  medical document, one per row of the CH Term 3.4.0 ConceptMap `DocumentEntryClassCodeToDocumentEntryTypeCode`, each
  with the SNOMED CT Codings a `file/xds-v1` document writes as `class` and first `type`, a label (en / fr / de / it,
  based on the CH Term designations, edited), a `description` saying when to pick it (en / fr), and `timeBasis`
  (`service` or `creation`: the writer's default for which printed date is the event time). The three
  Swiss-extension concepts (Obstetrical record, Imaging order, Medication dispense document) carry
  `version: http://snomed.info/sct/2011000195101`; the other 42 codes are active in the International Edition. The
  build refuses two kinds that their codes or labels cannot tell apart, and a code with two Codings. A kind a later
  CH Term release drops is kept with `deprecated: true`.

### Documentation
- DOCUMENTS.md: "Document kinds" (the table, the Swiss extension, picking and reading a kind back, new CH Term
  releases) and "Which date is a document's date" (care over a period takes its end; records kept up to date take
  their last entry; only a date from the body, never the fax, scan, print or upload date; day precision at 12:00 UTC;
  importers that cannot ask; a printed date can be wrong; a writer default, not a reader claim). The "Codes" paragraph
  no longer says the model publishes no table.

## [4.16.0] - 2026-11-17

### Changed
- **`file/xds-v1` `uniqueId.system` refuses `urn:oid:<root>`** (in any case): the root-plus-extension form, which has
  no settled mapping (DOCUMENTS.md Open points). 4.14.0 left it to writers (hds-lib `normalizeDocumentUniqueId`
  already returns `null` for it). Refusing it in the schema while no writer stores a `uniqueId` means that settling
  the mapping later adds a form instead of migrating stored events. Also refuses `urn:ietf:rfc:3986` in any spelling
  but lower case (hds-lib already canonicalises it), so the one-spelling rule cannot be bypassed by case. No other
  change; a pack before 4.16.0 accepts what this one refuses, never the reverse (a tightening, kept minor: the field
  is from 4.14.0 and nothing stores it yet).

## [4.15.0] - 2026-11-17

Additive: one stream and two items on existing eventTypes. No eventType, fhir block or scope changes.

### Added
- **`symptom-general-malaise` / `symptom-general-malaise-severity`** ("Feeling unwell", SNOMED `367391008` Malaise),
  stream `symptom-general-malaise` under `symptom-general`. Additive: one stream, two items on existing eventTypes. The
  presence item is `deprecated` like every other symptom presence marker. No HealthKit category type exists. First
  source: Mira's daily-log symptom `Sickness` (B-2026-11-17-10), which bridge-mira dropped; Mira does not document the
  value and also sends `Nausea`, so it is read as feeling unwell. Malaise was already listed in SYMPTOMS.md's
  constitutional domain without an item.

### Documentation
- DOCUMENTS.md "One spelling": the list of spellings no longer says "an OID given as `system`", which contradicted the
  rule that a `urn:oid:<root>` system is the unsettled root-plus-extension form; that form is now named in the bullet.
  It points to hds-lib 2.55.0 `normalizeDocumentUniqueId`, and the open point on hds-lib is replaced by what 2.55.0
  ships.
- SYMPTOMS.md: nausea is SNOMED `422587007` (it listed the inactive `73879007` twice; the item was already right).

## [4.14.0] - 2026-11-17

Additive, site-agents#36 A11: a document's own identifier and the key that recognises a document already held. No
stream, item or `fhir` block changes. hds-fhir-js does not render the new property yet (it ignores unknown content), so
no renderer release is needed for this pack.

### Added
- **`file/xds-v1` `uniqueId`** (optional): the document's own identifier from its issuing system, XDS
  `DocumentEntry.uniqueId` / FHIR `DocumentReference.masterIdentifier`, as a closed Identifier `{ system, value }`. An
  OID or a UUID has one spelling, enforced: system `urn:ietf:rfc:3986`, value `urn:oid:<oid>` or lower-case
  `urn:uuid:<uuid>` (IHE ITI TF-2 Appendix Z.9.1). It is mirrored in the new `clientData.hdsDocumentUniqueId`
  (`<system>|<value>`), the cross-writer key a writer looks up before creating a document, so a document that reaches
  the account from two sources carrying its identifier (two importers, an EPR import and a FHIR import) is one event.
  DOCUMENTS.md § "A document already held". Additive for writers on this pack; content stays closed, so a validator on
  an older pack refuses a document carrying `uniqueId`. Follow-ups: hds-lib key mirror and normaliser before the first
  writer; hds-fhir-js `masterIdentifier` render (plan 115).

## [4.13.0] - 2026-11-17

Additive, plan 115 Questionnaire slice. One `fhir` block, one new resourceType and scope key. No stream, item or
eventType is added, and no eventType schema changes.

**Release order: this pack first, then hds-fhir-js (the same day), then the facade pin and the extension options
with the extension rebuilt from that hds-fhir-js, then the apps.** An hds-fhir-js release before the one of this
slice never misrenders this pack: it skips the block (unknown resourceType) and serves a request event as the
generic Observation of its item, as before (0.8.0 and later; earlier ones render nothing for it).

### Added
- **`fhir` block on `questionnaire-request`: `Questionnaire`, no profile claimed** (`profiles: {}`). One request
  event is one Questionnaire whose `url` is `https://hds.ngo/fhir/Questionnaire/<event id>`, the canonical the
  responses have carried since 4.12.0: it now names a resource. Each question is a boolean item (`linkId` the
  question key, `text` the label, `code` the HDS item when `itemRef` is an item key of the model) with the children
  a response nests under its answer. `requester`, `params` and `scope` are not rendered. FHIR-MAPPING.md
  § Questionnaire.
- **Scope key `Questionnaire`**, granted on `questionnaire-request` alone (`patient/Questionnaire.rs`). The stream
  is under the `explicitGrantOnly` root `questionnaire`: offered unticked, under `patient/*.rs` too (a second
  unticked row beside the answers), never reached by `*`.
- Schema: the `resourceType` enum gains `Questionnaire`; its block holds `resourceType` and `profiles` only.
  Build rule `[FHIR-MAP-27]`: beside the names the renderer reads, it holds the question key grammar
  (`^[a-zA-Z0-9_-]+$`, no dot) and the `subField.type` enum (`QUESTIONNAIRE_SUB_FIELD_TYPES` in `src/fhir.js`: a
  new type is added there and in the renderer before the eventType) and the option values of a sub-field (an array, `value` types exactly number and string:
  `QUESTIONNAIRE_OPTION_VALUE_TYPES`). Lock: one entry added
  (`questionnaire-request`, pair `Questionnaire`).

### Changed (what a reader sees once the facade and the extension are pinned to this pack)
- **A request event under a grant that names its stream (or the root) is a `Questionnaire`, no longer a generic
  Observation** without content: the question texts become readable in FHIR, as they are on the Pryv API under the
  same grant.
- **A `patient/*.rs` consent that was whole (the answers ticked) is no longer whole**: it is echoed as one scope
  per resource type, the answers included, at its next token exchange. Nothing an access reads changes.
- A response carries `item.text` and the questionnaire's title when its reader also holds the requests.

### Permanent
- The bare key `Questionnaire`; `questionnaire-request` under that pair; the reserved names `questions`, `label`,
  `itemRef`, `title`, `description`, `templateRef` and `subField` (its `options` and their `value` types with it), and
  the question key grammar; and, published by
  the renderer with the first Questionnaire rendered anywhere, the template canonical prefix
  `https://hds.ngo/fhir/Questionnaire/template/` (a `templateRef` that is itself an absolute `http:`, `https:` or
  `urn:` URI, the scheme in any case and printable ASCII only, is emitted unchanged), `item.code` in the HDS item system and the three children on every question.
  `status` is `active`, a constant of the renderer today, not a permanent value.

### Documentation
- `TREATMENT-PROCEDURE.md` states the care-programme history mapping decided 2026-10-13 (site-agents#4):
  `treatment-coded` at `treatment-fertility` with SNOMED `718701005` *Natural family planning method*, no new item.
  The "known ergonomic gap" paragraph is replaced: hds-forms-js 0.16.0 shipped `itemCustomizations[...].pin`, which
  shows the concept as static text and asks only for the companion fields.
- 4.12.0 announced the US Core QuestionnaireResponse claim with this mapping; it is not made (reasons in FHIR-MAPPING.md).
- FHIR-MAPPING.md § QuestionnaireResponse: the canonical paragraph and the qualifier table (a select of texts is a
  `string` item with `answerOption`) follow the mapping. The round-trip rule states its one exception (a
  `Questionnaire` is rendered and never imported), and the procedures paragraph no longer says "unreleased" (4.6.0).
- QUESTIONNAIRE.md defines `templateRef` (chosen by the requester's app, unique within that requester's templates
  only) and states that the content of a request event is never updated.

## [4.12.0] - 2026-11-16

Additive, plan 115 questionnaire answers slice. Three streams (the root `explicitGrantOnly`), two items, one `fhir`
block, one new resourceType and scope key; no existing key or stream changes, and no eventType schema changes (two
descriptions corrected).

**Release order: this pack first, then hds-fhir-js (the same day), then the facade pin and the extension options
with the extension rebuilt from that hds-fhir-js, then the apps.** An hds-fhir-js release before the one of this
slice never misrenders this pack: it skips the block (unknown resourceType, tested before the code it lacks) and
serves an answer event as the generic Observation of its item. No answer event sits in the new stream until an app
writes there, and production keeps the previous pack until the facade re-pin. **Before the first write** into the
new streams, the existing `*` accesses of each production core are masked for `questionnaire`, as they were for
`genetics` (GENETICS.md).

### Added
- **Streams `questionnaire` (root), `questionnaire-request` and `questionnaire-answer`**, with consent labels and
  descriptions { en, fr }, and the items `questionnaire-request` and `questionnaire-answer` (`type: system`) on the
  existing eventTypes `questionnaire/request-v1` and `questionnaire/answer-v1`. Until now the pair had eventTypes
  and no home in the model: the caller chose the stream, and the patient app wrote both into its own scope stream,
  which no consent names. QUESTIONNAIRE.md § Where the events live.
- **`explicitGrantOnly: true` on the `questionnaire` root**, the second root to carry the marker (perki,
  2026-11-16). The answer stream is a cross-topic sink: a yes on a question about a genetic test says that such a
  result exists. An access covers the root only when it names it or a child; a `*` grant and a grant on another
  root never reach it, and a consent screen offers it unticked (the SMART `patient/*.rs` included: offered, never
  ticked by default). The consumers already read
  the marker from the pack (hds-lib, hds-mcp-js, the account app's consent screen, and the hds-fhir-js extension,
  which has offered a marked stream unticked since 0.1.0); only the FHIR facade is new, from the release of this
  slice (`*` no longer reads a marked root). GENETICS.md § `explicitGrantOnly`.
- **A default SMART consent to `patient/*.rs` is echoed as one scope per resource type once the extension is pinned to this pack**, never
  as the literal `patient/*.rs`: the answers are offered unticked, so the wildcard is not whole. Nothing an access
  reads changes. FHIR-MAPPING.md § SMART scopes.
- **Consent descriptions that say everything a grant shows:** for each question a yes, a no, "did not know" or
  "preferred not to say", **with any detail the person added (the qualifier) and the reason given for not
  answering**, on any health topic, and that the streams are never part of "all your data". One French form for the
  answers, the plural (`Réponses aux questionnaires`), on the item and the stream.
- **`fhir` block on `questionnaire-answer`: `QuestionnaireResponse`, no profile claimed** (`profiles: {}`: the base
  resource on every flavour). One answer event is one response: `questionnaire` the canonical
  `https://hds.ngo/fhir/Questionnaire/<requestEventId>`, `authored` the event time, `status` `completed`, one item
  per question key with exactly one answer: `true` (the referenced events and the qualifier nested), `false`, or an
  absent boolean carrying a data-absent-reason (`asked-unknown`, `asked-declined`, a decline's reason nested under
  the answer). FHIR-MAPPING.md § QuestionnaireResponse.
- **Schema and build:** `resourceType` enum gains `QuestionnaireResponse`; `code` is required on every mapping
  except that one, whose block holds `resourceType` and `profiles` only. `[FHIR-MAP-26]`: a `system` item, one
  eventType with a string `requestEventId` and an object `answers`; import key the resourceType alone.
- **Scope:** `pack.fhirScopes.QuestionnaireResponse = ["questionnaire-answer"]`; lock entry `questionnaire-answer`
  (pair `QuestionnaireResponse`, parent `questionnaire`). Nothing rewritten. The root and the request stream are in
  no grant and not in the lock.

### Permanent
- The bare scope key `QuestionnaireResponse` (no category table can be added later), and the stream
  `questionnaire-answer` under that pair: nothing in it can be another resource type.
- `requestEventId` and `answers` as the names the renderer reads on any eventType mapped to
  `QuestionnaireResponse`.
- `explicitGrantOnly` on `questionnaire`: removing it later would widen every `*` grant given meanwhile.
- Published by the renderer with the first response rendered anywhere (the facade, demo included, or an app's export
  file), not by the pack: the canonical prefix `https://hds.ngo/fhir/Questionnaire/`, the identifier system
  `https://hds.ngo/fhir/sid/event`, the child linkIds `<key>.references`, `<key>.qualifier`, `<key>.reason`, one
  answer per question in every status, and the absence stated on `_valueBoolean`.

### Not in this release
- **No US Core profile claim.** The rendering is structurally valid against `us-core-questionnaireresponse`; the
  claim is added with the `Questionnaire` mapping (the question text is in the request), which is additive.
- The request has no mapping (no `Questionnaire` resource, so no question text in a response).
- No app writes into the new streams yet: hds-webapp still writes both events into its scope stream, so no
  response is served until it adds the model stream.

### Documentation (corrections: what the page said and no code does)
- QUESTIONNAIRE.md and the two eventType descriptions no longer say the pair travels "doctor → patient" and
  "patient → doctor": both events are written into the patient's account by the patient's own app, and nothing
  sends an answer to the requester.
- QUESTIONNAIRE.md no longer says per-pregnancy requests and answers live on per-pregnancy substreams (Plan 53 D3):
  not implemented, no app writes one.
- QUESTIONNAIRE.md: **one JSON type across a sub-field's options**, a rule for new requests (the qualifier renders
  as the answer of one FHIR item, which has one type); the example mixing `T1` and `9` is replaced.
- QUESTIONNAIRE.md no longer says event ids may be UUIDs: the renderer accepts 1 to 31 characters of
  `[A-Za-z0-9-]` (a cuid fits, a 36-character UUID is refused).
- QUESTIONNAIRE.md: § Where the events live (the app scope stream is kept during the transition, the model stream
  first), § FHIR; `status: unknown` mirrors `asked-unknown` (was `unknown`: the patient was asked); the FHIR mirror
  table follows the mapping.
- GENETICS.md: the second marked root, the SMART translation of `patient/*.rs`, the sweep before the first write.

## [4.11.2] - 2026-11-16

Text only: no key, stream, eventType or FHIR block change (the docs).

### Changed
- **The 14 h time-zone slack works both ways** (B-2026-11-16-18). CONDITION.md's ordered period test extended only a
  zoneless END past its end, against an exact onset. The mirror case was refused: onset `2016-04-06` (its UTC day) with
  abatement `2016-04-06T01:00+02:00` (23:00Z on the 5th, the same local day) had its end "wholly before" the onset.
  A truncated onset against an exact end now has its period extended by 14 h before its start, never past its end;
  both adjustments widen the periods of steps (1) and (2) only, never the anchors of step (3). CONDITION.md and
  FHIR-MAPPING.md § Abatement now also say that a period is half-open (its closing midnight belongs to the next
  period), and why both slacks are 14 h (a local day starts at most 14 h before its UTC day, ends at most 12 h after
  it). hds-fhir-js 0.8.4's Condition importer follows; its Procedure `performedPeriod.end` check takes the same
  onset-side slack. The Condition rule is Fable-reviewed.

## [4.11.1] - 2026-11-16

Text only: no key, stream, eventType or FHIR block change (`condition-coded` devNotes and the docs).

### Changed
- **A same-period condition abatement is not stored** (B-2026-11-13-12, perki's choice: status only). The core reads
  a duration of 0 back as absent, so the `duration: 0` that CONDITION.md, FHIR-MAPPING.md § Abatement,
  PARTIAL-DATES.md and the `condition-coded` devNotes promised since 4.1.0 could never be stored. Where one period
  contains the other (the ordered period test of CONDITION.md, before any anchor arithmetic; 14 h past a zoneless end
  against an exact onset), `condition-coded` keeps its abated status and carries no `duration` and no
  `hdsEndPrecision`; two different exact instants keep their positive duration. hds-fhir-js's importer follows the
  same text (plan 115). Fable-reviewed.

## [4.11.0] - 2026-11-16

Meaning made explicit, text only: no key, stream, eventType or FHIR change. An answer stored before 4.11.0 may be an
LH or monitor peak.

### Changed
- **`fertility-cycles-average-peak-day` (v2) is the average mucus Peak Day** (B-2026-10-28-7), the same Peak Day as
  `fertility-cycles-peak-day` since 3.24.0. The description said "Your typical cycle day of peak fertility" (fr
  « pic de fertilité »), which read as an LH peak or as a statement of fertility; it now reads "The cycle day on which
  your mucus Peak Day usually falls, as you recall it." devNotes added (legacy caveat, no LH twin). Fable-reviewed.
  Test `[CYC-AVG-PEAK]`.

### Documentation
- MENSTRUAL-CYCLE.md § Peak days: the recalled average follows the mucus peak.

## [4.10.0] - 2026-11-16

Additive, import only: no key, stream, eventType or exported code changes. hds-fhir-js regenerates its lab mappings
(`check:pack` compares the blocks), plan 115.

### Added
- **Lab LOINC codes no item owned now import** (B-2026-11-14-6, Fable F8 of the plan 115 labs review), each verified
  ACTIVE with no MapTo in the LOINC 2.83 release:
  - `body-blood-coagulation-inr` owns **38875-1** "INR in Platelet poor plasma or blood by Coagulation assay"
    (`references.loincMethod` + `alsoMatch`); `6301-6` stays the export. A whole-blood INR sent under 38875-1
    imports too (the code does not state the specimen); a result coded as capillary, `34714-6`, still goes to
    `lab-result/coded-v1`. AGENTS.md's `loincMethod` definition now names this case (a wider System).
  - `body-blood-serum-egfr` owns **50384-7** (Schwartz, pediatric), **50044-7** and **70969-1** (MDRD among female /
    male population), beside its seven per-equation codes; `69405-9` stays the export.
  - **107482-2** (all motile spermatozoa) stays unowned on purpose: `body-semen-tmc` is a progressive-motility derived
    count and the item's devNotes already record why neither 107482-2 nor 81319-6 is asserted.
  Tests `[FHIR-ITEM-12]` (eGFR, INR).

## [4.9.0] - 2026-11-16

Additive, text only: no key, stream id, eventType or FHIR change.

### Added
- **Consent `description` { en, fr } on the roots `wellbeing` and `profile`** (Fable's next candidates after 4.7.0):
  `wellbeing` names the sex drive and the mental distress (anxiety, depression, stress) its label hides; `profile`
  names the identifying facts and the Article 9 ones (ethnicity, reproductive stage: pregnancy, menopause) and the
  account preferences a root grant also reaches. Test `[STRL-3]` pins both roots' direct children. Fable-reviewed.

### Documentation
- BLOOD-CHEMISTRY.md § Known deprecation records the 4.0.0 PdG retype beside LH (the stale B-2026-10-29-2).
- PROFILE.md § Known gap: re-read the `profile` description if an item ever lands on `profile-location`.

## [4.8.0] - 2026-11-16

Additive, forms only: no key, stream, eventType or rendered FHIR change. Two Fable-review follow-ups of plan 115.

### Added
- **`procedure-basic` composite gains `robotAssisted`** (checkbox, optional; B-2026-11-16-1): the eventType
  `procedure/basic` already accepted it, but no form offered it. Listed in the `Procedure` block's `ignore`, so 4.6.0's
  "`robotAssisted` and `findings` are not rendered" still holds. `findings` stays out of the composite: it is an
  open-vocabulary array of objects, which no composite field type holds (devNotes, TREATMENT-PROCEDURE.md). The
  composite's other labels are now `{ en, fr }` (were English only). `procedure-coded` already offered both fields
  from its eventType. Item `version` v1 → v2. Test `[FHIR-ITEM-13]`.
- **The medication regimen's `route` select gains `parenteral`** (B-2026-11-13-16), « Parentéral (injection ou
  perfusion) »: the eventTypes accepted 14 routes, the form offered 13, and importers write `parenteral` from the WHO
  route `P`, so a form editing an imported event could neither show nor keep it. Shared by the two typed-name items
  (`medication-intake-basic` v4 → v5, `medication-prescription-basic` v1 → v2); the coded forms derive their route
  list from the eventType. Already rendered as text in the `MedicationStatement` block, so no FHIR change. Test
  `[MED-ROUTE-1]` keeps the form and the enums equal.

## [4.7.0] - 2026-11-16

Additive, text only: no key, stream id, eventType or FHIR change.

### Added
- **Consent `description` { en, fr } on the roots `fertility`, `body`, `lifestyle` and `family`** (Fable's follow-up
  on the 4.4.0 review, Fable-reviewed): one sentence saying what a grant on the root covers, as `encounter` and
  `genetics` already do. The texts name the sensitive parts a bare label hides: abortions and births under
  `fertility`, every laboratory result and the pregnancy hormones under `body`, a diet that reveals a belief under
  `lifestyle`. Test `[STRL-3]` also pins each root's direct children, so a new child fails until its description is
  re-read. Consumers that do not read stream descriptions are unchanged. Next candidates: `wellbeing` (anxiety,
  depression, sex drive) and `profile` (ethnicity, address, reproductive stage).

## [4.6.0] - 2026-11-16

Additive, plan 115 procedures slice. Two `fhir` blocks, one new resourceType and scope key; no key, stream or
eventType change.

**Release order: this pack first, then hds-fhir-js (the same day), then the facade pin and the extension options,
then hds-webapp and doctor-dashboard on the new library tag** (their export indexes the live pack). hds-fhir-js
0.7.0 never misrenders this pack: it skips both blocks (unknown resourceType). A skipped block renders nothing, so a
0.7.0 consumer that loads this pack shows no procedure event at all, where the previous pack gave a generic
Observation; the facade pins the pack hash, so production keeps the previous pack until the re-pin. The other order
would leave the library's `check:pack` red until the pack publishes
(two draft mappings without a block); `check:pack` is not relaxed. Production serves no `Procedure` until the
re-pin.

### Added
- **`Procedure` blocks on `procedure-coded` and `procedure-basic`** (FHIR-MAPPING.md § Procedures,
  TREATMENT-PROCEDURE.md § FHIR): US Core 6.1.0 `us-core-procedure` on `us`, IPS 2.0.1 `Procedure-uv-ips` on `ips`.
  The coded item takes its code from the datasource selection (`code: { from: datasource, field: procedure }`), the
  basic item the name as written (`code: { from: text, field: name }`, `ignore: [count]`). The event time is
  `performedDateTime` (a positive native duration: `performedPeriod`), `notes` the `note`, `status` always
  `completed` (the items store none and record a procedure that took place). `robotAssisted` and `findings` are not
  rendered.
- **A lifetime tally is never a Procedure:** an event carrying `count` (Flavour A, "had it N times", `0` never)
  states no date of any procedure, so the renderer serves it as the generic Observation of its item, as before.
  **Writer rule, now stated: a Flavour A event MUST carry `count`**; without it the event is one dated procedure.
- **Not a completed procedure, refused:** an open span, an event or a span end dated in the future, and content
  carrying the legacy `performed` key (before 1.8.1) are reported, never rendered as a Procedure.
- **`pack.fhirScopes` gains `Procedure: ["procedure"]`**, and the lock the `procedure` root with its context stream
  `procedure-fertility` under that pair (`npm run fhir:lock`: two entries added, nothing rewritten).
- **The text code source applies to a Procedure too** (it was a medication's only), and the schema's `resourceType`
  enum gains `Procedure`. Build rules `[FHIR-MAP-25]`: a Procedure takes a datasource or text code, no category,
  value, split or dosage; its `notes` is a string (counted as a mapped composite field), its `count` a number.

### Permanent
- **`Procedure` is a bare scope key, for good** (FHIR-MAPPING.md § Categories: a bare key is a one-way door). No
  category table can ever be added for the resourceType: `patient/Procedure.rs` is every procedure, and a stream
  mapped to `Procedure` later joins the key as another grant root.
- **Nothing under `procedure` can ever be a category-scoped Observation.** The lock holds `procedure` and
  `procedure-fertility` under the pair `Procedure`, and one subtree holds one pair: `findings` can never be mapped as
  Observations from these streams, and a tally can never be served under `Observation|survey` or any other category
  key (a faithful tally is a renderer-side, uncategorised Observation, never a pack category).
- **`count` and `notes` are reserved names on every eventType an item maps to `Procedure`.** The block does not name
  them; the renderer reads them by name and the build pins their types only. A non-null `count` means "a lifetime
  tally, not a Procedure", a string `notes` is the note, on these items and on any mapped later (treatments).
- **Both procedure items render as `Procedure`** (resourceType is permanent on a shipped block), and the `procedure`
  root and `procedure-fertility` are locked under that pair: an item or a stream added under them is read by every
  grant already issued and needs a `reviewed` entry.

### Not done
- The `treatment` items stay unmapped: in substance a `Procedure` over a period, which needs an import rule telling
  two datasource-coded Procedure items apart (FHIR-MAPPING.md § Procedures, last paragraph).

## [4.5.0] - 2026-11-14

Additive, plan 115 labs slice (the lab items 4.3.0 left unmapped). 31 `fhir` blocks, all `Observation|laboratory`; one
new value kind; two relaxations of the eventType code source and three new build rules; two LOINC codes newly
asserted (`59179-2`, a fix, and `69405-9`); no key, stream or eventType change.

**Release order: this pack first, then hds-fhir-js, then the facade pin and the extension options.** hds-fhir-js 0.6.0
is safe on this pack: it skips the INR block (unknown value kind), renders every other block, and on import only
refuses a resource coded `2986-8` or `14633-2` (it reads a code that names two eventTypes as a contradiction), never
misplacing one. The other order would leave the library's `check:pack` red until the pack publishes; `check:pack` is
not relaxed. The facade pins the library and the pack hash, so production sees neither until the re-pin.

### Fixed
- **Fasting insulin in pmol/L stores LOINC `59179-2`** "Insulin [Moles/volume] in Serum or Plasma --fasting" (ACTIVE,
  component `Insulin^post CFst`, the same as the item's `27873-9`). A defect published since 3.44.0:
  `body-blood-serum-insulin-fasting` carried `loinc: null` on its pmol/L option and `devNotes` saying LOINC had no
  such code, so a result coded `59179-2` matched no item. Now the option stores `59179-2`, `references.loinc` is
  `["27873-9", "59179-2"]`, the `devNotes` say so (`14796-7` stays the untimed twin's), and the item's new block codes
  pmol/L with it. A reader that took `null` to mean "no code" now reads a code; no stored event changes.
- **eGFR is not coded per equation only:** `body-blood-serum-egfr` `devNotes` and BLOOD-CHEMISTRY.md said so; LOINC
  has the equation-neutral `69405-9` (below).

### Added
- **The differential, percentage and absolute count together** (16 blocks): `body-blood-cbc-neutrophils`,
  `-neutrophils-segmented`, `-neutrophils-band`, `-lymphocytes`, `-monocytes`, `-eosinophils`, `-basophils`,
  `-reticulocytes` and their `-count` twins. **Why together:** the two items of a pair share one stream, and a grant
  is a stream subtree; a block on one alone would have left the other, unmapped, readable through
  `Observation|laboratory` without being rendered, which the build refuses (the one-pair invariant). With both mapped
  the stream holds one pair and a grant reaches exactly what it renders. The percentage is a `scaled-quantity` in `%`
  under the methodless LOINC code, the count a `quantity` in `10*6/mL`, `/uL` (and `10*9/mL` for reticulocytes) under
  its `[#/volume]` code; the method codes each item owns are `alsoMatch`.
- **Percentages on their own stream** (5): `body-blood-cbc-reticulocytes-immature-fraction` (`33516-6`),
  `body-semen-motility-progressive` (`14194-5`), `-motility-total` (`6800-7`), `-vitality` (`10613-8`),
  `-morphology-normal` (`10622-9`).
- **Two units of one property** (2): `body-blood-serum-testosterone-total` (ng/dL and ng/mL `2986-8`, nmol/L
  `14913-8`) and `body-blood-serum-c-peptide` (ng/mL `1986-9`, nmol/L and pmol/L `14633-2`). An eventType code source
  may now give two eventTypes the same coding (same display); at least two distinct codings remain required, and the
  units of a block stay distinct, so the unit picks the eventType on import; allowed only on an item that asserts
  `references.loinc`, whose unit options bind the repeat (`[FHIR-MAP-23]`).
- **Fasting insulin** (1): `body-blood-serum-insulin-fasting`, a code per unit, `27873-9` (μIU/mL) and `59179-2`
  (pmol/L, see Fixed).
- **The one unit LOINC has no code for** (1): `body-blood-serum-vitamin-d-125oh` renders its pmol/L under the HDS item
  coding (`https://hds.ngo/fhir/CodeSystem/item` with the item key; LOINC has moles for calcitriol alone, `14566-4`)
  and its pg/mL under `62290-2`. The build requires exactly that coding on an eventType whose option stores
  `loinc: null`, and refuses it on any other (`checkLoincAgreement`, `[FHIR-MAP-23]`).
- **eGFR** (1): `body-blood-serum-egfr` now asserts `references.loinc: ["69405-9"]` ("Glomerular filtration rate
  [Volume Rate/Area] in Serum, Plasma or Blood by based on 1.73 sq M": equation-neutral, no marker) and its block
  exports it in `mL/min/{1.73_m2}`; the seven per-equation creatinine-based codes it already owned are `alsoMatch`
  (the equation is not kept). The item now owns a result sent under `69405-9` whatever its marker. Import limit: a
  quantity in `mL/min` under `69405-9` (LOINC's example unit) is refused today, for the importing bridge to normalise.
- **Items with no exportable LOINC code** (4), the HDS item coding as static code and the owned codes
  (`references.loincMethod`) as `alsoMatch`: `body-blood-serum-ldh` (`14804-9`, `14805-6`, `2532-0`),
  `body-blood-coagulation-prothrombin-activity` (`5894-1` import only, and only in `%`: the unit refuses a PT ratio
  sent as a ratio), `body-semen-dna-fragmentation` (`104620-0`), `body-semen-tmc` (no import code, in `10*6`).
- **Build rules** (`src/fhir.js`, each holding on the model today, `[FHIR-MAP-23]`): an item that asserts
  `references.loinc` never carries a static code of another system (the HDS item coding included); an HDS item coding
  is the item's own key (a deprecated alias keeps its replacement's); two eventTypes share a coding only on an item
  that asserts `references.loinc`.
- **`body-blood-coagulation-inr`** (`6301-6`) through the **new value kind `ratio-quantity`**
  (`{ kind, units, relativeTo }`; schema `fhirValue`, `[FHIR-MAP-24]`): a `number` item on `ratio/generic` stores
  `{ value, relativeTo }`; the block renders `value` in UCUM `{INR}` and states the item's `ratioRelativeTo`.
- `pack.fhirScopes['Observation|laboratory']` gains 23 streams; the lock gains the same 23 roots (nothing rewritten).
  Every code verified ACTIVE with its Long Common Name in loinc-db (LOINC 2.83) on 2026-11-14, `2532-0` DISCOURAGED
  and import only. Tests `[FHIR-ITEM-12]`, `[FHIR-MAP-23]`, `[FHIR-MAP-24]`; `[FHIR-ITEM-7]`, `[FHIR-ITEM-8]`,
  `[FHIR-MAP-17]`, `[FHIR-SCOPE-11]`, `[FIN-INS-5]` updated.

### Changed
- `body-blood-serum-insulin` `devNotes`: the sentence saying the fasting twin has no code in pmol/L.
- FHIR-MAPPING.md: the medications paragraph says 4.3.0 (it read "unreleased").

### Permanent
- The 23 streams are `Observation|laboratory` for good (FHIR-MAPPING.md § Permanence). The codes a block emits can
  still move from the HDS item coding to a LOINC code if LOINC, or the model, gains one (the item coding then becomes
  an `alsoMatch`).

### Not done, on purpose
- The `lab-result/coded-v1` items (`body-blood-coded`, `body-urine-coded`, `body-csf-coded`) stay unmapped: the
  result carries its own code and unit, which no block shape renders yet.
- No other `references.loinc` change: LDH does not take the DISCOURAGED `2532-0`, the total motile count does not
  take `107482-2`. Each is an ownership decision of the lab model, not of the FHIR mapping.
- No unit alias on import (`mL/min` for eGFR, `10*3/uL` for the counts, `ng/mL`): one UCUM spelling per eventType, a
  refusal otherwise (FHIR-MAPPING.md § Import).

## [4.4.0] - 2026-11-14

Additive: localised names for consent screens. No key, id, parent, eventType or item change.

### Added
- **`label` { en, fr } on the 75 streams no single active item speaks for**: those with no item (most roots, the
  intermediate streams such as `body-blood` or `symptom-pain`, connector leaves) and those with several (`procedure`,
  `treatment`, `profile-name`, `medication-intake`, the blood-count cell streams…), with the 3.38.0 mechanism that only
  `genetics` and `hds-support` used so far. A consent row names a stream through its item's label when exactly one
  item is filed there; these streams had only their English `name`. `label.en` is the `name`; the French follows the
  items' wording (`glaire cervicale`, `humidité vulvaire`). Fable-reviewed.
- **`encounter` root: the consent `description`** of ENCOUNTER.md (en, fr): consultations, stays and care visits,
  with the doctors and places involved and the reason given, including sensitive visits. Closes the TODO "Consent
  screens for the `encounter` root" on the model side.
- Test `[STRL-1]`: a stream with no active item, or with several, must carry a `label`, so a new one cannot ship
  English-only.

## [4.3.0] - 2026-11-14

Additive, plan 115 medications slice (medications through SMART on FHIR). Four `fhir` blocks, two new scope keys, one
new code source, one new block field and one new pack table; no key, stream or eventType changes. Needs the hds-fhir-js
release that knows `MedicationStatement` and `MedicationRequest` (an older renderer skips the blocks: unknown
resourceType, code source and field, so a SMART app sees no medication until the facade is updated).

### Added
- **`fhir` blocks on the four medication items** (MEDICATION.md § FHIR, FHIR-MAPPING.md § Medications):
  `medication-intake-coded` and `medication-intake-basic` are a `MedicationStatement` (one intake or a period of use,
  R4's one resource for both; IPS `MedicationStatement-uv-ips` on `ips`, the base resource on `us`, which has no
  profile), `medication-prescription-coded` and `-basic` a `MedicationRequest` (US Core `us-core-medicationrequest`,
  IPS `MedicationRequest-uv-ips`). The coded twins take the medicine from the datasource selection (`drug`), the basic
  twins the name as written; all four share one `dosage`: the regimen path, the dose units as UCUM (`{tbl}`, `[drp]`,
  `{puff}`, `{application}`, `{suppository}`, `[IU]`, `mg`, `ug`, `g`, `mL`) and the routes as SNOMED CT route
  qualifiers verified active in snomed-db 20260201 (`parenteral` as text: no active concept).
- **Scope keys `MedicationStatement` → `medication-intake` and `MedicationRequest` → `medication-prescription`** in
  `pack.fhirScopes`: bare keys (no category table, one item set per type); the lock gains the two roots.
- **Code source `{ from: text, field }`** (schema `fhirCode`; `checkTextField`): no coding, the concept is the string
  at `field` (`medicationCodeableConcept.text`). A medication only. Import key `<ResourceType> from text`, one item
  per (resourceType, category); matched when no coding of the resource has a datasource label.
- **Block field `dosage: { field, doseUnits, routes }`** (schema `fhirDosage`; `checkDosage`): required on a
  medication, refused elsewhere; `doseUnits` keys are exactly the regimen's `doseUnit` enum with codes distinct as
  written (the annotation is the meaning of a count unit), `routes` keys exactly its `route` enum, a coding or
  `{ text }` each.
- **Pack table `fhirMapping.productSystems`**: `drug.product.system` → the URI the product code renders under as a
  second medication coding: `Swissmedic` → `https://hds.ngo/fhir/sid/swissmedic` (an HDS identifier namespace;
  Swissmedic publishes none for the number plus sequence), `CIS` → `https://smt.esante.gouv.fr/terminologie-bdpm` (the
  ANS SMT's BDPM CodeSystem, whose specialite concepts are the CIS codes: checked 2026-11-13 against its `$lookup`
  and the ANSM BDPM, evidence in `mapping.yaml`; it also holds presentations under CIP13, which hds-fhir-js refuses on
  import); one label per URI, distinct from `systems`; the build holds it to the `product.system` enum of the coded
  medication eventTypes. Tests `[FHIR-ITEM-11]`, `[FHIR-SCH-4]`, `[FHIR-MAP-22]`.

### Changed
- **Vocabulary `medication-intake-status`** binds to `MedicationStatement.status` and `skipped` carries `fhir:
  not-taken` (was `MedicationAdministration.status` / `not-done`, which the R4 rendering never emits);
  `medication-skip-reason` binds to `MedicationStatement.statusReason` likewise. A correction of what the `fhir` code
  documents, no key or value change; the `status`, `skipReason` and `medication/coded-v1` eventType descriptions and
  MEDICATION.md say the same.

### Permanent, both ways
- **No category table can ever be added for `MedicationStatement` or `MedicationRequest`** once these bare keys
  ship: the lock holds their streams under the bare pair, and a table would re-pair them (FHIR-MAPPING.md
  § Categories). A `category` coding, if a profile ever requires one, is a renderer constant, never the pack.
- **Both kinds of the intake stream render as `MedicationStatement` for good:** a MedicationAdministration for a dose
  (the R5 target) would need a stream of its own and a migration of the dose events (MEDICATION.md § FHIR).

### Not done, on purpose
- No MedicationAdministration: one intake renders as a MedicationStatement (`effectiveDateTime`, `completed` or
  `not-taken`), the R4 resource the stream's two kinds share one scope under.
- `bounds.duration` is not compared with the actual period to decide `stopped`; only a `stopReason` or `bounds.end` is.

## [4.2.0] - 2026-11-13

Additive, plan 115 GAP H-8 (documents through SMART on FHIR). One `fhir` block, one new scope key, one new category
table and one new code source; no key, stream or eventType changes. Needs hds-fhir-js 0.5.0 to render (an older
renderer skips the block: unknown resourceType, so a SMART app sees no document until the facade is updated).

### Added
- **`document` `fhir` block:** `DocumentReference`, category `clinical-note`, `code: { from: content, field: type,
  translate, unknown }`, profile US Core `us-core-documentreference` (IPS has no DocumentReference profile). `translate`
  leads `DocumentReference.type` with the LOINC document type US Core's required binding wants, for the four CH:EPR
  typeCodes HDS's writers use (Laboratory report 11502-2, Consult Note 11488-4, Prescription for Medication 57833-6,
  Diagnostic imaging study 18748-4; verified ACTIVE, `SCALE_TYP` Doc in the local LOINC release); any other type, the
  "other documents" Record artifact included, leads with v3 NullFlavor `UNK`. The content codings follow as written.
  DOCUMENTS.md § FHIR; FHIR-MAPPING.md § DocumentReference.
- **Scope key `DocumentReference|clinical-note`** → `documents` in `pack.fhirScopes`; the lock gains the root. A grant
  on it is a grant on every document, as a grant on the root is. The consent-screen label is hds-fhir-js's.
- **Category table `DocumentReference`:** `clinical-note` (`us-core-documentreference-category`), the one key of the
  US Core value set; the document's own XDS class renders as a second `category` coding.
- **Code source `{ from: content, field, translate, unknown }`** (schema `fhirCode`; `checkContentField`): the FHIR
  codings the content holds at `field`, led by the translation of the first the table knows, else `unknown`. A
  `DocumentReference` takes this source and nothing else, and the source applies to a `DocumentReference` only (so a
  renderer that predates it skips the block through its resourceType); one eventType; no `value`, `alsoMatch` or
  `alsoEmit`. Import key: `DocumentReference|clinical-note from content`, one item per category. Tests
  `[FHIR-SCH-4]`, `[FHIR-MAP-17]`.

### Not done, on purpose
- No import: `fromFhir` refuses the block until a writer that stores the file exists (D12 round trip pending).
- `encounterId`, `pages` and "superseded by another document" are not rendered.

## [4.1.0] - 2026-11-13

Additive, plan 115 GAP H-6: an imported FHIR Condition keeps its clinical status and its abatement. No key, stream,
eventType id or `fhir` block changes; the FHIR scope table and lock are unchanged. Needs hds-fhir-js 0.4.0 to render
and import the new fields (an older hds-fhir-js ignores them).

### Added
- **`condition/coded-v1` `status`** (optional): the FHIR `Condition.clinicalStatus` code, `active`, `recurrence`,
  `relapse`, `inactive`, `remission` or `resolved`; absent = not stated. Not required: every event written so far is
  still valid.
- **`condition-coded` `duration` block** (`mandatory: false`, `canBeNull: false`, 100 years as the UI hint):
  `time + duration` is the abatement. No duration = abatement unknown, never "ongoing" (the status says that), so
  `null` is not allowed, unlike the encounter and medication items, and `0` is a real value (abated within the onset's
  period), never "no duration". `content.verificationStatus` is reserved for the FHIR verification status (not stored
  yet; CONDITION.md). Rule (FHIR con-4): a duration requires status
  `inactive`, `remission` or `resolved`; hds-fhir-js refuses the event on export and the resource on import otherwise.
  A partial abatement date follows PARTIAL-DATES.md: anchored at 12:00 UTC on the last day of its period,
  `clientData.hdsEndPrecision` when its precision differs from the onset's.

### Documentation
- CONDITION.md § status and abatement replaces the "no status field, undecided" section; FHIR-MAPPING.md § Import
  (clinicalStatus, Abatement); PARTIAL-DATES.md cross-system table (the abated condition row, the end anchor on
  import).

## [4.0.2] - 2026-11-13

Display colours only; keys, stops and stored values unchanged.

### Changed: mood valence colours, a neutral sequential scale
The five `color` values on the valence stops of `converters/mood` (plan 124 4.1, hds-webapp review B4, Fable-reviewed)
change from red / blue / green (`#c62828`, `#ef4444`, `#3b82f6`, `#16a34a`, `#15803d`, 3.20.0) to a neutral scale
from violet to blue, lighter as the mood gets more pleasant: `#7551ab`, `#6f64b9`, `#6976c4`, `#6487cb`, `#6298cf`.
How pleasant a person felt is not good or bad, so no alarm or approval colours. Same key, same stops, same contrast
rule (3:1 against white and `#121212`, `[CNVM12]`); only the hex values change. Consumers read them from the pack;
the only copies of the old values in the workspace were hds-webapp test fixtures. MOOD.md § Valence stop colours
updated.

## [4.0.1] - 2026-11-13

Documentation; pack content unchanged.

### Documentation
- **PROVENANCE.md § An entry typed in answer to a connection's request** (plan 124 2.1, Fable-reviewed): an entry the
  person types for a connection points at the request with `clientData.related.<eventId>: true`: her
  `consent/accept-cmc` event of the data set for a one-off (`permanent`) section filled from that connection's tasks,
  the `notification/alert-cmc` reminder for a reminder's "Fill in". Written at create, or added by the update when she
  changes an existing entry from the task or the reminder; none when the accept event is not known; not retroactive;
  recurring logging, devices and imports carry none. Visible to every reader of the entry (an id, entries sharing it
  grouped, no name). Found per id with `clientData: [{ "path": "related.<eventId>", "eq": true }]`. The index row
  points at it.

## [4.0.0] - 2026-11-12

FHIR mapping, plan 115 phase 1 slice 2 (the fertility volume), and the PdG unit defect it uncovered. **Breaking:**
an existing item changes eventType (`body-urine-hormones-pdg`, below); its legacy item is re-added for the events
already stored. Five `fhir` blocks. Needs the deployed hds-fhir-js only for what it already renders (`quantity`,
static codes). Consumers: re-pin bridge-mira, hds-webapp and doctor-dashboard (an old bridge keeps writing PdG on
`concentration/iu-l`, which now resolves to the legacy item). No eventType added: μg/mL stores on the legacy
`concentration/mg-l` (1 μg/mL = 1 mg/L, AGENTS.md no-equivalent-types rule), shown with a display suffix.

### Changed (breaking)
- **`body-urine-hormones-pdg`** (v3) eventType `concentration/iu-l` → `concentration/mg-l`, shown μg/mL
  (`number.display.suffix`, as ferritin shows ng/mL on `concentration/ug-l`). PdG has no international unit; Mira,
  Inito and Proov report it in μg/mL, and every event written since the Plan 83 rename carried IU/L while the webapp
  showed "IU/L". New events store the same number on the right type; events already stored as `iu-l` resolve to the
  deprecated `fertility-hormone-pdg` (below). Consumers that pin the eventType or the item version re-pin.

### Added
- **`fertility-hormone-pdg`** (deprecated), stream `body-urine-hormones-pdg`, `concentration/iu-l`: the legacy home of
  the PdG events written before this release, the LH pattern of B-2026-07-15-1. PdG has no international unit; the
  stored numbers are Mira's μg/mL values (1 to 22) labelled IU/L, so only the type label was wrong, and an event
  cannot be retyped in place. The key is the Plan 83 rename alias removed in 2.3.0, back with the same
  streamId:eventType pair, so `findItemForEvent` resolves exactly the events that alias once did.
- **`fhir` blocks** (`Observation|laboratory`, US Core `us-core-observation-lab`, IPS
  `Observation-results-laboratory-pathology-uv-ips`), FHIR-MAPPING.md § Lab items:
  - `body-urine-hormones-lh`: LOINC 15079-7 "Lutropin [Units/volume] in Urine" (ACTIVE, LOINC 2.83), `[IU]/L`.
    `fertility-hormone-lh` (deprecated, `concentration/mg-l`, numbers in IU/L) carries the same block with
    `units: { concentration/mg-l: "[IU]/L" }`, so its 264 legacy events render in the true unit; without it the
    stream spanned `(unmapped)` and LH could not be granted.
  - `body-urine-hormones-e3g`: no LOINC or SNOMED code for estrone-3-glucuronide (2259-0 is estrone itself), so the
    static code is the **HDS item coding** `https://hds.ngo/fhir/CodeSystem/item` / `body-urine-hormones-e3g` /
    "E3G (urine)", the coding the generic rendering already used, now with `ng/mL` (stored `concentration/ug-l`,
    1 ng/mL = 1 μg/L), the category and the lab profiles. US Core binds a lab `code` to LOINC extensibly.
  - `body-urine-hormones-pdg`: same shape, `body-urine-hormones-pdg` / "PdG (urine)", `ug/mL` on
    `concentration/mg-l` (the same quantity); `fertility-hormone-pdg` carries the same block with
    `units: { concentration/iu-l: "ug/mL" }`.
- **Grant roots** `body-urine-hormones-e3g`, `body-urine-hormones-lh` (items `body-urine-hormones-lh`,
  `fertility-hormone-lh`), `body-urine-hormones-pdg` (items `body-urine-hormones-pdg`, `fertility-hormone-pdg`) under
  `Observation|laboratory` (102 roots), recorded in the lock. No `reviewed` entry: none of these streams was locked.
- FHIR-MAPPING.md: the HDS item coding as a static code (§ code), deprecated items are never import keys (§ Import).
- Tests `[ITMA-5]`, `[FHIR-ITEM-10]`; `[ITMA-1]`, `[ITMA-2]`, `[FHIR-ITEM-7]`, `[FHIR-SCOPE-11]` updated. Reviewed
  before publishing (Fable): no new eventType, major version.

## [3.50.0] - 2026-11-12

One stream added under `profile`; no item, eventType or existing stream changed.

### Added
- **Stream `profile-preferences`** ("Account preferences"), child of `profile` (PROFILE.md § Account preferences):
  where hds-lib `HDSProfile` already keeps the account's `settings/*` events. Declaring it lets consent
  provisioning (hds-lib `appTemplates.offerStreamsToCreate`, used by hds-webapp and the account app) create it
  under `profile` when a grant names it, instead of the core creating it at the account's root from the
  permission's `defaultName` (B-2026-11-12-3: every practitioner invite asks `read` on it since doctor-dashboard
  #43). No item: these are settings. Reviewed before publishing (Fable).

## [3.49.2] - 2026-11-12

Display order only; method ids, models, stored values, keys, streams and eventTypes unchanged.

### Changed
- `cervical-fluid` converter: Billings `order` 10 → 35, between Sensiplan 30 and Marquette 40. hds-lib sorts the
  methods by `order`, so method pickers read Creighton, Sensiplan, Billings, Marquette… (`pack.methods` itself stays
  in directory order). `billings/v0.json` stays a byte copy of model-cervical-fluid 1.2.2, which carries the same
  change. Test CNVC12 pins the first four. Reviewed before publishing (Fable).

## [3.49.1] - 2026-11-12

Display text only; stored values, key, stream and eventType unchanged.

### Fixed
- B-2026-10-28-42: `wellbeing-self-rated-health` no longer reproduces the EuroQol EQ VAS wording, which is
  licensed. Description "How you rate your health overall." (was "Your overall health today."), anchors
  "Very poor" / "Excellent" (were "The worst / best health you can imagine"); FR to match. A form that needs the
  EQ VAS text carries it in its `itemCustomizations` (the doctor-dashboard `eq5d5l` preset does). Reviewed before
  publishing (Fable).

## [3.49.0] - 2026-11-11

Who asked for a questionnaire (B-2026-10-27-35). Additive: one optional key on an existing eventType.

### Added
- **`questionnaire/request-v1` `requester: { relationship }`** (QUESTIONNAIRE.md § Who asked): the base id of the
  access the person granted the requester at accept, written by her app when it materializes a bundled questionnaire,
  from the accept result, never from the offer. An object (`additionalProperties: false`, `relationship` 1..128
  characters) so it can grow without a breaking change. Readers first use `createdBy` when it is a relationship's own
  access. FHIR: `Task.requester`. Reviewed before publishing (Fable): an object rather than a bare string, an
  instantiation fact that hds-lib never carries over from template content.

## [3.48.0] - 2026-11-11

FHIR mapping, plan 115 phase 1 slice 1: the US Core vital signs and the lab percentages. Additive: new blocks, a new
value kind and a new block field; no item, stream or eventType changes. Needs hds-fhir-js with `scaled-quantity` and
`alsoEmit` deployed first (FHIR-MAPPING.md § Forward compatibility): an older renderer skips these blocks.

### Added
- **Value kind `scaled-quantity`** (FHIR-MAPPING.md § Value kinds): each eventType renders in a UCUM `unit` at the
  stored number × `factor`, and imports back divided by it (reference range limits included). A proportion stored
  `0..1` renders in `%` with factor 100. Its own kind rather than a `quantity` field, so a renderer that does not know
  it skips the block instead of stating `0.07 %` for `7 %`. The build refuses a `ratio/proportion` eventType rendered
  in `%` with any other factor, a plain `quantity` included.
- **Block field `alsoEmit`**: codings emitted after a static code, never an import key, never another item's import
  key or owned LOINC code. The build refuses it on any value kind but `scaled-quantity` (a kind older renderers skip)
  until every deployed hds-fhir-js knows it.
- **Vital signs:** `body-height` (LOINC 8302-2, import also 3137-7; metres render in `cm`, feet in `[in_i]`, the only
  units the body height profiles take) and `body-oxygen-saturation` (59408-5, emitting 2708-6 as US Core pulse
  oximetry and the base oxygen saturation profile require; a resource coded 2708-6 alone, a blood-gas SaO2, still does
  not import here). `Observation|vital-signs` now grants `body-height` and `body-oxygen-saturation` too.
- **Lab percentages** (`Observation|laboratory`, `%`): `body-blood-hba1c` (4548-4), `body-blood-serum-transferrin-saturation`
  (2502-3), `body-blood-cbc-hematocrit` (4544-3, import also 20570-8), `body-blood-cbc-rdw` (30385-9, import also
  788-0), `body-blood-cbc-myelocytes` (26498-6, import also 749-2), `body-blood-cbc-metamyelocytes` (28541-1, import
  also 740-1). Each on its own stream, so the laboratory grant reaches nothing else. Every code verified ACTIVE in the
  LOINC 2.83 release.
- `definitions/fhir/scopes.lock.json`: the eight new grant roots.

### Not mapped, on purpose
- `body-temperature`: its stream holds the basal temperature and its disturbance flag, unmapped; mapping it is a
  decision on what a vital-signs reader may see (FHIR-MAPPING.md, top).
- The differential percentages that share their stream with the absolute count (neutrophils, lymphocytes, monocytes,
  eosinophils, basophils, segmented and band neutrophils, reticulocytes): mapped together with the count, later.

## [3.47.3] - 2026-11-10

Build script only; definitions unchanged.

### Fixed
- **Converter `updatedAt` is reproducible** (2026-11-10, B-2026-10-28-43): `dist/converters/pack.json` and each
  `dist/converters/<item>/index.json` took a converter's `updatedAt` from its source files' mtime, which is checkout
  time on a fresh clone, so two checkouts of the same commit published different timestamps. It is now the commit date
  of the last commit touching the file (the newest across an item's files, as before); a file with uncommitted changes,
  or a build with no git, still uses its mtime. This publish moves every converter's `updatedAt` once, to its commit
  date; no consumer reads it. Only `publicationDate` still changes from one build to the next.

## [3.47.2] - 2026-11-08

Documentation and the deploy script; pack content unchanged.

### Documentation
- **APP-DESCRIPTION.md § The requester behind a relationship** (2026-11-08, B-2026-11-02-15): when the naming rule
  gives `none` (a practitioner's or a bridge's invite), the relationship is named after the requester: before consent
  by the invite's `requesterMeta.displayName`, and afterwards by `content.requesterName`, which the person's app
  mirrors onto her `consent/accept-cmc` event at accept, only for an invite with no `hdsApp` at all (control and
  format characters replaced, at most 100 code points); with several relationships, the most recent accept carrying
  one wins; else the counterparty username. Self-given: it never vouches, a name from the rule or the operator wins
  over it, and a reader shows the username alongside it. § CMC app codes and § The pointer cross-reference it.

### Fixed

- **A deploy that never goes live now fails** (2026-11-08, B-2026-11-06-12): `scripts/deploy.sh` already polled the
  Pages build and the live `version.json`, but when model.datasafe.dev still did not serve the pushed commit after
  the wait it printed a WARNING and exited 0. It now prints an ERROR with the re-check command and exits 1.

## [3.47.1] - 2026-11-06

Documentation and dev dependencies; pack content unchanged.

### Documentation
- **APP-DESCRIPTION.md § CMC app codes** (2026-11-06): an implementer sends CMC requests under its own app code
  (`hds-collector` is Health Data Safe's); one app code carries any number of relationships (named by their
  per-request scope); a data set is a relationship whose invite carries a form spec, whatever its app code (older
  `hds-collector` accepts kept, bridges never); every person's app that accepts must mirror `hdsFormSpec` and
  `hdsApp` (the HDS account app's accept page complies in a later release); a reader never relies on the app code on
  her grant alone.
- **A catalogue entry without `counterparty` no longer vouches for a CMC relationship** (§ The catalogue vouches,
  § The rule): it vouched by app code alone, which any requester can claim. A practitioner app used by many accounts
  is `unvouched`, named from its manifest. hds-lib `vouchingEntry` follows.

Dev dependencies only, pack content unchanged: minimatch 11.0.4 and glob 14 via `overrides` (Dependabot #81,
GHSA-g3hv-75wg-m249, GHSA-3g3m-2fjr-6pw4); `npm audit`: 0. The deploy guard needs a version bump after this, which
the next release carries. minimatch 11 has no `makeRe`, so enabling `import-x/no-internal-modules` would break lint.

## [3.47.0] - 2026-11-04

National products: a medicine picked as a brand keeps the product (plan 120 P3). Additive. Needs 3.46.0 published
first (its hds-forms-js 0.29.0 condition applies).

### Added
- **`drug.product`** on `medication/coded-v1` and `medication/prescription-v1` (one schema, test `[MED-PRD-1]`), the
  shape reserved in 3.46.0 and returned by datasets-service for a brand hit: `name` (as on the box), `label` (keyed by
  its language, at least one of `de` / `fr` / `it` / `en`), `brand`, `strength` (string or null), `country` (ISO
  3166-1 alpha-2), `system` (`Swissmedic` | `CIS`, product level only: `GTIN` / `CIP13` are refused), `code`,
  `hdsId`. Required: `name`, `label`, `country`, `system`, `code`, `hdsId`. `drug.codes` keeps the coded medicine
  (`minItems: 1` unchanged).
- The medication datasource copies `product` from the search result (`valueFields`), so `DatasetSearch` stores it
  inside `drug` with no client change; pickers, short text and dashboards keep showing `drug.label`, which is the brand.
- **The `drug` fields the search stores are declared** (both coded types, test `[MED-DRUG-1]`): `ingredient`,
  `strength`, `doseForm`, `route`, `doseUnit` (string or null, informative copies from datasets-service, not
  normalised) and `hdsId` (string). Stored since the search began; consumers already read them (hds-webapp
  `drug.ingredient`, `drug.strength`). Every `drug` a search has stored still validates.
- MEDICATION.md § National products: `drug.label` keeps one meaning, the name the person knows (for a product pick, the
  brand display name under `en` and its language, as datasets-service returns it; the coded medicine's name in
  `drug.description`), so every reader is right with no change; `drug.product` is the only sign a product was picked.
  The code-system table, and the rule that a new product system ships in data-model before datasets-service returns it.

## [3.46.0] - 2026-11-04

Medication model pass DM-4 (B-2026-10-26-20). Additive, plus one contract tightening. Design and diff Fable-reviewed
2026-11-04.

**Consumers:** load this pack only with hds-forms-js 0.29.0 or later. Earlier hds-forms-js versions render every new
top-level property of a coded medication (`status`, `skipReason`, `stopReason`) as a raw companion select in
`DatasetSearch` forms. Re-pin doctor-dashboard, hds-mcp-js and the apps after hds-forms-js 0.29.0, and write
`status: skipped` only once every reader counts it (a reader that does not would count a skipped dose as taken).

### Added
- **Timing on the shared regimen** (`intake` on `medication/basic` and `medication/coded-v1`, `posology` on the two
  prescription types; one shape, test `[MED-TIM-1]`): `timeOfDay` (local clock times `HH:MM`, FHIR
  `Timing.repeat.timeOfDay`), `when` (19 values mapped 1:1 to FHIR EventTiming: `waking` … `after-dinner`) and
  `bounds` (the planned course: `duration` + `durationUnit`, or `start` / `end` dates; FHIR `repeat.bounds[x]`).
  `timeOfDay` and `when` are exclusive (FHIR tim-10); `duration` and `durationUnit` go together, never with `end`.
- **One intake: `status`** (`taken` | `skipped`; absent = taken) **and `skipReason`** (`forgot`, `side-effects`,
  `not-needed`, `unavailable`, `declined`, `advised`, `other`; only with `skipped`), top level on both intake types.
  Readers ship first: old readers count a skipped dose as taken.
- **`stopReason`** (`medical-advice`, `side-effects`, `ineffective`, `own-choice`, `other`) on an ended intake period
  and on a stopped prescription.
- **Prescription `status`** (`active`, `stopped`, `completed`; absent = not stated, not active), **`statusChanged`**
  (a date, needs `status`) and `stopReason` (only with `stopped`) on `medication/prescription-v1` and the new type.
- **Item `medication-prescription-basic`** on the new **eventType `medication/prescription-basic-v1`** (`name`, the
  same `posology` and status fields): a prescription entered by its name, no code found. Stream
  `medication-prescription`, beside the coded twin.
- **Pack section `vocabularies`** (`definitions/vocabularies/*.yaml`, `vocabularies.json`, schema
  `json-schemas/vocabulary.json`; `src/vocabularies.js`, `src/schemas/vocabularies.js`): EN/FR labels and FHIR /
  SNOMED CT codes of enum values. Five medication vocabularies: `medication-when`, `medication-intake-status`,
  `medication-skip-reason`, `medication-stop-reason`, `medication-prescription-status`. Each lists the fields it
  binds, and the loader refuses one whose values differ from a bound enum. SNOMED CT, verified active on the
  International release 20260201: 1269470004 (missed dose), 1303576005, 182897004, 242990004, 182895007 (skip),
  182840001, 395009001, 395007004 (stop).
- `medication-intake-basic` (v3 → v4): `doseUnit` option `mass/g`, which the eventType already allowed.
- Tests `[MED-TIM-*]`, `[MED-ST-*]`, `[MED-STOP-*]`, `[MED-RXB-*]`, `[MED-CODES-1]`, `[MED-VOC-*]`, `[MED-LBL-*]`,
  `[MED-COMPAT]`, each schema case under draft-04 and draft-07.

### Changed (contract)
- **`drug.codes` has `minItems: 1`** on `medication/coded-v1` and `medication/prescription-v1` (B-2026-10-26-20). A
  medication with no code is a `-basic` event, never `codes: []`. Only clients that validate are bound (hds-mcp-js);
  its `updateEvent` validates the whole content, so an agent editing any field of a stored `codes: []` event fails
  until that event is migrated to the `-basic` type. The only known writer was an unmerged sandbox branch.

### Changed
- `medication-intake-basic` composite labels (`name`, `intake`, `doseValue`, `doseUnit`, `route`) localized (en, fr).
- Descriptions of the three medication eventTypes and of `intake`: one intake vs a period of use, and on one intake
  only `doseValue`, `doseUnit`, `route` are meaningful.

### Docs
- MEDICATION.md: one intake or a period, the regimen and its timing, skipped, stopped (the period and the order),
  the typed prescription, `codes` minItems, vocabularies, FHIR and HealthKit mapping, and the names reserved for the
  product pass (`drug.product`; code systems `Swissmedic`, `CIS` product level, `GTIN`, `CIP13` pack level).
- FHIR-MAPPING.md § Medications: no block yet, `y` → UCUM `a`. AGENTS.md, README counts and layout.

## [3.45.0] - 2026-11-04

Fertility-intake asks, the last two (site-agents#38, #40 part 2). Additive. Diff Fable-reviewed before release.

### Added
- **Item `fertility-ttc-duration`** ("Time trying to conceive"), stream `fertility-ttc-duration` under `fertility`, a
  sibling of `fertility-ttc-tta` (a grant on one never covers the other): the recalled time trying, as a band
  (`less-than-6-months`, `6-12-months`, `1-2-years`, `more-than-2-years`) or `on-break` ("Currently taking a break"), one event per
  answer dated when reported. The intention stays on `fertility-ttc-tta` (a devNotes line now points to the new
  item). SNOMED `169449001`; no `fhir` block (a band would need a range value).
- **EventType `fertility/ttc-duration-v1`**, a string enum of those five values.
- Tests `[FIN-TTC-1..3]`; `[FIN-AJV]` covers the new eventType.

### Docs
- MENSTRUAL-CYCLE.md § Recalled summaries: the dating rule for every recalled summary (dated when reported, never
  back-dated, never `approx` for the answer's vagueness), regularity under it, and § Time trying to conceive (with
  the reader rule at the 12-month edge).
- BLOOD-CHEMISTRY.md § Sample context (site-agents#40 part 2): a cycle-day window reported without a date writes no
  cycle event, stays app-level, and a cycle day is derived only from a recorded `fertility-cycles-start`.
- AGENTS.md counts.

## [3.44.0] - 2026-11-04

Fertility-intake asks (site-agents#39, #40 part 1). Additive. Diff Fable-reviewed before release.

### Added
- **Item `fertility-cycles-regularity`** ("Cycle regularity"), stream `fertility-cycles-regularity` under
  `fertility-cycles`, beside the recalled averages: the person's own answer, `regular`, `irregular` or `no-periods`
  ("No current periods"), one event per answer at the date it is given. "Not sure" is not recorded; `no-periods` is
  reported, never a diagnosis or a reproductive stage. SNOMED `364307006`; option findings in MENSTRUAL-CYCLE.md.
- **EventType `fertility/cycle-regularity-v1`**, a string enum of those three values.
- **Item `body-blood-serum-insulin`** ("Insulin (untimed)"), stream `body-blood-serum-insulin` beside the fasting item:
  the untimed twin of `body-blood-serum-insulin-fasting`, for any result whose report does not state fasting. Same
  units (µIU/mL, pmol/L), not convertible between them. LOINC `20448-7` / `14796-7` (verified on tx.fhir.org, LOINC
  2.83, ACTIVE), SNOMED `16890009`. Mapped to FHIR (`Observation|laboratory`, `scopes.lock.json` grows by its
  stream); the fasting twin stays unmapped (its pmol/L has no LOINC code).
- Tests `[FIN-REG-1..3]`, `[FIN-INS-1..5]`, `[FIN-AJV]` (draft-04 and draft-07); `[UCNV]` excludes the new pair;
  `[FHIR-SCOPE-11]` counts 93 lab items. `fertility-cycles-regularity` has no `fhir` block: a coded block maps every
  option, and `no-periods` stays uncoded.

### Docs
- MENSTRUAL-CYCLE.md § Cycle regularity, as reported (and the dating rule for recalled summaries); BLOOD-CHEMISTRY.md:
  the insulin pair; FHIR-MAPPING.md lab count; AGENTS.md counts.

## [3.43.1] - 2026-11-04

### Changed
- **Root `genetics` `description`** (en, fr) carries the consent-screen promise dropped from 3.43.0: never part of a
  sharing of all the data, only of a sharing that names it. True now that the HDS consumers honour
  `explicitGrantOnly` (hds-lib 2.39.0, hds-mcp-js 0.8.0, the account app's consent screen) and the production `*`
  accesses are masked (site-agents#37). GENETICS.md records what shipped.

## [3.43.0] - 2026-11-04

Genetic test results on their own root (site-agents#37). Additive. Design Fable-reviewed and approved 2026-11-03;
diff Fable-reviewed before release.

### Added
- **Root `genetics`** ("Genetic test results"), with consent-screen `label` / `description` (en, fr). A special
  category of data (GDPR art. 9, HIPAA): no grant on another root reaches it (an access already minted with `*`
  does, and is swept before the first write). The root holds no item; its leaf
  `genetics-variant` ("Tested gene variants") does. Pharmacogenomic diplotypes and karyotypes are later, additive
  siblings.
- **Stream marker `explicitGrantOnly: true`**, on `genetics` (the first): an access covers the root only when it names
  it or a child, never through `*` or a grant on another root. Root only, boolean, checked in `src/streams.js`
  (`checkExplicitGrantOnly`); published as written in `pack.streams`. Consumers enforce it: a `*` consent request is
  expanded into the model roots minus the marked ones (Pryv refuses `level: 'none'` in a consent offer), a
  `level: 'none'` mask is added on directly minted accesses. **Data-model only declares it: no importer writes genetic
  data before the consumers honour it.**
- **EventType `genetic-variant/coded-v1`**, closed: `gene { label, codes[] }` (HGNC, required), `variant { label,
  codes[]? }` (HGVS, dbSNP, ClinVar), `result` (required: `present`, `absent`, `indeterminate`, `no-call`, LOINC
  69548-6 / LL1971-2), `zygosity` (`homozygous`, `heterozygous`, `hemizygous`, `homoplasmic`, `heteroplasmic`, LOINC
  53034-5 / LL381-5; advisory with `present` only), `resultText`, `method`, `laboratory { eventId?, name? }` (the
  `encounter/visit-v1` `serviceProvider` shape), `notes`. Codings are the `lab-result/coded-v1` `valueCodes` Coding.
  Every LOINC code verified against LOINC 2.83; 81252-9 is TRIAL.
- **Item `genetics-variant`**: `type: imported`, `repeatable: unlimited`, key = streamId, en/fr/es, no `fhir` block
  (`pack.fhirScopes` and `scopes.lock.json` unchanged), one event per tested variant at the collection date.
- Tests `[GEN-STR-1..3]`, `[GEN-ITM-1]`, `[GEN-ET-1..2]` (each under draft-04 and draft-07), `[GEN-ET-3..5]`,
  `[GEN-FHIR-1]`, `[GEN-PACK-1]`; `[LABC-ITM-1]` now counts `genetics-variant` among the imported items.

### Docs
- New `documentation/GENETICS.md`: why a root of its own, the marker and what each consumer must do, the field table
  with the Genomics Reporting IG LOINC codes, the answer tables, code systems, an example, compound heterozygosity out
  of scope, and the rule for a later `fhir` block (never under `Observation|laboratory`; `computeFhirScopes` keeps
  marked roots out of any grant that does not name them).
- PROVENANCE.md: `laboratory.eventId` joins the event ids mirrored in `clientData.related`.
- README index; AGENTS.md: the `genetics` root, and the item, stream and eventType counts brought up to date.

## [3.42.0] - 2026-11-03

### Added: app description, `hdsApp` and the `hds-app-manifest` (APP-DESCRIPTION.md)

- **`hdsApp = { manifest }`**: a pointer to the manifest of the app that holds an access, as `clientData.hdsApp` on a
  plain app access, or `requesterMeta.hdsApp` in a CMC invite, which the person's app mirrors as `content.hdsApp` on
  her `consent/accept-cmc` event (read through `clientData.cmc.acceptEventId`, as `hdsFormSpec`). Pointer only;
  fixed at consent. The first access-level key in PROVENANCE.md's index.
- **The manifest** (`format: "hds-app-manifest"`, `formatVersion: 1`), served by the app with CORS: `appCode`,
  localized `name` and `description`, `icon`, `provider`, `open` (web, ios, android), `privacy`, `support`; https
  only; an RFC 7591 mapping. JSON Schema published with the pack: `json-schemas/hds-app-manifest.json`
  (`$ref` to `defs.json#/definitions/localized`).
- **The rule every HDS app names an app by**, first match wins: `vouched` (a catalogue `partnerApps[]` entry by id /
  `appCode`, bound to its `counterparty` for CMC), `registered` (an OAuth client's registration), `unvouched` (a
  manifest only: the raw id first on the consent screen, "not listed by Health Data Safe · host"), `none`. The
  catalogue's new optional `manifest` and `counterparty` fields are defined there.
- Tests `[APPM-1..5]` (the published schema also compiles under Ajv strict mode).

No eventType, item, stream or settings key; no `fhir:lock` change.

## [3.41.1] - 2026-11-02

### Changed: when a data-set request is superseded (`consent/scope-request-cmc` `content.hds`)

- An unanswered request carrying `hds.formSpec` is superseded as soon as a later one carries `hds.formSpec`,
  whether that later request is answered, expired or still open. 3.41.0 said "the latest unanswered one is current",
  so once the latest was answered an older one became current again, and accepting it would have brought back an
  older data set and grant (found by a live run on demo). A request without `hds.formSpec` neither supersedes nor is
  superseded; a connection's own request whose delivery failed does not supersede.

Documentation only. Fable-reviewed (ship with edits, applied).

## [3.41.0] - 2026-11-02

### Added: `content.hds` on `consent/scope-request-cmc` (a connection's updated data set, confirmed by the person)

- **`hds.formSpec`** (a complete FormSpec, never `openLink`) and **`hds.formSpecHash`** (the writer's
  `formSpecFingerprint`) on pryv's scope request, in CUSTOM-FIELDS-AND-SYSTEM.md. The person's acceptance
  replaces the data-set copy on her `consent/accept-cmc` event; a change within the grant is sent too, with an
  unchanged permission set. Writer rules: `newPermissions` covers `deriveCmcPermissions(formSpec)`, requests go
  out one at a time per relationship and carry `expires`; the latest unanswered one is current, older ones are
  left unanswered. The connection derives each person's version from her latest accepted request.
- Test `[ETLM-CMC-5]`: pryv's mirrored schema still accepts the block.

No eventType, item, stream or settings key; no `fhir:lock` change. Fable-reviewed (ship with edits, applied).

## [3.40.0] - 2026-11-02

### Added: `notification/alert-cmc` kind `item-reminder` (a contact reminds the person of one item)

- **`hds.kind = 'item-reminder'`**, `hds.itemKey` (one item per alert), contact → person, written on the contact's
  collectors stream; fixed localised title and body, `code: 'hds-item-reminder'`, no `ackRequired`, in
  CUSTOM-FIELDS-AND-SYSTEM.md. The writer names only an enterable item of its own request. The reader keeps alerts
  carrying `from`, names the item from its model, and offers its form only while that relationship's grant covers the
  stream the entry would be written to (the section's `context` stream, else the item's). No reminder state; the
  item's `reminder` definition is unchanged.

No eventType, item, stream or settings key; no `fhir:lock` change. Fable-reviewed (ship with edits, applied).

## [3.39.0] - 2026-11-02

### Added: FHIR blocks on 92 lab items (`Observation|laboratory`)

- **Code source `{ from: eventType, codings }`**: one coding per eventType of the item, for an analyte whose mass and
  moles are two LOINC codes (35 items, fasting glucose 1558-6 / 14771-0 among them); the 57 others take a static code
  (one code for every unit). `alsoMatch` (import only) carries each item's `references.loincMethod`; with an
  eventType code it is keyed by the eventType each code names (`{ <eventType>: [codings] }`), so a mass code never
  imports a moles quantity (LDL: 13457-7, 18262-6 under mg/dL, 39469-2 under mmol/L). Every code checked ACTIVE in
  LOINC 2.83 (loinc-db), display = its long common name; units in UCUM (`[arb'U]/mL` for CA-125, an arbitrary-unit
  property).
- **Profiles** US Core `us-core-observation-lab` (6.1.0), IPS `Observation-results-laboratory-pathology-uv-ips` (2.0.1).
- **New SMART scope key `Observation|laboratory`**, 92 grant roots (each item's own stream), recorded in the lock.
  One grant reaches every mapped lab item, urine hCG and the semen analysis included (decided 2026-11-02; narrowed per
  stream on the consent screen).
- **LOINC notice** (licence §10) in README, on the landing page and as `LOINC_NOTICE.txt`.
- **Build checks `[LABC-LOINC-1]`**: on an item asserting `references.loinc`, an eventType coding is the code its unit
  option stores and a static LOINC code is stored by every unit option; a LOINC import key is never a code another
  active item owns.
- **Not mapped yet**, listed in FHIR-MAPPING.md: the `ratio/proportion` percentages, the absolute CBC counts and urine
  LH (their stream also holds an unmapped item), C-peptide and total testosterone, fasting insulin and
  1,25-dihydroxyvitamin D, INR, items without LOINC, the `lab-result/coded-v1` items.
- Tests `[FHIR-ITEM-7]`, `[FHIR-SCH-4]` (extended), `[FHIR-MAP-17]`, `[FHIR-MAP-18]`, `[FHIR-MAP-19]`,
  `[FHIR-SCOPE-19]`. Fable-reviewed (ship with edits; edits applied, including the keyed `alsoMatch`).

Needs hds-fhir-js with the eventType code source and the lab clientData keys (comparator, reference range,
interpretation) before a consumer serves these scopes.

## [3.38.0] - 2026-11-02

### Added: the HDS support channel (plan 117)

- **Root `hds-support`** ("Health Data Safe support (holds no data)") on the person's account: the consent anchor the
  HDS support invite requests `read` on, because a CMC invite needs one permission and the relationship is messages
  only. No item, no child, no event, ever (whatever were written there, the support group would read). A root, so it
  is covered by no existing grant and its own grant covers nothing else; never under `:_cmc:` (a grant there reaches
  the person's other chats). Brand-named because it names the one relationship the person sees in their tree; the
  type below is generic. First stream with localised `label` / `description` for consent screens; hds-lib's
  `permissionView` still shows `name` until it reads them.
- **Stream schema check** (`src/streams.js`, `checkLocalisedNames`): `label` and `description` are optional; when
  present, each is an object with non-empty `en` and `fr` strings, and `label.en` equals `name`. The build fails
  otherwise. Documented in AGENTS.md.
- **EventType `support/conversation-v1`**: the state of one support conversation, one event per conversation on the
  group's `:_cmc:apps:hds-support:team:state`, written by the team's members and the support service. Closed object;
  required `userSlug` (the person's `cmc.counterpartySlug`, `^[a-z0-9]+(-[a-z0-9]+)*--[a-z0-9]+(-[a-z0-9]+)*$`, at
  most 320 characters) and `status` (`new`, `open`, `closed`); optional
  `claimedBy { membershipAccessId, username, host, displayName?, at }` (advisory; `displayName` at most 40
  characters, no colon, no newline, as the widget's byline parse requires) and `notify { consentAt, sentAt? }`
  (written by the service only; waiting while `sentAt` is absent). **No email address and no `locale`:** the address
  lives only in the support service's outbox (30-day expiry), and nothing writes the person's language in v1 (the
  "joined" line is bilingual; the field can be added later as a minor). Not a CMC type, so never delivered off the
  group account. Named as a record (`<family>/<name>-v1`, like `sync-status/connector-v1`), not `settings/`, the
  plan's provisional name: it is per conversation and written by several parties.
- **`documentation/SUPPORT.md`**: what lives where (anchor, both copies of the chat, the state, the address in the
  service), why a brand-named root, the rules (the first message writes `status: 'new'`; a message after a close sets
  `new` and removes `claimedBy`; one event per `userSlug`; whole-content updates; only the service writes `notify`),
  retention (the address removed on send or after 30 days; the group's copy of the thread, its stream and the state
  removed when the relationship ends, on the person's `consent/revoke-cmc` or the team's "close + revoke"), and
  `clientData.hdsSupport` (which member wrote a line), indexed in PROVENANCE.md.
- AGENTS.md non-clinical roots five → six; README. Tests `[SUPP-STR-1..3]`, `[SUPP-ET-1..5]` (draft-04 and draft-07),
  `[SUPP-PACK-1]`.

No item or settings key; no `fhir:lock` change. Fable-reviewed (ship with changes, applied).

## [3.37.0] - 2026-11-01

### Added: sharing one document in a conversation (`document-shares`)

- **Root `document-shares`** ("Shared documents"), covered by no existing grant and never granted as a whole. Its
  children are created by the person's app, one per relationship and direction: id `share-` + 12 lowercase base36,
  name = the id, `clientData.hdsDocumentShare = { relationship, direction: 'shared' | 'received' }`. A child is granted
  to one contact, `read` (documents the person shares) or `create-only` (documents the contact may send). A shared
  document stays one event on `documents` with the share id added to its `streamIds`; a received one is moved to
  `['documents']` on receipt. No item anywhere in the subtree. Readers label a child from `direction` (labels EN / FR /
  ES in DOCUMENTS.md), never from its name. Revoke and restore cleanup documented.
- **`notification/alert-cmc` kinds** `document-shared`, `document-unshared`, `document-sent` (`hds.eventId`; fixed
  title and body, never the document's title; `code: 'hds-<kind>'`) in CUSTOM-FIELDS-AND-SYSTEM.md.
- **`clientData.hdsDocumentShare`** indexed in PROVENANCE.md; AGENTS.md non-clinical roots four → five.
- Tests `[DSHR-STR-1]`, `[DSHR-STR-2]`.

No eventType, item or settings key; no `fhir:lock` change. Fable-reviewed (blocking on the first draft, then clean
with edits, applied).

## [3.36.0] - 2026-10-29

### Added: `cards` documented on `settings/hds-webapp-diary` (v 2)

hds-webapp's Diary lets the person compose cards (hds-webapp#66): `cards`, an array of `{ id, name, items }`, is now a
documented key. `id` is `custom` (the card read from the v 1 custom chart) or `card-` and 8 base36 characters; `items`
are 1 to 6 data points, item keys of this model or `<item key>#<field>` for one field of a composite item
(`body-blood-pressure#rate`, the pulse); their order is meaningful. `cards` is the whole list. `v` notes that version 2
introduced it. `customSeries`, `customAdded` and `customName` are marked superseded (an event with `customAdded` true
and no `cards` key reads as the card `custom`; an empty `cards` array does not), left in place for older readers.
The description says the event holds no observation but is personal data (item keys and card names say what the person
tracks). Documentation only: the shape stays owned by hds-webapp (no `required`, open), no `minItems` / `maxItems`.
`[DSET-SET-2]` validates a v 2 event with `cards` (draft-07 and draft-04). Fable-reviewed (clean with edits, applied).

## [3.35.0] - 2026-10-29

### Changed: `eventTypes-legacy.json` mirror refreshed to pryv/data-types 1.3.3

Upstream commit `ace247c360` (2026-10-27, "consent/member-access-cmc and consent/member-revoke-cmc: failure.detail may
also carry retryAfterMs … version 1.3.3"), fetched 2026-10-29 and byte-verified against
`https://pryv.github.io/event-types/flat.json` and `api.pryv.com/event-types/flat.json` (after its redirect).
Byte-faithful copy. 358 → 358 types, nothing added or removed. **Changed**, one optional property and its description
only: `consent/member-access-cmc` and `consent/member-revoke-cmc` gain `failure.detail.retryAfterMs` (a number, the
peer's Retry-After in milliseconds on a 408, 429 or 503). No `required` changed; `extras` / `classes` / `sets`
unchanged. No `$ref`, no key shared with `eventTypes-hds.json`. Both types are platform-written; HDS writes neither.
The draft-07 caveat of 3.19.0 (`expireAfter` on `consent/member-access-cmc`) still holds; `[ETLM-AJV-1]` passes
unchanged. Fable-reviewed.

## [3.34.0] - 2026-10-29

Care encounters and providers (site-agents#24, plan 114 Q25-Q30, Q33, Q34), and the medication coding convention
(Q31, Q32).
Additive. Opus-drafted and Opus-reviewed design (proceed with changes, applied).

### Added
- **Root `encounter`** ("Care encounters and providers"): one new consent unit, covered by no existing grant. The root
  and its child `encounter-provider` ("Care providers") hold no item; the leaves are `encounter-visit` ("Visits and
  stays"), `encounter-provider-person` ("Doctors and therapists") and `encounter-provider-organization` ("Clinics,
  hospitals and practices"). One FHIR resourceType per leaf (Encounter, Practitioner, Organization), so each can get
  its own SMART scope once mapped.
- **EventType `encounter/visit-v1`**, closed: `kind` (required: `consultation`, `hospital-stay`, `emergency`,
  `day-case`, `teleconsultation`, `home-visit`, `other`), `specialty` (the `file/xds-v1` `practiceSetting` Coding),
  `reason`, `notes`, `participants[] { eventId?, name?, role? }` (role `attender`, `referrer`, `consultant`,
  `admitter`, `discharger` → FHIR participant type ATND, REF, CON, ADM, DIS), `serviceProvider { eventId?, name? }`.
  Period from the event time and duration; status derived, never stored (an unknown end is no duration, never
  `null`).
- **EventTypes `provider/practitioner-v1`** (`name` required; `given` (one string as printed, split on spaces by the
  FHIR export), `family`, `specialties[]` (at least one Coding: every specialist title as printed, in printed order;
  FHIR PractitionerRole.specialty 0..*), `identifiers[]`, `organizations[] { eventId?, name? }`) and **`provider/organization-v1`** (`name` required; `identifiers[]`; no
  specialty), closed. Identifiers are FHIR `{ system, value }`; the CH Core 6.0.0 systems are GLN
  `urn:oid:2.51.1.3`, ZSR `urn:oid:2.16.756.5.30.1.123.100.2.1.1`, UIDB `urn:oid:2.16.756.5.35` and BER
  `urn:oid:2.16.756.5.45`.
- New event id fields carry the pattern `^[a-zA-Z0-9_-]+$` (a valid `clientData.related` path).
- **Items** `encounter-visit` (composite `kind`, `reason`, `notes`; item-level `duration` `{ mandatory: false,
  canBeNull: true, maxSeconds: 31536000 }`, null being an ongoing stay), `encounter-provider-person` and
  `encounter-provider-organization` (composite `name`): `type: composite`, `repeatable: unlimited`, key = streamId.
  Importers write the other properties; a form edit keeps them. No `fhir` block (Encounter, Practitioner and
  Organization need a renderer first): `pack.fhirScopes` and `scopes.lock.json` are unchanged.
- **`clientData.hdsGln`, `clientData.hdsZsr`**: a provider's GLN and ZSR as bare values, mirroring content; writers
  look a provider up by GLN, then ZSR, then their `sourceKey` before creating one, on both provider types (a GLN can
  name a person or an organization); a found provider that is trashed is linked to, never untrashed or updated.
- Tests `[ENC-STR-1]`, `[ENC-ITM-1]`, `[ENC-ET-1..3]` (each under draft-04 and draft-07), `[ENC-ET-4..8]` (shared
  shapes and the portable subset, once), `[ENC-FHIR-1..3]` (the leaf layout
  maps without over-granting; an item on the root or a single provider item would not), `[ENC-PACK-1]`.

### Changed
- **PROVENANCE.md: an event id held in content MUST be mirrored** in `clientData.related.<eventId>`, in the same
  write, for every typed id field (`file/xds-v1` `supersedes[]`, `authors[].eventId`, `encounterId`;
  `encounter/visit-v1` `participants[].eventId`, `serviceProvider.eventId`; `provider/practitioner-v1`
  `organizations[].eventId`); a key is removed when its id leaves the content on update. Indexes `hdsGln` / `hdsZsr`.
- `file/xds-v1` descriptions of `authors[].eventId` and `encounterId` name their target types
  (`provider/practitioner-v1` or `provider/organization-v1`; `encounter/visit-v1`). Description text only, no schema
  change. DOCUMENTS.md likewise: an author's `name` is the name as printed, kept beside `eventId`.

### Docs
- New `documentation/ENCOUNTER.md`: layout and why, field tables with the FHIR column, `kind` → `Encounter.class`
  (`day-case` SS in the base flavour, AMB in `ch`; `other` NullFlavor OTH), period and derived status, participant
  roles, identifiers with their CH Core 6.0.0 sources (CDA root `1.3.88` written as `urn:oid:2.51.1.3`; an insurer's
  provider number is not an identifier), provider deduplication, specialty vocabularies per resource, links, write
  order and dangling ids, visibility, forms vs importers, open points.
- New `documentation/MEDICATION.md`: a Swiss brand `drug.label` as printed with the ATC substance code; the `hdsId`
  is always the one datasets-service returns (`S:<system>/k:<sourceKey>/C:<code>[/X<key>:<value>]*`, ATC rows from the
  WHO seed, the route-matching row else the first); an unmatched name stays `medication-intake-basic`.
- AGENTS.md and README index both; AGENTS.md: four non-clinical roots besides `profile`.

## [3.33.0] - 2026-10-29

The INR, site-agents#27 release 2 (plan 114 Q8), and a mg/L option on haptoglobin. Additive for readers; the meaning
of the published `ratioRelativeTo` widens (derived on a select, now also authored on a number item).

### Added
- **`body-blood-coagulation-inr`** (stream under `body-blood-coagulation`): a `type: number` item on `ratio/generic`
  with an authored `ratioRelativeTo: 1`. Content `{ value: 2.5, relativeTo: 1 }`, never a bare number; a censored
  INR keeps `clientData.hdsComparator`. LOINC `6301-6`, SNOMED `440685005`, both verified live. A home INR on
  capillary blood (`34714-6`) stays in `lab-result/coded-v1`. Readers need hds-lib 2.30.0 (`labNumberOf`, short text,
  FHIR `{INR}`); writers hds-forms-js 0.25.0. An older hds-forms-js writes a bare number, which the core refuses
  ("must be object"), so nothing wrong is stored.
- **`body-blood-serum-haptoglobin`** gains `concentration/mg-l` as option 3 (options 1 and 2 unchanged), LOINC
  `4542-7` like the others, factors to mg/dL (× 0.1) and g/L (× 0.001), exact. Importers print haptoglobin in mg/L.

### Changed
- **Loader:** `ratioRelativeTo` may be authored on a `type: number` item on `ratio/generic` only (finite, `> 0`,
  required there); refused on any other item, a select included (`checkRatioRelativeTo`). Such an item declares
  `eventType`, never `variations`. Tests `[RGEN-5]`, `[RGEN-REJ-6]` (now behavioural), `[RGEN-NUM-1..5]`; AGENTS.md
  § ratio/generic, BLOOD-CHEMISTRY.md (units, codes), published item schema comment.

## [3.32.0] - 2026-10-29

The missing lab analytes of site-agents#27, release 1 (everything but the INR, which follows in 3.33.0), the LOINC
pass over the existing lab items, and B-2026-10-28-41. Plan 114, decisions Q15-Q24. Additive for readers, except
for corrected references: five SNOMED codes move and some LOINC codes are removed (below), so `forLoinc` and SNOMED
lookups answer differently for those codes. Opus-reviewed before release (ship with changes, applied).

### Added: 32 lab items, 25 streams
- **Serum or plasma:** `body-blood-serum-glucose-random`, `-bilirubin-direct` ("Direct (conjugated) bilirubin"),
  `-lipase`, `-amylase` (new "Pancreas" group), `-phosphate`, `-haptoglobin`, `-igg`, `-iga`, `-igm`, `-crp` (the
  standard assay; `-crp-hs` stays the high-sensitivity one). Two-unit items, US conventional first, with their factors
  (phosphate expressed as phosphorus, 30.974 g/mol).
- **Complete blood count:** `body-blood-cbc-mchc`, `-mpv`, `-reticulocytes`, `-reticulocytes-immature-fraction`,
  `-reticulocytes-hemoglobin`, `-nucleated-rbc` (per 100 WBC), `-neutrophils-segmented`, `-neutrophils-band`,
  `-myelocytes`, `-metamyelocytes`.
- **Absolute counts** `body-blood-cbc-<cell>-count` for lymphocytes, neutrophils, segmented and band neutrophils,
  monocytes, eosinophils, basophils and reticulocytes, **on the cell's own stream** (key ≠ streamId): one grant
  covers the share and the count. Units 10⁹/L, then /μL (reticulocytes also 10¹²/L).
- **Coagulation**, a new branch `body-blood-coagulation`: `-prothrombin-time` (s), `-prothrombin-activity` (Quick %,
  `ratio/percent`, no exported LOINC), `-aptt` (s), `-fibrinogen` (mg/dL, g/L).
- **eventType `concentration/count-ul`** (counts per μL, symbol `/μL`): the US "cells/μL" figure, 1000 × the 10⁹/L
  number. No legacy equivalent (the legacy mirror has no count-per-volume type; `count-ml` is #/mL).
- `body-blood-serum` is labelled "Serum or plasma" (label only).

### Added: per-option LOINC and method codes
- `variations.eventType.options[].loinc`: the code an option stores, one of the item's `references.loinc`, or
  `null` for a unit LOINC has no code for. Stated on **every** option of an item that asserts LOINC, never inherited.
  Checked by the loader (`checkLoincRefs`): no missing option code, no option code outside the item's list, no listed
  code without an option, at most one code on a one-unit number item. `[LABC-LOINC-3e]`: options sharing a code have
  units of one kind.
- `references.loincMethod`: codes that make the item the owner of a result and are never exported: method-specific
  codes ("… by Automated count"), Quick % as labs send it (`5894-1`, a PT ratio that runs the other way), discouraged
  or superseded codes labs still send (LDH `2532-0`, race-adjusted eGFR). `[LABC-LOINC-1]` counts both lists.

### Added: LOINC on the existing lab items
- About 100 items gain verified codes (LOINC 2.83 on tx.fhir.org: status, property, system and long name checked, and
  each option's code against its unit): serum chemistry and hormones per property, the CBC (methodless code, method
  codes in `loincMethod`), urine FSH, hCG, LH and seven semen items. Where LOINC has no methodless code, the item
  exports the common method code when the method does not change the number (hematocrit `4544-3`, PT `5902-2`) and
  none when it does (eGFR per equation, LDH per reaction direction: owned only). Serum bicarbonate `1963-8` is owned
  by `-co2`. No code where none fits, each saying why (PdG, E3G, TMC; pmol/L of fasting insulin and 1,25-(OH)₂ D).
- AMH is `38476-8` / `48377-6`.
- The five differential percentages move to SNOMED "percent differential count" concepts; the plain "count" concepts
  go to the new count items.

### Fixed
- B-2026-10-28-41: the EQ-5D dimension codes `63800-5`, `63801-3`, `63802-1` on `function-mobility`,
  `function-self-care` and `function-usual-activities` do not exist in LOINC 2.83 and are removed (3.31.0 removed the
  others); `KNOWN_INVALID` is empty. Same origin (plan 44, unverified): `wellbeing-mental-distress-depression` cited
  `75275-8` ("Cognitive function [Interpretation]") and `wellbeing-mental-distress-anxiety` `69737-5` (the GAD-7
  panel); both items are five-level answers that no questionnaire total fits, and lose the code. AGENTS.md lists the
  PHQ-9 and GAD-7 total-score codes (44261-6, 70274-6).
- `body-oxygen-saturation` owns `59408-5` (pulse oximetry) only; a blood-gas SaO2 (`2708-6`) is a coded result.
- Stale LOINC comments on the semen items (`32623-1` is the platelet MPV).

### Docs
- BLOOD-CHEMISTRY.md: coagulation branch, serum or plasma vs whole blood, the count-on-the-cell's-stream exception,
  the percentage rule (part of a whole → `ratio/proportion`; ratio to a reference → `ratio/percent`, as printed),
  per-option and method codes, the verified codes of the derived indices, Quick % and CRP notes. AGENTS.md: LOINC in
  three places.

## [3.31.0] - 2026-10-29

The FHIR mapping block (plan 115, SMART on FHIR). Fable-reviewed twice before release: the branch at `c1520f4`
("ship after fixes": lock blind to item-less streams, `reviewed` not bound to a pair, unconstrained category keys),
then the fixes ("ship as is"). Additive for readers except `references` (always a list, below).

### Fixed
- A string `select` item whose eventType has no `enum` now fails the build with a clear message instead of crashing
  on `.find` (the check compared with `null` only and passed the JSON as a second `Error` argument).

### Added: `fhir:` mapping block on items (plan 115, SMART on FHIR)

- New optional item property `fhir` (schema in `src/schemas/items.js`, `defs.json` `fhirBlock`), bidirectional: it
  says how an item's events render as FHIR R4 and how a FHIR resource imports back. A mapping has `resourceType`
  (Observation, Condition), `category`, `code` (a static coding with a required `display`, or `{ from: datasource,
  field }` for codes a datasets-service selection stored in the content), optional `alsoMatch` (codes accepted on
  import only), optional `value` (`quantity`, `coded` or `components`, the schema discriminating by kind), optional
  `split` (extra resources from numeric composite fields, inheriting the parent's resourceType and category),
  optional `ignore` (composite fields not rendered) and `profiles` per flavour (us, ips, ch; an absent flavour renders
  the base resource). Or `{ companionOf: <item key> }` for a qualifier item that rides under its parent's SMART scope.
  Documented in `documentation/FHIR-MAPPING.md`, rewritten as an authoring guide (fields, kinds, split and nullable
  fields, profiles and IG versions, categories, companions, permanence, forward compatibility, import semantics and
  provenance keys, code verification).
- New `definitions/fhir/mapping.yaml`, published as **`pack.fhirMapping`**: `formatVersion` 1, `fhirVersion` 4.0.1,
  the IG of each flavour (US Core 6.1.0, IPS 2.0.1, CH Core 6.0.0), the category table per resourceType (the one place
  the build reads it) and the datasets-service system label → URI table.
- New **`pack.fhirScopes`**: the SMART scope grant table (`"ResourceType|category"` → minimal grant roots: the own
  stream of each mapped item, companions riding under their parent item's stream), computed by the build. Every item
  counts for the one-pair invariant: an unmapped active item as `(unmapped)`, a deprecated item with its mapping or as
  unmapped, a companion as its parent's pair. (Maximal homogeneous subtree roots until 2026-10-29, review F5: a
  stream added next to a mapped item later would have joined grants already issued.)
- New **`definitions/fhir/scopes.lock.json`** (format 2) and `npm run fhir:lock` (adds, never removes): every stream a
  published grant reaches, `{ pair, parent, items }`, append-only, plus a hand-written `reviewed` list. The build
  fails when a locked stream is removed, re-parented or holds another pair in its subtree, when an item on it is
  removed or moved (deprecate instead), and when a new item, companion or stream (added, or moved there, with or
  without items) appears on or under it without a `reviewed` entry under that locked stream (`reviewed: { items:
  { "<key>": { under, why } }, streams: { "<id>": { under, why } } }`, `why` = "YYYY-MM-DD <why>"; an
  acknowledgement holds under its own locked stream only). Tests fail when the lock is not up to date and when a
  published grant root is not in the lock under its pair (also checked on `dist/pack.json`). FHIR-MAPPING.md §
  Permanence describes how to rename a mapped item's key.
- Build checks (`src/fhir.js`): category per resourceType; the block agrees with its item (`quantity` on numeric
  `number` items with every eventType mapped, `coded` on `select` only and refused on `multi-select`, every composite
  field mapped or ignored, components and splits numeric and disjoint, a datasource source only on a datasource field
  holding `codes`, no `value` on a Condition); codings unique within an item; two eventTypes of one `quantity` block
  never share a UCUM unit, annotations such as `{beats}` aside; import match keys unique across active items; the
  one-pair invariant; companions valid; the lock; category keys lowercase letters, digits and dashes, and one coding
  per category within a resourceType.
- Blocks on `body-weight` (with `alsoMatch` LOINC 3141-9), `body-blood-pressure`, `lifestyle-tobacco-smoking`,
  `condition-coded` and the new `wellbeing-general-health`. Rendered output validates against US Core 6.1.0 and IPS
  2.0.1 and round-trips through import (hds-fhir-js).
- Fixed: AGENTS.md pointed authors at the never-implemented `hl7fhir:` block (B-2026-10-28-24); DESIGN-NOTES marks it
  superseded. Removed the unread `definitions/hl7-defaults/category.yaml`.
- Import-only additions from the plan 115 client import spike: a per-option `alsoMatch` on `coded` values (codings
  accepted for an option on import, never emitted; unique across the item's options and their `alsoMatch`, never on
  a Patient element) and `alsoMatchCategories` on a mapping (further categories of the same table a resource may
  carry and still import). Import matching is category-aware; a datasource source's import key is per category it
  accepts. `alsoMatch` LOINC 55284-4 on `body-blood-pressure`; a `body-heart-rate` block (LOINC 8867-4, `/min`, US
  Core heart rate and the FHIR heart-rate profile; new grant root, locked); on `lifestyle-tobacco-smoking`, the US
  Core answers 449868002, 428041000124106, 428071000124103 and 428061000124105 as `alsoMatch` of `current`, and
  `alsoMatchCategories: [survey]`; on `condition-coded`, `alsoMatchCategories: [encounter-diagnosis]`.
- FHIR-MAPPING.md § Import: withdrawn records refused, a panel without a required component refused, codings without
  a datasource label dropped while one remains, Observation and Condition time choices (a Condition's event time is
  its onset), units converted only through the item's declared `unitConversions`.
- **Patient from the profile items** (plan 115 D14): a third block form, `{ resourceType: Patient, element, value? }`
  (`defs.json` `fhirElement`), for one element of the Patient, which is assembled from the latest event of each
  contributing item. Elements: `name.given`, `name.family`, `gender` (`coded`, administrative-gender codes with their
  official displays), `birthDate`, `address.country`. Blocks on `profile-name`, `profile-surname`, `profile-sex`,
  `profile-date-of-birth` and `profile-addresscountry`; `profile-display-name`, `profile-birthcountry`,
  `profile-ethnicity`, `profile-avatar` and `profile-reproductive-stage` stay unmapped (reasons in FHIR-MAPPING.md).
  Build checks: the element's item type and string eventType, no `value` on a text or date element, gender codings
  exactly the item's options, one active item per element, no companion of an element.
- **Scope key format:** `ResourceType|category` for a resourceType with a category table, the bare resourceType
  otherwise. `pack.fhirScopes` gains `Patient` → `profile-address`, `profile-date-of-birth`, `profile-name`,
  `profile-sex` (locked), so `patient/Patient.rs` no longer maps to an empty grant.

### Changed: `references` codes are always a list (B2)
- `references.<system>` must be an array of non-empty strings, even for one code; the schema refuses a bare string.
  Every item was normalised (`snomed`, `loinc`, `icf`, `icd10`). A reader that compared `references.loinc` to a string
  must read a list.

### Fixed: `symptom-pain-severity` no longer cites LOINC 72514-3 (B1)
- 72514-3 is a 0 to 10 numeric pain score; the item stores five verbal levels as a ratio. Removed, with a YAML note on
  how the two relate.
- Also removed: LOINC 77564-4 (unknown to LOINC 2.83) and SNOMED 103325001 ("Patient need for", a qualifier value).
  `references` keeps SNOMED 22253000 (Pain) and 225908003 (Pain score) and LOINC 38208-5 (Pain severity - Reported).

### Added: `wellbeing-general-health`

- The 5-level self-rated health question, RAND-36 item 1 wording (public domain): "In general, would you say your
  health is:" Excellent / Very good / Good / Fair / Poor, on `ratio/proportion` at the canonical hooks, **higher is
  better** (excellent 1.0 … poor 0.0). New stream `wellbeing-general-health` under `wellbeing`. FHIR: LOINC 61577-3
  with the LL1012-5 answers; the SNOMED CT findings per answer (135816001, 135815002, 135817005, 135818000; none
  exists for "very good") as per-option `alsoMatch`, accepted on import.

### Changed: `wellbeing-self-rated-health` references

- The 0..100 slider stays HDS-only, with no FHIR mapping (B-2026-10-28-42). Its `references` are removed: 72006-0 is
  the VR-36 physical functioning T-score, 32622-6 does not exist in LOINC, 82589-3 is "Highest level of education";
  no standard code fits the scale. AGENTS.md no longer lists them.

## [3.30.0] - 2026-10-29

### Lab units, second slice: SI variations and factors (site-agents#20, #21)

The rest of what a second implementer asked for on #20 and #21, same rule as 3.21.0: the unit the item had stays
option 1 (minor), the writer stores the printed unit, factors are read-side only.

- **Two units, with a factor:** `body-blood-serum-magnesium` (mg/dL, mmol/L), `-bilirubin-total` (mg/dL, μmol/L),
  `-iron` and `-tibc` (μg/dL, μmol/L, as iron), `-zinc`, `-copper`, `-vitamin-a` (μg/dL, μmol/L, as retinol),
  `-c-peptide` (ng/mL, nmol/L), `-pth` (pg/mL, pmol/L), `body-blood-cbc-hemoglobin`, `-albumin`, `-protein-total`,
  `-globulin` (g/dL, g/L), `-crp-hs` (mg/L, mg/dL), `-ceruloplasmin` (mg/dL, mg/L).
- **Urea on `body-blood-serum-bun`** (plan 114 Q7): option "Urea mmol/L" (`concentration/mmol-l`), factor from the two
  nitrogen atoms of urea. Urea printed in mg/dL is not BUN and has no option (it would share `concentration/mg-dl`):
  `lab-result/coded-v1` under LOINC `3091-6` (BLOOD-CHEMISTRY.md § Units).
- **Third options**, appended after the two (all three pairs published, `[UCNV-FAC-9]`): total testosterone
  `concentration/ug-l` labelled ng/mL; C-peptide `concentration/pmol-l` (as UK labs print it); ceruloplasmin
  `concentration/g-l` (as European labs print it).
- `body-blood-serum-c-peptide` drops its item-level `number.display.suffix` (ng/mL is now its first option's label;
  hds-lib renders the same text).
- Sources: molar masses from PubChem formulas with IUPAC atomic weights; PTH 1-84 and C-peptide computed from their
  UniProt sequences (P01270, P01308); same-kind pairs (g/dL ↔ g/L) exact. All agree, to 0.2 %, with the factors the
  implementer used. Tests `[UCNV-VAR-4]`, `[UCNV-FAC-8..11]`.

### Documentation

- `BLOOD-CHEMISTRY.md`: `analyte.codes[]` outside LOINC uses the lab's or the writer's own code system (a URL it
  controls, else a fixed `urn:uuid:`); urea vs urea nitrogen; ng/L ≡ pg/mL.
- `CONDITION.md` § `codes[].hdsId`: how a writer that codes without datasets-service builds the code entry
  (`S:SNOMED-CT/k:<sourceKey>/C:<code>`, seed key or `IHTSDO`, never the writer's name).

## [3.29.0] - 2026-10-28

### Added: the `document` item

- **`document`** (`type: attachments`, stream `documents`, eventType `file/xds-v1`, `repeatable: any`): held back in
  3.25.0 until deployed consumers handled the `attachments` type; the definition is the one DOCUMENTS.md carried (a
  writer's overload of it keeps working). hds-lib ≥ 2.26.0 keeps it out of pickers, hds-forms-js ≥ 0.23.0 shows it as
  not editable; hds-webapp, doctor-dashboard and the account app run hds-lib 2.28.0 / hds-forms-js 0.24.0 on demo and
  prod.

### Changed: `settings/hds-webapp-diary` documentation

- `hiddenLines` holds line ids, a device's key and never the line's label (`instrument:<id>`, `healthkit:<sourceName>`,
  `connector:<id>`, `document` or `default`, followed by `#systolic` / `#diastolic` for a blood-pressure part); new documented key `pastCyclesAsRecorded` (boolean). The object
  stays open; no stored value changes.

## [3.28.0] - 2026-10-28

### The three coded lab-result items (site-agents#28)

- **Items `body-blood-coded`, `body-urine-coded` and `body-csf-coded`.** Each is `type: imported` on
  `lab-result/coded-v1`, with `repeatable: unlimited` and no references (the analyte is coded per event). They are
  published as 3.27.0 documented them, unchanged. No deployed build has real users (plan 114 Q14), so no consumer
  rollout gates them. Readers need hds-lib ≥ 2.28.0 / hds-forms-js ≥ 0.24.0. A writer's overload that restated them
  keeps loading (identical immutable fields) and can drop the restatement.
- `BLOOD-CHEMISTRY.md` § "The three items" replaces "published later". Tests `[LABC-ITM-1..3]` and `[LABC-PACK-1]`
  now check the published items.

## [3.27.0] - 2026-10-28

### Lab results: a printed limit (`hdsComparator`), coded results with no item (`lab-result/coded-v1`), item type `imported`

Plan 114 WP-D (site-agents#22, #28). The design was reviewed by Opus before release.

- **`clientData.hdsComparator`** (site-agents#22). It takes `<`, `<=`, `>`, `>=` and says that a numeric lab value
  is a printed limit (`< 1.5`), not an exact figure. Every reader must check it. It is documented in
  `BLOOD-CHEMISTRY.md` § "A censored value" (display, charts, unknown values, FHIR `valueQuantity.comparator`) and
  indexed in `PROVENANCE.md`. A limit with no figure (`< LOQ`) is a coded `valueText`.
- **EventType `lab-result/coded-v1`** (site-agents#28; id with the version suffix, plan 114 Q12): a result for an
  analyte with no item of its own, stored as printed. The object is closed:
  - `analyte` `{ label {en required}, codes[] }`. Each code is a closed FHIR Coding aligned with `file/xds-v1`, with
    an optional `hdsId`.
  - `value` + `unit` (the UCUM code, printable ASCII) + `unitText` (the unit as printed).
  - `comparator`.
  - `valueText`.
  - `valueCodes[]` (FHIR Codings of a qualitative result: SNOMED CT qualifier value, the lab's own code; with
    `valueText`).
  - `notes`.
  At least one of `value` / `valueText` is required; both together are allowed (semi-quantitative results).
  `specimen` is not a field: the stream and the LOINC System axis carry it.
- **Streams** `body-blood-coded`, `body-urine-coded`, and the new branch `body-csf` > `body-csf-coded`.
- **Item type `imported`**: an object written by an importer, never entered in a form. It is shown everywhere data is
  read and left out of pickers. Its eventType must be an object (`src/items.js`).
- **The three items `body-blood-coded`, `body-urine-coded` and `body-csf-coded` are not published yet.** Deployed
  builds before hds-lib 2.28.0 / hds-forms-js 0.24.0 would offer them in pickers and break their forms. Their
  definitions are in `BLOOD-CHEMISTRY.md` § "The three items: published later", for writers' overloads. They ship
  in a later minor, once consumers run those versions. This follows the `document` item precedent.
- `BLOOD-CHEMISTRY.md` also covers:
  - the writer rules: never an analyte an item owns, LOINC per property, stored as printed, curated codes;
  - the consent note;
  - moving a result to its item once the variation ships (`events.update` in place, with the field mapping; only
    results with no `valueText` move);
  - the writer gate: `hdsComparator` and coded results go to accounts read by deployed apps once those run
    hds-lib ≥ 2.28.0;
  - the FHIR mapping.
- Tests `[LABC-ET-1..3]` (draft-04 and draft-07), `[LABC-STR-1]`, `[LABC-ITM-1..3]`, `[LABC-PACK-1]`, and `[LABC-LOINC-1]` (no LOINC
  code asserted by two active items). `[LABC-LOINC-2]` checks the LOINC check digit. It found five codes asserted by
  plan 44 that LOINC 2.83 does not know (`32622-6`, `63800-5`, `63801-3`, `63802-1`, `77564-4`). They are frozen as
  known exceptions, pending correction.

## [3.26.0] - 2026-10-28

### Documentation: partial dates, the printed range and flag of a lab result, the import identity `sourceKey`

Conventions only: no item, stream or eventType changes. They are contracts between writers and readers, reviewed
before publishing (plan 114 WP-C).

- **New `documentation/PARTIAL-DATES.md`** (site-agents#26): a date known only to the month or the year, or
  approximately ("March 1999", "1997", "about spring 1998"). `time` = start of the period at 12:00 UTC, `duration`
  unchanged (a partial date never becomes a duration), `clientData.hdsTimePrecision` (`minute | day | month | year
  | approx`), `hdsTimeText` (the expression as written, required with `approx`), `hdsTimeZone` (IANA, with
  `minute`), `hdsEndPrecision` for a span whose end is known to another precision (the end is 12:00 UTC on the last
  day of its end period). Readers take the calendar fields in UTC. FHIR partial `dateTime` mapping. hds-lib 2.27.0
  `formatEventDate(event)` displays it.
- **`documentation/BLOOD-CHEMISTRY.md` § "The printed reference range, flag and interpretation of one result"**
  (site-agents#29): `clientData.hdsRefRange` (`lowerLimit`, `upperLimit` on the stored scale of the value, `text` as
  printed), `hdsFlag` (as printed), `hdsInterpretation` (`H | L | N | A | HH | LL`, the lab's printed flag
  normalised, never computed; unknown values read as absent), with the flag mapping and the FHIR mapping.
  `printedValue` / `printedUnit` / `conversion` are not defined (values are never converted); the alternative is a
  unit variation on the item, or `lab-result/coded` meanwhile.
- **`documentation/PROVENANCE.md`**: `clientData.sourceKey` (`<tool>:<kind>:<id>`, the identity of an imported
  record: one event per key, re-runs update in place and never restore a trashed event; find a whole import with
  the `prefix` condition of `events.get`), site-agents#33; the index lists the new keys; new keys are `hds`-prefixed.
  The bulk-import contract itself is on the agents site (`llms-full.txt` § 5f).

## [3.25.0] - 2026-10-28

### Added: medical documents, read markers for conversations

- **`documents` root ("Medical documents") and eventType `file/xds-v1`** (site-agents#23): a medical document as Pryv
  attachments, with the IHE XDS / CH:EPR DocumentEntry metadata as closed, validated content: `class`, `type`, `title`
  and `language` required (`creation` as FHIR dateTime; Codings `{ system (URI), version?, code, display? }`); `creation`, `status`, `supersedes`, `authors`, `encounterId`, `practiceSetting`,
  `facilityType`, `format`, `event`, `pages` optional. Codings are FHIR Codings; `class` and `type` take their codes
  from the CH:EPR DocumentEntry value sets. A replacement is a new event listing the old one in `supersedes`. The
  document's kind is its codes, not a stream; `documents` is a new root, so no existing grant covers it. See
  `documentation/DOCUMENTS.md`.
- **The `document` item is not published yet**: deployed apps would offer it in their pickers and fail on its item
  type. It ships once hds-lib skips `attachments` items in `getAllActive`, hds-forms-js renders them as not editable,
  and hds-webapp and doctor-dashboard run those versions on demo and prod. Its definition is in DOCUMENTS.md for a
  writer's overload meanwhile.
- **Item type `attachments`**: an item whose files are Pryv attachments; its eventType must declare
  `attachmentRequired: true`. An item type only, like `system`. Forms show it as not editable.
- **`settings/hds-webapp-read`**: where the person stopped reading each hds-webapp conversation,
  `lastRead: { <username@host lowercased, or access id>: <message time> }`, one recurring event on the
  `webapp-settings` app stream. Writers re-read and keep the later time per contact (a lost concurrent update only
  shows read messages as unread); a contact with no entry has no marker (unread unknown, not zero).
- PROVENANCE.md: event ids held in content are mirrored in `clientData.related` (content authoritative); the link
  kind is told by the two event types.
- Reviewed by a general-purpose reviewer in place of the usual Fable review (unavailable).

## [3.24.0] - 2026-10-28

### Added: cycle charting items, the coverline rule of each method, Sensiplan in the converter pack

- **`fertility-cycles-coverline`**: the basal-temperature coverline of one cycle, `temperature/c`, one event per cycle
  dated on the cycle's `fertility-cycles-start` day; `clientData.hdsBasis` `'manual'` (drawn or moved by the person)
  or `'auto'` (computed by the method's rule, written only by the writer that owns the cycle's data, such as an
  import). A reader that computes shows a `'manual'` event, else its own computation, never a stored `'auto'`; apps
  that compute never store `'auto'`. Writers are recommended to set `clientData.related.<cycleStartEventId>: true`.
  New stream under `fertility-cycles`.
- **`fertility-cycles-lh-peak-day`**: the LH peak day, beside the mucus Peak Day (below). New sibling stream under
  `fertility-cycles`.
- **`temperatureRule` on every cervical-fluid converter method** (`converters/cervical-fluid/pack-latest.json`), and
  the rule catalogue `temperatureRules` on the pack: `sympto-thermal` (STM / TCOYF), `sensiplan` (Sensiplan, and Chart
  Neo, which charts by Sensiplan's rule), `manual` (Justisse: the person draws the line), `none` for the eight methods
  with no coverline. Data only, ids from model-cervical-fluid `references/rules/coverline-rules.json`; declared in
  `converter/v0.yaml` because the method files are copies, checked complete by the build (`[CNVT-*]`).
- **Sensiplan in the cervical-fluid converter pack** (B-2026-10-26-18): `models/sensiplan/v0.json`, a byte copy of
  model-cervical-fluid `src/definitions/v0/sensiplan.json` (1.2.0), order 30, codes `t ø f S S+`. 12 methods. It was
  left out on 2026-03-19 with four other methods judged niche, for no recorded reason. Not added to the
  `fertility-tracking-method` options.

### Changed: the meaning of `fertility-cycles-peak-day`, and two labels

- **`fertility-cycles-peak-day` is the mucus Peak Day** (B-2026-10-26-19): the last day of peak-type cervical fluid in
  the method's terms. It had two meanings across writers: the Cyclefeminin import writes the mucus peak, Cycle
  Intelligence the LH peak. The data in real accounts is the import's (Cycle Intelligence runs on demo only), and "Peak
  Day" is the mucus methods' term, so the item keeps that meaning and the LH peak moves to the new
  `fertility-cycles-lh-peak-day`. Label "Peak day of fertility" → **"Peak Day"** (fr "Jour sommet"), description now
  "The last day of peak-type mucus in your cycle." (no fertility statement). Same key, stream and eventType; item
  version `v1` → `v2` (precedent: `body-vulva-cervix-position`). Events written before 3.24.0 by Cycle Intelligence
  (demo accounts only) may be LH peaks.
- **`fertility-tracking-method`**: the `billings` option is labelled **"Billings"** (en, fr), was "Billings Ovulation
  Method" (B-2026-10-28-2: no full method denomination as a label, as committed to WOOMB in July 2026). Value unchanged.

B-2026-10-28-3 (the "descriptive" cervical-fluid model differing between model-cervical-fluid and the pack) needed no
change here: model-cervical-fluid 1.2.0 was aligned on the published pack, and all 11 previously published method
files are byte-identical to it.

### Deferred: the fertility monitor reading (`fertility-monitor-lh-marquette`)

The Low / High / Peak monitor item, as Cycle Intelligence's overlay defines it, is **not** in this release. Cycle
Intelligence (and the `loic` webapp prototype's `dysnetOverload.ts`) carry the full item in an hds-lib overload, and
hds-lib's `validateOverload` refuses an overload that restates an existing item's `type`, `streamId`, `eventType` or
`options`, which makes their model load throw once the item is canonical. hds-lib 2.24.0 accepts an identical
restatement, so the item ships once Cycle Intelligence either runs hds-lib ≥ 2.24.0 with an overlay that matches the
canonical item exactly, or adds the key to its `UPSTREAM_ITEM_KEYS`. Today the overlay does not match: its option
labels are en/fr/es/it where the canonical item has en/fr (B-2026-10-28-5). The definition, its streams, tests and
documentation are kept on branch `feature/marquette-monitor-item`. `[CYC-2]` pins its absence until then.

**For consumers.**
- **Cycle Intelligence**: write the LH peak to `fertility-cycles-lh-peak-day` instead of `fertility-cycles-peak-day`, move the overlay's
  peak-day description to the new item, and relabel its existing demo events (stream change) or leave them, knowing
  they now read as mucus peaks.
- **bridge-cycles-files (Cyclefeminin) and bridge-cyclefeminin-net**: nothing to change; they already write the mucus
  Peak Day.
- **Readers** (hds-react-timeline and hds-webapp `FertilityCycleGraph`, doctor-dashboard `cycleModel`,
  hds-feminine-cycle-ui): label `fertility-cycles-peak-day` as the (mucus) Peak Day; show `fertility-cycles-lh-peak-day`
  separately if at all. doctor-dashboard's own LH-surge detection is unaffected.
- **hds-lib**: `MethodDef` gains an optional `temperatureRule` and the converter pack an optional `temperatureRules`;
  the coverline computation (`temperatureShift`) reads the rule from there, never from a method-name table, shows a
  `'manual'` coverline event over its own, and ignores a stored `'auto'`.
- **Apps showing the method list** (Settings, method choosers): Sensiplan now appears among the converter methods.
- **hds-forms-js / pickers**: two new active items appear (`fertility-cycles-coverline`,
  `fertility-cycles-lh-peak-day`). Apps with fixed stream permissions that want them must request the new streams; a
  permission on `fertility-cycles` already covers both.

Minor release: additions only, plus label and description changes on existing items (semver rule in `AGENTS.md`).

Tests `[CYC-*]` (items, streams, contents under draft-07 and draft-04, the Billings label, the deferred monitor item), `[CNVC5]`, `[CNVC6]`,
`[CNVC9]` to `[CNVC11]`, `[CNVT-*]`, `[CNVM13]`.

## [3.23.0] - 2026-10-28

### Added: vital signs, daily activity totals, medication regimen frequency (site-agents#25, #30, #31, #32)

- **Vital signs (#30):** `body-heart-rate` (`frequency/bpm`), `body-oxygen-saturation` (`ratio/proportion`, shown
  as %) on two new streams under `body`, and `body-temperature` (`temperature/c`) on the existing
  `body-temperature` stream, which had no item (the basal fertility reading stays `body-temperature-basal`; the
  pairs differ, so both resolve). SNOMED 364075005, 431314004, 386725007; LOINC 8867-4, 2708-6 + 59408-5,
  8310-5. **Consent:** stream permissions are recursive, so an app requesting `body-temperature` also receives
  the basal fertility readings (`body-temperature-basal`, `-disturbance`); consent screens that name the item
  should say so. The reverse is unaffected.
- **Daily activity totals (#25):** `activity-steps` (`count/steps`), `activity-distance-walking-running`
  (`length/m`), `activity-duration-active` (`time/s`), on three new streams under `activity`: one event per day,
  a period from local midnight, `duration` mandatory, `repeatable: P1D`. Named walking-*running* because that is
  what devices export (HealthKit `distanceWalkingRunning`). LOINC 41950-7, 41953-1; none for active time.
  `documentation/PHYSICAL-ACTIVITY.md` § Daily totals.
- **Medication regimen (#31):** `intake` in `medication/basic` and `medication/coded-v1` gains `frequency`
  (`{times, period, periodUnit}`), `asNeeded` and `note`, copied from `medication/prescription-v1` `posology` so an
  intake and a prescription carry a regimen the same way (FHIR `Dosage.timing.repeat`, `asNeeded`, `text`). The
  `medication-intake-basic` form gains the three fields. The issue's own spelling (`frequency.frequency`, a
  nested `asNeeded`, `text`) is not used: the published `posology` spelling covers the same need.
- **Regimen duration (#32):** `duration.maxSeconds` 10 → 50 years on `treatment-basic`, `treatment-coded`,
  `medication-intake-basic`, `medication-intake-coded`. It was always a UI hint (hds-forms-js), never validated by
  the cores, so API writers were not capped; ongoing use is still `duration: null`. Fertility caps unchanged.

### Changed: LOINC codes are asserted once verified

`BLOOD-CHEMISTRY.md` § Codes: LOINC codes now ship in `references.loinc` when verified as `ACTIVE` with a matching
Long Common Name against the official release on tx.fhir.org (`$lookup`, LOINC 2.83); previously they were not
asserted. Applies to every domain.

Tests `[ITMC1b]`, `[ITMV-1]` to `[ITMV-4]`; `[ITMC1]` lists the new intake fields.

## [3.22.0] - 2026-10-27

### Added: a conversion factor for fasting glucose (site-agents#21)

`body-blood-serum-glucose-fasting`, which already offered mg/dL and mmol/L, now publishes the factor between them:
`concentration/mg-dl` → `concentration/mmol-l` × **0.05551** (molar mass of glucose, C6H12O6, 180.16 g/mol, PubChem
CID 5793). Same derivation and direction as the 3.21.0 factors (conventional → SI, 4 significant figures); the
reverse is `1 / 0.05551` ≈ 18.01 (textbook 18.016, from 180.156). It is the one item where a value printed in mmol/L met a reference range written
in mg/dL with no published factor, so readers had to treat the pair as not convertible (requested by PRH).

## [3.21.0] - 2026-10-27

### Added: lab units, first slice — SI units as variations, and conversion factors (site-agents#20, #21)

Lab values stay stored as the lab prints them (`documentation/BLOOD-CHEMISTRY.md` § Units). An analyte that labs
print in two units now offers both as `variations.eventType` options, as `body-blood-serum-glucose-fasting` already
did; the factors between them are published on the item for read-side comparison only.

- **New eventType `concentration/pmol-l`** (pmol/L), HDS-owned: pryv's dictionary has no picomolar type, and it is a
  decade apart from `nmol-l`, so it is not an equivalent twin (`[UCNV-ET-*]`).
- **25 items gain a second unit**, the unit they had staying first, with the eventType tokens of site-agents#20:
  - `concentration/mmol-l`: calcium, cholesterol total, HDL, LDL, triglycerides;
  - `concentration/umol-l`: creatinine, DHEA-S;
  - `concentration/nmol-l`: cortisol, testosterone total, androstenedione, 17-OH progesterone, total T3, reverse T3,
    progesterone, vitamin D 25-OH, folate;
  - `concentration/pmol-l`: estradiol, free testosterone, free T3, free T4, vitamin D 1,25-(OH)2, vitamin B12, AMH,
    fasting insulin;
  - `concentration/uiu-ml` (printed mIU/L): prolactin.
- **New item field `unitConversions`** (`factors[]` with `from`, `to`, `factor`, optional `molarMass`, `source`;
  `notConvertible[]` with `from`, `to`, `reason`). Keyed by eventType id; one entry per pair, the reverse is
  `1 / factor`. 22 items carry a factor derived from the analyte's molar mass (PubChem CID, IUPAC atomic weights).
  Insulin µIU/mL ↔ pmol/L and prolactin ng/mL ↔ mIU/L are marked `notConvertible` (assay- or calibrator-dependent).
  AMH has no factor yet (no citable primary source recorded for the 7.14 convention). The loader checks both ends
  are eventTypes of the item, the factor is above 0 and a pair is declared once (`[UCNV-REJ-*]`). The field is in
  `pack.json` and `items.json` as published, for readers that do not use hds-lib; how to read it is in
  `BLOOD-CHEMISTRY.md` § Unit conversions.
- AMH, progesterone, prolactin, vitamin D 25-OH and folate drop their item-level `number.display.suffix` ("ng/mL"):
  renderers apply it whatever the unit, so it would label a pmol/L or nmol/L value "ng/mL". The `ug-l` option label
  now reads **ng/mL**, so hds-forms-js shows the same text as before (`[UCNV-VAR-3]`).

**For consumers.** These 25 items no longer carry a top-level `eventType`; read `variations.eventType.options` (or
hds-lib's `eventTypes`). hds-lib's `eventTemplate()` now requires an explicit `eventType` for them, as it already
did for glucose. Existing events keep resolving: the unit they were written in is still the item's first option.
The first-option default keeps every reader that picks a unit for the person on the conventional unit. This is a
minor release: the unit each item had stays option 1 (rule in `AGENTS.md`, semver).

**Display consequence.** hds-lib 2.20 `eventToShortText` prints `number.display.suffix` when an item has one, else
the eventType symbol. With the "ng/mL" suffix moved to the option label:

- AMH, progesterone, prolactin, vitamin D 25-OH and folate events on `concentration/ug-l` now render **"µg/L"**
  there (numerically identical to ng/mL, so the value is right, only the notation changes);
- prolactin events on `concentration/uiu-ml` render **"μIU/mL"**, not "mIU/L" (also numerically identical);
- hds-forms-js `NumberInput` keeps showing **"ng/mL"**, which it takes from the option label.

Follow-up in hds-lib: `eventToShortText` prefers the label of the variation option matching the event's type, and
`unitConversions` joins `ITEM_IMMUTABLE_FIELDS` in `HDSModel-Overload.ts`, so an app overload cannot rewrite a
factor.

**Next** (rest of site-agents#20/#21, not in this release): magnesium (mmol/L), bilirubin (µmol/L), iron, TIBC,
vitamin A, zinc, copper (µmol/L), C-peptide (nmol/L), hemoglobin, albumin, total protein, globulin (g/L), hs-CRP
(mg/dL), ceruloplasmin (mg/L), with their factors; a factor for fasting glucose (already two units); AMH's factor
once sourced. Censored values ("<1.5", site-agents#22) are a separate change.

## [3.20.0] - 2026-10-27

All additive: no item key, stream, option or `eventType` is removed or renamed. Consumers that ignore the new
keys are unaffected; the only visible change for an existing reader is the unit text of cell counts and of
the kilogram option label.

### Added: `settings/hds-webapp-diary` eventType

The hds-webapp Diary's layout and display state (card order, visibility, collapsed cards, custom chart, cycle
card tiles and chart rows, tips and lessons seen, set-up answers, daily logging kinds) as one recurring event
on the existing `webapp-settings` app stream, next to `settings/hds-react-timeline`, so it follows the person
across devices instead of living in `localStorage`. Same contract as the timeline type: the shape is owned by
hds-webapp, the 20 known keys are documented (including an optional `v`, the version of the shape), nothing
is `required` and other keys are allowed. It holds no health data: `goals` and `dailyKinds` hold Diary feature
or card ids and item keys only, the fertility intention stays on `fertility-ttc-tta`, and `methodLater` is a UI
deferral, not the charting method. `appStreams.yaml`'s `webapp-settings` description names both settings types (its single
`eventType` field is unchanged). Tests `[DSET-SET-1]`, `[DSET-SET-2]`.

### Changed: unit text — cell counts as lab reports print them, `kg` (B-2026-10-26-15)

- `extras.symbol` of `concentration/megacount-ml` is now **`G/L`** (was `M#/mL`) and of
  `concentration/gigacount-ml` **`T/L`** (was `G#/mL`): the same stored number (10⁶/mL = 10⁹/L,
  10⁹/mL = 10¹²/L), in the notation blood counts are printed in. Readers that print the eventType symbol
  (hds-lib `eventToShortText`, hds-forms-js) now show "5.2 G/L" for white cells and "4.5 T/L" for red cells.
- `body-semen-concentration` (also on `megacount-ml`) gains `number.display.suffix` **`10⁶/mL`**, the
  notation of semen analysis, so it does not read as a blood count where the item's display block is honoured.
  hds-forms-js `NumberInput` honours it. **hds-lib `eventToShortText` does not yet:** its `formatNumber` ignores
  `number.display` for `type: number` items and prints the eventType symbol, so until hds-lib changes, semen
  concentration reads "15 G/L" there (today "15 M#/mL"). Follow-up in hds-lib: `formatNumber` honours
  `number.display.suffix` (and `multiplier`), which also fixes the items stored on `concentration/ug-l` that
  display ng/mL.
- `body-weight`'s `mass/kg` unit option label is **`kg`** (was `Kg`), in both languages. The legacy mirror's
  `mass/kg` symbol is still `Kg`: it is pryv's (`pryv/data-types`) and can only be fixed upstream.
- Tests `[DSET-SYM-1]` to `[DSET-SYM-3]`. `AGENTS.md` states that a display symbol follows the reporting
  notation. README and `AGENTS.md` counts refreshed (298 items, 233 active; 17 roots, 284 streams; 73 HDS and
  358 legacy eventTypes).

### Added: a display `color` per valence stop of the mood converter

The five valence stops of `converters/mood` (0 / 0.25 / 0.5 / 0.75 / 1) carry an optional `color`: `#c62828`,
`#ef4444`, `#3b82f6`, `#16a34a`, `#15803d` (red for unpleasant, blue for neutral, green for pleasant). Each has
at least 3:1 contrast against white and against `#121212`, so one value serves both themes (`[CNVM12]`).
Display only: never the only carrier of meaning, and not a clinical rating. Rules in `documentation/MOOD.md`.
hds-lib's `_raw` method copies only `value` and `label` from a stop, so it is unaffected.

### Documentation: provenance on events, and the scope-change note on `consent/scope-update-cmc`

- New `documentation/PROVENANCE.md`: the index of HDS `clientData` keys, and the definition of two of them.
  **`clientData.hdsInstrument { id, name, brand?, model? }`**, the instrument a measure was taken with
  (mapped to FHIR `Observation.device` / `Device.manufacturer`, `modelNumber`, `deviceName`, and to HealthKit
  `HKDevice`). **`clientData.related.<eventId>: true`**, a link from a derived event to its source (a value
  read from a document, an answer to its request), generalised from `QUESTIONNAIRE.md` (FHIR
  `Observation.derivedFrom`). `hdsInstrument.id` is opaque, `[a-zA-Z0-9_-]`, at most 64 characters. Linked
  from `AGENTS.md`, `DESIGN-NOTES.md` and the README.
- `documentation/CUSTOM-FIELDS-AND-SYSTEM.md`: the `content.hds` block on `consent/scope-update-cmc`
  (`removed`, `added`, `asked`, `message`), which says what a person stopped or shared again, or what a declined
  request asked for, and carries the notice to the connection. A convention only: the mirrored schema is not
  changed; the permissions stay authoritative. `@pryv/cmc` `acceptScopeUpdate` / `refuseScopeUpdate` write a
  fixed content, so the block needs a helper (hds-lib) that writes the event itself; on a refusal the person's
  words stay in pryv's `reason`, not repeated in `hds.message`. A prototype's top-level keys (demo events
  before 2026-10-26) may be read as a fallback until the next minor release. `[ETLM-CMC-4]` checks that pryv's schema still accepts it under
  both validator flavours.

## [3.19.0] - 2026-10-26

### Changed: `eventTypes-legacy.json` mirror refreshed to pryv/data-types 1.3.2

Upstream commit `3190851ea5` (2026-10-20, "consent/revoke-cmc description … version 1.3.2"), fetched 2026-10-26 and
byte-verified against `https://pryv.github.io/event-types/flat.json`, `api.pryv.com/event-types/flat.json` (after its
redirect) and the commit itself. Byte-faithful copy. 356 → 358 types: **added** `consent/member-access-cmc` and
`consent/member-revoke-cmc` (group membership, platform-written; HDS writes neither). **Changed**, optional
properties and descriptions only: `consent/accept-cmc` (`acceptEventId`), `consent/request-cmc` (`membership` on a
permission entry), `consent/revoke-cmc` (server-written `acceptEventId`, `revokedAt`, `superseded`),
`consent/invalidate-link-cmc` (description: single-use invites can be withdrawn, server 2.0.0-rc.56). Nothing removed,
no `required` changed, no CMC type declares `additionalProperties`; `extras` / `classes` / `sets` unchanged. No
`$ref`, no key shared with `eventTypes-hds.json`. The cores already validate against this dictionary.

**Draft-07 caveat:** `consent/member-access-cmc` spells `expireAfter > 0` the draft-04 way (`"minimum": 0,
"exclusiveMinimum": true`), the dictionary's only such construct. The cores (ajv-draft-04) compile it; plain ajv 8
refuses the schema, so a consumer compiling every type under draft-07 throws on this one. The mirror cannot be
edited, so `[ETLM-AJV-1]` now pins it by its exact ajv message and `[ETLM-AJV-1b]` fails once upstream changes it.
`[ETLM-CMC-2]` now refuses any `*-cmc` key in `eventTypes-hds.json`, not only the ten HDS writes. Fable-reviewed.

## [3.18.1] - 2026-10-15

### Changed: cycle boundary items are `v1`; `clientData.hdsBasis` convention

`fertility-cycles-ovulation`, `fertility-cycles-period-end` and `fertility-cycles-fertile-window` move from
`version: temporary` to `v1` (no key, stream or eventType change: all three are written by bridge-mira and read by the
doctor-dashboard). Their devNotes, and `fertility-cycles-start`'s, now say how to write and read them: the period runs
from the start day through the period-end day inclusive, the fertile window from `time` to `time + duration`
inclusive by calendar day (Mira's 7-day window is the 6-day maximum duration), one ovulation event per cycle, and a
source that distinguishes predictions records `clientData.hdsBasis: 'predicted' | 'confirmed'` (absent = not
stated). `documentation/MENSTRUAL-CYCLE.md` states the convention and the phase derivation rules implemented by
hds-lib `cyclePhaseAt`. Fable-reviewed.

### Documentation: cycle day and cycle phase stay derived (B-2026-10-14-6)

`documentation/MENSTRUAL-CYCLE.md` records why there is no cycle-day or cycle-phase item: both derive from the
`fertility-cycles-*` items (cycle day in the patient's calendar days, phase from the boundary items with an explicit
confirmed / predicted / unknown basis), and a source's phase label, such as Mira's `current_phase`, stays in its raw
events. No definition change, nothing to publish.

## [3.18.0] - 2026-10-12

### Added: `version` on the published pack (B-2026-10-05-12 item 2)

`pack.json` and `version.json` now carry `version`, `package.json`'s semver, next to `publicationDate`. Consumers can
pin or compare the model they read (until now only a publication timestamp and, in `version.json`, a commit).
`scripts/deploy.sh` now refuses to publish when the build inputs (`definitions/`, `src/`, `package.json`,
`package-lock.json`) changed after the commit that last changed `package.json`'s version, and, after the build, when
the new version is lower than the live pack's or equal to it with different content. Versions before 3.18.0 are not
reliable pins: `852a5d0` changed the definitions after 3.16.0 without a bump and was deployed (gh-pages `2e0f69b`), so
3.16.0 was published with two contents; it would now be refused. Semver policy stated in README and `AGENTS.md`.
Additive: consumers read named keys only. Tests `[PVER-1]`, `[PVER-2]`. Fable-reviewed.

## [3.17.0] - 2026-10-09

### Changed: `eventTypes-legacy.json` mirror refreshed to pryv/data-types 1.2.1

Upstream commit `40a61450` (2026-10-08, "verification/email and email/string descriptions … version 1.2.1"), fetched
2026-10-09 from `https://pryv.github.io/event-types/flat.json` (`api.pryv.com/event-types/flat.json` now 301-redirects
there, so the two published URLs serve one file). Byte-faithful copy. 354 → 356 types: **added** `email/string` (the
account email address) and `verification/email` (read-only, server-derived proof state of the account email:
`verified`, `method`, `verifiedAt`; open-pryv.io rc.44 returns it with `:system:email`); nothing removed or changed;
`extras` / `sets` unchanged; `classes` gains `email` and `verification` (66 → 68; classes are not part of the published
pack). No `$ref`, no key shared with `eventTypes-hds.json`. 171 tests pass. Fable-reviewed (approved).

## [3.16.0] - 2026-10-08

### Added: `consents` root, `consent-record` item, `consent/record-v1` eventType (plan 91)

The account-level consent record lives in the user's own account: one append-only event per act
(`given`, `acknowledged`, `lapsed`; `withdrawn` is in the enum but reserved: withdrawing the health-data
consent is account deletion and writes nothing) on one version of one legal document (`terms`,
`privacy`, `health-processing`, `us-chd-privacy`, `us-chd-consent`). `consent-record` is a `system`
item on a new `consents` root that no app requests; the account app writes it with the personal
token. Closed eventType in the draft-04 subset, no free text; like every HDS type the schema is
advisory (the cores accept any content for it). See `documentation/CONSENTS.md`.

### Fixed

- `SYNC-STATUS.md` said the cores validate the `sync-status/connector-v1` enum; they validate no HDS
  type. Reworded.

## [3.15.0] - 2026-10-07

### Changed: `item.json` declares `references` and `referenceRange`

166 items carry `references` and 8 carry `referenceRange`, but the published item schema never
declared either. Both are now declared with the shape the items use: `references` maps a code system
(`snomed`, `loinc`, `icf`, `icd10`, …) to one code or a list of codes; `referenceRange` is `null` or
`{ source, lowerLimit, upperLimit, units, population }`. Every item in the pack already matches; the
only `pack.json` change in this release is the `fertility-cycles-period-end` label below.

### Fixed

- The loader refuses an item with an unknown top-level property (a misspelt key used to pass
  silently), and a schema error names the item and reads as text instead of `[object Object]`.
- `fertility-cycles-period-end` label: "End of period." → "End of period".
- README item example: it mixed `eventType` with `variations` and had no `version`, so the loader
  rejected it. A test now runs it through the schema. `AGENTS.md`: `inputs.yaml` is a draft, not
  loaded by the build.
- Dev dependencies: mocha 10 → 12 (drops chokidar 3 and its vulnerable `braces`), `brace-expansion`
  patched in range (Dependabot). `npm audit`: 0.

## [3.14.0] - 2026-10-07

### Changed: `eventTypes-legacy.json` mirrors Pryv's dictionary 1.1.3

Source: `pryv/data-types` `dist/flat.json` at commit **`5ecdc6c`** (merge of `a8167e8`), fetched
**2026-10-07**, byte-verified against both `https://pryv.github.io/event-types/flat.json` and
`https://api.pryv.com/event-types/flat.json`. **Additive, no migration:** 0 types added, 0 removed,
`extras` unchanged; four CMC types gain optional properties.

- `consent/request-cmc`, `consent/scope-request-cmc`, `consent/scope-update-cmc`: permission entries
  accept an optional boolean `optIn` (the consent UI opens the entry unselected; display-only, not to
  be combined with `mandatory`).
- `consent/accept-cmc`: new optional `features` (`chat`, `systemMessaging`: boolean or null), the
  relationship's channels as the platform reads them; `extra` is now described as deprecated and
  ignored by the platform (still accepted, so stored events stay valid).

The cores load their dictionary from the same URL (`service.eventTypes`); this brings the mirror
back in step with it.

### Documentation

- `SYNC-STATUS.md` rule 1: `contribute` on its leaf is the level a connector needs (events only, no
  stream management); `manage` also works. Plain-access connectors (bridge-tempdrop) request
  `contribute` in their catalogue `permissions`; CMC connectors keep `manage` for now.

## [3.13.0] - 2026-10-02

### Added: a connector's status, readable from the user's own account (site-agents#19)

An app the user authorised (first: Cycle Intelligence) needs to show whether a connected service
such as Mira is working — connected, needs reconnecting, last synced when — and it must read that
from the user's account with an ordinary permission, not by calling the bridge. Until now the only
status a bridge wrote was its resume watermark, on the bridge's **own** account, where no app can see
it.

- **New root stream `sync-status`** ("Connected services"), with one `role: context` leaf per
  catalogue connector: `sync-status-mira`, `-tempdrop`, `-femm`, `-ryb`, `-cyclefeminin`,
  `-healthkit`. Leaf names stand alone ("Mira connection status") because a consent screen shows the
  leaf without its parent.
- **New item `sync-status`** on that root, eventType `sync-status/connector-v1`, `repeatable: once`.
  A connector places its single event on its own leaf (D3 context, as `treatment-fertility` does)
  and updates it in place.
- **New eventType `sync-status/connector-v1`**: a closed object with `status`
  (`active` / `needs-reauth` / `error` / `disconnected`), `connectedAt`, `lastRunAt`, `lastSuccessAt`,
  `syncedUntil` and `lastError { class, code?, at }`, times in Unix seconds. `lastError.code` is
  constrained to a short operator code, so a writer cannot pass a partner's error message through. No
  `if`/`then`: the cores compile with `ajv-draft-04`.

**Privacy rule: apps request read on the leaf, never on the item or the root.** Read on
`sync-status` is inherited by every leaf and would tell an app every service the user has connected.
Requesting the one leaf it supports shows it that connector and nothing else.

`documentation/SYNC-STATUS.md` documents the tree, the status semantics, the rules (unknown status
renders as unknown; one event per leaf, latest wins) and how this differs from the two writer-private
watermarks. The `sync` app-stream comment and the `sync-status/bridge` description now say so too: a
bridge's resume watermark stays on the bridge account, and only its user-visible status goes to
`sync-status`.

### ⚠ Consumer-facing: a new item `type` value, `system`

`sync-status` is the first item that is **not user input**. It carries `type: system`, a new value in
the item `type` enum, and the loader requires a `system` item's eventType to be an object. `system` is
an item type only, never a composite field type.

**Every consumer that lists, picks, renders or maps items must skip `type: system`.** A consumer that
switches on `type` and throws on an unknown value will break on this pack; one that renders it would
show raw status JSON in a form or diary. The item stays fully resolvable (`forKey`, `forEvent`) and
requestable. hds-lib exposes `HDSItemDef.isSystem` and drops system items from `getAllActive()`, which
hides it from most pickers at once. **Deploy these before the pack is deployed** (consumers load the pack at runtime, so deploying it
flips every live app at once): **hds-lib** (then its consumers rebuilt on it), **hds-webapp** (diary),
**hds-forms-js** (form spec and field renderer), **doctor-dashboard**, **bridge-redcap** (field mapping)
and **app-web-user-account** (consent row label).

Counts: 297 items (232 active), 16 roots and 283 streams, 71 HDS eventTypes.

## [3.12.0] - 2026-09-23

### Added: `select` works over any numeric eventType, not just the `ratio/*` pair

The loader had branches for a `select` on a **string** eventType, on `ratio/generic` and on
`ratio/proportion` — and nothing else. Any other numeric eventType fell through to the catch-all
throw, so the only way to offer named numeric answers was a bare `type: number` box.

`checkItemVsEvenType` now carries a generic branch: option values must be numbers, and each is checked
against the eventType's own `minimum` / `maximum`. The two `ratio/*` branches are unchanged and still
take precedence — they carry rules this one does not (the derived denominator, the non-negative
numerator). `[NSEL-9]` and the existing `[RGEN-REJ]` tests guard against them being shadowed:
`[NSEL-9]` covers `ratio/proportion`, while `ratio/generic` is covered by `[RGEN-REJ]`, since the
generic branch would reject its object-typed eventType outright.

### Fixed: the two home-test items are no longer bare number boxes

`fertility-test-opk` and `fertility-test-pregnancy` are `test-result/scale` items on a -1 / 0 / 1
scale. That eventType publishes **no labels**, and 3.11.0 correctly moved the scale description out of
the item `description` under §6b — which left nothing user-facing saying what to type. Both are now
`type: select` with Negative / Indeterminate / Positive. `BUGS.md` `B-2026-09-23-3`.

**This is not a storage-identity change.** Both keep the same `streamId:eventType` pair, so every
stored event still resolves to the same item and nothing needs migrating.

**One thing to know before rendering:** `test-result/scale` admits the whole -1..1 continuum, and the
three options are the *human-entry* surface. A device bridge does write intermediate values — the
hds-webapp HealthKit bridge maps an "estrogen surge" to `0.5` on `fertility-test-opk` — and such a
value matches no option.

A controlled `<select>` whose value matches nothing renders **blank**, and under native form validation
a `required` field then forces the user to overwrite the reading to submit. **`hds-forms-js` 0.19.0
handles this**, showing an unmatched stored value as an extra read-back option; it ships alongside this
release and consumers should take both together. A renderer that does not do this will lose those
readings on the next edit.

## [3.11.0] - 2026-09-23

### Coherence pass — descriptions, localisation, domain docs and stale counts

No stream, item key or eventType changed. This release is entirely about the **published text** of the
model and the documentation around it, closing six findings from the plan 100 coherence review (F2, F5,
F6, F7, F8, F9).

**F5 — `description` is one short user-facing sentence again (22 items).** `AGENTS.md` §6b has always
said so, and 22 active descriptions broke it, the worst at 75 words and six sentences. Every one is
rewritten, and the maintainer knowledge that was living in them moved to `devNotes`, the field that
exists for it — **`devNotes` goes from 13 items to 39**. Several descriptions leaked storage detail
outright, including `body-semen-morphology-normal`, whose old text is the verbatim ❌ example
`AGENTS.md` uses to teach the rule and which had shipped live regardless.

Where a detail is something the **user must act on**, it stayed in the description rather than moving:
`fertility-cycles-start` still says "full bleeding (not just spotting)", because that is the judgement
the person makes on day one.

**F6 — localisation is complete.** French descriptions were missing on 39 active items, four option sets
were plain English scalar labels rather than `{ en, fr }` objects, and the `variations.eventType` unit
pickers on `body-weight`, `body-height` and `profile-avatar` were English-only. Active-item coverage is
now **100% on labels, descriptions, options and unit variations**. Several English strings were fragments
or ungrammatical ("Number of children at this date", "When a women is considered a fertile", two
malformed `fertility-ttc-tta` options) and were repaired while being localised.

**F9 — every active domain now has a `documentation/<DOMAIN>.md`.** Five were missing:

- `PROFILE.md` — durable identity facts; why `profile-name` and `profile-surname` legitimately share a
  stream, and why `profile-avatar` has no item-level `eventType`.
- `CONDITION.md` — the four-way split between `condition` / `finding` / `procedure` / `treatment`, and
  the open question of a status field.
- `FINDING.md` — records that **the `finding` root's scope is undecided** rather than inventing one, with
  the concepts that sit uncomfortably and a rule not to add items on the strength of the word alone.
- `NUTRITION.md` — the `nutrition` (state) vs `lifestyle-diet` (choice) boundary, and why
  `nutrition-appetite`'s 0.25 / 0.50 / 0.75 placement does not transfer to quantity or frequency scales.
- `FAMILY.md` — why a children count is not derivable from `fertility-delivery` in either direction.

**F8 — the documentation counts were wrong by ~3x and are now measured.** `README.md` claimed 92 items
and 12 streams against 296 and 276; `AGENTS.md` claimed ~73 items, ~36 streams and ~66 HDS eventTypes.
Both now carry the real numbers, split active / total, with the per-file item table rebuilt — it was
missing four files entirely (`condition`, `finding`, `lifestyle`, `symptom-domains`).

**F7 — encoding-reference coverage 66% → 70%**, adding SNOMED CT to 11 items where an active,
semantically correct concept exists. Not further: the obvious concepts for sperm vitality, progressive
motility and most exercise types are either **inactive** in the current International release or have no
concept at all. Notable trap found and avoided: both `16386004` "Dry skin" and `416247002` "C/O: dry
skin" are inactive, so `body-skin-dry` references `52475004` Xeroderma.

**F2 — `relativeTo` is documented as overloaded.** It is a *number* (the ratio denominator) in
`ratio/generic` content and a *string* (an anchor item key) in `reminder.relativeTo`. Renaming either is
breaking, so `AGENTS.md` now carries the disambiguation table and tells you to grep for
`ratioRelativeTo` instead.

### Corrections caught in review, worth knowing

- `fertility-cycles-fertile-window` carries a **mandatory duration** capped at six days: the event *is*
  the window, not a day within it. Its description said the latter and now says the former.
- `fertility-sexual-activity`'s `fertile` option contrasts with `condom` / `withdrawal` / `protected`, so
  it means *complete unprotected intercourse*, not *intercourse during the fertile window*. Both labels
  now say so, and the item description no longer implies that protected intercourse should not be
  recorded.

## [3.10.0] - 2026-09-23

### Added: the `lifestyle` domain — tobacco, alcohol and diet

The model had no coverage of tobacco, alcohol or diet; the only lifestyle-adjacent item was
`nutrition-appetite`. (Other health-related behaviours were already covered — `activity-*` for physical
activity, `fertility-sexual-activity` — this fills the three that were missing.) This adds a top-level `lifestyle` stream with 8 items across three subdomains,
documented in [`documentation/LIFESTYLE.md`](documentation/LIFESTYLE.md).

**Streams** — `lifestyle` → `lifestyle-tobacco` (Tobacco and nicotine) / `lifestyle-alcohol` /
`lifestyle-diet`, each with one leaf stream per item. Leaf streams are what D3 walk-up and
authorizations grant on, so a study can request drinking frequency without heavy-episode frequency.

**Items**

| item | eventType |
|---|---|
| `lifestyle-tobacco-smoking` | `lifestyle/use-status-v1` |
| `lifestyle-tobacco-ecigarette` | `lifestyle/use-status-v1` |
| `lifestyle-tobacco-smokeless` | `lifestyle/use-status-v1` |
| `lifestyle-alcohol-frequency` | `lifestyle/frequency-band-v1` |
| `lifestyle-alcohol-typical-quantity` | `mass/g` (legacy) |
| `lifestyle-alcohol-binge-frequency` | `lifestyle/frequency-band-v1` |
| `lifestyle-diet-pattern` | `lifestyle/diet-pattern-v1` |
| `lifestyle-diet-restriction` | `lifestyle/diet-restriction-v1` |

**Four new eventTypes**, not one per item:

- `lifestyle/use-status-v1` — `never` / `former` / `current`, shared by all three tobacco items. A coded
  status, which is the shape SNOMED and FHIR use for smoking status, not a severity ratio.
- `lifestyle/frequency-band-v1` — the union of nine coded frequency bands. AUDIT-C Q1 and Q3 each select
  their own five; the loader validates that item options are *in* the enum without requiring them to
  cover it, so the subset is an item-level constraint rather than a second type. Future habitual-frequency
  items land here too.
- `lifestyle/diet-pattern-v1`, `lifestyle/diet-restriction-v1` — the latter an array, a complete dated
  snapshot per event, same convention as `fertility/tracking-method-v1`.

**Alcohol quantity is stored in grams of ethanol on the legacy `mass/g`.** A standard drink is 8 g in the
UK, 10 g in Australia and France, 14 g in the US, so a stored drink count is not comparable across
cohorts. A new lifestyle-scoped grams type would be numerically identical to `mass/g`, which is the
equivalent-twin hazard `AGENTS.md` forbids. `mass/g` declares no minimum of its own, so the item declares
`min: 0`; note that `hds-forms-js` does not yet enforce a published `min`.

**Not in v1, deliberately:** tobacco quantity (does not generalise across the three tobacco items;
pack-years is derived), dietary intake frequency (that is a food-frequency questionnaire, which belongs in
a form template), and unknown / declined answers (those live on `questionnaire/answer-v1`).

All SNOMED codes were verified active against a SNOMED CT International release via `reference/snomed-db`;
several obvious candidates turned out inactive and are listed in the domain doc so they are not retried.

## [3.9.0] - 2026-09-22

### Added: the model now owns the `ratio/generic` denominator

`ratio/generic` is a legacy Pryv type whose schema is an object with two required properties,
`{ value, relativeTo }`. An item that declares it with `type: select` lists scalar `options[].value`
entries, so those are **numerators**: what a consumer stores is
`{ value: <chosen option>, relativeTo: <denominator> }`.

The denominator is `max(option values)`. Until now that rule lived **only in `hds-forms-js`**
(`src/schema/eventData.ts`), which derives it generically. data-model owns the option list the rule is
derived from, but neither stated nor validated it, so every other consumer either re-derived it or
hardcoded a constant.

**Items now publish `ratioRelativeTo`.** Read it; do not re-derive it and do not hardcode it.

```js
const itemDef = model.itemsDefs.forKey('fertility-ttc-tta');
content = { value: chosen, relativeTo: itemDef.data.ratioRelativeTo };   // 10
```

**Why it needed fixing even though nothing was broken.** Every hardcoded constant in the wild matched
the derived value (`2` for the three deprecated `body-vulva-*` items, `10` for `fertility-ttc-tta`), so
the convention was being followed. The hazard is divergence on the next edit: add one option and a
consumer that derives starts writing the new maximum while one that hardcodes keeps writing the old, so
**the same item carries two different denominators** and `value / relativeTo` stops being comparable
across writers, with nothing erroring. Plan 100, finding F1.

**Derived, never authored.** `addItem` throws if an item declares `ratioRelativeTo`, so the option list
stays the single source of truth and the two cannot disagree. The field is computed after the item has
been validated against its eventType, so it only ever exists on a scale already known to be non-empty,
numeric, non-negative and topped by a positive value. It is declared in the published
`json-schemas/item.json`, which describes the items in `pack.json`.

### Changed: stricter validation for `ratio/generic` select items

A `ratio/generic` select must now declare at least one option, and no option value may be negative, and
the largest must be finite and `> 0`. A zero or absent maximum would make every stored ratio undefined.
The existing corpus passes unchanged.

### Documentation

`AGENTS.md` gains a section on the object contract, the denominator rule, and the one limit the rule
implies: the scale's top anchor must itself be a selectable option, so a 0..10 scale offering only
`0, 2, 4, 6, 8` is not expressible as a `ratio/generic` select. It also states the default: prefer
`ratio/proportion` for anything new, since it stores a plain number and carries the hook-placement rule.

Reviewed by a Fable subagent per the data-model directive: approved, with its two required changes
applied before commit (refuse an authored `ratioRelativeTo` rather than silently overwriting it, and
declare the field in the published item schema), plus its optional tidiness (derive after validation
rather than before, and guard against a non-finite maximum).

## [3.8.0] - 2026-09-18

### Deprecated: `body-vulva-wetness-wiping`

Superseded by `body-vulva-mucus-inspect`. Existing events stay readable and keep validating; the item
is simply no longer offered for creating new ones.

**Why.** Plan 48 deprecated the two items that duplicate a dimension of the 9D cervical-fluid
converter, `body-vulva-mucus-stretch` (`stretchability`) and `body-vulva-wetness-feeling`
(`sensation`), and removed `bridge-chartneo`'s standalone `TestID` write at the same time. It left
`body-vulva-wetness-wiping` active with no recorded reason, and left the bridge writing both wetness
items. Plan 16 had deliberately kept those per-field converters, so plan 48 half-unwound an earlier
decision rather than simply overlooking this one. Found by the plan 100 coherence review, finding F10,
after a question about whether the wetness items should defer to the mucus item.

**Nothing is lost, and the mechanism matters.** In the chartneo converter method both `walking` and
`wiping` write the same three dimensions (`sensation`, `wetness`, `lubricative`) with
`vectorMerge: max`, so the vector holds `max(walking, wiping)` rather than isolating wiping. What
makes the deprecation lossless is that the raw per-field observation is preserved separately on the
event's `content.source.sourceData`.

**Writers at deprecation time.** `bridge-chartneo` stopped on 2026-09-18 (it was already folding
`WipingID` into the vector, so it had been storing the observation twice per day).
`reference/sample-datasets` `src/datasets/full-model.ts` still writes it, alongside other
already-deprecated items; that generator is unaffected, since writing to a deprecated item remains
permitted.

**No schema, eventType or stream change.** The item keeps its `streamId` and `ratio/generic`
eventType, so no `streamId:eventType` pair moves and `findItemForEvent` is unaffected.

Reviewed by a Fable subagent per the data-model directive: approved, with three corrections applied
before commit (the rationale moved into a consumer-visible `description` per `AGENTS.md:382`; a false
claim that chartneo was the only writer; and an oversimplified account of how the dimensions merge).

## [3.7.2] - 2026-09-18

Packaging and deploy-gate housekeeping. **No definition, schema or pack content change.** Nothing
published at `model.datasafe.dev` differs, and `version.json` carries the git commit rather than this
version, so no consumer observes the bump.

### Fixed: `package.json` declared a `main` that does not exist

`"main": "src/index.js"` was declared and there is no `src/index.js`. Nothing broke, because
consumers read the built pack over HTTP rather than importing the package, but the declaration
advertised an import path that could only ever fail. `reference/sample-datasets` does carry
`data-model` as a git dependency in its `package.json` (unused by its source today), so the first
`require()` was a plausible next step rather than a hypothetical one.

The field is removed rather than backfilled with a re-export barrel: the modules under `src/` are the
build's own loaders, not a public API, and the repo publishes a pack. README now says so explicitly
under "How this repo is consumed".

### Fixed: `scripts/deploy.sh` now fails closed on a red test suite

`deploy.sh` built, ran the consumer contract check and pushed `dist/` to `gh-pages` without ever
running `npm test`. CI runs the suite on the push, not as a gate on the deploy, so a deploy that
raced CI published whatever built regardless of what the tests said. The tripwire tests added in
3.7.0 (`tests/eventTypesLegacyMirror.test.js`) exist precisely to catch definition defects nothing
validates server-side, and the deploy did not consult them.

`npm test` now runs before the build and aborts the deploy on failure. It is safe there because the
suite builds `dist/` itself (`tests/converters.test.js` requires `src/build` at load time), so the
pack assertions read output built from source rather than the previously-published pack restored by
the `dist/` reset.

`npm run lint` is gated alongside it, for the same reason: CI was the only thing running it, so a
deploy racing CI could publish lint-red code.

### Changed: dead `--test-reporter=spec` flag dropped from the test script

`"test": "mocha tests --test-reporter=spec"` passed Node's test-runner flag to mocha, which ignores
it and uses its own default reporter (also `spec`). Inert, but it read as configuration. Now plain
`mocha tests`, with identical output.

The other half of the original report, refusing to deploy from a dirty working tree, was already
implemented and needed no change: `deploy.sh` has required `main` and a clean tree since before this
entry was filed.

## [3.7.1] - 2026-09-17

Housekeeping. One YAML parser instead of two. **No definition, schema or pack content change:**
the rebuilt `dist/pack.json` is byte-identical to 3.7.0's apart from `publicationDate`.

### Changed: `js-yaml` removed, everything now parses through `yaml`

The repo depended on two YAML parsers and used each in different files: `js-yaml` in
`src/conversions.js`, `src/appStreams.js`, `src/converters.js` and `src/settings.js`, and the
declared `yaml` in `src/streams.js`, `src/items.js` and `src/datasources.js`. The four `js-yaml`
call sites (plus one in `tests/customFieldsAndSystem.test.js`) now use `yaml`, and `js-yaml` is gone
from `dependencies`.

**Why it mattered.** Two parsers means two sets of parsing semantics over the same `definitions/`
tree, in a repo whose entire purpose is to be one source of truth. Two of those differences change
what a definition file *means*, rather than merely how an error reads:

- **Unquoted ISO dates.** `js-yaml` coerces `d: 2026-09-17` to a `Date` (which serialises into the
  pack as `2026-09-17T00:00:00.000Z`); `yaml` keeps the string `2026-09-17`. The `yaml` behaviour is
  the one a JSON pack wants.
- **Merge keys.** `js-yaml` expands `<<: *base` into the parent mapping; `yaml` follows YAML 1.2 and
  keeps a literal `"<<"` key. **So merge keys must not be used in definition files.** Plain anchors
  and aliases behave identically in both and remain fine.

Duplicate keys and multi-document files throw under *both* parsers, so neither was ever at risk, and
`on` / `off` / `yes` / `no` are plain strings in both (that coercion was `js-yaml` 3 behaviour, not 4).

### Fixed: an empty `appStreams.yaml` would have published `null` silently

Not a pre-existing bug; a regression this migration would have introduced, caught in review and
closed in the same change. `src/appStreams.js` passes its parsed content straight to the pack writer
rather than indexing into it, so it is the one loader that does not fail on its own. For a zero-byte
file `js-yaml` returned `undefined`, which `JSON.stringify` refused and the build died loudly, while
`yaml` returns `null`, which would have been written out as `"appStreams": null`. That matters
because `scripts/deploy.sh` runs the build and the consumer check but **not** the test suite, so the
`[CFS-AS]` assertion that would have caught it is not in the deploy path. The loader now throws
unless the parsed content is a mapping.

**How it was verified.** Reasoning about the two schemas is not proof, so before changing anything
every definition file the build reads (43 of the 45 on disk; `inputs.yaml` and
`hl7-defaults/category.yaml` are read by nothing in `src/`) was parsed with **both** parsers and the
results deep-compared: 0 differences. The divergences listed above are real but appear in none of
today's files, which is exactly why they are written down here rather than left to be rediscovered. After the migration, the built pack was byte-compared against the pre-change build, and
`npm ci --omit=dev` plus a build was run in a clean checkout to confirm the production dependency set
is now sufficient. That last check is the one that would have failed before 3.7.0, when `js-yaml` was
undeclared and arrived only through `eslint` / `mocha`.

## [3.7.0] - 2026-09-17

Mirrors Pryv's published event-type dictionary (1.1.0 → 1.1.2) and repairs three HDS-side
definition defects the new tests surfaced. **Additive, no migration.** No key, `streamId` or
`eventType` is removed or renamed, and no stored event becomes invalid.

### Changed: `eventTypes-legacy.json` is now a faithful 1.1.2 mirror

Source: `pryv/data-types` `dist/flat.json` at commit **`02a0873`**, fetched **2026-09-17**,
byte-verified against both `https://pryv.github.io/event-types/flat.json` and
`https://api.pryv.com/event-types/flat.json`.

**Pin the SHA, not the version string.** 1.1.2 is *untagged* upstream (tags stop at 1.1.1) and
`dist/flat.json` moved four times on 2026-09-17, with two different byte-contents both carrying the
label "1.1.2". The version field alone does not identify what was mirrored.

**15 types added**, 0 removed, `extras` byte-identical (260 keys):

- CMC consent lineage: `consent/request-cmc`, `consent/accept-cmc`, `consent/refuse-cmc`,
  `consent/revoke-cmc`, `consent/back-channel-cmc`, `consent/scope-request-cmc`,
  `consent/scope-update-cmc`, `consent/invalidate-link-cmc`
- CMC messaging: `message/chat-cmc`, `notification/alert-cmc`, `notification/ack-cmc`
- Crypto: `encrypted/aes-256-gcm`, `encrypted/ecies-aes-256-gcm`, `shared-secret/item`
- Calendar: `calendar/ical-event`

Four of these (`consent/request-cmc`, `consent/accept-cmc`, `message/chat-cmc`,
`notification/alert-cmc`) were **already written by HDS code** (hds-lib-js, doctor-dashboard,
hds-webapp, bridge-mira, bridge-redcap) while the pack did not declare them. This closes that gap.

**5 types changed, all upstream repairs, none used anywhere in HDS:**

| Type | What changed |
|------|--------------|
| `audiogram/data` | `start`, `end`, `metadata` and `required` were misnested inside `properties.sensitivityPoints.items`; moved to the type's top level |
| `clinical/fhir` | `required` was misnested inside a sub-property; moved to the top level |
| `numset/*` | `additionalProperties` was the **string** `"false"` (truthy, so it enforced nothing); restructured so the pattern matches `{ key: { "type/unit": number } }` |
| `contact/facebook` | `additionalProperties` was the **string** `"true"`; now boolean `true` |
| `encrypted/aes-text-base64` | Description only: marked deprecated in favour of `encrypted/aes-256-gcm`. Schema unchanged |

The first four did not compile under ajv at all, so any consumer compiling them threw. They are now
valid. `numset/*` remains inert on the cores regardless: `isKnown()` is a plain lookup with no
wildcard resolution, so no real event ever matches the literal key `numset/*`.

### Ownership boundary: `*-cmc` types are upstream's

`@pryv/cmc` hardcodes all ten `ET_*` constants and pryv's dictionary owns every `*-cmc` key.
**Never copy one into `eventTypes-hds.json`**: `src/eventTypes.js` throws on a duplicate key across
the two files, so a copy breaks the whole build. HDS owns only the `content.hds` sub-envelope
convention. Test [ETLM-CMC-2] enforces this.

### Fixed: `medication/prescription-v1` used a `$ref` that cannot resolve

`posology.frequency` was `{"$ref": "#/types/frequency~1times-period"}`, the only `$ref` in either
dictionary. Event-type schemas are compiled one at a time with no dictionary root to resolve
against, so `#` is the type schema itself and the pointer is unresolvable: the compile throws.
Upstream's 354 types contain no `$ref` at all. The referenced schema is now inlined, structurally
identical to the standalone `frequency/times-period` type, and [ETLM-INLINE-1] keeps the two copies
from drifting.

**No stored data is affected and nothing was rejected in production.** HDS custom types are absent
from pryv's dictionary, so cores treat them as unknown and skip content validation entirely; nothing
on the HDS side compiled these schemas either. This was a latent defect, caught by the new tests.

### Fixed: two `appStreams.yaml` eventTypes were declared nowhere

`appStreams.yaml` named `message/hds-chat-v1` (the `chat` stream) and `settings/hds-react-timeline`
(the `webapp-settings` stream), neither of which existed in either dictionary, and
`src/appStreams.js` never checked. Both are now declared:

- **`message/hds-chat-v1`** is typed as a plain `string`, matching how hds-webapp reads it
  (`DiaryItem.ts`). It is marked **deprecated, read path only**: nothing writes it any more, it is
  superseded by upstream's `message/chat-cmc` (whose content is an object), and it stays declared so
  existing conversations remain resolvable.
- **`settings/hds-react-timeline`** documents the known keys of the component's `TimelineSettings`
  interface (`items`, `groupings`, `rowOrder`, `mergedRows`, `rowHeights`, `scale`,
  `scaleMultiplier`) but deliberately sets **no `required`** and permits additional properties. The
  shape is owned by `hds-react-timeline`, not by this model; enforcing it here would make every new
  setting the component adds unwritable until the model was republished.

### Fixed: `questionnaire/request-v1` was not compilable by the platform's own validator

`scope.withinDays` used `"exclusiveMinimum": 0`, the draft-06+ numeric spelling. open-pryv.io
validates with **`ajv-draft-04`**, where `exclusiveMinimum` is a boolean modifier on `minimum`, so
the whole schema failed to compile there while compiling cleanly under every draft-07 validator we
had been checking with. It is now `"minimum": 1`, which is spelled identically in both drafts.

**Not a narrowing in practice.** The only producer, hds-forms-js's `QuestionnaireBuilder`, already
clamps the field with `min={1}` and `Math.max(1, …)`, and the documented semantics are "within the
past N days". The new bound excludes only the open interval (0, 1), which nothing can emit.
Fractional day counts above 1 stay valid, so `type` remains `number` rather than `integer`.

Tests [ETLM-AJV-3] and [ETLM-AJV-4] now compile **every** schema under `ajv-draft-04` as well as
draft-07, so the portable subset is enforced rather than assumed.

### Fixed: `js-yaml` was an undeclared dependency

`src/conversions.js`, `src/appStreams.js`, `src/converters.js` and `src/settings.js` all
`require('js-yaml')`, but it was never declared: it arrived transitively through `eslint` and
`mocha`, so `npm ci --omit=dev` produced an install where the build throws. Now declared in
`dependencies`.

The repo still uses two YAML parsers (`js-yaml` in those four files, the declared `yaml` in
`src/streams.js`, `src/items.js` and `src/datasources.js`). Consolidating onto one is left as a
separate change, since the two have different APIs and this release is not the place to retest that.

### Fixed: public repo no longer points into private workspace paths

This repository is public. `AGENTS.md`, `CHANGELOG.md` and three files under `documentation/`
carried `_plans/…` and `_macro` workspace paths, which leak internal structure and resolve to
nothing for an outside reader. The references are reworded; no content was lost.

### Fixed: builds are now reproducible

`converters[].updatedAt` and each converter version's `updatedAt` were `new Date()` taken at build
time, so **every** `npm run build` rewrote `dist/pack.json` even with no definition changed, burying
real changes in timestamp noise. They now derive from the source files' modification times. Two
consecutive builds of unchanged definitions are byte-identical apart from the top-level
`publicationDate`, which is genuinely a publication timestamp and stays as it is.

Caveat: mtime is checkout time on a fresh clone, so this is stable *within* a working tree rather
than globally reproducible.

### Added: mirror and definition tripwires (`tests/eventTypesLegacyMirror.test.js`)

Ten tests, so the next dictionary refresh fails loudly instead of silently:

- **[ETLM-AJV]** every legacy and HDS schema compiles under ajv. This is what would have caught
  1.1.0's four broken schemas.
- **[ETLM-REF]** no schema in either file uses `$ref`.
- **[ETLM-CMC]** all ten CMC types are present, none is duplicated into the HDS file, and
  `notification/alert-cmc` does **not** set `additionalProperties: false` (plan 90's data-export
  envelope rides extra fields on it; if upstream ever tightens this, the CMC plugin would reject
  every HDS data-export request and nothing would notice until runtime).
- **[ETLM-APPS]** every eventType named in `appStreams.yaml` is declared.
- **[ETLM-KEYS]** the legacy and HDS `types` and `extras` key sets stay disjoint.

## [3.6.0] - 2026-09-17

One schema addition and two documentation corrections. **Additive, no migration.** No key,
`streamId` or `eventType` is altered; the new block is optional, and every existing event stays
valid without it.

### Added — `duration` on both `medication-intake-*` items

`medication-intake-basic` and `medication-intake-coded` gain an optional `duration` block
(`mandatory: false`, `canBeNull: true`, `maxSeconds: 315360000`), matching the block
`treatment-basic` / `treatment-coded` have carried since 1.8.1.

**Why:** `medication/coded-v1` describes itself as mapping to FHIR `MedicationStatement`, a
span-bearing resource, yet no span was expressible through the item. "On drug X from 2010 to 2016"
had nowhere to go.

**Both items, deliberately.** They sit on the same `medication-intake` stream and `medication/basic`
is documented as following the same `intake` structure as `medication/coded-v1`, so they are one
concept at two fidelities. Giving a span to one and not its twin would show a duration picker for
one item only, with no clinical reason. It also matters practically: every bridge that writes
medication events today (mira, femm, cycles-files) writes the *basic* item, so a coded-only change
would have given the span to the item nobody writes.

**Two things a consumer should know:**
- **`duration: null` is the encoding for ongoing use**, not a very long span. A current, indefinite
  course (thyroid replacement, a statin) is `null`, which `canBeNull: true` permits.
- **`maxSeconds` is a UI hint, not a validated constraint.** Nothing in hds-lib, the pack schema, or
  the server rejects a stored event whose duration exceeds it; only a form component uses it to show
  an inline error. The 10-year figure is carried over from `treatment-*` for consistency. It only
  bites on a *closed* historical span longer than 10 years, and raising it later touches no key, no
  eventType and no stored event.

**`medication-prescription-coded` is deliberately excluded.** Not an oversight. `duration` on a
prescription is ambiguous between three different facts: validity period
(`MedicationRequest.dispenseRequest.validityPeriod`), expected supply duration, and course length
(`dosageInstruction.timing.repeat.boundsDuration`). `medication/prescription-v1.posology` carries
`frequency` / `asNeeded` / `note` and no span field, so nothing there is currently contradicted.
Picking one meaning silently is a modelling decision, not a bug fix; it is left to a dedicated
design pass. Adding the block later will be exactly as additive as this change, so deferring costs
nothing.

### Fixed — `TREATMENT-PROCEDURE.md` drew a context shape the model cannot resolve

The cross-tree context naming section drew `medication/medication-fertility/` as the medication-side
shape "when medication subtree adopts the pattern". **No such context can work.** D3 resolves an
event by walking up its streamId's ancestors to the first registered itemDef, and nothing registers
at the bare `medication` root: the two intake items register at `medication-intake` and the
prescription item at `medication-prescription`. A context hung under `medication` has no itemDef in
its ancestor chain, so `findItemForEvent` returns `null` and `eventTemplate({ context })` throws.

The section now prescribes `medication-intake/medication-intake-fertility/`, marks it (and the
`note/note-fertility/` line) as not currently defined, notes the `tags/hds/fertility` alternative
from `TAGS.md`, and warns against "fixing" it by registering a coded item at bare `medication`,
which would make the same intake writable two incompatible ways.

### Fixed — stale path in `AGENTS.md`

The file-orientation header read `data-model/data-model/`, the double-nesting layout retired
2026-07-11.

## [3.5.0] - 2026-09-15

One schema addition and a documentation correction, both from site-agents#4. Nothing existing
changes: no key, `streamId` or `eventType` is altered, the new property is optional, and nothing
needs migrating.

### Added — `robotAssisted` on both procedure eventTypes (site-agents#4 item 16)

`procedure/basic` and `procedure/coded-v1` gain an optional `robotAssisted` boolean, alongside the
`count` / `findings` / `notes` trio they already share. **Absent means not recorded, not `false`.**

**Deliberately a boolean, not a surgical-approach enum.** A six-value `approach`
(open / laparoscopic / robotic / hysteroscopic / vaginal / percutaneous) was drafted and rejected in
review: `robotic` is a *narrowing* of `laparoscopic`, not a sibling, so a single-select would make
`approach === 'laparoscopic'` silently drop every robot-assisted case, and a robot-assisted
hysteroscopic or transvaginal procedure could not be expressed at all. Every standard keeps the two
axes apart — ICD-10-PCS has an Approach character and codes robotic assistance as a separate
qualifier, SNOMED pre-coordinates it into the procedure concept (no standalone qualifier value
exists), and FHIR `Procedure` would carry it under `usedCode`. Splitting a shipped enum later would
mean rewriting stored `content`, which the deprecated-alias mechanism cannot do.

**Residual a consumer should know about:** SNOMED pre-coordination means a user can select
`708877008` ("laparoscopic total hysterectomy using robotic assistance") *and* leave `robotAssisted`
unset, or set it to `false`. The schema cannot catch the disagreement; read the code's FSN when the
distinction matters.

### Changed — documentation only

- `TREATMENT-PROCEDURE.md` now states that **ART cycle counts have no items of their own**: "how many
  IVF cycles" is `treatment-coded` at context `treatment-fertility` with `count: N`, the shape the
  STORMM Q16 worked example already describes. Two `fertility-art-*` count items were drafted for
  site-agents#4 item 12 and **rejected in review** — they would have forked a concept that is already
  published, seeded and consumed, leaving IVF history writable two incompatible ways. Records why,
  and why the regimen code rather than a retrieval rule decides the bucket (a retrieval boundary
  strands cancelled and natural-cycle IVF).
- `TREATMENT-PROCEDURE.md` payload tables corrected: they still listed `period: { start, end }` and
  `performed: { date }`, both removed from the schemas in 1.8.1 in favour of the Pryv-native
  `event.time` + `event.duration`. The Flavour B description is corrected to match.
- The worked example cited SCTID `63487001` for In vitro fertilization. That concept is *Assisted
  fertilization*; IVF is `52637005`, which is what the datasets-service seed itself uses. Corrected
  here and in the seed's README.

## [3.4.0] - 2026-09-15

Three additions, batched into one publish because all three were blocked on it. Nothing existing
changes: no key, `streamId`, `eventType` or behaviour is altered, and nothing needs migrating.

### Added — presence twins for anxiety and stress, so an ungraded report stops being given a grade (B-2026-09-15-7)

`wellbeing-mental-distress-anxiety` and `-stress` were `ratio/proportion` **only**. A source that
reports "anxious" with no grade therefore had nowhere correct to write: `0` contradicts the report,
any positive value invents a grade, and skipping loses it. `bridge-mira` wrote **0.25** — which on
the graded item is literally the option **"Slightly anxious"** — so an ungraded report was stored
indistinguishably from a real answer by the subject.

Adds `wellbeing-mental-distress-anxiety-presence` and `-stress-presence` (`activity/plain`,
`deprecated: true`, same `streamId`, the standard presence caveat in the description), completing
the 3.2.0 presence-twin contract for this pair.

**Keyed `<streamId>-presence`, deliberately unlike the other 57 twin pairs**, where the presence
item holds the base key and the graded twin carries `-severity`/`-intensity`. That pattern is an
artefact of order: in 3.2.0 the presence items already existed and the graded twins were added with
a suffix. Here the graded item came first and keeps its key, so the same underlying rule — the
pre-existing item keeps its key, the new twin takes the suffix — produces the mirror-image naming.
Renaming the graded item instead would have silently changed the `eventType` behind a published
key, which the deprecated-alias mechanism explicitly cannot cover (an alias must keep the same
`streamId` **and** `eventType`).

**Note on already-stored data:** events carrying the fabricated `0.25` are indistinguishable from a
genuine "Slightly anxious" — nothing marks them — so they are not migratable after the fact.

### Added — a standard `sync` app-stream suffix and the `sync-status/bridge` eventType (site-agents#17)

An app syncing into a user's **own** account needs somewhere to record how far it has synced and
read it back next run. Bridges never hit this — a bridge owns one HDS account with a stream per
partner user, so `streamUserId` is a natural home, and `lib-bridge-js` has written
`sync-status/bridge` there all along. An app talking to the user's account directly had no
equivalent, so every integration invented a private convention (the Cycle Féminin PHP integration
chose `app-cyclefeminin-sync`). Standardising later would have forced all of them to migrate.

`appStreams` gains a `sync` entry alongside `notes` / `chat` / `system-out` / `system-in` /
`webapp-settings`, and `sync-status/bridge` becomes a **published** eventType — the string `sync`
did not previously occur in `pack.json` at all, so neither the suffix nor the type was discoverable.

The content schema is deliberately permissive: existing writers already carry different payloads
(`syncedUntil`, `action`, `changeLogs`, a plugin/bridge version), and tightening it would break
them. `syncedUntil` is documented as the one agreed field, so a viewer can generically show "last
synced from &lt;app&gt;" — which is what `clientData.appStreamId` exists to enable.

### Added — a basal-temperature disturbance flag ("parasitic temperature") (site-agents#14)

Sympto-thermal rules **exclude** a disturbed reading from the coverline and temperature-shift
computation, so a consumer charting BBT cannot read the curve correctly without the flag. Cycle
Féminin exports it (`codifiedEvents: ["Parasitic temperature"]` plus a reason in
`codifiedTemperatureParasitic`); both the HDS importer and the PHP samples dropped it and wrote the
temperature to `body-temperature-basal` as if reliable — silently wrong for anyone computing a
shift.

Adds `body-temperature-basal-disturbance` (new stream nested under `body-temperature-basal`,
eventType `temperature/disturbance-v1`, a 7-value select: rough-night, illness-fever, alcohol,
late-or-short-sleep, different-time, travel-timezone, other).

Modelled as a **companion item on its own stream** — the same shape as
`body-vulva-bleeding-browndark` / `-clots`, described in-model as *"Qualifier for a co-occurring …
event"* — rather than as an event-level qualifier on the temperature itself. Plan 85 (D4,
2026-07-16) decided HDS does not encode observation qualifiers in the root model, and no such
mechanism exists.

Generic on purpose: FEMM, Billings, Creighton and Mira all have a comparable disturbance notion, so
one item serves several bridges instead of each inventing its own. **Absence of the event means the
reading was not flagged, not that it was confirmed reliable** — stated in the description so no
consumer infers reliability from silence.

## [3.3.0] - 2026-09-15

### Added — French labels for the last 33 active items, so a French consent screen reads in French (site-agents#16)

The consent screen in `app-web-user-account` mixed languages: the verbs were localised (`gérer`,
`contribuer à`) while the thing being granted stayed English (`Basal Body Temperature`) even at
`lang=fr`. Half of that was ours — **33 of 223 active items carried no `fr` label**, so
`localizeText` fell through to English. All 33 now have one, and every active item in the published
pack carries both `en` and `fr`.

The 33 are concentrated exactly where a fertility bridge asks for permission, which is why the gap
was so visible on that screen: the seven `body-vulva-*` bleeding and mucus items, eleven
`fertility-*` cycle / test / intention items, the coded clinical entries (`condition-coded`,
`finding-coded`, `medication-*`, `procedure-*`, `treatment-*`), and the `profile-*` identity fields.

Each was stored as a bare string (`label: Ovulation Day`) rather than the `{en, fr}` map every
localised item uses; they are now maps, with the English text unchanged. No key, `streamId`,
`eventType`, `description` or behaviour is touched — this is additive localisation only, so no
consumer needs to change and nothing needs migrating.

**What this does NOT fix, and cannot.** Stream *names* stay English. `stream.name` is a plain
`string` across all 263 streams — the schema has no localisation slot for it at all — so a consumer
rendering stream names still shows English. That is why the consent screen was changed to resolve a
`streamId` to its active item and render the *item's* label instead. Making `stream.name`
localisable was considered and rejected: it is a breaking change rippling through every consumer
that reads a stream name, and it would still leave the requester-supplied `defaultName`
single-language.

**Note for consumers resolving a stream to an item:** streams and items are not 1:1. Deprecated and
active twins share a `streamId`, and five streams carry more than one *active* item
(`body-vulva-mucus-inspect`, `medication-intake`, `procedure`, `profile-name`, `treatment`), so no
single item speaks for those. 213 of the 222 item-bearing streams resolve unambiguously.

## [3.2.0] - 2026-09-15

### Changed — the `deprecated` flag on presence twins now says what it actually means (site-agents#13)

Plan 77 decided, on 2026-07-06, to keep each `activity/plain` occurrence item alongside its new
graded twin and mark it `deprecated: true`, so pickers hide it while **presence-only sources keep
writing it**: *"Graded events are written only when intensity is known."* That second half lived
only in a YAML comment. The published `description` said `"Deprecated — use <key>-severity"` and
nothing else, so every consumer reading `pack.json` — including an agent surveying a bridge's
mappings — concluded that correct, sanctioned writes were defects. That is exactly what happened in
`healthdatasafe/site-agents#13`.

Nothing about the model's behaviour changes here. What changes is that the contract is now
published rather than implied.

- **All 56 presence items** (19 symptom + 9 activity from §1, 28 symptom-domains) now carry a
  description of the form *"Presence marker for sources that record occurrence only (no grade); use
  `<key>-severity` when a severity is known."* The pointer to the graded twin is preserved.
- **The 28 symptom-domains presence twins are now `deprecated: true` as well.** They shipped
  un-deprecated in 1.12.0 ("greenfield concepts keep presence-only logging valid") while §1's
  structurally identical twins were deprecated, so the model asserted two different things about one
  pattern, and a consumer could not tell which rule applied. They now carry the same flag and the
  same caveat. **Nothing referenced these 28 keys** — no writer, no reader, no form-spec preset, no
  timeline colour key — so the flag costs no consumer anything today; it only hides them from
  pickers, alongside the severity twin that was always the one to offer.
- Deprecated items: 33 → 62. Presence twins sharing a `streamId` with a `ratio/proportion` item:
  **0 active / 57 deprecated**, where it was 28 / 28.
- File headers in `symptom.yaml`, `activity.yaml` and `symptom-domains.yaml` now state plainly that
  `deprecated: true` on these items means *hidden from pickers*, not *do not write*, and warn that
  the published description must keep saying so because consumers cannot see the comment.

### Added — `symptom-pain-pelvic`, the missing presence twin (site-agents#13)

`symptom-pain-pelvic-severity` shipped without an `activity/plain` twin, so a source recording
pelvic pain as an ungraded flag had nowhere correct to write. Cycle Féminin is exactly that source,
and `bridge-cycles-files` was therefore mapping its `Pelvic pain` onto
`symptom-gastrointestinal-cramps` — a different clinical concept, as that severity item's own
description points out ("symptom-gastrointestinal-cramps is GI, not pelvic"). The presence twin now
exists on the existing `symptom-pain-pelvic` stream, carrying the same SNOMED reference
(`274671002`) and the same presence caveat as its 56 siblings. 284 → 285 items.

`bridge-cycles-files` remaps to it in the same change. Note that this moves which stream that
adapter writes to and requests permission on, so events imported before the remap remain on
`symptom-gastrointestinal-cramps`; both items resolve, so nothing is orphaned.

**No migration.** Identity is `streamId:eventType`, so stored `activity/plain` events keep resolving
through the presence items exactly as before, and no event data, eventType or permission changes.
Writers relaying an ungraded flag (`bridge-mira` without `symptoms[].level`, `bridge-cycles-files`
femm/cyclefem, and any direct integration) require no change and were never wrong.

**Deliberately not done:** no sentinel severity for "reported, ungraded". There is no honest value
on the 5-level scale — `0` means *None*, and `0.25` is the documented Slight/Mild anchor that
interop-maps to HealthKit `Mild` — and Plan 85 §4 bars carrying the caveat in `clientData`, which is
for non-authoritative data. Note the 3-level intensity scale has no `0` at all.

### Documentation

- `documentation/CUSTOM-FIELDS-AND-SYSTEM.md`: CMC system messages carrying an HDS payload — the
  data-export request convention (`notification/alert-cmc` with `content.hds`, ack as fulfilment).
  No definition or pack change.

## [3.1.0] - 2026-08-07

**Additive — `not-hispanic-latino`.** Resolves the real gap behind
[site-agents#11](https://github.com/healthdatasafe/site-agents/issues/11) **without** splitting race
from ethnicity.

### Added
- `attributes/ethnicity` / `profile-ethnicity` gain **`not-hispanic-latino`** (en "Not Hispanic or
  Latino", fr "Ni hispanique ni latino"). Previously the *absence* of `hispanic-latino` was ambiguous
  between "not Hispanic" and "didn't answer" — a data-quality problem, and the only concrete defect #11
  identified. Purely additive: existing content stays valid.

### Decided — we are NOT splitting into `profile-race` + `profile-ethnicity`
#11 proposed mirroring FHIR US Core (`us-core-race` 0..5, `us-core-ethnicity` 0..1). We declined, for
reasons recorded here so this is not silently revisited:

- **It is a US administrative construct** (OMB SPD-15), not a clinical one. Race is not a biological
  variable, and clinical medicine has been *removing* it from algorithms (eGFR race coefficient, 2021;
  spirometry correction). A European health model should not adopt it as a first-class concept.
- **GDPR.** "Racial / ethnic origin" is Article 9 special-category data. Splitting adds a second
  special-category field to the core profile of every deployment by default.
- **The terminologies do not back the split.** Verified against snomed-db (International Edition
  2026-02-01): the hierarchy roots `372148003` *Ethnic group* and `415229000` *Racial group* are active,
  but the *ethnic group* value concepts sampled are **inactive** (`185984009` White, `315240009` Black,
  `315280000` Asian) while the *racial group* values are active. Decisively, SNOMED codes
  **`414408004` Hispanic as a *racial group*** — the opposite of OMB/US Core, which makes Hispanic the
  *ethnicity* axis. The two standards disagree on the very boundary the split is drawn along.
  Base HL7 FHIR has neither concept on `Patient`; they exist only as US-realm US Core extensions whose
  values come from the CDC/OMB code set — not LOINC, not SNOMED.
- **The split is not needed for interop.** The combined value set **partitions cleanly**, so a boundary
  mapper produces US Core losslessly: `hispanic-latino` / `not-hispanic-latino` →
  `us-core-ethnicity.ombCategory`, everything else → `us-core-race.ombCategory`. US conformance is a
  US-profile mapping concern, not a core-model one. Test `[ITMM-8]` pins that partition.

**Known cost of not splitting:** `hispanic-latino` and `not-hispanic-latino` answer one question and are
mutually exclusive, which the array shape cannot enforce. Writers must not emit both. Documented on the
eventType.

## [3.0.0] - 2026-08-07

**BREAKING — multi-value item cardinality (`multi-select`).** Rules
[site-agents#9](https://github.com/healthdatasafe/site-agents/issues/9) and
[#10](https://github.com/healthdatasafe/site-agents/issues/10): two items held one value where several
are simultaneously true, so every selection past the first degraded to app-level free text.

### Added
- **Item type `multi-select`** — `select`'s multi-valued twin: same `options` list, but the event content
  is an **array** of chosen values. `checkItemVsEvenType` enforces that the matching eventType is an
  `array` whose `items.enum` covers every option.

### Changed — BREAKING
- **`attributes/ethnicity`** — `string` + `enum` → `array` of the same values, `uniqueItems: true`.
  **The `multiple` sentinel is removed**: it recorded *that* several applied while losing *which*.
  `profile-ethnicity` becomes `multi-select` and keeps `repeatable: once` (ethnicity is not time-varying,
  so latest event wins).
- **`fertility/tracking-method-v1`** — `string` + `enum` → `array`, `uniqueItems: true`.
  `fertility-tracking-method` becomes `multi-select` **and `repeatable: once` → `any`**. Cardinality and
  recurrence are orthogonal, and this item exercises both: methods run concurrently *and* change over
  time. Because the eventType is the interpretive key for cycle observations ("Determines how their cycle
  observations should be interpreted"), keeping only the current set would silently re-read a chart
  recorded under one method as though it used today's method. Same reasoning as
  `profile-reproductive-stage`. Each event is now a complete **dated snapshot** of the active set — a
  method that stops simply does not appear in the next snapshot.

### Migration
Both items had **no runtime consumers** in the workspace (swept 2026-08-07), so the change is in place —
no v2 eventType, no deprecation alias. **Pre-existing events written with scalar content do not match the
new shape** and need a backfill: write one array-valued event per known set, and for
`fertility-tracking-method` write **one dated event per historical set** rather than a single current-set
event, so existing history survives instead of collapsing to today's answer.

**Fix — `repeatable` is now validated.** The item schema typed `repeatable` as a mandatory but
otherwise free string, so a typo or an invented value passed validation and then silently matched no
consumer branch (consumers key on the exact strings — e.g. the timeline routes `once` to the Profile
panel, and hds-forms-js classifies builder sections on `!== 'once'`). It now accepts `once`, `any`,
`unlimited`, or an ISO-8601 duration (`P1D`, `P1W`, `P1M`, `PT12H`). All 284 existing definitions
already conform, so nothing in the model changes — but pre-ISO spellings (`daily`, `once-per-day`) and
invented values (`many`, `none`) are rejected from here on.

## [2.5.1] - 2026-07-22

**Fix — invalid SNOMED references.** A full audit of all SNOMED codes across the itemDefs (via
snomed-db `verifyConcept`) found 4 SCTIDs absent from the current edition. Corrected:
- `wellbeing-mental-distress-anxiety`: dropped invalid `444849004`; kept valid `48694002` (Anxiety).
- `function-self-care`: `284774004` → `228151002` (Personal care disability, finding — verified active).
- `wellbeing-self-rated-health`: removed invalid `425058002` + `104346004` (no clean SNOMED exists for the
  self-rated-health / EQ-VAS *scale*; the item keeps its 3 LOINC codes, the correct terminology for a PRO).
- All remaining **149** referenced codes verified active. Metadata-only; no item behaviour/values changed.

## [2.5.0] - 2026-07-22

**Additive — `wellbeing-mental-distress-stress`.** Completes the mental-distress domain: the third
dimension of the validated **DASS-21 (Depression / Anxiety / Stress)** triad, alongside the existing
`-anxiety` and `-depression` severity items (and distinct from the `-combined` item, which is
anxiety + low mood). No renames or removals.

### Added — `wellbeing-mental-distress-stress`
- `ratio/proportion`, 5-level `select` on the canonical severity hooks `0.0 / 0.25 / 0.5 / 0.75 / 1.0`
  (Not / Slightly / Moderately / Severely / Extremely stressed), en+fr, mirroring the sibling
  `-anxiety` / `-depression` items. New stream `wellbeing-mental-distress-stress` ("Stress severity").
- SNOMED refs verified active via snomed-db: `73595000` (Stress, finding) + `224974006`
  (Feeling stressed, finding). No LOINC (none verified in-workspace; the `-combined` item likewise omits it).
- Driver: gives the Mira bridge's `symptoms.Stress` a correct home (was `SYMPTOM_SKIP`) instead of the
  semantically-wrong `-combined` aggregate.

## [2.4.0] - 2026-07-16

**Additive — reproductive-stage / menopausal status** from
[healthdatasafe/site-agents#7](https://github.com/healthdatasafe/site-agents/issues/7). No renames or
removals. Loaded through hds-lib 1.3.3 via the consumer-check (283 items, no collision).

### Added — `profile-reproductive-stage`

- A durable-but-time-varying patient attribute for reproductive-aging / menopausal stage, aligned to the
  **STRAW+10** staging system. It is the standing fact that **selects the reference band** for
  stage-dependent hormones (estradiol, FSH, prolactin) shipped in
  [site-agents#5](https://github.com/healthdatasafe/site-agents/issues/5) — a value without the stage
  can't be interpreted.
- Follows the model's durable-attribute convention (`profile-sex`/`attributes/biological-sex`,
  `profile-ethnicity`/`attributes/ethnicity`): a `select` item `profile-reproductive-stage` on stream
  `profile-reproductive-stage`, new eventType **`attributes/reproductive-stage`** (string enum).
- **`repeatable: any`** (not `once`) — stage is time-varying (premenopausal → perimenopausal →
  postmenopausal), so it is a dated observation with `event.time` = when the stage applied, not a
  set-once profile field.
- Enum (STRAW+10): `premenopausal · perimenopausal · postmenopausal · surgical-menopause ·
  primary-ovarian-insufficiency · pregnant · postpartum · lactating`.
- **Stage only.** Hormone therapy stays a separate `medication-intake-coded` record (per the
  [site-agents#4](https://github.com/healthdatasafe/site-agents/issues/4) Q4 ruling); "on-HRT vs
  no-HRT" is derived by joining the two, keeping the vocabulary clean.

## [2.3.0] - 2026-07-16

**Removed the FSH/hCG/PdG/E3G urine-hormone rename aliases** (`fertility-hormone-{fsh,hcg,pdg,e3g}`),
the deprecated keys kept through the Plan 83 migration window. Their consumers (`bridge-mira`,
`doctor-dashboard`) now write and read the `body-urine-hormones-*` keys, so the aliases are unused. The
rename never changed `streamId`+`eventType`, so no stored event referenced the item key — removing them
orphans nothing, and it removes the colliding `streamId:eventType` pairs entirely (a pack even a pre-1.3.1
`hds-lib` loads cleanly). **`fertility-hormone-lh` is kept** — not an alias: its rename also changed the
unit (`mg-l` → `iu-l`), so historical `mg-l` LH events still resolve to it.

## [2.2.0] - 2026-07-16

**Additive — the trying-to-conceive intake-questionnaire concepts** from
[healthdatasafe/site-agents#4](https://github.com/healthdatasafe/site-agents/issues/4). No renames or
removals. Loaded through hds-lib 1.3.1 via the consumer-check (286 items, no collision).

### Added — coded diagnosis & findings concepts (the #4 blocker)

- **`condition-coded`** — the diagnosis concept the model was missing. `datasource-search` against a new
  `condition` datasource (`datasets://condition`), eventType `condition/coded-v1`, stream `condition`.
  Records what a patient **has** (an established diagnosis), distinct from symptoms/procedures/treatments.
- **`finding-coded`** — coded clinical / imaging finding (`finding` datasource, `finding/coded-v1`, stream
  `finding`). What was **found** at surgery or on imaging — neither a procedure nor a diagnosis.
- Both are backed by **datasets-service 1.2.0** (`/condition` = 27 diagnoses, `/finding` = 11 findings,
  curated SNOMED-CT). The items ship here; the searchable corpus lives in datasets-service.

### Added — questionnaire items (all reuse existing event types)

- **Recalled averages** (§Q4): `fertility-cycles-average-peak-day`, `fertility-cycles-average-luteal-phase`
  — twins of the existing `-average-length` / `-average-period` (`time/d`, recalled summaries).
- **`symptom-pain-pelvic-severity`** — the severity-twin the form needs; `symptom-gastrointestinal-cramps`
  is GI, not pelvic. SNOMED `274671002` (Pelvic and perineal pain).
- **`profile-birthcountry`** — country of birth (`contact/country`), distinct from the address country.
- **`profile-ethnicity`** — self-identified ethnicity as a clinical/epidemiological variable
  (new `attributes/ethnicity` enum, OMB-aligned categories).
- **`fertility-tracking-method`** — the charting method/device in use (new `fertility/tracking-method-v1`
  enum: Billings, Creighton, Sympto-Thermal, Marquette, FEMM, Justisse, Peak-Day, Clearblue, Mira, Inito,
  Oura, Kegg). Determines how the person's cycle observations should be read.

## [2.1.0] - 2026-07-16

**Additive — 28 analytes + 5 reporting units.** No renames, no removals; every existing key and event
type is untouched, so nothing breaks on upgrade.

Delivers the analytes enumerated in
[healthdatasafe/site-agents#5](https://github.com/healthdatasafe/site-agents/issues/5) (follow-up to the
#2 domain): the fertility/reproductive-endocrine workup the first delivery had deferred.

### Added — 28 serum/blood analytes

- **Lipids (4):** total cholesterol, HDL, LDL, triglycerides (`concentration/mg-dl`).
- **Inflammation (2):** hs-CRP (`concentration/mg-l`); ESR (`rate/mm-h`, whole blood — placed under
  `body-blood` beside HbA1c, not in the serum subtree).
- **Thyroid (9):** free T4, total T3, reverse T3 (`concentration/ng-dl`); free T3 (`concentration/pg-ml`);
  TPO antibodies, thyroglobulin antibodies (`concentration/iu-ml`); thyroglobulin (`concentration/ug-l`,
  displayed ng/mL); TSI, TRAb (`concentration/iu-l`).
- **Reproductive & adrenal (13):** progesterone, prolactin (`concentration/ug-l`, displayed ng/mL);
  total testosterone, androstenedione, 17-OH progesterone, aldosterone (`concentration/ng-dl`); free
  testosterone (`concentration/pg-ml`); SHBG (`concentration/nmol-l`); DHEA-S, cortisol
  (`concentration/mcg-dl`); CA-125 (`concentration/u-ml`); PTH, ACTH (`concentration/pg-ml`).

All 28 SNOMED references are measurement-procedure concepts, verified ACTIVE against the local
`snomed-db` — the batch rejected 5 inactive top-of-search hits (total cholesterol, DHEA-S, CA-125 ×2,
TPO). TPO uses `27115008` *Microsomal thyroid antibody measurement* (the historical name for the same
assay; the dedicated TPO-Ab concepts are all inactive) — noted on the item.

### Added — 5 reporting-unit event types

`concentration/ng-dl`, `concentration/nmol-l`, `concentration/iu-ml`, `concentration/u-ml`, `rate/mm-h`.
Each proven non-equivalent to every existing same-dimension type per the `AGENTS.md` no-equivalent-twins
rule (all are genuine decade/scale differences, not silent duplicates of `iu-l` / `u-l` / `umol-l`).

### Added — `molar` pregnancy outcome

`pregnancy/detailed` (and the `fertility-pregnancy` item) gain a `molar` (hydatidiform mole) enum value,
inserted after `ectopic` — a distinct entity with its own hCG-surveillance follow-up. Requested in
[healthdatasafe/site-agents#4 §3.5](https://github.com/healthdatasafe/site-agents/issues/4). Purely
additive; existing pregnancy events are unaffected.

### Judgment calls (open to correction by the reporter)

- **CA-125 → `concentration/u-ml`**, not `catalytic-activity/u-ml`: the existing `catalytic-activity/u-l`
  is reserved for the liver *enzymes* (ALT/AST/GGT/ALP/LDH); CA-125's "U" is an arbitrary immunoassay
  unit, not catalytic activity.
- **TSI → `concentration/iu-l`** (assumed): the request left the unit blank. Modern immunoassays report
  IU/L; older bioassays report a % stimulation index — if needed, add it as a `variations.eventType`
  rather than retyping.

## [2.0.0] - 2026-07-15

**Major bump because item keys were renamed.** Stored data is unaffected, and **the old keys keep
working** — each is retained as a deprecated alias (below), so no consumer breaks on upgrade. The major
is for the eventual removal of those aliases and the `concentration/mg-ml` / `mcg-ml` removals.

Delivers the serum blood-chemistry domain reported in
[healthdatasafe/site-agents#2](https://github.com/healthdatasafe/site-agents/issues/2): **all 58
analytes the report enumerated**, across metabolic, minerals, vitamins, iron studies, CBC, renal &
electrolytes, protein, liver, methylation, thyroid and reproductive hormones. Design rationale:
[`documentation/BLOOD-CHEMISTRY.md`](documentation/BLOOD-CHEMISTRY.md).

### Changed — urine hormone item keys renamed (`fertility-hormone-*` → `body-urine-hormones-*`), old keys kept as aliases

**Nothing breaks on upgrade.** Stored data is unaffected (events carry `streamId` + `type`), and each
old key is retained as a **deprecated alias** with the same `streamId` and `eventType` — so it emits
identical events, `forKey` still resolves it, and consumers migrate on their own schedule. Aliases are
hidden from pickers (`getAllActive`).

| Old key | New key |
|---|---|
| `fertility-hormone-fsh` | `body-urine-hormones-fsh` |
| `fertility-hormone-hcg` | `body-urine-hormones-hcg` |
| `fertility-hormone-pdg` | `body-urine-hormones-pdg` |
| `fertility-hormone-e3g` | `body-urine-hormones-e3g` |
| `fertility-hormone-lh` | `body-urine-hormones-lh` *(old key kept, deprecated — see below)* |

**Why:** the old prefix matched neither the stream (`body-urine-*`) nor the specimen. Serum and urine
assays of the same hormone are different observations with different reference ranges — SNOMED codes
them as distinct procedures — so a neutral key that silently meant "urine" was a trap, and serum twins
had nowhere symmetric to live. Keys now equal their `streamId`, and the specimen is explicit on both
sides.

**Loader change enabling the aliases** (`src/items.js`): a deprecated item may now share a
`streamId:eventType` pair with an active one, and the **active** item owns the resolution index
regardless of load order — so `findItemForEvent` stays unambiguous. Two *active* items on one pair
still throw (the storage-identity invariant), as do two *deprecated* with no active (ambiguous).
Covered by tests `[ITMA-1..5]`; the rename-alias procedure is documented in `AGENTS.md`.

**Consumers should migrate at leisure** (`hds-react-timeline` already done):
- `doctor-dashboard` — `app/data/presets.ts`
- `bridge-mira` — `src/methods/hds4miraMethods.ts`, `_hds/manifest.json`, and
  `src/dataSync/converters/hormone.ts`, which builds the key by concatenation
  (`'fertility-hormone-' + hormone`). Without the aliases this would have thrown at **runtime** on the
  write path, with no typecheck to catch it.

**Aliases are removed once the consumers are updated.**

### Deprecated — `fertility-hormone-lh` (was typed `concentration/mg-l`)

LH is reported in **IU/L**; this item was the only one in the model using `mg-l`, while its siblings all
used `iu-l`. **Stored numbers are already correct** — `bridge-mira` writes Mira's value verbatim and
Mira reports LH in mIU/mL, which is numerically identical to IU/L. Only the type label was wrong.

It cannot be retyped in place: existing events carry `type: concentration/mg-l`, and the data lives in
users' own accounts, so there is nothing for HDS to migrate. The item is kept with `deprecated: true` so
those events still resolve and render; new data uses `body-urine-hormones-lh` (`concentration/iu-l`).

### Added — blood chemistry: `body-blood` tree + 58 analytes

New stream tree `body-blood`, following the existing specimen-rooted pattern (`body-urine`,
`body-semen`), with three specimen subtrees:

- **`body-blood-serum/`** — serum/plasma analytes (most of the domain)
- **`body-blood-cbc/`** — whole-blood counts
- **`body-blood-rbc/`** — erythrocyte specimen (`body-blood-rbc-magnesium`, distinct from
  `body-blood-serum-magnesium` — a different observation, not a different unit)
- **`body-blood-hba1c`** — whole blood, hence the direct placement

| Panel | Items |
|---|---|
| Metabolic | fasting glucose (mg/dL + mmol/L), fasting insulin, HbA1c, C-peptide |
| Iron studies | ferritin, iron, TIBC, transferrin saturation |
| CBC | hemoglobin, hematocrit, RBC, WBC, platelets, MCV, MCH, RDW, and the 5-part differential |
| Liver | ALT, AST, GGT, ALP, LDH, total bilirubin, bile acids |
| Renal & electrolytes | BUN, creatinine, eGFR, sodium, potassium, chloride, CO2, calcium |
| Protein | total protein, albumin, globulin |
| Minerals | zinc, copper, ceruloplasmin, magnesium (serum + RBC), selenium |
| Vitamins | A, D (25-OH), D (active), B12, folate, B6, C |
| Methylation | homocysteine |
| Thyroid | TSH |
| Reproductive | FSH, LH, estradiol, **AMH** |

Fasting glucose is its own item rather than a variation — SNOMED codes fasting (`167087006`) and random
(`167086002`) serum glucose as different procedures, and `variations` supports `eventType` only.
Precedent: `body-temperature-basal`.

**Codes.** All SNOMED references verified active against `snomed-db` (International RF2 20260201) —
this caught several inactive concepts that a plain search returns first (`35170002` Hemoglobin
determination, `142831004` RBC count, `165701004` RDW, `143134000` transferrin saturation). Three items
carry **no** SNOMED ref because no concept exists: `body-urine-hormones-e3g`, `body-urine-hormones-pdg`
and `body-blood-rbc-magnesium`. LOINC is **not asserted** — there is no local source to verify against,
so candidates stay in comments (precedent: `body-semen-morphology-normal`).

**Reference ranges are deliberately absent** — they vary by lab, assay and population, and "optimal"
bands are a practice's interpretation. The model carries the measured value; interpretation stays with
the interpreter.

**⚠️ `body-blood-pressure` is a vital sign and a sibling of `body-blood`, not a child** — despite the
shared prefix. Nothing resolves by prefix, so it is safe, but "all `body-blood` data" does not cover it.

### Added — units for the serum blood-chemistry domain

Foundation for the serum blood-chemistry domain (~68 analytes). Units land first: an
analyte can't be modelled honestly without one, and several conventional reporting units
had no home.

- **`concentration/gigacount-ml`** (10⁹ counts/mL) — RBC stores 4.3–4.8, as printed.
  Sibling of `concentration/megacount-ml`, which keeps WBC and platelets (× 10⁹/L ≡
  × 10⁶/mL); the split mirrors how lab reports print the two.
- **`concentration/mcg-dl`** (μg/dL) — serum zinc, copper, retinol, iron, TIBC.
- **`concentration/pg-ml`** (pg/mL) — B12, active vitamin D, estradiol.
- **`concentration/uiu-ml`** (μIU/mL) — fasting insulin, TSH.
- **`concentration/umol-l`** (μmol/L) — homocysteine, bile acids.
- **`catalytic-activity/u-l`** (U/L) — ALT, AST, GGT, ALP, LDH.
- **`volume/fl`** (fL) — MCV. **`mass/pg`** (pg) — MCH.
- **`rate/ml-min-173m2`** (mL/min/1.73m²) — eGFR.

Reused rather than added: `concentration/mg-dl`, `g-dl`, `ug-l`, `mmol-l` (legacy) and
`concentration/megacount-ml`.

### Changed — `ratio/proportion` also covers objective measured fractions

Its description previously scoped it to *subjective* scales with option-defined hooks.
Lab percentages (HbA1c, hematocrit, RDW, transferrin saturation, the WBC differential)
are genuine fractions, so they store here as `0..1` — never as `42` — and render via
`display.multiplier`. The `0..1` bound is enforced, and fractions match Apple HealthKit's
`HKUnit.percent()`; FHIR/LOINC export applies the × 100 in the mapper.

### Added — `number.display` on number items

`type: number` items accept an optional `number.display` block (`multiplier` /
`precision` / `suffix`), mirroring `slider.display`. Storage stays raw; the user sees the
conventional scale (`0.42` → `42%`). Requires hds-forms-js ≥ the matching release.

### Removed — two eventTypes equivalent to legacy Pryv types

`concentration/mg-ml` (≡ legacy `concentration/g-l`) and `concentration/mcg-ml` (≡ legacy
`concentration/mg-l`) were HDS-added alongside twins that already existed. Equivalent
types split the same measurement across two names, invisibly to any validator. Both were
referenced by zero itemDefs and zero consumers, so removal is clean.

**New rule in `AGENTS.md`:** a new eventType must never be numerically equivalent to an
existing one — do the arithmetic, don't compare the names. Where the twin is a legacy
type, the legacy type wins.

### Changed — `AGENTS.md`: `description` is short, end-user text

Item `description` is rendered under the field label to patients and clinicians. One
short sentence; no storage detail (`Stored as a 0..1 ratio`), assay minutiae, or
rationale — those belong in `devNotes` or `documentation/`.

## [1.12.1] - 2026-07-06

### Fixed — SNOMED code corrections + newly-coded concepts (verified via snomed-db)

Audited every symptom/BP SNOMED reference against **SNOMED International RF2 20260201** using the
`snomed-db` tool. Corrected codes that shipped in 1.11.0/1.12.0 as **inactive or nonexistent** (they
came from a stale reference table):

- `symptom-gastrointestinal-nausea`: `73879007` (inactive) → **`422587007`** (Nausea).
- `symptom-gastrointestinal-bloating`: `248490000` (inactive) → **`116289008`** (Abdominal bloating).
- `symptom-cognitive-focus-difficulty`: `76039006` (nonexistent) → **`26329005`** (Poor concentration).
- `symptom-bleeding-nosebleed`: `12441001` (inactive disorder) → **`249366005`** (Bleeding from nose).
- `symptom-thermoregulation-hot-flashes`: `70882005` (nonexistent) → **uncoded** (no active finding-level concept; the "Hot flush/flashes" findings are all inactive).

Added SNOMED references to the 7 §2 concepts that shipped uncoded (all verified active findings):
`skipped-beat` `248629002`, `excessive-sweating` `52613005`, `cold-extremities` `[271584002, 271585001]`
(Cold hands + Cold feet — no active single "cold extremities" concept), `hearing-difficulty` `162340000`,
`bleeding-gums` `86276007`, `easy-bruising` `424131007`, `twitching` `82470000`.

## [1.12.0] - 2026-07-06

### Added — new symptom domains (Plan 77 / #19 §2)

28 new symptom concepts across 8 domains, each as a **live** occurrence (`activity/plain`) + severity (`ratio/proportion`, 5-level) twin on one `streamId`, en+fr. Unlike §1's existing items, the occurrence twin is **not** deprecated — greenfield concepts keep presence-only logging valid.

- **New categories:** respiratory (cough, shortness of breath, wheezing, nasal congestion, sore throat, runny nose), cardiac (palpitations, skipped heartbeat), thermoregulation (chills, hot flashes, night sweats, excessive sweating, cold extremities), vision & sensory (blurred vision, visual disturbance, hearing difficulty), hydration & urinary (excessive thirst, frequent urination), bleeding (nosebleed, bleeding gums, easy bruising).
- **Extended:** neurological (+ tingling/numbness, tremor, restless legs, muscle twitching), dermatological (+ rash, hives, itching).
- 56 items + 28 streams in `definitions/items/symptom-domains.yaml`. No new eventType.
- SNOMED references on 21/28 concepts; **7 pending code verification** (`skipped-beat`, `excessive-sweating`, `cold-extremities`, `hearing-difficulty`, `bleeding-gums`, `easy-bruising`, `twitching`).

## [1.11.0] - 2026-07-06

### Added — intensity/severity items + blood pressure (Plan 77 / #19)

Addresses [data-model#19](https://github.com/healthdatasafe/data-model/issues/19) (MSQ symptom-screening integration), §1 + §4.

- **Activity intensity** (§1): each of the 9 `activity-*` occurrence items is marked `deprecated: true` and paired with a new `activity-*-intensity` item on the same `streamId` — `ratio/proportion`, WHO/ACSM 3-level (`0.25` Light / `0.5` Moderate / `1.0` Vigorous), en+fr.
- **Symptom severity** (§1): each of the 19 presence `symptom-*` items is marked `deprecated: true` and paired with a new `symptom-*-severity` item on the same `streamId` — `ratio/proportion`, 5-level (`0 / 0.25 / 0.5 / 0.75 / 1.0` = None/Slight/Moderate/Severe/Extreme), en+fr, SNOMED references carried from `documentation/SYMPTOMS.md`. 4-level sources (Apple `HKCategoryValueSeverity`, Mira `level`, MSQ 0–3) map as a subset by label.
- **Blood pressure** (§4): new `body-blood-pressure` stream (under `body`) + composite item on the existing `blood-pressure/mmhg-bpm` eventType — `systolic` + `diastolic` (mmHg) + optional `rate` (pulse, bpm). SNOMED/LOINC references.
- **No new eventType** introduced (reuses `ratio/proportion`, `activity/plain`, `blood-pressure/mmhg-bpm`). Existing occurrence events keep resolving via the deprecated twins — item identity is `streamId:eventType`, so two itemDefs coexist on one stream (same pattern as `body-vulva-mucus-inspect`).
- #19 §3 (generic instrument-item) and §5 (affect converters) are consumer-side — no model change. §2 (8 new symptom domains) planned as a follow-up.

## [1.10.3] - 2026-06-29

### Changed — shorten Billings/Creighton method display labels to bare family names

- `definitions/converters/cervical-fluid/models/billings/v0.json`: display name `Billings Observation` / `Observation Billings` → `Billings` (en+fr).
- `definitions/converters/cervical-fluid/models/creighton/v0.json`: display name `Creighton Model` / `Modèle Creighton` → `Creighton` (en+fr).
- Method ids `billings` / `creighton` unchanged. Mirrors the `model: trademark naming alignment` rename in `model-cervical-fluid` (b401488), keeping the published model labels consistent with the standalone model package.

## [1.10.2] - 2026-06-23

### Changed — Billings method display label (avoid protected trademark)

- `definitions/converters/cervical-fluid/models/billings/v0.json`: renamed the display name from `Billings (BOM)` / `Billings (MOB)` to `Billings Observation` (en) / `Observation Billings` (fr), dropping the registered marks "Billings Ovulation Method" / BOM / MOB. Method id `billings` unchanged. Mirrors the same rename in `model-cervical-fluid`.

## [1.10.1] - 2026-06-22

### Fixed — composite↔eventType nesting + validation (B-2026-06-12-1)

- `medication-intake-basic` composite now nests `doseValue` / `doseUnit` / `route` under an `intake` sub-object, matching the `medication/basic` eventType (and aligning with `medication/coded-v1` + FHIR `dosage`). Previously the composite renderer emitted these flat, producing stored event content that violated its own declared eventType.
- `src/schemas/items.js`: item schema extended with a recursive `compositeField` definition so a composite field can itself be `type: composite` (nested groups).
- `src/items.js`: implemented the previously-stubbed composite↔eventType validation in `checkItemVsEvenType` — recursively checks that every composite field maps to a compatible eventType property (type + enum), catching shape/enum drift at build time. Replaces the `XX Composite type TODO` no-op.
- Tests: `tests/items.test.js` ITMC1-4 (nested shape present, valid composite passes, flat-shape rejected, out-of-enum select rejected).
- Backward compatibility: existing flat events are not migrated; consumers read both shapes (see hds-lib `eventToShortText`).

## [1.10.0] - 2026-06-16

### Added (plan 71 Phase B — questionnaire request/answer event pair)
- New eventType `questionnaire/request-v1` in `eventTypes-hds.json`. Doctor → patient: a questionnaire instantiated for this patient with a `questions` map keyed by stable question keys. Each question carries `label`, `itemRef` (existing HDS item key), optional `params` (entity filter — e.g. drug codes), required temporal `scope` (`ever` / `window` with `withinDays` / `latest` with `withinDays`), and optional `subField` (`select-segmented` / `text` / `number`) for qualifier capture. Question keys constrained to Pryv content-query path grammar `[a-zA-Z0-9_-]+` (no colons, dots, brackets) so `content.answers.<key>.status` queries work against the matching answer event.
- New eventType `questionnaire/answer-v1` in `eventTypes-hds.json`. Patient → doctor: response to a `questionnaire/request-v1`, linked via `requestEventId`. `answers` map keyed by the same question keys; each entry carries a `status` enum (`answered` / `no` / `unknown` / `declined`) with conditional fields per status: `answered` requires non-empty `references[]` (eventIds of typed events that satisfy the question) and allows optional `qualifier` (any shape per the request's subField); `declined` allows optional `reason` (free-text string, coded values deferred to additive extension). Key absence = implicit "not-answered". JSON Schema uses `oneOf` discriminator on `status` with `additionalProperties: false` per branch — invalid status enum values, references on `no`/`unknown`/`declined`, and missing references on `answered` all reject.
- New documentation file `documentation/QUESTIONNAIRE.md` capturing the two-layer model (template/asking + storage in typed events), the `clientData.related.<eventId>: true` keyed-object cross-reference convention (Pryv §7) that writers MUST mirror into for cohort queryability via the indexed `clientData` parameter, atomicity convention (`events.batch` for answer + new typed events; references immutable post-write), update semantics (new event per edit, latest-by-`event.time` wins for prefill), FHIR mirror table (`Questionnaire` / `QuestionnaireResponse` with `answer.reference` and `data-absent-reason` for the negative statuses), and HDS precedents (Plan 45 `message/system-alert`↔`message/system-ack` request/response pair; Plan 53 D3 context-via-substream for per-context isolation).
- Tests in `tests/questionnaire.test.js` (32 new cases) covering eventType registration, Pryv key-grammar enforcement on both maps, request schema (scope variants, subField shapes, additionalProperties rejection), and answer schema (per-status discriminator, references presence/absence rules, qualifier shape, reason on declined).

### Notes
- No new item type added in this release. The questionnaire is a top-level form artifact rendered by hds-forms-js (Plan 71 Phase C), not a field-on-an-item. `src/schemas/items.js` and `src/items.js` are untouched.
- No new per-domain assertion eventTypes — explicit-no/unknown/declined semantics live entirely on `questionnaire/answer-v1`. Cost: "no" answers have no standalone typed clinical record; FHIR `MedicationStatement.status=not-taken` exports are derived at the consumer from the answer event. Plan 71 Decision D8 (2026-06-15).
- The composite item↔eventType validation TODO in `src/items.js` is still deferred to a dedicated data-model session — unrelated to this plan and untouched.

## [1.9.1] - 2026-06-04

### Added (plan 53 phase A — `role: context` flag on context streams)
- New optional `role` field on stream definitions. v1 value: `context`. A `role: context` stream exists purely as a descendant-streamId marker for the D3 context-via-substream mechanic (see `documentation/TREATMENT-PROCEDURE.md`); no itemDef is registered there and consumers should treat it as metadata, not as a data-bearing bucket.
- `treatment-fertility` and `procedure-fertility` tagged `role: context`. Implicit default for all other streams is "data" (no declaration required).
- Field flows through `dist/streamsTree.json` and `pack.json` unchanged — `src/streams.js` parses YAML and re-emits the stream node verbatim; no schema/validation update needed.
- Non-breaking: existing consumers that don't know about `role` ignore unknown fields. Runtime helpers (`hds-lib-js#isContext()`), forms-engine rendering, and webapp/dashboard visual treatment are tracked separately under Plan 53 Phase B.

### Added (STORMM coherence — new `count/mega` eventType)
- `count/mega` eventType registered in `eventTypes-hds.json` — "Millions of units count." Symbol `M#`, label "Megacounts" / "Mégacomptes". Companion to the existing `concentration/megacount-ml`; the stream context defines what is being counted.
- `body-semen-tmc.eventType` retagged from `count/generic` to `count/mega`. The item description already documented megacount storage convention (10⁶ sperm); the new eventType makes the magnitude explicit at the schema layer so external consumers (HL7/FHIR export, third-party converters) interpret values correctly.

### Changed (STORMM coherence — `version: temporary` → `v1` promotions)
- `body-weight`, `body-height`, `fertility-cycles-start`, `fertility-cycles-peak-day` promoted to `version: v1`. All four are de-facto stable (used by every HDS app + multiple bridges); the `temporary` flag had not been updated since their introduction. No schema change.

## [1.9.0] - 2026-06-03

### Added (plan 70 phase E — `tilt` dimension on cervix-position)
- `body-vulva-cervix-position` item bumped `version: v1` → `v2`. Adds an optional fourth composite dimension `tilt` (Straight / Medium / Tilted → 0.0 / 0.5 / 1.0). Position-only (not a fertility signal); RYB-originated — no clinical-coding convention. Old events read identically (eventType name unchanged); new events may carry the optional field.
- `cervix-position/3d-vectors` eventType schema extended with optional `tilt` property (range 0–1). Existing height/firmness/openness unchanged. Description updated to flag tilt as position-only.
- `documentation/CERVICAL-POSITION.md` — Read Your Body added to the value-vocabulary table as the only system surveyed that tracks tilt; new section on the v1→v2 additive extension; tilt row added to the HDS model summary.

## [1.8.1] - 2026-04-30

### Changed (plan 46 — use Pryv-native event.time + event.duration for treatment span)
- `treatment/basic` and `treatment/coded-v1` eventType payload schemas no longer carry `period: { start, end }`. The treatment span is now expressed via Pryv's native event fields: `event.time` = treatment start, `event.duration` = span in seconds (omitted for ongoing / unbounded). Descriptions updated.
- `procedure/basic` and `procedure/coded-v1` eventType payload schemas no longer carry `performed: { date }`. Procedure timestamp uses `event.time` natively; procedures are point-in-time (no `event.duration`).
- `treatment-basic` and `treatment-coded` items declare `duration: { mandatory: false, canBeNull: true, maxSeconds: 315360000 }` (10-year cap) — matching the convention used by `fertility-cycles-start`, `fertility-cycles-fertile-window`, `fertility-pregnancy`. Procedure items intentionally omit the `duration` block since they're point-in-time.

### Notes
- Non-breaking change: `period` and `performed` were both optional and never required by clients; existing events that contain them still validate (JSON-schema defaults to `additionalProperties: true`). New writers should target the Pryv-native fields instead.
- Trigger: the `datasource-search` companion-fields renderer in hds-forms-js auto-generated plain-text Start / End inputs from the previous `period.{start,end}` payload schema. User vetoed shipping those text-only inputs; canonical Pryv mapping (`event.time` + `event.duration`) is the right place. Form-engine duration UI is a separate future plan; Plan 46 forms today omit `event.duration` (= point-in-time / Flavour A).

### Added (plan 46 — documentation)
- `documentation/TREATMENT-PROCEDURE.md` — canonical reference for the new subdomains, the basic+coded item pair, the procedure findings array, and the **context-via-substream resolution mechanic (D3)** with a worked STORMM IVF intake example, the cross-tree context naming convention, and FHIR / SNOMED / LOINC cross-walk.
- `documentation/TAGS.md` — deferred-design reference for the future `tags/` root: `tags/hds/*` controlled vocabulary + `tags/user/*` custom namespace, never `streamIds[0]`. Captures rationale, use cases, and integration points so a follow-up plan can pick it up without revisiting the design.

## [1.8.0] - 2026-04-30

### Added (plan 46 — treatment & procedure subdomains + context-via-substream)
- Two new top-level streams in `definitions/streams/`: `treatment.yaml` (`treatment` parent + `treatment-fertility` context child) and `procedure.yaml` (`procedure` parent + `procedure-fertility` context child).
- Four new itemDefs in `definitions/items/`: `treatment-basic`, `treatment-coded` (both registered at `treatment`); `procedure-basic`, `procedure-coded` (both registered at `procedure`). Mirrors the existing `medication-intake-basic` / `medication-intake-coded` pair pattern; the basic+coded duo is the v1 surface for both subdomains, with no per-domain named-leaf items.
- Four new eventTypes in `definitions/eventTypes/eventTypes-hds.json`: `treatment/basic`, `treatment/coded-v1`, `procedure/basic`, `procedure/coded-v1`. Treatment payloads carry `name` / `regimen.{label,codes}`, optional `count` (Flavour A), optional `period.{start,end}` (Flavour B). Procedure payloads carry `name` / `procedure.{label,codes}`, optional `performed.date`, optional `count`, an open-vocabulary `findings[]` array, and `notes`.
- Two new datasource declarations in `definitions/datasources/`: `treatments.yaml` and `procedures.yaml` exposing `datasets://treatment` and `datasets://procedure` for the coded variants. Datasets-service implementations land in Slice 2.
- Helpers in `src/streams.js`: `getAncestorsById(id)` returns the chain `[id, parent, …, root]`; `isDescendantOf(candidate, ancestor)` validates context membership.
- `findItemForEvent(eventType, streamId)` in `src/items.js` — implements the **context-via-substream resolution rule (D3)**: direct `(streamId, eventType)` match first; on miss, walk parents until the closest ancestor with a registered itemDef matches.

### Notes
- Same closest-ancestor walk-up algorithm as `hds-lib-js` Plan 45 (`resolveStream.ts` clientData lookup) and `HDSModelAuthorizations` (parent-covers-child de-dup) — D3 is the third application of the same principle, applied at the data-model itemDef layer.
- `streamId` schema stays singular. Multi-streamId tagging is reserved for the future `tags/` root (deferred per Plan 46 §2.9, documentation only).

## [1.7.0] - 2026-04-28

### Added (plan 52 — hds-react-timeline integration in hds-webapp)
- New app-stream declaration `webapp-settings` in `definitions/appStreams.yaml` (`suffix: webapp-settings`, `eventType: settings/hds-react-timeline`). Resolves under any client app's `appStreamId` (e.g. for hds-webapp: `app-client-dr-form-webapp-settings`). Holds one event per feature, distinguished by `eventType` (e.g. `settings/hds-react-timeline`); single recurring event per type, updated in place. Display category `system`.

## [1.6.0] - 2026-04-28

### Added (plan 45 — custom fields & system stream in appTemplates)
- Two new event types in `definitions/eventTypes/eventTypes-hds.json` for the system-stream feature:
  - **`message/system-alert`** — operator → user notification carrying `{ level: 'info'|'warning'|'critical', title, body, ackRequired?, ackId? }`. Used on the account-level `app-system-out` stream.
  - **`message/system-ack`** — user → operator acknowledgement carrying `{ ackId, ackedAt, userNote? }`, paired with its originating alert by `ackId`. Used on `app-system-in`.
- Two new app-stream declarations in `definitions/appStreams.yaml`: `system-out` (eventType `message/system-alert`) and `system-in` (eventType `message/system-ack`). These describe the account-level system-stream pair provisioned once by the user's HDS-aware client app.
- New `documentation/CUSTOM-FIELDS-AND-SYSTEM.md` covering the data-model perspective: which eventTypes are reused for custom fields (none new — `note/txt`, `note/html`, `activity/plain`, `date/iso-8601`, `count/generic`), the two new `message/*` impls for system streams, and pointers to the runtime mechanics in `hds-lib-js`.
- Tests in `tests/customFieldsAndSystem.test.js` covering the new eventTypes, appStream declarations, and pack.json registration.

### Notes
- **No new eventTypes for custom fields.** Templates' `customFields[]` declarations carry their typing inline on each stream's `clientData.hdsCustomField[<eventType>]`, reusing the existing storage-shape eventTypes. The runtime parent-chain validator walk lives in `hds-lib-js` (Plan 45 Phase 3).
- **No `data-model/src/items.js` changes.** That file is a build-time loader for canonical item definitions; runtime validation against `clientData.hds*` declarations is a `hds-lib-js` concern.

## [1.5.0] - 2026-04-28

### Added (plan 50 — deprecated itemdef policy)
- `deprecated: { type: 'boolean' }` (optional) recognised in `src/schemas/items.js`. Round-trips through `pack.json`.
- Contract documented in `AGENTS.md` § "`deprecated: true` on items": flag means item is kept (existing events keep validating + rendering) but not used for new data points. Consumer apps MUST filter deprecated items out of discovery / picker UIs (form builders, item picker sheets, data-model browser); the resolution layer (`itemsDefs.forKey` / `forEvent`) MUST still return deprecated items so readers can render existing events.

## [1.4.0] - 2026-04-28

### Added (plan 48 — cyclefeminin import)
- `body-vulva-mucus-inspect-count` (`count/generic`, `repeatable: once`) — companion item in the `body-vulva-mucus-inspect` stream that captures the daily count of cervical-fluid self-observations. Creighton FertilityCare protocol mandates this count alongside the most-fertile observation of the day; reusable across any future Creighton/FertilityCare/Billings importer or app.
- `deprecated: true` flag added to three items (`body-vulva-mucus-stretch`, `body-vulva-wetness-feeling`, `fertility-cycles-charted-count`) — flag-only at this stage; formal contract (schema validation, `pack.json` surfacing, consumer-app handling) tracked under plan 48 phase 6.

## [1.3.2] - 2026-04-27

### Changed
- `wellbeing-self-rated-health` slider gains `display.suffix: { en: "/100", fr: "/100" }` so the EQ VAS readout, ARIA `aria-valuetext`, and the diary list (via `eventToShortText`) all show `"73 /100"` instead of just `"73"` or the raw `"0.73"`. Storage unchanged (raw 0..1 ratio/proportion).

## [1.3.1] - 2026-04-27

### Changed
- Item descriptions trimmed to short, patient-facing text (no spec/scale/instrument leakage). Affects `wellbeing-self-rated-health`, `wellbeing-mental-distress*`, `function-mobility`, `function-self-care`, `function-usual-activities`, `symptom-pain-severity`, `body-vulva-cervix-position`, `body-vulva-menstrual-cup`, `fertility-cycles-average-length`, `fertility-cycles-average-period`, `profile-avatar`. Full clinical/spec context retained in `documentation/` and per-item `references:` blocks.

## [1.3.0] - 2026-04-24

### Added (plan 44 — EQ-5D-5L PRO integration)
- New `function/` top-level stream with children `function-mobility`, `function-self-care`, `function-usual-activities` (ICF Activities & Participation — `d450`, `d510`/`d540`, `d630`/`d845`/`d920`).
- New items on the canonical 5-level severity scale (`ratio/proportion` with hooks `0.0 / 0.25 / 0.5 / 0.75 / 1.0`):
  - `function-mobility`, `function-self-care`, `function-usual-activities` — EQ-5D-5L D1–D3, WHODAS, SF-36 PF, PROMIS Physical Function, Barthel, Katz.
  - `symptom-pain-severity` (new child under existing `symptom-pain`) — overall pain intensity (VRS-5 / NRS / PROMIS Pain Intensity / SF-36 BP compatible).
  - `wellbeing-mental-distress` (combined), `wellbeing-mental-distress-anxiety`, `wellbeing-mental-distress-depression` — covers EQ-5D-5L D5 (combined), K6/K10, WHO-5 inverse, plus splitting PROs GAD/PHQ/HADS/DASS-21/PROMIS.
- `wellbeing-self-rated-health` — EQ VAS / SF-36 GH / PROMIS Global01 / SF-1 / NHIS-MEPS SRH. Uses new `type: slider` with `display.multiplier: 100` (raw 0..1 storage, 0..100 shown).
- **New `type: slider` field type** on the item schema — numeric input with `min`, `max`, `step`, optional `slider.{orientation, labels, display{multiplier, precision, suffix}}`. Enables VAS-style inputs and any bounded-range slider UI, separating storage (raw value) from display (multiplier/precision/suffix). Validator accepts slider for any numeric eventType.
- `documentation/DESIGN-NOTES.md` — new "Scale hook placement" subsection: `ratio/*` hooks must match semantic anchors of competing scales (ICF, EQ-5D, PROMIS, HealthKit), not even distribution. Canonical placements for 5-level, 4-level (subset), 3-level, 11-level severity families.
- `documentation/FUNCTION.md` — companion doc for the new `function-*` domain covering ICF alignment, WHODAS/EQ-5D/PROMIS/SF-36/Katz/Barthel mappings, and design decisions.
- `AGENTS.md` (repo root) — primer for future agents covering architectural principles, the scale-hook rule, reuse-first examples, anti-patterns, file orientation, and cross-system reference library.

### Changed (plan 44)
- `documentation/SYMPTOMS.md` severity-mapping table: Apple HealthKit 4-level placement updated from `0.0 / 0.33 / 0.66 / 1.0` (even distribution) to `0.0 / 0.25 / 0.5 / 1.0` (subset of the 5-level canonical scale). Not a breaking change — the severity extension was never implemented. Round-trip analysis in plan 44 research notes.
- `documentation/SYMPTOMS.md` decision #2 split into "transient mood tags" (→ `wellbeing-mood`, unchanged) vs "validated distress-severity ratings" (→ the new `wellbeing-mental-distress*` items). Hybrid sources (Mira's `symptoms.Anxiety` with optional `level`) map to the severity items.

### Added (earlier, prior to plan 44)
- Body temperature stream (`body-temperature`) and `body-temperature-basal` item (`temperature/c`) — basal body temperature for fertility charting.
- `body-vulva-menstrual-cup` item under `body-vulva` stream (`ratio/proportion`, light/moderate/heavy fill levels).
- Cognitive symptom stream (`symptom-cognitive`) and `symptom-cognitive-focus-difficulty` item — difficulty concentrating (SNOMED CT 76039006).
- `symptom-pain-muscle` item under existing `symptom-pain` stream — muscle / joint pain.
- `fertility-cycles-average-length` and `fertility-cycles-average-period` items (`time/d`, `repeatable: once`) — profile-level cycle/period length metrics.

All new items added in support of the FEMM bridge (plan 33).

## [1.2.0] - 2026-03-23

### Changed
- Convertible eventType schemas (`mood/5d-vectors`, `vulva-mucus-inspect/9d-vector`): content now uses `{ vectors, source? }` wrapper with documented source provenance block
- `medication-intake-basic` v3: `doseUnit` changed to select (9 options: tablet, drop, puff, mg, μg, ml, etc.), `route` changed to select (13 options: oral, sublingual, topical, IV, IM, SC, etc.). All labels localized (en + fr).

## [1.1.0] - 2026-03-19

### Added
- Converter engine definitions for cervical-fluid (11 methods, 9 dimensions) and mood (2 methods, 5 dimensions)
- Build pipeline for `dist/converters/` output (pack.json, per-item index.json and pack-latest.json)
- New eventType `vulva-mucus-inspect/9d-vector` for 9D vector observations
- `convertible` item type support in schema validation

### Changed
- `body-vulva-mucus-inspect` itemDef: type `convertible` with converter-engine block
- `wellbeing-mood` itemDef: type `convertible` with converter-engine block
- Deprecated `vulva-mucus-inspect/v0` eventType

## [0.5.0] - 2026-03-17

### Added
- Physical activity stream, items, and cross-system documentation
- Postpartum and miscarriage bleeding items under body-vulva-bleeding
- Expanded symptom model with clinical categories
- Nutrition stream
- Cervical position cross-system research documentation
- Cervical position and mood composite items with `canBeNull` support
- Wellbeing stream with sex-drive item
- Profile-avatar and profile-display-name definitions
- Skin items (body-skin-*) and mood/skin research docs
- Symptom stream hierarchy and items for Mira daily log symptoms
- `ratio/proportion` event type
- `test-result/scale` event type, fertility test items (OPK, pregnancy)
- `protected` option for fertility-sexual-activity (Mira bridge)
- Settings definitions to data model
- Unit conversion compilation to build pipeline
- Reminder configs to item definitions
- `medication/prescription-v1` event type with frequency/times-period

### Changed
- Redesigned `medication/basic` event type
- Updated bleeding model
- Renamed setting event types to kebab-case for Pryv API compatibility
- Migrated repeatable values to ISO 8601 format
- Bumped Node engine to `>=24`

### Fixed
- Fixed profile-avatar: use variations instead of `picture/*` wildcard
- Fixed `localizeFields` recursing into displayFields
- Removed note field from `medication/coded-v1` intake

## [0.4.0] - 2026-02-27

### Added
- Data source medication intake definitions
- Better medication model

## [0.3.0] - 2026-02-12

### Changed
- Migrated linting to ESLint 9 + neostandard
- Adopted HDS style system: palette class, Google Fonts

### Added
- Event type definitions packaged for consumption

## [0.2.0] - 2026-01-23

### Added
- Urine hormones to index
- Fertility items (hormones, cycles)

### Changed
- Updated variations schema

## [0.1.0] - 2025-09-24

### Added
- Medication model (step 1)
- Item references from streams
- Stream listing HTML page
- Select possible values display
- Live birth to pregnancy model
- Bleeding and wetness/wiping items
- Form schema task

## [0.0.1] - 2025-05-26

### Added
- Initial release
- YAML-based health data model definitions
- Stream hierarchy with items
- JSON schema generation
- Test suite for model validation
- Documentation site with CNAME
- Body weight translations
