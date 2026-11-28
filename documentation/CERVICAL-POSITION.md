# Cervical Position — Cross-System Research

## Overview

Cervical position self-assessment is used in fertility awareness methods. The three core dimensions tracked across all major systems:

| Dimension | Clinical meaning | Fertility signal |
|-----------|-----------------|-----------------|
| **Height** (position) | How deep/reachable the cervix is | High = fertile |
| **Firmness** (texture) | Tissue firmness on palpation | Soft = fertile |
| **Openness** (os dilation) | Cervical os opening | Open = fertile |

HDS v2 adds an optional 4th dimension — **tilt** — for parity with apps that track it (RYB). Tilt is **not a fertility signal** and has no clinical-coding convention.

| Dimension | Clinical meaning | Fertility signal |
|-----------|-----------------|-----------------|
| **Tilt** (anteversion/retroversion) | Cervix orientation | None — position-only |

## Value Vocabularies by System

| System | Height | Firmness | Openness | Tilt | Notes |
|--------|--------|----------|----------|------|-------|
| **Fertility Friend** | Low, Medium, High | Firm, Medium, Soft | Closed, Medium, Open | — | 3x3x3, reference standard for first 3 |
| **Ovia** | Low, Medium, High | Hard, Medium, Soft | Closed, Medium, Open | — | 3x3x3, uses "Hard" not "Firm" |
| **TCOYF (Weschler)** | Low, High | Firm, Soft | Closed, Open | — | 2x2x2 binary model |
| **Mira** | "Middle", ? | "Medium", ? | "Closed", ? | — | Only 1 sample value per dim |
| **Kindara** | height + softness + openness | — | — | — | Confirmed 3 dimensions |
| **Flo** | educational only (SHOW) | — | — | — | No structured tracking found |
| **Clue** | — | — | — | — | Cervical fluid only, no position |
| **Natural Cycles** | — | — | — | — | Cervical mucus only |
| **Tempdrop** | — | — | — | — | Cervical mucus only |
| **Read Your Body** | Low, Medium, High | Firm, Medium, Soft | Closed, Medium, Open | Straight, Medium, Tilted | **Only system surveyed that tracks tilt** |
| **Apple HealthKit** | **N/A** | **N/A** | **N/A** | **N/A** | No cervical position API |
| **SNOMED CT** | none (`248920001` Position is direction: anterior, central, posterior) | `364282001` Consistency: `289774005` firm, `289773004` soft | `248924005` Patency of os: `281128000` closed, `281127005` open | none | Findings defined for a clinician's examination; no "medium" answers. HDS exports them (§ FHIR) |

## SHOW Mnemonic (Toni Weschler, "Taking Charge of Your Fertility")

Peak fertility = **S**oft, **H**igh, **O**pen, **W**et
Infertile = Firm (like nose tip), Low, Closed, Dry

### Analogies used in education
- **Firm** = tip of your nose; **Soft** = your lips (FF, TCOYF)
- **Hard** = tip of your nose; **Soft** = your lips (Ovia uses "Hard" instead of "Firm")
- Medium firmness = your chin (Ovia)

## Consensus

- **3 dimensions, 3 ordinal levels each** is the most complete model (FF, Ovia)
- Simpler models (TCOYF) use 2 levels (binary fertile/infertile)
- No self-assessment coding standard exists (not in HealthKit or FHIR); SNOMED CT has clinical examination findings for
  firmness and the os only (§ FHIR)
- Fertility Friend is the de facto reference for digital charting

## Mira-specific observations

- Mira uses `texture` for what others call `firmness` — same concept
- Mira's `position` field contains height values (e.g. "Middle")
- Mira's "Middle" for height likely = "Medium" in other systems
- Mira daily log fields: `cervical_position.position` (height), `cervical_position.texture` (firmness), `cervical_position.openness`

## HDS Model

Single item `body-vulva-cervix-position` with event type `cervix-position/3d-vectors` (eventType name unchanged across v1 → v2 — the schema is additive; old events read identically).

Scale direction: **0.0 = least fertile, 1.0 = most fertile** for the three core dimensions (SHOW mnemonic). Tilt is **position-only** (0.0 = straight, 1.0 = tilted) — not a fertility signal.

Event content stores up to 4 dimensions as an object:
```json
{ "height": 1.0, "firmness": 0.0, "openness": 0.5, "tilt": 0.5 }
```

| Dimension | Values | Mapping |
|-----------|--------|---------|
| `height` | Low / Medium / High | 0.0 / 0.5 / 1.0 |
| `firmness` | Firm / Medium / Soft | 0.0 / 0.5 / 1.0 |
| `openness` | Closed / Medium / Open | 0.0 / 0.5 / 1.0 |
| `tilt` (v2+, optional) | Straight / Medium / Tilted | 0.0 / 0.5 / 1.0 |

Item: `type: composite`, `repeatable: P1D`, partial dimensions allowed (only present fields are stored).

## FHIR (plan 133, phase 2)

An Observation of category `fertility`, SNOMED CT `364279006` Uterine cervix feature, value kind `coded-components`
(FHIR-MAPPING.md § Value kinds): one component per field stated, `valueCodeableConcept` the answer. No `value[x]`.

| Field | Component code | `0` | `0.5` | `1` |
|---|---|---|---|---|
| `height` | HDS `cervix-height` Cervix height (self-checked) | HDS `cervix-height-low` | HDS `cervix-height-medium` | HDS `cervix-height-high` |
| `firmness` | SNOMED CT `364282001` Consistency of uterine cervix | SNOMED CT `289774005` Cervix firm | HDS `cervix-firmness-medium` | SNOMED CT `289773004` Cervix soft |
| `openness` | SNOMED CT `248924005` Patency of cervical os uteri | SNOMED CT `281128000` Cervical os closed | HDS `cervix-os-medium` | SNOMED CT `281127005` Cervical os open |
| `tilt` | HDS `cervix-tilt` Cervix tilt (self-checked) | HDS `cervix-tilt-straight` | HDS `cervix-tilt-medium` | HDS `cervix-tilt-tilted` |

HDS codes are in `https://hds.ngo/fhir/CodeSystem/fertility`. The SNOMED CT findings are defined for a clinician's
examination; the self-check states the same feature, and the Observation's performer is the patient. Height is not
`248920001` Position (that is direction: anterior, central, posterior). Tilt is position-only, a code display says so,
and no reader derives anything from it. A value that is not one of the three is refused on render (Mira's "Middle" and
"Medium" are stored 0.5, an option); nothing stated is refused. On import a missing component leaves its field absent
(a stored `null` comes back absent), and an unknown component (a clinician's `248920001`) is refused. The stream is
offered unticked in a SMART consent (`consentOptIn`).

## Version history

- **v1** — initial 3-dimension model: height, firmness, openness.
- **v2** (2026-06-03, plan 70 phase E) — additive: optional `tilt` field. eventType name unchanged (`cervix-position/3d-vectors`) — old events read identically; new events may carry the optional 4th dimension. Consumers should treat absent `tilt` as 3d (no-op render).
- Plan 133 phase 2: the FHIR block above (no item change).
