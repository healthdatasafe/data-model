# Menstrual Cycle — Cross-system Compatibility

How HDS bleeding/flow items map to external systems.

## HDS Items

### `body-vulva-bleeding` (ratio/proportion, 0-1)

| Value | Label (en) | Label (fr) | Description |
|-------|------------|------------|-------------|
| 0.0 | None | Aucun | No bleeding |
| 0.08 | Spotting | Spotting | Very light bleeding, may occur outside period |
| 0.20 | Very light | Très léger | Very light menstrual flow |
| 0.35 | Light | Léger | Light menstrual flow |
| 0.55 | Moderate | Modéré | Moderate menstrual flow |
| 0.75 | Heavy | Abondant | Heavy menstrual flow |
| 0.95 | Very heavy | Très abondant | Very heavy flow, may indicate menorrhagia |
| 0.5 | Bleeding (amount not stated) | Saignement (intensité non précisée) | Bleeding whose amount the source did not state (listed last) |

**`0.5`, the amount not stated** (B-2026-11-27-55, plan 133 phase 2): for a source that says bleeding happened and
nothing about its amount (HealthKit flow `unspecified`, a "bleeding" mark with no grade). It is no point of the scale:
the option carries `unspecified: true`, so a reader that matches a stored number to its nearest option (a short text,
a chart band, a notation picker) leaves it out, and once it is an option a stored `0.45` to `0.52` must not read as
"amount not stated". Entry forms hide it for now (importer-only). **It is period-level:** hds-lib `cyclePhaseAt` and
doctor-dashboard `cycleModel` count any value above 0.14 as period flow, `0.5` included, which is right for the
unspecified flow HealthKit and other sources record during a period. A statistic that averages flow reads it as a
middle value, and a bar chart draws it at mid height: readers that draw it apart need their own change. FHIR: SNOMED
CT `289530006` Bleeding from vagina (below).

### `body-vulva-bleeding-browndark` (activity/plain, checkbox)

Presence of brown or dark coloration in bleeding.

### `body-vulva-bleeding-clots` (activity/plain, checkbox)

Presence of blood clots during bleeding. Clinically significant when large (>2.5cm) or frequent.

## Mapping to External Systems

### Apple HealthKit

| HealthKit | HDS |
|-----------|-----|
| `HKCategoryValueMenstrualFlow.light` (2) | `body-vulva-bleeding` = 0.35 |
| `HKCategoryValueMenstrualFlow.medium` (3) | `body-vulva-bleeding` = 0.55 |
| `HKCategoryValueMenstrualFlow.heavy` (4) | `body-vulva-bleeding` = 0.75 |
| `HKCategoryValueMenstrualFlow.none` (5) | `body-vulva-bleeding` = 0.0 |
| `HKCategoryValueMenstrualFlow.unspecified` (1) | `body-vulva-bleeding` = 0.5 (amount not stated; the writer switches from 0.35 after the readers, plan 133) |
| `intermenstrualBleeding` (separate type) | `body-vulva-bleeding` = 0.08 (Spotting) |

Notes:
- HealthKit has no "Very Heavy" — export HDS 0.95 as `heavy` (4) with loss of granularity.
- HealthKit has no "Very light" — export HDS 0.20 as `light` (2).
- HealthKit has no color or clots tracking.
- HealthKit uses `HKMetadataKeyMenstrualCycleStart` (Bool) on flow samples to mark cycle start — in HDS this is the `fertility-cycles-start` item.
- Spotting is a separate data type in HealthKit (`intermenstrualBleeding`), not a flow level. When exporting HDS value 0.08, create an `intermenstrualBleeding` sample instead of a `menstrualFlow` sample.

### Clue

| Clue | HDS |
|------|-----|
| Spotting (separate category) | `body-vulva-bleeding` = 0.08 |
| Light | `body-vulva-bleeding` = 0.35 |
| Medium | `body-vulva-bleeding` = 0.55 |
| Heavy | `body-vulva-bleeding` = 0.75 |
| Super Heavy | `body-vulva-bleeding` = 0.95 |

Notes:
- Clue tracks spotting as a separate category from period flow. In HDS both are on the same scale.
- Clue does not track color or clots as structured data.

### Flo

| Flo | HDS |
|-----|-----|
| Light | `body-vulva-bleeding` = 0.35 |
| Medium | `body-vulva-bleeding` = 0.55 |
| Heavy | `body-vulva-bleeding` = 0.75 |
| Blood clots (separate option) | `body-vulva-bleeding-clots` = true |
| Spotting (separate concept) | `body-vulva-bleeding` = 0.08 |

Notes:
- Flo's "Blood clots" is a flow option alongside L/M/H, not a qualifier. In HDS, clots are a separate checkbox to allow co-occurrence with any intensity level.
- Flo provides educational content about period blood color (bright red, dark red, brown, pink, black) but does not track it as structured data.

### Natural Cycles

| Natural Cycles | HDS |
|----------------|-----|
| Light | `body-vulva-bleeding` = 0.35 |
| Medium | `body-vulva-bleeding` = 0.55 |
| Heavy | `body-vulva-bleeding` = 0.75 |
| Spotting (separate toggle) | `body-vulva-bleeding` = 0.08 |

