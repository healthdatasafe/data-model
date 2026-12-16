# Verified codes for coded lab results, round 2

The LOINC codes of results a hospital record carries and that have no item of their own (site-agents#81, 4.91.0):
drug levels, viral loads, serologies, blood gases, fusion transcripts, free light chains, lymphocyte subsets. A writer
of `lab-result/coded-v1` codes these results from these tables, so that every writer codes them the same way. The rules
are those of [BLOOD-CHEMISTRY.md](BLOOD-CHEMISTRY.md#results-with-no-item-of-their-own-lab-resultcoded-v1) (§ Results
with no item of their own, § Verified codes for frequent coded results, which holds round 1); the stream each result
goes to is in § Which coded stream there.

- **Checked** in loinc-db (LOINC 2.83, 2026-12-16): each code is ACTIVE, not replaced, its Long Common Name, property
  and system read, and owned by no item (tests `[LABT-5]`, `[LABT-7]`).
- **The code follows the printed unit and the specimen.** Mass and moles of one analyte are two codes; "in Blood" and
  "in Serum or Plasma" are two codes; a trough, a peak and an untimed level are three. A row applies only when the
  report states what the code states.
- **`unit`** is the UCUM code of LOINC's example unit (where LOINC gives none, or one no lab prints, a recommended one, said in the note): a result printed in
  another unit of the same property keeps its own UCUM code, and the value is stored as printed, never converted.
  `none`: a qualitative result, stored as `valueText` (and `valueCodes`, BLOOD-CHEMISTRY.md § Qualitative results).
- **The first three groups are `pack.labResultThemes.codes`**: each code has one theme, which decides its stream. The
  streams named are the blood ones; a code's theme holds for any specimen that has a stream for it. A code that is
  not listed follows the class rule of BLOOD-CHEMISTRY.md § Which coded stream (MICRO, ABXBACT and their panels: infection; DRUG/TOX, its panel and DRUGDOSE: drugs).
- **Two rows for one result** (a methodless code and a "by Immunoassay" one): take the methodless code unless the
  report or its source code states the method.
- **A screen printed as a figure** (an index, S/CO, UA/mL, with or without a verdict) takes the `[Units/volume]`
  code of its component, never the `[Presence]` one: `value` is the figure, `unit` its unit (`{Index_val}` for an
  index), and the verdict printed on the same line goes in `valueText` (and `valueCodes`) of the same event: one
  line, one event. The `[Presence]` code is for a line that prints a verdict and no figure. Where LOINC has no
  `[Units/volume]` code for the component, the line takes the one of the broader component when it states nothing
  false (a treponemal IgG + IgM index: `63464-2`), else the `[Presence]` code with `valueText` as printed and no
  `value`. The HIV screen has figure codes for two tests: `5223-3` (methodless `22357-8`) states antibodies only and
  is taken only when the report says so (a third-generation test); the index of the combined antigen and antibody
  test (fourth generation, the usual screen) is `58900-2`.
- **A figure with no unit printed** takes a quantitative code only when the unit is stated elsewhere for that line:
  by the report (a column header, the reference or detection limit, a footnote) or by the lab's source code for
  that date. `unit` is then that unit and `unitText` is omitted. It is never inferred from the size of the figure
  or from another report: copies/mL and UI/mL are two codes and do not convert. Otherwise the figure is not coded:
  the line stays in the source document and the importer reports it. A result printed as a word takes the
  `[Presence]` code.
- A code missing here is coded only after the same check; until then the result stays in the source document and the
  importer reports the gap.

<!-- theme: infection -->
## Infection tests

Theme `infection`, on `body-blood-infection-coded`: 139 codes.

### Viral loads and quantitative PCR

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| HIV 1 RNA [#/volume] (viral load) in Serum or Plasma by NAA with probe detection | HIV-1 ARN (charge virale), copies/mL | `{copies}/mL` | `20447-9` | The method (NAA) is in the code: every current viral load is one. Rank 722. A result below the limit stores the comparator (< 20). |
| HIV 1 RNA [Log #/volume] (viral load) in Serum or Plasma by NAA with probe detection | HIV-1 ARN, log copies/mL | `{log_copies}/mL` | `29541-0` | The log line of the same result: a second event, as the report has two lines. Never computed from the copies. |
| HIV 1 RNA [Units/volume] (viral load) in Serum or Plasma by NAA with probe detection | HIV-1 ARN, UI/mL | `[IU]/mL` | `62469-2` | Rare: only when the report prints international units. |
| Hepatitis B virus DNA [Units/volume] (viral load) in Serum or Plasma by NAA with probe detection | HBV ADN (charge virale), UI/mL | `[IU]/mL` | `42595-9` | The usual unit. Rank 1869. |
| Hepatitis B virus DNA [log units/volume] (viral load) in Serum or Plasma by NAA with probe detection | HBV ADN, log UI/mL | `{Log_IU}/mL` | `48398-2` | Log of the IU result. The log of copies is 45161-7 (not in this table). |
| Hepatitis B virus DNA [#/volume] (viral load) in Serum or Plasma by NAA with probe detection | HBV ADN, copies/mL | `{copies}/mL` | `29615-2` | Older reports print copies/mL. |
| Hepatitis C virus RNA [Units/volume] (viral load) in Serum or Plasma by NAA with probe detection | HCV ARN (charge virale), UI/mL | `k[IU]/mL` | `11011-4` | LOINC's example unit is k[IU]/mL; a result printed in UI/mL stores [IU]/mL. Rank 706. |
| Hepatitis C virus RNA [log units/volume] (viral load) in Serum or Plasma by NAA with probe detection | HCV ARN, log UI/mL | `{Log_IU}/mL` | `38180-6` | Log of the IU result. Copies exist too (20416-4, log 47252-2): not in this table. |
| Cytomegalovirus DNA [Units/volume] (viral load) in Serum or Plasma by NAA with probe detection | CMV ADN plasma (charge virale), UI/mL | `[IU]/mL` | `72493-0` | Plasma. Rank 938. Specimen trap: plasma and whole-blood loads are not comparable, so they are separate codes. |
| Cytomegalovirus DNA [log units/volume] (viral load) in Serum or Plasma by NAA with probe detection | CMV ADN plasma, log UI/mL | `{Log_IU}/mL` | `72494-8` | Log of the IU result. Log of copies is 54206-8 (not in this table). |
| Cytomegalovirus DNA [#/volume] (viral load) in Serum or Plasma by NAA with probe detection | CMV ADN plasma, copies/mL | `{copies}/mL` | `30247-1` | Plasma, in copies. |
| Cytomegalovirus DNA [Units/volume] (viral load) in Blood by NAA with probe detection | CMV ADN sang total (charge virale), UI/mL | `[IU]/mL` | `100675-8` | Whole blood. Unranked (recent code). |
| Cytomegalovirus DNA [log units/volume] (viral load) in Blood by NAA with probe detection | CMV ADN sang total, log UI/mL | `{Log_IU}/mL` | `100676-6` | Whole blood, log of the IU result. |
| Cytomegalovirus DNA [#/volume] (viral load) in Blood by NAA with probe detection | CMV ADN sang total, copies/mL | `{copies}/mL` | `29604-6` | Whole blood, in copies. Rank 1634. |
| Epstein Barr virus DNA [#/volume] (viral load) in Blood by NAA with probe detection | EBV ADN sang total (charge virale), copies/mL | `{copies}/mL` | `36923-1` | Whole blood, the usual specimen for EBV. Rank 2147. Log of copies is 100678-2 (not in this table). |
| Epstein Barr virus DNA [Units/volume] (viral load) in Blood by NAA with probe detection | EBV ADN sang total, UI/mL | `[IU]/mL` | `93840-7` | Whole blood, international units. |
| Epstein Barr virus DNA [log units/volume] (viral load) in Blood by NAA with probe detection | EBV ADN sang total, log UI/mL | `{Log_IU}/mL` | `93841-5` | Whole blood, log of the IU result. |
| Epstein Barr virus DNA [#/volume] (viral load) in Serum or Plasma by NAA with probe detection | EBV ADN plasma, copies/mL | `{copies}/mL` | `47982-4` | Plasma. Log of copies is 100677-4 (not in this table). |
| Epstein Barr virus DNA [Units/volume] (viral load) in Serum or Plasma by NAA with probe detection | EBV ADN plasma, UI/mL | `[IU]/mL` | `43730-1` | Plasma, international units. |
| BK virus DNA [#/volume] (viral load) in Serum or Plasma by NAA with probe detection | BK virus ADN plasma (charge virale), copies/mL | `{copies}/uL` | `41479-7` | LOINC's example unit is {copies}/uL; a result printed in copies/mL stores {copies}/mL. Rank 2310. BK viruria is a urine result (not a blood stream). |
| BK virus DNA [Units/volume] (viral load) in Serum or Plasma by NAA with probe detection | BK virus ADN plasma, UI/mL | `[IU]/mL` | `32284-2` | International units. |
| BK virus DNA [Log #/volume] (viral load) in Serum or Plasma by NAA with probe detection | BK virus ADN plasma, log copies/mL | `{Log_copies}/mL` | `44805-0` | Log of the copies result. |
| BK virus DNA [#/volume] (viral load) in Blood by NAA with probe detection | BK virus ADN sang total, copies/mL | `{copies}/mL` | `49345-2` | Whole blood. IU is 101341-6, log copies 100674-1 (not in this table). |
| Adenovirus DNA [#/volume] (viral load) in Serum or Plasma by NAA with probe detection | Adénovirus ADN plasma (charge virale), copies/mL | `{copies}/mL` | `49334-6` | Plasma. Log copies 66723-8, IU 106727-1 (not in this table). |
| Adenovirus DNA [#/volume] (viral load) in Blood by NAA with probe detection | Adénovirus ADN sang total, copies/mL | `{copies}/mL` | `49341-1` | Whole blood. |
| Herpes virus 6 DNA [#/volume] (viral load) in Serum or Plasma by NAA with probe detection | HHV-6 ADN plasma (charge virale), copies/mL | `{copies}/mL` | `49392-4` | LOINC names it Herpes virus 6 (HHV-6). |
| Herpes virus 6 DNA [#/volume] (viral load) in Blood by NAA with probe detection | HHV-6 ADN sang total, copies/mL | `{copies}/mL` | `49391-6` | Whole blood. A very high constant load can be chromosomally integrated HHV-6: the code does not say so. |
| Varicella zoster virus DNA [#/volume] (viral load) in Serum or Plasma by NAA with probe detection | VZV ADN plasma, copies/mL | `{copies}/mL` | `47003-9` | Whole blood is 92848-1 (not in this table). |
| Parvovirus B19 DNA [#/volume] (viral load) in Serum or Plasma by NAA with probe detection | Parvovirus B19 ADN (charge virale), copies/mL | `{copies}/mL` | `49434-4` | Whole blood is 49431-0 (not in this table). |
| Parvovirus B19 DNA [Units/volume] (viral load) in Serum or Plasma by NAA with probe detection | Parvovirus B19 ADN, UI/mL | `[IU]/mL` | `74420-1` | International units. Log IU is 74419-3 (not in this table). |
| Hepatitis E virus RNA [Units/volume] (viral load) in Serum or Plasma by NAA with probe detection | HEV ARN (charge virale), UI/mL | `[IU]/mL` | `69961-1` | Log IU is 78750-7 (not in this table). |

### Qualitative PCR

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| HIV 1 RNA [Presence] in Serum or Plasma by NAA with probe detection | HIV-1 ARN : détecté / non détecté | none | `25835-0` | A PCR printed as text takes a [Presence] code with valueText (and valueCodes on the detection scale). A viral load printed as text only (indétectable) takes this code, not the quantitative one. |
| Hepatitis B virus DNA [Presence] in Serum or Plasma by NAA with probe detection | HBV ADN : détecté / non détecté | none | `29610-3` | Whole blood is 5007-0 (not in this table). |
| Hepatitis C virus RNA [Presence] in Serum or Plasma by NAA with probe detection | HCV ARN : détecté / non détecté | none | `11259-9` | Rank 1104. |
| Cytomegalovirus DNA [Presence] in Serum or Plasma by NAA with probe detection | CMV ADN plasma : détecté / non détecté | none | `30246-3` | Plasma. |
| Cytomegalovirus DNA [Presence] in Blood by NAA with probe detection | CMV ADN sang total : détecté / non détecté | none | `4996-5` | Whole blood. |
| Epstein Barr virus DNA [Presence] in Serum or Plasma by NAA with probe detection | EBV ADN plasma : détecté / non détecté | none | `107925-0` | Plasma. Recent code, unranked. |
| Epstein Barr virus DNA [Presence] in Blood by NAA with probe detection | EBV ADN sang total : détecté / non détecté | none | `5002-1` | Whole blood. |
| BK virus DNA [Presence] in Serum or Plasma by NAA with probe detection | BK virus ADN plasma : détecté / non détecté | none | `32362-6` | Plasma. |
| BK virus DNA [Presence] in Blood by NAA with probe detection | BK virus ADN sang total : détecté / non détecté | none | `108108-2` | Whole blood. The methodless 63475-8 also exists (not in this table). |
| Adenovirus DNA [Presence] in Serum or Plasma by NAA with probe detection | Adénovirus ADN plasma : détecté / non détecté | none | `21055-9` | Plasma. |
| Adenovirus DNA [Presence] in Blood by NAA with probe detection | Adénovirus ADN sang total : détecté / non détecté | none | `86511-3` | Whole blood. |
| Herpes virus 6 DNA [Presence] in Serum or Plasma by NAA with probe detection | HHV-6 ADN plasma : détecté / non détecté | none | `107346-9` | Plasma. Recent code, unranked. |
| Herpes virus 6 DNA [Presence] in Blood by NAA with probe detection | HHV-6 ADN sang total : détecté / non détecté | none | `33941-6` | Whole blood. |
| Herpes simplex virus DNA [Presence] in Serum or Plasma by NAA with probe detection | HSV ADN plasma : détecté / non détecté | none | `44518-9` | Type not stated. Typed results: HSV-1 16953-2, HSV-2 16959-9 (rows below). |
| Herpes simplex virus DNA [Presence] in Blood by NAA with probe detection | HSV ADN sang total : détecté / non détecté | none | `34451-5` | Whole blood, type not stated. Typed in blood: 92870-5 (HSV-1), 92873-9 (HSV-2), not in this table. |
| Herpes simplex virus 1 DNA [Presence] in Serum or Plasma by NAA with probe detection | HSV-1 ADN : détecté / non détecté | none | `16953-2` | Plasma, HSV-1. |
| Herpes simplex virus 2 DNA [Presence] in Serum or Plasma by NAA with probe detection | HSV-2 ADN : détecté / non détecté | none | `16959-9` | Plasma, HSV-2. |
| Varicella zoster virus DNA [Presence] in Serum by NAA with probe detection | VZV ADN : détecté / non détecté | none | `8049-9` | The system is Serum (LOINC has no Serum or Plasma presence code for VZV DNA). |
| Varicella zoster virus DNA [Presence] in Blood by NAA with probe detection | VZV ADN sang total : détecté / non détecté | none | `29248-2` | Whole blood. |
| Parvovirus B19 DNA [Presence] in Serum by NAA with probe detection | Parvovirus B19 ADN : détecté / non détecté | none | `9572-9` | The system is Serum. |
| Parvovirus B19 DNA [Presence] in Blood by NAA with probe detection | Parvovirus B19 ADN sang total : détecté / non détecté | none | `50348-2` | Whole blood. |
| Hepatitis E virus RNA [Presence] in Serum or Plasma by NAA with probe detection | HEV ARN : détecté / non détecté | none | `90460-7` | Unranked. |

### Infection serology

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| Hepatitis B virus surface Ag [Presence] in Serum | Antigène HBs (AgHBs) : négatif / positif | none | `5195-3` | Methodless; the code to use when the report states no method. Rank 287. The surface ANTIGEN states infection; the surface ANTIBODY (anti-HBs) is immunity. |
| Hepatitis B virus surface Ag [Presence] in Serum or Plasma by Immunoassay | Antigène HBs (CMIA, ECLIA, ELISA) : négatif / positif | none | `5196-1` | When the report states an immunoassay. Rank 289. Listed so that an imported result under either code gets the theme. |
| Hepatitis B virus surface Ag [Units/volume] in Serum or Plasma by Immunoassay | AgHBs quantitatif, UI/mL | `[IU]/L` | `63557-3` | Quantitative HBsAg. LOINC's example unit is [IU]/L; a result printed in UI/mL stores [IU]/mL. |
| Hepatitis B virus surface Ag [Units/volume] in Serum | Antigène HBs (AgHBs), index (S/CO) ou UI/mL | `[IU]/L` | `58452-4` | Methodless; the code to use when the report states no method. An index stores {Index_val}; UI/mL stores [IU]/mL. Rank 5053. |
| Hepatitis B virus core Ab [Presence] in Serum | Anticorps anti-HBc totaux : négatif / positif | none | `16933-4` | Methodless. Anti-HBc states infection history (no vaccine gives it): infection, by the rule. |
| Hepatitis B virus core Ab [Presence] in Serum or Plasma by Immunoassay | Anticorps anti-HBc totaux (immunoanalyse) | none | `13952-7` | When the report states an immunoassay. Rank 725. |
| Hepatitis B virus core Ab [Units/volume] in Serum or Plasma by Immunoassay | Anticorps anti-HBc totaux (immunoanalyse), index (S/CO) | `[arb'U]/mL` | `106938-4` | The figure of the anti-HBc screen, when the report states an immunoassay; an index stores {Index_val}. Recent code, unranked: it replaces 5187-0 (in Serum, DEPRECATED as a duplicate, mapped to this code). |
| Hepatitis B virus core Ab [Units/volume] in Serum | Anticorps anti-HBc totaux, index | `[arb'U]/mL` | `22316-4` | Methodless; the code to use when the report states no method. An index stores {Index_val}. Rank 9343. |
| Hepatitis B virus core IgM Ab [Presence] in Serum | Anticorps anti-HBc IgM : négatif / positif | none | `31204-1` | Methodless. |
| Hepatitis B virus core IgM Ab [Presence] in Serum or Plasma by Immunoassay | Anticorps anti-HBc IgM (immunoanalyse) | none | `24113-3` | When the report states an immunoassay. Rank 606. |
| Hepatitis B virus core IgM Ab [Units/volume] in Serum or Plasma by Immunoassay | Anticorps anti-HBc IgM (immunoanalyse), index | `{Index_val}` | `5185-4` | The figure of the IgM screen, when the report states an immunoassay. Rank 1128. Methodless: 104785-1 (Serum or Plasma), 22319-8 (Serum), not in this table. |
| Hepatitis B virus e Ag [Presence] in Serum or Plasma by Immunoassay | Antigène HBe (AgHBe) : négatif / positif | none | `13954-3` | The methodless code is 31844-4 (Serum), not in this table. |
| Hepatitis B virus e Ag [Units/volume] in Serum by Immunoassay | Antigène HBe (AgHBe, immunoanalyse), index (S/CO) ou UI/mL | `[IU]/mL` | `5191-2` | When the report states an immunoassay. An index stores {Index_val}. The system is Serum (the presence code 13954-3 is Serum or Plasma). Rank 2080. |
| Hepatitis B virus e Ag [Units/volume] in Serum | Antigène HBe (AgHBe), index | `[arb'U]/mL` | `31845-1` | Methodless. An index stores {Index_val}. Rank 11888. |
| Hepatitis B virus e Ab [Presence] in Serum or Plasma by Immunoassay | Anticorps anti-HBe : négatif / positif | none | `13953-5` | The methodless code is 22320-6 (Serum), not in this table. |
| Hepatitis C virus Ab [Presence] in Serum | Anticorps anti-HCV (sérologie hépatite C) : négatif / positif | none | `16128-1` | Methodless. Rank 259. |
| Hepatitis C virus Ab [Presence] in Serum or Plasma by Immunoassay | Anticorps anti-HCV (immunoanalyse) | none | `13955-0` | When the report states an immunoassay. Rank 393. |
| Hepatitis C virus Ab [Units/volume] in Serum by Immunoassay | Anticorps anti-HCV (immunoanalyse), index (S/CO) | `{index_val}` | `5198-7` | The figure of the HCV screen, when the report states an immunoassay. LOINC writes this example unit in lower case ({index_val}). An index stores {Index_val}. Rank 1617. |
| Hepatitis C virus Ab [Units/volume] in Serum | Anticorps anti-HCV, index | `[arb'U]/mL` | `22327-1` | Methodless. An index stores {Index_val}. Rank 4305. |
| HIV 1+2 Ab+HIV1 p24 Ag [Presence] in Serum or Plasma by Immunoassay | Sérologie VIH 1+2 (Ac + Ag p24, test combiné de 4e génération) | none | `56888-1` | The 4th-generation screening test, for a verdict with no figure. Rank 224. The methodless twin 105080-6 is unranked (not in this table). |
| HIV 1+2 Ab+HIV1 p24 Ag [Units/volume] in Serum or Plasma by Immunoassay | VIH Ag/Ac combiné, index (S/CO) | `{Index_val}` | `58900-2` | The index of the combined test, printed alone or beside the verdict (value + valueText): the rule of the header. 56888-1 is for a verdict with no figure. LOINC has no methodless [Units/volume] code for the combined test: its index takes this code. |
| HIV 1+2 Ab [Units/volume] in Serum or Plasma by Immunoassay | Sérologie VIH 1+2, anticorps seuls (test de 3e génération), index | `[arb'U]/mL` | `5223-3` | Antibodies only, no p24 antigen: only when the report states so. The combined Ag/Ab test (4th generation), the usual screen, is 58900-2. An index stores {Index_val}. Rank 10614. |
| HIV 1+2 Ab [Units/volume] in Serum | Sérologie VIH 1+2 (anticorps seuls), index | `{index_val}` | `22357-8` | Methodless, antibodies only: as 5223-3, only when the report states an antibody-only test. LOINC writes this example unit in lower case ({index_val}). An index stores {Index_val}. Rank 4244. |
| HIV 1 p24 Ag [Presence] in Serum or Plasma by Immunoassay | Antigène p24 VIH-1 : négatif / positif | none | `18396-2` | The p24 antigen alone. |
| Treponema pallidum Ab [Presence] in Serum by Immunoassay | Sérologie syphilis, test tréponémique (EIA, CMIA) : négatif / positif | none | `24110-9` | Screening by immunoassay, total antibodies. |
| Treponema pallidum Ab [Units/volume] in Serum or Plasma by Immunoassay | Sérologie syphilis, test tréponémique (EIA, CMIA), index (S/CO) | `{Index_val}` | `63464-2` | The figure of the treponemal screen, total antibodies. LOINC has no [Units/volume] code for IgG + IgM: an IgG + IgM index takes this code (it states less, nothing false). Rank 10288. |
| Treponema pallidum Ab [Units/volume] in Serum | Sérologie syphilis (test tréponémique), index | `[arb'U]/mL` | `11597-2` | Methodless. An index stores {Index_val}. Rank 11868. |
| Treponema pallidum IgG+IgM Ab [Presence] in Serum or Plasma by Immunoassay | Syphilis IgG + IgM (dépistage) | none | `47236-5` | When the report states IgG + IgM, for a verdict with no figure: its index takes 63464-2. Rank 656. |
| Treponema pallidum Ab [Presence] in Serum by Hemagglutination | TPHA : négatif / positif | none | `8041-6` | TPHA only (hemagglutination). |
| Treponema pallidum Ab [Titer] in Serum by Hemagglutination | TPHA, titre (1:1280) | `{titer}` | `26009-1` | A titre stores valueText as printed (1:1280); value alone loses the form. |
| Treponema pallidum Ab [Presence] in Serum by Agglutination | TPPA : négatif / positif | none | `24312-1` | TPPA (particle agglutination). |
| Treponema pallidum Ab [Titer] in Serum or Plasma by Agglutination | TPPA, titre | `{titer}` | `71793-4` | TPPA titre. |
| Reagin Ab [Presence] in Serum by RPR | RPR : négatif / positif | none | `20507-0` | Non-treponemal test. Rank 250. |
| Reagin Ab [Titer] in Serum by RPR | RPR, titre (1:16) | `{titer}` | `31147-2` | RPR titre. |
| Reagin Ab [Presence] in Serum by VDRL | VDRL : négatif / positif | none | `5292-8` | Serum VDRL. A CSF VDRL is another specimen. |
| Reagin Ab [Titer] in Serum by VDRL | VDRL, titre | `{titer}` | `50690-7` | VDRL titre. |
| Cytomegalovirus IgG Ab [Presence] in Serum or Plasma by Immunoassay | CMV IgG : négatif / positif | none | `13949-3` | No CMV vaccine: an IgG is infection history, so infection by the rule, never immunity. |
| Cytomegalovirus IgG Ab [Units/volume] in Serum or Plasma by Immunoassay | CMV IgG, UA/mL ou U/mL | `[arb'U]/mL` | `5124-3` | Arbitrary units: [arb'U]/mL. Infection, as above. |
| Cytomegalovirus IgM Ab [Presence] in Serum or Plasma by Immunoassay | CMV IgM : négatif / positif | none | `24119-0` |  |
| Cytomegalovirus IgM Ab [Units/volume] in Serum or Plasma by Immunoassay | CMV IgM, index | `{Index_val}` | `5126-8` | Index. |
| Epstein Barr virus capsid IgG Ab [Presence] in Serum by Immunoassay | EBV VCA IgG : négatif / positif | none | `24114-1` | No EBV vaccine: infection history. |
| Epstein Barr virus capsid IgG Ab [Units/volume] in Serum by Immunoassay | EBV VCA IgG, U/mL | `[arb'U]/mL` | `5157-3` | Arbitrary units. |
| Epstein Barr virus capsid IgM Ab [Presence] in Serum by Immunoassay | EBV VCA IgM : négatif / positif | none | `24115-8` |  |
| Epstein Barr virus capsid IgM Ab [Units/volume] in Serum by Immunoassay | EBV VCA IgM, index ou U/mL | `{Index_val}` | `5159-9` | Index; a result printed in U/mL stores [arb'U]/mL. |
| Epstein Barr virus nuclear IgG Ab [Presence] in Serum by Immunoassay | EBV EBNA IgG : négatif / positif | none | `5156-5` | Quantitative EBNA IgG is 30083-0 by Immunoassay (next row); the methodless 31374-2 is not in this table. |
| Epstein Barr virus nuclear IgG Ab [Units/volume] in Serum by Immunoassay | EBV EBNA IgG, U/mL ou index | `[IU]/mL` | `30083-0` | By immunoassay. LOINC's example unit is [IU]/mL; a result printed in U/mL stores [arb'U]/mL, an index {Index_val}. No EBV vaccine: infection history. Rank 1272. The methodless code is 31374-2 (not in this table). |
| Herpes simplex virus 1+2 IgG Ab [Units/volume] in Serum by Immunoassay | HSV 1+2 IgG, index | `{Index_val}` | `27948-9` | Combined HSV-1 and HSV-2 IgG. Presence by immunoassay is 90461-5, methodless 36921-5 (not in this table). No vaccine: infection. |
| Herpes simplex virus 1+2 IgM Ab [Units/volume] in Serum by Immunoassay | HSV 1+2 IgM, index | `{Index_val}` | `41399-7` | Combined HSV-1 and HSV-2 IgM. Rank 1881. |
| Herpes simplex virus 1 IgG Ab [Presence] in Serum | HSV-1 IgG : négatif / positif | none | `17850-9` | Type-specific. |
| Herpes simplex virus 2 IgG Ab [Presence] in Serum | HSV-2 IgG : négatif / positif | none | `17851-7` | Type-specific. |
| Herpes virus 6 IgG Ab [Titer] in Serum by Immunofluorescence | HHV-6 IgG, titre (IFI, 1:80) | `{titer}` | `25416-9` | Immunofluorescence only. A titre stores valueText as printed. No vaccine: infection history. Rank 5227. |
| Herpes virus 6 IgM Ab [Titer] in Serum by Immunofluorescence | HHV-6 IgM, titre (IFI) | `{titer}` | `25417-7` | Immunofluorescence only. Rank 7344. |
| Parvovirus B19 IgG Ab [Titer] in Serum by Immunofluorescence | Parvovirus B19 IgG, titre (IFI) | `{titer}` | `25729-5` | Immunofluorescence only. No vaccine: infection history. Unranked. |
| Parvovirus B19 IgM Ab [Titer] in Serum by Immunofluorescence | Parvovirus B19 IgM, titre (IFI) | `{titer}` | `25730-3` | Immunofluorescence only. Unranked. |
| Toxoplasma gondii IgG Ab [Presence] in Serum by Immunoassay | Toxoplasmose IgG : négatif / positif | none | `40677-7` | No vaccine: infection history, even when read as protection in pregnancy. |
| Toxoplasma gondii IgG Ab [Units/volume] in Serum | Toxoplasmose IgG, UI/mL | `[arb'U]/mL` | `8039-0` | A result printed in UI/mL stores [IU]/mL. Methodless. |
| Toxoplasma gondii IgG Ab [Units/volume] in Serum or Plasma by Immunoassay | Toxoplasmose IgG (immunoanalyse), UI/mL | `[arb'U]/mL` | `5388-4` | When the report states an immunoassay; the methodless code is 8039-0. A result printed in UI/mL stores [IU]/mL. Rank 1974. |
| Toxoplasma gondii IgM Ab [Presence] in Serum | Toxoplasmose IgM : négatif / positif | none | `25542-2` |  |
| Toxoplasma gondii IgM Ab [Units/volume] in Serum | Toxoplasmose IgM, index | `[arb'U]/mL` | `8040-8` | An index stores {Index_val}. |
| Toxoplasma gondii IgM Ab [Units/volume] in Serum by Immunoassay | Toxoplasmose IgM (immunoanalyse), index | `{Index_val}` | `5390-0` | When the report states an immunoassay; the methodless code is 8040-8. Rank 3436. |
| Toxoplasma gondii IgA Ab [Units/volume] in Serum by Immunoassay | Toxoplasmose IgA, index ou UA/mL | `[arb'U]/mL` | `10723-5` | IgA (recent or congenital infection). An index stores {Index_val}. Rank 12788. |
| Varicella zoster virus IgM Ab [Presence] in Serum | VZV IgM : négatif / positif | none | `21597-0` | IgM counterpart of a vaccine serology: infection, by the rule. VZV IgG is immunity. |
| Varicella zoster virus IgM Ab [Units/volume] in Serum | VZV IgM, index | `[arb'U]/mL` | `8048-1` | Methodless. IgM: infection. An index stores {Index_val}. Rank 5450. |
| Varicella zoster virus IgM Ab [Units/volume] in Serum by Immunoassay | VZV IgM (immunoanalyse), index ou UA/mL | `[arb'U]/mL` | `5404-9` | When the report states an immunoassay. IgM: infection. LOINC gives two example units ([arb'U]/mL and {Index_val}); an index stores {Index_val}. Rank 2730. |
| Hepatitis A virus IgM Ab [Presence] in Serum or Plasma by Immunoassay | Hépatite A IgM (anti-HAV IgM) : négatif / positif | none | `13950-1` | IgM: infection. Hepatitis A IgG or total is immunity. The methodless code is 22314-9 (not in this table). |
| Hepatitis E virus IgG Ab [Presence] in Serum | Hépatite E IgG : négatif / positif | none | `14211-7` | No vaccine in Europe: infection history. |
| Hepatitis E virus IgM Ab [Presence] in Serum | Hépatite E IgM : négatif / positif | none | `14212-5` |  |
| Borrelia burgdorferi IgG Ab [Presence] in Serum | Borréliose (Lyme) IgG : négatif / positif | none | `22128-3` | Screening. Quantitative 7817-0 and the immunoblot 6320-6 are other codes (not in this table). |
| Borrelia burgdorferi IgM Ab [Presence] in Serum | Borréliose (Lyme) IgM : négatif / positif | none | `22135-8` | Screening. Quantitative 7818-8 and the immunoblot 6321-4 are other codes (not in this table). |
| Measles virus IgM Ab [Presence] in Serum | Rougeole IgM : négatif / positif | none | `21503-8` | IgM counterpart of a vaccine serology: infection. |
| Rubella virus IgM Ab [Presence] in Serum or Plasma by Immunoassay | Rubéole IgM : négatif / positif | none | `24116-6` | IgM counterpart of a vaccine serology: infection. The methodless code is 31616-6 (not in this table). |
| Mumps virus IgM Ab [Presence] in Serum | Oreillons IgM : négatif / positif | none | `22418-8` | IgM counterpart of a vaccine serology: infection. |
| SARS-CoV-2 (COVID-19) IgG Ab [Units/volume] in Serum or Plasma by Immunoassay | SARS-CoV-2 IgG, UA/mL ou BAU/mL | `[arb'U]/mL` | `94505-5` | The antigen is not in the code (anti-N states infection, anti-S can be vaccine): infection by the strict rule, never immunity. Rank 789. See doubts: LOINC 2.83 has no quantitative anti-spike IgG code. |
| SARS-CoV-2 (COVID-19) Ab [Units/volume] in Serum or Plasma by Immunoassay | SARS-CoV-2 anticorps totaux, U/mL ou BAU/mL | `[IU]/mL` | `94769-7` | Total antibodies, antigen not in the code: infection by the strict rule. See doubts. |
| Mycobacterium tuberculosis stimulated gamma interferon [Interpretation] in Blood Qualitative | QuantiFERON-TB Gold Plus / T-SPOT.TB : négatif / positif / indéterminé | none | `71773-6` | IGRA verdict, whatever the kit (QuantiFERON or T-SPOT): a cellular assay, filed with the serologies. Rank 451. valueText as printed; indéterminé has no valueCodes key. |
| Mycobacterium tuberculosis stimulated gamma interferon release by CD4+ T-cells [Units/volume] corrected for background in Blood | QuantiFERON TB1 - Nil, UI/mL | `[IU]/mL` | `64084-7` | The TB1 tube minus Nil. |
| Mycobacterium tuberculosis stimulated gamma interferon release by CD4+ and CD8+ T-cells [Units/volume] corrected for background in Blood | QuantiFERON TB2 - Nil, UI/mL | `[IU]/mL` | `88517-8` | The TB2 tube minus Nil. |
| Mitogen stimulated gamma interferon [Units/volume] corrected for background in Blood | QuantiFERON Mitogène - Nil, UI/mL | `[IU]/mL` | `71774-4` | The positive control of the IGRA; filed with its panel. T-SPOT spot counts are 74278-3 (ESAT-6) and 74277-5 (CFP10), not in this table. |

### Antigens and other markers of infection

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| Galactomannan Ag [Units/volume] in Serum or Plasma by Immunoassay | Antigène aspergillaire (galactomannane), index | `{Index_val}` | `44357-2` | The galactomannan index in serum (Platelia Aspergillus). LOINC has no Aspergillus Ag code in serum: galactomannan is the component. Rank 2038. The methodless twin is 35383-9 (not in this table). |
| Galactomannan Ag [Presence] in Serum or Plasma by Immunoassay | Antigène galactomannane : négatif / positif | none | `44099-0` | The verdict when printed as its own line. |
| Candida sp Ag [Units/volume] in Serum or Plasma by Immunoassay | Antigène mannane Candida, pg/mL | `[arb'U]/mL` | `27440-7` | Nearest code for the Candida mannan antigen: LOINC names no mannan. Doubt: the property is arbitrary units (ACnc) while labs print pg/mL (a mass concentration). Unranked. See § No code fits and doubts. |
| Candida sp Ag [Presence] in Serum | Antigène mannane Candida : négatif / positif | none | `16539-9` | The verdict of a Candida antigen test; mannan is not named in the code. |
| Candida sp Ab [Presence] in Serum | Anticorps anti-mannane Candida : négatif / positif | none | `26636-1` | Nearest code for anti-mannan antibodies (verdict only): the target antigen is not in the code. No quantitative Candida sp code exists (§ No code fits). An antibody, filed with the fungal antigens it is printed beside. |
| 1,3 beta glucan [Mass/volume] in Serum | (1,3)-bêta-D-glucane, pg/mL | `ng/mL` | `42176-8` | A result printed in pg/mL stores pg/mL. Rank 1834. Presence is 93812-6 (not in this table). |
| Cryptococcus sp Ag [Presence] in Serum | Antigène cryptocoque sérique : négatif / positif | none | `31790-9` | Serum. A CSF antigen is another specimen. |
| Cryptococcus sp Ag [Titer] in Serum | Antigène cryptocoque, titre | `{titer}` | `40768-4` | Titre, methodless. |

<!-- theme: immunity -->
## Immunity and vaccine response (the closed list)

Theme `immunity`, on `body-blood-immunity-coded`: 104 codes.

A method twin of a listed code (same component, so the same vaccine antigen and antibody class; same property and
scale; a blood system; another method or none) is listed with it, so that one person's vaccine serology is one
consent unit whichever code her lab sends. The exception is a method that reads a recent infection and not
protection (complement fixation), which stays `infection` like an IgM. A twin still missing is reported
like any other gap. A polio titre by complement fixation (`5282-9`, `5284-5`, `5286-0`) is not listed: it was a test
of recent infection, not a measure of protection, and stays `infection` by the class rule. Polio antibodies printed
in UI/mL take the `[Units/volume]` codes `7985-5` / `7986-3` / `7987-1` (one per type, method not stated; UI/mL
stores `[IU]/mL`); a titre (1:64) takes the titre codes. LOINC has no polio `[Units/volume]` code that states a
neutralisation.

### Vaccine serologies

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| Hepatitis B virus surface Ab [Units/volume] in Serum or Plasma by Immunoassay | Anticorps anti-HBs, mUI/mL ou UI/L | `m[IU]/mL` | `5193-8` | Vaccine antigen: immunity. A result printed in UI/L stores [IU]/L (same number as m[IU]/mL). Rank 747. |
| Hepatitis B virus surface Ab [Units/volume] in Serum | Anticorps anti-HBs, mUI/mL | `m[IU]/mL` | `16935-9` | Methodless; the code to use when the report states no method. Rank 376. |
| Hepatitis B virus surface Ab [Presence] in Serum by Immunoassay | Anticorps anti-HBs : négatif / positif | none | `10900-9` | Verdict only. Rank 538. |
| Hepatitis B virus surface Ab [Presence] in Serum | Anticorps anti-HBs : négatif / positif | none | `22322-2` | Verdict only, methodless. |
| Hepatitis B virus surface Ab [Units/volume] in Serum by Radioimmunoassay (RIA) | Anticorps anti-HBs (RIA), mUI/mL | `{Index_val}` | `5194-6` | Only when the report or its source code states a radioimmunoassay (old records). mUI/mL stores m[IU]/mL. Rank 3333. |
| Hepatitis B virus surface Ab [Presence] in Serum by Radioimmunoassay (RIA) | Anticorps anti-HBs (RIA) : négatif / positif | none | `39535-0` | Verdict only, radioimmunoassay (old records). Unranked. |
| Hepatitis B virus surface Ab [Presence] in Serum, Plasma or Blood by Rapid immunoassay | Anticorps anti-HBs, test rapide : négatif / positif | none | `75409-3` | Rapid test only (point of care). Rank 11788. |
| Clostridium tetani toxoid IgG Ab [Units/volume] in Serum or Plasma by Immunoassay | Anticorps antitétaniques IgG (anatoxine tétanique), UI/mL | `[arb'U]/mL` | `53935-3` | A result printed in UI/mL stores [IU]/mL. LOINC has no methodless units code for tetanus IgG (only timed --1st/2nd specimen codes and a mass code 99454-1, not in this table, and 58770-9 by Immunofluorescence, the next row). Rank 2538. |
| Clostridium tetani toxoid IgG Ab [Units/volume] in Serum by Immunofluorescence | Anticorps antitétaniques IgG (immunofluorescence), UI/mL | `[IU]/mL` | `58770-9` | Only when the report or its source code states immunofluorescence. Unranked. |
| Corynebacterium diphtheriae toxin IgG Ab [Units/volume] in Serum by Immunoassay | Anticorps antidiphtériques IgG (anatoxine diphtérique), UI/mL | `[IU]/mL` | `48654-8` | LOINC names the component toxin, not toxoid. Rank 4024. |
| Corynebacterium diphtheriae toxin IgG Ab [Units/volume] in Serum | Anticorps antidiphtériques IgG (anatoxine), UI/mL | `[arb'U]/mL` | `49189-4` | Methodless twin of 48654-8 (component: toxin). A result printed in UI/mL stores [IU]/mL. Unranked. |
| Corynebacterium diphtheriae IgG Ab [Units/volume] in Serum | Anticorps antidiphtériques IgG, UI/mL | `[arb'U]/mL` | `13227-4` | Methodless, antigen not qualified. A result printed in UI/mL stores [IU]/mL. Rank 3057. |
| Corynebacterium diphtheriae IgG Ab [Units/volume] in Serum by Immunoassay | Anticorps antidiphtériques IgG (immunoanalyse), UI/mL | `[arb'U]/mL` | `58787-3` | When the report states an immunoassay and does not qualify the antigen. A result printed in UI/mL stores [IU]/mL. Rank 14504. |
| Haemophilus influenzae B IgG Ab [Mass/volume] in Serum by Immunoassay | Anticorps anti-Haemophilus influenzae b IgG (anti-PRP), mg/L ou µg/mL | `ug/mL` | `11257-3` | Rank 3944. |
| Haemophilus influenzae B IgG Ab [Mass/volume] in Serum | Anticorps anti-Haemophilus influenzae b IgG, mg/L | `ng/mL` | `11256-5` | Methodless. LOINC's example unit is ng/mL; a result printed in mg/L stores mg/L. |
| Measles virus IgG Ab [Units/volume] in Serum by Immunoassay | Rougeole IgG, UA/mL, mUI/mL ou index | `[arb'U]/mL` | `5244-9` | An index stores {Index_val}; mUI/mL stores m[IU]/mL. Rank 1058. |
| Measles virus IgG Ab [Units/volume] in Serum | Rougeole IgG, UA/mL | `[arb'U]/mL` | `7962-4` | Methodless. |
| Measles virus IgG Ab [Presence] in Serum by Immunoassay | Rougeole IgG : négatif / positif | none | `35275-7` | Verdict only. Rank 1047. |
| Measles virus IgG Ab [Presence] in Serum | Rougeole IgG : négatif / positif | none | `20479-2` | Verdict only, methodless. |
| Mumps virus IgG Ab [Units/volume] in Serum by Immunoassay | Oreillons IgG, index ou UA/mL | `{index_val}` | `25418-5` | LOINC writes this example unit in lower case ({index_val}). An index stores {Index_val}. Rank 1189. Methodless units: 7966-5 (next row). |
| Mumps virus IgG Ab [Units/volume] in Serum | Oreillons IgG, index ou UA/mL | `{Index_val}` | `7966-5` | Methodless; the code to use when the report states no method. Rank 1576. |
| Mumps virus IgG Ab [Presence] in Serum by Immunoassay | Oreillons IgG : négatif / positif | none | `6476-6` | Verdict only. |
| Mumps virus IgG Ab [Presence] in Serum | Oreillons IgG : négatif / positif | none | `22415-4` | Verdict only, methodless. |
| Rubella virus IgG Ab [Units/volume] in Serum | Rubéole IgG, UI/mL | `[IU]/mL` | `8014-3` | Methodless; the code to use when the report states no method. Rank 664. |
| Rubella virus IgG Ab [Units/volume] in Serum or Plasma by Immunoassay | Rubéole IgG (immunoanalyse), UI/mL | `[arb'U]/mL` | `5334-8` | A result printed in UI/mL stores [IU]/mL. Rank 534. |
| Rubella virus IgG Ab [Presence] in Serum | Rubéole IgG : négatif / positif (immunisée / non immunisée) | none | `25514-1` | Verdict only, methodless. Rank 499. |
| Rubella virus IgG Ab [Presence] in Serum or Plasma by Immunoassay | Rubéole IgG (immunoanalyse) : négatif / positif (immunisée / non immunisée) | none | `40667-8` | Verdict only, when the report states an immunoassay. Rank 1222. |
| Rubella virus IgG Ab [Presence] in Serum by Latex agglutination | Rubéole IgG (agglutination latex) : négatif / positif | none | `63462-6` | Latex agglutination only (old records). Unranked. |
| Varicella zoster virus IgG Ab [Units/volume] in Serum by Immunoassay | Varicelle-zona (VZV) IgG, mUI/mL ou index | `[arb'U]/mL` | `5403-1` | VZV IgG is on the whitelist (a vaccine exists), whether the antibody comes from the vaccine or from chickenpox. mUI/mL stores m[IU]/mL. Rank 1163. |
| Varicella zoster virus IgG Ab [Units/volume] in Serum | VZV IgG, mUI/mL | `[arb'U]/mL` | `8047-3` | Methodless. |
| Varicella zoster virus IgG Ab [Units/volume] in Serum by Immunofluorescence | VZV IgG (immunofluorescence), index ou UA/mL | `[arb'U]/mL` | `17763-4` | Only when the report or its source code states immunofluorescence. An index stores {Index_val}. Rank 885, above the two other units codes (5403-1 rank 1163, 8047-3 rank 2376). |
| Varicella zoster virus IgG Ab [Presence] in Serum by Immunoassay | VZV IgG : négatif / positif | none | `15410-4` | Verdict only. Rank 1256. |
| Varicella zoster virus IgG Ab [Presence] in Serum | VZV IgG : négatif / positif | none | `19162-7` | Verdict only, methodless. Rank 644. |
| Varicella zoster virus IgG Ab [Presence] in Serum by Immunofluorescence | VZV IgG (immunofluorescence) : négatif / positif | none | `41512-5` | Verdict only, immunofluorescence. Unranked. |
| Hepatitis A virus Ab [Presence] in Serum by Immunoassay | Anticorps anti-HAV totaux : négatif / positif | none | `13951-9` | Total antibodies (IgG + IgM): on the whitelist as hepatitis A total. Rank 687. The IgM alone is infection. |
| Hepatitis A virus Ab [Presence] in Serum | Anticorps anti-HAV totaux : négatif / positif | none | `20575-7` | Total antibodies, methodless. |
| Hepatitis A virus IgG Ab [Presence] in Serum | Hépatite A IgG : négatif / positif | none | `32018-4` | IgG, methodless. Rank 1737. |
| Hepatitis A virus IgG Ab [Presence] in Serum by Immunoassay | Hépatite A IgG (immunoanalyse) : négatif / positif | none | `40724-7` | IgG by immunoassay. |
| Hepatitis A virus IgG Ab [Units/volume] in Serum by Immunoassay | Hépatite A IgG, mUI/mL | `[arb'U]/mL` | `5179-7` | mUI/mL stores m[IU]/mL. |
| Hepatitis A virus IgG Ab [Units/volume] in Serum | Hépatite A IgG, mUI/mL | `[arb'U]/mL` | `22313-1` | Methodless; the code to use when the report states no method. mUI/mL stores m[IU]/mL. Rank 13689. |
| Hepatitis A virus IgG Ab [Units/volume] in Serum by Radioimmunoassay (RIA) | Hépatite A IgG (RIA), mUI/mL | `[arb'U]/mL` | `5180-5` | Radioimmunoassay only (old records). mUI/mL stores m[IU]/mL. Unranked. |
| Polio virus 1 neutralizing antibody [Titer] in Serum by Neutralization test | Anticorps neutralisants antipoliovirus type 1, titre (1:64) | `{titer}` | `5281-1` | A titre stores valueText as printed. |
| Polio virus 2 neutralizing antibody [Titer] in Serum by Neutralization test | Anticorps neutralisants antipoliovirus type 2, titre | `{titer}` | `5283-7` |  |
| Polio virus 3 neutralizing antibody [Titer] in Serum by Neutralization test | Anticorps neutralisants antipoliovirus type 3, titre | `{titer}` | `5285-2` |  |
| Polio virus 1 Ab [Titer] in Serum | Anticorps antipoliovirus type 1, titre | `{titer}` | `22446-9` | Method not stated (not said to be a neutralisation). |
| Polio virus 2 Ab [Titer] in Serum | Anticorps antipoliovirus type 2, titre | `{titer}` | `22448-5` | Method not stated. |
| Polio virus 3 Ab [Titer] in Serum | Anticorps antipoliovirus type 3, titre | `{titer}` | `22450-1` | Method not stated. |
| Polio virus 1 Ab [Units/volume] in Serum | Anticorps antipoliovirus type 1, UI/mL | `[arb'U]/mL` | `7985-5` | A figure in units per volume; a titre (1:64) takes 22446-9 or 5281-1. A result printed in UI/mL stores [IU]/mL. Method not stated: LOINC has no polio [Units/volume] code that states a neutralisation or an immunoassay. Rank 16688. |
| Polio virus 2 Ab [Units/volume] in Serum | Anticorps antipoliovirus type 2, UI/mL | `[arb'U]/mL` | `7986-3` | As type 1 (7985-5). Unranked. |
| Polio virus 3 Ab [Units/volume] in Serum | Anticorps antipoliovirus type 3, UI/mL | `[arb'U]/mL` | `7987-1` | As type 1 (7985-5). Rank 18078. |
| SARS-CoV-2 (COVID-19) S protein IgG Ab [Presence] in Serum or Plasma by Immunoassay | SARS-CoV-2 IgG anti-S (anti-spike) : négatif / positif | none | `99597-7` | The only spike-specific IgG code in LOINC 2.83, and it is a verdict. Unranked. A quantitative anti-S IgG has no code of its own. |
| SARS-CoV-2 (COVID-19) S protein RBD neutralizing antibody [Units/volume] in Serum or Plasma by Immunoassay | SARS-CoV-2 anticorps neutralisants anti-RBD, UI/mL | `[IU]/mL` | `98734-7` | Neutralising antibodies to the spike RBD (surrogate neutralisation by immunoassay), not a binding IgG. Unranked. |
| Streptococcus pneumoniae IgG Ab [Mass/volume] in Serum by Immunoassay | Anticorps antipneumococciques IgG (23 valences, global), mg/L | `mg/L` | `43236-9` | Pneumococcal IgG with no serotype stated (response to the 23-valent polysaccharide mix), by immunoassay: the usual European result. |
| Streptococcus pneumoniae IgG Ab [Mass/volume] in Serum | Anticorps antipneumococciques IgG, mg/L | `ug/dL` | `46205-1` | Methodless twin. LOINC's example unit is ug/dL; a result printed in mg/L stores mg/L. Unranked. |
| Streptococcus pneumoniae IgG Ab [Units/volume] in Serum | Anticorps antipneumococciques IgG, U/mL | `[arb'U]/mL` | `8031-7` | When printed in arbitrary units. Methodless. |
| Streptococcus pneumoniae IgG Ab [Units/volume] in Serum by Immunoassay | Anticorps antipneumococciques IgG (immunoanalyse), U/mL | `[arb'U]/mL` | `5368-6` | When the report states an immunoassay and prints arbitrary units. Unranked. |

### Pneumococcal serotype IgG

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| Streptococcus pneumoniae Danish serotype 1 IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 1 IgG, mg/L ou µg/mL | `ug/mL` | `85954-6` | Methodless serotype codes, all MCnc in Serum: the code to use when the report states no method. Each serotype also has a by Immunoassay twin (the second half of this table) and --1st/2nd specimen (pre/post vaccine) codes, which are not in this table. mg/L stores mg/L. |
| Streptococcus pneumoniae Danish serotype 2 IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 2 IgG, mg/L | `ug/mL` | `86039-5` | In the 23-valent vaccine. |
| Streptococcus pneumoniae Danish serotype 3 IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 3 IgG, mg/L | `ug/mL` | `86080-9` |  |
| Streptococcus pneumoniae Danish serotype 4 IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 4 IgG, mg/L | `ug/mL` | `86107-0` |  |
| Streptococcus pneumoniae Danish serotype 5 IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 5 IgG, mg/L | `ug/mL` | `86130-2` |  |
| Streptococcus pneumoniae Danish serotype 6A IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 6A IgG, mg/L | `ug/mL` | `86136-9` |  |
| Streptococcus pneumoniae Danish serotype 6B IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 6B IgG, mg/L | `ug/mL` | `27118-9` |  |
| Streptococcus pneumoniae Danish serotype 7F IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 7F IgG, mg/L | `ug/mL` | `25296-5` |  |
| Streptococcus pneumoniae Danish serotype 8 IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 8 IgG, mg/L | `ug/mL` | `86147-6` |  |
| Streptococcus pneumoniae Danish serotype 9N IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 9N IgG, mg/L | `ug/mL` | `86169-0` |  |
| Streptococcus pneumoniae Danish serotype 9V IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 9V IgG, mg/L | `ug/mL` | `30153-1` |  |
| Streptococcus pneumoniae Danish serotype 10A IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 10A IgG, mg/L | `ug/mL` | `86098-1` |  |
| Streptococcus pneumoniae Danish serotype 11A IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 11A IgG, mg/L | `ug/mL` | `86122-9` |  |
| Streptococcus pneumoniae Danish serotype 12F IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 12F IgG, mg/L | `ug/mL` | `85977-7` |  |
| Streptococcus pneumoniae Danish serotype 14 IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 14 IgG, mg/L | `ug/mL` | `85991-8` |  |
| Streptococcus pneumoniae Danish serotype 15B IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 15B IgG, mg/L | `ug/mL` | `40973-0` |  |
| Streptococcus pneumoniae Danish serotype 17F IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 17F IgG, mg/L | `ug/mL` | `86009-8` |  |
| Streptococcus pneumoniae Danish serotype 18C IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 18C IgG, mg/L | `ug/mL` | `27395-3` | Not 18F (86016-3), another serotype. |
| Streptococcus pneumoniae Danish serotype 19A IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 19A IgG, mg/L | `ug/mL` | `40974-8` |  |
| Streptococcus pneumoniae Danish serotype 19F IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 19F IgG, mg/L | `ug/mL` | `86024-7` |  |
| Streptococcus pneumoniae Danish serotype 20A IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 20 IgG, mg/L | `ug/mL` | `86045-2` | LOINC 2.83 has serotype 20A only, no plain serotype 20: a report printing serotype 20 takes this code: the 23-valent vaccine's serotype 20 is 20A. |
| Streptococcus pneumoniae Danish serotype 22F IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 22F IgG, mg/L | `ug/mL` | `86052-8` |  |
| Streptococcus pneumoniae Danish serotype 23F IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 23F IgG, mg/L | `ug/mL` | `86064-3` |  |
| Streptococcus pneumoniae Danish serotype 33F IgG Ab [Mass/volume] in Serum | Pneumocoque sérotype 33F IgG, mg/L | `ug/mL` | `40969-8` |  |
| Streptococcus pneumoniae Danish serotype 1 IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 1 IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `85955-3` | The by Immunoassay twins, all MCnc in Serum: when the report or its source code states an immunoassay; the methodless code is 85954-6. mg/L stores mg/L. Rank 5865. |
| Streptococcus pneumoniae Danish serotype 2 IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 2 IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86038-7` | When the report or its source code states an immunoassay; the methodless code is 86039-5. |
| Streptococcus pneumoniae Danish serotype 3 IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 3 IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86081-7` | When the report or its source code states an immunoassay; the methodless code is 86080-9. |
| Streptococcus pneumoniae Danish serotype 4 IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 4 IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86108-8` | When the report or its source code states an immunoassay; the methodless code is 86107-0. |
| Streptococcus pneumoniae Danish serotype 5 IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 5 IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86129-4` | When the report or its source code states an immunoassay; the methodless code is 86130-2. |
| Streptococcus pneumoniae Danish serotype 6A IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 6A IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86138-5` | When the report or its source code states an immunoassay; the methodless code is 86136-9. |
| Streptococcus pneumoniae Danish serotype 6B IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 6B IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `40905-2` | When the report or its source code states an immunoassay; the methodless code is 27118-9. |
| Streptococcus pneumoniae Danish serotype 7F IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 7F IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `40911-0` | When the report or its source code states an immunoassay; the methodless code is 25296-5. |
| Streptococcus pneumoniae Danish serotype 8 IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 8 IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86148-4` | When the report or its source code states an immunoassay; the methodless code is 86147-6. |
| Streptococcus pneumoniae Danish serotype 9N IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 9N IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86166-6` | When the report or its source code states an immunoassay; the methodless code is 86169-0. |
| Streptococcus pneumoniae Danish serotype 9V IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 9V IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `40926-8` | When the report or its source code states an immunoassay; the methodless code is 30153-1. |
| Streptococcus pneumoniae Danish serotype 10A IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 10A IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86099-9` | When the report or its source code states an immunoassay; the methodless code is 86098-1. |
| Streptococcus pneumoniae Danish serotype 11A IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 11A IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86123-7` | When the report or its source code states an immunoassay; the methodless code is 86122-9. |
| Streptococcus pneumoniae Danish serotype 12F IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 12F IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `85974-4` | When the report or its source code states an immunoassay; the methodless code is 85977-7. |
| Streptococcus pneumoniae Danish serotype 14 IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 14 IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `85992-6` | When the report or its source code states an immunoassay; the methodless code is 85991-8. |
| Streptococcus pneumoniae Danish serotype 15B IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 15B IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `47356-1` | When the report or its source code states an immunoassay; the methodless code is 40973-0. |
| Streptococcus pneumoniae Danish serotype 17F IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 17F IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86010-6` | When the report or its source code states an immunoassay; the methodless code is 86009-8. |
| Streptococcus pneumoniae Danish serotype 18C IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 18C IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `40913-6` | When the report or its source code states an immunoassay; the methodless code is 27395-3. Not 18F (86017-1 by Immunoassay), another serotype. LOINC gives two example units (ug/mL and ng/mL). |
| Streptococcus pneumoniae Danish serotype 19A IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 19A IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `40915-1` | When the report or its source code states an immunoassay; the methodless code is 40974-8. |
| Streptococcus pneumoniae Danish serotype 19F IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 19F IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86021-3` | When the report or its source code states an immunoassay; the methodless code is 86024-7. A serotype 19 printed with no subtype: § No code fits. |
| Streptococcus pneumoniae Danish serotype 20A IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 20 IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86046-0` | When the report or its source code states an immunoassay; the methodless code is 86045-2. A report printing serotype 20 takes this code when it states an immunoassay (the note of 86045-2). |
| Streptococcus pneumoniae Danish serotype 22F IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 22F IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86053-6` | When the report or its source code states an immunoassay; the methodless code is 86052-8. |
| Streptococcus pneumoniae Danish serotype 23F IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 23F IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `86061-9` | When the report or its source code states an immunoassay; the methodless code is 86064-3. |
| Streptococcus pneumoniae Danish serotype 33F IgG Ab [Mass/volume] in Serum by Immunoassay | Pneumocoque sérotype 33F IgG (immunoanalyse), mg/L ou µg/mL | `ug/mL` | `47349-6` | When the report or its source code states an immunoassay; the methodless code is 40969-8. |

<!-- theme: drugs -->
## Drug levels and toxicology

Theme `drugs`, on `body-blood-drugs-coded`: 63 codes.

### Therapeutic drug levels

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| Tacrolimus [Mass/volume] in Blood | Tacrolimus (FK506), µg/L ou ng/mL | `ng/mL` | `11253-2` | Whole blood. Printed µg/L stores ug/L (same number as ng/mL). Use when the report does not say trough. LOINC also has 32721-3 in Serum or Plasma (not the usual specimen). Rank 228. |
| Tacrolimus [Mass/volume] in Blood --trough | Tacrolimus résiduel (T0, taux résiduel), µg/L | `ng/mL` | `77348-1` | Only when the report states a trough (résiduel, T0, C0). |
| cycloSPORINE [Mass/volume] in Blood | Ciclosporine, µg/L ou ng/mL | `ng/mL` | `3520-4` | Whole blood, timing not stated. The molar codes exist only with a method (108279-1 by LC/MS/MS, 78920-6 by Immunoassay): not in this table. |
| cycloSPORINE [Mass/volume] in Blood --trough | Ciclosporine résiduelle (C0), µg/L | `ug/L` | `53828-0` | Trough (C0). |
| cycloSPORINE [Mass/volume] in Blood --2 hours post dose | Ciclosporine C2 (2 h après la prise), µg/L | `ug/L` | `32997-9` | C2 level. |
| Sirolimus [Mass/volume] in Blood | Sirolimus (rapamycine), µg/L | `ng/mL` | `29247-4` | Whole blood. LOINC has no trough code in Blood (72676-0 is Plasma): a trough takes this code. |
| Everolimus [Mass/volume] in Blood | Évérolimus, µg/L | `ng/mL` | `50544-6` | Whole blood. The only trough code in Blood states a method (77349-9, by LC/MS/MS): a trough with no method stated takes this code. |
| Mycophenolate [Mass/volume] in Serum or Plasma | Acide mycophénolique (MPA), mg/L | `ug/mL` | `23905-3` | Plasma. Trough 72667-9, molar 70211-8 and the AUC codes exist: not in this table. |
| Methotrexate [Moles/volume] in Serum or Plasma | Méthotrexate, µmol/L | `umol/L` | `14836-1` | The usual European unit. Rank 1073. Timed codes (--2nd specimen ...) exist; the hour after infusion (H24, H48, H72) is not in the code. |
| Methotrexate [Mass/volume] in Serum or Plasma | Méthotrexate, mg/L | `ug/mL` | `3793-7` | Mass unit only. |
| Busulfan [Mass/volume] in Serum or Plasma | Busulfan, ng/mL ou µg/L | `ng/mL` | `15363-5` | A single level. The pharmacokinetic series (timed post-infusion codes 934xx, 1072xx) and the AUC (107284-2, 93476-0) are other codes: not in this table. |
| Vancomycin [Mass/volume] in Serum or Plasma | Vancomycine, mg/L | `ug/mL` | `20578-1` | Timing not stated, or a continuous infusion (plateau). Printed mg/L stores mg/L. Molar codes exist (31012-8, trough 39797-6, peak 39796-8): not in this table. |
| Vancomycin [Mass/volume] in Serum or Plasma --trough | Vancomycine résiduelle (vallée), mg/L | `ug/mL` | `4092-3` | Trough. Rank 365. |
| Vancomycin [Mass/volume] in Serum or Plasma --peak | Vancomycine pic, mg/L | `ug/mL` | `4090-7` | Peak. |
| Gentamicin [Mass/volume] in Serum or Plasma | Gentamicine, mg/L | `mg/L` | `35668-3` | Timing not stated. Molar 47109-4 (trough 22747-0, peak 22746-2) and the extended-interval codes (31091-2, 31092-0, 31093-8) exist: not in this table. |
| Gentamicin [Mass/volume] in Serum or Plasma --trough | Gentamicine résiduelle (vallée), mg/L | `mg/L` | `3665-7` | Trough. |
| Gentamicin [Mass/volume] in Serum or Plasma --peak | Gentamicine pic, mg/L | `mg/L` | `3663-2` | Peak. |
| Amikacin [Mass/volume] in Serum or Plasma | Amikacine, mg/L | `mg/L` | `35669-1` | Timing not stated. Molar 56628-1 exists: not in this table. |
| Amikacin [Mass/volume] in Serum or Plasma --trough | Amikacine résiduelle (vallée), mg/L | `mg/L` | `3321-7` | Trough. |
| Amikacin [Mass/volume] in Serum or Plasma --peak | Amikacine pic, mg/L | `mg/L` | `3319-1` | Peak. |
| Tobramycin [Mass/volume] in Serum or Plasma | Tobramycine, mg/L | `mg/L` | `35670-9` | Timing not stated. Molar 50927-3 exists: not in this table. |
| Tobramycin [Mass/volume] in Serum or Plasma --trough | Tobramycine résiduelle (vallée), mg/L | `mg/L` | `4059-2` | Trough. |
| Tobramycin [Mass/volume] in Serum or Plasma --peak | Tobramycine pic, mg/L | `mg/L` | `4057-6` | Peak. |
| Teicoplanin [Mass/volume] in Serum or Plasma | Teicoplanine, mg/L | `mg/L` | `4043-6` | Timing not stated. Unranked in LOINC (rank 0). |
| Teicoplanin [Mass/volume] in Serum or Plasma --trough | Teicoplanine résiduelle, mg/L | `mg/L` | `34379-8` | Trough. Peak is 34378-0 (not in this table). |
| Voriconazole [Mass/volume] in Serum or Plasma | Voriconazole, mg/L | `ug/mL` | `38370-3` | Timing not stated. |
| Voriconazole [Mass/volume] in Serum or Plasma --trough | Voriconazole résiduel, mg/L | `ug/mL` | `73676-9` | Trough. |
| Posaconazole [Mass/volume] in Serum or Plasma | Posaconazole, mg/L | `ug/mL` | `53731-6` | LOINC has no trough code: a trough takes this code. |
| Itraconazole [Mass/volume] in Serum or Plasma | Itraconazole, mg/L | `ug/mL` | `10989-2` | The parent drug alone. The active metabolite is 18337-6; the sum is 27081-9 (not in this table). |
| Hydroxyitraconazole [Mass/volume] in Serum or Plasma | Hydroxy-itraconazole, mg/L | `ug/mL` | `18337-6` | Metabolite, printed beside itraconazole. |
| Fluconazole [Mass/volume] in Serum or Plasma | Fluconazole, mg/L | `ug/mL` | `10987-6` | No trough or peak code in LOINC. |
| Isavuconazole [Mass/volume] in Serum or Plasma | Isavuconazole, mg/L | `mg/L` | `106687-7` | Recent code, unranked (rank 0). |
| Valproate [Mass/volume] in Serum or Plasma | Acide valproïque (valproate), mg/L | `ug/mL` | `4086-5` | Total valproate. Free valproate is 4087-3 (not in this table). |
| Valproate [Moles/volume] in Serum or Plasma | Acide valproïque, µmol/L | `umol/L` | `14946-8` | Molar unit (Swiss labs). |
| levETIRAcetam [Mass/volume] in Serum or Plasma | Lévétiracétam, mg/L | `ug/mL` | `30471-7` |  |
| levETIRAcetam [Moles/volume] in Serum or Plasma | Lévétiracétam, µmol/L | `umol/L` | `48347-9` | Unit recommended: LOINC's example unit is mol/L, which no lab prints. |
| lamoTRIgine [Mass/volume] in Serum or Plasma | Lamotrigine, mg/L | `ug/mL` | `6948-4` |  |
| lamoTRIgine [Moles/volume] in Serum or Plasma | Lamotrigine, µmol/L | `umol/L` | `25458-1` | Molar unit. |
| carBAMazepine [Mass/volume] in Serum or Plasma | Carbamazépine, mg/L | `ug/mL` | `3432-2` | Total carbamazepine; the free fraction and the epoxide have other codes. |
| carBAMazepine [Moles/volume] in Serum or Plasma | Carbamazépine, µmol/L | `umol/L` | `14639-9` | Molar unit. |
| Phenytoin [Mass/volume] in Serum or Plasma | Phénytoïne, mg/L | `ug/mL` | `3968-5` | Total phenytoin. Free phenytoin is 3969-3 (not in this table). |
| Phenytoin [Moles/volume] in Serum or Plasma | Phénytoïne, µmol/L | `umol/L` | `14877-5` | Molar unit. |
| PHENobarbital [Mass/volume] in Serum or Plasma | Phénobarbital, mg/L | `ug/mL` | `3948-7` |  |
| PHENobarbital [Moles/volume] in Serum or Plasma | Phénobarbital, µmol/L | `umol/L` | `14874-2` | Molar unit. |
| Lacosamide [Mass/volume] in Serum or Plasma | Lacosamide, mg/L | `ug/mL` | `59297-2` | LOINC has no molar code for lacosamide in serum. |
| Lithium [Moles/volume] in Serum or Plasma | Lithium (lithiémie), mmol/L | `mmol/L` | `14334-7` | Rank 922. Erythrocyte lithium is another analyte (not this code). |
| Digoxin [Mass/volume] in Serum or Plasma | Digoxine, µg/L ou ng/mL | `ng/mL` | `10535-3` |  |
| Digoxin [Moles/volume] in Serum or Plasma | Digoxine, nmol/L | `nmol/L` | `14698-5` | Molar unit. |
| Theophylline [Mass/volume] in Serum or Plasma | Théophylline, mg/L | `ug/mL` | `4049-3` | Molar 14915-3 exists (rank 0): not in this table. |
| Amiodarone [Mass/volume] in Serum or Plasma | Amiodarone, mg/L | `ug/mL` | `3330-8` | The parent drug. Desethylamiodarone is 6774-4, molar 15099-5 (not in this table). |
| Imatinib mesylate [Mass/volume] in Serum or Plasma | Imatinib (taux résiduel), ng/mL ou µg/L | `ng/mL` | `57844-3` | Unit recommended: LOINC's example unit is g/L, which no lab prints. The component is named imatinib mesylate. Unranked. Nilotinib and dasatinib have no code (§ No code fits). |

### Toxicology

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| Ethanol [Mass/volume] in Serum or Plasma | Éthanol (alcoolémie), g/L | `mg/dL` | `5643-2` | Printed g/L stores g/L. Rank 281. A per mille by mass (g/kg) is another property: not this code. |
| Ethanol [Mass/volume] in Blood | Éthanol sang total, g/L | `mg/dL` | `5640-8` | Whole blood (forensic samples). Serum and whole-blood values differ: pick the code by the specimen printed. |
| Ethanol [Moles/volume] in Serum or Plasma | Éthanol, mmol/L | `mmol/L` | `14719-9` | Molar unit (Swiss labs). |
| Ethanol [Moles/volume] in Blood | Éthanol sang total, mmol/L | `mmol/L` | `15120-9` | Molar unit, whole blood. |
| Acetaminophen [Mass/volume] in Serum or Plasma | Paracétamol, mg/L | `ug/mL` | `3298-7` | Rank 369. The hours since ingestion are not in the code. |
| Acetaminophen [Moles/volume] in Serum or Plasma | Paracétamol, µmol/L | `umol/L` | `14581-3` | Molar unit. |
| Salicylates [Mass/volume] in Serum or Plasma | Salicylés (salicylémie), mg/L | `mg/dL` | `4024-6` | Printed mg/L stores mg/L. |
| Salicylates [Moles/volume] in Serum or Plasma | Salicylés, mmol/L | `mmol/L` | `14909-6` | Molar unit. |
| Lead [Mass/volume] in Venous blood | Plomb sanguin (plombémie), µg/L | `ug/dL` | `77307-7` | Venous sample, the usual one. Printed µg/L stores ug/L. The unspecified-blood mass code 5671-3 is DISCOURAGED (replaced by this code and 10368-9): never use it. |
| Lead [Mass/volume] in Capillary blood | Plombémie capillaire, µg/L | `ug/dL` | `10368-9` | Finger-stick screening only. |
| Lead [Moles/volume] in Blood | Plombémie, µmol/L | `umol/L` | `14807-2` | Molar unit; the specimen is unspecified blood (LOINC has no venous molar code). |
| Cotinine [Mass/volume] in Serum or Plasma | Cotinine, µg/L ou ng/mL | `ng/mL` | `10365-5` | Serum cotinine. Urine cotinine is another specimen (not a blood stream). |

<!-- theme: none -->
## No theme

On `body-blood-coded`: 87 codes, verified for writers, not in the pack table.

### Blood gases and analyser results

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| pH of Arterial blood | pH (gaz du sang artériel) | `[pH]` | `2744-1` | Pick every blood-gas code by the sample printed: artériel, veineux, capillaire, or not stated (the in Blood code). Rank 184. |
| pH of Venous blood | pH (gaz du sang veineux) | `[pH]` | `2746-6` |  |
| pH of Capillary blood | pH (gaz du sang capillaire) | `[pH]` | `2745-8` |  |
| pH of Blood | pH (gaz du sang, prélèvement non précisé) | `[pH]` | `11558-4` | Sample not stated. |
| pH of Arterial blood adjusted to patient's actual temperature | pH corrigé à la température du patient (artériel) | `[pH]` | `33254-4` | Temperature-adjusted line (pH(T)). Venous 39486-6, capillary 39485-8 (not in this table). |
| pH of Blood adjusted to patient's actual temperature | pH corrigé à la température (prélèvement non précisé) | `[pH]` | `49701-6` | Temperature-adjusted, sample not stated. |
| Carbon dioxide [Partial pressure] in Arterial blood | pCO2 artérielle (PaCO2), mmHg ou kPa | `mm[Hg]` | `2019-8` | A result printed in kPa stores kPa (same code). |
| Carbon dioxide [Partial pressure] in Venous blood | pCO2 veineuse, mmHg ou kPa | `mm[Hg]` | `2021-4` |  |
| Carbon dioxide [Partial pressure] in Capillary blood | pCO2 capillaire, mmHg ou kPa | `mm[Hg]` | `2020-6` |  |
| Carbon dioxide [Partial pressure] in Blood | pCO2 (prélèvement non précisé), mmHg ou kPa | `mm[Hg]` | `11557-6` | Sample not stated. |
| Carbon dioxide [Partial pressure] adjusted to patient's actual temperature in Arterial blood | pCO2 corrigée à la température (artériel) | `mm[Hg]` | `32771-8` | Temperature-adjusted (pCO2(T)). Venous 40619-9, capillary 40620-7 (not in this table). |
| Carbon dioxide [Partial pressure] adjusted to patient's actual temperature in Blood | pCO2 corrigée à la température (non précisé) | `mm[Hg]` | `34705-4` | Temperature-adjusted, sample not stated. |
| Oxygen [Partial pressure] in Arterial blood | pO2 artérielle (PaO2), mmHg ou kPa | `mm[Hg]` | `2703-7` |  |
| Oxygen [Partial pressure] in Venous blood | pO2 veineuse, mmHg ou kPa | `mm[Hg]` | `2705-2` |  |
| Oxygen [Partial pressure] in Capillary blood | pO2 capillaire, mmHg ou kPa | `mm[Hg]` | `2704-5` |  |
| Oxygen [Partial pressure] in Blood | pO2 (prélèvement non précisé), mmHg ou kPa | `mm[Hg]` | `11556-8` | Sample not stated. Rank 45. |
| Oxygen [Partial pressure] adjusted to patient's actual temperature in Arterial blood | pO2 corrigée à la température (artériel) | `mm[Hg]` | `19255-9` | Temperature-adjusted (pO2(T)). Venous 19258-3, capillary 19256-7 (not in this table). |
| Oxygen [Partial pressure] adjusted to patient's actual temperature in Blood | pO2 corrigée à la température (non précisé) | `mm[Hg]` | `19254-2` | Temperature-adjusted, sample not stated. |
| Bicarbonate [Moles/volume] in Arterial blood | Bicarbonates (HCO3-) artériels, mmol/L | `mmol/L` | `1960-4` | The calculated actual bicarbonate of a gas analysis. A chemistry bicarbonate or total CO2 on serum is another analyte (never this code). |
| Bicarbonate [Moles/volume] in Venous blood | Bicarbonates (HCO3-) veineux, mmol/L | `mmol/L` | `14627-4` |  |
| Bicarbonate [Moles/volume] in Capillary blood | Bicarbonates (HCO3-) capillaires, mmol/L | `mmol/L` | `1961-2` |  |
| Bicarbonate [Moles/volume] in Blood | Bicarbonates (HCO3-), prélèvement non précisé, mmol/L | `mmol/L` | `1959-6` | Sample not stated. |
| Bicarbonate [Moles/volume] standard in Arterial blood | Bicarbonates standard, mmol/L | `mmol/L` | `19230-2` | Only when the report says standard. Venous 19232-8 (not in this table). |
| Base excess in Arterial blood by calculation | Excès de base (BE) artériel, mmol/L | `mmol/L` | `1925-7` | A negative value is a base deficit: stored signed, as printed. |
| Base excess in Venous blood by calculation | Excès de base veineux, mmol/L | `mmol/L` | `1927-3` |  |
| Base excess in Capillary blood by calculation | Excès de base capillaire, mmol/L | `mmol/L` | `1926-5` |  |
| Base excess in Blood by calculation | Excès de base (prélèvement non précisé), mmol/L | `mmol/L` | `11555-0` | Sample not stated. |
| Base excess standard in Arterial blood by calculation | Excès de base standard (SBE, BEecf), mmol/L | `mmol/L` | `19235-1` | Only when the report says standard (extracellular fluid). Venous 19237-7 (not in this table). |
| Oxygen saturation in Arterial blood | Saturation en oxygène artérielle (SaO2), % | `%` | `2708-6` | A blood-gas SaO2. Not the pulse oximetry SpO2, which the pulse-oximetry item owns under 59408-5 (it only emits 2708-6 beside it, alsoEmit, and never imports it). Stored as printed (97.5 with %), not as a fraction. |
| Oxygen saturation in Venous blood | Saturation veineuse en oxygène (SvO2), % | `%` | `2711-0` | Class HEMODYN.MOLEC, not CHEM. |
| Oxygen saturation in Capillary blood | Saturation en oxygène capillaire, % | `%` | `2709-4` | Class HEMODYN.MOLEC. |
| Oxygen saturation in Blood | Saturation en oxygène (prélèvement non précisé), % | `%` | `20564-1` | Sample not stated. Class HEMODYN.MOLEC. The calculated variant is 2713-6 (not in this table). |
| Lactate [Moles/volume] in Arterial blood | Lactate artériel, mmol/L | `mmol/L` | `2518-9` | Whole-blood lactate of a gas analyser. A plasma lactate from the chemistry lab is another specimen. |
| Lactate [Moles/volume] in Venous blood | Lactate veineux, mmol/L | `mmol/L` | `2519-7` |  |
| Lactate [Moles/volume] in Capillary blood | Lactate capillaire, mmol/L | `mmol/L` | `19239-3` |  |
| Lactate [Moles/volume] in Blood | Lactate sang total (prélèvement non précisé), mmol/L | `mmol/L` | `32693-4` | Sample not stated. Mass codes exist (59032-3 in Blood): not in this table. |
| Calcium.ionized [Moles/volume] in Arterial blood | Calcium ionisé artériel, mmol/L | `mmol/L` | `34581-9` |  |
| Calcium.ionized [Moles/volume] in Venous blood | Calcium ionisé veineux, mmol/L | `mmol/L` | `41645-3` |  |
| Calcium.ionized [Moles/volume] in Capillary blood | Calcium ionisé capillaire, mmol/L | `mmol/L` | `41644-6` |  |
| Calcium.ionized [Moles/volume] in Blood | Calcium ionisé sang total, mmol/L | `mmol/L` | `1994-3` | Sample not stated. Rank 204. The pH 7.4-adjusted value is 47598-8 and the serum one 1995-0 (not in this table). |
| Sodium [Moles/volume] in Blood | Sodium sang total (gaz du sang), mmol/L | `mmol/L` | `2947-0` | Whole-blood sodium of a gas analyser: never the serum sodium item (BLOOD-CHEMISTRY.md). Sample not stated. |
| Sodium [Moles/volume] in Arterial blood | Sodium artériel (gaz du sang), mmol/L | `mmol/L` | `32717-1` |  |
| Sodium [Moles/volume] in Venous blood | Sodium veineux (gaz du sang), mmol/L | `mmol/L` | `39791-9` | Only for a gas-analyser result on venous whole blood: a serum sodium drawn from a vein is the item. |
| Potassium [Moles/volume] in Blood | Potassium sang total (gaz du sang), mmol/L | `mmol/L` | `6298-4` | Whole-blood potassium of a gas analyser: never the serum potassium item. Sample not stated. |
| Potassium [Moles/volume] in Arterial blood | Potassium artériel (gaz du sang), mmol/L | `mmol/L` | `32713-0` |  |
| Potassium [Moles/volume] in Venous blood | Potassium veineux (gaz du sang), mmol/L | `mmol/L` | `39789-3` | Only for a gas-analyser result on venous whole blood. |
| Glucose [Moles/volume] in Blood | Glucose sang total (gaz du sang), mmol/L | `mmol/L` | `15074-8` | Whole-blood glucose of a gas analyser. Not a glucometer reading (the capillary glucometer item owns 14743-9 and 41653-7) and not a serum glucose (the fasting and random items). |
| Glucose [Mass/volume] in Blood | Glucose sang total (gaz du sang), g/L ou mg/dL | `mg/dL` | `2339-0` | Mass unit. Rank 52 in the US because point-of-care devices are coded with it: here only for a whole-blood result that is not a glucometer reading. g/L stores g/L. |
| Glucose [Moles/volume] in Arterial blood | Glucose artériel (gaz du sang), mmol/L | `mmol/L` | `39481-7` | Mass twin 41651-1 (not in this table). |
| Glucose [Moles/volume] in Venous blood | Glucose veineux sang total (gaz du sang), mmol/L | `mmol/L` | `39480-9` | Only for a gas-analyser result on venous whole blood. Mass twin 41652-9 (not in this table). |
| Carboxyhemoglobin/Hemoglobin.total in Arterial blood | Carboxyhémoglobine (HbCO) artérielle, % | `%` | `2030-5` | Class CHEM, NOT DRUG/TOX: by the class rule it is not a drugs result, so it stays with the co-oximetry of the blood gas. Stored as printed in %. |
| Carboxyhemoglobin/Hemoglobin.total in Venous blood | Carboxyhémoglobine (HbCO) veineuse, % | `%` | `2032-1` | Class CHEM, not DRUG/TOX. |
| Carboxyhemoglobin/Hemoglobin.total in Blood | Carboxyhémoglobine (HbCO), % | `%` | `20563-3` | Sample not stated. Class CHEM, not DRUG/TOX. Methemoglobin has the same shape (2614-6, 2615-3, 2617-9), not in this table. |

### Free light chains and monoclonal component

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| Kappa light chains.free [Mass/volume] in Serum | Chaînes légères libres kappa sériques, mg/L | `mg/L` | `36916-5` | FREE light chains only; total kappa is another analyte. Rank 522. Urine free light chains are another specimen. |
| Lambda light chains.free [Mass/volume] in Serum or Plasma | Chaînes légères libres lambda sériques, mg/L | `mg/L` | `33944-0` | The system is Serum or Plasma, while the kappa code is Serum: both are the usual pair. Rank 509. |
| Kappa light chains.free/Lambda light chains.free [Mass Ratio] in Serum | Rapport kappa/lambda libres | `{ratio}` | `48378-4` | Written {ratio}, never 1. Only when the lab printed it. Rank 787. |
| Protein.monoclonal [Mass/volume] in Serum or Plasma by Electrophoresis | Pic monoclonal (composant monoclonal), g/L | `g/dL` | `33358-3` | The monoclonal component quantified on the electrophoresis. g/L stores g/L. Rank 1123. With several peaks, LOINC has per-band codes (51435-6 band 1, 35559-4 band 2): not in this table. |
| Protein.monoclonal/Protein.total in Serum or Plasma by Electrophoresis | Pic monoclonal, % des protéines totales | `%` | `33647-9` | The peak as a share of total protein. |

### Fusion transcripts and allele burdens (somatic)

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| t(9;22)(q34.1;q11)(ABL1,BCR) b2a2+b3a2 fusion transcript/control transcript (International Scale) [# Ratio] in Blood or Tissue by Molecular genetics method | BCR-ABL1/ABL1 (p210, transcrit majeur), % IS | `%` | `69380-4` | Somatic. The p210 (major, b2a2 + b3a2 = e13a2 + e14a2) ratio on the International Scale. Rank 5224. The system is Blood or Tissue: a bone-marrow result is not a blood stream. |
| t(9;22)(q34.1;q11)(ABL1,BCR) b2a2+b3a2 fusion transcript/control transcript [# Ratio] in Blood or Tissue by Molecular genetics method | BCR-ABL1/ABL1 (p210), % (hors échelle internationale) | `%` | `55147-3` | Somatic. The p210 ratio NOT on the International Scale: never mix its series with 69380-4. |
| t(9;22)(q34.1;q11)(ABL1,BCR) fusion transcript/control transcript [# Ratio] in Blood or Tissue by Molecular genetics method | BCR-ABL1/ABL1, ratio (transcrit non précisé) | `{ratio}` | `46434-7` | Somatic. Breakpoint not stated. A result printed in % stores %. |
| t(9;22)(q34.1;q11)(ABL1,BCR) e1a2 fusion transcript/control transcript [# Ratio] in Blood or Tissue by Molecular genetics method | BCR-ABL1 p190 (transcrit mineur, e1a2), % | `%` | `52132-8` | Somatic. The p190 (minor, e1a2) ratio; no International Scale exists for it. |
| t(9;22)(q34.1;q11)(ABL1,BCR) b2a2+b3a2 fusion transcript [Presence] in Blood or Tissue by Molecular genetics method | BCR-ABL1 p210 : détecté / non détecté | none | `42714-6` | Somatic. Qualitative p210. The LOINC property is Arb, not PrThr. |
| t(9;22)(q34.1;q11)(ABL1,BCR) e1a2 fusion transcript [Presence] in Blood or Tissue by Molecular genetics method | BCR-ABL1 p190 : détecté / non détecté | none | `49795-8` | Somatic. Qualitative p190. |
| t(9;22)(q34.1;q11)(ABL1,BCR) fusion transcript [Presence] in Blood or Tissue by Molecular genetics method | BCR-ABL1 (transcrit de fusion) : détecté / non détecté | none | `21821-4` | Somatic. Breakpoint not stated. |
| t(15;17)(q24.1;q21.1)(PML,RARA) fusion transcript/control transcript [# Ratio] in Blood or Tissue by Molecular genetics method | PML-RARA/ABL1, ratio ou % | `{ratio}` | `72274-4` | Somatic. Isoform not stated (bcr1 72216-5, bcr2 72215-7, bcr3 72214-0 exist, not in this table). A result printed in % stores %. Unranked. |
| t(15;17)(q24.1;q21.1)(PML,RARA) fusion transcript [Presence] in Blood or Tissue by Molecular genetics method | PML-RARA : détecté / non détecté | none | `21551-7` | Somatic. Qualitative. |
| JAK2 gene.p.Val617Phe mutant/Normal in Blood or Tissue by Molecular genetics method | JAK2 V617F, charge allélique, % | `%` | `53761-3` | Somatic (acquired) mutation, quantitative allele burden. Not a fusion transcript. Its class MOLPATH.MUT is the class of the germline tests of § Never on a coded lab stream: the class cannot tell them apart, only this table can. |
| JAK2 gene p.Val617Phe [Presence] in Blood or Tissue by Molecular genetics method | Mutation JAK2 V617F : détectée / non détectée | none | `43399-5` | Somatic (acquired) mutation, qualitative. Class MOLPATH.MUT, as above. |

### Donor chimerism

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| Recipient cells identified in Blood or Tissue by Molecular genetics method --post transplant | Chimérisme sang total : % receveur | `%` | `112447-8` | Somatic sense: the result is a share of cells, not a genotype of the person. It states the RECIPIENT share; French reports print the donor share, which has no code (§ No code fits). Never store 100 minus the printed figure. Unranked, class BLDBK. |
| CD3 cells recipient derived/Cells.CD3 in Blood by Molecular genetics method --post bone marrow transplant | Chimérisme fraction CD3+ (lymphocytes T) : % receveur | `%` | `103156-6` | Recipient share in the CD3 fraction; the donor share has no code. Unranked. |
| Cells.CD33.recipient derived/Cells.CD33 in Blood --post bone marrow transplant | Chimérisme fraction CD33+ (myéloïde) : % receveur | `%` | `103160-8` | Recipient share in the CD33 fraction. Unranked. |
| Cells.CD15.recipient derived/Cells.CD15 in Blood --post bone marrow transplant | Chimérisme fraction CD15+ (granulocytes) : % receveur | `%` | `103158-2` | Recipient share in the CD15 fraction. Unranked. |

### Lymphocyte subsets beyond CD3, CD4, CD8

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| CD19 cells/cells in Blood | Lymphocytes B CD19+, % des lymphocytes | `%` | `8117-4` | As in round 1: a % of the lymphocytes, stored as printed; a % of another population is not this code. Rank 1322. |
| CD19 cells [#/volume] in Blood | Lymphocytes B CD19+, /mm³ ou /µL | `/uL` | `8116-6` | Rank 997. CD20 B cells are other codes (8119-0, 9558-8), not in this table. |
| CD3-CD16+CD56+ (Natural killer) cells/cells in Blood | Cellules NK CD3-CD16+CD56+, % des lymphocytes | `%` | `8112-5` | For a report that states CD3- gating. |
| CD3-CD16+CD56+ (Natural killer) cells [#/volume] in Blood | Cellules NK CD3-CD16+CD56+, /mm³ | `/uL` | `9728-7` | |
| CD16+CD56+ cells/cells in Blood | Cellules NK CD16+CD56+, % des lymphocytes | `%` | `18267-5` | For a report that prints CD16+CD56+ with no CD3- stated. Rank 1379 (more used than the CD3- code). |
| CD16+CD56+ cells [#/volume] in Blood | Cellules NK CD16+CD56+, /mm³ | `/uL` | `20402-4` | No CD3- stated. Rank 1383. |
| CD3+HLA-DR+ cells/Cells in Blood | Lymphocytes T activés CD3+HLA-DR+, % | `%` | `17136-3` | Activated T cells. HLA-DR here is a surface activation marker, not HLA typing: not a constitutional result. Unranked. CD8+HLA-DR+ is 13337-1 (not in this table). |
| CD3+HLA-DR+ cells [#/volume] in Blood | Lymphocytes T activés CD3+HLA-DR+, /mm³ | `/uL` | `26568-6` | Activated T cells, count. |
| CD57 cells/cells in Blood | Cellules CD57+, % | `%` | `8134-9` | CD57+ with no co-marker stated. |
| CD57 cells [#/volume] in Blood | Cellules CD57+, /mm³ | `/uL` | `21017-9` | CD57+ with no co-marker stated. |
| CD3+CD57+ cells/cells in Blood | Lymphocytes T CD3+CD57+, % | `%` | `51286-3` | CD57+ T cells. CD8+CD57+ and CD8-CD57+ have their own codes (18350-9, 61121-0, 61122-8), not in this table. |
| CD3+CD57+ cells [#/volume] in Blood | Lymphocytes T CD3+CD57+, /mm³ | `/uL` | `50640-2` | CD57+ T cells, count. |

### Other

| Result (LOINC long common name) | As printed (French reports) | `unit` | LOINC | Note |
|---|---|---|---|---|
| Megakaryocytes/Leukocytes in Blood | Mégacaryocytes (frottis sanguin), % des leucocytes | `%` | `19252-6` | Megakaryocytes on a blood smear, as a % of leukocytes (a line of the manual differential). A count per 100 leukocytes is the same number. |
| Megakaryocytes [Presence] in Blood by Light microscopy | Mégacaryocytes circulants : présence / absence | none | `101376-2` | Megakaryocytes on a blood smear printed as text (occurrence scale). Unranked. Micromegakaryocytes are 51645-0 (not in this table). |

<!-- theme: end -->
## Never on a coded lab stream

A germline or constitutional genetic result belongs to the `genetics` root ([GENETICS.md](GENETICS.md)), which a `*`
grant never reaches: a `genetics-variant` when it is a tested variant; HLA typing has no item yet and stays in the
source document. LOINC files such tests in the same classes as the somatic markers above, so the class does not
tell them apart. Examples, each ACTIVE in LOINC 2.83 and deliberately in no table:

- F5 gene p.Arg506Gln [Presence] in Blood or Tissue by Molecular genetics method (LOINC 21668-9, class MOLPATH.MUT): germline / constitutional result (factor V Leiden)
- F5 gene mutations found [Identifier] in Blood or Tissue by Targeted gene mutation analysis Nominal (LOINC 21667-1, class MOLPATH.MUT): germline / constitutional result (factor V)
- F2 gene c.20210G>A [Genotype] in Blood or Tissue by Molecular genetics method Nominal (LOINC 24475-6, class MOLPATH.MUT): germline / constitutional result (prothrombin G20210A)
- HFE gene.p.Cys282Tyr [Presence] in Blood or Tissue by Molecular genetics method (LOINC 21695-2, class MOLPATH.MUT): germline / constitutional result (hemochromatosis C282Y)
- HFE gene p.His63Asp [Presence] in Blood or Tissue by Molecular genetics method (LOINC 21696-0, class MOLPATH.MUT): germline / constitutional result (hemochromatosis H63D)
- CFTR gene mutations found [Identifier] in Blood or Tissue by Targeted gene mutation analysis Nominal (LOINC 21654-9, class MOLPATH.MUT): germline / constitutional result (cystic fibrosis)
- MTHFR gene c.677C>T [Genotype] in Blood or Tissue by Molecular genetics method Nominal (LOINC 28005-7, class MOLPATH.MUT): germline / constitutional result (MTHFR C677T)
- HLA-B27 [Presence] (LOINC 4821-5, class HLA): germline / constitutional result (HLA typing); system Bld/Tiss
- HLA-A [Type] (LOINC 13298-5, class HLA): germline / constitutional result (HLA typing)

## No code fits

Searched in loinc-db 2.83. Such a result is coded in the writer's own code system (BLOOD-CHEMISTRY.md § Results with no
item of their own), on the stream its nature gives it, or stays in the source document:

- **Donor chimerism after allogeneic transplant, printed as % donor (whole blood, CD3 fraction)**: No result code for the donor share in the recipient's blood. LOINC 2.83 codes the RECIPIENT share only (112447-8 whole blood or tissue, 103156-6 CD3, 103160-8 CD33, 103158-2 CD15, all unranked); the donor-named members of the panels are observations on the donor's own specimen (system XXX^Donor or Bld^Donor). A report printing % donneur stays in the source document, or is coded with the writer's own code system; never 100 minus the figure.
- **Th17 lymphocytes (CD4+ IL-17+, CCR6+CD161+)**: No code in LOINC 2.83.
- **Candida mannan antigen, quantitative in pg/mL**: No code names mannan. Nearest: 27440-7 Candida sp Ag [Units/volume] by Immunoassay (property ACnc, arbitrary units, unranked) and 16539-9 [Presence]. No mass-concentration (MCnc) Candida antigen code exists, so a pg/mL figure has no code of the right property.
- **Candida anti-mannan antibodies, quantitative (AU/mL)**: No anti-mannan code and no quantitative Candida sp antibody code. Only verdict or titre codes on Candida sp (26636-1 presence, 43067-8 titre, 40825-2 IgG titre) and Candida albicans codes whose antigen and isotype are not the assay's (22163-0 Ab units, 51539-5 IgG presence). The verdict can take 26636-1; the AU/mL figure has no code.
- **Aspergillus antigen named as such in serum**: No Aspergillus Ag code in serum; the galactomannan codes ARE the answer (44357-2 index, 44099-0 presence, 35383-9 methodless index).
- **Nilotinib, dasatinib (and ponatinib, ruxolitinib) drug levels**: No code in LOINC 2.83. Imatinib alone has one (57844-3).
- **SARS-CoV-2 anti-spike IgG, quantitative (BAU/mL)**: No quantitative code that names the spike. Spike-specific codes: 99597-7 S protein IgG [Presence] and the RBD neutralising antibody codes (98734-7 units, 98732-1 titre, 96603-6 presence). The quantitative IgG codes (94505-5, 96742-2 mass) and the total antibody code (94769-7) do not state the antigen.
- **Pneumococcal serotype 20 IgG (plain 20, as printed for the 23-valent vaccine)**: No plain serotype 20 code: only serotype 20A (86045-2 methodless, 86046-0 by Immunoassay), which a report printing serotype 20 takes: the 23-valent vaccine's serotype 20 is 20A.
- **Pneumococcal serotype 19 IgG with no subtype printed**: No plain serotype 19 code: LOINC's four are DEPRECATED as ambiguous (22547-4, 9457-3, 27390-4, 27230-2), each mapped to a 19F code, as LOINC maps its other old type numbers (26 to 6B, 51 to 7F, 56 to 18C). Unlike serotype 20, the vaccines have two serotypes 19 (19A and 19F), so the vaccine does not settle it. The line takes 19F (86024-7, 86021-3 by Immunoassay) only when the panel itself settles it: it also prints a 19A line, or it prints the old type numbers LOINC maps (26, 51 or 56). Otherwise it stays in the source document and the importer reports it: coded in the writer's own code system it would be filed as an infection test, apart from the other serotypes of its panel.
- **CMV or EBV DNA (any viral load) printed as a figure with no unit**: No code is neutral between copies/mL and UI/mL: every quantitative code states the property (CMV in Serum or Plasma: 30247-1 copies, 72493-0 UI; EBV in Blood: 36923-1 copies, 93840-7 UI), and the two methodless CMV codes (105880-9 [Units/volume], 105879-1 [log units/volume], Serum or Plasma, unranked) state units, not "unit unknown". The figure takes a quantitative code only when the report or the lab's source code states the unit (the rule of the header); otherwise it stays in the source document and the importer reports it. A result printed as a word (non détecté, indétectable) takes the [Presence] code.
- **Lead, mass concentration in blood with the sample not stated**: 5671-3 is DISCOURAGED (mapped to 77307-7 venous and 10368-9 capillary). A plombémie with no sample stated takes the venous code.
- **Sirolimus or everolimus trough in whole blood, method not stated**: No methodless trough code in Blood (sirolimus: 72676-0 is Plasma; everolimus: 77349-9 is by LC/MS/MS, 72671-1 is Plasma). A trough takes the untimed Blood code (29247-4, 50544-6).

