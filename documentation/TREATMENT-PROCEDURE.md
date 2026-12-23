# Treatment & Procedure subdomains (Plan 46)

How HDS captures clinical **treatment regimens** and **clinical procedures**, and how the **context-via-substream** resolution mechanic (D3) lets a single itemDef registered at a parent stream serve events placed in any descendant stream.

## Overview

Two parallel item / stream subdomains alongside the existing `medication-*` family:

- **`treatment-*`** — a clinical regimen / programme (multi-step, often multi-cycle, has a name): IVF, chemotherapy, CBT, dialysis, …
- **`procedure-*`** — a single dated clinical event: laparoscopy, polypectomy, pelvic ultrasound, vasectomy reversal, …
- Both distinct from `medication-*` (a substance taken).

Both subdomains follow the **basic / coded** item pair, mirroring `medication-intake-basic` + `medication-intake-coded`. Coded variants delegate vocabulary lookup to `datasets-service`.

## Stream tree

```
treatment/                          ← itemDefs registered here
  itemDefs: treatment-basic, treatment-coded
  treatment-fertility/              ← context (no itemDefs)
  …                                 ← future: treatment-oncology,
                                       treatment-mental-health, …

procedure/                          ← itemDefs registered here
  itemDefs: procedure-basic, procedure-coded
  procedure-fertility/              ← context (no itemDefs)
  …                                 ← future: procedure-cardiology, …
```

v1 ships only `*-fertility` context streams (STORMM unblock). Other context placeholders land when their forms drive the demand.

### `role: context` flag

Context streams are tagged in YAML with `role: context`:

```yaml
- id: treatment-fertility
  name: Fertility
  role: context
```

The flag tells consumers (settings trees, form engines, dashboards) that the stream is a **descendant-streamId marker for D3 resolution** — not a data-bearing bucket. No itemDef is registered there; events are placed there only via `eventTemplate({ context })` against a parent-registered itemDef.

Implicit default for all other streams is "data" (no `role` declaration required). The field flows through `dist/streamsTree.json` and `pack.json` as-is — `src/streams.js` parses YAML and re-emits the stream node verbatim.

Runtime helper: `HDSModelStreams#isContext(streamId)` in `hds-lib-js` returns `true` iff the stream has `role: 'context'`. UI consumers (webapp settings tree, doctor-dashboard patient view, hds-forms-js section renderer) should use the helper to elide / mute / re-render these streams as metadata rather than as separate input buckets. Tracked under Plan 53.

## Item shape

```yaml
treatment-basic:
  streamId: treatment
  eventType: treatment/basic
  payload:
    name:    text                    # "IVF", "Chemotherapy regimen", "CBT"
    count:   number (optional)       # Flavour A: lifetime aggregate count
    notes:   text (optional)
  # Flavour B span: event.time = start, event.duration = seconds (native, not payload)

treatment-coded:
  streamId: treatment
  eventType: treatment/coded-v1
  payload:
    regimen: { label, codes: [...] } # codes from datasets-service (a writer coding without it: CONDITION.md § codes[].hdsId)
    count, notes                     # same as basic

procedure-basic:
  streamId: procedure
  eventType: procedure/basic
  payload:
    name:          text               # "Laparoscopy", "HSG", "Polypectomy"
    count:         number (optional)  # Flavour A: lifetime occurrences
    robotAssisted: bool (optional)    # robot-assisted; absent = not recorded
    findings:      array (optional)   # see below
    contrast:      object (optional)  # 4.98.0, see below: { medium?, agent? }
    notes:         text (optional)
  # Flavour B date: event.time (native). Procedures are point-in-time: no event.duration on the forms
  # (a native duration, as an imported operation's start and end, renders as a period: § FHIR).

procedure-coded:
  streamId: procedure
  eventType: procedure/coded-v1
  payload:
    procedure: { label, codes: [...] }
    count, robotAssisted, findings, contrast, notes
```

> **Timing is carried by Pryv-native event fields, not by the payload.** `period.{start,end}` and
> `performed.date` were removed in 1.8.1 — a treatment span is `event.time` + `event.duration`
> (`duration: null` while ongoing; no duration is a point event: PARTIAL-DATES.md § The rule), and a
> procedure is `event.time` alone. Existing events that still
> carry the old keys validate (`additionalProperties` is open), but new writers must not emit them.