Notes:
- Natural Cycles has no "Very Heavy" or "Very light" levels.
- No color or clots tracking.

### Mira

| Mira field | HDS |
|------------|-----|
| `flow_spotting` = "Spotting" | `body-vulva-bleeding` = 0.08 |
| `flow_spotting` = "Light" | `body-vulva-bleeding` = 0.35 |
| `flow_spotting` = "Medium" | `body-vulva-bleeding` = 0.55 |
| `flow_spotting` = "Heavy" | `body-vulva-bleeding` = 0.75 |
| `spotting` = "Brown" or "Dark" | `body-vulva-bleeding-browndark` = true |
| `spotting` = "Red" | No extra event (red is default) |

**Confirmed spotting colors (from real Mira prod API, 2026-03-17):** Red, Pink, Brown

**Separate `bleeding` field (not in flow scale):**
| Mira `bleeding` value | Meaning |
|---|---|
| `"Postpartum bleeding"` | Post-delivery bleeding |
| `"Miscarriage bleeding"` | Bleeding from pregnancy loss |

These are categorical events, not intensity levels: they write `body-vulva-bleeding-postpartum` and
`body-vulva-bleeding-miscarriage` (`activity/plain`).

**Mira app UI also shows:** Menstrual flow (Light, Medium, Heavy, Blood clots) as a separate section from Spotting.

Notes:
- Mira `spotting` is the color, `flow_spotting` is the intensity.
- If `spotting` exists without `flow_spotting`, implies spotting-level intensity (0.08).
- "Blood clots" appears as a single toggle in the Mira UI — may map to `flow_spotting` or a separate field. Not yet seen in real API data. HDS already has `body-vulva-bleeding-clots` item ready.
- Pink spotting triggers a bleeding event but NOT browndark.
- Mira's cycle summary (`cycle_length`, `period_end`, `ovulation`, `fertile_window_start` / `_end`) maps to
  `fertility-cycles-start` (with duration), `-period-end`, `-ovulation` and `-fertile-window`. Its current-cycle
  fields `current_phase`, `current_cycle_day` and `phase_start_date` are **not** mapped: they stay in bridge-mira's
  raw `fertility-cycle/mira-current-v1` event as provenance (a type of the bridge's own raw stream, not a model
  eventType; see "Why no cycle-day or cycle-phase item?" below).

### FHIR / HL7

No standard FHIR observation profile exists for menstrual flow intensity as of 2026.

- **LOINC** codes cover cycle timing (last period date, duration, frequency) but not flow intensity.
- **SNOMED CT** has diagnostic concepts (menorrhagia, hypomenorrhea) and three vaginal bleeding grades (289538004
  Scanty, 289539007 Moderate, 289540009 Profuse), but not a graduated observation scale of seven levels.
- **PBAC** (Pictorial Blood Loss Assessment Chart) is a clinical research tool using continuous numeric scores based on pad saturation and clot counts. Not a patient self-tracking scale.

The HDS model fills a gap — it can serve as a bridge format until a FHIR IG emerges.

**HDS rendering (plan 133, phase 1; FHIR-MAPPING.md "Fertility charting").** The cycle items are Observations of the
HDS category `fertility` (`https://hds.ngo/fhir/CodeSystem/observation-category`), scope
`patient/Observation.rs?category=fertility`, every row offered unticked (`consentOptIn`):

| Item | `code` | Value |
|---|---|---|
| `fertility-cycles-start` | LOINC `8665-2` Last menstrual period start date | `valueDateTime`, the start day (`event-date`) |
| `fertility-cycles-ovulation` | LOINC `11976-8` Ovulation date | `valueDateTime`, the ovulation day |
| `fertility-cycles-period-end`, `-peak-day`, `-lh-peak-day` | the HDS item coding | none |
| `fertility-cycles-fertile-window` | the HDS item coding | none; `effectivePeriod` first to last fertile day |
| `body-vulva-bleeding` | the HDS item coding (the item includes mid-cycle spotting, while SNOMED CT 364308001 names menstrual blood loss only) | the seven grades as HDS fertility codes (`bleeding-none` … `bleeding-very-heavy`); 9126005 spotting and 289539007 moderate import only; `0.5` (amount not stated) SNOMED CT 289530006 Bleeding from vagina |
| `body-vulva-bleeding-browndark`, `-miscarriage` | the HDS item coding (289537009 Passing altered blood imports as brown or dark) | none |
| `body-vulva-bleeding-clots`, `-postpartum` | SNOMED CT 289532003 Passing clots vaginally, 289576005 Lochia present | none |
| `body-vulva-menstrual-cup` | the HDS item coding | `cup-fill-light`, `-moderate`, `-heavy` |

- **Imported cycle starts are recalled dates.** An EHR's last menstrual period (`8665-2`, filed under `social-history`,
  `exam` or no category) imports as the cycle start it states, at the `valueDateTime` day; the visit date
  (`effective[x]`) is not kept, a date below day precision is refused, and a last menstrual period stated at several
  visits gives several events on one day (the importing bridge keeps one per day). A last menstrual period of a
  pregnancy imports as a cycle start: it was one.
