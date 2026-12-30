# Blood chemistry — design decisions

How HDS models blood analytes, and why. Driven by a reported gap: the model had **no blood-chemistry
domain at all** — the only `body-blood*` node was `body-blood-pressure` (a vital sign), and the sole
body-fluid items were 5 urine hormones and 8 semen indices.

Scope is the serum/plasma chemistry, CBC and hormone panels a fertility or reproductive-health
application meets in ordinary lab reports.

## Stream tree

```
body/
  body-blood-pressure          ← VITAL SIGN. A sibling, not a child (see the wart below)
  body-blood/
    body-blood-serum/          ← serum / plasma analytes (most of the domain), "Serum or plasma"
    body-blood-cbc/            ← whole blood — complete blood count, % and absolute counts
    body-blood-coagulation/    ← citrated plasma — PT, Quick %, aPTT, fibrinogen (3.32.0), INR (3.33.0)
    body-blood-rbc/            ← erythrocyte specimen (RBC magnesium, RBC folate; membrane omega-3 and omega-6, 4.96.0)
    body-blood-hba1c           ← whole blood, not serum — hence the direct placement
    body-blood-glucose-capillary ← capillary whole blood on a glucose meter (4.90.0) — placed like HbA1c
    body-blood-esr             ← whole blood, erythrocyte sedimentation rate (first hour) — placed like HbA1c
    body-blood-histamine       ← whole-blood histamine (4.96.0) — placed like HbA1c
    body-blood-coded           ← results with no item of their own (lab-result/coded-v1)
    body-blood-infection-coded ← … that look for an infection (4.91.0, consentOptIn)
    body-blood-immunity-coded  ← … antibodies to a vaccine antigen, read as protection (4.91.0)
    body-blood-drugs-coded     ← … drug levels and toxicology (4.91.0, consentOptIn)
  body-urine/
    body-urine-hormones/       ← urine hormone assays
    body-urine-chemistry/      ← spot urine chemistry: creatinine (4.29.0); sodium, potassium, chloride,
                                 calcium, phosphate, urea, protein, albumin (4.90.0)
    body-urine-coded           ← results with no item of their own
    body-urine-infection-coded ← … that look for an infection (4.91.0, consentOptIn)
    body-urine-drugs-coded     ← … drug levels and toxicology (4.91.0, consentOptIn)
  body-csf/
    body-csf-coded             ← cerebrospinal fluid results (lab-result/coded-v1)
    body-csf-infection-coded   ← … that look for an infection (4.91.0, consentOptIn)
  body-stool/
    body-stool-coded           ← stool results (4.91.0)
    body-stool-infection-coded ← … that look for an infection (4.91.0, consentOptIn)
  body-other/                  ← specimens with no branch of their own (lavage, serous or synovial fluid, tissue)
    body-other-coded           ← their results (4.91.0)
    body-other-infection-coded ← … that look for an infection (4.91.0, consentOptIn)
    body-other-drugs-coded     ← … drug levels and toxicology, e.g. on saliva or hair (4.91.0, consentOptIn)
  body-semen/                  ← the WHO core items, body-semen-coded for the rest and
                                 body-semen-infection-coded (4.91.0, consentOptIn)
```

Three blood specimens, not one. `body-blood-rbc-magnesium` and `body-blood-serum-magnesium` are the
same analyte in **different specimens** — different observations with different reference ranges, which
is precisely why specimen is in the key (below).

`body-blood` follows the existing specimen-rooted pattern (`body-urine`, `body-semen`).

**Urine chemistry (4.29.0).** `body-urine-chemistry-creatinine` is the first urine item that is not a hormone. It
sits in a `body-urine-chemistry/` group, like `body-urine-hormones/`, so the urine chemistry to come (sodium,
potassium, osmolality, albumin, protein) joins it, and a grant on the group covers the denominator of every urine
ratio. It is a **spot** (random) urine concentration, in mg/dL (`2161-8`) or mmol/L (`14683-7`). Any timed
collection is another observation and stays coded: the 24-hour rate (`2162-6`, `14684-5`) and the 24-hour
concentration (`20624-3`, `25886-3`), which a report prints in the same units as a spot sample. Ratios to creatinine
(albumin/creatinine, protein/creatinine) are other observations too.

