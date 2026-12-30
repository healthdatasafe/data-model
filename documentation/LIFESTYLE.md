# Lifestyle — scope, coded vocabularies and external mapping

How HDS `lifestyle-*` items map to external systems and clinical terminologies.

The `lifestyle` domain captures **health-related behaviours**: tobacco, alcohol and diet, and since site-agents#87
the person's **work**: employment status, occupation and working time (§ Work). It corresponds
to what FHIR files under the `social-history` observation category and what a clinician would call social
history. It is distinct from:

- **`nutrition-*`** — nutritional state and intake sensation (`nutrition-appetite`), and what a care team prescribed (`nutrition-regimen`). *What the body reports* and *what was prescribed*, not what the person chooses to eat (NUTRITION.md).
- **`function-work-incapacity`** — a period a doctor certified the person unable to work. Health data, a certificate; the work statements here are neither (§ Work).
- **`activity-*`** — physical activity and exercise sessions.
- **`condition-*`** — established diagnoses. Alcohol-use disorder is a condition; drinking frequency is not.
- **`finding-coded`** — never holds a status recorded here, though "Smoker" (`77176002`) is a SNOMED finding (FINDING.md, 4.107.0).
- **`profile-*`** — durable demographic identity.

`lifestyle` is a new top-level stream rather than a child of an existing parent. `AGENTS.md` §4 prefers a
child under an existing parent, and that preference was weighed: tobacco and alcohol have no plausible
existing parent, and splitting diet away from them (under `nutrition`) would scatter one screener across
two roots for an app reading a social history.

## Items

| HDS item | eventType | SNOMED (item) | Construct |
|---|---|---|---|
| `lifestyle-tobacco-smoking` | `lifestyle/use-status-v1` | `365981007` Finding of tobacco smoking behavior | Smoking status |
| `lifestyle-tobacco-ecigarette` | `lifestyle/use-status-v1` | `722499006` Electronic cigarette user | Vaping status |
| `lifestyle-tobacco-smokeless` | `lifestyle/use-status-v1` | `713914004` User of smokeless tobacco | Smokeless tobacco status |
| `lifestyle-alcohol-frequency` | `lifestyle/frequency-band-v1` | `228273003` Finding relating to alcohol drinking behavior | AUDIT-C Q1 |
| `lifestyle-alcohol-typical-quantity` | `mass/g` (legacy) | `896810008` Estimated quantity of intake of ethanol in grams in 24 hours | AUDIT-C Q2 |
| `lifestyle-alcohol-binge-frequency` | `lifestyle/frequency-band-v1` | `228326007` Drinking binge | AUDIT-C Q3 |
| `lifestyle-diet-pattern` | `lifestyle/diet-pattern-v1` | `364828006` Finding of diet followed | Overall dietary pattern |
| `lifestyle-diet-restriction` | `lifestyle/diet-restriction-v1` | `364828006` Finding of diet followed | Foods avoided |
| `lifestyle-work-employment-status` | `lifestyle/employment-status-v1` | `224362002` Employment status | Main work situation |
| `lifestyle-work-occupation` | `note/txt` (legacy) | `14679004` Occupation | The job, as written |
| `lifestyle-work-time-share` | `ratio/proportion` | — | Working time as a share of full time |

Every SCTID above and below was verified **active** against a SNOMED CT International release using
`reference/snomed-db` (`npx tsx src/cli.ts verify <id>`). Several obvious candidates are **inactive** and
were rejected on that basis: `5940000` Vegetarian diet, `24930006` Vegan, `6468003` Gluten free diet,
`47059008` Sodium restricted diet, `284731009` Omnivore, `137982008` / `160601007` Non-smoker,
`138009002` Ex-smoker, `160573003` Alcohol intake, `102266007` Kosher diet. Re-verify before adding any
code to this table.

## Option-level codes

`references` is item-level in this model: the smoking item's option codes are in its `fhir` block, and the per-option
mapping of the others lives here.
A consumer exporting to FHIR reads the `fhir` block where there is one, else this table.

### Tobacco — `lifestyle/use-status-v1`

| value | SNOMED (smoking) | SNOMED (e-cigarette) |
|---|---|---|
| `never` | `266919005` Never smoked tobacco | `1137690000` Never used electronic cigarette |
| `former` | `8517006` Ex-smoker | `35361000087100` Ex-electronic cigarette user |
| `current` | `77176002` Smoker | `722499006` Electronic cigarette user |

Smokeless tobacco has `713914004` User of smokeless tobacco for `current`; SNOMED carries no equally
direct never/former pair, so those two export as the item code plus the status value.