- **`11976-8` is an OB dating term** (LOINC class OB.US, "Ovulation date", Reported): fine for import, read as the
  ovulation it states; it carries no basis, so an imported ovulation has no `hdsBasis`.
- **Not exported:** the cycle length (the start's `duration`, a prediction on the open cycle; derivable from the next
  start), `clientData.hdsBasis: 'confirmed'` (not stated in the resource), and every predicted boundary
  (`hdsBasis: 'predicted'` is never rendered).
- The bleeding row also grants clots, brown, postpartum and miscarriage bleeding: its stream description says so in
  every language of the pack.
- A value-less marker is frozen once shipped (valid base R4).

**Phase 2 (plan 133).** Nine more blocks, 8 more opt-in rows:

| Item | `code` | Value |
|---|---|---|
| `body-vulva-mucus-inspect` | SNOMED CT `364286003` Cervical mucus feature | kind `vector`: one component per dimension stated (`cf-threadiness` … `cf-color`, HDS fertility codes, unit `1`), the method's reading in the `vector-source` extension; the observation as charted, never a converted code |
| `body-vulva-mucus-inspect-count` | the HDS item coding | quantity in `{#}` |
| `body-vulva-cervix-position` | SNOMED CT `364279006` Uterine cervix feature | kind `coded-components` ([CERVICAL-POSITION.md](CERVICAL-POSITION.md)) |
| `fertility-cycles-average-length` | SNOMED CT `161716008` Usual length of menstrual cycle | quantity in `d` |
| `fertility-cycles-average-period` | SNOMED CT `161715007` Usual duration of menstrual flow | quantity in `d` |
| `fertility-cycles-average-luteal-phase` | the HDS item coding | quantity in `d` |
| `fertility-cycles-average-peak-day` | the HDS item coding | quantity in `{cycle-day}`, a cycle day number |
| `fertility-cycles-regularity` | SNOMED CT `364307006` Regularity of menstrual cycle | `302757007`, `80182007`, HDS `no-current-periods` |
| `fertility-ttc-duration` | the HDS item coding | HDS `ttc-<option value>` |

- The cervical fluid row (the observation and its count, one stream) reads "Cervical fluid › Cervical fluid
  observations"; the streams were "Vulva Mucus" and "Vulva Mucus Inspect" until this release.
- Sexual activity `unspecified` "Intercourse, protection not stated" (B-2026-11-27-55) is SNOMED CT `70256003` Finding
  of sexual intercourse, the parent of the two answers the item already emits; it is distinct from `protected`, which
  states protection with no method.

## Design Rationale

**Why ratio/proportion (0-1)?**
A continuous [0, 1] scale with defined reference points allows systems with different granularities to map cleanly. The gaps between reference values (e.g. 0.08, 0.20, 0.35) leave room for future systems with intermediate levels without breaking existing data. It also enables meaningful averaging and charting.

**An exception to the hook placement rule.** The severity placements of AGENTS.md (`0.5` for Moderate, `1.0` for the
ceiling) do not apply here: the hooks approximate flow volume ([`DESIGN-NOTES.md`](./DESIGN-NOTES.md) § Exceptions), so
Moderate is `0.55` and Very heavy, the top grade, is `0.95`. `body-vulva-menstrual-cup` (Light `0.35`, Moderate `0.55`,
Heavy `0.75`) reuses the same hooks for the same labels. Option values are permanent, so both stay as they are.

**Why include Spotting (0.08) in the flow scale?**
Spotting is bleeding. Apps that separate it do so because spotting can occur between periods (intermenstrual), but the observation itself is about intensity. The timing context (during vs. between periods) is already captured by cycle event data (`fertility-cycles-start`, `fertility-cycles-period-end`).

