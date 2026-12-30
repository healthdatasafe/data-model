# Finding — coded clinical findings and health statuses

The scope of the `finding` root was decided by perki on 2026-12-30 (4.106.0), after plan `XX-finding-root-scope-later`
in the workspace (finding F9, plan 100; the Fable review of 2026-09-17). Before 4.106.0 the root was documented as
"what was found at surgery or on imaging" and this file recorded the question as open.

## What exists

One item, on the root stream itself:

| item | eventType | type | repeatable | stream |
|---|---|---|---|---|
| `finding-coded` | `finding/coded-v1` | datasource-search | unlimited | `finding` |

`finding` is a top-level stream with **no children**, like `condition` and `allergy`; the item sits directly on the root. The
coded identity is populated from datasets-service (`GET /finding`), the same pattern `condition-coded`, `procedure-coded`
and `treatment-coded` use.

## Scope: bounded by exclusion

`finding/coded-v1`'s description is the authority:

> Records something a clinician, an examination, surgery or imaging established about the person, or a health-related
> status (e.g. hydrosalpinx, uses intrauterine contraception), that is not a diagnosis (condition), a symptom the person
> reports (symptom), a measured value or its abnormality (body), a genetic result (genetics), nor a fact another item
> already records (lifestyle, fertility, profile, function, allergy).

It is **not** "any concept of the SNOMED CT clinical finding hierarchy": that hierarchy holds disorders and symptoms too, and
taking all of it would make every condition and every symptom writable two ways under a published root. The partition is a
**precedence rule**: check the other rows first, and every item that already records the fact, and `finding` takes what is
left. Smoker (`77176002`) is `lifestyle-tobacco-smoking`; employed is the work status (LIFESTYLE.md); pregnant and
postmenopausal are options of a `profile-*` item (PROFILE.md), and `fertility-pregnancy` records a pregnancy; trying to
conceive is `fertility-ttc-tta`; irregular periods (`80182007`) is `fertility-cycles-regularity`. Each is a SNOMED
finding, and none is written under `finding`. **Seed rule:** `/finding` never seeds a concept equal to an item's option.

| | records | example |
|---|---|---|
| `condition-coded` | what the patient **has**: an established diagnosis | endometriosis |
| `symptom-*` | what the patient **reports** | cough |
| `body-*` | a **measured** value, and its abnormality (`hdsFlag`, `hdsInterpretation` on the value) | haemoglobin 9.1 g/dL, low |
| `genetics-variant` | a **genetic** test result, per variant ([GENETICS.md](GENETICS.md)) | BRCA1 c.68_69del, heterozygous |
| `finding-coded` | what was **found** (examination, surgery, imaging) or a **health status** | ovarian endometrioma; uses intrauterine contraception |
| `procedure-coded` | what was **done**, point-in-time | laparoscopy; IUD insertion |
| `treatment-coded` | what is being **done over time**, duration-bearing | IVF cycle |

The cases the open question named:

- **A lab abnormality** stays with its value under `body`, flagged there. It is not also a finding.
- **A physical-examination finding** is a finding.
- **A genetic result is never a finding**, carrier status included: the `genetics` root is `explicitGrantOnly`, and under
  `finding` every grant on that root, or a `*` one, would reach it. A result is a `genetics-variant` event when the report
  names the variant (`variant` and `result` are required, GENETICS.md); a bare "BRCA1 gene mutation detected" with no
  variant named is not written; a karyotype is not modelled yet. The test itself, if recorded, is a `procedure-coded`.
- **A family history** ("Family history of BRCA1 gene mutation", a `(situation)`) is not writable today (FAMILY.md: family
  medical history is deliberately absent), and is never `finding`.

## Time: a point, or a span

`finding-coded` carries an optional `duration` (4.106.0): `mandatory: false`, `canBeNull: true`.

- **No duration key:** the finding or status held at `event.time`, its span not stated. A point finding (seen at surgery, on a
  scan, at an examination): when it was found. A recalled status with no known end ("used the pill"): held then, read as
  neither ended nor ongoing.
- **A status over a known span** carries `event.duration`: `time` is when it began, `time + duration` when it ended. A status
  still held is `duration: null`. Never `0` for a span. Recalled dates follow [PARTIAL-DATES.md](PARTIAL-DATES.md).
- **Tense is time and duration, never the code.** "Uses intrauterine contraception" with a past span is the past use. The
  tense-bearing SNOMED twins ("History of use of withdrawal method", `473097001`, and the like) are not seeded, so one fact
  has one way to be written.

## Contraception: which layer answers "what methods have you used"

The **method** is a `finding-coded` status, for every method class; the **dated act** is a `procedure-coded` event at the
existing `procedure-fertility` context. No contraception stream, item or eventType exists, by design (zero new streams: a
contraceptive method is a purpose inside the fertility domain, not a clinical domain).

| fact | written as |
|---|---|
| uses or used a method, over a span | `finding-coded`, e.g. Uses IUD (intrauterine device) contraception `312081001`, with time and duration |
| an insertion, removal, vasectomy or sterilisation, on a date | `procedure-coded` at `procedure-fertility`, e.g. insertion `65200003`, vasectomy `22523008` |

**"What methods have you used" is answered by the findings.** A reader does not derive method use from procedures, and does
not derive it from medication. Other records sit near it, and none replaces the finding:

- **An intrauterine device is writable three ways** (the insertion procedure, a `medication-intake-coded` product such as an
  LNG-IUS, the finding). The finding is canonical for the method; the procedure dates the act; a medication event records a
  product taken, for whatever reason.
- **Hormonal exposure by drug** stays reachable by code: `medication-intake-coded` with ATC `G03A` (hormonal contraceptives for
  systemic use). A levonorgestrel product is the same substance for contraception, HRT or endometriosis, so the purpose is
  never inferred from the drug.
- **Barrier or withdrawal per act** is `fertility-sexual-activity`; a finding records the method as a habit over a span.
- **Fertility awareness used to avoid pregnancy** is `fertility-tracking-method` with `fertility-ttc-tta`. "Uses natural
  contraception" (`225371000`) is not seeded, so that fact is not writable a third way.