### Flavours via eventType variation, same item key

- **Flavour A — aggregate intake** (intake forms; "have you ever had X?"): `count: N`, `count > 0` means yes. One event captures lifetime history.
- **Flavour B — per-event / per-cycle** (longitudinal capture): `event.time` carries the occurrence (plus `event.duration` for a treatment span), no `count`. Each occurrence is a distinct event.

The shape distinction is `count` in the payload versus the native `event.time` / `event.duration` fields, not distinct itemDefs. Forms decide which fields to surface.

### Procedure findings

`procedure-basic.findings[]` is an open-vocabulary array describing procedure-bound observations (what was seen during this specific procedure event):

```yaml
findings:
  - type:  text          # "endometriosis-localisation", "adhesions",
                         # "fibroid", "modality", …
    value: text | bool | composite
    notes: text (optional)
```

The form preset declares which finding `type`s to surface per procedure label. **Cross-procedure persistent diagnoses** (e.g. "patient has been told they have endometriosis, regardless of which procedure detected it") are out of scope for Plan 46 — a future `diagnosis-*` plan handles them.

### Contrast (4.98.0)

`contrast` (optional, on both `procedure/basic` and `procedure/coded-v1`; site-agents#95) is the contrast medium a
procedure used, as the source states it. A hysterosalpingography report says whether the contrast was oil-based or
water-soluble, and often names the product: both matter to a fertility reading (an oil-based flush is itself studied
as a fertility intervention).

```json
{
  "procedure": { "label": { "en": "Fluoroscopic hysterosalpingography with contrast" },
                 "codes": [{ "code": "418120006", "system": "SNOMED-CT", "hdsId": "…" }] },
  "contrast": {
    "medium": "oil-based",
    "agent": { "label": { "en": "ethiodized oil" }, "codes": [{ "code": "…", "system": "ATC", "hdsId": "…" }] }
  }
}
```

- **`medium`**: `oil-based` or `water-soluble`, the class of contrast medium as the source states it. Absent = not
  stated; a writer never infers it from the agent.
- **`agent`**: a coded pick from the medication datasets search (datasets-service), e.g. iohexol (water-soluble) or
  ethiodized oil (oil-based). Its shape is the allergy `allergen`'s, with the same strictness (`label.en` non-empty,
  at least one code, each with `code`, `system` and `hdsId`), plus the drug's informative fields (`ingredient`,
  `strength`, `doseForm`) as datasets-service gives them, optional. A product with no code is not written as an
  agent: state the medium alone, or name it in `notes`.
- **At least one of the two** (`minProperties: 1`), no other key (`additionalProperties: false`). Absent `contrast`
  means not stated, never "no contrast".
- **No form field this release**: a form or an importer writes it from the eventType schema. Not rendered to FHIR
  (no composite field, so no `ignore` entry, as for `findings`); the future target is `Procedure.usedCode`, the
  agent's codings.

### No named-leaf items

There is no `treatment-fertility-iui`, no `procedure-fertility-laparoscopy`. The `name` / `regimen.label` / `procedure.label` carries clinical identity; the streamId (via D3) carries clinical-domain context. Open vocabulary by default; STORMM presets, FEMM forms, oncology PROs surface their own candidate-label lists.

## Context-via-substream resolution (D3)

This plan introduces a generic resolution mechanic — same closest-ancestor walk-up used by Plan 45's clientData lookup (`hds-lib-js/ts/appTemplates/resolveStream.ts`) and by `HDSModelAuthorizations` parent-covers-child de-dup — applied at the data-model itemDef layer.

**The rule.** An itemDef registers at a single canonical `streamId`. Events of that itemDef's `eventType` may be placed at the canonical `streamId` **or any descendant**. Resolution:

1. Try direct match `(itemDef.eventType === event.type && itemDef.streamId === event.streamIds[0])`.
2. If no match, **walk up the stream tree** from `event.streamIds[0]`. At each ancestor, retry the direct match. Closest ancestor wins.