**Why no cycle-day or cycle-phase item?** (decided 2026-10-15, B-2026-10-14-6)
Both are derived from items the model already holds, and stored derived state goes stale (the same rule as cycle day
in [`BLOOD-CHEMISTRY.md`](./BLOOD-CHEMISTRY.md)). Cycle day counts calendar days in the patient's time zone from the
`fertility-cycles-start` event (day 1 = that day), not 86 400-second steps, which drift across DST. An event known
only to the day (`clientData.hdsTimePrecision` `day`, `time` at 12:00 UTC: [`PARTIAL-DATES.md`](./PARTIAL-DATES.md))
is on the calendar date of its `time` **in UTC**, whatever the patient's zone: a boundary, or an observation dated by
its day (bleeding, mucus, a daily log entry). A span starting on such an event ends on the UTC date of
`time + duration` (the fertile window's last day). Any other event (`minute`, or no precision) is on its calendar date
in the patient's zone. The day being numbered ("today") is always the patient's local date. A source that gives a
date and no time of day (Mira's cycle dates and daily logs; the FEMM, Read Your Body and Cyclefem imports) writes
`day` for those facts, and keeps an exact time where it has one (a hormone reading, a timed temperature). Read in a
local zone instead, 12:00 UTC is already the next day from UTC+12 eastward. Phase follows from
the boundary items: menstrual from `fertility-cycles-start` to `fertility-cycles-period-end`, follicular from
`-period-end` until ovulation (or the fertile window, when ovulation is absent), the fertile window from its own item,
luteal after `fertility-cycles-ovulation` until the next start. A derivation must report its basis (confirmed /
predicted / unknown) and never guess: a cycle with no ovulation recorded has no derivable luteal phase. Note that
sources may write *predicted* boundaries into `-ovulation` and `-fertile-window` (Mira does); a phase derived from
them inherits that basis, so bridges should record predicted-vs-confirmed in `clientData` where the source
distinguishes it: `clientData.hdsBasis` is `'predicted'` or `'confirmed'` on any of the four boundary items
(`-start`, `-period-end`, `-fertile-window`, `-ovulation`), it qualifies the event's day, and absent means "not stated",
never "confirmed". A bridge moving a prediction to confirmed writes `'confirmed'` explicitly (Pryv merges `clientData`
one level deep). The boundary items are `v1` since 3.18.1.

hds-lib `cyclePhaseAt(time, events, timeZone)` implements the derivation, by calendar day in the patient's zone:
- a cycle runs from a `-start` day to the day before the next `-start` (its `duration` never bounds a phase; an open
  cycle stops at the item's 90-day limit); a boundary belongs to the cycle containing its own day, the earliest one
  when there are several;
- `menstrual`: the start day, and through the `-period-end` day when there is one;
- `fertile`: the fertile-window days (first and last inclusive) and the ovulation day;
- `follicular`: after the period end, before the first fertile day (window start, else ovulation day);
- `luteal`: after the ovulation day (and after the window), to the end of the cycle;
- every other day (no period end recorded, no ovulation recorded, between a window and a later ovulation or an
  ovulation and a later window) has no phase: the helper returns `null`, it never guesses; a period end on or after
  the first fertile day is ignored;
- basis: `predicted` when any boundary used is predicted, `confirmed` when all are confirmed, else `unknown`.
A source's own phase label (Mira's `current_phase`) stays in that source's raw events.
Interoperability does not need a stored item either: a FHIR export can compute the phase observation at export time.
Not foreclosed: a **clinician-asserted** phase (e.g. "mid-luteal" for a day-21 progesterone) would be a different
observation, a distinct item if ever needed.

**Why separate browndark and clots as checkboxes?**
They are qualifiers, not intensity levels. A user can have Heavy flow with or without clots, Light flow that is brown-tinged, etc. Separate items allow any combination. Both always co-occur with a `body-vulva-bleeding` event.

## Peak days (3.24.0, B-2026-10-26-19)

Two different peaks, two items. Both are `activity/plain` checkboxes, one event per cycle, `time` anywhere on the
calendar day, no duration, on **sibling** streams under `fertility-cycles` (so a permission on one never grants the
other).

| Item | What it is | Typical source |
|---|---|---|
| `fertility-cycles-peak-day` | The **mucus Peak Day**: the last day of peak-type cervical fluid, in the charting method's own terms, known in retrospect once the fluid changes | the person, a charting app (Cyclefeminin, Read Your Body), a method's own chart |
| `fertility-cycles-lh-peak-day` | The **LH peak**: the day the LH surge peaked, as marked from urine LH tests or a fertility monitor | the person, an LH or monitor app (Cycle Intelligence) |

Neither is ovulation (`fertility-cycles-ovulation`), and neither is a fertility monitor's daily Low / High / Peak
reading (`fertility-monitor-reading`, below). The two peaks usually fall a day or two apart and either can be
recorded without the other.

HealthKit has no peak-day sample: `HKCategoryValueOvulationTestResult.luteinizingHormoneSurge` is a per-test result
and maps to `fertility-test-opk`. A FHIR export carries either peak as a locally coded Observation (plan 133: the HDS
item coding, no value, category `fertility`; § FHIR / HL7).

**Why the existing item is the mucus peak.** Until 3.24.0 the item said only "peak day of fertility", and two writers
read it differently: the Cyclefeminin import (`bridge-cycles-files`, and the earlier `bridge-cyclefeminin-net`) writes
Cyclefeminin's `isPeak` day, the mucus peak; Cycle Intelligence writes the day the person marks the LH peak (from its
hormone or monitor card). The stored data that reaches real accounts is the import's (Cycle Intelligence runs on demo
only), "Peak Day" is the mucus methods' own term (Billings, Creighton, FEMM, Sensiplan, STM, and the `peak-day` option
of `fertility-tracking-method`), and hds-feminine-cycle-ui and the method specification read the item as the mucus
peak. Keeping that meaning moves no real data; the LH peak gets the new item. The item is `v2` since 3.24.0: events
written before 3.24.0 by Cycle Intelligence (demo accounts only) may be LH peaks.

