# Functional Status — Cross-system Compatibility

How HDS `function-*` items map to external systems and clinical terminologies.

The `function` domain captures the clinical construct of **functional status** — the patient's ability to perform key life activities. It is distinct from:

- **`body-*`** — physiological measurements (weight, temperature, …).
- **`symptom-*`** — symptom observations (pain, nausea, …).
- **`wellbeing-*`** — subjective psychological / behavioural self-reports (mood, mental distress, self-rated health).

Functional status aligns with the **International Classification of Functioning, Disability and Health (ICF)** published by the WHO, specifically the "Activities and Participation" component.

Three of its items are **self-rated severities**. The fourth, `function-work-incapacity`, is a **certified fact**: a period a doctor certified the person unable to work (§ Work incapacity). It shares their eventType and nothing else: a reader never averages it with them, and never reads its `0.5` as "moderate problems".

## Items

| HDS item | ICF code(s) | Construct |
|----------|-------------|-----------|
| `function-mobility` | `d450` Walking | Walking / lower-limb functional severity |
| `function-self-care` | `d510` Washing oneself, `d540` Dressing | Personal-care activities (ADL) |
| `function-usual-activities` | `d630`/`d640` Household tasks, `d845`–`d859` Work and employment, `d920` Recreation and leisure | Role / participation across life domains |
| `function-work-incapacity` | *(none asserted)* | A doctor's certificate of incapacity for work: a share and a period (§ Work incapacity) |

The first three use the canonical 5-level severity scale on `ratio/proportion` — hooks `0.0 / 0.25 / 0.5 / 0.75 / 1.0`. See `DESIGN-NOTES.md` → "Scale hook placement" for the governing rule, and `SYMPTOMS.md` → "Severity mapping" for the parallel rule in symptoms.

## Work incapacity: `function-work-incapacity` (site-agents#87)

