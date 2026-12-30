# HDS Data Model

Defines the stream structures, item definitions, event types, and converter configurations for the HDS health data model.

Published at [model.datasafe.dev](https://model.datasafe.dev)

## How this repo is consumed

**This repo publishes a pack, it is not an importable library.** Consumers read the built pack over
HTTP from `https://model.datasafe.dev/pack.json` (`version.json` alongside it carries the commit the
live pack was built from). Both carry `version`, the model's semver from `package.json`: pin or compare
the model by it. From 3.18.0 on, `scripts/deploy.sh` refuses to publish when the build inputs changed after the
last version bump, when the version is lower than the live one, or when the live version would be reused for
different content. Versions before 3.18.0 are not reliable pins (3.16.0 was published with two contents). Semver:
**major** removes or renames an item key, stream or option, or changes an existing key's `eventType`; **minor** is
additive; **patch** changes labels, descriptions or tooling only. The modules under `src/` are the build's own loaders and are not a public
API, so `package.json` deliberately declares no `main` entry point and `require()`-ing this package
is not expected to resolve, under either its package name or the dependency key a git install gives
it.

## Contents

| Category | Count | Description |
|----------|-------|-------------|
| Items | **436** (366 active, 70 deprecated) | Health data point definitions (body, fertility, lifestyle, treatment, procedure, …) |
| Streams | **31** top-level, **428** at all levels | Hierarchical data categories |
| Event types (HDS) | **107** | Custom Pryv event type schemas |
| Event types (legacy) | **366** | Standard Pryv measurement types (mirror of pryv/data-types) |
| Converters | 2 | Cross-method conversion engines (cervical-fluid, mood) |

> Counts are as of 2026-12-23 (4.98.0). A **deprecated** item stays in the pack as a resolvable alias
> so consumers pinned to the old key keep working — see `AGENTS.md` on item-key renames — so "active" is
> the number that matters when reading the vocabulary, and the total is what a consumer can still
> resolve.

## Structure

```
definitions/
  items/           YAML item definitions by category (active / total)
    activity.yaml         13 / 23   physical activity items
    allergy.yaml           3 / 3    allergies and intolerances
    body.yaml            192 / 192  weight, height, vitals, blood, urine and semen results, coded results
    body-skin.yaml         4 / 4    skin condition items
    body-vulva.yaml        9 / 12   bleeding, mucus, cervix, wetness items
    condition.yaml         1 / 1    coded diagnosis
    consents.yaml          1 / 1    account-level consent record (`type: system`, not user input)
    documents.yaml         1 / 1    medical documents (`type: attachments`)
    encounter.yaml         3 / 3    care visits, practitioners, organizations
    entry-corrections.yaml 1 / 1    a professional's correction of one entry (`type: system`)
    family.yaml            1 / 1    children count
    fertility.yaml        28 / 32   cycles, hormones, tests, sexual activity
    finding.yaml           1 / 1    coded clinical finding
    function.yaml          4 / 4    mobility, self-care, usual activities (ICF/EQ-5D), certified work incapacity
    genetics.yaml          1 / 1    genetic test results (`type: imported`)
    health-links.yaml      1 / 1    SMART Health Links the person made (`type: system`, not user input)
    immunization.yaml      1 / 1    vaccinations (`type: imported`)
    lifestyle.yaml        11 / 11   tobacco, alcohol, diet, work (status, occupation, working time)
    medication.yaml        4 / 4    intake basic and coded, prescription coded and basic
    nutrition.yaml         2 / 2    appetite, prescribed nutrition (diets, supplements, tube feeding)
    other-names.yaml       1 / 1    other names the person is known by
    procedure.yaml         2 / 2    basic (free-text), coded (SNOMED-CT search)
    profile.yaml          10 / 10   display name, DOB, sex, address, reproductive stage
    questionnaire.yaml     2 / 2    questionnaire responses
    symptom.yaml          23 / 45   symptom items
    symptom-domains.yaml  28 / 56   symptom items by body-system domain
    sync-status.yaml       1 / 1    connector status (`type: system`, not user input)
    treatment.yaml         2 / 2    basic (free-text), coded (SNOMED-CT search) — duration-bearing
    wellbeing.yaml         9 / 12   mood (5D vectors), mood swings, sex drive, mental distress, self-rated health
  streams/         YAML stream hierarchy definitions
  eventTypes/      JSON event type schemas (HDS + legacy Pryv types)
  converters/      Cross-method converter configurations
    cervical-fluid/  9D vector model for mucus observation methods
    mood/            5D vector model for mood states
  datasources/     External data source definitions
  vocabularies/    Labels and code mappings of eventType enum values (pack.vocabularies; medication.yaml, allergy.yaml, nutrition.yaml, …)
  documentKinds.yaml  Document kind → CH-EPR class / type codes and which date counts (pack.documentKinds)
  labResultThemes.yaml  LOINC code → theme → coded stream of a lab result with no item of its own (pack.labResultThemes)
```

## Subdomain documentation

In-depth notes on specific subdomains live in `documentation/`:

- `MENSTRUAL-CYCLE.md`, `CERVICAL-POSITION.md`, `MOOD.md`, `SKIN.md`, `SYMPTOMS.md`, `PHYSICAL-ACTIVITY.md`, `FUNCTION.md`
- `LIFESTYLE.md` — tobacco, alcohol, diet and work: why `lifestyle` is a top-level domain, the AUDIT-C mapping, why alcohol quantity is stored in grams of ethanol, the per-option SNOMED tables, and the three work statements (employment status, occupation, working time).
- `TREATMENT-PROCEDURE.md` — D3 mechanic: parent items (`treatment`, `procedure`) reused under descendant streams (e.g. `treatment-fertility`, `procedure-fertility`) via the `forEvent` walk-up. Treatment items carry `event.duration` (Pryv-native); procedures are point-in-time.
- `BLOOD-CHEMISTRY.md` — blood analytes: the `body-blood` tree, why specimen is explicit in item keys, reported-unit choices (gigacount vs megacount, percentages as fractions), unit conversions, the reference range and flag a lab printed for one result (`clientData.hdsRefRange`, `hdsFlag`, `hdsInterpretation`), and what is deliberately absent (per-analyte reference ranges, derived indices).
- `LAB-CODES.md` — the verified LOINC codes of coded lab results a hospital record adds (drug levels, viral loads, serologies, blood gases, fusion transcripts, lymphocyte subsets), by theme: the themed ones are `pack.labResultThemes`, which decides the coded stream of a result (4.91.0).
- `PROFILE.md`, `CONDITION.md`, `FINDING.md`, `NUTRITION.md`, `FAMILY.md` — the five smaller domains. `NUTRITION.md` also holds prescribed nutrition (`nutrition-regimen`: one event per diet, supplement or tube-feeding line, over the period it was in force) and its boundary with `lifestyle-diet`, `treatment` and `medication`; `FUNCTION.md` the certified work incapacity. `FINDING.md` holds the `finding` root's scope (4.106.0: what an examination, surgery or imaging found, or a health status, and none of condition, symptom, body, genetics or a fact another item records) and which layer answers "what contraception have you used".
- `CONSENTS.md` — the account-level consent record: the non-clinical `consents` root, the `type: system` item `consent-record` and the `consent/record-v1` eventType (plan 91).
- `HEALTH-LINKS.md`: the SMART Health Links the person made (plan 133): the non-clinical `health-links` root, the `type: system` item `health-link`, the `health-link/shl-v1` eventType, the encrypted summary as attachments, who writes the record and who may read it.
- `SYNC-STATUS.md` — connector status: the non-clinical `sync-status` root, one `role: context` leaf per connector, the `type: system` item and the `sync-status/connector-v1` eventType, and how it differs from the writer-private `sync` watermark.
- `DOCUMENTS.md` — medical documents: the `documents` root, the `file/xds-v1` eventType and the `type: attachments` item `document` (XDS DocumentEntry / FHIR DocumentReference metadata, site-agents#23), and the `document-shares` root for sharing one document in a conversation.
- `ENCOUNTER.md` — care visits and providers: the `encounter` root and its three leaves (one FHIR resourceType each), `encounter/visit-v1`, `provider/practitioner-v1`, `provider/organization-v1`, the Swiss identifiers (GLN, ZSR, UIDB, BER) and provider deduplication (`clientData.hdsGln`, `hdsZsr`), site-agents#24.
- `AI-USAGE.md` — an HDS AI service's usage and allowance on the person's managed store (open-pryv managed storage): `usage/ai-v1` (one record per step of work, nothing of a document's content, each writer's month sums) on `:_managed:ai-usage`, and `budget/ai-v1` (activation and monthly cap, set by HDS) on `:_managed:ai-budget` (4.67.0).
- `SUPPORT.md` — the HDS support channel (plan 117): the `hds-support` root on the person's account (a consent anchor that holds no data), the `support/conversation-v1` state on the support group's account, and retention (the notification address, kept by the support service only; the group's copy of the chat, removed when the relationship ends).
- `GENETICS.md` — genetic test results: the `genetics` root and its `explicitGrantOnly` marker (covered only by an access that names it, site-agents#37), the `type: imported` item `genetics-variant` and `genetic-variant/coded-v1` (gene, variant, result, zygosity; HGNC, HGVS, dbSNP, ClinVar; LOINC answer codes), and what consumers must enforce before the first write.
- `MEDICATION.md` — intake vs period, regimen timing, skipped and stopped, the typed prescription, the medication vocabularies, and coding a medication read from a document (a Swiss brand name as printed, its ATC substance code, the `hdsId` datasets-service returns).
- `PROVENANCE.md` — the index of HDS `clientData` keys, and the definitions of `clientData.hdsInstrument` (the instrument a measure was taken with) and `clientData.related.<eventId>` (a link to a source event) and `clientData.sourceKey` (the identity of an imported record), with their FHIR and HealthKit mappings; and, for a value read from a document by a program, `clientData.hdsSourceAnchor` (where it is printed: page and box) and `clientData.hdsExtraction` (program, versions, backend, and the role that confirmed it).
- `CONVERSATION.md` — the normative wire contract of a conversation between a person and any contact (a doctor, the HDS Reader, a third party's counterparty): questions, proposed values and answers as `message/hds-conversation-v1` events in the `explicitGrantOnly` root `conversation-items`, six value-free `notification/alert-cmc` kinds (five pointing at them or at a document, `service-state` saying what the contact can be asked now) (schema `json-schemas/hds-conversation-alert.json`), the person's app writing the values she confirms, retention, what never travels, and the minimum a counterparty implements.
- `CORRECTIONS.md` — a professional's correction of one entry (4.43.0): the `entry-corrections` root with one `corr-` child per relationship, the `type: system` item `entry-correction`, `correction/entry-v1` (change, add, remove; the author's role from the `professional-role` vocabulary), where a correction counts, supersede and withdraw, and the state against the live entry. The entry itself is never changed by the professional.
- `HDS-READER.md` — superseded by `CONVERSATION.md` (4.22.0): the HDS Reader's earlier dialogue, `message/hds-reader-v1` (nine closed kinds, on `hds-reader-dialogue` in the Reader's own app tree), kept for the demo events written with it.
- `PARTIAL-DATES.md` — dates known only to the month or the year, or approximately ("March 1999", "about spring 1998"): `time` at the period start at 12:00 UTC, `clientData.hdsTimePrecision` and its companions, and the FHIR mapping.
- `TERMINOLOGY.md` — terminology lookups when coding a person's record: codes only to remote services (a printed code checked by code, never a name searched), the local lookups first (the pack, the local MCP's `search_items`, a terminology copy the writer holds), and HDS datasets-service searches (site-agents#36 A8).
- `FHIR-MAPPING.md`: the per-item `fhir:` block: how an item's events render as FHIR R4 and import back, the SMART scope grant table published as `pack.fhirScopes` and its lock, and how to add a mapping (plan 115, draft).
- `CUSTOM-FIELDS-AND-SYSTEM.md`, `DESIGN-NOTES.md`, `TAGS.md`

## Item Definition Format

Each item defines a health data point with enough information for storage, display, and interoperability:

```yaml
body-weight:
  version: v1
  label:
    en: Body Weight
    fr: Poids corporel
  description:
    en: Measured body weight
  streamId: body-weight
  type: number
  repeatable: unlimited
  variations:
    eventType:
      options:
        - value: mass/kg
          label: { en: kg }
        - value: mass/lb
          label: { en: lb }
```

## Build

```bash
npm run setup    # Install dependencies
npm run build    # Generate dist/pack.json (served at model.datasafe.dev)
```

## Licence

- **Model content** (`definitions/`, `documentation/`, the published pack): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  Suggested credit: "HDS Data Model `<version>`, © Health Data Safe, https://model.datasafe.dev, CC BY 4.0", saying
  whether you modified it. Versions up to 4.17.1 remain available under BSD-3-Clause in their entirety.
- **Code** (`src/`, `scripts/`, `tests/`): BSD-3-Clause. The JSON Schemas may be used under either licence.
- **Third-party code systems** (LOINC, SNOMED CT and others) are not covered: they stay under their owners' terms.
  Using SNOMED CT requires your own licence (free of charge in member territories, fees may apply elsewhere).
- **Name and conformance:** a modified version is not the HDS Data Model. You may call a product "compatible with
  the HDS Data Model `<version>`" when it reads and writes data as that version defines.

Full text: [LICENSE](LICENSE). The hosted service at model.datasafe.dev has its own [terms of use](TERMS.md). The
build publishes both next to the pack, as `LICENSE.txt` and `TERMS.txt`. Contributions: [CONTRIBUTING.md](CONTRIBUTING.md).

### LOINC notice

The pack carries LOINC codes and their long common names (`references.loinc`, `references.loincMethod`, unit options,
`fhir:` blocks; `labResultThemes` carries codes only). The LOINC licence (§10) requires this notice wherever the pack is distributed; the build also
publishes it as `LOINC_NOTICE.txt` and on the landing page:

> This material contains content from LOINC (http://loinc.org). LOINC is copyright © Regenstrief Institute, Inc. and
> the Logical Observation Identifiers Names and Codes (LOINC) Committee and is available at no cost under the license at
> http://loinc.org/license. LOINC® is a registered United States trademark of Regenstrief Institute, Inc.

## Deploy

Published via GitHub Pages — `npm run deploy` builds and pushes to the `gh-pages` branch.

`deploy.sh` fails closed before it publishes anything: it requires `main`, a clean working tree, a
`node_modules` matching `package-lock.json`, **a green `npm test`**, a non-empty build, and a pack
that loads through real `hds-lib`. CI runs the suite on the push rather than as a gate on the
deploy, so the deploy runs it itself.

## Prerequisites

- Node.js >= 24
- npm