**The recalled average follows the mucus peak (4.11.0, B-2026-10-28-7).** `fertility-cycles-average-peak-day` is the
cycle day on which the mucus Peak Day usually falls, as the person recalls it (a recalled summary, below), `v2` since
4.11.0: its description said "peak fertility" until then, so an answer given before 4.11.0 may be an LH or monitor
peak. There is no recalled average for the LH peak; it would be a new item, never this one.

**Not a fertility statement.** Both are chart notation the person or her method records. HDS apps show them as
recorded; they do not derive fertile or infertile days from them.

## Fertility monitor reading

`fertility-monitor-reading` is the daily reading of a home fertility monitor that tests urine for estrogen (E3G) and LH
and shows **Low, High or Peak** (the Clearblue Fertility Monitor, the device the Marquette Method is taught with; any
monitor or app that shows the same three levels writes it). `select` on `fertility/monitor-reading-v1`, a string
`low` | `high` | `peak`, one event per tested day, `time` anywhere on the calendar day, no duration, on
`fertility-monitor` → `fertility-monitor-reading`. On the Clearblue monitor High follows the estrogen (E3G) rise and
Peak the LH surge, but the display is also programmed (Peak two days, then High, then Low) and may be entered by hand:
a reading is not evidence of a hormone event that day.

- **The device's display, kept as shown.** A writer never derives it from hormone values, and a reader derives no
  fertile or infertile day from it.
- **Not the LH peak day.** A monitor shows Peak on several days of a cycle; `fertility-cycles-lh-peak-day` is one mark
  per cycle, placed by the person or her app. A `peak` reading never writes that mark by itself. A cycle can hold
  several separate Peak runs (monitor reset protocols) or start at Peak: readers assume neither one run per cycle nor a
  Low before a High. It is not the mucus Peak Day either, nor a mucus level (the `marquette` mucus options `L` / `H` /
  `P`, below).
- **Not a test strip, not a quantity.** A single-use test, digital sticks showing high / peak included, is
  `fertility-test-opk` (0.5 / 1); the daily status of a monitor that follows the cycle is this item. A hormone value is
  `body-urine-hormones-lh` / `-e3g`. A device that gives both the value and a level writes both.
- **A missed test is not a reading.** When the monitor asked for a test and none was done, no event is written; an
  import keeps the mark in its raw record. A value `missed` would count as a reading in every reader that lists or
  counts them; FHIR carries it as `dataAbsentReason`, not as a value.
- **The device is not in the value.** `clientData.hdsInstrument` (`brand`, `model`; [PROVENANCE.md](PROVENANCE.md))
  names the monitor, and `fertility-tracking-method` (`clearblue`, `mira`, `inito`) says which one the person uses.

| HDS | HL7 FHIR | Apple HealthKit `HKCategoryValueOvulationTestResult` |
|---|---|---|
| `low` | `Observation`, `valueCodeableConcept` (a local code) | `negative` (export) |
| `high` | same | `estrogenSurge` (export) |
| `peak` | same | `luteinizingHormoneSurge` (export) |
| the monitor | `Observation.device` (from `clientData.hdsInstrument`) | `HKDevice` |

HealthKit is export only, nearest-match (a monitor repeats Peak and shows High after it by programme, not from a new
surge). Import is unchanged: every HealthKit ovulation test result, `estrogenSurge` included, is `fertility-test-opk`
(HealthKit does not say whether a monitor produced it), so the round trip changes item; `indeterminate` has no value
here. No LOINC or SNOMED CT concept was found for the reading (LOINC on tx.fhir.org, SNOMED CT in snomed-db,
2026-10-28, for the earlier monitor item), so the item asserts none and has no `fhir` block yet (deferred: local codes
as on `fertility-test-opk` would do, and the stream then needs `consentOptIn: true`). A fourth level would be a new
value of the enum (a minor release; a reader shows a value it does not know as unknown, never fails on it); a
post-ovulation confirmation (PdG) is another item, never a value here.

**Why a string, and why not Cycle Intelligence's key.** Cycle Intelligence carries its own overlay item
`fertility-monitor-lh-marquette` (`ratio/generic` 0 / 1 / 2 on `fertility-monitor` → `fertility-monitor-lh-marquette`,
demo accounts), which a 3.24.0 branch proposed to adopt as it is and which stayed blocked on the overlay
(B-2026-10-28-5: hds-lib refuses an overlay that restates a canonical item differently). The canonical item is another
key on another stream, so that model still loads and nothing waits on it. The key names neither LH (the reading is
estrogen and LH) nor a method; the three levels are categories of two hormones, not a proportion, so `value / relativeTo`
would mean nothing. Cycle Intelligence's events stay readable through its overlay; it is asked to write the canonical
item (`0` → `low`, `1` → `high`, `2` → `peak`).

## Marquette mucus as Low / High / Peak (cervical-fluid converter v4)

The Marquette Method rates the mucus on the 1 to 8 scale or on three levels, Low, High, Peak; its own app offers both
and groups 1–2 as Low, 3–6 as High, 7–8 as Peak. From converter v4 the `marquette` method (model v4) has three more
options, `L`, `H`, `P`, so a chart kept on the levels is stored as charted (`source.key: marquette`,
`source.sourceData: 'H'`, `source.modelVersion: 'v4'`) instead of an invented number.