A period of certified incapacity for work is a universal, dated, comparable fact (arrêt de travail, certificat
d'incapacité de travail, Arbeitsunfähigkeit, fit note). The paper is stored anyway, as a `medical-certificate`
document; this item is the period it certifies, so that a timeline can show it and a form can prefill it. A number
and a span carry no diagnosis: it is what the certificate gives an employer.

```json
{ "streamIds": ["function-work-incapacity"], "type": "ratio/proportion",
  "time": 1741003200, "duration": 1123200, "content": 1,
  "clientData": { "hdsTimePrecision": "day", "related": { "<document event id>": true } } }
```

"Incapacité de travail à 100 % du 3 au 16 mars 2025": `1741003200` is 2025-03-03T12:00:00Z, `1123200` is 13 days.

A plain `type: number` item on `ratio/proportion`, shown as a percentage (`number.display.multiplier: 100`), with a
`duration` block (`canBeNull: true`), `repeatable: unlimited`, flat under `function` like its three siblings. No new
eventType. It is not a select: certificates print any percentage (20, 50, 70, 80), and there are no scale hooks to
place.

- **What it is.** A doctor's certificate of incapacity for the person's own job: the certified share and its period.
  `1` is fully unable to work, `0.5` is half. The share is of her own working time or workload, as the certificate
  states it: a part-time worker certified 100 % stores `1`. It is never multiplied by `lifestyle-work-time-share`
  (her working time as a share of full time, [LIFESTYLE.md](LIFESTYLE.md) § Work) by a writer; a reader that wants
  the share of a full-time job that is lost does that product itself, and says so.
- **What it is not.** Never an insurer's or an expert's assessment of the capacity that can be demanded of her
  ("capacité de travail exigible", in the usual or in an adapted activity), never a disability-pension degree, never
  a self-estimate. Those stay in their document. **No arithmetic turns one into this item**: an assessed capacity is
  another statement (another author, another purpose, a full-time reference, sometimes another activity), so
  "capacité exigible 70 %" is not an incapacity of 30 %.
- **A certificate worded as a remaining capacity for the same job** ("reprise à 50 % dès le …", "arbeitsfähig zu
  50 %") is the same statement by the same doctor: it is written as its complement, computed on the printed whole
  percent, `(100 − p) / 100`, never `1 − c` on a float. Nothing else is converted. A return to work the person
  reports in a narrative is not a certificate and is not written.
- **Never `0`.** A return to work is the end of the period. A statement of full capacity is not an incapacity and is
  not written.
- **Span.** `time` is the first day (12:00 UTC, `hdsTimePrecision: day`). "du … au …": a `duration` to the last day
  (an end in the future is the certified end, and the period is running until then). "dès le …" with no end: no
  duration, read as "from <date>, end not stated", never counted as current. `duration: null` only from the person's
  own statement that it is running now, never from an importer. A certificate known to the month carries no
  duration and reads as that month; a writer that knows both days writes them at `day` precision.
  `hdsTimePrecision: unknown` is not allowed ([PARTIAL-DATES.md](PARTIAL-DATES.md)).
- **A new event never ends another one.** An extension is a second event. A writer that sees the stop sets the
  earlier `duration`. No reader infers an end from a later event.
- **A stored value above `1` is invalid** (a writer stored the percentage): readers refuse it, never divide it.
- **Not the employment status.** A person on sick leave is still `employed` in `lifestyle-work-employment-status`;
  `unable-to-work` there is her standing situation, not a certificate. Neither is derived from the other.

What a reader gets wrong, reading cold: "capacité de travail 70 %" stored as `0.7` here (it is not written here at
all, unless it is a certificate for the same job, and then as `0.3`); `50` stored for 50 %; "100 % on 3 March" shown
for a start-only event (it is "from 3 March, end not stated"); "can she work?" answered from the latest event
whatever its age (only `null`, or a span that covers today, says she is certified unable now); the four `function-*`
values averaged in a dashboard.

**Consent.** A grant on `function-work-incapacity` reads the share and the dates of each certified period: that she
was ill and how long, never why. It is the one leaf an employer- or insurer-facing app should be granted, never the
`function` root. The root's description says a root grant reads these periods. No `fhir` block: no standard code
exists for a certified share (no LOINC term found), and a category would be permanent. Until it has one, the generic
Observation that serves it carries the start date only (no period) and the share as a bare proportion (`0.5`, no
unit, not ×100): a FHIR reader sees "0.5 on 3 March", the misreading this page warns of.

**Where the rest goes meanwhile.** A disability-insurance report (its "capacité exigible" figures, usual and adapted)
is a document, and so is the decision letter (`documents-admin-insurance`). If those figures become values, they are
items of their own, stored as printed, in the capacity direction (`function-work-capacity-*`), never a conversion
onto this item. Cause, restrictions and presence versus performance are not modelled.

SNOMED CT has findings for the binary states (unfit for work, fit with restrictions, on sick leave) and none for a
percentage; the item references the observable `302119000` Fitness for work. ICF `d850` "remunerative employment" is
the likely ICF code; it is not asserted, as it was not checked against an ICF source.

## External systems

### ICF qualifier (WHO) — the primary reference

The ICF `Generic Qualifier` scale is a 5-level severity applicable to every ICF code:

| ICF qualifier | HDS ratio value | HDS label |
|---|---|---|
| 0 NO problem | 0.0 | No difficulty |
| 1 MILD problem | 0.25 | Mild difficulty |
| 2 MODERATE problem | 0.5 | Moderate difficulty |
| 3 SEVERE problem | 0.75 | Severe difficulty |
| 4 COMPLETE problem | 1.0 | Not possible |

Same five levels as the ICF generic qualifier; the wording is HDS's own (the ICF says "problem", HDS says "difficulty").

**This is the canonical axis.** WHODAS 2.0, EQ-5D-5L, and PROMIS Physical Function all derive their 5-level Likert scales from this ICF qualifier.

### WHODAS 2.0 (WHO Disability Assessment Schedule)

Six domains × 5-level Likert — direct structural match. Each WHODAS domain maps to one or more HDS `function-*` items:

| WHODAS domain | HDS item(s) |
|---|---|
| Cognition | *(not yet modelled — candidate for `function-cognition`)* |
| Mobility | `function-mobility` |
| Self-care | `function-self-care` |
| Getting along | *(not yet modelled)* |
| Life activities | `function-usual-activities` (household + work sub-facets can be split later) |
| Participation | `function-usual-activities` |

### EQ-5D-5L dimensions 1–3

Plan 44 introduces these items to serve EQ-5D-5L D1 (Mobility), D2 (Self-care), D3 (Usual activities). The EuroQol wording ("I have no problems walking" etc.) is carried at the form-template level via `itemCustomizations.labels` in `doctor-dashboard`'s preset — **not** in the item definition, preserving item reusability across other PROs. The data model is published under CC BY 4.0 and EuroQol licenses its wording "or parts thereof", so the items' own descriptions and options are HDS's wording, not a paraphrase of the EuroQol text (4.95.3).

### PROMIS Physical Function / Social Roles Short Forms

PROMIS SF 4a uses a 5-level Likert ("Unable / With much difficulty / With some difficulty / With a little difficulty / Without any difficulty"). Maps directly to the same 0..1 hooks after inversion (the PROMIS scale runs in the opposite direction — "no difficulty" is the positive anchor). Bridges doing PROMIS ingestion should map by label to the HDS hook, not by ordinal position.

### SF-36 Physical Functioning (PF)

SF-36 PF uses a 3-level per-item Likert ("Limited a lot / Limited a little / Not limited at all") across 10 questions, summed into a subscale. The per-item 3-level scale collapses to HDS hooks `1.0 / 0.5 / 0.0` respectively. Per-item storage is useful if captured natively; SF-36 forms typically ship the total subscore separately.

### Katz ADL / Barthel Index

These classical ADL scales use binary or 2–4 level per-item responses and sum to a total score. Per-item responses for bathing / dressing / continence / transferring / toileting / feeding map to `function-self-care` (split further only when clinically meaningful). Totals are derived — recipients compute them from the per-item events.

### SNOMED CT

- `function-mobility`: `301438001` Ability to mobilize (observable entity)
- `function-self-care`: `228151002` Personal care disability (finding)
- `function-usual-activities`: `284545001` Ability to perform activities of everyday life (observable entity)
- `function-work-incapacity`: `302119000` Fitness for work (observable entity)

Finer-grained SNOMED concepts (unable to walk, uses walker, needs assistance for bathing, etc.) can be attached as additional references on more specific items if the domain is extended.

### FHIR

- `Observation` with `category = survey` and a `code` pointing to the relevant LOINC / SNOMED code.
- For multi-item instrument captures (PROMIS SF 4a, WHODAS, SF-36), a `QuestionnaireResponse` wraps the individual answers; the per-item `function-*` events are the underlying HDS storage.

## Design decisions

### 2026-04-24 — Plan 44

1. **New top-level `function/` domain.** Distinct from `symptom-*` (sensation), `wellbeing-*` (psychological / subjective), and `body-*` (physiological). Mirrors the ICF "Activities and Participation" component.
2. **Three items at launch.** `function-mobility`, `function-self-care`, `function-usual-activities` — matches EQ-5D-5L D1–D3 directly and covers the most widely-used PROMIS / SF-36 / WHODAS / Katz / Barthel subscales. Future extensions (cognition, communication, stair-climbing, fine motor, etc.) add sibling items as real use cases land.
3. **Shared severity scale.** 5-level `ratio/proportion` hooks `0.0 / 0.25 / 0.5 / 0.75 / 1.0`. Matches the severity family across `symptom-pain-severity`, `wellbeing-mental-distress*`, and the ICF qualifier. One scale, one reader, one converter.
4. **Generic wording in the item.** "No difficulty / Mild / Moderate / Severe difficulty / Not possible" at the item level (4.95.3; until 4.95.2 "No problems / Slight / Moderate / Severe problems / Unable", the EQ-5D-5L level wording, and descriptions that followed the EQ-5D-5L text); instrument-specific phrasings (EuroQol's first-person sentences, WHODAS's frequency framing, etc.) live at the form-template level via the label-override mechanism in `hds-forms-js`.

## Open extensions (future items, not in this plan)

- `function-cognition` — cognitive functioning severity (matches WHODAS Cognition, SF-36 Role-Emotional subset, ICF `d1*`).
- `function-communication` — speaking / understanding (ICF `d3*`).
- `function-stair-climbing` — stair-specific mobility sub-facet.
- `function-fine-motor` — manipulation / dexterity (ICF `d440`).
- `function-transferring` — bed-to-chair transfers (Katz item, Barthel component).

- `function-work-capacity-usual`, `function-work-capacity-adapted` — an insurer's assessment of the capacity that can be demanded, stored as printed (§ Work incapacity, "Where the rest goes meanwhile"). One form type from one archive so far.

Add when a concrete use case (PRO, bridge, clinical form) needs it. No speculative additions.
