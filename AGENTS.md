# Agent primer — HDS data-model

This file orients future agents (Claude or others) working on the `data-model` repo. Read `README.md` for what the repo *is*; read this file for the **design principles and conventions** you need to hold in mind before adding or modifying items, streams, or eventTypes.

Always also read:
- `documentation/DESIGN-NOTES.md` — item design principles (now includes scale hook placement).
- `documentation/SYMPTOMS.md`, `MOOD.md`, `CERVICAL-POSITION.md`, `MENSTRUAL-CYCLE.md`, `PHYSICAL-ACTIVITY.md`, `SKIN.md`, `BLOOD-CHEMISTRY.md`, `LIFESTYLE.md`, `PROFILE.md`, `CONDITION.md`, `ALLERGY.md`, `IMMUNIZATION.md`, `FINDING.md`, `NUTRITION.md`, `FAMILY.md`, `SYNC-STATUS.md`, `CONSENTS.md`, `HEALTH-LINKS.md`, `DOCUMENTS.md`, `ENCOUNTER.md`, `MEDICATION.md`, `SUPPORT.md`, `RESEARCH.md`, `GENETICS.md`, `FUNCTION.md`, `TREATMENT-PROCEDURE.md`, `QUESTIONNAIRE.md` — per-domain design decisions and cross-system mappings. **Every active domain now has one.**
- The cross-cutting references: `documentation/FHIR-MAPPING.md` (the `fhir:` block on items, SMART scopes, import), `L10N.md` (where each locale's texts live), `TERMINOLOGY.md` (which code lookups may leave the machine), `CORRECTIONS.md` (a professional's correction of an entry, `entry-corrections` root), `CUSTOM-FIELDS-AND-SYSTEM.md` (template-scoped custom fields, the system stream, `*-cmc` sub-envelopes) and `TAGS.md` (the `tags` root, a deferred design, not implemented).
- `documentation/PROVENANCE.md` — the index of HDS `clientData` keys (`hdsInstrument`, `related.<eventId>`, `sourceKey`, `hdsBasis`, `hdsSourceAnchor`, `hdsExtraction`, …): read it before adding one. New keys are `hds`-prefixed. A key with a closed object shape gets its JSON Schema in `src/schemas/clientDataKeys.js`, tested under both flavours and published as `json-schemas/<key>.json`.
- `documentation/HDS-READER.md` — the HDS Reader's dialogue type `message/hds-reader-v1` (on the Reader's own app tree, not a model stream) and the provenance keys on each value it writes. It is the first eventType whose schema has a root `oneOf` (one closed branch per `content.kind`) and no root `properties`: a tool that reads `schema.properties` to list an eventType's fields finds none there and must walk the branches. Superseded (4.22.0) by `documentation/CONVERSATION.md`: `message/hds-conversation-v1` (same root `oneOf` pattern) in the `explicitGrantOnly` root `conversation-items`, and the conversation alerts, whose `hds` block is a published schema (`src/schemas/conversationAlert.js`) because the cores do not validate it.
- `documentation/APP-DESCRIPTION.md` — how HDS apps name the app holding an access: the `hdsApp` pointer, the `hds-app-manifest` (schema `json-schemas/hds-app-manifest.json`), the catalogue's vouching and the trust rule.
- `documentation/ELIGIBILITY.md` — the eligibility test of a study: the published request schema (`src/schemas/eligibilityRequest.js`), evaluated on the person's device by hds-lib `researchEligibility`, and `research/eligibility-band-v1`.
- `documentation/PARTIAL-DATES.md` — partial and approximate dates (`hdsTimePrecision`): cross-domain, applies to any event whose date is known only to the month or the year.

---

## Core architectural principles

### 1. Items are the vocabulary — domain-named, source-agnostic, reusable

Every item (`body-weight`, `symptom-pain-headache`, `wellbeing-mood`, `nutrition-appetite`) is a **reusable clinical concept**. Item keys use kebab-case domain/body-system names — **never prefixed with an app, bridge, or questionnaire**.

- ✅ `function-mobility`, `symptom-pain-severity`, `wellbeing-mental-distress`
- ❌ `<bridge>-appetite`, `<pro>-mobility`, `<vendor>-pain`, `<questionnaire>-anxiety`

The same clinical concept should have **one** HDS item, regardless of which app / bridge / form / PRO introduced it. Creating questionnaire-prefixed or source-prefixed copies forks the vocabulary and makes cross-source analytics impossible.

### 2. One item = one `streamId` + one `eventType`

Enforced by the item loader (`src/items.js:103`). The pair `streamId:eventType` is the storage identity of an item and cannot collide across items.

Items may define `variations.eventType` (e.g. kg vs lb for body weight) — these are rendered as unit pickers, not as alternative items. A value is stored in the unit it was entered or printed in, never converted at write time; the one exception (4.100.0) is an exact power-of-ten rescale into another unit of the same item, allowed only by that item's own allow-list `number.rescale` (never per unit globally; ×60 time conversions and drinks → grams never qualify), the printed value and unit kept in `clientData.hdsRescaledFrom` (4.101.0; `content` wins, readers check the key against the list, `documentation/PROVENANCE.md`), and every entry pinned by `[RESCALE-SCHEMA-3]`: `documentation/BLOOD-CHEMISTRY.md` § Units. The list is checked against the unit each option **stores**, on an item exported as a `quantity` or (4.107.0) a `scaled-quantity`, whose rendered unit is not a stored one (`body-height` renders `length/m` in `cm`, so `cm` is a rescale into it and `m` its own option); it also carries the exact m → ft factor in `unitConversions` (1 ft = 0.3048 m, the `definitions/conversions/length.yaml` figure), so its `number.plausible` envelope on ft derives from the m one. When the units of one item need an analyte-specific factor to be compared (lab values), the item carries `unitConversions` (factors with a citable `source`, and the pairs that are `notConvertible`): see `documentation/BLOOD-CHEMISTRY.md` § Unit conversions.

### 3. EventTypes describe **shape**, not questions

`ratio/proportion` (0..1), `activity/plain` (boolean presence with duration), `mass/kg`, `temperature/c`, `mood/5d-vectors`, `cervix-position/3d-vectors`. They describe units and JSON Schema shape — not clinical questions.

The same eventType is reused by many items. Adding a new eventType is rare and needs a clear reason.

### 4. Streams are a clinical-domain tree

`body-*`, `symptom-*`, `wellbeing-*`, `activity-*`, `fertility-*`, `nutrition-*`, `lifestyle-*`, `medication-*`, `profile-*`, `family-*`, `genetics-*`. Mirrors body systems / function domains, close to SNOMED CT and ICF categorisations.

**Eight non-clinical roots besides `profile`: `sync-status` (3.13.0), `consents` (plan 91), `documents` (3.25.0), `encounter` (3.34.0), `document-shares` (3.37.0), `hds-support` (3.38.0), `hds-research` (research invitations and eligibility tests, [`documentation/RESEARCH.md`](documentation/RESEARCH.md)) and `health-links` (4.95.0).** `sync-status` holds a connector's user-visible status — one `type: system` item, `sync-status`, and one `role: context` leaf per connector (`sync-status-mira`, …). Partner-named *streams* are accepted there because the leaves are D3 context markers, not vocabulary; partner-named *item keys* stay forbidden (§1). See [`documentation/SYNC-STATUS.md`](documentation/SYNC-STATUS.md).

`consents` holds the account-level consent record: one `type: system` item, `consent-record`, append-only, written by the account app with the personal token and requested by no app. See [`documentation/CONSENTS.md`](documentation/CONSENTS.md).

`health-links` holds the SMART Health Links the person made (plan 133): one `type: system` item, `health-link` on `health-link/shl-v1`, one record per link on the root (no child), created and later deleted by the person's app, updated only by the link service (hds-shl), the encrypted summary as attachments. Requested by no app: only her own apps and each link's shared access (`contribute` on the root) name it. `explicitGrantOnly` (no `*` grant reaches it, so a `*` access at contribute or manage cannot reset a passcode budget or delete a record before its accesses); never in `fhirScopes`. See [`documentation/HEALTH-LINKS.md`](documentation/HEALTH-LINKS.md).

`documents` holds medical documents on `file/xds-v1`; its `type: attachments` item is `document` (3.29.0; DOCUMENTS.md). A document's kind and theme are its class and type codes, never a child of a clinical root (such a child would be covered by every grant on that root). Its own children (4.35.0: `documents-clinical`, `documents-admin`, `documents-admin-insurance`) carry access only, hold no item, and are named by the `stream` of a kind (documentKinds): a new child or a changed `stream` changes who reads documents, so it is a Fable-reviewed decision. A child's id is its parent's plus `-` and one word without a dash: hds-lib reads the ancestors from the id when the pack it has does not know the stream. Since 4.2.0 the item carries a `DocumentReference|clinical-note` `fhir` block (type from the content, translated to LOINC for US Core), so the root is the grant of that SMART scope. See [`documentation/DOCUMENTS.md`](documentation/DOCUMENTS.md).