- **Vectors: the centroid of the scale values the level stands for** (the mean, dimension by dimension, of 1–2, of 3–6,
  of 7–8), pinned by test `[CNVV9]`. A level converted to the 1 to 8 scale therefore lands inside its own group.
- **Labels: the app's own legend** (its CSV export, 2026-12-10: "Low (1-2): thick, scant, opaque, or none", "High
  (3-6): thinner, cloudy, slight stretch, damp", "Peak (7-8): clear, slippery, stretchy, watery, egg-white"). The app's
  Low also covers scant, thick, opaque mucus; the L centroid carries no mucus volume, a difference below any conversion
  threshold.
- **`produce: false`**: a conversion *to* `marquette` keeps answering 1 to 8. The centroids are not a partition of the
  space (the 3 of the scale is nearer the Low centroid than the High one), so producing levels by distance would
  disagree with the app's grouping. A reader that shows 1 to 8 data as levels uses the grouping, not the engine.
- **`offer: false`**: pickers keep proposing 1 to 8 only; the levels are read from imports. Offering them is a new
  converter version.
- Not a separate method: the levels and the scale are one method's two notations (one `fertility-tracking-method`
  value, one charting-method setting), and a method of three centroids could not be produced correctly (above).
- The 1 to 8 options are unchanged, so vectors stored under earlier versions stay comparable. The method file is to be
  copied to model-cervical-fluid (`src/definitions/v0/marquette.json`), which owns the method definitions.

A mucus level is not a monitor reading: the first is `body-vulva-mucus-inspect`, the second
`fertility-monitor-reading`, and both can be charted on one day.

## Charted stamp (4.32.0, site-agents#67)

`fertility-cycles-chart-stamp` is the stamp (sticker) put on one day of a stamp-based chart (Creighton, Billings), as the
person or her instructor charted it: `fertility/chart-stamp-v1`, `{ method, stamp }`, one event per day and method, `time`
anywhere on the calendar day, no duration, on its own stream under `fertility-cycles` (so a permission on a sibling never
grants it).

| `stamp` | On the chart |
|---|---|
| `red` | red |
| `green` | plain green |
| `green-baby` | green with a baby |
| `white-baby` | white with a baby |
| `yellow` | plain yellow |
| `yellow-baby` | yellow with a baby |

`method` is the charting method's id, as `content.source.key` of a mucus observation. A method uses some of the six; which
ones is the drawing library's, not the model's. The list is closed and may grow: a reader that meets a stamp or a method it
does not know draws its own stamp, and shows the stored one as text.

- **An item, not an annotation of the mucus observation.** The stamp belongs to the day: a bleeding day may have a stamp and
  no mucus code, a day may hold several observations, and an annotation is dropped when the method of its observation
  changes or an older editor rewrites it. `frequency` qualifies one observation, so it stays an annotation.
- **It wins over the drawing rule.** A reader drawing a chart of `method` shows the charted stamp in place of the one it
  would draw from the code. It changes no chart of another method. Two events of one method on one day: the one modified
  last. Deleting the event brings the drawn stamp back.
- **Never a stamp the app drew.** Only a stamp the person picked, or one an import read, is stored: a stored drawing would
  outlive a corrected code.
- **Yellow is on the instructor's instruction.** An app offers `yellow` and `yellow-baby` in its own stamp control only to a
  person who asked for them (a preference of the app, not a model item). An app never proposes a stamp it would draw from
  the code; a contact that read a paper chart may propose the stamp it saw on the picture, for her to confirm (4.78.0,
  [CONVERSATION.md](CONVERSATION.md) § A dated grid): a yellow one as any other, only in a relationship where the contact
  turned them on (4.79.0). Her app shows and confirms a proposed yellow stamp like any stamp, and she corrects a proposed
  stamp among all the method's stamps, yellow included, whatever the preference (4.79.0); a correction to yellow does not
  change the preference. A stored yellow stamp is shown whatever the preference.
- **The peak and the count are not part of it.** A `P` on a stamp is `fertility-cycles-peak-day`; the 1, 2, 3 after it are
  derived.
- **`type: imported`**: shown wherever data is read, left out of generic pickers and forms. A person enters it in a chart's
  own stamp control.

**Not a fertility statement.** It is chart notation. No app derives a fertile or infertile day from it, words it as one, or
feeds it to a conversion or a score. No `fhir` block, and no code: none was found.

## Recalled summaries

An intake asks for summaries a person recalls rather than charts: the `fertility-cycles-average-*` items, cycle
regularity (3.44.0) and time trying to conceive (3.45.0). **A recalled summary is dated when it is reported** (one
event per answer, `time` at the date the answer is given), never back-dated to the period it summarises. It never
carries `hdsTimePrecision: approx` to express the answer's vagueness: when present, `hdsTimePrecision` describes the
report date, as on any event ([PARTIAL-DATES.md](PARTIAL-DATES.md)). In FHIR (plan 133, phase 2) each is an
Observation of category `fertility` whose `effectiveDateTime` is the answer date, as every Observation renders: the
average cycle length `161716008` and period `161715007` in `d`, the luteal phase in `d` and the peak day in
`{cycle-day}` (a cycle day number, day 1 the start day) on the HDS item coding (no observable exists; LOINC `64700-8`
is TRIAL and no import key).

