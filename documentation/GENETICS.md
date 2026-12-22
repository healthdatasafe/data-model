# Genetic test results

The result of a genetic test for one variant of one gene, as a laboratory reported it: MTHFR C677T and A1298C,
thrombophilia variants (F5 Leiden, F2 G20210A), single pharmacogenetic variants, carrier screening. From
[site-agents#37](https://github.com/healthdatasafe/site-agents/issues/37); design reviewed and approved on 2026-11-03.
LOINC codes below were verified against LOINC 2.83 (tx.fhir.org) on 2026-11-03.

**Scope.** One event per tested variant. Not modelled yet, each an additive sibling of `genetics-variant` when needed:
pharmacogenomic diplotypes and phenotypes (`genetics-pgx`), karyotypes (`genetics-karyotype`), whole-genome or exome
files (a document, `documents`). **A germline or constitutional result never goes to a coded lab stream**
(`body-blood-coded` and its siblings), whatever LOINC code the report prints for it: it is written here or not at all.
A somatic marker followed over time (a BCR-ABL1 transcript ratio, a JAK2 allele burden, a donor chimerism) is not a
result of this root: it stays a coded lab result (BLOOD-CHEMISTRY.md § Which coded stream, 4.91.0). **Compound heterozygosity** (two variants of one gene on different alleles, their
phase) is a relation between two results and is out of scope for a per-variant event: each variant is recorded with
its own zygosity, and a printed phase statement goes to `notes`. Carrier screening needs nothing more: it is one event
per variant tested.

## Why a root of its own

Genetic data is a special category (GDPR art. 9, HIPAA, US state genetic privacy laws), consented on its own. Under
`body`, `condition` or `finding`, every existing grant on those roots would silently cover it. On its own root, no
grant on another root reaches it. An access already minted with `streamId: '*'` does (a `*` permission covers streams
created later); the marker below, once consumers enforce it, keeps new broad grants out, and the existing ones are
swept before the first write.

| Stream | Name | Item | eventType |
|---|---|---|---|
| `genetics` (root) | Genetic test results | none | |
| `genetics-variant` | Tested gene variants | `genetics-variant` (`type: imported`) | `genetic-variant/coded-v1` |

The root carries consent-screen names (`label` / `description`, en and fr, 3.38.0).

## `explicitGrantOnly`

`explicitGrantOnly: true` on a root (root only, a boolean; `src/streams.js` refuses anything else) means: **an access
covers this root only when it names it, or one of its children, explicitly.** A `*` grant, or a grant on another root,
never reaches it. The pack publishes the streams tree as written, so the marker is in `pack.streams`.

**Seven roots carry it:** `genetics` (3.43.0), `questionnaire` (4.12.0, plan 115, perki 2026-11-16),
`conversation-items` (4.22.0, plan 128), `hds-research` (the research relationship: chosen topics and score ranges
say something about health by inference, [RESEARCH.md](RESEARCH.md)), `other-names` (4.47.0, plan 128: a birth or
former name can say a marriage, a divorce or a change of gender, [PROFILE.md](PROFILE.md#other-names-4460)),
`reader-checks` (4.72.0, plan 128 D70: on a professional's account, the record of each chart checked for another person
with HDS Reader, which names that person; written by apps, no item, no child; a partner app names it in its access
request) and `health-links` (4.95.0, plan 133: non-clinical, the SMART Health Links the person made; a `*` access at
contribute or manage could reset a link's passcode budget or delete a record before its accesses,
[HEALTH-LINKS.md](HEALTH-LINKS.md)). The second is not a special category by itself: its answer stream is a
cross-topic sink, where a yes on a question about a genetic test says that such a result exists (QUESTIONNAIRE.md §
Where the events live). Without the marker there, the promise made for `genetics` would hold for the records and not
for the fact that they exist. The third holds what documents print, read for one contact only (a name and birth date
among them): each child is granted to that contact, never through `*` ([CONVERSATION.md](CONVERSATION.md)).

What a consumer must do, by how the access is made:

- **A consent request (CMC) with `streamId: '*'`** is expanded by the requesting app into the model's roots **minus the
  marked roots**, one permission per root. A mask cannot be used here: Pryv refuses `level: 'none'` in a consent offer,
  because dropping a mask from an offer would widen it (open-pryv.io
  `components/business/src/accesses/permissionSet.ts:162-172`).
- **A directly minted access** (an app or shared access created with the person's token) with `streamId: '*'` adds
  `{ streamId: 'genetics', level: 'none' }` for each marked root.
- **A grant that names `genetics`** (or `genetics-variant`) is the only way in. Consent screens show the root's
  `label` and `description`.
- **A SMART request** (plan 115, hds-fhir-js): a marked stream is **offered unticked** on the consent screen
  (`optIn`), whatever brought it into the request: `patient/*.rs`, a scope that names the type
  (`patient/QuestionnaireResponse.rs`) or a native token that names the stream. The person ticks it on purpose; it
  is never ticked by default. The FHIR facade gives a `*` stream permission the model roots minus the marked ones.
  The unticked offer alone, with no Pryv `*` exclusion and on a non-root stream, is the `consentOptIn` marker
  (plan 133, `body-temperature`; FHIR-MAPPING.md § SMART scopes): a stream that carries it is not covered by this
  section.
- **Readers** that list what an access shares must not show a `level: 'none'` entry as shared.

### Before the first write

The marker does nothing on its own: data-model only declares it. **No importer writes a `genetic-variant/coded-v1`
event until the consumers honour the marker.** That enforcement is tracked separately (hds-lib, hds-mcp-js, the
webapp, the SMART translation); until it ships, the stream exists but stays empty.

Enforcement also covers **accesses that already exist with `streamId: '*'`** (an MCP connection, an app access minted
before 3.43.0): they reach `genetics` the moment the stream is created, and expanding new requests does nothing for
them. They are re-minted, or given the `level: 'none'` mask, before the first write.

**Shipped 2026-11-04**, after which the root `description` carries the consent-screen promise (3.43.1): hds-lib 2.39.0
(marker accessors, `none` masks read as not shared, CMC `*` scopes leave marked roots out), hds-mcp-js 0.8.0 (`connect`
without roots expands into the model roots minus the marked ones), hds-webapp re-pinned, and the account app's
consent screen (app-web-user-account `maskExplicitGrantOnly`): any app access granting `*` there gets the mask, so a
third-party `*` request cannot reach the root either. The existing `*` accesses on the production cores were masked
(4 on ch1, none on us1; no account had a `genetics` stream). Demo, a throwaway platform, was not swept: its older
test accesses with `*` stay unmasked. A mask **added later**
(`accesses.update`) takes no `defaultName`, so the stream is not created; a sign-in request cannot carry one, because
the sign-in check requires a `defaultName`, which creates the masked stream. No `fhir` block sits under `genetics`,
so no SMART scope reaches that root; a native token that names it is offered unticked. The plan-115 SMART
`patient/*` translation honours the marker the same way (above): `questionnaire` is the first marked root with a
scope key under it, and `patient/*.rs` offers its answer stream unticked (and, since 4.13.0, its request stream, as
a second row).

**`questionnaire` (4.12.0): the same sweep, before the first write.** The existing `*` accesses masked for
`genetics` are not masked for `questionnaire`. Before any app writes an event into `questionnaire-request` or
`questionnaire-answer`, the `*` accesses of each production core get `{ streamId: 'questionnaire', level: 'none' }`
(or are re-minted). Until then the streams stay empty.

**`other-names` (4.47.0): the same sweep, in order** ([PROFILE.md § Other names](PROFILE.md#other-names-4460)): every
minter of `*` accesses on a pack of 4.47.0 or later, then `mask-star-accesses` on ch1 and us1 (demo unswept), then
the first write. **Minters and mask done** (recorded 2026-12-22, B-2026-12-21-12): (a) the minters (the three named
for `health-links` below, and sample-datasets' `createAccount` since B-2026-11-27-17) resolve the marker from the
loaded pack at runtime, and the published pack (4.95.1) lists `other-names`; (b) `mask-star-accesses` masked the 4
non-personal `*` accesses on ch1, any level, on 2026-11-27 (B-2026-11-27-16, integrity ok before and after);
`audit-star-accesses` on 2026-12-22: ch1 4 `*` accesses (all `manage`: 3 app, 1 shared), 0 unmasked, us1 none; no
account on either core has an `other-names` stream; demo unswept. First write: none yet, no longer blocked by the
sweep.

**`reader-checks` (4.72.0): the same sweep, in order**: every minter of `*` accesses on a pack of 4.72.0 or later, then
`mask-star-accesses` on ch1 and us1 (demo unswept), then the first production write (hds-webapp's check is demo-only
until then). **Minters and mask done 2026-12-22** (B-2026-12-21-12): (a) the minters (the three named for
`health-links` below, and sample-datasets' `createAccount` since B-2026-11-27-17) resolve the marker from the loaded
pack at runtime, and the published pack (4.95.1) lists `reader-checks`; (b) `mask-star-accesses` masked every
non-personal `*` access on ch1, any level (4, all `manage`: 3 app, 1 shared; none masked before; integrity ok before
and after, none left unmasked) and found none on us1, checked with `audit-star-accesses` before and after; no account
on either core has a `reader-checks` stream; demo unswept. First production write: not yet, hds-webapp's check is
still demo-only; lifting that gate is no longer blocked by the sweep. The marker covers the record
only: the chart copy sits on `documents-clinical` and stays readable by the professional's other grants on that stream
(B-2026-12-01-16).

**`health-links` (4.95.0): the same sweep, in order** ([HEALTH-LINKS.md § Before the first write](HEALTH-LINKS.md#before-the-first-write)):
every minter of `*` accesses on a pack of 4.95.0 or later, then `mask-star-accesses` on ch1 and us1 (or the residual
accepted), then the first production link. **Done 2026-12-21** (plan 133 step 14): (a) the three minters
(app-web-user-account `maskExplicitGrantOnly`, hds-mcp-js `connect`, hds-lib's CMC `*` expansion) resolve the marker
from the loaded pack at runtime, and the published pack (4.95.1) lists `health-links`; (b) `mask-star-accesses` masked
every non-personal `*` access on ch1, any level (4, all `manage`: 3 app, 1 shared; integrity ok before and after, none
left unmasked) and found none on us1; demo unswept. Out of order: two throwaway accounts (one per core, no `*` access
on either) each got one passcode-less canary link minutes before the sweep; no real data.

## `genetic-variant/coded-v1`

Closed, portable subset (no `const`, `if`, `not` or `$ref`). Item `genetics-variant`, `type: imported`: written by
importers from a report, never entered in a form. Event `time` is the sample collection date, no duration.

| Field | Required | Content | Genomics Reporting IG (LOINC) |
|---|---|---|---|
| `gene` | yes | `{ label, codes[] }`: the symbol as printed, and at least one Coding (HGNC) | gene-studied, 48018-6 |
| `variant` | yes | `{ label, codes[]? }`: the lab's label as printed ("C677T"), and HGVS / dbSNP / ClinVar Codings when known | variation-code 81252-9; DNA change 48004-6 |
| `result` | yes | `present`, `absent`, `indeterminate`, `no-call` | 69548-6, answer list LL1971-2 |
| `zygosity` | no | `homozygous`, `heterozygous`, `hemizygous`, `homoplasmic`, `heteroplasmic` | 53034-5, answer list LL381-5 |
| `resultText` | no | the result exactly as printed | |
| `method` | no | the method or panel as printed | |
| `laboratory` | no | `{ eventId?, name? }`, at least one: the lab's `provider/organization-v1` event and/or its name as printed | |
| `notes` | no | the comment printed with the result | |

A Coding is `{ system, version?, code, display? }`, closed, `system` a URI: the shape of `lab-result/coded-v1`
`valueCodes` (test `[GEN-ET-3]`).

**`result`** (LOINC 69548-6 "Genetic variant assessment", answer list LL1971-2):

| Value | LOINC answer |
|---|---|
| `present` | LA9633-4 Present |
| `absent` | LA9634-2 Absent |
| `indeterminate` | LA11884-6 Indeterminate |
| `no-call` | LA18198-4 No call |

A report that says a variant was detected without printing a zygosity is `present` alone. "Not detected", "normal",
"wild type" are `absent`, and so are "homozygote sauvage" and "homozygous wild type": the person carries the normal
allele twice, so they are never `present` with `zygosity: homozygous`. A bare genotype ("CC", "CT", "TT") is not
`present` either, nor `absent`, `indeterminate` or `no-call`: read alone, it does not say whether the variant is
there. `result` is required, so no event is written from a bare genotype alone; it is held for review, and written with
the genotype in `resultText` only once the report (or its legend) says whether the variant was found.

**`zygosity`** (LOINC 53034-5 "Allelic state", answer list LL381-5):

| Value | LOINC answer |
|---|---|
| `homozygous` | LA6705-3 Homozygous |
| `heterozygous` | LA6706-1 Heterozygous |
| `hemizygous` | LA6707-9 Hemizygous |
| `homoplasmic` | LA6704-6 Homoplasmic |
| `heteroplasmic` | LA6703-8 Heteroplasmic |

A zygosity is meaningful with `present` only, and a writer writes it with `present` only. The schema does not enforce
it (advisory): a reader ignores a zygosity on any other result.

**LOINC 81252-9** ("Discrete genetic variant") has status TRIAL in LOINC 2.83; the others above are ACTIVE.

### Code systems

| What | System | Code example |
|---|---|---|
| Gene | `http://www.genenames.org/geneId` (HGNC) | `HGNC:7436`, display `MTHFR` |
| Variant, HGVS | `http://varnomen.hgvs.org` | `NM_005957.5:c.665C>T` (the `c.` string carries its transcript) |
| Variant, dbSNP | `http://www.ncbi.nlm.nih.gov/projects/SNP` | `rs1801133` |
| Variant, ClinVar | `http://www.ncbi.nlm.nih.gov/clinvar` | the ClinVar variation id |

A lab's legacy label ("C677T", "Factor V Leiden") goes in `variant.label` as printed; it is not an HGVS string. Add
an HGVS Coding only when the report prints one or the mapping is certain.

### Example

```json
{
  "gene": { "label": "MTHFR", "codes": [{ "system": "http://www.genenames.org/geneId", "code": "HGNC:7436", "display": "MTHFR" }] },
  "variant": {
    "label": "C677T",
    "codes": [
      { "system": "http://varnomen.hgvs.org", "code": "NM_005957.5:c.665C>T" },
      { "system": "http://www.ncbi.nlm.nih.gov/projects/SNP", "code": "rs1801133" }
    ]
  },
  "result": "present",
  "zygosity": "heterozygous",
  "resultText": "C677T hétérozygote",
  "method": "Real-time PCR",
  "laboratory": { "name": "Laboratoire Exemple SA" }
}
```

A `laboratory.eventId` is mirrored in `clientData.related.<eventId>` in the same write (PROVENANCE.md).

## FHIR

No `fhir` block yet, so `pack.fhirScopes` and `scopes.lock.json` are unchanged and no SMART scope reaches the root
(test `[GEN-FHIR-1]`). A later block maps to the Genomics Reporting IG variant Observation with the table above.
**It must never put a marked root under a broad grant:** an Observation `laboratory` category would place
`genetics-variant` in the `Observation|laboratory` pair, and `?category=laboratory` would then reach genetic results.
The mapping therefore needs its own pair, and `computeFhirScopes` (`src/fhir.js`) must keep marked roots out of any
grant that does not name them, with a test, in the same change.