**Event creation.** `eventTemplate(itemDef, opts?: { context?: string })`:

- No `context`: `streamIds: [itemDef.streamId]`.
- With `context`: `streamIds: [context]`. The `context` MUST be `itemDef.streamId` or a descendant; the validator rejects otherwise.
- The streamIds array is **always length-1** under D3. Multi-streamId tagging is reserved for the future `tags/` root (see [`TAGS.md`](./TAGS.md)).

### Worked example — STORMM Q16 IVF intake

STORMM intake records "patient has had 2 IVF cycles." The form section declares:

```yaml
itemKeys: [treatment-coded]
itemCustomizations:
  treatment-coded:
    context: treatment-fertility    # per-item D3 context
```

User searches `/treatment?search=ivf` (datasets-service) and selects **In vitro fertilization** (SCTID `52637005`). Submits with `count: 2`.

The form engine:

1. Calls `treatment-coded.eventTemplate({ context: 'treatment-fertility' })` → `{ streamIds: ['treatment-fertility'], type: 'treatment/coded-v1' }`. (Validator confirms `treatment-fertility` is descendant of `treatment`.)
2. Merges payload → final event:
   ```json
   {
     "streamIds": ["treatment-fertility"],
     "type": "treatment/coded-v1",
     "content": {
       "regimen": { "label": { "en": "In vitro fertilization" }, "codes": [{ "code": "52637005", "system": "SNOMED-CT", … }] },
       "count": 2
     }
   }
   ```
3. POSTs to Pryv. The event lives under `treatment-fertility` — not at `treatment` itself.

When the form prefills next time, `forEvent({ type: 'treatment/coded-v1', streamIds: ['treatment-fertility'] })` walks `treatment-fertility → treatment`, finds `treatment-coded` registered at `treatment`, returns it. The same itemDef serves all `treatment-*` contexts (fertility today, oncology / mental-health / cardiology when those streams land) without itemDef proliferation.

### ART cycle counts have no items of their own — they are this shape

**There is no `fertility-art-*` item, and there should not be one.** "How many IVF cycles have you
had", "how many stimulated cycles" and the rest of an ART history are Flavour A intake counts, so
they are already expressed by the worked example above: `treatment-coded` at context
`treatment-fertility`, regimen from the datasets-service `treatment` dataset, `count: N`.

The seeded ART regimens are In vitro fertilization (`52637005`), Artificial insemination
(`58533008`), Intrauterine insemination (`265064001`), Ovulation induction (`61285001`),
Controlled ovarian stimulation (`732970000`), ICSI and egg donation.