### Cycle regularity, as reported (3.44.0)

`fertility-cycles-regularity` is the person's own answer to "are your cycles generally regular?", a recalled summary
beside the `fertility-cycles-average-*` items (site-agents#39). `select` on `fertility/cycle-regularity-v1`.

| Value | Label (en) | Label (fr) | SNOMED CT (export) |
|---|---|---|---|
| `regular` | Regular | Réguliers | `302757007` Regular periods (finding) |
| `irregular` | Irregular | Irréguliers | `80182007` Irregular periods (finding) |
| `no-periods` | No current periods | Pas de règles actuellement | HDS `no-current-periods` "No current periods (as reported)" |

The item references the observable `364307006` Regularity of menstrual cycle, its FHIR code (plan 133, phase 2).
"Not sure" is no answer: nothing is written. `no-periods` stays what the person reports: no reader derives amenorrhoea
(`14302001`, a clinical judgement), a `condition-coded` entry or a `profile-reproductive-stage` from it, which is also
why it exports as an HDS code of the fertility system, not a SNOMED CT finding. Never code `no-periods` as
`14302001`, and `14302001` never imports here. A person who charts has her regularity in her `fertility-cycles-start`
events; a reader that has both prefers the derived one. (No LOINC question code fits, searched 2026-11-04.)

### Time trying to conceive (3.45.0)

`fertility-ttc-duration` is how long the person has been trying to conceive, as she recalls it (site-agents#38).
`select` on `fertility/ttc-duration-v1`, stream `fertility-ttc-duration`, a sibling of `fertility-ttc-tta` under
`fertility` so a grant on the intention never covers the duration, or the reverse.

| Value | Label (en) | Label (fr) |
|---|---|---|
| `less-than-6-months` | Less than 6 months | Moins de 6 mois |
| `6-12-months` | 6 to 12 months | 6 à 12 mois |
| `1-2-years` | 1 to 2 years | 1 à 2 ans |
| `more-than-2-years` | More than 2 years | Plus de 2 ans |
| `on-break` | Currently taking a break | En pause actuellement |

**Bands, not months.** The question is asked in bands, and their edges are the anchors a fertility evaluation is timed
by (12 months of trying, or 6 months from age 35). A number of months would invent precision from a band. At the
edge, a reader treats `1-2-years` and `more-than-2-years` as "12 months reached", and `6-12-months` as not
established: the bands are as the clinic asks them, and the model does not resolve their edge.
**`on-break`** is a reported status and states no duration. **The intention stays on `fertility-ttc-tta`**: an intake
writes the current intention there, dated the intake, for the four bands, and nothing there for `on-break`
(`fertility-ttc-tta` is a `ratio/generic` scale, so a break cannot be one of its rungs). The time trying is **not**
written as a back-dated `fertility-ttc-tta` event with `hdsTimePrecision: approx`: "more than 2 years" has no date to
approximate, and that would rewrite the intention timeline readers already use.

**`fertility-ttc-tta` wording (4.89.0):** each option's `label` is plain, first-person words the person recognises
herself in ("Avoiding pregnancy, but a surprise pregnancy would be welcome"); the scale's clinical text (TTA/TTW/TTC,
what she would do if pregnant, intercourse and treatment) is the option's `clinicalDescription`, for clinicians and
exports. The item records her current intention as she states it; HDS gives no advice on it. Values are unchanged.

SNOMED `169449001` Trying to conceive (finding), a reference only: it states trying, and `on-break` is a pause. LOINC
`64632-3` (PhenX, TRIAL) asks the same question as a number of months, so it is not this item's code. FHIR (plan 133,
phase 2): the HDS item coding with one HDS fertility code per band, named after the option value (`ttc-6-12-months`):
bands are codes, not ranges.

## Coverline (3.24.0)

`fertility-cycles-coverline` is the basal-temperature coverline of one cycle, `temperature/c` (°C), one event per
cycle, `time` on the calendar day of that cycle's `fertility-cycles-start` (the patient's time zone), no duration.

`clientData.hdsBasis` says where the value comes from:

| `hdsBasis` | Meaning |
|---|---|
| `'manual'` | The person drew the line or moved it (the methods that publish no calculation, such as Justisse, are always drawn) |
| `'auto'` | Computed by the method's coverline rule (below) and stored as computed, by the writer that owns the cycle's data (an import) |
| absent | Not stated |

**Precedence, one rule:**
- a reader that computes the line (hds-lib, from the rule) shows the `'manual'` event if there is one, otherwise its
  own computation, and never a stored `'auto'`;
- a reader that cannot compute shows whichever event exists;
- an `'auto'` event is written only by the writer that owns the cycle's data (an import), and replaced by that writer;
- apps that compute never store `'auto'`.

