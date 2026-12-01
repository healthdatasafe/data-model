# Immunization: vaccinations

A vaccination a health service recorded: which vaccine, when, and what the record says beside it. Since 4.65.0 (plan
133 Part C, the patient-access bridge that imports US Core records).

## What exists

| Piece | Key | Notes |
|---|---|---|
| Stream | `immunization` | a root of its own, labelled "Vaccinations" (the consent row) |
| Item | `immunization-coded` | `type: imported`, `repeatable: unlimited`, no duration, no references |
| eventType | `immunization/coded-v1` | `vaccine` (required), `primarySource`, `lotNumber`, `notes` |
| FHIR | `Immunization`, bare scope key `Immunization` | [FHIR-MAPPING.md § Immunization](FHIR-MAPPING.md#immunization-vaccinations) |

Elsewhere, unchanged: a vaccination booklet or certificate is a **document**, kind `immunization-record` (SNOMED CT
41000179103 "Immunization record", [DOCUMENTS.md](DOCUMENTS.md)). A vaccination is **not** a medication intake: an ATC
J07 code on `medication-intake` was set aside, since a CVX code would need resolving to ATC, the lot would be lost, and
`medication-intake` is a MedicationStatement for good ([MEDICATION.md](MEDICATION.md)).

## What the type means

**One event, one administered dose.** This is permanent: `immunization/coded-v1` never holds
- a vaccination not given (a refusal, an immunity, a contraindication, a shortage: FHIR `status: not-done`);
- a dose that does not count (FHIR `isSubpotent: true`);
- a statement that there is no vaccination ("no known immunizations", "no vaccine administered");
- a vaccination with no date.

An importer refuses each of these, with its reason. If HDS ever holds a vaccination not given, or a "no known
immunizations" statement, it is an item and an eventType of its own on the same stream, as `allergy-none-known` is
for allergies; its arrival is acknowledged in the scope lock (a reader of the Vaccinations grant would read it).

## The construct

- **A root of its own, plain.** A new root is reached by no grant issued before it. It carries neither
  `explicitGrantOnly` nor `consentOptIn` (perki, 2026-12-01): a Vaccinations grant reads every vaccination, as a
  Condition grant reads every diagnosis, HPV, hepatitis B and COVID-19 vaccines included.
- **One item, `imported`.** Written by an importer, never entered in a form in this version (a form is additive
  later), left out of pickers and form sections, read and shown like any item.
- **`-coded` means coded by the source**, in the lab sense (`body-blood-coded`: the analyte is coded per event, as the
  laboratory sent it). It does not mean coded from an HDS datasource, as `allergy-coded` or `condition-coded` are: no
  vaccine datasource exists, and nothing here carries an HDS `hdsId`.
- **No duration.** A dose is given at one moment.

## Content

| Field | Type | Meaning |
|---|---|---|
| `vaccine` | `{ label: { en, <language>… }, codes: [Coding] }`, required | The vaccine as the source coded it. `codes` holds at least one coding, each `{ system, code, version?, display?, hdsId? }` with a canonical system URI, in the source's order. `label.en` is the source's text, else its first display; other languages by BCP 47 tag in canonical case |
| `primarySource` | boolean | `true`: the information comes from whoever gave the dose; `false`: reported by someone else (the person's recall, another provider, a written or school record). Absent: not stated, never read as `false` |
| `lotNumber` | string, non-empty | The vaccine lot, as the source wrote it |
| `notes` | string, non-empty | The source's notes, in its order, separated by a blank line |

`vaccine` has exactly the shape of the lab analyte of `lab-result/coded-v1` ([BLOOD-CHEMISTRY.md](BLOOD-CHEMISTRY.md)):
the build holds the two sub-schemas deep-equal, descriptions aside, so a reader of a `concept` code reads one shape.
`hdsId` is there for that reason and for a later vaccine picker; **an importer never writes it**.

**Not held yet** (dropped on import, never a refusal): `site`, `route`, `doseQuantity`, `reportOrigin`, and
`protocolApplied` (dose number, series doses, target diseases). `protocolApplied` is one entry per target disease: a
combination vaccine (DTaP) is one dose with several entries, each with its own dose number, sometimes a text
(`doseNumberString`), so a flat field cannot hold it. These wait for real EHR records to show their shapes.

## Coding

The codes are **stored as received**: no datasource stands behind them and HDS chooses none. Systems seen: CVX
(`http://hl7.org/fhir/sid/cvx`, US records), SNOMED CT (descendants of 787859002 "Vaccine product", the IPS value set),
WHO ATC J07 (an IPS additional binding), NDC (US Core asks for a translation to it), CIS (French records). The cost:
the same vaccine from two sources (CVX from a US EHR, SNOMED CT from a European one) is two codings HDS does not
compare. A vaccine datasource, later, can map them. A vaccine named by text alone is not stored. CVX codes cannot be
verified against a local CVX source; they are copied, never chosen.

## Time

`time` is when the dose was given, at its precision ([PARTIAL-DATES.md](PARTIAL-DATES.md)): a full date and time is
`minute`, a date `day`, `YYYY-MM` `month`, `YYYY` `year`. **Never `unknown`**: a vaccination without a date (an IPS
`occurrenceString` such as "childhood", or none) is not stored. An app that asks the person later may write `year` or
`approx` with `hdsTimeText`.

## Consent and SMART scope

`pack.fhirScopes.Immunization: ["immunization"]`, locked in `definitions/fhir/scopes.lock.json`. `patient/Immunization.rs`
and `patient/*.rs` reach it; a scope with `?category=` never does. A SMART client registered without
`patient/Immunization.rs` cannot ask for it. The consent row is the root's label, "Vaccinations", in every language of
the pack.

## FHIR

See [FHIR-MAPPING.md § Immunization](FHIR-MAPPING.md#immunization-vaccinations): the rendering (`status: completed`
always), the profile claims (US Core only with a CVX coding, IPS always), and the import rules.

**What comes back on re-import is not always what went out.** An `approx` date renders as the year and a note "Date:
about …"; imported again, it is `year` precision, and the note comes back inside `notes`. `notes` renders as one `note`
entry, so a source's several `note` entries, joined into one `notes` on import, go back out as one. Both are
the general rule of hds-fhir-js ([PARTIAL-DATES.md § Cross-system mapping](PARTIAL-DATES.md#cross-system-mapping)).

## Later

- A vaccine datasource (CVX, SNOMED CT, ATC; verified seeds) for comparable codes and the `hdsId`, and an entry form.
- The held fields, once real EHR records show their shapes (P1 of plan 133).
- A vaccination not given, or "no known immunizations", as its own item on this stream.
- A link from an imported vaccination to the booklet document it appears in.
- Readers: hds-lib, the timeline, hds-webapp and doctor-dashboard views, the FHIR export.