The triad is a **coarsening** of the US Core `Smoking status` value set, mapped onto the three codes that
survive it. US Core splits current into `449868002` Smokes tobacco daily and `428041000124106` Occasional
tobacco smoker, adds heavy and light variants, and carries two unknown states (`266927001` Tobacco smoking
consumption unknown among them). None of those is modelled: they are frequency distinctions, and v1 stores
no tobacco frequency at all (see "What v1 does not store").

**Export caveat.** `current` maps to `77176002`, whose SNOMED FSN is "Smoker (finding)" but which US Core
displays as "Smoker, current status unknown". A US Core-aware reader will therefore read an HDS `current`
as *unknown frequency*. That is accurate here, since this item carries no frequency, but it is worth
knowing before writing an export.

### Diet pattern — `lifestyle/diet-pattern-v1`

| value | SNOMED |
|---|---|
| `omnivore` | `36823005` Normal diet (finding) |
| `pescatarian` | `1255166007` Pescovegetarian diet (regime/therapy) |
| `vegetarian` | `765021002` Vegetarian diet (regime/therapy) |
| `vegan` | `1255165006` Vegan diet (regime/therapy) |
| `other` | — |

### Diet restrictions — `lifestyle/diet-restriction-v1`

| value | SNOMED |
|---|---|
| `gluten-free` | `437651000124104` Gluten free diet (regime/therapy) |
| `lactose-free` | `425458000` Lactose-free diet (regime/therapy) |
| `nut-free` | `226200009` Nut-free diet (finding) — see the peanut caveat below |
| `low-sodium` | `386619000` Low sodium diet (finding) |
| `halal` | `1255164005` Halal diet (regime/therapy) |
| `kosher` | `765025006` Kosher diet (regime/therapy) |
| `other` | — |

SNOMED mixes `(finding)` and `(regime/therapy)` hierarchies across these concepts, and no single
hierarchy covers the whole set. The active concept closest in meaning was chosen per option rather than
forcing one hierarchy and using an inactive or approximate code.

**`nut-free` includes peanuts, and both labels say so.** EU allergen labelling and the French "fruits à
coque" **exclude** peanuts, which are a separate allergen (arachides), while English "nut-free" is
commonly read to include them. For a restriction that may be recorded by medical need, that divergence is
not cosmetic. A later split into `tree-nut-free` and `peanut-free` is additive and can wait.

**`omnivore` exports to `36823005` "Normal diet"**, which is a no-special-diet finding rather than a
positive statement of an omnivorous pattern. It is the closest active concept; "normal" is SNOMED's
wording, not a judgement this model makes about the other patterns.

## AUDIT-C

The three alcohol items are the AUDIT-C screener (Bush et al., 1998), the 3-question short form of the
WHO AUDIT. They map one item per question.

**Bands are stored, not scores.** The model does place numeric hooks on ordinal scales elsewhere (EQ-5D
sits on `ratio/proportion` at 0 / 0.25 / 0.5 / 0.75 / 1.0), so the reason here is not simply that bands are
ranges. It is that `ratio/proportion` is the *severity and intensity* interop surface, where 0 is none, 1
is maximum, and cross-scale readers may match by closest value. A drinking-frequency band has no "maximum"
anchor to normalise against, and must not be closest-value-matched against frequency scales from other
instruments. So the bands are stored as codes.

The 0–4 per-question score and the 0–12 total are **derived on the reader side**, the same convention this
model applies to every other derived value. The scoring is positional: the first option scores 0 and each
subsequent option scores one more.

| | Q1 `lifestyle-alcohol-frequency` | Q3 `lifestyle-alcohol-binge-frequency` |
|---|---|---|
| 0 | `never` | `never` |
| 1 | `monthly-or-less` | `less-than-monthly` |
| 2 | `2-4-per-month` | `monthly` |
| 3 | `2-3-per-week` | `weekly` |
| 4 | `4-plus-per-week` | `daily-or-almost-daily` |

**Q1 and Q3 share one eventType, `lifestyle/frequency-band-v1`.** It declares the union of the bands, and
each item selects its own five. The loader checks that every item option is present in the enum and does
*not* require an item to cover it, so the subset is the item-level constraint `AGENTS.md` prefers over a
new type. `streamId` is what distinguishes the two questions, per the storage identity rule. The union
also gives future habitual-frequency items a home without another eventType each.

**Q2 is stored in grams of ethanol, not standard drinks.** A standard drink is 8 g in the UK (one unit,
10 mL of ethanol), 10 g in Australia and France, and 14 g in the US, so a stored drink count cannot be
compared across cohorts without knowing where it was entered. The app converts from the local standard drink at entry. AUDIT-C's own Q2 scoring
bands are in drinks (1–2, 3–4, 5–6, 7–9, 10+), so a reader computing the score converts back using its
own jurisdiction's definition — an explicit, auditable step rather than a silent assumption.