Going back to the method's rule deletes the event. Writers are recommended to link the line to its cycle with
`clientData.related.<cycleStartEventId>: true` ([PROVENANCE.md](PROVENANCE.md)), so a moved start does not orphan it;
if the cycle's start is moved, the writer moves the coverline with it. Like the peaks, the coverline and its counted
high temperatures are chart notation; HDS does not derive "infertile from day N" from them.

No LOINC or SNOMED CT concept exists for a coverline (searched 2026-10-28); a FHIR export would carry it as an
Observation with a local code, or leave it out.

### Which rule a method charts the temperature by: `temperatureRule`

The cervical-fluid converter declares, for each method, the coverline rule its charts use. It is data only: the rule
parameters and their sources are in model-cervical-fluid (`references/rules/coverline-rules.json`, the method
specification), and the computation is hds-lib's. Each method of every cervical-fluid pack (`converters/cervical-fluid/pack-{version}.json`) carries
`temperatureRule`, a key of the pack's `temperatureRules` or `none`:

| `temperatureRule` | Methods |
|---|---|
| `sympto-thermal` (STM / TCOYF: 6 lows, line 0.05 °C above the highest, 3 highs, the 3rd ≥ 0.15 °C above the line) | `sympto-thermal` |
| `sensiplan` ("3 over 6": line on the highest of 6 lows, 3 highs, the 3rd ≥ 0.2 °C above, two exceptions) | `sensiplan`, `chartneo` (Chart Neo charts by Sensiplan's rule) |
| `manual` (no calculation published: the person draws the line) | `justisse` |
| `none` (the method draws no coverline) | `billings`, `creighton`, `marquette` (rule not published), `femm`, `appleHealth`, `mira`, `bigelow`, `descriptive` |

The declaration lives in `converter/v0.yaml` (`temperatureRules`, `methodTemperatureRule`) because the method files
are copies of model-cervical-fluid's; the build adds it to each method and fails if a method has no entry or names an
unknown rule. When the experts settle an open rule (Chart Neo's double check, Marquette's temperature rule), the
value changes here.

## Pregnancy dating (4.98.0, site-agents#95)

A `fertility-pregnancy` event (one per fetus) is timed at the LMP, the obstetric convention. Some sources state the
conception instead: a pregnancy from an assisted reproduction, or one dated by ovulation markers or by ultrasound.

**`fertility-conception`** (`pregnancy/conception-v1`, stream `fertility-conceptions` under `fertility-pregnancies`,
LOINC `33067-0` "Conception date") holds the estimated conception date of one pregnancy:

- `event.time` is the estimated date as the source states it, at 12:00 UTC with `clientData.hdsTimePrecision` `day`,
  `month`, `year` or `approx` ([PARTIAL-DATES.md](PARTIAL-DATES.md)); no duration.
- `content.basis` is how it was dated: `ovulation-markers`, `ultrasound` or `assisted-reproduction`; absent = not
  stated. There is no `lmp` value: a conception that is only the LMP + 14 days is not stored, since it follows from
  the pregnancy.
- It **MUST** carry `clientData.related.<eventId>: true` for each `fertility-pregnancy` event of the pregnancy
  ([PROVENANCE.md](PROVENANCE.md)). A reader ignores an unlinked conception.
- **One conception event per pregnancy**, updated in place when a better estimate arrives. There is no precedence rule
  between estimates: the latest written stands.
- The writer never writes `fertility-cycles-start` or `fertility-cycles-ovulation` from it. A conception date is not
  an ovulation the person charted, and LOINC `33067-0` lands here, never on the ovulation item (which takes `11976-8`).
- No `fhir` block, as for the pregnancy and the delivery: no SMART scope reaches `fertility-pregnancies` yet.

**The pregnancy's `time` and `clientData.hdsBasis`:**

| `hdsBasis` on `fertility-pregnancy` | `time` is |
|---|---|
| `'lmp'` | the stated LMP |
| `'conception'` | derived from the linked conception: at `day` precision, conception − 14 days; at `month`, `year` or `approx` precision, the conception's `time`, `hdsTimePrecision` and `hdsTimeText` copied unchanged (a month-known conception does not give a day-known LMP) |
| absent | not stated (events written before 4.98.0, or a writer that does not say) |

- A writer sets `'lmp'` **explicitly** whenever the LMP is stated. `clientData` merges one level deep on an update, so
  an in-place update cannot rely on removing a key to say "no longer derived".
- When the LMP becomes known later, the writer updates the pregnancy's `time` in place and sets `hdsBasis: 'lmp'`;
  the conception event stays.
- A correction cannot set these values: the `correction/entry-v1` `hdsBasis` enum is closed to the cycle values
  ([PROVENANCE.md](PROVENANCE.md)). A professional who corrects a pregnancy's date corrects `time`.
- The `fertility-pregnancy` derivations (conception ≈ time + 14 days, delivery ≈ time + 280 days) hold for an
  `'lmp'` pregnancy; when a conception event is linked, a reader takes the conception from it.