**Urine chemistry, first set (4.90.0, site-agents#82).** Eight spot concentrations join the group: sodium (`2955-3`),
potassium (`2828-2`), chloride (`2078-4`), calcium (`2004-0`), phosphate (`13539-2`) and urea (`22700-9`) in mmol/L,
protein in mg/L then g/L (`2888-6`, one mass code) and albumin in mg/L (`1754-1`; `14957-5` "Microalbumin" is owned and
never exported). The same rule as creatinine: a spot sample only. Timed collections, ratios to creatinine, osmolality,
the test-strip fields (§ Verified codes) and microscopy counts stay coded. A result printed in another unit (calcium
or urea in mg/dL, protein in mg/dL) stays coded until its option ships; urea is urea, never urea nitrogen. Sodium,
potassium and chloride printed in mEq/L are the same number as mmol/L (monovalent ions) and go to the item; calcium
in mEq/L is twice its mmol/L and stays coded. Protein is the one item whose first unit is not the US one (mg/L, as
the requesting reports print it): mg/dL would be appended as a third option.

**Capillary glucose (4.90.0, site-agents#84).** `body-blood-glucose-capillary` is a glucose meter reading on a drop of
capillary blood, by the person or at the bedside: mg/dL (`41653-7`) then mmol/L (`14743-9`), the glucose factor of the
serum items, `repeatable: unlimited`. Whole blood, so a leaf under `body-blood` like HbA1c, never one of the serum
glucose items (laboratory venous assays). **One item whatever the meal:** it owns the unqualified glucometer pair only, and the
meal context (before or after a meal) is not modelled; a source that knows it keeps it in the event `description`. A
reading coded as fasting (`41604-0`, `14770-2`) or at a set hour stays coded until it is: a fasting twin or a context
key would be additive, as serum has fasting and untimed items. A venous whole-blood glucose from a blood-gas analyser (`2339-0`, `15074-8`) stays coded, and
continuous interstitial glucose (a sensor) is another observation with no item yet.

**Round 2 of analytes (4.90.0, site-agents#80).** Eighteen serum or plasma items (uric acid, creatine kinase,
holotranscobalamin, transferrin, procalcitonin, IGF-1, growth hormone, cystatin C, NT-proBNP, troponin I and
hs-troponin I, AFP, beta-hCG, ammonia, pancreatic amylase, aldolase, CTX, P1NP), red-cell folate, four blood count
extras and four coagulation items:
- **A method that changes the number is its own item:** `body-blood-serum-troponin-i-hs` (`89579-7`, ng/L) beside
  `body-blood-serum-troponin-i` (`10839-9`), as hs-CRP beside CRP. The printed test name or the code decides, never
  the value or the unit. Most reports still send a high-sensitivity result under `10839-9`, in ng/L: it then lands on
  option 2 of the conventional item, as coded. Troponin T has no item.
- **Tumour markers sit under `body-blood-serum`** (AFP, as total PSA and CA-125). AFP is the mass concentration only
  (a kIU/L result stays coded).
- **Serum hCG** (`body-blood-serum-hcg`) is the quantitative pregnancy test in IU/L, whatever the lab calls it: it
  exports `21198-7` (beta subunit) and owns `19080-1` (no form stated) and `45194-8` (intact + beta), so one series
  stays on one stream. That stream is **`consentOptIn`**, like the urine assay `body-urine-hormones-hcg` and the home
  pregnancy test. The intact hormone alone (`30243-0`), the free beta subunit (`19180-9`) and the four presence assays
  (`2118-8`, `2110-5`, `2116-2`, `80385-8`) are pregnancy results the item does not store: it guards them
  (`references.loincGuard`, 4.104.0), so they are kept aside, never written to `body-blood-coded` (§ Results with no
  item of their own). The tumour-marker assay (`53959-3`) is an oncology test and stays coded.
- **The blood count extras** are what a smear or an analyser prints beside the differential: blasts (`26446-5`),
  promyelocytes (`26524-9`) and plasma cells (`13047-6`) as a share of the leukocytes, like myelocytes; the
  analyser's immature granulocytes (IG) as a share (`38518-7`) and as a count (`51584-1`) on one stream, like the
  differential pairs. The manual or automated count codes are owned (`loincMethod`), never exported.
- **Factor VIII, IX and XI activities** (`3209-4`, `3187-2`, `3226-8`) are stored as printed in % of normal on
  `ratio/percent`, like the Quick % (they exceed 100 %). The clotting assay only: a chromogenic assay, an antigen or
  an inhibitor titre stays coded. A result in IU/dL is the same number; one in IU/mL (0.85) is not and stays coded. The thrombin time (`3243-3`) is in seconds.
- **Units:** conventional first, SI second, as before. Uric acid mg/dL → μmol/L is 59.48 (168.11 g/mol); IGF-1
  μg/L → nmol/L is 0.1307 (7648.7 g/mol); red-cell folate takes the serum folate factor. Troponin I and CTX are
  printed in μg/L (ng/mL) or ng/L (pg/mL): two options of one mass code, an exact factor of 1000.

**Round 3 (4.96.0, site-agents#90).** Five analytes of a reproductive-health clinic's panels; four are items, one stays
coded:
- **Small dense LDL cholesterol** (`body-blood-serum-cholesterol-ldl-small-dense`): mg/dL (`90364-1`) then mmol/L
  (`96959-2`), the cholesterol factor. A sibling of `body-blood-serum-cholesterol-ldl`, not its child, like the
  reticulocyte streams (§ Siblings that look like children): a grant on LDL cholesterol does not read it. It is a part of
  the LDL cholesterol, measured by its own assay, and never derived from it or subtracted from it.
- **Vitamin E** (`body-blood-serum-vitamin-e`): the alpha-tocopherol assay, mg/L (`1823-4`) then μmol/L (`14590-4`),
  2.322 (430.72 g/mol). Total tocopherols, gamma tocopherol and red-cell tocopherol stay coded. A result printed in
  mg/dL takes the mass code and stays coded until a third unit is appended.
- **Histamine, whole blood** (`body-blood-histamine`): a leaf under `body-blood` like HbA1c (LOINC System `Bld`), ng/mL
  on `concentration/ug-l` (`2415-8`) then nmol/L (`46436-2`), 8.997 (111.15 g/mol). The molar code is class DRUG/TOX
  in LOINC: the item owns it, so a result coded with it lands on the item, never on `body-blood-drugs-coded` (§ Which
  coded stream). Serum or plasma histamine and urine histamine are other specimens and stay coded.
- **Total omega-3 and total omega-6 fatty acids of the red-cell membrane** (`body-blood-rbc-fatty-acids-omega-3-total`,
  `-omega-6-total`): all the fatty acids of each family together, as a share of the membrane's total fatty acids, a
  part of a whole, so `ratio/proportion` 0..1 shown in % (§ Units). LOINC 2.83 has no code for either share in red
  cells (`99620-7` / `99621-5` are molar concentrations in RBC lysate; `90911-9` and `90915-0` are sums of named fatty
  acids in whole blood), so the items assert none and export the HDS item coding (FHIR-MAPPING.md § code).
  **The Omega-3 Index** (EPA + DHA only, a smaller share of the same total) is a separate twin, not modelled yet: it
  never goes to the total item, and the `-total` keys leave room for it. The omega-6/omega-3 ratio is a printed index,
  kept coded when printed (`90910-1` whole blood, `48382-6` serum or plasma).
- **Iodine, 24-hour urine: no item.** A timed collection stays coded (§ Urine chemistry, above), and no eventType
  holds a mass per 24 hours: an item would need a new unit eventType, which a single analyte does not justify (AGENTS.md
  § When adding a new eventType). It is stored on `body-urine-coded` as printed, with no theme: µg/24 h is `2492-7`
  "Iodine [Mass/time] in 24 hour Urine", UCUM `ug/(24.h)` (mg/24 h `mg/(24.h)`, same code); μmol/24 h is `25449-0`,
  `umol/(24.h)`. A concentration printed for the 24-hour sample is `26842-5` (µg/L, `ug/L`) or `25936-6` (μmol/L), and
  a spot urine iodine `2495-0` (mass) or `34320-2` (moles): each its own result, all coded, none owned by an item.

### ⚠️ `body-blood-pressure` is not part of this domain

It is a **vital sign**, a direct child of `body`, and it holds the `body-blood-*` prefix — so it *looks*
like a child of `body-blood` but is a sibling.

- **Safe:** nothing resolves by string prefix. D3 context resolution walks the real stream tree
  (`getAncestorsById`), and authorizations use parent-covers-child on the same tree.
- **The trap:** "grant access to all `body-blood` data" reads as covering blood pressure. It does not.
- **Not fixable:** the stream is published and holds data; renaming it would break existing events.

## Specimen is explicit in the item key

**Serum and urine assays of the same hormone are different observations** with different reference
ranges. They cannot share an item, and a neutral key that silently means one of them is a trap.

SNOMED agrees — it codes the specimen as part of the procedure:

| Analyte | Urine | Serum |
|---|---|---|
| LH | `167381004` Urine luteinizing hormone measurement | `273969007` Serum luteinizing hormone measurement |
| FSH | `167382006` Urine follicle stimulating hormone measurement | `273971007` Serum follicle stimulating hormone measurement |

So the keys say so too: `body-urine-hormones-fsh` vs `body-blood-serum-fsh`. Every lab item's key equals
its `streamId`, with one exception: the absolute counts of the white-cell differential, of the reticulocytes and,
since 4.90.0, of the immature granulocytes (`body-blood-cbc-<cell>-count`, 3.32.0) sit on the cell's own stream (`body-blood-cbc-<cell>`),
beside the item that stores its share as a percentage, so that one grant on the cell covers both
(site-agents#27). The two items differ by eventType (`ratio/proportion` for the share, `megacount-ml` /
`count-ul` for the count), so `forEvent` resolves each event to its own item; a consumer that groups by
`streamId` must group by item key instead (`[LAB27-ITM-2]`).

**Siblings that look like children.** The CBC is flat: `body-blood-cbc-reticulocytes-immature-fraction` and
`-reticulocytes-hemoglobin` read as children of `body-blood-cbc-reticulocytes` but are its siblings, so a grant
on the reticulocyte stream covers the reticulocyte % and count only.

### Serum, plasma and whole blood

Chemistry measured in plasma (heparin, EDTA) is stored on the `body-blood-serum-*` item: LOINC codes these
analytes "Serum or Plasma", one observation for both, and the stream is labelled "Serum or plasma". Where LOINC
names one specimen, the item follows the System LOINC gives the analyte (`body-blood-serum-acth` asserts `2141-0`,
"in Plasma"; globulin, TSI and TRAb codes are "in Serum"). **Coagulation** is measured in citrated, platelet-poor
plasma and has its own branch, `body-blood-coagulation` (named for the panel, like `body-blood-cbc`). **Whole
blood** measured by a blood-gas or point-of-care analyser is a different specimen: such a result goes to
`lab-result/coded-v1` under its own code (whole-blood sodium `2947-0`, a home INR `34714-6`, an arterial SaO2
`2708-6`). The printed specimen ("plasma hép.") goes in the event `description`; there is no specimen key
(site-agents#27 asked for `clientData.specimen`; declined, plan 114 Q20).

**History.** These were `fertility-hormone-*` — a key prefix that matched neither the stream
(`body-urine-*`) nor the specimen. They were **renamed** in place. Deprecate-and-twin was *not*
available: the loader (`src/items.js`) rejects two items sharing a `streamId:eventType` pair, and a
renamed twin keeps both. The exception was LH, whose eventType changed with the rename; PdG was renamed in place and
retyped later, in 4.0.0 (both below).

**Renaming an item key does not touch stored data** — events carry `streamId` + `type`, and `forEvent`
resolves on that pair. It breaks *consumer code* that references the key, which is why it is a
coordinated release (see `AGENTS.md` → cross-repo relationships).

## Units

Reported units, not SI-normalised ones: a clinician-facing value stored in an alien scale is worse than
no value. Every analyte stores the number as the lab prints it.

| Concern | Decision |
|---|---|
| **Cell counts** | `concentration/megacount-ml` (10⁶/mL) carries WBC and platelets — × 10⁹/L is × 10⁶/mL, so 3.4–10.8 and 150–400 store as printed. RBC is × 10¹²/L ≡ × 10⁹/mL, which would be 4300–4800 on that unit, so **`concentration/gigacount-ml`** exists for it: 4.3–4.8. The mixed-unit panel *mirrors the report*, which genuinely prints RBC in × 10¹²/L and WBC in × 10⁹/L. The display symbols follow the report too: `megacount-ml` shows `G/L`, `gigacount-ml` shows `T/L`. |
| **Absolute counts in /μL** | US reports print some counts as cells per μL (4500/μL for 4.5 × 10⁹/L). That is not the number `megacount-ml` stores, so **`concentration/count-ul`** (symbol `/μL`) exists for it, as option 2 of the eight `-count` items (nine with the immature granulocytes, 4.90.0); 10⁹/L is option 1, as on WBC; the factor is × 1000, exact. `count-ml` (#/mL) would store 4 500 000. **Per mm³ is per μL** (1 mm³ = 1 μL): French reports print counts per mm³ (6 500/mm³, 250 000/mm³), stored as printed on `count-ul`, whose options read "/μL (/mm³)". Since 4.30.0 the WBC, platelet and RBC items offer it too, as option 2 (site-agents#60): WBC and platelets × 1000 from 10⁹/L, RBC × 10⁶ from 10¹²/L (4 500 000/mm³ is 4.5 × 10¹²/L). **Only a full count goes to `count-ul`:** a scaled count is option 1's number, so 6,5 10³/mm³ (or G/L) stores 6.5 on `megacount-ml`, and 4,50 10⁶/mm³ (or M/mm³, T/L) stores 4.5 on `gigacount-ml`. Keying on "/mm³" alone stores 6.5 per μL, 1000 times too low. |
| **Percentages** | Lab percentages are genuine fractions (HbA1c is the glycated fraction of total hemoglobin; hematocrit the packed-cell fraction), so they store `0..1` on `ratio/proportion` and render via `number.display.multiplier: 100`. The `0..1` bound is enforced, and fractions match Apple HealthKit's `HKUnit.percent()`. FHIR/LOINC export applies the × 100 in the mapper. **The rule: a part of a whole is `ratio/proportion`, 0..1; a ratio to a reference, which can exceed 100 %, is the legacy `ratio/percent`, stored as printed** (plan 114 Q16): Quick % (`body-blood-coagulation-prothrombin-activity`, up to about 130 %), nucleated red cells per 100 white cells and, since 4.90.0, the factor VIII, IX and XI activities. `ratio/percent` has no symbol, so every item on it declares `number.display.suffix` (`[LAB27-PCT-1]`). |
| **ng/mL** | Not a unit here: **1 ng/mL = 1 μg/L**, so ferritin, folate, 25-OH-D, C-peptide, AMH, thyroglobulin, progesterone, prolactin, whole-blood histamine (4.96.0) and total testosterone (its third option) use the legacy `concentration/ug-l` with the identical stored number. Adding `ng-ml` would have split one measurement across two type names. See the no-equivalent-types rule in `AGENTS.md`. Likewise **1 ng/L = 1 pg/mL**: a PTH printed in ng/L stores its number unchanged on `concentration/pg-ml`. |
| **SI units as variations** | An analyte that labs print in two units offers both as `variations.eventType` options, conventional unit first (the unit the item had), SI unit second: `body-blood-serum-glucose-fasting` from the start; since the lab-units release (3.21.0) the lipids, calcium, creatinine, the reproductive, adrenal and thyroid hormones, vitamin D (both forms), B12 and folate (site-agents#20); since 3.30.0 magnesium, total bilirubin, iron, TIBC, zinc, copper, vitamin A, C-peptide, PTH (pmol/L), hemoglobin, albumin, total protein and globulin (g/L), hs-CRP (mg/dL), ceruloplasmin (mg/L) and urea on `body-blood-serum-bun` (below); the items added in 3.32.0
are two-unit from the start, US conventional first (untimed glucose, direct bilirubin, phosphate, haptoglobin, IgG,
IgA, IgM, CRP, MCHC, fibrinogen; plan 114 Q15). The writer picks the option matching the **printed** unit; nothing is converted at write time. One type was added for it, `concentration/pmol-l` (no pryv type exists; it is a decade apart from `nmol-l`, so not an equivalent twin). On a `ug-l` item the option label reads **ng/mL**, how those analytes are printed (selenium and vitamin B6 read **μg/L**, as reports print them; the number is the same); such items no longer carry an item-level `number.display.suffix`, which renderers apply whatever the unit and would put "ng/mL" on a pmol/L value (`[UCNV-VAR-3]`). Since 4.74.0 selenium, vitamin B6, vitamin C, aldosterone, ACTH and red-cell magnesium offer their SI unit second, and homocysteine its mass unit (mg/L) second: its SI unit was the one it had. A third unit is appended after the two, never inserted before them: total testosterone offers ng/dL, nmol/L, then ng/mL; C-peptide ng/mL, nmol/L, then pmol/L; ceruloplasmin mg/dL, mg/L, then g/L; haptoglobin mg/dL, g/L, then mg/L (3.33.0, as importers print it); hemoglobin g/dL, g/L, then mmol/L (4.100.0). |
| **A ratio with a fixed denominator** | INR (`body-blood-coagulation-inr`, 3.33.0) is a `type: number` item on the legacy `ratio/generic` with an authored `ratioRelativeTo: 1` (plan 114 Q8): stored `{ value: 2.5, relativeTo: 1 }`, never a bare number, so a reader takes `content.value` (hds-lib `labNumberOf`). FHIR export: `valueQuantity` with UCUM `{INR}` (the `ratio-quantity` value kind, FHIR-MAPPING.md § Value kinds). Not convertible to the prothrombin time or Quick %, which depend on the reagent. Rules in `AGENTS.md` § ratio/generic. |
| **Urea and urea nitrogen** | `body-blood-serum-bun` stores **urea nitrogen** in mg/dL (BUN, LOINC `3094-0`) and **urea** in mmol/L (option "Urea mmol/L", LOINC `22664-7`): labs that report in SI print urea, not its nitrogen, and one mole of urea carries two nitrogen atoms, so mg/dL → mmol/L is 10 / 28.014 = 0.3570. **Urea printed in mg/dL** (the mass of urea, LOINC `3091-6`, as some European labs print it) is not this item's mg/dL, which would read it 2.14 times too high, and it has no option of its own: the two would share `concentration/mg-dl`. Store it as printed in `lab-result/coded-v1` under `3091-6` with UCUM `mg/dL`; it is never converted into the item. |
| **Hemoglobin in mmol/L (4.100.0)** | `body-blood-cbc-hemoglobin` offers mmol/L as its third unit (option "mmol/L", LOINC `59260-0` "Hemoglobin [Moles/volume] in Blood"), as Dutch and Scandinavian reports print it: stored as printed. It is **not convertible** to g/dL or g/L (`unitConversions.notConvertible`, both pairs): LOINC `59260-0` does not state the basis (monomer, one heme, or tetramer, a fourfold difference) and a report rarely does, so no single factor is safe to publish. |
| **Catalytic concentration in µkat/L** | **Not added** (4.100.0, DM-7): no report seen prints an enzyme in µkat/L. Added as a unit of the item when a real report shows it; until then such a value goes to `lab-result/coded-v1` as printed (§ Not keys). |
| **Store as printed; a power-of-ten rescale only from the item's allow-list (4.100.0, D28)** | A value is stored as printed, in the eventType of its printed unit. The one exception: an **exact power-of-ten rescale into another unit of the same item**, allowed only when the item carries the allow-list `number.rescale: [{ from: <printed UCUM unit>, to: <one of the item's eventTypes>, factor: 10^k }]` (k a non-zero integer). A writer that meets the printed unit `from` on that item stores the printed figure with its decimal point shifted by k places on `to` (`1.15` g/L → `115` mg/dL, done on the printed digits, never a float multiplication: 1.15 × 100 is 114.99999999999999), and keeps the printed value and unit in `clientData.hdsRescaledFrom` (4.101.0, [PROVENANCE.md](PROVENANCE.md#clientdatahdsrescaledfrom--the-printed-value-and-unit-of-a-rescaled-value-41010): `content` wins; a reader checks the key before it shows "printed …"). **Never per unit globally:** the list is the item's, because one UCUM unit means another analyte elsewhere (urea printed in g/L rescaled to mg/dL would land on `body-blood-serum-bun`, urea nitrogen, a different analyte). A ×60 time conversion and drinks → grams never qualify. A unit the item offers is never rescaled (its value goes on its own option). The loader holds it (`checkRescale`, `[RESCALE-*]`), on an item exported as a `quantity` or, since 4.107.0, a `scaled-quantity`: `to` is one of the item's eventTypes; `factor` is exactly 10^k with k ≠ 0 and \|k\| ≤ 9, and it is **the** factor between the two units: `from` and the unit `to` **stores** both read as 10^n of one dimension (the importer's UCUM reading, which reads the metre `m` since 4.107.0) and `factor` is 10^(n_from − n_to); `from` is a UCUM code listed once **by its reading** (4.101.0: `ng/mL` and `ug/L` are one entry) that does not read as a unit the item stores (`g/l` and `mg/mL` read as `g/L`). The unit an option stores is its `fhir.value.units` code on a `quantity`; on a `scaled-quantity` `{ unit, factor }` (stored × factor = rendered) it is the rendered unit's reading shifted by k when factor is 10^k (`cm` × 100 stores `10^0 m`), and an option whose factor is not a power of ten (`[in_i]` × 12 on `length/ft`) has none, so nothing is rescaled into it. So on `body-height` a print in `cm`, its FHIR rendering, is a rescale, and `m` is its own option. Note that `from` here is a UCUM code, unlike `unitConversions`, where `from` is an eventType. **The lists (4.101.0; test `[RESCALE-SCHEMA-3]` pins every entry, so a new one is a reviewed diff), only where a report was seen printing the unit:** hormones (A-9): 17-OH progesterone, androstenedione and total T3 `ng/mL` → ng/dL × 100; cortisol `ng/mL` → µg/dL × 0.1; free T4 and aldosterone `pg/mL` → ng/dL × 0.1; free T3 `pg/dL` → pg/mL × 0.01 (US prints; `ng/dL` waits for a report); free testosterone `ng/dL` → pg/mL × 10 (`pg/dL` waits for a report). French conventional units (A-10 and the same convention): total, HDL and LDL cholesterol, triglycerides (A-10), fasting and untimed glucose (glycémie, the same convention) `g/L` → mg/dL × 100; creatinine, calcium, phosphate, magnesium, vitamin C (A-10), uric acid, total and direct bilirubin (the same convention) `mg/L` → mg/dL × 0.1; zinc and copper `mg/L` → µg/dL × 100 and `ug/L` → µg/dL × 0.1; vitamin A `mg/L` → µg/dL × 100. Outside the lab (4.107.0, DM-3, French practice and the DM-3 seed): body height `cm` → m × 0.01 (`175 cm` → 1.75; a FHIR `175 cm` already lands as 1.75 through the block's factor, with no key: [PROVENANCE.md](PROVENANCE.md#clientdatahdsrescaledfrom--the-printed-value-and-unit-of-a-rescaled-value-41010)); inches are not added (no print seen; US prints are `5' 7"`, a compound), and `[in_i]` × 12 is not a power of ten. **Phosphate takes phosphorus mass only** (a "phosphore" line, P, as the item's mg/dL is): a knowledge base never routes a phosphate-ion mass there. No list on a urea or urea-nitrogen item (`[RESCALE-SCHEMA-4]`). A rescaled value is checked against the item's `number.plausible` after the shift (CONVERSATION.md § R9). |
| **Endocrine reporting units (2.1.0)** | The reproductive/adrenal & thyroid extension added `concentration/ng-dl` (T3/T4, testosterone, androstenedione, 17-OHP, aldosterone), `concentration/nmol-l` (SHBG), `concentration/iu-ml` (TPO & thyroglobulin antibodies), `concentration/u-ml` (CA-125) and `rate/mm-h` (ESR). Each is a genuine scale difference from its nearest existing type (`ng-dl` ≠ `mcg-dl`/`pg-ml`/`ug-l`; `iu-ml` = 1000× `iu-l`; `u-ml` = 1000× `catalytic-activity/u-l`; `nmol-l` ≠ `umol-l`), not an equivalent twin. CA-125 is `concentration/u-ml`, **not** `catalytic-activity/u-ml`: the "U" is an arbitrary immunoassay unit, and `catalytic-activity/*` is reserved for the liver enzymes. |

## Unit conversions

Once an item offers two units, a reader that compares, charts or trends its values, or checks one
against a reference interval printed in the other unit, needs a factor. The factor is **per
analyte** (it comes from the analyte's molar mass), so there is no generic mg/dL ↔ mmol/L, and two
readers with two tables would give two verdicts for one stored value. The model therefore publishes
the factor on the item (site-agents#21). **It is for reading only:** stored values stay as printed,
and a reader that converts for display or comparison never writes the converted number back.

### Where it lives

On the itemDef, next to `variations`, as `unitConversions`. It is a plain JSON field of the item, so a
reader that does not use hds-lib finds it in the published `pack.json` (`pack.items[<itemKey>]`) and in
`items.json` (`items[<itemKey>]`), at `https://model.datasafe.dev/`. Its shape is in the published
item schema (`json-schemas/item.json`, `properties.unitConversions`).

```json
"body-blood-serum-cholesterol-total": {
  "variations": { "eventType": { "options": [
    { "value": "concentration/mg-dl", "label": { "en": "mg/dL" } },
    { "value": "concentration/mmol-l", "label": { "en": "mmol/L" } } ] } },
  "unitConversions": {
    "factors": [
      { "from": "concentration/mg-dl", "to": "concentration/mmol-l", "factor": 0.02586,
        "molarMass": 386.66,
        "source": "Molar mass of cholesterol, C27H46O, 386.66 g/mol (PubChem CID 5997; IUPAC standard atomic weights)" } ]
  }
}
```

### Fields

| Field | Meaning |
|---|---|
| `factors[]` | The pairs a reader may convert between. |
| `factors[].from`, `.to` | **Full eventType ids** of the item (`concentration/mg-dl`), never a unit token or a printed symbol. Both are among the item's `variations.eventType` options. |
| `factors[].factor` | `value in to = value in from × factor`. A finite number above 0, published to 4 significant figures. Multiplicative only. |
| `factors[].molarMass` | Optional. The molar mass (g/mol) the factor derives from, so it can be checked (`[UCNV-FAC-4]`). Absent between two units of one kind (g/dL ↔ g/L), where the factor is the exact ratio of the units (`[UCNV-FAC-8]`). For urea nitrogen it is the nitrogen in one mole of urea, 28.014 g/mol. |
| `factors[].source` | Required. Where the factor comes from, citable. |
| `notConvertible[]` | Pairs whose values must **never** be converted or compared: the two units do not measure on one scale for every assay. |
| `notConvertible[].from`, `.to` | Full eventType ids, as above. Order carries no meaning. |
| `notConvertible[].reason` | Required. Why the pair is not convertible. |

### How a reader finds a factor

Given an event of type `A` on an item and a target type `B` (both eventType ids):

1. `A === B`: no conversion.
2. An entry of `unitConversions.factors` with `from = A, to = B`: multiply by `factor`.
3. An entry with `from = B, to = A`: **divide** by its `factor`. Each pair is published once, in one
   direction; the reverse is never a second entry (the loader refuses one, so the two cannot disagree).
4. An entry of `unitConversions.notConvertible` with the pair in either order: the values are **not
   comparable**. Show each in its own unit; do not trend them on one axis or compare one against an
   interval printed in the other unit.
5. None of the above (or no `unitConversions` at all): **no factor is published yet**. Treat the pair as
   not convertible until the model publishes one; do not substitute your own factor silently.

A pair appears at most once across `factors` and `notConvertible`, so "not comparable" (step 4) and
"not yet published" (step 5) are always distinguishable.

### What stays out, by rule

- **Assay- or calibrator-dependent pairs**: insulin µIU/mL ↔ pmol/L (6.0 and 6.945 are both in use),
  prolactin ng/mL ↔ mIU/L (depends on the international standard), IU-based antibodies. These items
  offer both units, store as printed, and carry the pair in `notConvertible`. No factor ever crosses
  between an IU-based unit and a mass or molar one (`[UCNV-FAC-2]`).
- **Affine relations**: HbA1c % (NGSP) ↔ mmol/mol (IFCC) is `10.929 × (NGSP − 2.152)`, not a factor.
  `body-blood-hba1c` does not offer the IFCC unit.

### Sources

Mass ↔ molar factors derive from the analyte's molar mass, computed from its molecular formula with
IUPAC standard atomic weights and identified by its PubChem CID. Where clinical practice expresses an
analyte as a reference substance, the convention is used and the source says so: triglycerides as
triolein, total 25-OH vitamin D as 25-hydroxyvitamin D3, vitamin B12 as cyanocobalamin, folate as folic
acid, vitamin A as retinol, vitamin B6 as pyridoxal 5'-phosphate (the analyte both LOINC codes name), TIBC as the iron bound. These agree with the usual SI conversion tables to the published
precision. A peptide's molar mass (intact PTH 1-84, C-peptide, ACTH 1-39) is computed from its UniProt sequence with the same atomic
weights, and the source names the accession and chain. A factor between two units of one kind (g/dL ↔ g/L, mg/L ↔
mg/dL, ng/dL ↔ µg/L) is exact by the definition of the units. An item with three units publishes every pair, and the
pairs agree (`[UCNV-VAR-4]`, `[UCNV-FAC-9]`).

AMH offers pmol/L but has **no factor yet**: the usual 7.14 pmol/L per ng/mL is a manufacturers'
convention (from a 140 kDa molar mass), and a citable primary source is still to be recorded.

## Plausible range (`number.plausible`, 4.97.0)

A value a person types or an importer reads can be off by a unit (mmol/L typed as mg/dL), a decimal or a digit. A
reader that wants to catch it needs to know which values are **physiologically possible** at all, per unit. The model
publishes that envelope on the item (site-agents#94), in its `number` block:

```json
"body-blood-serum-cholesterol-total": {
  "number": { "plausible": {
    "concentration/mg-dl":  { "min": 5, "max": 1844, "minSource": "CDC NHANES 2017-2018 …", "maxSource": "El-Koofy NM et al. …" },
    "concentration/mmol-l": { "min": 0.1293, "max": 47.69, "derivedFrom": "concentration/mg-dl" }
  } }
}
```

### What it means

- **Advisory only.** A value outside is *flagged for review*, never refused at write, never dropped, never corrected.
  A reader may pre-select a unit for a value read without one when exactly one envelope contains it, for the person to
  confirm; it never assigns a unit from the envelope (envelopes of two units can overlap). hds-lib:
  `plausibleRange(eventType)`, `isPlausible(value, eventType)`, `plausibleEventTypes(value)`.
- **Not a reference interval** (see "Deliberately absent"). It says nothing about normal, optimal or healthy: the
  maximum is the highest value found in a cited source, often a single case report of an extreme disease.
- **Inclusive**, on the **stored scale**: the number in the event's content, before any `number.display.multiplier`.
- **Population: any age, any assay.** Neonatal and paediatric values must fit, as must every assay's range. The
  minimum is the lowest documented analyser or method limit (an analytical measurement range, a limit of detection or
  quantitation), the lowest one the cited document states; the maximum is the highest value found in a cited source
  (case report or study) when it exceeds the analyser's undiluted range. Every bound is confirmed in its source
  document before it ships.

### How it is built

- **Authored on one anchor eventType**, the unit the sources document, with **one citable source per bound**
  (`minSource`, `maxSource`: an NHANES manual, an FDA 510(k), a DOI or PMID). If the two bounds were documented in two
  units, the item is authored on one and the choice is noted in the definitions (cortisol, androstenedione below).
- **Every other eventType of the item is derived** by the loader through a **direct** `unitConversions` factor (either
  direction: × factor from `from` to `to`, ÷ factor back; never a chain of two factors), rounded **outward** to 4
  significant figures (the minimum down, the maximum up, so a derived envelope never excludes a value the authored one
  admits), and carries `derivedFrom`, the anchor's eventType. A derived entry has no sources: its sources are the
  anchor's plus the factor's. An authored `derivedFrom` is refused.
- **Hand-authored only for a pair with no factor** (a `notConvertible` pair, or one with no factor yet), with its own
  sources. Two authored eventTypes with a factor between them are refused.
- **Loader checks:** min < max; both bounds inside the eventType's schema bounds (`minimum` / `maximum`) and inside the
  item's `min` / `max` when present; every eventType the item offers covered, or none; both sources on every authored
  entry. Tests: `tests/plausibleRange.test.js` (`[PLAUS-*]`).

The derived bounds are the factor's arithmetic, not a second source: a lab that prints the same extreme sample in the
other unit, rounded to fewer figures, can land one rounding step outside (El-Koofy's 1844 mg/dL is printed 47.7 mmol/L;
the derived mmol/L maximum is 47.69). That is the advisory flag doing its job on a once-in-the-literature value.

### The analytes (ten in 4.97.0, 17-OH progesterone in 4.98.0, DHEA-S and free T4 in 4.99.0, thirteen rescaled items in 4.105.0, body height in 4.107.0)

Twenty-six analytes on twenty-seven items, and body height (4.107.0: not a lab value, but every item with a
`number.rescale` list carries an envelope, and the rules are these). Each bound was checked against its source: the value and unit in the
document, except the free T4 maximum, quoted from the full text by PRH on site-agents#94 (full text not readable by us;
cross-checked against Ito 2020). For 4.105.0, "abstract" in the table means the value was read in the abstract only.

| Item | Anchor | Min | Source of the min | Max | Source of the max | Derived |
|---|---|---|---|---|---|---|
| `body-blood-serum-cholesterol-total` | mg/dL | 5 | NHANES 2017-2018, Total Cholesterol, Cobas c501: AMR 5-800 mg/dL | 1844 | El-Koofy NM et al., Lipids Health Dis 2021, doi:10.1186/s12944-021-01464-2 (neonatal LPL deficiency) | mmol/L 0.1293 – 47.69 |
| `body-blood-serum-cholesterol-hdl` | mg/dL | 3 | NHANES 2017-2018, HDL-Cholesterol, Cobas 6000: clinically reportable range 3-200 mg/dL | 208 | Calabresi L et al., Atherosclerosis 2009, doi:10.1016/j.atherosclerosis.2009.01.006 (homozygous CETP deficiency) | mmol/L 0.07758 – 5.379 |
| `body-blood-serum-cholesterol-ldl` | mg/dL | 3.87 | FDA 510(k) K143691, Roche LDLC3: measuring range 3.87-549 mg/dL | 1005 | Alkhairy A et al., JACC Case Rep 2025, doi:10.1016/j.jaccas.2025.104648 (untreated LDLR-null HoFH) | mmol/L 0.1 – 25.99 |
| `body-blood-serum-triglycerides` | mg/dL | 9 | NHANES 2017-2018, Triglycerides, Cobas c501: AMR 9-885 mg/dL | 33727 | El-Koofy NM et al. 2021 (above) | mmol/L 0.1016 – 380.8 |
| `body-blood-serum-glucose-fasting`, `body-blood-serum-glucose-random` | mg/dL | 2 | NHANES 2017-2018, Glucose, Cobas c501: AMR 2-750 mg/dL | 2375 | Iyer K et al., AACE Endocrinol Diabetes 2026, doi:10.1016/j.aed.2025.11.013, PMID 41938303 (HHS, survived) | mmol/L 0.111 – 131.9 |
| `body-blood-serum-creatinine` | mg/dL | 0.10 | NHANES 2017-2018, Creatinine, Cobas c501, enzymatic: AMR 0.10-30.51 mg/dL | 73.8 | Persaud C et al., Case Rep Nephrol 2021, doi:10.1155/2021/6048919 | μmol/L 8.84 – 6524 |
| `body-blood-serum-cortisol` | nmol/L | 0.5 | FDA 510(k) K152227 (Roche Elecsys Cortisol II), predicate Elecsys Cortisol (K070788): measuring range 0.5-1750 nmol/L, LoD <0.500 nmol/L | 6275.9 | Lv Z et al., BMC Endocr Disord 2026, doi:10.1186/s12902-026-02374-z (227.5 µg/dL [6275.9 nmol/L], 08:00, ectopic ACTH) | μg/dL 0.01812 – 227.5 |
| `body-blood-serum-testosterone-total` | ng/dL | 0.57 | CDC Method 1036 (NHANES 2017-2018 steroid panel), Table 12: LOD 0.57 ng/dL | 3606.4 | de Carvalho Vilarinho M et al., Cureus 2025, doi:10.7759/cureus.93589, PMID 41179083 (testosterone cypionate; assay not stated) | nmol/L 0.01976 – 125.1; ng/mL 0.0057 – 36.07 |
| `body-blood-serum-androstenedione` | ng/dL | 0.82 | CDC Method 1036, Table 12: LOD 0.82 ng/dL | 3110 | Ferreira F et al., J Med Case Rep 2013, doi:10.1186/1752-1947-7-39 (31.1 ng/mL after cosyntropin) | nmol/L 0.02862 – 108.6 |
| `body-blood-serum-total-t3` | ng/dL | 10 | NHANES 2011-2012, Total T3, Beckman Access 2: analytical range from 10 ng/dL | 14982.6 | He ZH et al., Drugs Context 2020, doi:10.7573/dic.2019-8-4 (liothyronine overdose, Table 1, case 1) | nmol/L 0.1536 – 230.2 |
| `body-blood-serum-17-oh-progesterone` (4.98.0) | nmol/L | 0.012 | CDC Method 1036, Table 12: LOD 0.012 nmol/L (0.41 ng/dL) | 4406 | O'Sullivan J et al., Arch Dis Child 2007, doi:10.1136/adc.2006.112029, PMID 17449515 (Table 1, patient 22: boy aged 13 days, salt-wasting CAH, at presentation) | ng/dL 0.3965 – 145700 |
| `body-blood-serum-dhea-s` (4.99.0) | μg/dL | 0.22 | CDC Method 1036, Table 12: LOD 0.22 µg/dL | 4060 | Babaya N et al., J Endocr Soc 2021, doi:10.1210/jendso/bvab143, PMID 34514280, PMC8423427 (Table 1, plasma or serum: oncocytic adrenocortical carcinoma) | μmol/L 0.00597 – 110.2 |
| `body-blood-serum-free-t4` (4.99.0) | ng/dL | 0.04 | FDA 510(k) K181233 (Roche Elecsys FT4 III), 510(k) Summary, Table 1 (candidate device): LoD 0.04 ng/dL (0.5 pmol/L) | 14.42 | Jung Y et al., Korean J Med 2015, doi:10.3904/kjm.2015.88.3.313 (PDF p. 2, hospital day 4, massive levothyroxine intoxication; value as quoted by PRH, site-agents#94) | pmol/L 0.5148 – 185.6 |
| `body-blood-serum-calcium` (4.105.0) | mg/dL | 0.8 | NHANES 2017-2018, Total Calcium, Cobas c501: LoD 0.8 mg/dL, AMR 0.8-20.0 mg/dL | 32.3 | Sim MT, Stevenson FT, J Med Toxicol 2008, doi:10.1007/BF03160947, PMID 18338308 (abstract: calcium chloride infusion, fatal) | mmol/L 0.1996 – 8.059 |
| `body-blood-serum-phosphate` (4.105.0) | mg/dL | 0.3 | NHANES 2017-2018, Phosphorus, Cobas c501: LoD 0.3 mg/dL, AMR 0.3-20 mg/dL | 74.7 | Helikson MA et al., J Pediatr Surg 1997, doi:10.1016/S0022-3468(97)90692-8, PMID 9269980 (abstract: phosphate enemas, 3-year-old) | mmol/L 0.09687 – 24.13 |
| `body-blood-serum-magnesium` (4.105.0) | mmol/L | 0.008228 | FDA 510(k) K162399 (Siemens Atellica CH Mg): serum LoD 0.02 mg/dL, authored × 0.4114 | 22.5 | Ali A et al., Pediatrics 2003, doi:10.1542/peds.112.1.e70, PMID 12837909 (abstract: 45 mEq/L, parenteral nutrition error, preterm neonate) | mg/dL 0.02 – 54.7 |
| `body-blood-serum-zinc` (4.105.0) | μg/dL | 2.9 | NHANES 2011-2012 data documentation CUSEZN_G (ICP-DRC-MS): LLOD 2.9 µg/dL | 4184 | Brocks A et al., Br Med J 1977, doi:10.1136/bmj.1.6073.1390, PMID 405076, PMC1606903 (640 µmol/l, IV zinc sulphate in parenteral nutrition, fatal) | μmol/L 0.4437 – 640.2 |
| `body-blood-serum-copper` (4.105.0) | μg/dL | 2.5 | NHANES 2011-2012 data documentation CUSEZN_G (ICP-DRC-MS): LLOD 2.5 µg/dL | 874 | Carvalho JA et al., Eur J Case Rep Intern Med 2021, doi:10.12890/2021_002785, PMC8523376 (Table 1: copper sulphate ingestion) | μmol/L 0.3935 – 137.6 |
| `body-blood-serum-vitamin-a` (4.105.0) | μg/dL | 1 | NHANES 2005-2006, Vitamins A, E and Carotenoids, isocratic HPLC: retinol linear from 1 µg/dL | 435 | Sammartano A et al., Acta Biomed 2023, doi:10.23750/abm.v94i3.14041, PMC10308465 (Table 1: serum retinol, supplement overdose) | μmol/L 0.03491 – 15.19 |
| `body-blood-serum-vitamin-c` (4.105.0) | μmol/L | 1.7034 | NHANES 2017-2018, Vitamin C, method 4031.01 (UPLC-ECD): LoD 0.03 mg/dL, authored × 56.78 | 78000 | Stephenson CM et al., Cancer Chemother Pharmacol 2013, doi:10.1007/s00280-013-2179-9, PMC3691494 (Table 3: 78 mM, high-dose IV ascorbate) | mg/dL 0.03 – 1374 |
| `body-blood-serum-uric-acid` (4.105.0) | mg/dL | 0.2 | NHANES 2017-2018, Uric Acid, Cobas c501: LoD 0.2 mg/dL, AMR 0.2-25.0 mg/dL | 55.2 | Kim SH et al., Child Kidney Dis 2017, doi:10.3339/jkspn.2017.21.1.31 (case text: spontaneous tumour lysis, 6-year-old) | μmol/L 11.89 – 3284 |
| `body-blood-serum-bilirubin-total` (4.105.0) | mg/dL | 0.1 | NHANES 2017-2018, Total Bilirubin, Cobas c501: LoD 0.1 mg/dL, AMR 0.1-35.1 mg/dL | 89 | Peralta-Zagal JA, Hernández-Estrada M, Bol Med Hosp Infant Mex 1990, PMID 2337461 (abstract: 89 mg%, spherocytosis with choledocholithiasis, 10-year-old; no DOI) | μmol/L 1.71 – 1522 |
| `body-blood-serum-bilirubin-direct` (4.105.0) | mg/dL | 0.01 | FDA 510(k) K080435 (Olympus Direct Bilirubin, AU analyzers): lowest detectable limit 0.01 mg/dL (AU2700; mean + 3 SD of an analyte-free sample) | 62.49 | Garegrat R et al., BMJ Case Rep 2021, doi:10.1136/bcr-2021-243991, PMC8442038 (serum, immune haemolysis with cholestasis, neonate) | μmol/L 0.171 – 1069 |
| `body-blood-serum-free-t3` (4.105.0) | pmol/L | 0.4 | FDA 510(k) K963127 (Boehringer Mannheim Elecsys FT3): lower detection limit 0.40 pmol/l (0.26 pg/ml) | 330 | Khan W et al., Clin Mass Spectrom 2018, doi:10.1016/j.clinms.2018.11.003, PMC8620522 (Table 2: ≃330 pmol/L by dilution, liothyronine error) | pg/mL 0.2604 – 214.9 |
| `body-blood-serum-testosterone-free` (4.105.0) | pg/mL | 0.0519 | FDA 510(k) K181017 (Monobind Free Testosterone ELISA): LoD 0.0519 pg/mL | 810.5 | Adhikari G et al., Clin Case Rep 2022, doi:10.1002/ccr3.5976, PMC9194462 (Table 1: testosterone cypionate misuse; method not stated) | pmol/L 0.1799 – 2811 |
| `body-blood-serum-aldosterone` (4.105.0) | ng/dL | 0.5 | Lin W et al., J Clin Lab Anal 2021, doi:10.1002/jcla.24029, PMC8605128 (UPLC-MS/MS, plasma: LoD 5 pg/mL, authored ÷ 10) | 901 | Okubo Y et al., Endocr J 2016, doi:10.1507/endocrj.EJ15-0398, PMID 26549209 (Table 1, on admission, peripheral: aldosterone-producing adenoma) | pmol/L 13.87 – 25000 |
| `body-height` (4.107.0) | m | 0.22 | Shitara Y et al., Front Pediatr 2021, doi:10.3389/fped.2021.758683, PMC8685408 (Table 1, case 2: birth length 22 cm, 293 g at 23 4/7 weeks, living) | 2.72034 | Guinness World Records, Tallest man ever: Robert Pershing Wadlow, 2.72 m (8 ft 11.1 in), last measured 27 June 1940; authored as 107.1 in × 0.0254 m, exact | ft 0.7217 – 8.925 |

The full citation strings, with URLs, are in the definitions (`definitions/items/body.yaml`). Two choices of anchor:
**cortisol** is authored on nmol/L, where both bounds are documented (the lowest assay limit the 510(k) states, from
its predicate column, since Elecsys Cortisol II itself states LoD 1.5 and LoQ 3.0 nmol/L; and the case report prints
the maximum in both units); **androstenedione**'s maximum was printed in ng/mL, a unit the item does not offer, and is
authored as 3110 ng/dL (× 100, exact). **Testosterone**'s maximum is the individual value as printed, 3606.4 ng/dL,
not the rounded 3606. Glucose is authored on both serum items, fasting and untimed, with the same sources (they
document serum glucose whatever the fasting state); capillary glucose has none. **17-OH progesterone** (4.98.0) is
authored on nmol/L, where both bounds are printed (the CDC table gives the LOD in nmol/L with ng/dL beside it; the
case series prints only nmol/L). Its maximum is a neonate's, so the envelope holds at any age, where the adult case
deferred in 4.97.0 (20,400 ng/dL, Ferreira 2013) did not. **Specimen caveat:** the series does not say the specimen
or the assay. The value may be from a neonatal blood spot or a plasma immunoassay, which reads higher than LC-MS/MS
in neonates, rather than serum. The bound is still the highest 17-OHP value found in a cited source, and the
envelope is advisory.

**DHEA-S** is authored on μg/dL, where both bounds are printed. Its maximum, 4060 µg/dL, replaces the 1007 µg/dL
first offered (Endocrine Abstracts 2022;85:P51, never read at value level); the table heads "plasma or serum" without
saying which, and states no assay. **Free T4** is authored on ng/dL, where the case report prints the maximum. The
K181233 510(k) Summary, Table 1 (candidate device), states for Elecsys FT4 III LoB 0.02 ng/dL (0.3 pmol/L), LoD 0.04
ng/dL (0.5 pmol/L) and LoQ 0.101 ng/dL (1.3 pmol/L); the minimum is the lowest detection limit stated (the LoD; the
LoB is a blank statistic, not a detectable concentration), not the LoQ, as for cortisol. The FDA decision summary for
the same number prints LoD 0.05 ng/dL (highest of 3 lots); the lower stated LoD, the Summary's 0.04 ng/dL, is taken.
The maximum, quoted by PRH (we could not read the full text), is an immunoassay value above the usual measuring range,
dilution not stated; an ultrafiltration LC-MS/MS value in another massive overdose, 160.0 pmol/L (≈ 12.43 ng/dL, Ito Y
et al., Thyroid Res 2020;13:4, PMC7193347), sits inside the envelope. The two minima were set when the maxima were
deferred (4.97.0); PRH confirmed both on site-agents#94 with the maxima quoted from the full texts. Rounding note: the
Summary prints the LoD as 0.04 ng/dL (0.5 pmol/L), each rounded; the derived pmol/L minimum is 0.5148, so a value
stored as exactly 0.5 pmol/L is flagged. Such a value is below the assay's measuring range (from 1.3 pmol/L). A free
T4 in ng/dL mislabelled as pmol/L (0.8–1.8) sits inside the pmol/L envelope, so that direction of unit error is not
caught.

**The thirteen rescaled items (4.105.0)** are the items 4.101.0 gave a `number.rescale` list without an envelope, built
by the same rules. Two anchor choices: **magnesium** is authored on mmol/L, where the maximum is stated (printed 45
mEq/L, 22.5 mmol/L since Mg²⁺ is divalent, as the Jahnen-Dechent 2012 review prints it), and **vitamin C** on μmol/L
(printed 78 mM); their minima, printed in mg/dL, are authored as the exact product with the item's factor (0.02 ×
0.4114, 0.03 × 56.78), so mg/dL derives back to the printed figure; **aldosterone**'s LC-MS/MS minimum, printed 5
pg/mL, is authored as 0.5 ng/dL (÷ 10, exact). Two minima chosen low on purpose: **direct bilirubin** takes the lowest
detectable limit an FDA summary states (0.01 mg/dL, mean + 3 SD of an analyte-free sample), so a value printed "1
µmol/L" stays inside (the derived minimum is 0.171 µmol/L); **aldosterone** takes an LC-MS/MS limit, not an
immunoassay's (K130321's LoD, 1.45 ng/dL, is a cross-check), since suppressed values are common. Caveats recorded in
the definitions: the calcium, zinc and magnesium maxima are iatrogenic (an infusion or a parenteral-nutrition error);
the calcium, phosphate, magnesium and total bilirubin maxima are read in the abstract only (the calcium and magnesium
full texts could not be read; for magnesium, which of two infants had 45 mEq/L is not confirmed); free T3's ≃330
pmol/L is an estimate by dilution (the undiluted assay read >30); free testosterone's method is not stated, and its
minimum is a direct analog immunoassay's; the zinc and copper minima are printed in the NHANES data documentation, not
in the method's manual. Calcium's own SI print, 8.07 mmol/L, falls just outside the derived 8.059, as El-Koofy's
above. Next highest values found, inside: calcium 7.6 mmol/L (endogenous, Keeling 1987), total bilirubin 75.7 mg/dL
(Place 2007; the "273 mg/dL" of sickle-cell cholestasis reviews has no traceable primary report), magnesium 41.2
mg/dL (Tofil 2005), free testosterone 423 pg/mL by equilibrium dialysis (Bhasin 2005), aldosterone 623.5 ng/dL by
LC-MS/MS in Okubo's own patient.

**Body height (4.107.0)** is authored on m, with a direct factor to ft (`unitConversions`, 1 ft = 0.3048 m, exact),
so the ft envelope derives. The minimum is the shortest measured birth length found in a cited source, a survivor's;
no shorter liveborn length was found (the most premature survivor reported, at 21 4/7 weeks, measured 26 cm: Ahmad
KA et al., Pediatrics 2017, doi:10.1542/peds.2017-0103). The
maximum is the tallest human measured, as a record-keeper documents it (no peer-reviewed report of the measurement
was found); Wadlow was measured in inches, so the bound is his 8 ft 11.1 in converted exactly (2.72034 m), and both
prints of it, 2.72 m and 8.925 ft, stay inside. An adult's height is far inside on either side, so the envelope
catches a unit error, not an unusual height; hds-forms-js warns on a narrower range at entry (0.25 – 2.6 m, adult
1.2 – 2.6 m), its own table.

**What an envelope does against a rescale misread** (CONVERSATION.md § A value rescaled by its item). The envelope is
the physiologically possible range, so it catches a ×10 or ×100 misread only where the misread leaves that range; it
is never narrowed to catch one. Two misreads per entry: *unshifted*, the figure printed in `from` stored without the
rescale; *shifted*, a figure printed in the item's unit read as `from` and rescaled. For a typical value
(`[PLAUS-RESCALE-3]` pins each case):

| Item, entry | Unshifted | Shifted |
|---|---|---|
| calcium `mg/L` × 0.1 | caught (95 mg/L as 95 mg/dL) | not caught (9.5 → 0.95) |
| zinc `mg/L` × 100, copper `mg/L` × 100, vitamin A `mg/L` × 100 | caught | caught |
| free T3 `pg/dL` × 0.01 | caught above 214.9 pg/dL printed | caught |
| copper `ug/L` × 0.1 | caught above 874 ug/L printed | not caught |
| uric acid `mg/L` × 0.1 | caught above 55.2 mg/L printed | not caught |
| total bilirubin `mg/L` × 0.1 | not caught | caught below 1.0 mg/dL printed (0.8 → 0.08) |
| free testosterone `ng/dL` × 10 | not caught (a woman's and a man's values both inside) | caught above 81.05 pg/mL printed |
| aldosterone `pg/mL` × 0.1 | caught above 901 pg/mL printed (primary aldosteronism only) | not caught (15 → 1.5) |
| phosphate, magnesium, vitamin C, direct bilirubin `mg/L` × 0.1; zinc `ug/L` × 0.1 | not caught | not caught (direct bilirubin: only below 0.1 mg/dL printed) |
| body height `cm` × 0.01 (4.107.0, `[PLAUS-ITEMS-10]`) | caught (175 cm as 175 m) | caught (1.75 m → 0.0175 m) |

Where neither misread is caught, the rescale is guarded by the unit check and by her eye only.

### Not covered (yet)

- **Reverse T3: out.** The only maximum offered was the highest value of an 89-patient series, not an envelope.
- Every other item: no envelope until one is authored with sources. An item with none publishes no `plausible`, and a
  reader treats every value as unchecked, not as plausible.

## The printed reference range, flag and interpretation of one result

The model holds no reference range per analyte (see "Deliberately absent"), but a lab report prints one next
to each value, often with a flag (`H`, `L`, `*`). That printed range belongs to **the result**, not to the
analyte: it is the lab's, for its assay and for this patient. A reader needs it to display the result as the
report did, and FHIR export needs it for `Observation.referenceRange` and `Observation.interpretation`
(site-agents#29). It is carried per event, in `clientData`:

```json
{
  "streamIds": ["body-blood-serum-ferritin"],
  "type": "concentration/ug-l",
  "content": 412,
  "clientData": {
    "hdsRefRange": { "lowerLimit": 30, "upperLimit": 400, "text": "30 - 400 ng/mL" },
    "hdsFlag": "H",
    "hdsInterpretation": "H"
  }
}
```

| Key | Type | Meaning |
|---|---|---|
| `hdsRefRange.lowerLimit` | number, optional | Lower limit as printed, **on the stored scale of the value** (see the rules). |
| `hdsRefRange.upperLimit` | number, optional | Upper limit as printed, on the stored scale of the value. |
| `hdsRefRange.text` | string, optional | The range exactly as printed (`"30 - 400 ng/mL"`, `"< 5.0"`, `"36 - 46 %"`, `"negative"`). |
| `hdsFlag` | string, optional | The flag exactly as printed (`H`, `L`, `*`, `+`, `↑`). |
| `hdsInterpretation` | `H`, `L`, `N`, `A`, `HH`, `LL`, optional | The printed flag, normalised to HL7 v3 ObservationInterpretation: high, low, normal, abnormal, critically high, critically low. |

`hdsRefRange` carries at least one of its three fields. The limit names are the item-level
`referenceRange`'s (`lowerLimit`, `upperLimit`); `source` and `population` stay item-level only, since a
printed range is the lab's by definition.

**Rules.**

- **Limits are on the stored scale of the value.** The event's eventType is its unit, and the limits share it,
  so there is no `units` key that could contradict it. On a `ratio/proportion` item the value is stored as a
  fraction (Units, above), and so are the limits: a printed `36 - 46 %` is `lowerLimit: 0.36`,
  `upperLimit: 0.46`, exactly as the value 41 % is stored as `0.41`; `text` keeps the printed form. A range
  printed in another unit than the value (rare) is kept as `text` only, without limits: nothing is converted
  between units at write time. **One exception, the item's rescale (4.101.0):** on a value rescaled by its item's
  `number.rescale` (§ Units), the limits are shifted by the same power of ten, **on their printed digits, never by a
  float product**, so they stay on the stored scale (`1,50 - 2,00` g/L on a cholesterol stored in mg/dL is
  `lowerLimit: 150`, `upperLimit: 200`), and `text` stays exactly as printed. A range printed in a third unit stays
  `text` only. The printed value and unit are in `clientData.hdsRescaledFrom`
  ([PROVENANCE.md](PROVENANCE.md#clientdatahdsrescaledfrom--the-printed-value-and-unit-of-a-rescaled-value-41010)).
- **A one-sided range** has one limit (`"< 5.0"` is `upperLimit: 5`). A qualitative range (`"negative"`)
  is `text` only.
- **`hdsInterpretation` is the lab's verdict, never the importer's.** Write it only by normalising a flag
  the lab printed (or an explicit "normal" the lab printed). Do not compute it from the value and the
  range: the lab may judge against limits it did not print (age, sex, cycle phase), a censored value
  (site-agents#22) does not compare simply, and a stored code looks like the lab's own statement. **No flag
  printed means no `hdsInterpretation`, not `N`.** A reader that wants a verdict where the lab gave none
  compares the value with `hdsRefRange` at read time and labels the result as its own.
- **Mapping a printed flag:** `H`, `↑` → `H`; `L`, `↓` → `L`; `HH`, `!!` (or "critical" high) → `HH`; `LL` (or
  "critical" low) → `LL`; `*`, `!` (abnormal, no direction) → `A`; a printed "normal" → `N`, which may then come
  without `hdsFlag`. A flag that maps to no code, or whose meaning is ambiguous (`+` means "high" on some reports and
  "positive" on others), is kept in `hdsFlag` alone.
- **An unknown `hdsInterpretation` value is read as absent**, so the list can grow by addition (qualitative codes
  such as `POS` / `NEG` when qualitative results are modelled).
- **Readers prefer the printed range** to the item-level `referenceRange` when an event carries one: the
  item-level range is a population reference (WHO 2021 for semen analysis), the printed one is the lab's for
  this result.
- These keys apply to any lab result, whichever the domain (`body-blood-*`, `body-urine-*`,
  `body-semen-*`).

**Cross-system.**

| HDS | HL7 FHIR R4 / R5 |
|---|---|
| `hdsRefRange.lowerLimit`, `.upperLimit` | `Observation.referenceRange.low`, `.high` (a `Quantity` in the value's unit) |
| `hdsRefRange.text` | `Observation.referenceRange.text` |
| `hdsInterpretation` | `Observation.interpretation`, system `http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation` |
| `hdsFlag` | `Observation.interpretation.text` |

### Not keys: the printed value, the printed unit and a conversion

site-agents#29 also asked for `printedValue`, `printedUnit` and `conversion`, for when the importer had to
convert a value to fit the item. These are **not defined**, because a stored value is never converted
(Units, above): the event's content is the printed figure and its eventType is the printed unit, so each of
the three would duplicate the event or record a conversion that must not happen. The one exception, an exact
power-of-ten rescale an item allows in `number.rescale` (4.100.0, § Units), keeps the printed value and unit in
`clientData.hdsRescaledFrom` (4.101.0, [PROVENANCE.md](PROVENANCE.md#clientdatahdsrescaledfrom--the-printed-value-and-unit-of-a-rescaled-value-41010)),
on that value only: it is not a `printedValue` for every value, it holds no factor, and `content` wins over it. A
unit neither the item offers nor its list names still follows the two steps below.

What covers the need, when the lab printed a unit the item does not offer:

1. **Ask for the unit as a variation of the item** (an issue on site-agents). Adding a unit is additive and
   is released quickly (#20 and #27 are the precedent); the value is then stored as printed on the item.
2. **Meanwhile, store it as printed in `lab-result/coded-v1`** (site-agents#28), with its UCUM unit, and move it
   to the item once the variation ships (§ Moving a result to its item). Nothing on the report is lost and nothing
   is converted.

## A censored value: `hdsComparator`

A lab prints some results as a limit rather than a figure: `< 1.5` (below what the assay measures), `> 2000` (above
its range). The marker was tested and the result is real, but the figure is a bound (site-agents#22). The event
stores the limit as `content`, in the eventType of the printed unit as always, and says that it is a limit in
`clientData.hdsComparator`:

```json
{
  "streamIds": ["body-blood-serum-ferritin"],
  "type": "concentration/ug-l",
  "content": 1.5,
  "description": "< 1.5 ng/mL",
  "clientData": { "hdsComparator": "<" }
}
```

| Key | Values | Meaning |
|---|---|---|
| `hdsComparator` | `<`, `<=`, `>`, `>=` | `content` is a limit: the true value is below / at most / above / at least it. Absent: the value is exact. |

**Every reader of a numeric lab event must check it before using the value as exact.** A reader that ignores it
reads `< 1.5` as an exact 1.5, in a chart, a trend, an average or a FHIR export: the value is silently wrong.

- **Display:** the comparator before the value (`< 1.5 ng/mL`); hds-lib `eventToShortText` does it (2.28.0).
- **Charts and statistics:** a censored value is never plotted or averaged as exact. Mark it (an open marker at the
  limit) or leave it out, and say which (hds-lib `isExactLabValue`).
- **An unknown value** of `hdsComparator` means the value is not exact either.
- **Unit conversion** (§ Unit conversions) applies to the limit with the same factor; the comparator is kept.
- **A rescaled limit** (4.101.0, the item's `number.rescale`, § Units): `content` holds the limit shifted on its
  printed digits, `clientData.hdsRescaledFrom.value` the limit as printed; the comparator is kept (a positive factor
  keeps the order) and `description` keeps the printed result (`< 5 mg/L` on a creatinine stored as `0.5` mg/dL).
- **Writers** also put the printed result in the event `description` (`< 1.5 ng/mL`), so a reader that knows no HDS
  key still shows that the figure is not exact.
- **A limit with no figure** (`< LOQ`, "below detection limit") is not a numeric event: it is a `valueText` in
  `lab-result/coded-v1`, even for an analyte an item owns (§ Results with no item of their own, the second exception).
- **`hdsInterpretation` is unaffected:** it stays the lab's printed flag; a censored value is never compared with the
  range by the importer.
- On `lab-result/coded-v1` the comparator is content (`comparator`, validated); `clientData.hdsComparator` is not
  written there and is ignored if present.
- FHIR: `Observation.valueQuantity.comparator`, same four codes (hds-lib `labValueToFhir`).

## Results with no item of their own: `lab-result/coded-v1`

After the common analytes, records carry a long tail: drug levels, viral loads, blood gases, serologies,
electrophoresis fractions, cerebrospinal-fluid chemistry. One item per analyte would explode the stream tree and the
consent screen, so these results are coded **in content**, like `condition/coded-v1` (site-agents#28), in one stream
per specimen: `body-blood-coded`, `body-urine-coded`, `body-csf-coded` and, since 4.91.0, `body-semen-coded`,
`body-stool-coded` and `body-other-coded` (a specimen with no branch of its own: bronchoalveolar lavage, pleural,
peritoneal or synovial fluid, tissue). Since 4.91.0 three themes have streams of their own beside the specimen's
(§ Which coded stream): infection tests (every specimen), drug levels (blood, urine and other samples) and immunity (blood).

```json
{
  "streamIds": ["body-blood-infection-coded"],
  "type": "lab-result/coded-v1",
  "content": {
    "analyte": {
      "label": { "en": "HIV-1 RNA (viral load)" },
      "codes": [{ "system": "http://loinc.org", "code": "20447-9",
                  "display": "HIV 1 RNA [#/volume] (viral load) in Serum or Plasma by NAA with probe detection" }]
    },
    "value": 20, "comparator": "<", "unit": "{copies}/mL", "unitText": "copies/mL"
  },
  "clientData": { "hdsRefRange": { "text": "< 20 copies/mL" } }
}
```

| Field | Meaning |
|---|---|
| `analyte.label` | The test name, by language: a BCP 47 language tag in canonical case, language[-Script][-REGION] (`en` required, `fr`, `es`, `it`, `pt-BR`, `de`, `zh-Hant`, `es-419`, …); `en`, `fr`, `es` only in packs before this change. |
| `analyte.codes[]` | FHIR Codings `{ system, code, display?, version?, hdsId? }`; `system` is a canonical URI. A LOINC code (`http://loinc.org`) whenever one fits, verified as in § Codes; otherwise the lab's or the writer's own code system: a URL it controls, else a fixed `urn:uuid:` (or the lab's `urn:oid:…`), the same value on every event. `hdsId` only when a datasource provides the test (none does yet; a datasource that does emits URI systems). |
| `value` | The figure as printed. Requires `unit`. |
| `unit` | The **UCUM code** of the printed unit: case-sensitive, printable ASCII (`umol/L`, not `µmol/L`; `10*9/L`; `{copies}/mL`; `1` when unitless). |
| `unitText` | Optional: the unit exactly as printed (`µmol/l`, `mUI/mL`), for display. Readers show it when present, else a readable form of `unit` (hds-lib `labUnitText`). |
| `comparator` | `<`, `<=`, `>`, `>=`: `value` is a limit (§ A censored value). |
| `valueText` | The result exactly as printed when it is not only a number (`negative`, `détecté`, `1:160`, `< LOQ`). |
| `valueCodes[]` | Optional, with `valueText`: the qualitative result as FHIR Codings, a SNOMED CT qualifier value (positive, negative, detected, not detected, …: the curated table of § Qualitative results, 4.50.0) and the lab's own result code when it printed one. |
| `notes` | The comment printed with the result (`haemolysed sample`). |

At least one of `value` and `valueText`. Both together are a semi-quantitative result (an index `3.2` read as
`positive`), or a figure whose printed form a number loses (`0.10`: a JSON number drops the trailing zero, so a
writer that needs the printed digits keeps them in `valueText`). Every object is closed (`additionalProperties:
false`): a misspelt `comparitor` fails validation instead of silently dropping its meaning.

**Rules.**

- **Never an analyte an item owns.** A result whose analyte and specimen have an item goes to the item, in its printed
  unit's variation. An item owns the LOINC codes in its `references.loinc`, one owner per code (`[LABC-LOINC-1]`). A
  whole-blood sodium (`2947-0`, a blood-gas analyser) is not the serum sodium item's analyte: the specimen is part of
  the analyte (§ Specimen is explicit in the item key). Two exceptions:
  - **The interim** of § Not keys: the item lacks the printed unit; the result moves to the item once the variation
    ships.
  - **A result with no figure** (4.103.0): `valueText` without `value` on a quantitative assay (`< LOQ`,
    `indétectable`, `non dosable`). An item event has no place for printed text, so it stays coded for good (§ Moving
    a result to its item), unless the item is opt-in (kept aside, next rule). It is coded with the item's code for the property the printed unit states (the unit of the
    printed reference range counts as the printed unit). An item that stores one code takes that code, unit printed
    or not. When the item stores two or more property codes and the report prints no unit, it is coded with the HDS
    item coding instead (`https://hds.ngo/fhir/CodeSystem/item`, the item key; from 4.103.0 the key of an item that
    stores two or more property codes is never renamed, since stored results may carry it), never with one of the
    property codes, which would assert a property the result does not state. A LOINC code that fits is never doubled
    by the item coding.

  Both go to the specimen's residual coded stream (an opt-in item's are kept aside instead: next rule), never a
  theme stream (an owned code is in no theme list,
  `[LAB54-TBL-1]`). A qualitative assay has its own LOINC code, which no item owns: it is a coded result like any
  other, not this exception, unless an opt-in item guards its code (next rule).
- **An opt-in item keeps its results behind its opt-in (4.104.0).** When the stream of the owning item, or an
  ancestor of it, is `consentOptIn`, neither exception is written to a coded stream: the interim and the result with
  no figure are kept aside and reported, never written to the residual stream nor to a theme stream. The same holds
  for a result whose LOINC code the item lists in `references.loincGuard`: a code of the same analyte that the item
  does not store (another form of the hormone, a qualitative assay). A guarded code is owned by no item, never
  exported, never an import key and never lands on the item; it only says whose opt-in the result follows, and one
  code is guarded by one item at most. Only an opt-in item guards codes. Kept aside means not written to the
  account, whether or not the account has opted in: the result stays in its source document and the writer reports
  the item key and the code. An interim result is imported onto the item once its unit ships; storage for a result
  with no figure or under a guarded code is not decided yet (a later release may give it a place behind the opt-in).
  An opt-in or guarded result already on a coded stream before 4.104.0 is neither moved nor deleted by this rule,
  and hds-lib's `opt-in-on-coded-stream` on it is expected; one with a figure under a code the item owns still moves
  to the item by § Moving a result to its item, when the account's own importer runs that step.
- **LOINC is per property.** Mass and substance concentrations of one analyte have different codes (bilirubin
  `1975-2` mass, `14631-6` substance). An item lists in `references.loinc` the code of every property its variations
  store, and **every unit option of such an item states the one it stores** (`variations.eventType.options[].loinc`,
  3.32.0), `null` for a unit LOINC has no code for (the pmol/L of 1,25-(OH)₂ vitamin D: LOINC has moles for
  calcitriol alone, `14566-4`, not for the D2 + D3 total; fasting insulin in pmol/L stores `59179-2`, the untimed
  `body-blood-serum-insulin` `14796-7`). Nothing is inherited: hemoglobin states `718-7` on g/dL and on g/L, so the unit added later (mmol/L, 4.100.0)
  states its own code, `59260-0`, and cannot export under the mass code. A FHIR export codes an event with its option's code; an
  item with one unit exports its single code. The loader checks that each option code is one of the item's, that
  every code is stored by an option, and that a one-unit number item asserts one code; a test checks that two options
  share a code only when their units are of one kind (`[LABC-LOINC-3e]`).
- **Owned, never exported: `references.loincMethod`.** Labs often send the method-specific code ("Erythrocytes
  [#/volume] in Blood by Automated count", `789-8`) rather than the methodless one (`26453-1`). An item lists those in
  `references.loincMethod`: they decide that the item owns the result, and are never exported. So do codes labs send
  for the analyte whose LOINC definition does not match the stored value (Quick % as `5894-1`, § Codes) and
  discouraged codes still in use (LDH `2532-0`). **The exported code** (`loinc`) is the methodless one; where LOINC
  has none, it is the code most reports use when the method does not change the number (hematocrit `4544-3`,
  automated; PT `5902-2`; the coagulation assays), and no code at all when it does and LOINC has no neutral code (LDH,
  one ACTIVE code per reaction direction, the methodless `2532-0` DISCOURAGED). **eGFR** exports `69405-9`, which
  states a GFR per 1.73 m² with no equation and no marker; the equation changes the number and is not stored, so the
  per-equation creatinine-based codes are owned (`loincMethod`) and never exported. One owner per code holds over
  both lists (`[LABC-LOINC-1]`). **In FHIR** an item
  that exports no LOINC code renders the HDS item coding (`https://hds.ngo/fhir/CodeSystem/item` with the item key),
  and so does the one unit of an item LOINC has no code for (`loinc: null`); the owned codes are the block's import
  keys (`alsoMatch`), so a resource coded with one lands on the item and the export states no method, equation or
  direction the event does not carry (FHIR-MAPPING.md § code).
- **Stored as printed, never converted.** No variations, no factors. A reader never converts a coded value, and draws
  a series only from events with the same code and the same `unit` (hds-lib `labSeriesKey`).
- **Reference range, flag, interpretation:** the `clientData` keys of § The printed reference range, unchanged; the
  limits are in `unit`.
- **No specimen field:** the stream gives the specimen family and the LOINC code the precise specimen. A `specimen`
  property would be additive later.
- **Only curated codes.** A writer codes the analyte from a table it maintains, never from unrecognised text (an
  unrecognised result stays in the source document).
- **Derived indices** printed by the lab (anion gap, corrected calcium, calculated osmolality) are stored here under
  their own LOINC, as printed: no item owns them (plan 114 Q5). They are never computed into this stream. Verified
  codes (LOINC 2.83): corrected calcium `46099-8` (mg/dL) / `29265-6` (mmol/L), corrected for albumin; anion gap
  `33037-3` "by calculation" (`1863-0` with potassium, `10466-1` without); calculated osmolality `18182-6` (UCUM
  `mosm/kg`); a measured osmolality is `2692-2`; total/HDL cholesterol `9830-1`, LDL/HDL `11054-4` (UCUM `{ratio}`).
- hds-lib `checkLabResultCoded` warns about `owned-by-item`, `no-loinc` and `invalid-loinc` (check digit), and since
  2.137.0 about the theme table (§ Which coded stream): `wrong-theme-stream`, `owned-on-theme-stream`,
  `themes-conflict`, `closed-theme-unlisted`. Since 2.146.0 a result with no `value` (the second exception of the
  first rule) gets no `owned-by-item`, and no `no-loinc` when it carries the item coding of an active item with two
  or more property codes; it still gets `owned-on-theme-stream` on a theme stream. Since 2.147.0 a result of an
  opt-in item (owned code, item coding or guarded code, data-model 4.104.0) on any coded stream gets
  `opt-in-on-coded-stream`, and `codedStreamFor` refuses to place one.

### Verified codes for frequent coded results

Results that importers met on French lab reports and kept aside for want of a code (site-agents#54 to #59). Each code
was checked in loinc-db (LOINC 2.83, 2026-11-23): ACTIVE, not replaced, Long Common Name matching the result, and
owned by no item (`[LAB54-TBL-1]` keeps it so). A writer may code these results from these tables; they are curated
tables in the sense of the rule above. `unit` is the UCUM code of the printed unit; the value is stored as printed.

Single results:

| Result (as printed in French) | Printed unit → `unit` | LOINC |
|---|---|---|
| Indirect (unconjugated) bilirubin, calculated by the lab (*bilirubine libre*, *non conjuguée*) | mg/L → `mg/L`, mg/dL → `mg/dL` | `1971-1` |
| Indirect (unconjugated) bilirubin, calculated by the lab | µmol/L → `umol/L` | `14630-8` |
| Prealbumin, transthyretin (*préalbumine*, *transthyrétine*) | g/L → `g/L`, mg/L → `mg/L`, mg/dL → `mg/dL` | `14338-8` |
| Prealbumin, transthyretin | µmol/L → `umol/L` | `77192-3` |
| Albumin/globulin ratio (*rapport albumine/globulines*), from the electrophoresis | `{ratio}` | `44429-9` |
| Albumin/globulin ratio, from a chemistry albumin and total protein | `{ratio}` | `1759-0` |
| CD4/CD8 ratio (*rapport CD4/CD8*) | `{ratio}` | `54218-3` |

Serum protein electrophoresis (*électrophorèse des protéines sériques*), each fraction:

| Fraction | LOINC, printed in % (`unit` `%`) | LOINC, printed in g/L (`unit` `g/L`) |
|---|---|---|
| Albumin (*albumine*) | `13980-8` | `2862-1` |
| Alpha-1 globulins (*alpha-1 globulines*) | `13978-2` | `2865-4` |
| Alpha-2 globulins (*alpha-2 globulines*) | `13981-6` | `2868-8` |
| Beta globulins, undivided (*bêta globulines*) | `13982-4` | `2871-2` |
| Beta-1 globulins (*bêta-1 globulines*) | `32732-0` | `32730-4` |
| Beta-2 globulins (*bêta-2 globulines*) | `32733-8` | `32731-2` |
| Gamma globulins (*gamma globulines*) | `13983-2` | `2874-6` |

Lymphocyte subsets by flow cytometry (*immunophénotypage lymphocytaire*):

| Subset | LOINC, % of lymphocytes (`unit` `%`) | LOINC, count per mm³ or µL (`unit` `/uL`) |
|---|---|---|
| CD3+ T lymphocytes (*lymphocytes T CD3+*) | `8124-0` | `8122-4` |
| CD3+CD4+ helper T lymphocytes (*lymphocytes T CD4+*) | `8123-2` | `24467-3` |
| CD3+CD8+ T lymphocytes (*lymphocytes T CD8+*) | `8101-8` | `14135-8` |

- **Ratios are written `{ratio}`**, never `1`, so one series keeps one `unit` (hds-lib `labSeriesKey`).
- **Lymphocyte percentages are of the lymphocytes.** LOINC names these codes "…cells/cells in Blood" (a number
  fraction, `NFr`); labs print them as a % of the lymphocytes. A CD4 printed as a % of CD3 or of the leukocytes is not
  this code: it stays in the source document.
- **The count code is per volume, whatever the scale:** 650/mm³ stores `value: 650`, `unit: "/uL"`; a count printed
  in 10³/mm³ (0,65 10³/mm³) takes the same code as printed, `value: 0.65`, `unit: "10*3/uL"`. Stored as printed: a coded result has no item units, so the power-of-ten
  rescale an item may allow (`number.rescale`, § Units) never applies here.
- **A percentage stays as printed here:** `value: 62.5` with `unit: "%"`, never the fraction 0.625. The fraction rule
  (§ Units) is for items on `ratio/proportion`; a coded result is never converted.
- **Pick the code by the printed unit:** a fraction printed in % takes the % code, in g/L the g/L code. Labs print
  both: two results, two events, as the report has two lines.
- **The electrophoretic albumin is not `body-blood-serum-albumin`.** The item stores a chemistry assay (the dye-binding
  methods); the electrophoresis gives albumin as its share of the total protein, a different method and a different
  number. It stays with its panel, under `13980-8` / `2862-1`. Likewise the gamma globulins are not
  `body-blood-serum-globulin` (all globulins, total protein minus albumin). The panel's total protein line is a
  chemistry assay: it goes to the total-protein item (never an analyte an item owns).
- **Beta:** a report that splits beta-1 and beta-2 takes their codes; one that prints a single beta line takes the
  undivided one. A monoclonal peak (*pic monoclonal*) is not in this table: it stays in the source document.
- **Derived indices** (indirect bilirubin, the A/G and CD4/CD8 ratios) are stored only when the lab printed them, as
  the rule above says, never computed from other results.
- A code missing from this table and from the items is coded only after the same check (§ Codes); until then the
  result stays in the source document and the importer reports the gap.

Urine test strip (*bandelette urinaire*), 4.50.0, checked the same way in loinc-db (LOINC 2.83, 2026-11-27): ACTIVE,
not replaced, owned by no item (`[LABV-LOINC-1]`). The qualitative fields store `valueText` (and `valueCodes` from §
Qualitative results); the two numeric ones store `value`:

| Field (as printed in French) | Result | LOINC |
|---|---|---|
| Leukocytes, leukocyte esterase (*leucocytes*) | qualitative | `5799-2` |
| Nitrite (*nitrites*) | qualitative | `5802-4` |
| Protein (*protéines*) | qualitative | `20454-5` |
| Glucose (*glucose*) | qualitative | `25428-4` |
| Ketones (*corps cétoniques*, *cétones*) | qualitative | `2514-8` |
| Hemoglobin, blood (*hématies*, *sang*, *hémoglobine*) | qualitative | `5794-3` |
| Bilirubin (*bilirubine*) | qualitative | `5770-3` |
| Urobilinogen (*urobilinogène*) | qualitative | `5818-0` |
| pH | numeric, `unit` `[pH]` | `5803-2` |
| Specific gravity (*densité*) | numeric, `unit` `1` | `5811-5` |

All ten are "by Test strip" codes in Urine, on `body-urine-coded`: a strip result read by another method (a microscopy
count of leukocytes or red cells, a quantitative protein) is not one of them.

**Consent.** The coded streams sit under their specimen, so a grant on `body-blood` (or `body-urine`, or `body`)
covers every result of that specimen, including infectious serology, viral loads and drug levels. Since 4.91.0 the
infection tests of every specimen, the drug levels of blood, urine and other samples and the vaccine antibodies of blood have a
stream each, a sibling of the specimen's coded stream: a grant on one of them reads that one only (§ Which coded
stream). Consent screens name a grant on the specimen "Blood and everything under it" (hds-lib `permissionLabels`);
an app that needs fewer results requests the item streams it needs, never the specimen. **Under SMART** (since
4.31.0, plan 133, perki's decision): the sixteen coded streams are in `Observation|laboratory`, so a laboratory grant
covers them too; the nine infection and drug streams are offered unticked (`consentOptIn`), and each stream's
`description` says under its row what it holds.

### Which coded stream: themes (4.91.0)

A hospital record puts in one coded blood stream, so in one consent unit, a potassium from a blood-gas analyser, an
HIV viral load, a tacrolimus level and an anti-HBs titre: a person could not share her routine results without her
infection tests, and a drug level tells the treatment as surely as the prescription does (site-agents#79). Since
4.91.0 three **themes** have streams of their own:

| Theme | Streams | Holds | SMART consent |
|---|---|---|---|
| `infection` | `body-<specimen>-infection-coded`, for every specimen: `blood`, `urine`, `csf`, `semen`, `stool`, `other` | a test that looks for a pathogen or an infection: nucleic acids (viral loads, PCR), antigens (viral, fungal), IgM, and the antibodies that state an infection history (anti-HBc, HIV, HCV, syphilis, CMV / EBV / HSV / toxoplasma IgG, IGRA) | unticked (`consentOptIn`) |
| `immunity` | `body-blood-immunity-coded` | an antibody to a **vaccine antigen**, read as protection (anti-HBs, tetanus, diphtheria, Hib, pneumococcal, measles, mumps, rubella, VZV IgG, polio, hepatitis A IgG or total antibody, SARS-CoV-2 anti-spike) | ticked |
| `drugs` | `body-blood-drugs-coded`, `body-urine-drugs-coded`, `body-other-drugs-coded` | a therapeutic drug level or a toxicology result: the LOINC DRUG/TOX class (immunosuppressants, antibiotics, antiepileptics, lithium, digoxin, ethanol, paracetamol, screens) | unticked (`consentOptIn`) |
| none | the specimen's coded stream, the *residual* one (`body-blood-coded`, `body-urine-coded`, …) | everything else: blood gases, printed indices, electrophoresis, lymphocyte subsets, free light chains, fusion transcripts, chimerism | ticked |

- **Siblings, not children.** A theme stream sits beside its specimen's residual stream, under the specimen. A grant
  on `body-blood-coded` does not reach the three beside it; a grant on `body-blood`, `body`, Pryv `*`, or the SMART
  laboratory scope reads all four, as before. A grant issued before 4.91.0 on a list of streams does not read the new
  ones.
- **The table is the model's, not the writer's.** A consent boundary cannot depend on who wrote the event, so the pack
  carries it: `pack.labResultThemes` (`definitions/labResultThemes.yaml`, published as `labResultThemes.json`, schema
  `json-schemas/labResultThemes.json`): `themes`; `streams`, which gives for each specimen's coded stream the stream
  of each theme beside it; and `codes`, one theme per LOINC code, permanent. **A writer picks the specimen's coded
  stream as before (`body-blood-coded`), then takes `streams[<that stream>][<theme of the result>]` when there is one**
  (`src/labResultThemes.js` `codedStreamFor`, for the listed codes). The table names no specimen of its own: the coded
  stream is the specimen family, as it always was. hds-lib (2.137.0) holds writers to it for the listed codes:
  `codedStreamFor` picks the stream, `checkLabResultCoded` reports a listed code on the wrong one. The hds-fhir-js
  importer (0.41.0) refuses a result with a listed code on the wrong coded item when the caller passes the table
  (`ImportContext.labResultThemes`); without it, nothing is checked. Neither checks the class rule below: an unlisted
  code is the writer's.
- **What the table does not list** follows one rule, the model's too, so that two writers never file one result on two
  streams:
  - **A LOINC code that is not in `codes`**: class `MICRO`, `ABXBACT`, `PANEL.MICRO` or `PANEL.ABXBACT` →
    `infection` (antibiograms and resistance genotyping are `ABXBACT`: an HIV resistance genotype is an infection
    result); class `DRUG/TOX`, `PANEL.DRUG/TOX` or `DRUGDOSE` → `drugs`. Any other class: `infection` when the code's
    component names an infectious agent (LOINC files a few such tests elsewhere: an HIV-1 viral load `115802-1` is
    class `MOLPATH`), else no theme. Never `immunity`. The writer reads the class when it verifies the code (§ Codes) and reports
    the code so that the table gains it (§ Verified codes, round 2). The listed codes are blood codes, so on every
    other specimen an infection test or a drug screen is filed by this rule. `SERO` is autoimmune serology (ANA,
    rheumatoid factor, anti-TPO): no theme.
  - **A result with no LOINC code** (the writer's own code system) takes the theme the definitions above give it
    (`infection` or `drugs`), never `immunity`; data-model's `codedStreamFor` answers for the table only (hds-lib's
    takes the writer's class theme as `classTheme`).
  - **Several LOINC codings on one analyte**: the theme of a result is the theme of any of its LOINC codings; codings
    of two different themes are refused; a themed coding beside an unthemed one gives the theme.
  - **A code an item owns** is no coded result: it goes to the item. Its two exceptions (a unit the item lacks, a
    result with no figure; § Results with no item of their own) go to the specimen's residual stream, never a theme
    stream, except that an opt-in item's are kept aside, as are the codes it guards (4.104.0). Four items own DRUG/TOX
    codes (serum zinc, copper and selenium; whole-blood histamine's molar code `46436-2`, 4.96.0).
  - **A writer whose access does not reach the theme stream** keeps the result aside and reports it; it never falls
    back to the residual stream.
  - **Which specimen** for a code that names none or two: a code whose system is `XXX`, `Isolate` or a specimen
    class takes the specimen the report states, else `body-other`; an antibody index (`Ser+CSF`) is a cerebrospinal
    fluid result.
  - **Who holds what.** hds-lib has no LOINC classes: it can hold the listed codes and the closed theme. The class
    rule is the writer's, which reads the class when it verifies the code; nobody waits for a library to catch an
    unlisted code.
  - **Known limits.** A marker that tells a substance without being a drug test stays residual until the table
    lists it as `drugs`: carbohydrate-deficient transferrin (`48495-6`, class CHEM), the adulterants check of a drug
    screen (`59061-2`, CHEM).
- **`immunity` is closed.** Only a code listed under it is ever written to an immunity stream: an unlisted serology
  is `infection`. The rule is the antigen, not the antibody class: an IgG to an agent with no vaccine (CMV, EBV, HSV,
  toxoplasma) states an infection history, and so do anti-HBc, any IgM, the HIV and HCV screens, syphilis serology and
  an IGRA. The hepatitis B panel therefore splits: anti-HBs is `immunity`, HBsAg and anti-HBc are `infection`.
  A method twin of a listed code (same component, so the same vaccine antigen and antibody class; same property and
  scale; a blood system; another method or none) is listed with it, so that one person's vaccine serology is one
  consent unit whichever code her lab sends. The exception is a method that reads a recent infection and not
  protection (complement fixation), which stays `infection` like an IgM. For an
  enforcer, `closed` means: an event on a stream of a closed theme must carry a LOINC code listed under that theme; an
  event on any other coded stream must not carry a code the table sends elsewhere.
- **`drugs` is the whole DRUG/TOX class** (except the trace elements an item owns), not therapeutic levels only: a
  stream of "prescribed medicines" would have left alcohol and substance screens in the residual stream.
- **A test that looks for a pathogen has an infection stream on every specimen**: a chlamydia PCR
  on urine, a PCR on cerebrospinal fluid, a stool pathogen panel, a lavage PCR each goes to the infection stream of
  its specimen. Urine and other samples have a drugs stream too (a urine drug screen, a test on saliva or hair). `immunity` is a blood theme. Where a theme has
  no stream for a specimen (a drug level in cerebrospinal fluid), the result stays on the residual stream.
  `body-urine-coded` and `body-csf-coded` existed before 4.91.0: their description says that results recorded
  earlier can include such tests.
- **No molecular stream.** A fusion-transcript ratio (BCR-ABL1), an allele burden or a donor chimerism stays on
  `body-blood-coded`: "molecular" is a method, not something a person consents to, and the LOINC MOLPATH class mixes
  these somatic markers with constitutional results. **A germline or constitutional genetic result (factor V Leiden,
  HFE, CFTR, HLA typing) goes to no coded lab stream:** it belongs to the `genetics` root (GENETICS.md), which a `*`
  grant never reaches: a `genetics-variant` when it is a tested variant; HLA typing has no item yet and stays in the
  source document.
- **Lymphocyte subsets** (CD3, CD4, CD8, CD19, NK) stay on `body-blood-coded`: cell counts, not pathogen tests, and
  in `immunity` a CD4 count would reach whoever is shown a vaccine titre.
- **Results written before 4.91.0** stay where they are: nothing moves by itself, and the residual streams that
  existed say on the consent screen what results recorded earlier can include. An importer moves its own events with
  `events.update` (the stream only; § Moving a result to its item gives the rules: same id, same `sourceKey`,
  contribute on both streams; an event that carries `clientData.hdsCuration` gets `hdsCuration: null` in the same
  write, as any change of `streamIds` that is not a curation, PROVENANCE.md). A series of one analyte is read per
  item (hds-lib `labSeriesKey`), so an account not moved shows it as two series.

### Verified codes, round 2 (4.91.0)

The families a hospital record adds (site-agents#81) are in [LAB-CODES.md](LAB-CODES.md): 393 LOINC codes checked
the same way (loinc-db 2.83, 2026-12-16), each with its printed form, its unit and what a writer must check before
using it. 139 infection tests (viral loads, PCR, serology, antigens), 104 vaccine
antibodies (the closed `immunity` list: pneumococcal serotypes and the method twins of the listed codes included)
and 63 drug levels and toxicology
results are `pack.labResultThemes.codes`, so their stream follows from the code (§ Which coded stream); 87
have no theme and stay on `body-blood-coded`: blood gases and analyser results (arterial, venous, capillary), free
light chains, fusion transcripts and allele burdens, lymphocyte subsets beyond CD3 / CD4 / CD8 (CD19 `8117-4` /
`8116-6`, NK `8112-5` / `9728-7`). The page also lists what no code fits (Th17, donor chimerism, Candida mannan in
pg/mL) and the constitutional genetic tests that are never coded on a lab stream. Round 3 (an importer's report on a
hospital archive, 4.94.0) added 64 of the themed codes: 23 infection codes, most of them the `[Units/volume]` code of
a screen printed as an index, and 41 immunity codes, the method twins of the listed ones and polio antibodies in
units per volume. The page's header says which code a screen printed as a figure takes, and what a figure with no unit
printed does.

### Qualitative results: curated result codes (4.50.0)

A qualitative result (a strip field, a serology, a PCR) is stored on `lab-result/coded-v1` with **`valueText` = the cell
exactly as printed**, always, and, when the writer recognises it, **`valueCodes`** with one SNOMED CT qualifier value
from the vocabulary **`lab-result`** (`definitions/vocabularies/lab-result.yaml`, `pack.vocabularies`). It is a
vocabulary, not a content field: the eventType is unchanged, and `valueCodes` stays a list of Codings `{ system:
'http://snomed.info/sct', code }`. A writer codes a result from this table only, never from a code it made up or a word
it did not recognise; a cell it does not recognise keeps `valueText` alone (or stays in the source document). No `value`,
`unit` or `hdsInterpretation` is written for a qualitative result.

| Key | en / fr | SNOMED CT | Scales |
|---|---|---|---|
| `negative` | Negative / Négatif | `260385009` Negative (qualifier value) | presence, crosses |
| `trace` | Trace / Traces | `260405006` Trace | crosses |
| `plus-1` | 1+ | `260347006` Present + out of ++++ | crosses |
| `plus-2` | 2+ | `260348001` Present ++ out of ++++ | crosses |
| `plus-3` | 3+ | `260349009` Present +++ out of ++++ | crosses |
| `plus-4` | 4+ | `260350009` Present ++++ out of ++++ | crosses |
| `positive` | Positive / Positif | `10828004` Positive | presence |
| `detected` | Detected / Détecté | `260373001` Detected | detection |
| `not-detected` | Not detected / Non détecté | `260415000` Not detected | detection |
| `absent` | Absent / Absent | `2667000` Absent | occurrence |
| `present` | Present / Présent | `52101004` Present | occurrence |

- **The keys say what the lab printed, not a verdict.** `absent` is not `negative`, and `detected` is not `positive`:
  a reader never merges them, and a writer codes the word printed. A cell with neither a word nor crosses of the table
  (`+/-`, *positif faible*, *douteux*, a titre) is not coded. `normal` (printed on strips for urobilinogen, glucose) is
  not coded yet; a later append.
- **Crosses.** In the value cell of a field read on `crosses`, `+` is one cross, `++` two, and so on (`plus-1`, `plus-2`, …, as are `1+`, `2+`). A cross in a flag
  column follows § Mapping a printed flag. A lone `+` on a field not read on `crosses`, and `-`, `–` or an empty cell,
  are not coded. The crosses codes assert a four-cross scale; a writer codes them only on a field whose scale it knows
  to be four, else `valueText` alone.
- **Scales** (`scales` in the vocabulary) are the closed answer sets, and a writer declares which scales a field is read
  on, coding a cell only with a key of those scales: `presence` (negative, positive: a strip field, a serology),
  `detection` (not-detected, detected: a PCR, an antigen test), `crosses` (negative, trace, 1+ to 4+: a strip field read
  in crosses) and `occurrence` (absent, present: a microscopy or a culture, e.g. *absence de germes*). No polarity
  grouping exists yet (`negative`, `not-detected` and `absent` on one side); a reader must not derive one.
- **Printed spellings.** The printed spellings (`neg`, `nég.`, `NEG`) are the writer's per-language table (the Reader's
  KB), not this vocabulary; the vocabulary fixes only the target keys.
- **Rank.** Only `crosses` is `ranked`: the order of its `values` is the rank, lowest first (negative, trace, 1+, 2+,
  3+, 4+). A reader compares two results of one analyte, or draws them on an ordinal axis, by that position, never by
  the SNOMED code or the printed text. A key on no ranked scale has no rank. The rank lives in the scale only, so it
  cannot disagree with a per-value copy. A rank is the position in the pack being read: it orders two results and is
  never stored or exported. A ranked scale may gain a value at any position. A scale is never renamed, never loses a
  value, and `ranked` never changes.
- **Display.** A reader shows `valueText` as printed; it may add the key's label in her language, or use it to sort and
  group. **FHIR export:** `valueCodeableConcept = { coding: [each valueCodes entry], text: valueText }`, no
  `interpretation`, no `valueQuantity`. **FHIR import:** a SNOMED CT coding in the table goes to `valueCodes`, with
  `valueText` = the CodeableConcept's `text`, else the coding's `display`, else the key's `en` label; a coding outside
  the table is kept as received, and not labelled.
- **Append-only.** A key is never renamed or removed; a new key, or a new value on a scale, is a minor release.

### Moving a result to its item

When the item gains the printed unit, a result stored meanwhile in `lab-result/coded-v1` moves with **`events.update`
in place**, never trash and re-create: the event id stays (so `clientData.related` links from documents stay valid),
`clientData.sourceKey` stays (so a re-run still recognises it), and the history records the old type.

| `lab-result/coded-v1` | the item's event |
|---|---|
| `type` | the variation's eventType |
| `streamIds` | the item's stream |
| `content.value` | `content` |
| `content.comparator` | `clientData.hdsComparator` |
| `clientData.hdsRefRange`, `hdsFlag`, `hdsInterpretation` | kept (same unit) |
| `content.valueText` (with a `value`) | `description`, the printed result (4.103.0) |
| `content.valueCodes` | dropped (4.103.0) |
| `content.notes` | appended to `description`, after the printed result (`< 1.5 ng/mL; haemolysed sample`) |
| `content.analyte`, `unit`, `unitText` | dropped (the item and its variation say it) |

Every result with a `value` moves (4.103.0; until 4.102.0 this section kept a `value` with a `valueText` coded); a
`valueText` beside it is kept in `description`, as the printed result. A result with `valueText` alone never moves
(§ Results with no item of their own, the second exception). The move is a separate step of the importer, run after a
data-model release, with contribute access on both streams.

### The three items

`body-blood-coded`, `body-urine-coded` and `body-csf-coded` (`type: imported`, `lab-result/coded-v1`,
`repeatable: unlimited`, no references: the code is per event) are in `definitions/items/body.yaml` since 3.28.0
(4.91.0 adds thirteen of the same shape: `body-semen-coded`, `body-stool-coded`, `body-other-coded` and the ten theme
streams of § Which coded stream);
3.27.0 shipped the eventType and the streams first. Readers need hds-lib ≥ 2.28.0 and hds-forms-js ≥ 0.24.0: an
older build lists an `imported` item in its pickers, breaks its form, and shows a coded result or a censored value as
a bare number. A writer that restated the items in its overload under 3.27.0 can drop the restatement; until it does,
the overload keeps loading (its immutable fields are identical).

**Cross-system.** FHIR `Observation`, the `fhir:` block of the three items (`code: { from: concept, field: analyte }`,
`value: { kind: lab-result }`, since 4.31.0; FHIR-MAPPING.md): `code.coding` ← `analyte.codes` (a LOINC coding
first), `code.text` ← `analyte.label.en`, every other language as its `translation` extension; `valueQuantity` ← `value`,
`comparator`, `unit` as `code` with system `http://unitsofmeasure.org`, `unitText` (else the UCUM code itself, so it
reads back unchanged) as `unit`; else `valueCodeableConcept` ← `valueCodes` with `valueText` as its `text`, else
`valueString` ← `valueText`. A semi-quantitative result (`value` and `valueText`) exports its `valueQuantity`, and
its printed result in the extension `https://hds.ngo/fhir/StructureDefinition/printed-result` (a
`valueCodeableConcept`: `valueCodes`, `valueText` as text), with a readable copy in `note` for a reader that ignores
the extension; `note` ← `notes`; `category` `laboratory`; `referenceRange` / `interpretation` from `clientData` as
above (only the range text when there is no `value`: its limits would have no unit); the item key as `meta.tag`. The
US Core and IPS lab profiles are claimed only when the analyte has a LOINC coding (both bind the code to LOINC), the
US Core one only when the date is known to the day too (FHIR-MAPPING.md § Time).
`Observation.specimen` is a Reference, not exported: the LOINC System axis carries the specimen, and an importer
names the item (FHIR-MAPPING.md § Import).

## Sample context

The context a sample needs is **not** one mechanism — it decomposes, and the model already answers most
of it:

| Context | Where it lives |
|---|---|
| **Cycle day** (Day 2–5, mid-luteal, Day 21) | **Derived** from `event.time` + `fertility-cycles-start`. Storing it would duplicate state the model already holds, and duplicated state goes stale. Same argument as spotting in [`MENSTRUAL-CYCLE.md`](./MENSTRUAL-CYCLE.md).<br><br>**A window reported without a date** ("drawn on cycle day 2 to 5", confirmed by the person, site-agents#40) writes **no** cycle event: not an approximate `fertility-cycles-start`, since hds-lib's `cycleDayAt` / `cyclePhaseAt` and the cycle diaries read a start's `time` as day 1 whatever its `hdsTimePrecision`. It stays app-level (the app's own `clientData` key, not `hds`-prefixed, and `description` "drawn on cycle day 2 to 5, as reported" on each lab event of the draw); a reader derives a cycle day only from a recorded start. The route to a derivable day is the date of the last period: when the person gives it, it is a real `fertility-cycles-start` at day precision. |
| **Fasting** | Its **own item** (`body-blood-serum-glucose-fasting`), and an untimed glucose another (`body-blood-serum-glucose-random`, 3.32.0: any result whose report does not state fasting). SNOMED codes fasting (`167087006`) and untimed (`167086002`, SNOMED "random") serum glucose as different procedures, and LOINC likewise (`1558-6` vs `2345-7`) — they are different observations, not one observation with a flag. Precedent: `body-temperature-basal` vs `body-temperature`.<br><br>Insulin has the same pair since 3.44.0 (`body-blood-serum-insulin-fasting`, `body-blood-serum-insulin`, site-agents#40): LOINC codes fasting (`27873-9`) and untimed (`20448-7`, `14796-7`) insulin apart; SNOMED has one insulin measurement (`16890009`) for both. |
| **Time of day** (cortisol 6–9am vs 12–3pm) | `event.time` already carries it. |
| **HRT** | `medication-intake-coded`. |
| **Menopausal status** | **Not modelled, and not sample context** — it is durable patient state that outlives any draw. Belongs to its own plan. |

Note the schema's `variations` block supports **`eventType` only**. The `measure-detail` variation in
[`DESIGN-NOTES.md`](./DESIGN-NOTES.md)'s body-weight example is aspirational — it is not implemented.

## Deliberately absent

- **Reference / "optimal" ranges.** They vary by lab, assay and population, and functional-medicine
  "optimal" bands are a practice's *interpretation*, not a fact about the analyte. **The model carries
  the measured value; interpretation stays with the interpreter.** The range a lab printed for one result
  is a different thing and is kept with that result (see "The printed reference range, flag and
  interpretation of one result"). So is the plausible range (`number.plausible`, § Plausible range): the values
  possible at all, for review of a likely unit or typing error, never a judgement on the value.
- **Derived indices** — HOMA-IR, LH:FSH, AST:ALT, BUN/creatinine, A/G, corrected calcium. Computable
  from the analytes; recompute rather than store. (Transferrin saturation is the grey zone — labs
  universally print it.) When the lab printed one, it is kept in `lab-result/coded-v1` (§ Results with no item of
  their own).
- **Non-blood markers as items** — stool (elastase, calprotectin), saliva (diurnal cortisol), 24-hr urine iodine
  (kept coded on `body-urine-coded`: § Round 3, 4.96.0).
  Since 4.91.0 a stool result is kept coded on `body-stool-coded` (calprotectin and elastase are printed in μg/g,
  for which no eventType exists: UCUM `ug/g`, as printed), and a result on another specimen (saliva, a swab, sweat
  included) on `body-other-coded`. Items for them: demand exists, out of scope here.

## Known deprecation — `fertility-hormone-lh`

`fertility-hormone-lh` was typed `concentration/mg-l`. LH is reported in **IU/L**, and it was the only
item in the model using `mg-l` — its siblings all used `iu-l`.

**The stored numbers are already correct.** `bridge-mira` writes Mira's value verbatim with no unit
conversion, and Mira reports LH in mIU/mL — numerically identical to IU/L. Only the type label was
wrong.

It could not be retyped in place: stored events carry `type: concentration/mg-l`, and the data lives in
users' own accounts, so there is nothing for HDS to migrate. Instead the item is **`deprecated: true`**
and kept, so existing events still resolve and render; new data uses `body-urine-hormones-lh`
(`concentration/iu-l`). This is why LH is the one urine hormone that was deprecated rather than renamed
— its eventType changed, so the `streamId:eventType` pair differs and both items can coexist.

## Known deprecation — `fertility-hormone-pdg` (4.0.0)

PdG is the mirror case: `body-urine-hormones-pdg` was typed `concentration/iu-l`, but PdG is a mass analyte with no
international unit (Mira, Inito and Proov report μg/mL, numerically mg/L). In 4.0.0 (breaking) the active key moved to
`concentration/mg-l` (v3, shown μg/mL). Stored events cannot be retyped, so the old pair came back as the
**deprecated** `fertility-hormone-pdg` on `concentration/iu-l`: those events still resolve, and their numbers were
μg/mL all along, only the type label was wrong. bridge-mira needed no code change, only a re-pin: it writes by item
key and takes the eventType from the pack, and a bridge on an older pack keeps writing `iu-l`, which resolves to the
legacy item (B-2026-10-29-2, found stale and closed in 4.9.0).

## Codes

These are the procedures for curating the model's own definitions, with generic concept names and no person's data.
A writer coding a person's record follows [TERMINOLOGY.md](TERMINOLOGY.md): no names from the record to a
third-party service, and a code checked by the code alone.

- **SNOMED** references are verified against the local `snomed-db` (International Edition RF2
  20260201) — **never** hand-written, and **never taken from search order**. Verification is not a
  formality here: several concepts a plain search returns *first* are **inactive** — `35170002`
  (Hemoglobin determination), `142831004` (RBC count), `165701004` / `143103004` (RDW), `143134000`
  (transferrin saturation), `26966005` (total bilirubin), `103205003` (MCH). Shipping any of them would
  have repeated the stale-reference bug fixed in 1.12.1.
- Watch for **near-miss names**: `104134009` is *Hemoglobin* distribution width (HDW), not RDW —
  a different analyte with a very similar label.
- Where no concept exists, the item carries **no** `snomed` ref and says why:
  `body-urine-hormones-e3g` (estrone-3-glucuronide has no concept), `body-urine-hormones-pdg`
  (`89113004` is *Pregnanediol measurement* — a different substance), `body-blood-rbc-magnesium`
  (no erythrocyte-magnesium concept), and since 3.32.0 `body-blood-coagulation-prothrombin-activity`,
  `body-blood-cbc-reticulocytes-hemoglobin`, and the segmented and band neutrophil percentages (SNOMED has
  their counts only, on the `-count` items).
- **A share and a count are two concepts.** The five differential percentages carry the "percent differential
  count" procedures (`271035003` neutrophil, `271036002` lymphocyte, `271037006` monocyte, `310540006` eosinophil,
  `271038001` basophil) since 3.32.0; the plain "count" concepts they carried before (`30630007` …) moved to the
  absolute-count items.
- Three references are deliberate compromises, noted on the items: `body-blood-serum-folate` uses
  `250212002` *Plasma folate* (SNOMED has no serum folate **procedure**, only findings; the two are
  reported interchangeably), `body-blood-serum-egfr` uses `80274001`, an **observable entity**
  rather than a procedure — SNOMED has no estimated-GFR measurement procedure — and
  `body-blood-serum-tpo-antibodies` uses `27115008` *Microsomal thyroid antibody measurement*, the
  historical name for the TPO-antibody assay (thyroid peroxidase **is** the microsomal antigen); the
  dedicated TPO-Ab measurement concepts are all inactive.
- The 2.1.0 batch again earned its verification: five obvious top-of-search hits were **inactive**
  (`270996006` serum cholesterol, `28437009` DHEA-S measurement, `408253004` + `144297009` CA-125,
  and the TPO-Ab concepts above) and were rejected for their active equivalents.
- **LOINC** codes are **asserted** in `references.loinc` once verified (since 3.23.0, decision of
  plan 114; until then they were not asserted). Verification source: the official LOINC release
  served by the HL7 terminology server, `https://tx.fhir.org/r4/CodeSystem/$lookup?system=http://loinc.org&code=<code>`
  (LOINC 2.83 at 3.23.0; loinc.org itself refuses automated requests). A code ships only when it is
  `ACTIVE` and its Long Common Name matches the item's concept, including the time aspect (a
  per-session code does not fit a daily total). Where no code fits, the item asserts none and its
  `devNotes` say why. Candidates noted in comments before 3.23.0 (`body-semen-morphology-normal`)
  stay pending until someone verifies them this way. This applies to every domain, not only blood
  chemistry. The codes an item asserts also decide that it owns an analyte (§ Results with no item of their own):
  a code is asserted by one active item at most, with a valid check digit (`[LABC-LOINC-1]`, `[LABC-LOINC-2]`).
- **The LOINC contract (4.100.0).** `fhir.code` and `fhir.value.units` are the **export contract**: the code and the
  UCUM unit an export writes for each eventType. `references.loinc` is the **search and ownership list**: what
  readers search an item by and what decides which item owns a result, and it **lists every LOINC code of
  `fhir.code`** (the static code, or each coding of a code `from: eventType` or `from: enum`). Codes elsewhere in the
  block (`alsoEmit`, a component's code, the codes of a split) are outside the contract: they are often another
  item's. The loader refuses a `fhir.code` LOINC code the list lacks (`checkFhirLoincListed`, `[LOINC-CT-*]`). Exempt:
  a `fixed-coded` block, whose code is the question many items share (`75325-1` Symptom, `73985-4` Exercise
  activity), never an import key, the item being named by its value coding; and every deprecated item, of which
  `[LOINC-CT-3]` holds that some active item lists each code it exports (`fertility-hormone-lh`: `15079-7`, listed
  by `body-urine-hormones-lh`). Brought in line in 4.100.0: `body-weight` (`29463-7`), `body-height` (`8302-2`) and
  `lifestyle-tobacco-smoking` (`72166-2`), each verified ACTIVE in loinc-db (LOINC 2.83).
- **The 3.32.0 pass** (site-agents#27, plan 114) asserted LOINC on every lab item that has a fitting code: the
  methodless code per property, method codes in `loincMethod`, the code per unit option. Searched on tx.fhir.org
  (`ValueSet/$expand` on `http://loinc.org/vs` with a name filter), each code then checked by `$lookup` for status,
  property, system and Long Common Name against its item, and each option's code against the option's unit (mass,
  substance, arbitrary units, count). Left without a code, each saying why in the YAML: the PdG and E3G urine items,
  `body-semen-tmc`, the pmol/L of fasting insulin and of 1,25-(OH)₂ vitamin D (fasting insulin wrongly: `59179-2`
  "Insulin [Moles/volume] in Serum or Plasma --fasting" exists, found in loinc-db and asserted in the labs slice;
  eGFR likewise gained `69405-9` then). Serum bicarbonate (`1963-8`) is owned
  by `body-blood-serum-co2` (its SNOMED concept is the bicarbonate measurement; routine analysers report one figure
  under either name), exported as total CO2 (`2028-9`). Corrected: AMH is `38476-8` (an earlier note
  read `38476-3`, which does not exist); the semen comments citing `32623-1` (a platelet code), `11250-3` and
  `10210-3`. Removed (B-2026-10-28-41): the three EQ-5D dimension codes on the `function-*` items, which do not
  exist in LOINC 2.83; LOINC has no EQ-5D-5L code. `body-oxygen-saturation` now owns `59408-5` only (plan 114 Q19).
- **Quick %** has no LOINC code and exports none. European catalogues send it as `5894-1` "Prothrombin time (PT)
  actual/Normal" (Austrian ELGA Laborparameter, the German MII top-300 lab set, an AP-HP TP profile), so the item
  owns that code (`loincMethod`); but `5894-1` is a time ratio that runs the other way (a long PT is a ratio above 1
  and a Quick below 100 %), and a reader of an export would misread the value. `6302-4` (normal/actual, the
  prothrombin index) and `3289-6` (factor II activity) are other analytes.
- **INR** asserts `6301-6` "INR in Platelet poor plasma by Coagulation assay" (ACTIVE, LOINC 2.83, checked 2026-10-29) and
  SNOMED `440685005` *Calculation of international normalized ratio* (active). LOINC has no methodless INR code. A home or
  point-of-care INR (`34714-6`, System Blood) is another specimen and goes to `lab-result/coded-v1`. `38875-1` "INR in
  Platelet poor plasma or blood by Coagulation assay" (ACTIVE, no MapTo, LOINC 2.83, checked 2026-11-16) is owned for
  import only (4.10.0, `references.loincMethod`): labs send the venous INR under it. The code does not state the
  specimen, so a whole-blood INR coded `38875-1` imports too and exports as `6301-6`; only a result coded `34714-6` is
  kept apart.
- **CRP and hs-CRP** are two items, `body-blood-serum-crp` (`1988-5`) and `body-blood-serum-crp-hs` (`30522-7`, the
  high-sensitivity method): the printed test name or the code decides, never the value (plan 114 Q9).