`lifestyle-alcohol-typical-quantity` reuses the **legacy Pryv `mass/g`**. A lifestyle-scoped grams type
would be numerically identical to it, which is the equivalent-twin hazard `AGENTS.md` forbids
non-negotiably: identical values would land under two type names and split the same measurement into two
populations.

**Lower bound.** `mass/g` itself declares no minimum, so the item declares `min: 0` at its root (the
`type: number` branch of the item schema carries `min` / `max` / `step` as item properties, alongside the
`number.display` block). The model publishes it. Renderers should enforce it, and a reader should still treat
a negative grams-of-ethanol value as invalid.

## Work (site-agents#87)

Three statements, each at a date, as smoking status is: what a clinician writes in the social or occupational
history ("Profession : … indépendant", "travaille à 70 % comme …"). `time` is **when the statement was made**, never
"since when": "retraitée depuis 2019" is a status stated on the letter's date, not an event of 2019. A new event is
written when the answer changes. Each is written only when a source states it or the person says it, never inferred
("à l'AI" is not a status).

They sit under `lifestyle`, not `profile`: they change and keep a history, they are social history, and a
`profile` root grant is more common and already identifying. The cost is that a grant on the `lifestyle` root given
for tobacco, alcohol and diet also reads the job as free text: the root's description says so, and the three leaves
let a request take one fact without the others.

### Employment status: `lifestyle/employment-status-v1`

A single select, the main situation: a working student or a retired freelancer picks one.

| value | en | fr | SNOMED CT |
|---|---|---|---|
| `employed` | Employee | Salarié(e) | `224363007` Employed (finding) |
| `self-employed` | Self-employed | Indépendant(e) | `160906004` Self-employed (finding) |
| `unemployed` | Unemployed | Sans emploi | `73438004` Unemployed (finding) |
| `student` | Student or in training | En études ou en formation | `65853000` Student (occupation) |
| `retired` | Retired | À la retraite | `105493001` Retired, life event (finding) |
| `homemaker` | Homemaker | Au foyer | `444168002` Homemaker (person) |
| `unable-to-work` | Not working because of illness or disability | Ne travaille pas pour raison de maladie ou de handicap | `440584001` Permanently unable to perform work activities due to medical condition (finding): close, not exact ("permanently") |
| `other` | Other | Autre | — |

- **Not a certificate.** The status is the person's standing situation. A person on sick leave is still `employed`;
  the certified period is `function-work-incapacity` ([FUNCTION.md](FUNCTION.md) § Work incapacity). A writer never
  derives one from the other, and a reader never reads `unable-to-work` as a certificate.
- `other` is for a form (parental leave, military or civil service, volunteering). Unknown and declined stay on
  `questionnaire/answer-v1`.
- The options carry no codes in the item (`references` is item-level): the table above is their mapping. The item
  asserts no LOINC code: `74165-2` "History of employment status NIOSH" has a normative three-value answer list, so
  eight options cannot export under it; LOINC `67875-5` "Employment status - current" lists Homemaker, Student,
  Retired and "unable to work" among its answers, which backs the values. The export code is chosen when a `fhir`
  block is designed.

### Occupation: `lifestyle-work-occupation`

The job as written or said ("infirmière", "maçon"), in a few words, never translated: a `type: text` item on the
legacy `note/txt`. The job only, **never the employer's name**: it identifies the person and names a third party.
The current or the last job: the status says which.

- It is the first model item on `note/txt`. Apps store their own notes on that type in app streams, so a reader
  resolves the item by stream **and** type (the pair `lifestyle-work-occupation:note/txt`), never by the type alone.
- The type allows 4 MB and the item sets no cap: a reader truncates.
- Several jobs are one event, as written; a rate printed beside a title may stay in the text.
- No LOINC code is asserted. LOINC has two terms, both ACTIVE: `11341-5` "History of Occupation" (scale Nom, a
  coded value) and `11340-7` "History of Occupation Narrative" (scale Nar, what this item stores). They are
  cross-references: which of the two the text item and a later coded twin export is decided with a `fhir` block.
- A coded occupation (ISCO-08, CH-ISCO-19), if ever added, is a twin item `lifestyle-work-occupation-coded` on the
  same stream, as the `-basic` / `-coded` pairs elsewhere: the stream is named for the fact, not its form.

### Working time: `lifestyle-work-time-share`