`encounter` holds care visits and the providers involved: one consent unit whose root and `encounter-provider` hold no item, with three leaves, `encounter-visit` (`encounter/visit-v1`), `encounter-provider-person` (`provider/practitioner-v1`) and `encounter-provider-organization` (`provider/organization-v1`), each a `composite` item. One FHIR resourceType per leaf, so each can later get its own SMART scope. Event ids in content are mirrored in `clientData.related` (a MUST, PROVENANCE.md); providers are deduplicated by `clientData.hdsGln` / `hdsZsr`. See [`documentation/ENCOUNTER.md`](documentation/ENCOUNTER.md).

`document-shares` holds per-relationship share children that the person's app creates (`share-` + 12 base36, name = id, `clientData.hdsDocumentShare`), each granted to one contact: `read` for the documents the person shares, `create-only` (blind) or `contribute` (an uploader, 4.35.0) for the documents the contact may send. The root is never granted as a whole, and **no item sits anywhere in the subtree** (a first): a shared document stays on its documents stream and resolves through it. See [`documentation/DOCUMENTS.md`](documentation/DOCUMENTS.md).

`hds-support` is a consent anchor and holds nothing, ever: no item, no child, no event. The HDS support invite requests `read` on it because a CMC invite needs one permission and the relationship is messages only, so whatever were written there, the support group would read. It is the first stream with localised `label` / `description` for consent screens. The conversation state lives on the group's account as `support/conversation-v1`, which holds no email address (the support service keeps it).

**One special-category root: `genetics` (3.43.0)**, the first root with **`explicitGrantOnly: true`** (root only, boolean, checked by `src/streams.js`): an access covers it only when it names `genetics` or a child, never through `*` or a grant on another root. Consumers enforce it (a `*` consent request is expanded into the model roots minus the marked ones; a `level: none` mask only on directly minted accesses). The root holds no item; its leaf `genetics-variant` carries the `type: imported` item `genetics-variant` on `genetic-variant/coded-v1`. No `fhir` block, so no SMART scope reaches it. See [`documentation/GENETICS.md`](documentation/GENETICS.md). **A second marked root, `questionnaire` (4.12.0, plan 115):** not a special category by itself, but its answer stream is a cross-topic sink (a yes on a question about a genetic test says such a result exists), so it is granted on purpose only; every SMART request that reaches one of its two grant roots offers that root unticked, as a row of its own: `questionnaire-answer` (`patient/*.rs`, `patient/QuestionnaireResponse.rs`) and, since 4.13.0, `questionnaire-request` (`patient/*.rs`, `patient/Questionnaire.rs`). The marked roots are `genetics`, `questionnaire`, `conversation-items`, `hds-research`, since 4.47.0 `other-names` (her other names, kept out of a `profile` grant: a root because the marker is root-only; [`documentation/PROFILE.md`](documentation/PROFILE.md) § Other names), since 4.72.0, `reader-checks` (a professional's record of each chart checked for another person with HDS Reader, plan 128 D70: written by apps, no item, no child; [`documentation/GENETICS.md`](documentation/GENETICS.md) § `explicitGrantOnly`) and, since 4.95.0, `health-links` (the SMART Health Links the person made, non-clinical: kept from `*` accesses that could rewrite or delete the records; [`documentation/HEALTH-LINKS.md`](documentation/HEALTH-LINKS.md)).

**Stream schema** (`src/streams.js`): `id` and `name` are required; `role: context` marks a context leaf; `label` and `description` are optional, and when present each is an object with non-empty `en` and `fr` strings, with `label.en` equal to `name` (`checkLocalisedNames`, test `[SUPP-STR-3]`); a stream no single active item speaks
for (none, as on roots and intermediate streams, or several) **must** carry a `label`, since consent screens name it by
that (test `[STRL-1]`, 4.4.0); a stream one item speaks for may carry one too, which names it as the parent in a child's
consent row while its item still names it alone (`documents`: "Medical documents › Clinical documents", 4.55.1);
`explicitGrantOnly` is optional, a boolean, allowed on a root only (`checkExplicitGrantOnly`, test `[GEN-STR-3]`); `consentOptIn` is optional, a boolean (`checkConsentOptIn`), and `checkFhirScopes` holds it to a grant root of a scope key outside any `explicitGrantOnly` root and any other `consentOptIn` stream (test `[FHIR-SCOPE-24]`, plan 133): a SMART consent offers the stream unticked, with no Pryv `*` exclusion ([`documentation/FHIR-MAPPING.md`](documentation/FHIR-MAPPING.md) § SMART scopes); one whose subtree holds other mapped streams needs a `description` in every language of the pack (`checkConsentOptInDescriptions`, run by `npm run build`, test `[FHIR-SCOPE-28]`). See [`documentation/SUPPORT.md`](documentation/SUPPORT.md).

**Do not create questionnaire-branded streams** (e.g. `questionnaire-eq5d5l`). The `questionnaire` root (4.12.0) is not one: it holds the asking and answering act (`questionnaire/request-v1`, `questionnaire/answer-v1`), never a data point. Each data point lands in its clinical-domain stream; the questionnaire's identity lives in the *form template* (a `CollectorRequest` constructed via [hds-lib-js](https://github.com/healthdatasafe/hds-lib-js)'s `appTemplates.CollectorRequest` / `CollectorSection`), not in `data-model`.

