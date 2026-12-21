# Nutrition — nutritional state and prescribed nutrition

What the `nutrition` domain covers, and the boundaries that keep it apart from `lifestyle-diet`, `treatment` and
`medication`.

## What exists

| item | eventType | type | repeatable | stream |
|---|---|---|---|---|
| `nutrition-appetite` | `ratio/proportion` | select | `P1D` | `nutrition-appetite` |
| `nutrition-regimen` | `nutrition/regimen-v1` | composite, with a `duration` | `unlimited` | `nutrition-regimen` |

Two items. The domain is deliberately small, and the boundaries below are the reason.

## The boundaries: `nutrition` vs `lifestyle-diet`

This is the distinction most likely to be got wrong, because all three sound like "food".

| | records | example | shape |
|---|---|---|---|
| **`nutrition-appetite`** (and later intake items) | the body's nutritional **state**, as the person experiences it | appetite today | a daily observation |
| **`nutrition-regimen`** | what a care team **prescribed or advised**, over the period it was in force | a low-microbial diet from 3 to 17 March; tube feeding at 800 kcal a day | a regimen over a span, like `treatment-*` |
| **`lifestyle-diet-*`** | what the person **follows**, as a standing statement of her own | vegetarian, gluten-free | a dated snapshot |

Appetite is something that happens to you and changes day to day, which is why `nutrition-appetite` is
`repeatable: P1D` — at most one entry per day. A dietary pattern is something you decide and hold for
months, which is why `lifestyle-diet-pattern` is `repeatable: any` and lives under `lifestyle`, the
health-related-behaviour domain. See [`LIFESTYLE.md`](LIFESTYLE.md).

The placement was considered explicitly when the lifestyle domain was added (plan 100, 3.10.0): diet
could have become `nutrition-diet` under this parent. It did not, because tobacco and alcohol have no
plausible existing parent and splitting diet away from them would scatter one social-history screener
across two roots.

**The same diet can be on both sides, and neither is derived from the other.** A prescribed gluten-free diet is a
`nutrition-regimen` line; "I eat gluten-free" is a `lifestyle-diet-restriction` snapshot. They are two events on two
streams, stated by two parties. A writer never writes one from the other, and a reader that lists "her diets" names
each with its source (prescribed, or followed) and does not count the diet twice.

## Prescribed nutrition: `nutrition-regimen` (site-agents#85)

One event is **one line of prescribed nutrition**: a diet, an oral nutritional supplement or tube feeding that a care
team prescribed or advised, as an order sheet, a discharge letter or the person states it. Lines are concurrent by
nature (a base diet, a supplement twice a day and tube feeding at night are three events), so the stream is not
`singleActivity` and **a new line never ends another one**.

```json
{ "streamIds": ["nutrition-regimen"], "type": "nutrition/regimen-v1",
  "time": 1741003200, "duration": 1209600,
  "content": { "kind": "diet", "diets": ["low-microbial"] },
  "clientData": { "hdsTimePrecision": "day", "related": { "<document event id>": true } } }
```
```json
{ "streamIds": ["nutrition-regimen"], "type": "nutrition/regimen-v1", "time": 1741003200,
  "content": { "kind": "enteral", "name": "<formula name as printed>",
               "dailyEnergyValue": 800, "dailyEnergyUnit": "energy/kcal" },
  "clientData": { "hdsTimePrecision": "day" } }
```
```json
{ "streamIds": ["nutrition-regimen"], "type": "nutrition/regimen-v1", "time": 1741003200,
  "content": { "kind": "diet", "name": "Régime GvHD gastro",
               "diets": ["low-fiber", "low-fat", "lactose-free"], "notes": "à poursuivre au moins 3 mois" },
  "clientData": { "hdsTimePrecision": "day" } }
```

`1741003200` is 2025-03-03T12:00:00Z and `1209600` is 14 days: the first line ran from 3 to 17 March 2025. The other
two state a start and no end.

### Which precedent it follows

It is a **regimen over a span**, the shape of `treatment-*` ([TREATMENT-PROCEDURE.md](TREATMENT-PROCEDURE.md)): the
period is the event's own `time` and `duration`, and whether the line is in force, ended or of unknown end is read
from the span. There is no stored status. It is **not** shaped like `medication-prescription` (a point event written
on a day, its course in `posology.bounds`, its end in `status`): the sources state periods ("dès le", "du … au",
"for about a year"), not ordering acts.

| Rule | Same as | Opposite of |
|---|---|---|
| No `duration`: the end is not known | `treatment-*` (a point is `unknown`, never `completed`), `encounter-visit` | `medication-intake-*` (no duration is one dose) |
| `duration: null`: in force now | `treatment-*`, a medication period | `condition-coded` (never `null`) |