How much the person usually works at the date of the statement, as a share of full time, as a source states it
("travaille à 70 % comme …", "indépendant à 25 %", "exerce son activité professionnelle à 50 %") or as she says it:
the Swiss *taux d'activité* (Beschäftigungsgrad, Pensum). A `type: number` item on `ratio/proportion` in `[0, 1]`,
shown as a percentage: `0.7` for 70 %, `1` for full time, `0.625` for 62.5 % (no display precision: part-time rates
are not always whole). A statement at a date with no duration, like the status; a new event when it changes.

- **Written as printed.** A writer does not ask whether the figure is a contract or a lasting reduction: a hospital
  letter does not say, and "contract" has no meaning for "indépendant à 25 %".
- **A running certificate never changes it.** A person certified 50 % unable to work in an 80 % job still stores
  `0.8` here: her usual working time, not the days worked this month. Never computed from
  `function-work-incapacity`, never an insurer's "capacité de travail exigible", and never the share of a
  certificate: "en arrêt à 50 %" and "incapacité de travail de 50 %" are `function-work-incapacity`, or nothing. The
  certificate's share is a share of her own working time; a writer never multiplies the two.
- **One event per statement.** Several jobs are one figure: the total the source states, else the main job's. A
  writer never adds figures and never writes one event per job; a per-job share has no home in this version and
  stays in the occupation as written ("<title> à 60 %, <title> à 20 %"). The item is one fact about the person (how
  much she works), not a field of each job: it is stated without a title in most sources, and it can be charted and
  granted without the free-text job.
- **A total above 100 % is not written** (the type ends at `1`): it stays in its document, and the status says she
  works. Clamping to `1` would falsify it, and a type that allowed `1.2` would lose the check that catches a stored
  `70`.
- **Never `0`.** A person who does not work has a status, not a working time.
- **Pairing and staleness.** The status, the occupation and the working time of one source line carry the same
  `time`, so a reader can pair them. A reader shows the working time with its date, and not as current once a later
  employment status is neither `employed` nor `self-employed` ("70 %" in 2021, "retraitée" in 2024).
- A stored value above `1` is invalid (a writer stored the percentage): readers refuse it, never divide it.
- No `references`: nothing in SNOMED CT or LOINC is a share of full time. The neighbours are SNOMED CT `439812008`
  "Number of hours worked per week" and LOINC `74161-1` "Work hours per week" (hours, another number), and SNOMED CT
  `160903007` "Full-time employment" and `160904001` "Part-time employment" (findings with no figure).

No `fhir` block on any of the three. Until they have one, the generic Observation that serves them carries the
occupation as text and the working time as a bare proportion (`0.7`, no unit, not ×100), under the HDS item key,
never a `references` code. Industry, employer and hazards (ODH) are not modelled.

## What v1 does not store, and why

- **Tobacco quantity** — cigarettes per day does not generalise to the e-cigarette and smokeless
  siblings, and pack-years is derived from it, which belongs on the reader side. Adding a quantity item
  later is additive; shipping the wrong unit is not reversible.
- **Dietary intake frequency** — this is where a food-frequency questionnaire begins. `AGENTS.md` §4 puts
  a questionnaire's identity in the form template, not in stream structure.
- **Unknown / declined answers** — these are not options on any item here. Per `AGENTS.md` §4 (plan 71),
  yes / no / unknown / declined semantics live entirely on `questionnaire/answer-v1`; per-domain
  assertion eventTypes were explicitly rejected.

## Stream shape

One leaf stream per item, under four group streams. Leaf streams are what D3 walk-up and authorizations
grant on, so a study can request drinking frequency without heavy-episode frequency, which is the more
sensitive of the two. This follows `body-blood-serum-*`, which is one stream per analyte for the same
reason.

```
lifestyle
├── lifestyle-tobacco
│   ├── lifestyle-tobacco-smoking
│   ├── lifestyle-tobacco-ecigarette
│   └── lifestyle-tobacco-smokeless
├── lifestyle-alcohol
│   ├── lifestyle-alcohol-frequency
│   ├── lifestyle-alcohol-typical-quantity
│   └── lifestyle-alcohol-binge-frequency
├── lifestyle-diet
│   ├── lifestyle-diet-pattern
│   └── lifestyle-diet-restriction
└── lifestyle-work
    ├── lifestyle-work-employment-status
    ├── lifestyle-work-occupation
    └── lifestyle-work-time-share
```

## Repeatability

Every item is `repeatable: any`. These are durable but changing facts, like
`profile-reproductive-stage`: a new dated entry is recorded whenever the answer changes, and the history
is the value. None is a daily observation, so none is `P1D`.