**Plan 71 (v1.10.0) — questionnaire request/answer event pair.** Plan 71 adds two eventTypes to support explicit yes / no / unknown / declined patient answers without forking the canonical clinical-domain vocabulary: `questionnaire/request-v1` (what was asked; written into the patient's account by the patient's own app, no event travels between accounts: a questions map keyed by stable [a-zA-Z0-9_-]+ keys, each referencing an existing HDS item via `itemRef` with a temporal `scope` and optional `subField` qualifier) and `questionnaire/answer-v1` (what was answered; it stays in the patient's account, nothing sends it to the requester: a per-question `status` enum with `oneOf` discriminator). Canonical clinical records remain in their typed items (`medication-intake-coded` on `medication/coded-v1`, `body-weight` on `mass/kg` or `mass/lb`, `fertility-cycles-start`, …) — the answer event references them. Documented at [`documentation/QUESTIONNAIRE.md`](documentation/QUESTIONNAIRE.md); cross-reference convention `clientData.related.<eventId>: true` (Pryv §7 keyed-object) makes cohort queries direct. **No per-domain assertion eventTypes** (`medication/exposure-assertion-v1` was rejected) — the explicit-no / unknown / declined semantics live entirely on the answer event; FHIR `MedicationStatement.status=not-taken` exports are derived at the consumer. Do not invent new per-domain assertion eventTypes; if the rare case calls for it (a clinical record needing standalone existence outside any questionnaire), bring the design back to a plan first.

### 5. Apps and health data live in different dimensions

App-contextual content (notes, chat, service messages) is declared in `definitions/appStreams.yaml` and attaches under each bridge's `{appStreamId}` at runtime. Health data — observations, measurements, PRO responses — lives in the main stream tree.

A bridge that captures health data (for example, a fertility-tracker bridge importing appetite → `nutrition-appetite`) does **not** get a copy of the item under its app stream. The appetite observation lands in `nutrition-appetite`, full stop.

### 6. Cross-method convertibility uses converter engines

When multiple observation methods measure the same underlying construct (e.g. 15 different cervical-fluid charting methods, multiple mood taxonomies), use `type: convertible` with a `converter-engine` block. Existing engines: `converters/cervical-fluid/`, `converters/mood/`. Both use a weighted N-dimensional vector space with Euclidean-distance matching.

This is not about questionnaires. It is about sources / methods of observation converging on a single normalized representation.

**Versions.** The build publishes `pack-{version}.json` per converter version (`converter/vN.yaml`); its methods are the
newest `models/<method>/vM.json` with M ≤ N, each tagged `modelVersion`. The index (`converters` in `pack.json`) lists
`versions`; hds-lib 2.60.0+ fetches the highest it supports (its `SUPPORTED_CONVERTER_VERSIONS`), never a newer one.
`pack-latest.json` is the v0 pack without `modelVersion`, frozen: hds-lib before 2.60.0 reads only that URL.

- Translations of a method are not in the packs: `converters/{key}/l10n-{locale}.json` (`documentation/L10N.md`) holds them
  and may change; `en` and `fr` stay frozen with the pack.
- **A published pack never changes.** `tests/fixtures/converter-packs.sha256.json` pins each one and `scripts/deploy.sh`
  refuses a build that changes a deployed pack. So any method change (a label, a new option, a vector, a new method) is
  a new model version **and** a new converter version of the same name, never an edit of a published file; the build
  refuses a model version with no converter version. Model versions are sparse: a method's next version may be v3.
- **A new pack starts with no translations**: they are keyed by the published file name, and the build skips a pack
  without a block silently. Copy the previous pack's block in `definitions/l10n/{locale}.json` to
  `converters/<key>/pack-vN.json` (then translate what the new version adds), or es / it / pt-BR / de readers get English.
- A new converter version keeps the dimensions and weights of the previous ones unless it says otherwise, so vectors
  stored under `engineVersion` v0 and v1 are comparable. `source.modelVersion` names the method file that produced the
  code (`models/<source.key>/<modelVersion>.json`).
- An item's `converter-engine.version` is the engine's initial version, not the pack selector.
- Creighton v1 / converter v1 (plan 131) is the first case; hds-lib supports it from 2.60.0. Creighton v2 / converter
  v2 (plan 136) adds only `notFor: ['0']` on the frequency annotation; hds-lib supports it from 2.77.0. Creighton v3 /
  converter v3 (plan 136) changes only `produce`: the 11 incomplete codes off, `6CL`, `8KL`, `8CKL`, `6PY` on; hds-lib
  supports it from 2.82.0. Marquette model v4 / converter v4 adds the options `L`, `H`, `P` (Low / High / Peak), each
  the centroid of the 1 to 8 values it stands for, `produce: false` and `offer: false`; it needs an hds-lib whose
  `SUPPORTED_CONVERTER_VERSIONS` reads v4. A model version takes the name of its converter version (Marquette goes
  v0 → v4): named v1, it would enter the frozen packs v1 to v3.

### 6b. ⚑ `description` is short, and written for the end user

**An item's `description` is user-facing UI text, not a spec note.** It is rendered directly under the field label in every consuming app, to a patient or a clinician — not to the person maintaining this repo. Keep it to **one short sentence**.

- ✅ `How you rate your health overall.` (`wellbeing-self-rated-health`)
- ✅ `Iron stored in your body.` — plain, one line, tells the user what they're recording
- ❌ `Fraction of spermatozoa with normal morphology (Kruger strict criteria). Stored as a 0..1 ratio.` (`body-semen-morphology-normal` — long, clinical, and leaks storage detail into the UI)

**Never put in a `description`:**

- **Storage/encoding detail** (`Stored as a 0..1 ratio`, `— IU/L`, eventType names). Units come from the eventType's `extras.symbol` or `display.suffix`; the scale is the eventType's business. A user reading "stored as a 0..1 ratio" learns nothing they can act on.
- **Assay / method minutiae**, unless the user must act on it (`Kruger strict criteria`).
- **Rationale, provenance, or cross-system mapping.** Those belong in `devNotes`, the domain doc under `documentation/`, or the encoding refs (`loinc:` / `snomed:`).

If a maintainer needs to know something, it goes in **`devNotes`** (a schema field that exists for exactly this) or the domain doc — never in text shown to a patient.

`item.label`, `item.description`, and each `option.label` are the **canonical**, generic, reusable wording. They are rendered directly by readers and by [hds-forms-js](https://github.com/healthdatasafe/hds-forms-js) when no override is provided.

A select option may also carry **`clinicalDescription`** (4.89.0): the clinical wording of a scale whose `label` is plain, person-facing words (`fertility-ttc-tta`: the TTA/TTW/TTC text). It is for clinicians and exports, **never shown to the person by default**: a form renders `label` only (unlike a slider `labels[n].description`, which is a tooltip).

Form-specific wording (e.g. EuroQol's first-person sentences for EQ-5D-5L) lives in the **form template**, not in `data-model`. Templates carry per-itemKey overrides on the `CollectorRequest.sections[].itemCustomizations[itemKey].labels` bag (defined by [`appTemplates.ItemLabels`](https://github.com/healthdatasafe/hds-lib-js/blob/main/ts/appTemplates/itemLabels.ts) in hds-lib). Renderers prefer the override; in their absence they fall back to the item's canonical wording.

This means: do **not** add questionnaire-specific wording to items. Add the generic wording to items here, and have the form template override it for that questionnaire's licensed phrasing.

---

## The `ratio/*` scale hook placement rule

When an item uses `ratio/proportion` (or any `ratio/*` eventType) with discrete `select` options, hook values **must** be chosen to align with the semantic anchors of established competing scales — not by evenly distributing N points across [0, 1].

See `documentation/DESIGN-NOTES.md` → "Scale hook placement" for the full rule, canonical placements, and anti-patterns.

**Headline placements (memorise these):**

| Scale levels | Hooks | Covers |
|--------------|-------|--------|
| 5-level severity | `0.0 / 0.25 / 0.5 / 0.75 / 1.0` | EQ-5D-5L, PROMIS 5-level, VRS-5, ICF, WHODAS |
| 4-level severity | `0.0 / 0.25 / 0.5 / 0.75` *(subset of 5-level by label, no `1.0`)* | Apple HealthKit `HKCategoryValueSeverity` |
| 3-level severity | `0.25 / 0.5 / 0.75` | Mild/Moderate/Severe intake screeners, Mira `level` (a "Severe" is `0.75` from any source) |
| 3-level relative | `0.25 / 0.5 / 0.75` | `wellbeing-sex-drive` (deviation from baseline, not absolute severity) |
| 11-level NRS | `0.0 / 0.1 / 0.2 / … / 1.0` | Pain NRS — every other hook aligns with 5-level |

**Anti-pattern: never use `0.0 / 0.33 / 0.66 / 1.0` for a 4-level scale.** "Moderate" belongs at `0.5`, not `0.66`.

**Documented exception: the bleeding scale.** `body-vulva-bleeding` (`0.0 / 0.08 / 0.20 / 0.35 / 0.55 / 0.75 / 0.95`:
Moderate at `0.55`, nothing at `1.0`) and `body-vulva-menstrual-cup` (`0.35 / 0.55 / 0.75`, the same hooks for Light,
Moderate, Heavy) do not follow the severity placements above. The hooks approximate flow volume, not a severity
family (`DESIGN-NOTES.md` § Exceptions; `MENSTRUAL-CYCLE.md` § Design Rationale), and every flow source maps onto them by
label. Option values are permanent, so they stay; do not copy this placement to a severity item.

---

## ⚑ `ratio/generic` stores an OBJECT, and the model owns the denominator

**`ratio/proportion` and `ratio/generic` are not interchangeable.** `ratio/proportion` stores a bare
number in `[0, 1]`. **`ratio/generic` is a legacy Pryv type whose schema is an object with two required
properties:**

```json
{ "type": "object",
  "properties": { "value": { "type": "number" }, "relativeTo": { "type": "number" } },
  "required": ["value", "relativeTo"] }
```

So when a `select` item declares `ratio/generic`, its `options[].value` entries are **numerators**, not
the stored content. What a consumer must store is:

```js
content = { value: <the chosen option value>, relativeTo: <the item's denominator> }
```

**The denominator is `max(option values)`, and since 3.9.0 the model derives, validates and publishes
it as `ratioRelativeTo` on the item.** Read that field; never re-derive it and never hardcode it.

```js
const itemDef = model.itemsDefs.forKey('fertility-ttc-tta');
content = { value: chosen, relativeTo: itemDef.data.ratioRelativeTo };   // 10
```

**Why this is a rule and not a convenience** (plan 100, finding F1). The rule previously existed only
in `hds-forms-js` (`src/schema/eventData.ts`), which derives it generically. Consumers that did not
read that source hardcoded the constant instead: `bridge-chartneo` carried `relativeTo: 2`,
`bridge-cycles-files` carries `relativeTo: 10`. Both were correct, because both equalled the max. The
hazard is what happens when someone adds an option: the deriving renderer starts writing the new
maximum while the hardcoding bridge keeps writing the old one, so the **same item carries two different
denominators** and `value / relativeTo` stops being comparable across writers. Nothing errors. The
model owns the option list, so the model must own the denominator derived from it.

### ⚠ `relativeTo` means two unrelated things — check which one you are reading

The name is overloaded, and both meanings appear on items (plan 100, finding F2):

| where | type | meaning |
|---|---|---|
| **`ratio/generic` event content** | **number** | the ratio **denominator**, as described above (derived on a select, authored on a number item) |
| **an item's `reminder.relativeTo`** | **string** | the **item key** a reminder is anchored to, e.g. `relativeTo: fertility-cycles-start` (`src/schemas/items.js`; used in `definitions/items/fertility.yaml`) |

They share no semantics whatsoever. This is not a defect on its own — the two live at different levels
and no code confuses them — but it makes the denominator convention hard to grep for, which is part of
why finding F1 went unnoticed for so long. **When searching, search for `ratioRelativeTo`** (the derived,
published item field), which is unambiguous; a bare `relativeTo` will return both.

Renaming either one is a breaking change: the reminder field is authored across item YAML, and the
content key is fixed by the legacy Pryv `ratio/generic` schema, which HDS does not own. So the name
stays, and this table is the mitigation.

**Loader guarantees** (`src/items.js`, tests `[RGEN]`): a `ratio/generic` select must declare at least
one option, all option values must be numbers, none may be negative, and the largest must be `> 0` (a
zero denominator makes every stored ratio undefined). On a select `ratioRelativeTo` is **derived, never
authored**, so the option list stays the single source of truth and the two cannot disagree.

### A `number` item on `ratio/generic` authors its denominator (3.33.0)

A ratio with a fixed denominator and no scale (INR: `body-blood-coagulation-inr`, `ratioRelativeTo: 1`) is
a `type: number` item on `ratio/generic`. There are no options to derive from, so the item **authors**
`ratioRelativeTo`, the same published field: the typed number is the numerator and the content is
`{ value: 2.5, relativeTo: 1 }`, never a bare number. Readers take `content.value` (hds-lib `labNumberOf`,
`eventToShortText`, `labValueToFhir` from 2.30.0; hds-forms-js 0.25.0 writes and prefills it).

Loader rules (`checkRatioRelativeTo`, `[RGEN-REJ-6]`, `[RGEN-NUM-*]`): `ratioRelativeTo` is authored on
such an item only, refused on any other (a select, a number on another eventType, a text item); it must be
a finite number `> 0`; such an item declares `eventType`, never `variations` (a variation item has no
`eventType`, so the plain `number` branch refuses the object eventType). A censored value keeps
`clientData.hdsComparator` as on any lab item.

**One limit the max rule implies:** the scale's top anchor must itself be a selectable option. A
0..10 scale that offered only `0, 2, 4, 6, 8` would derive a denominator of `8`, and every stored ratio
would be wrong relative to intent. Such a scale is simply not expressible as a `ratio/generic` select.

**Prefer `ratio/proportion` for anything new.** It stores a plain number, it carries the hook-placement
rule above, and it avoids this whole contract. `ratio/generic` is reached for only when an item genuinely
needs to publish its own scale denominator alongside the value.

## `number.plausible` is advisory: flag, never refuse (4.97.0)

A `number` item may publish the physiologically possible values per eventType, `number.plausible[<eventType>] =
{ min, max, … }`, inclusive, on the stored scale (site-agents#94). **Use it to flag a value for review, never to refuse,
drop or correct one, and never to assign a unit** (pre-select at most, for the person to confirm). It is not a
reference interval. An item without it publishes nothing, which means "unchecked", not "plausible". hds-lib reads it
(`plausibleRange`, `isPlausible`, `plausibleEventTypes`). **Authoring:** one anchor eventType with `minSource` and
`maxSource`; the loader derives the item's other eventTypes through a direct `unitConversions` factor and sets
`derivedFrom`, which is refused when authored (`checkPlausibleAuthored`, `[PLAUS-*]`). Rules and sources:
`documentation/BLOOD-CHEMISTRY.md` § Plausible range.

---

## Items, eventTypes, streams — when to add what

### When adding a new **item**

1. Does the clinical concept already exist somewhere in `definitions/items/`? If yes, extend or reuse — do not duplicate.
2. Survey competing scales for the construct (PROMIS, ICF, SNOMED, LOINC, Apple HealthKit, FHIR questionnaires). Place your hooks at semantic anchors.
3. Pick the kebab-case domain key (`<stream>-<concept>`). No app / source / questionnaire prefixes.
   **A qualifier of the concept goes after it, as a suffix:** `body-blood-serum-cholesterol-total`, `-bilirubin-direct`,
   `-testosterone-free`, `-glucose-fasting`, `-vitamin-d-25oh`. That is the dominant pattern in
   `definitions/items/body.yaml` (15 such keys, against 5 with the qualifier first: `-free-t4`, `-free-t3`, `-total-t3`,
   `-reverse-t3`, `-17-oh-progesterone`). Keys are permanent, so those five keep their spelling; the rule binds new
   keys only.
4. Localise `label`, `description`, option `label`s with at minimum `{ en, fr }`.
5. Add SNOMED CT / LOINC / ICF / FHIR references — per the cross-system compatibility principle. FHIR rendering goes in the item's `fhir:` block (see `documentation/FHIR-MAPPING.md`); the older `hl7fhir:` sketch in `documentation/DESIGN-NOTES.md` was never implemented and is superseded.
6. Place the item in the correct clinical-domain stream. Create a new child stream under an existing parent before creating a new top-level domain.
7. Run `npm run build` to verify validation passes.

### When adding a new **eventType**

**Default answer: don't.** Try hard to reuse an existing eventType with item-level constraints on options / hooks. The eventType registry is intentionally small.

Reasons to add one:
- A genuinely new **shape** (new JSON Schema structure) — e.g. multi-dimensional vector, composite object, new unit family.
- Existing types cannot encode the data without semantic distortion.

Reasons *not* to add one:
- "We want a different label" (labels belong on items/options, not eventTypes).
- "We want a different range" (ranges belong on items via option hooks or min/max constraints).
- "This questionnaire/app has its own concept" (the data still has a shape, and the shape is probably already defined).

#### ⚑ An eventType `description` is the unit — nothing else

**A unit eventType's `description` names the unit and stops** — a bare noun phrase, no trailing period. No usage hints, no example values, no rationale, no cross-references. The eventType describes a *shape*, not who uses it or why (§3) — the moment a description lists consumers it goes stale, and it duplicates knowledge that belongs to the items.

- ✅ `Micrograms per deciliter (μg/dL)`
- ✅ `Megacounts per milliliter (10⁶ counts/mL)` — the scale belongs to the unit; the example value does not
- ✅ `Picograms (pg)`
- ❌ `Milligrams per hour (transdermal, infusion)` — route is the item's business
- ❌ `Milligrams per gram (topical)` — same
- ❌ `Micrograms per deciliter (μg/dL). Conventional reporting unit for zinc, copper and TIBC.` — lists consumers; stale the day a fourth analyte lands
- ❌ `… normalised to standard adult BSA.` / `… 1 U = 1 μmol per minute.` / `… Stored value is in millions — e.g. 16 for 16 × 10⁶/mL.` — definitional trivia and examples, not the unit's name

Conventions, equivalences and rationale live **here in `AGENTS.md`**; per-domain usage lives in `documentation/<DOMAIN>.md`.

#### Unit naming convention

**All-lowercase, long-form SI prefixes.** `megacount-ml` (10⁶/mL), `gigacount-ml` (10⁹/mL) — the long prefix encodes the SI multiplier while staying inside the all-lowercase eventType convention. Micro- is spelled **`mcg`** in HDS-added types (`mass/mcg`, `rate/mcg-hr`, `concentration/mcg-dl`); the legacy Pryv type `concentration/ug-l` keeps its own spelling and stays canonical for μg/L.

**The display symbol is the reporting notation, not the type name.** `extras.symbol` is what a reader prints after the number, so it follows how reports print the unit: `megacount-ml` shows **`G/L`** (10⁶/mL = 10⁹/L) and `gigacount-ml` shows **`T/L`** (10⁹/mL = 10¹²/L), as blood counts are printed. An item whose domain prints the same number another way overrides it with `number.display.suffix` (`body-semen-concentration`: `10⁶/mL`). Symbols are case-sensitive SI: `kg`, never `Kg`. The legacy mirror still carries `mass/kg` → `Kg` (and `luminous-intensity/cd` → `Cd`); those can only be fixed upstream in pryv/data-types.

#### ⚑ Non-negotiable — a new eventType must never be equivalent to a legacy one

**Before adding any unit eventType, prove it is not numerically equivalent to an existing type — especially a legacy Pryv one.** Two types are *equivalent* when the same physical quantity stores as the **same number** in both. An equivalent twin is a silent data-integrity hazard: identical values land under two type names, so queries, aggregations and converters split the same measurement into two populations, and no validator will ever flag it.

**Unit prefixes cancel — always do the arithmetic, never compare the names.** The trap is that equivalent types rarely *look* alike:

| Proposed | Legacy twin | Why |
|---|---|---|
| `concentration/ng-ml` | `concentration/ug-l` | 1 ng/mL = 1 μg/L — **rejected on these grounds (2026-07-15)**; ferritin/folate/25-OH-D/C-peptide/AMH use `ug-l` |
| `concentration/mg-ml` | `concentration/g-l` | 1 mg/mL = 1 g/L |
| `concentration/mcg-ml` | `concentration/mg-l` | 1 μg/mL = 1 mg/L |

**Procedure.** Reduce the candidate and every same-dimension existing type to a common base (e.g. g/L, mol/L, counts/mL). If any reduces to the same number, **reuse the existing type** — the reporting-unit *label* is a display concern (`extras.symbol`, `display.suffix`), not a reason for a second type. A genuine decade difference (μg/dL is 10× μg/L; μIU/mL is 1/1000 of IU/L) is *not* equivalence and is a legitimate addition.

**When the equivalent twin is a legacy type, the legacy type wins** — it mirrors Pryv's catalog and is what non-HDS consumers already speak. Do not add an HDS-flavoured spelling of a unit Pryv already defines.

**History.** `concentration/mg-ml` (≡ `g-l`) and `concentration/mcg-ml` (≡ `mg-l`) were HDS-added alongside their legacy twins and **removed 2026-07-15** once this rule landed — both were referenced by zero itemDefs and zero consumers, so removal was clean. Had any itemDef used them, the itemDef would have been deprecated onto the legacy type and the eventType removal tracked as a separate issue instead. Applied 2026-11-12: `body-urine-hormones-pdg` left `iu-l` for `mg-l` with `display.suffix` μg/mL, not a new type.

### When adding a new **stream**

New streams are cheap; adding children under existing parents is cheaper still.

- New top-level stream → only for a genuinely new clinical domain (e.g. `function-*` for ICF Activities & Participation). Document its scope in a new `documentation/<DOMAIN>.md`.
- New child under existing parent → normal case. Match the hierarchy style (flat vs nested) of siblings.

---

## Reuse-first architecture — examples

### EQ-5D-5L (Plan 44)

The EQ-5D-5L questionnaire has 5 dimensions + a VAS. **None of them are EQ-5D-5L-specific:**

| EQ-5D-5L dimension | HDS item (reusable) | Clinical construct | Shared with |
|--------------------|---------------------|--------------------|-------------|
| Mobility | `function-mobility` | ICF `d450` walking function | WHODAS, SF-36 PF, PROMIS Physical Function, Barthel |
| Self-care | `function-self-care` | ICF `d510`/`d540` personal care | Katz ADL, Barthel, SF-36, WHODAS |
| Usual activities | `function-usual-activities` | ICF `d630`/`d845`/`d920` role/participation | SF-36 Role, PROMIS Social Roles, WHODAS |
| Pain/Discomfort | `symptom-pain-severity` | Overall pain intensity (VRS-5 / NRS) | PROMIS Pain Intensity, SF-36 BP, BPI, NRS |
| Anxiety/Depression | `wellbeing-mental-distress` | Summary distress severity | K6/K10, HADS-Total, PROMIS Emotional Distress |
| EQ VAS | `wellbeing-self-rated-health` | Self-rated health (SRH), 0..100 scale | EQ VAS |

The 5-level general-health question (SF-1, SF-36 / RAND-36 item 1, PROMIS Global01, NHIS/MEPS) is its own item,
`wellbeing-general-health`, and is the one that carries a FHIR mapping (LOINC 61577-3).

The questionnaire's identity lives in the *form template* (a `CollectorRequest` built with [`appTemplates.CollectorRequest`](https://github.com/healthdatasafe/hds-lib-js) plus per-section `itemCustomizations.labels` for the EuroQol-licensed wording), not in the data model. When PROMIS Short Forms or SF-36 are added later, they reuse the same items via new templates.

### External-source bridges (general pattern)

A bridge that ingests health data from a third-party app or device maps its source observations to **generic** HDS items, not to bridge-prefixed copies. Typical mappings:

- Source's appetite / dietary observation → `nutrition-appetite`.
- Source's cervical-fluid observation → `body-vulva-mucus-inspect` (via the `cervical-fluid` converter, which normalises across charting methods).
- Source's mood / affect observation → `wellbeing-mood` (via the `mood` converter, which normalises across emotion vocabularies).

The bridge owns only its **app streams** (notes, chat, service messages) under its `{appStreamId}` — app-contextual content that has no HDS-native home. It does not own the health-data items themselves. See `definitions/appStreams.yaml`.

### Existing 5-level / 4-level scale interop

Apple HealthKit's 4-level `HKCategoryValueSeverity` maps as a **subset** of HDS 5-level, **by label**:

```
HDS 5-level:   0.0 ─── 0.25 ─── 0.5 ─── 0.75 ─── 1.0
               None    Slight   Moderate  Severe   Very severe
Apple 4-level: 0.0 ─── 0.25 ─── 0.5 ─── 0.75
               NotPresent Mild   Moderate  Severe
```

Apple → HDS lands every value on the hook its label names; Apple `Severe` is `0.75`, never stretched to `1.0`. HDS → Apple
maps Extreme (`1.0`) to Apple `Severe`, its ceiling. The same rule holds for Mira's `level` and FHIR answers
(B-2026-11-27-47); the per-label table is in `documentation/SYMPTOMS.md` § Severity mapping.

---

## Anti-patterns — do not

- **Do not** create questionnaire-prefixed or source-prefixed items (e.g. `<questionnaire>-mobility`, `<bridge>-appetite`, `<vendor>-pain`). See §1.
- **Do not** evenly distribute hook values for `ratio/*` selects (`0 / 0.33 / 0.66 / 1.0` for 4 levels). Use semantic-anchor placement.
- **Do not** rely on naive closest-value matching for cross-scale conversion at the event-type boundary. Use explicit **label-lookup** tables in bridges when the source scheme is known.
- **Do not** create "administration record" / "questionnaire envelope" eventTypes for grouping events from a single form filling. The events' shared `time` property is the grouping key. Derived scores (like EQ-5D state code, utility index) are recomputed on the reader side.
- **Do not** add a new eventType when item-level constraints on an existing type would do the job (see §"When adding a new eventType").
- **Do not** stream-nest by questionnaire. Data points belong in their clinical-domain streams.
- **Do not** bake questionnaire-specific wording (e.g. EuroQol's first-person sentences) into items. Items carry generic, reusable labels; form templates layer per-form overrides via `itemCustomizations.labels` (see §7).
- **Do not** create a new top-level stream when a child under an existing parent would serve.

---

## File / folder orientation

```
data-model/
├── README.md                              # What this repo is
├── AGENTS.md                              # (this file) primer for agents
├── CHANGELOG.md
├── package.json, eslint.config.mjs, etc.
│
├── definitions/                           # THE SOURCE OF TRUTH
│   ├── items/*.yaml                       # Health data point definitions (436 items, 366 active, 29 YAML files)
│   ├── streams/*.yaml                     # Clinical-domain tree (31 top-level roots, 428 streams in all)
│   ├── eventTypes/
│   │   ├── eventTypes-hds.json            # Custom HDS event type JSON Schemas (107)
│   │   └── eventTypes-legacy.json         # Pryv's dictionary, MIRRORED (366) — see below
│   ├── converters/
│   │   ├── cervical-fluid/                # 9D vector converter (12 charting methods)
│   │   └── mood/                          # 5D vector converter (5 methods)
│   ├── appStreams.yaml                    # App-contextual sub-streams (notes, chat)
│   ├── datasources/                       # External data source references
│   ├── vocabularies/*.yaml                # Labels + FHIR/SNOMED codes of eventType enum values (pack.vocabularies, 3.46.0)
│   ├── documentKinds.yaml                 # Document kind → CH-EPR class / type Codings + timeBasis (pack.documentKinds, 4.17.0)
│   ├── labResultThemes.yaml               # LOINC code → theme → coded stream of a lab result with no item (pack.labResultThemes, 4.91.0)
│   ├── labResultThemes.lock.json          # What a release published of it: append-only (npm run labthemes:lock)
│   ├── conversions/                       # Unit conversions (mass, length, temperature)
│   ├── settings/settings.yaml             # HDS user-settings definitions
│   ├── fhir/mapping.yaml                  # FHIR tables: categories per resourceType, systems, IG versions
│   ├── fhir/scopes.lock.json              # Every stream a published SMART grant reaches (npm run fhir:lock; only "reviewed" is edited by hand)
│   └── inputs.yaml                        # Draft input-type coercion map, NOT loaded by the build
│
├── src/
│   ├── items.js                           # Loader + checkItemVsEvenType validator
│   ├── fhir.js                            # fhir: block checks, SMART scope grant table and its lock
│   ├── streams.js                         # Stream loader
│   ├── eventTypes.js                      # EventType registry loader
│   ├── appStreams.js                      # App-stream loader
│   ├── converters.js                      # Converter loader
│   ├── datasources.js                     # Datasource loader
│   ├── vocabularies.js                    # Vocabulary loader: pins each vocabulary to the enums it binds
│   ├── schemas/vocabularies.js            # AJV JSON Schema for a vocabulary (published json-schemas/vocabulary.json)
│   ├── documentKinds.js                   # Document-kind loader: one kind per class / type pair, one Coding per code
│   ├── schemas/documentKinds.js           # AJV JSON Schema for the table (published json-schemas/documentKinds.json)
│   ├── labResultThemes.js                 # Lab result themes loader: every coded stream named once, check digits, one owner per code, the lock; codedStreamFor
│   ├── schemas/labResultThemes.js         # AJV JSON Schema for the table (published json-schemas/labResultThemes.json)
│   ├── schemas/clientDataKeys.js          # JSON Schemas of the closed clientData keys (published json-schemas/hds-*.json: source anchor, extraction, … file source keys)
│   ├── conversions.js                     # Unit conversion loader
│   ├── settings.js                        # Settings loader
│   ├── build.js                           # Pack generation (writes dist/pack.json)
│   └── schemas/items.js                   # AJV JSON Schema for item YAML structure
│
├── documentation/                         # Design notes, per-domain references
│   ├── DESIGN-NOTES.md                    # Item design principles (+ scale hook placement)
│   ├── SYMPTOMS.md                        # Symptom domain, Apple HealthKit mapping, decisions
│   ├── MOOD.md                            # Mood converter design, circumplex/PAD model
│   ├── CERVICAL-POSITION.md               # 3D vector design
│   ├── MENSTRUAL-CYCLE.md                 # Cycle modeling
│   ├── PHYSICAL-ACTIVITY.md               # Activity items
│   ├── SKIN.md                            # Skin observations
│   ├── LIFESTYLE.md                       # Tobacco, alcohol, diet, work (status, occupation, working time); AUDIT-C
│   ├── PROFILE.md                         # Durable identity/demographic facts
│   ├── CONDITION.md                       # Coded diagnoses; the 4-way coded split
│   ├── ALLERGY.md                         # Allergies and intolerances: allergy root, coded / basic twins, AllergyIntolerance
│   ├── IMMUNIZATION.md                    # Vaccinations: immunization root, one administered dose, codes as received, Immunization
│   ├── FINDING.md                         # Coded findings and health statuses: scope by exclusion, point or span, contraception layers
│   ├── NUTRITION.md                       # Nutritional state, prescribed nutrition (nutrition/regimen-v1), boundary with lifestyle-diet / treatment / medication
│   ├── FAMILY.md                          # Household / family-structure facts
│   ├── SYNC-STATUS.md                     # Connector status: sync-status root, `type: system` item
│   ├── PROVENANCE.md                      # clientData keys: hdsInstrument, related.<eventId>, sourceKey, hdsSourceAnchor, hdsExtraction; index of the others
│   ├── HDS-READER.md                      # HDS Reader: message/hds-reader-v1 dialogue, the Reader's app tree
│   ├── PARTIAL-DATES.md                   # Partial / approximate dates: hdsTimePrecision, time at period start 12:00 UTC
│   ├── CONSENTS.md                        # Account-level consent record: consents root, `type: system` item
│   ├── HEALTH-LINKS.md                    # SMART Health Links: health-links root, `type: system` item, health-link/shl-v1
│   ├── DOCUMENTS.md                       # Medical documents: documents root, `type: attachments` item, file/xds-v1; document-shares
│   ├── ENCOUNTER.md                       # Care visits and providers: encounter root, encounter/visit-v1, provider/*-v1, identifiers
│   ├── MEDICATION.md                      # Intake vs period, regimen timing, skipped / stopped, typed prescription, vocabularies, coding (Swiss brand label, ATC hdsId)
│   ├── GENETICS.md                        # Genetic test results: genetics root, explicitGrantOnly, genetic-variant/coded-v1
│   ├── SUPPORT.md                         # HDS support channel: hds-support anchor root, support/conversation-v1, retention
│   ├── AI-USAGE.md                        # AI usage and allowance on the managed store: usage/ai-v1, budget/ai-v1 (no model stream)
│   ├── RESEARCH.md                        # HDS research relationship: hds-research tree, research/topics-v1, research alert kinds
│   ├── BLOOD-CHEMISTRY.md                 # Lab analytes: body-blood tree, units and conversions, LOINC codes, lab-result/coded-v1, the coded streams and their themes
│   ├── LAB-CODES.md                       # Verified LOINC codes of coded lab results, by theme (maintained with labResultThemes.yaml; [LABT-7] holds the two equal)
│   ├── FUNCTION.md                        # Functional status: function-* items, ICF, EQ-5D-5L dimensions; certified work incapacity
│   ├── TREATMENT-PROCEDURE.md             # Treatment regimens and procedures; context via substream (D3)
│   ├── QUESTIONNAIRE.md                   # questionnaire/request-v1 and /answer-v1, the questionnaire root
│   ├── CONVERSATION.md                    # message/hds-conversation-v1, conversation-items root, conversation alerts
│   ├── CORRECTIONS.md                     # A professional's correction of an entry: entry-corrections root
│   ├── APP-DESCRIPTION.md                 # hdsApp pointer, hds-app-manifest, the app-naming rule
│   ├── ELIGIBILITY.md                     # Eligibility test of a study: request schema, research/eligibility-band-v1
│   ├── FHIR-MAPPING.md                    # The fhir: block on items, SMART scopes, import
│   ├── L10N.md                            # Translations: definitions/l10n, draft or reviewed, converter sidecars
│   ├── TERMINOLOGY.md                     # Which code lookups may leave the machine when coding a person's record
│   ├── CUSTOM-FIELDS-AND-SYSTEM.md        # Template-scoped custom fields, system stream, content.hds on *-cmc types
│   └── TAGS.md                            # tags root: deferred design, not implemented
│
├── scripts/                               # setup / deploy shell scripts
├── tests/                                 # Mocha test suite
└── dist/                                  # Generated pack.json + gh-pages clone (git-managed)
```

---

## YAML in `definitions/`: one parser, and one thing it will not do

Every definition file is parsed with the **`yaml`** package (YAML 1.2). `js-yaml` was removed in
3.7.1 so the tree has a single set of parsing semantics.

- **Do not use merge keys (`<<: *base`).** YAML 1.2 has no merge-key type, so `yaml` keeps a literal
  `"<<"` key instead of merging, and it would ship that way in the pack. Plain anchors and aliases
  (`&name` / `*name`) are fine and are used already in `items/symptom-domains.yaml`.
- **Quote a bare date** if you ever need one as a string; `yaml` keeps `2026-09-17` as a string
  anyway, which is what the pack wants, so this is only a caution against assuming otherwise.
- Duplicate keys and multi-document files are errors, and the build fails on them. That is intended.

---

## `eventTypes-legacy.json` is a mirror — never hand-edit it

The file is a **byte-faithful copy of Pryv's published dictionary** (`pryv/data-types`,
`dist/flat.json`, served at `https://pryv.github.io/event-types/flat.json`). It has never been
hand-edited and must not be. HDS additions go in `eventTypes-hds.json`, always.

**Refreshing it: fetch, deep-compare, record the SHA.**

1. Fetch `dist/flat.json` and confirm both published URLs agree
   (`pryv.github.io/event-types/flat.json` and `api.pryv.com/event-types/flat.json`).
2. Deep-compare against the current file: list added / removed / changed keys, and check `extras`
   separately. Removals and changes are what need judgement; additions are usually free.
3. **Record the upstream commit SHA and fetch date in the CHANGELOG entry.** Do not rely on the
   `version` field: 1.1.2 was untagged upstream and two different byte-contents shipped under that
   same label on a single day (2026-09-17). The SHA is the only honest identifier. If the published
   document matches no commit's `dist/flat.json` (4.53.0: published 1.4.0 while `master` moved on),
   record its sha256, byte size, `etag` and `last-modified` instead. **Search every branch, not only
   `master`:** since 1.4.0 the published catalogue is built from `publish/transfer-free` (master minus
   the account-transfer fields); the 4.53.0 content is its `4cbd716`, the 4.71.0 content its `5bfca98`.
4. Run `npm test`. `tests/eventTypesLegacyMirror.test.js` is the tripwire suite for this file.
   The "portable subset" rule (schemas compile under both draft-07 and draft-04) binds
   `eventTypes-hds.json`. An upstream construct outside it cannot be repaired in the mirror: pin it
   in the test's `KNOWN_DRAFT07_INCOMPATIBLE` (exact ajv message) and raise it upstream.
   `[ETLM-AJV-1b]` fails once upstream fixes it, so the exception does not outlive the problem.
5. Re-fetch and re-compare immediately before committing; upstream can move mid-review.

**Two rules that bite:**

- **Never add a `*-cmc` key to `eventTypes-hds.json`.** Those types are owned by `pryv/data-types`
  and hardcoded as `ET_*` constants in `@pryv/cmc`. `src/eventTypes.js` throws on a duplicate key
  across the two files, so a copy breaks the entire build. HDS owns only the `content.hds`
  sub-envelope convention (data-export requests on `notification/alert-cmc`, scope-change notes on
  `consent/scope-update-cmc`), documented in `documentation/CUSTOM-FIELDS-AND-SYSTEM.md`.
- **Never use `$ref` in any event type schema.** Schemas are compiled one at a time with no
  dictionary root, so a `#/types/...` pointer cannot resolve and the compile throws. Inline the
  shape instead, even when it duplicates a standalone type, and add a test pinning the copy to its
  original. Upstream's 366 types contain no `$ref` at all. See the `medication/prescription-v1`
  entry in CHANGELOG 3.7.0.

**What the cores actually enforce.** A core validates content only for types in *Pryv's* dictionary;
unknown types are accepted with no checks at all (`validateEventContentAndCoerce` returns early for
any type its registry does not know). None of the HDS custom types are in that dictionary, so
`eventTypes-hds.json` schemas are **advisory**: they define the contract for clients, and nothing
server-side enforces them. That is why the schemas must be kept valid by this repo's own tests
rather than by writing to an API and seeing what comes back.

This is also why a schema can be wrong for a long time without anyone noticing, and why the
tripwires exist. Should `service.eventTypes` ever be pointed at a dictionary that includes the HDS
types, every one of these schemas becomes enforced at once, under the core's validator flavour
(`ajv-draft-04` plus `ajv-formats`) rather than whatever a client happens to use.

---

## Cross-system reference library

Commonly-cited scales / terminologies for mapping new items:

### Severity / intensity
- **ICF qualifier** (WHO) — 5 levels (0–4): No problem / Mild / Moderate / Severe / Complete.
- **Apple HealthKit `HKCategoryValueSeverity`** — 4 levels: NotPresent / Mild / Moderate / Severe.
- **PROMIS Short Forms** — many 5-level Likerts (Physical Function, Pain Intensity, Emotional Distress – Anxiety, Emotional Distress – Depression, etc.).
- **VRS-5 / VRS-4** — verbal rating scales for pain and other severities.
- **NRS 0–10** — numeric rating scale, clinical pain gold standard (LOINC 72514-3).

### Function / disability
- **ICF d-codes** — `d450` walking, `d510` washing, `d540` dressing, `d630-d649` household, `d845-d859` work, `d920` recreation.
- **WHODAS 2.0** — 6 domains, 5-level Likert.
- **Katz ADL**, **Barthel Index** — binary/ordinal per-item ADL assessment.
- **SF-36 PF / RE / RP** — physical function and role functioning subscales.

### Mental health / distress
- **Kessler K6 / K10** — 6/10 items, combined psychological distress.
- **HADS** — 14 items, split anxiety (7) + depression (7).
- **PHQ-2 / PHQ-9** — depression (LOINC 44261-6 for the PHQ-9 total score; 75275-8, once listed here, is "Cognitive function [Interpretation]").
- **GAD-2 / GAD-7** — anxiety (LOINC 70274-6 for the GAD-7 total score; 69737-5 is the GAD-7 panel).
- **WHO-5** — positive wellbeing.
- **DASS-21** — depression / anxiety / stress.
- **Apple HealthKit `HKStateOfMind`** (iOS 17+) — valence + 38 emotion labels.

### Self-rated health
- **EQ VAS** — 0–100 mm (EuroQol). HDS item `wellbeing-self-rated-health`; no standard code fits the scale.
- **SF-1 / SF-36 GH item 1 / RAND-36 item 1 / PROMIS Global01** — 5-level (Excellent / Very good / Good / Fair / Poor).
  HDS item `wellbeing-general-health` (RAND-36 wording, public domain).
- **NHIS / MEPS / ESS / SILC** — national health surveys, 5-level SRH question.
- LOINC `61577-3` "In general, would you say your health is [PROMIS]" with answer list `LL1012-5`
  (`LA9206-9` Excellent, `LA13913-1` Very Good, `LA8967-7` Good, `LA8968-5` Fair, `LA8969-3` Poor). SNOMED findings
  `135816001` excellent, `135815002` good, `135817005` fair, `135818000` poor; none for "very good".
- Not valid for SRH, though once listed here: SNOMED `425058002` (not a valid SCTID); LOINC `72006-0` (VR-36
  physical functioning T-score), `32622-6` (does not exist), `82589-3` (highest level of education).

### Terminologies (codes to include in item references)

In `references`, each system's codes are a list, even a single code (`snomed: ["27113001"]`); the schema refuses a
bare string, so readers handle one shape.

**LOINC, three places (3.32.0).** `references.loinc` lists the exported code of every property the item stores
(mass and moles of one analyte are two codes): the methodless code, else the code most reports use when the method
does not change the number. On an item with unit options and LOINC, **every** option states in `loinc` the code it
stores, `null` when LOINC has none for that unit: never inherited, so a unit added later cannot export under another
property's code. The loader refuses a missing option code, an option code the item does not list, a listed code no
option stores, and two codes on a one-unit number item. `references.loincMethod` lists codes that make the item the
owner of a result coded that way and are never exported: method-specific codes ("… by Automated count"), codes whose
LOINC definition does not match the stored value (Quick % as 5894-1), discouraged codes labs still send, and a code
whose System is wider than the exported code's (INR 38875-1, "Platelet poor plasma or blood", beside 6301-6): the
specimen it leaves open is not kept; and a code that states one of two readings the item does not tell apart (the
total motile count: 107482-2 and its method twin 81282-6 count all motile spermatozoa, 4.94.0). A code has
one owner across both lists. `references.loincGuard` (4.104.0, an item whose stream or an ancestor is
`consentOptIn` only) lists codes of the same analyte the item does not store (serum hCG: the intact and free-beta
forms, the presence assays): owned by no item, never exported, never an import key or a theme code, one guard per
code; a coded result under one is kept aside (BLOOD-CHEMISTRY.md § Results with no item of their own). The loader
refuses a guard on a non-opt-in item or on a code the item owns; `checkFhirImportKeys` refuses a guarded code owned
or claimed elsewhere. **The contract (4.100.0):** `fhir.code` / `fhir.value.units` are the export contract;
`references.loinc` is the search and ownership list, and it lists every LOINC code of `fhir.code` (static, or the
codings of `from: eventType` / `from: enum`; loader `checkFhirLoincListed`, tests `[LOINC-CT-*]`). `alsoEmit`,
component and split codes are outside it (often another item's). Exempt: a `fixed-coded` block (its code is a shared
question, such as `75325-1` Symptom, never an import key) and every deprecated item (`[LOINC-CT-3]` holds that some
active item lists each code it exports). Verify every code on tx.fhir.org before asserting it (`documentation/BLOOD-CHEMISTRY.md`
§ Codes), including its property against the option's unit. That procedure is for curating definitions; coding a
person's record sends no names to a third-party service (`documentation/TERMINOLOGY.md`).

- **SNOMED CT** — https://bioportal.bioontology.org/ontologies/SNOMEDCT
- **LOINC** — https://loinc.org/
- **ICD-10 / ICD-11** — WHO
- **ICF** — WHO
- **ATC** (medications) — WHO

---

## `type: system` items

An item of `type: system` (3.13.0) is **written by a machine and never entered by a person** — today
`sync-status` (a connector's status), `consent-record` (the account-level consent record) and `health-link` (a SMART
Health Link the person made, 4.95.0), among others. Its eventType must be an object (`src/items.js`, tests `[SYNC]`), and
`system` is an item type only: it is not in `entryType`, so a composite field can never be `system`.

**A composite field's `canBeNull: true` means the field may be omitted, not that it may be JSON `null`.** Writers leave
it out; no eventType schema accepts `null` for it, and none lists it in `required` (tests `[ITCN]`, 4.53.0).

**Consumers skip it wherever a person picks or enters data** (pickers, form builders, forms, diaries) and
still resolve it everywhere else (`forKey`, `forEvent`, authorization requests, consent labels). hds-lib
exposes this as `HDSItemDef.isSystem`, and `getAllActive()` excludes it. The consumer list is in
[`documentation/SYNC-STATUS.md`](documentation/SYNC-STATUS.md).

## `type: imported` items

An item of `type: imported` (3.27.0) holds an **object written by an importer from a coded source, or by a control made
for that item alone** (4.32.0: `fertility-cycles-chart-stamp`), never entered in a generic form: the coded lab results on `lab-result/coded-v1` ([`documentation/BLOOD-CHEMISTRY.md`](documentation/BLOOD-CHEMISTRY.md#results-with-no-item-of-their-own-lab-resultcoded-v1)).
Its eventType must be an object (`src/items.js`), and like `system` it is an item type only. Unlike `system`, it is
**shown everywhere data is read** (timelines, diaries, dashboards, exports); like `system` and `attachments`, it is
left out of pickers and form sections. hds-lib exposes `HDSItemDef.isImported`, and since 2.28.0 `getAllActive()` is a
whitelist of the types a form renders, so an item type added later never reaches a picker of a build that does not
know it.

**Which coded lab stream (4.91.0).** The sixteen `lab-result/coded-v1` items are one per specimen (blood, urine,
cerebrospinal fluid, semen, stool, other) plus the theme streams beside them: infection tests for every specimen,
drug levels for blood, urine and other samples, vaccine antibodies for blood (the infection and drug streams are `consentOptIn`).
The theme of a result is its LOINC code's, in `definitions/labResultThemes.yaml` (`pack.labResultThemes`): a consent
boundary, so the table is the model's and never a writer's, and so is the rule for a code it does not list
(BLOOD-CHEMISTRY.md § Which coded stream: LOINC classes MICRO and ABXBACT are infection, DRUG/TOX and DRUGDOSE are
drugs, any other class is infection when the component names an infectious agent, never immunity). A new
coded stream must be named there (the loader refuses one that is not), and the streams of one theme agree on
`consentOptIn`. A code never changes theme: `definitions/labResultThemes.lock.json` holds what was published, and
`npm run labthemes:lock` adds to it before a release (never edit it by hand). Listing a code as `immunity` moves its new results from an
unticked consent row to a ticked one: review it as a consent change.
A method twin of a listed code (same component, so the same vaccine antigen and antibody class; same property and
scale; a blood system; another method or none) is listed with it, so that one person's vaccine serology is one
consent unit whichever code her lab sends. The exception is a method that reads a recent infection and not
protection (complement fixation), which stays `infection` like an IgM.
A listed code can never become an item without a
deliberate lock change and a move of events. A code is added with its row in
`documentation/LAB-CODES.md` after the loinc-db check; the page and the yaml are maintained by hand, `[LABT-7]` holds
the two equal. `body-other` is a specimen branch (lavage, fluids, tissue, saliva, a swab), never other body data. A
germline genetic result goes to no coded stream (GENETICS.md).

## `deprecated: true` on items

An item may carry `deprecated: true` (boolean, optional) to signal that it is **kept** in the data-model — so existing events keep validating and rendering — **but is not used to create new data points**. Plan 50 formalizes this contract.

**Rules for authors:**
- Set `deprecated: true` on the item to mark it. Do **not** delete the item: existing events on disk still need its `streamId` / `eventType` / `type` to be resolvable by readers.
- Add a `description:` line explaining why deprecated and what to use instead, naming the replacement by its label, never by its key ("Deprecated: an older version of LH (urine). Use LH (urine) instead."); the replacement key and the reason go in `devNotes`. (Failure mode: silently-deprecated items leave consumers guessing.) No item description names an item key (test `[DESCKEY-1]`).
- Bump the item's `version` if you also adjust other fields, but the `deprecated:` flag itself is independent of version.

**Rules for consumers (`hds-lib`, `hds-forms-js`, `hds-webapp`, `doctor-dashboard`, `app-data-model-browser`):**
- **Default listings hide deprecated items.** Form-builder item browsers, item pickers, ribbon "+" sheets, and the data-model browser must filter `deprecated:true` out of their UI lists by default (opt-in "show deprecated" toggle is acceptable for inspector tools).
- **Reading still works.** `getHDSModel().itemsDefs.forKey(key)` and `forEvent(event)` MUST still return deprecated items so existing events render correctly. The filter is at the discovery / picker layer only, never at the resolution layer.
- **Writing is discouraged but not blocked.** Bridges still actively writing to deprecated streams keep working until they migrate. The validator does not reject `events.create` against deprecated items — that's a migration concern, not a data-integrity one.

**Schema:** the `deprecated` field is recognised in `src/schemas/items.js` and round-trips through `pack.json`.

**Symptom presence markers are a second meaning: hidden from pickers, still written.** The presence twin of a symptom
(`activity/plain` checkbox at the base key, beside its `-severity` item; header of `definitions/items/symptom.yaml`)
ships `deprecated: true` so pickers offer the graded item, yet presence-only sources (a bridge relaying an ungraded
flag, a checklist form listing the key) are expected to keep writing it. Its published texts say so, because consumers
read `pack.json`, not YAML comments: the `description` is the twin's description (for activities, without its ", with
intensity"), then "Without a severity, for sources that only note that the symptom occurred. When the severity is
known, use the version with a severity." (activities: "No intensity level recorded, for sources that only note that the
activity took place. When the intensity level is known, use the version with an intensity level."), in every locale;
its `devNotes` name the twin's key ("Presence twin of `<key>-severity` (same stream). Written only when the source
gives no grade; …"). Its `label` is the twin's (the two `wellbeing-mental-distress-*-presence` items keep the name
without "severity"). A new pair ships its
presence marker this way from the start (`wellbeing-mood-swings`, `symptom-dermatological-hair-oily`).

### Renaming an item key — keep the old key as a deprecated alias

**Exception (4.103.0): the key of an item that stores two or more property codes is never renamed.** A figure-less coded result of such an item carries its key in content (the HDS item coding, BLOOD-CHEMISTRY.md § Results with no item of their own), so a rename would touch stored data.

**Renaming an item key never touches stored data** (events carry `streamId` + `type`; `forEvent` resolves on that pair). It breaks **consumer code** that references the key — and it does so at *runtime*, not compile time, wherever a key is built by concatenation. `forKey` throws by default.

**So a rename ships with the old key retained as a deprecated alias:**

```yaml
body-urine-hormones-fsh:        # the replacement — active, owns the pair
  streamId: body-urine-hormones-fsh
  eventType: concentration/iu-l
fertility-hormone-fsh:          # the alias — same streamId, same eventType
  deprecated: true
  description: { en: "Deprecated: an older version of FSH (urine). Use FSH (urine) instead.", fr: … }
  devNotes: "Deprecated alias of `body-urine-hormones-fsh` (same stream). …"
  streamId: body-urine-hormones-fsh
  eventType: concentration/iu-l
```

The alias is **faithful**: identical `streamId:eventType`, so it emits identical events. Consumers pinned to the old key keep working and migrate on their own schedule; the alias is hidden from pickers (`getAllActive`), so it never pollutes UI.

**The loader allows exactly this and nothing looser** (`src/items.js`, tests `[ITMA-*]`):

| Case | Behaviour |
|---|---|
| active + deprecated on one pair | **allowed** — the *active* item owns the `streamId:eventType` index regardless of load order, so `findItemForEvent` is unambiguous |
| two **active** on one pair | **throws** — that is the storage-identity invariant |
| two **deprecated**, no active | **throws** — `findItemForEvent` would be ambiguous |

**Remove the alias** once the consumers are updated. When the eventType *also* changes (e.g. a mis-typed unit), the pair already differs, so the old item is simply deprecated — no alias needed, and old events keep resolving to it (see `fertility-hormone-lh`).

---

## Existing design decisions (load these before proposing related changes)

From `documentation/SYMPTOMS.md` (2026-03-17):

1. **Acne dual-source** — when a bridge exposes acne in both a skin field and a generic symptoms field, both map to the existing `body-skin-acne` item (reuse). Single item regardless of source.
2. **Anxiety/Stress in symptom arrays** — `wellbeing-mood` (5D vectors) captures *transient mood tags*. Validated **distress severity** ratings from PROs (K6/K10, HADS, GAD/PHQ, etc.) live in `wellbeing-mental-distress` / `-anxiety` / `-depression` (added in v1.3.0 alongside EQ-5D-5L). The two are different constructs and coexist.
3. **Increased appetite** — modeled as `nutrition-appetite` (`ratio/proportion`, 3 hooks).
4. **Weight fluctuations** — not a symptom; derived from body-weight.
5. **Stream hierarchy** — full clinical sub-categories under `symptom/`.
6. **Mood swings** (site-agents#68) — a symptom, not a mood state: `wellbeing-mood-swings` (presence) / `-severity`, beside the mental-distress items. Any source's "Mood swings" tag and HealthKit `moodChanges` write it; no mood converter method carries that label.
7. **Oily hair or scalp** (site-agents#69) — `symptom-dermatological-hair-oily` (presence) / `-severity`, beside hair loss and growth; never `body-skin-oily`.

From `documentation/MOOD.md` (Plan 24, 2026-03-23):

- 5D vector space: valence / arousal / dominance / socialOrientation / temporalFocus.
- Converter engine: weighted Euclidean distance.
- Methods supported: multiple external vocabularies (Apple HealthKit, Daylio, How We Feel, third-party bridges) plus a direct `_raw` virtual method.

From `documentation/NUTRITION.md`, `LIFESTYLE.md` and `FUNCTION.md` (site-agents#85, #87, plan 158):

- **Prescribed nutrition is `nutrition-regimen`** (`nutrition/regimen-v1`): one event per line (a diet, an oral
  supplement, tube feeding), a regimen over a span like `treatment-*` (no duration: end not known; `null`: in force,
  from the person only), never a point event like a prescription. Not `lifestyle-diet-restriction` (what the person
  follows, a snapshot), not `treatment-*` (locked under `Procedure`), and parenteral nutrition is a medication
  period. `dailyEnergyValue` is per day and per line: a whole-day target is not written. Its leaf holds this one
  item, so it can later be the grant root of a FHIR NutritionOrder key.
- **Work is three statements under `lifestyle-work`** (employment status, occupation on `note/txt`, working time as
  a share of full time) **and one certified fact under `function`** (`function-work-incapacity`: a doctor's
  certificate, a share of her own working time over a period). An insurer's "capacité de travail exigible" and a
  pension degree are not written: no `1 − c` across authors. The status is never derived from a certificate nor the
  reverse, and the two shares are never multiplied by a writer.
- **A root that gains a child says so**: `nutrition`, `function` and `lifestyle` describe what a root grant now
  reads (`[STRL-3]`).

---

## Workflow expectations

- Work on a feature branch (`feature/<desc>` or similar), never directly on `main`.
- Run `npm run build` after YAML changes — the loader validates schema, stream/eventType references, and item↔eventType compatibility.
- Before committing changes touching `package.json`: `grep '"file:' package.json` (local-file dependencies must be replaced with git URLs before committing).
- `CHANGELOG.md` lives at the root; update under `[Unreleased]` when adding items / streams / eventTypes.
- The `dist/` folder is the `gh-pages` branch — deploys to `model.datasafe.dev`.

---

## Cross-repo relationships

This repo is the source of the HDS vocabulary. Other public repos consume `pack.json`:

- **[hds-lib-js](https://github.com/healthdatasafe/hds-lib-js)** — fetches `pack.json` via the platform service-info `assets.hds-model` URL, exposes items / streams / eventTypes / converters as `HDSModel`. See its [`AGENTS.md`](https://github.com/healthdatasafe/hds-lib-js/blob/main/AGENTS.md).
- **[hds-forms-js](https://github.com/healthdatasafe/hds-forms-js)** — React renderers for `HDSItemDef`. Implements the `slider`, `select`, `composite`, `convertible`, `datasource-search`, etc. field types declared on items here.
- **[app-data-model-browser](https://github.com/healthdatasafe/app-data-model-browser)** — small public viewer for the deployed `pack.json`.

**Every change to the pack's build inputs (`definitions/`, `src/`, `package.json`, `package-lock.json`) needs a `version` bump in `package.json` before deploy**, because `pack.json` and `version.json` publish that version (3.18.0+). `scripts/deploy.sh` refuses otherwise: commit the bump in the same commit as the content change, or after it (a bump followed by a content commit is refused, as intended). It also refuses a version lower than the live one, or the live version with different content. Semver for the model: **major** removes or renames an item key, stream or option, or changes an existing key's `eventType`; **minor** is additive (new items, streams, eventTypes, keys); **patch** is labels, descriptions and `src/` edits that do not change the model. **Validation changes:** a bound added to or relaxed on a published eventType schema is **minor** when no stored value breaks it (4.83.0 loosening, 4.102.0 tightening); one that stored data breaks needs a migration decision first. **Unit variations:** giving an item a `variations.eventType` option (or another one) is **minor** when the unit it had stays option 1, since every existing event still resolves and a reader taking the first option keeps its unit; **replacing or reordering the first option is major**. The lab-units release (site-agents#20, 3.21.0) is the precedent: 25 items moved from `eventType` to two options this way, even though they no longer carry a top-level `eventType` (hds-lib's `eventTemplate()` then needs an explicit choice). Document under `CHANGELOG.md` and notify the consumer repos of a major.

---

*Living document — extend it whenever you uncover a non-obvious convention or an architectural decision worth memorising. The most recent entry in [`CHANGELOG.md`](CHANGELOG.md) is the canonical record of what shipped; this file captures the **why** behind the rules.*