### `time` and `duration`

- **`event.time` is the day the line took effect**, not the day it was written (12:00 UTC, `hdsTimePrecision: day`,
  [PARTIAL-DATES.md](PARTIAL-DATES.md)).
- **`event.duration` is how long it was in force.** "du … au …": a duration to the last day. A duration whose end is
  in the future is a planned end, and the line is in force until then.
- **No duration when the end is not known.** The line then reads "from <date>, end not stated" and is **never counted
  as in force now**. An order sheet is a snapshot at its print date: a line with no stop on it was running when the
  sheet was printed, and nothing more is known.
- **`duration: null` only while it is in force, and only from the person's own statement.** An importer of documents
  never writes `null`: "dès le" in a letter of 2019 would otherwise be in force for ever.
- **A writer that sees the stop sets the duration.** Order sheets do print stops ("Stoppé le <date>", or a new order
  that replaces the line): the writer then ends the earlier line. No reader infers an end from a newer line.
- **A line that began and ended within one period of its precision** ("a low-fiber diet in March 2025", known to the
  month) carries no duration and reads as that period (PARTIAL-DATES.md § Spans). A reader cannot tell it from a start
  with no known end, so a writer that knows both days writes them at `day` precision.
- "For about a year": a duration with `hdsEndPrecision: approx` and `hdsTimeText`. A planned minimum ("au moins
  3 mois") is not an end: it goes to `notes`.
- **`hdsTimePrecision: unknown` is not allowed on this item** (PARTIAL-DATES.md § A date nobody knows).

### Fields

| Field | What | Note |
|---|---|---|
| `kind` (required) | `diet`, `supplement`, `enteral` | the route is in the kind: a diet and a supplement are by mouth, `enteral` is by tube |
| `diets` | the diet's types or restrictions, all holding at once within this one line | only on `diet` (the schema refuses it on another kind); at least one value; `normal` stands alone |
| `name` | the line's name as written or printed | a diet's own name ("Régime GvHD gastro"), or the supplement's or formula's product name. Free text, never spaces only: every reader of the stream sees it |
| `dailyEnergyValue`, `dailyEnergyUnit` | the energy this one line provides or is set at, **per day** | both or neither; the unit is `energy/kcal` |
| `notes` | free text instructions, as written | "2x/j", "en nocturne", "à poursuivre au moins 3 mois" |

The schema holds two rules: `diets` only on `kind: diet` (a supplement or tube-feeding line with `diets` is refused;
allowing modifiers on another kind later stays an additive change), and a `name` or `notes` that is not spaces only.

Rules the schema cannot hold. hds-lib `checkNutritionRegimen` (2.137.0) reports the first three (`diet-says-nothing`,
`normal-not-alone`, `opposite-diets`); it also reports `unknown-time-precision` (§ above) and `diets-not-on-diet`,
which the schema refuses too. A writer or form calls it before writing. The next two are the writer's own, since no
check can see them:

- a `diet` line carries `diets` or `name`: a diet with neither says nothing;
- `normal` is never beside another value;
- two opposite values (`high-protein` with `low-protein`, `low-potassium` with `high-potassium`) are a writer's
  error;
- a diet the list does not cover is `name` alone: there is deliberately no `other` value;
- `diets` are the modifiers the writer recognises in the printed name, in **one event**: never one event per modifier
  ("contrôlée en fibres et en sel" is one line with two values);
- a line with only `kind` is valid: "tube feeding from … to …" says everything with its kind and its span.

A product code, a volume, a frequency as a structure, and whether the line was ordered or advised are not fields in
this version: the product name is `name`, the rest is `notes` as printed. Each is additive later.

### Energy: per day, of this line only

`dailyEnergyValue` is the energy **this one line** provides or is set at, per day: "<formula> 800 kcal/j", "500 kcal
entérale en nocturne". The name carries "per day" because the unit type does not (`energy/kcal` is an amount; no
rate type is needed, as `lifestyle-alcohol-typical-quantity` is grams per drinking day on `mass/g`).

- **Never a per-serving figure.** A 300 kcal bottle twice a day is `600`, or the figure is left in `notes`.
- **Never a whole-day figure.** A whole-day energy target ("objectif 2000 kcal/j"), estimated or measured needs and
  spontaneous intake are assessments over several lines, not a line. They are **not written** in this version: the
  figure stays in the line's `notes` as printed and in the document. They are the calorie items this page defers
  (§ Deliberately not modelled).
- **A reader never sums `dailyEnergyValue` over lines** into a day total it then calls a target.
- A reader prints `kcal`, the display symbol of `energy/kcal` since 4.94.0 (the Pryv catalogue said `kg·cal` until
  its 1.6.1).