**Why this is worth stating explicitly.** An aggregate count looks like it wants a
`<domain>-<concept>-count` item. The model carries four `-count` items, but the only two that are
*recalled lifetime histories*, `fertility-miscarriages-count` and `fertility-cycles-charted-count`,
are both **deprecated** precisely because the fact belongs on a per-occurrence record instead.
(`family-children-count` and `body-vulva-mucus-inspect-count` are active and are not that shape.) Adding ART counts as new items would fork a concept that is already
published, seeded and consumed (STORMM's `prior_ivf` / `prior_iui` / `prior_ovulation_induction` all
derive from `treatment-coded` at `treatment-fertility`), and a cohort query would then have to union
a coded treatment record with a bare number. Reviewed and rejected on these grounds 2026-09-15
(site-agents#4 item 12).

**The regimen code, not a retrieval rule, decides the bucket.** That is deliberate: a boundary drawn
at oocyte retrieval would put a *cancelled* IVF cycle in the non-IVF bucket and leave natural-cycle
IVF with nowhere to go. ICMART/WHO counts initiated, aspiration and transfer cycles as separate
figures: the regimen separates IVF from ovulation induction from IUI, while the aspiration and
transfer counts come from `procedure-coded` (oocyte recovery `177037000`, embryo transfer
`75456002`). Between them the figures stay separable without the model having to adjudicate.

**A fixed field is a form setting, not an item.** An intake form wants "IVF cycles: __", not a search
box. hds-forms-js 0.16.0 and later does this with `itemCustomizations['treatment-coded'].pin`: the
form shows the pinned concept as static text and asks only for the companion fields (`count`,
`notes`). The event it writes is the
same as one written after a search, so the model needs nothing more.

### Care-programme history has no item of its own either

"Have you been cared for in a restorative reproductive medicine (RRM) programme such as
NaProTECHNOLOGY, FEMM or Neo Fertility?" has the same shape: `treatment-coded` at context
`treatment-fertility`, with the regimen SNOMED `718701005` *Natural family planning method
(regime/therapy)*. The International Edition has no RRM concept and no concept per programme, so
the datasets-service seed documents this concept as the RRM umbrella and carries the programme
names as synonyms. Record "ever / how many" with `count` (`0` = never), or each span of care with
`event.time` + `event.duration`. Put the programme's name in `notes` and leave `regimen` as the
dataset returns it. Each partner's history is written on that partner's own account: an event never
carries a "whose history" qualifier, so a couple's intake writes to two accounts.

This is not `fertility-tracking-method`. That item records the charting method or device a person
uses (Billings, Creighton, FEMM, Marquette and others). Care-programme history records having been
under a practitioner's care in such a programme. The same name can appear in both: charting with a
method and being treated in its programme are two facts, two events. Functional medicine is not RRM
and has no SNOMED concept, so it stays free text: a `treatment-basic` event named for it, never the
`notes` of a `718701005` event, which would assert RRM care. Decided 2026-10-13 (site-agents#4).

### Cross-tree context naming convention

When multiple roots accept the same clinical-domain context, mirror the suffix:

```
treatment/treatment-fertility/
procedure/procedure-fertility/
medication-intake/medication-intake-fertility/   ← not defined; if ever needed it hangs
                                     HERE, never under `medication/` (see below)
note/note-fertility/               ← hypothetical: no `note` root exists. Illustrates the
                                     walk-up only: a note-txt itemDef at `note` would
                                     resolve events placed at any `note-*` descendant
```

Tools (and the future `tags/` root) can then ask "give me all fertility-context events" by querying `*-fertility` across roots. This is a documented convention, not a code-enforced invariant — keep new context streamIds aligned with existing clinical-domain suffixes.

**Corrected 2026-09-17.** This block used to draw `medication/medication-fertility/` "when the
medication subtree adopts the pattern". **The model cannot deliver that shape.** D3 resolves an
event by walking *up* the ancestors of its streamId until it finds a registered itemDef, and in the
medication subtree nothing is registered at the bare `medication` root: `medication-intake-basic`
and `medication-intake-coded` register at `medication-intake`, `medication-prescription-coded` at
`medication-prescription`. A context hung under `medication` therefore has no itemDef anywhere in
its ancestor chain, so `findItemForEvent` returns `null` and `eventTemplate({ context })` throws
because the context is not a descendant of the itemDef's own `streamId`.

So a medication-side context must hang under **the subtree that actually hosts the itemDef**:
`medication-intake-fertility` under `medication-intake` (and, if ever needed,
`medication-prescription-fertility` under `medication-prescription`). The `*-fertility` suffix is
preserved, so the cross-root query above still works. Neither stream exists today, and no current
requirement calls for one. See also `TAGS.md`, which offers `tags/hds/fertility` as the other route
to "this medication was for fertility"; settle which applies before creating a context here.

**Do not "fix" this by registering a new coded item at bare `medication`.** That would make the same
coded intake writable two incompatible ways, once at `medication-intake` and once at the new root
item, which is the equivalent-twin failure mode that got the ART-cycle-count draft rejected in
review. Moving a published item's `streamId` is not an option either: the deprecated-alias mechanism
does not cover it.

## Boundary with `medication-*`

- `medication-*` records what was **taken** (with dose, route, schedule). One event per intake, or one
  event per regimen: an event with a `duration` covering the period, and `intake.frequency`
  (`{times, period, periodUnit}`), `intake.asNeeded` and `intake.note` (the regimen as printed) since
  3.23.0, spelled exactly as `medication/prescription-v1` `posology` (site-agents#31). An ongoing
  regimen has `duration: null`; a finished one may span up to 50 years (`maxSeconds`, a UI hint,
  site-agents#32), and the cores never cap it.
- A treatment may aggregate medications and procedures; a procedure may have associated peri-procedure medications. The subdomains compose; they do not subsume each other.
- **Prescribed nutrition is not a treatment.** A diet, an oral nutritional supplement or tube feeding with a formula is a `nutrition-regimen` line, whatever list the source prints it in (a discharge letter often ends its treatment list with "Nutrition entérale …"): never `treatment-basic`. Parenteral nutrition is a medication period; a gastrostomy or the placement of a feeding tube is a procedure. The table is in NUTRITION.md § One fact, one home.

## Edge case — IVF egg retrieval

Both "part of an IVF treatment" and "a single procedure event." Resolution under D3:

- The retrieval is a **`procedure-basic`** event with `name: "IVF egg retrieval"`, `context: procedure-fertility`. SNOMED-CT concept: `177037000 |Oocyte recovery|`.
- The treatment-level identity ("patient is doing IVF") is captured by a separate **`treatment-basic`** / **`treatment-coded`** event.
- Aggregation across the two layers is reconstructed at query time. No hierarchical link is modelled in v1.

## Coded vocabulary

Coded variants resolve via `datasets-service`:

- Datasource declarations: `definitions/datasources/treatments.yaml` (`datasets://treatment`), `definitions/datasources/procedures.yaml` (`datasets://procedure`).
- v1 seed: `datasets-service/datasets/SNOMED-CT-STORMM/{treatments,procedures}.json` — ~25 hand-curated SNOMED-CT entries covering Plan 47 STORMM fertility intake. Complementary with any future full SNOMED-CT procedures fetcher.
- Future expansions: ICD-10-PCS (US public domain), CPT (license-restricted), full SNOMED-CT.

## FHIR

**Procedures render as a FHIR R4 `Procedure`** (plan 115 procedures slice; the block, the profiles and the import
rules are in [FHIR-MAPPING.md § Procedures](FHIR-MAPPING.md#procedures-procedure)). Both items of the `procedure`
stream carry a block under the bare SMART scope key `Procedure`, and so do both treatment items: `patient/Procedure.rs` is a
grant on the `procedure` and `treatment` roots, `procedure-fertility` and `treatment-fertility` included.

| Event | Procedure |
|---|---|
| `procedure` (coded) / `name` (basic) | `code`: the coded selection with its label as text / the name as text |
| `event.time` | `performedDateTime`, at the precision of the event ([PARTIAL-DATES.md](PARTIAL-DATES.md)) |
| `event.time` + a positive `event.duration` | `performedPeriod` (an imported operation with a start and an end) |
| (none) | `status: completed`: a procedure event is a procedure that took place |
| `notes` | `note` |
| `count` (Flavour A) | **no Procedure**: the event is a lifetime tally, an Observation of the count |
| `robotAssisted`, `findings` | not rendered |
| `contrast` (4.98.0) | not rendered yet (future: `Procedure.usedCode`) |

- **Flavour A never becomes a Procedure.** "Had it 2 times" (or `0`: never) states no date of any procedure, its
  `event.time` is when the question was answered, and one resource would state several procedures, or one that never
  happened, as one that was performed. A reader of the grant sees the event as an Observation of the count, with what was
  counted and the notes ([FHIR-MAPPING.md § A lifetime tally](FHIR-MAPPING.md#a-lifetime-tally-an-observation)). A writer that
  knows the dates writes Flavour B, one event per occurrence, and those are Procedures.
- **A Flavour A event MUST carry `count`** (`0` included): the split is `count != null` and nothing else. An intake
  answer written without it is read as one dated procedure performed at `event.time` and served as a completed
  Procedure. The apps show `×N` only above 1, so `count: 1` looks like a single procedure there and is a tally in
  FHIR: when the date is known, write Flavour B, without `count`.
- **`count` and `notes` are reserved names** on every eventType an item maps to `Procedure` (the treatment
  eventTypes included): the renderer reads them by name, so neither can take another meaning. And nothing under
  `procedure` can ever be served as a category-scoped Observation (`findings` included): the streams are locked under
  the `Procedure` pair (FHIR-MAPPING.md § Procedures, one-way doors).
- **Not a completed procedure, not rendered:** an event dated in the future (a planned operation), a span that ends
  in the future, and content carrying the legacy `performed` key (before 1.8.1, when the event time was the entry
  date) are refused and reported, never served as a Procedure. "In the future" is a UTC rule on a partial date: a
  date known to the day is in the future until 00:00 UTC of that day (a month or a year until 00:00 UTC on its first
  day); an exact time is compared as an instant.
- **`robotAssisted` is a form field since 4.8.0, `findings` is not** (`procedure-basic`'s composite is `name`,
  `count`, `robotAssisted`, `notes`; B-2026-11-16-1). `robotAssisted` is a checkbox, listed in the block's `ignore`,
  so the rendering is unchanged. A form writes `true` when ticked and `false` only after an untick (untouched: absent),
  so readers treat absent and `false` alike unless they need the distinction. `findings` is an open-vocabulary array
  of objects, which no composite field type holds: a form preset that surfaces findings writes them itself. Both stay
  unrendered on purpose, so nothing is lost. `procedure-coded` has no composite: its form already offered both fields
  from the eventType schema.
- **No status is stored.** A planned, cancelled or interrupted procedure has no place on these items; a FHIR
  Procedure that is not `completed` is refused on import rather than stored as done. If the model ever needs one, it
  is an optional `status` property on the two eventTypes (additive), rendered when present.
- **`event.duration`.** The items declare none (a procedure is a point in time on the forms), and a native duration
  is honoured both ways: rendered as `performedPeriod`, written from a `performedPeriod` with an end. An open span
  (`duration: null`) is not a completed procedure and is refused.
- **Treatments are a `Procedure` too, over a period** (plan 133; [FHIR-MAPPING.md § Treatments](FHIR-MAPPING.md#treatments-procedure-over-a-period)).
  The status comes from the span: `duration: null` is `in-progress`, an ended span `completed`, a span with a planned end
  `in-progress`, and a point `unknown` (it does not say whether the course is over). So a writer that knows a course is
  over or still running writes its `duration`. A lifetime tally (`count`) is no Procedure, as above. The `treatment` root
  joins `patient/Procedure.rs`. A FHIR Procedure imports here only when an HDS export's `meta.tag` or the caller names the
  item.

## External systems & cross-walk

| System | Coded analog |
|---|---|
| **HL7 FHIR** | `Procedure` resource (single-event; mapped, § FHIR above). Regimens: listed here as `CarePlan` / `MedicationStatement` since Plan 46; on a closer look a treatment event is a `Procedure` over a period (§ FHIR above, mapped since plan 133). `Procedure.category` is a small cross-cutting tag (Surgical / Diagnostic / Counseling / …): clinical domain lives in `code` + `bodySite`, not in category. D3's domain-context streamId is the data-model analog. |
| **SNOMED CT** | Procedures form a deep poly-hierarchy under `71388002 \|Procedure\|`, organised by `Procedure by site` and `Procedure by method`. Concepts have multiple parents; D3's walk-up captures one organisational axis (clinical domain) — the rest stays in datasets-service codes. |
| **LOINC** | Not applicable. LOINC is observation/measurement, not procedure coding. |

## Files

- Streams: `definitions/streams/treatment.yaml`, `definitions/streams/procedure.yaml`
- Items: `definitions/items/treatment.yaml`, `definitions/items/procedure.yaml`
- EventTypes: `definitions/eventTypes/eventTypes-hds.json` (`treatment/basic`, `treatment/coded-v1`, `procedure/basic`, `procedure/coded-v1`)
- Datasources: `definitions/datasources/treatments.yaml`, `definitions/datasources/procedures.yaml`
- Lib resolution: `data-model/src/items.js#findItemForEvent`, `data-model/src/streams.js#getAncestorsById/isDescendantOf`; `hds-lib-js/ts/HDSModel/HDSModel-ItemsDefs.ts#forEvent` (walk-up); `hds-lib-js/ts/HDSModel/HDSItemDef.ts#eventTemplate` (context).