- kJ is additive: a new `dailyEnergyUnit` value on a unit type that does not exist yet.

### One fact, one home

A source prints nutrition in three places: a "Nutrition" section of an order sheet, the last line of a discharge
letter's treatment list, a dietitian's report. Where it is printed never decides where it is written.

| Source line | Home | Never |
|---|---|---|
| A diet; an oral nutritional supplement (a food for medical purposes); tube feeding with a formula | `nutrition-regimen` | `treatment-*`, whatever list the source prints it in |
| Parenteral nutrition; vitamins, minerals, electrolytes, trace elements; anything with a medicine code | `medication-intake-*` as a period (`name` as printed when no code is found), or `medication-prescription-*` | `nutrition-regimen` |
| A gastrostomy, the placement of a feeding tube | `procedure-*` | |
| A dietitian's assessment: needs, intake, a whole-day target | the document, and `notes` of the line it comments | a line of its own |

Parenteral nutrition is a medicine (a product given as an infusion), so it has no `kind` here: a period of it is a
`medication-intake-basic` period named as printed, and a reader that wants the whole nutrition picture reads both
streams. Who ordered a line is provenance: the document and the visit are linked by `clientData.related.<eventId>`
([PROVENANCE.md](PROVENANCE.md)), never written in content. What the person actually ate is another fact.

### Vocabularies

`definitions/vocabularies/nutrition.yaml` (`pack.vocabularies`) carries the labels and the SNOMED CT code of each
value; the item's option labels are the same texts. Codes verified active on SNOMED CT International 20260201.

`nutrition-regimen-kind` binds `kind`:

| value | en | fr | SNOMED CT |
|---|---|---|---|
| `diet` | Diet | Régime | `182922004` Dietary regime (regime/therapy) |
| `supplement` | Oral nutritional supplement | Complément nutritionnel oral | `448556005` Oral nutritional support (regime/therapy): close, not exact (wider than a supplement) |
| `enteral` | Tube feeding | Alimentation par sonde | `229912004` Enteral feeding (regime/therapy) |

`nutrition-diet` binds `diets`:

| value | en | fr | SNOMED CT |
|---|---|---|---|
| `normal` | Normal diet | Alimentation normale | `36823005` Normal diet (finding) |
| `high-energy` | High energy | Riche en énergie | `68097001` Increased calorie diet (finding) |
| `high-protein` | High protein | Riche en protéines | `14627000` Increased protein diet (finding) |
| `low-fiber` | Low fiber | Pauvre en fibres | `15108003` Restricted fiber diet (finding) |
| `low-fat` | Low fat | Pauvre en graisses | `16208003` Low fat diet (finding) |
| `low-protein` | Low protein | Pauvre en protéines | `160673009` Low protein diet (finding) |
| `low-potassium` | Low potassium | Pauvre en potassium | `26041009` Potassium restricted diet (finding) |
| `high-potassium` | High potassium | Riche en potassium | `437391000124102` Increased potassium diet (regime/therapy) |
| `low-sodium` | Low sodium | Pauvre en sel | `386619000` Low sodium diet (finding) |
| `low-microbial` | Low-microbial | Pauvre en germes | `1255387005` Low microbial diet (regime/therapy) |
| `lactose-free` | Lactose-free | Sans lactose | `425458000` Lactose-free diet (regime/therapy) |
| `gluten-free` | Gluten-free | Sans gluten | `437651000124104` Gluten free diet (regime/therapy) |
| `alcohol-free` | No alcohol | Sans alcool | `226138001` Alcohol-free diet (finding) |

- SNOMED CT mixes `(finding)` and `(regime/therapy)` across these, as it does for the lifestyle diets; the closest
  active concept is taken per value (LIFESTYLE.md).
- `gluten-free`, `lactose-free` and `low-sodium` carry the codes of the same options of
  `lifestyle-diet-restriction`, so a prescribed and a followed diet export the same concept.
- **`normal` shares `36823005` with `lifestyle-diet-pattern: omnivore`.** Here it says "no restriction ordered"
  ("Alimentation de base Normal"), never "omnivore".
- **`low-microbial`** is what clinicians call a neutropenic diet. The label does not say so: it would name a
  condition to the person.
- `low-fiber` is spelled the American way, as the definitions are (`hemoglobin`, `diarrhea`), and so is its label.
- Not in the list, no evidence yet: low-residue, diabetic, liquid, soft, texture-modified, nil by mouth. Each is one
  enum value and one vocabulary line later; until then the diet is `name`.
- LOINC `81663-7` "Diet [Type]" is the nearest LOINC term. It is a cross-reference only: its example answer list
  (Regular, Diabetic, Mechanical soft, Liquid, Clear liquid, Sips, Formula, NPO) is not this enum, so the item
  asserts no LOINC code.

### Consent

| Stream | A read grant discloses |
|---|---|
| `nutrition-regimen` | every line: a low-microbial diet (neutropenia, a transplant), tube feeding (a severe illness), a high-energy diet (malnutrition), "no alcohol" on medical advice, product names, free-text names and notes. One consent unit: the lines of one order sheet belong together |
| `nutrition` (root) | the above and appetite. The root's description says so |
| `nutrition-appetite` | appetite only, as before |

`name` and `notes` are free text and can carry a diagnosis ("régime GvHD"); the stream's description says that the
names and notes can reveal an illness. `consentOptIn` cannot be declared: it is allowed only on a grant root of a
FHIR scope key, and the item has no `fhir` block. Until it has one, the protection is the leaf-level request and the
two descriptions: an access on the `nutrition` root or on `*` reads the stream from the first event. No `lifestyle`
or `treatment` grant reaches it.

### FHIR

No `fhir` block. `NutritionOrder` is a resourceType no renderer knows yet, so the item is served as a generic
Observation until one does (renderer first, [FHIR-MAPPING.md](FHIR-MAPPING.md) § Forward compatibility). That
Observation is less than it sounds: it carries the start date only (no period) and no value for a line (an object
content is not rendered), under the HDS item key. The stream
holds this one item and nothing else, so that the leaf can become the grant root of a bare `NutritionOrder` key; the
opt-in question is asked then.

### What a consumer gets wrong, reading cold

| Reads | Wrong because |
|---|---|
| `time` = the letter's date | it is the day the line took effect |
| "Nutrition entérale" written as `treatment-basic`; parenteral nutrition as a line here | § One fact, one home |
| the whole-day target, or a per-bottle figure, in `dailyEnergyValue` | § Energy |
| one event per modifier of one diet | `diets` is one line |
| `duration: null` for "dès le" in an old letter | never `null` from a document |
| "on a diet now?" answered from lines with no duration, or "no other diet" inferred from one line, or a line ended because a newer one exists | only `null`, or a span that covers today; a line says nothing about other lines |
| gluten-free listed twice (the regimen and the lifestyle snapshot) | two facts, each named with its source |
| `diets` ticked on a supplement line in a generic form | the schema refuses the event; a form hides the field unless `kind` is `diet` |
| an energy value saved without its unit, or the unit without a value | both or neither: the schema refuses the event |

## `nutrition-appetite`'s scale, and why it does not transfer

Three options on `ratio/proportion` at **0.25 / 0.50 / 0.75** — decreased, normal, increased.

The introducing commit records no rationale, so what follows is reconstruction, not a decision on file.
The placement is consistent with the `DESIGN-NOTES.md` → "Scale hook placement" rule that a midpoint
anchor sits at 0.5: "normal" is the anchor, and the two ends are symmetric departures from it. The 0.0 and
1.0 anchors go unused because the construct has no "none" and no "maximum" — unlike the 5-level severity
scales in `function-*` and `symptom-*`, which run the full 0.0 to 1.0.

**This placement does not transfer to quantity or frequency constructs.** It was examined for the
lifestyle domain and rejected: tobacco and alcohol are quantity and frequency, which have no "normal"
midpoint to anchor on, so they use coded bands from established screeners instead.

## Deliberately not modelled

- **Intake frequency / food-frequency questionnaires.** `AGENTS.md` §4 puts a questionnaire's identity in
  the form template, not in stream structure. A food-frequency instrument is built as a
  `CollectorRequest` over existing items, never as a `nutrition-*` sub-tree.
- **Macronutrient or calorie intake, energy needs, a whole-day energy target.** No item, and none proposed. They are
  assessments of the person's day, not lines of a regimen: a dietitian's figures stay in the document and in the
  `notes` of the line they comment (§ Energy). Adding an item would need a unit decision first, and the equivalence
  rule in `AGENTS.md` applies: check for a numerically identical legacy Pryv type before minting anything.
- **Parenteral nutrition as a nutrition line.** A medication period (§ One fact, one home).
- **Texture and fluid consistency, the tube's site, a coded product, a structured frequency or volume.** Not in the
  evidence. Each is an additive field.
- **Weight.** That is `body-weight`, a physiological measurement, not a nutrition item.

## Encoding

No `references` block on `nutrition-appetite`. Appetite has usable SNOMED concepts, so this is a gap
rather than a decision — one instance of the model-wide encoding-coverage gap. `nutrition-regimen` references SNOMED
CT `1217192003` "History of prescribed diet (situation)".
