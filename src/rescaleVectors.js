// Shared test vectors for a rescaled value (4.101.0, D28; documentation/PROVENANCE.md § clientData.hdsRescaledFrom,
// BLOOD-CHEMISTRY.md § Units): the decimal shift on the printed digits, the UCUM reading a writer matches a print by,
// the reader's check of a stored key, and whole printed lines with the event a writer stores. Published as
// test-vectors/rescale.json. hds-lib (shiftDecimal, ucumUnitKey) runs them in its CI; any other writer or reader
// (hds-reader-engine, hds-fhir-js) may run the same cases. Checked against a reference implementation and the loaded items in tests/rescaleLoincContract.test.js.

const C = (u) => 'concentration/' + u;

const vectors = {
  $id: 'https://model.datasafe.dev/test-vectors/rescale.json',
  title: 'HDS rescale test vectors',
  description: 'Cases every writer and reader of a rescaled value runs (documentation/PROVENANCE.md § clientData.hdsRescaledFrom). shiftDecimal: value is a decimal string (dot decimal, optional exponent e or E, as String(number) gives it), k the exponent of the entry\'s factor 10^k; result is the decimal point moved k places on the digits, written without exponent, with no leading zero but the one before the point, no trailing zero after it and no point when integral; a leading - is kept. Never a float product (1.15 × 100 is 114.99999999999999). ucumReading: two UCUM codes read as one unit (same) or not, by the importer\'s reading (hds-lib ucumUnitKey; the metre m is read since 4.107.0, so cm is 10*-2.m, while min and [in_i] stay as written); mcg is not UCUM. readerCheck: a stored event carrying the key, against the items of the pack of the same version (a case may flip when a later pack adds an entry); valid is whether a reader shows "printed …" (an entry of the item\'s number.rescale whose from reads as unit and whose to is type, and content equal to value shifted by its k), else it ignores the key. write: a printed line on an item and the event its writer stores, against the items of the pack of the same version (refRange limits shifted on their printed digits, text as printed; a range printed in another unit is text only; a comparator kept, its printed limit in value; a unit the item offers is stored as printed, with no key; the unit an option offers is the unit it stores, so on a scaled-quantity item such as body-height (FHIR renders length/m in cm × 100) a print in m is stored as printed and a print in cm is rescaled, never stored as 175 on length/m).',
  shiftDecimal: [
    { value: '4.35', k: -1, result: '0.435' },
    { value: '1.85', k: 2, result: '185' },
    { value: '1.15', k: 2, result: '115' },
    { value: '0.29', k: 2, result: '29' },
    { value: '0.95', k: 2, result: '95' },
    { value: '2.50', k: 2, result: '250' },
    { value: '125', k: -1, result: '12.5' },
    { value: '13.2', k: -1, result: '1.32' },
    { value: '8.5', k: -1, result: '0.85' },
    { value: '5', k: -1, result: '0.5' },
    { value: '100', k: -2, result: '1' },
    { value: '0.07', k: -1, result: '0.007' },
    { value: '0.001', k: 3, result: '1' },
    { value: '0', k: 2, result: '0' },
    { value: '1e-7', k: 2, result: '0.00001' },
    { value: '1.5e3', k: -2, result: '15' },
    { value: '2.5E-2', k: 1, result: '0.25' },
    { value: '12.34', k: -9, result: '0.00000001234' },
    { value: '3', k: 9, result: '3000000000' },
    { value: '-0.5', k: 2, result: '-50' },
    { value: '1e+21', k: -2, result: '10000000000000000000' },
    { value: '175', k: -2, result: '1.75' },
    { value: '172.5', k: -2, result: '1.725' }
  ],
  ucumReading: [
    { a: 'ng/mL', b: 'ug/L', same: true },
    { a: 'pg/mL', b: 'ng/L', same: true },
    { a: 'mg/L', b: 'ug/mL', same: true },
    { a: 'g/L', b: 'g/l', same: true },
    { a: 'mg/dL', b: 'mg/L', same: false },
    { a: 'ng/mL', b: 'ng/dL', same: false },
    { a: 'ug/dL', b: 'mcg/dL', same: false },
    { a: 'cm', b: '10*-2.m', same: true },
    { a: 'cm', b: 'mm', same: false },
    { a: 'm', b: 'min', same: false },
    { a: 'cm', b: '[in_i]', same: false },
    { a: 'mm/h', b: '10*-3.m/h', same: false }
  ],
  readerCheck: [
    { itemKey: 'body-blood-serum-cholesterol-total', type: C('mg-dl'), content: 185, hdsRescaledFrom: { value: 1.85, unit: 'g/L' }, valid: true },
    { itemKey: 'body-blood-serum-cholesterol-total', type: C('mg-dl'), content: 185, hdsRescaledFrom: { value: 1.85, unit: 'g/l' }, valid: true, why: 'the unit reads as the entry\'s from' },
    { itemKey: 'body-blood-serum-cholesterol-total', type: C('mg-dl'), content: 185, hdsRescaledFrom: { value: 1.8, unit: 'g/L' }, valid: false, why: 'content is not value shifted: content wins, the key is ignored' },
    { itemKey: 'body-blood-serum-cholesterol-total', type: C('mg-dl'), content: 114.99999999999999, hdsRescaledFrom: { value: 1.15, unit: 'g/L' }, valid: false, why: 'a float product, not the shift' },
    { itemKey: 'body-blood-serum-cholesterol-total', type: C('mmol-l'), content: 4.78, hdsRescaledFrom: { value: 1.85, unit: 'g/L' }, valid: false, why: 'the entry\'s to is not the event type (a stale key after a change of unit)' },
    { itemKey: 'body-blood-serum-cholesterol-total', type: C('mg-dl'), content: 185, hdsRescaledFrom: { value: 185, unit: 'mg/dL' }, valid: false, why: 'no entry reads as mg/dL: a value stored as printed carries no key' },
    { itemKey: 'body-blood-serum-free-t4', type: C('ng-dl'), content: 1.1, hdsRescaledFrom: { value: 11, unit: 'ng/L' }, valid: true, why: 'unit is the unit as printed: ng/L reads as the entry\'s pg/mL' },
    { itemKey: 'body-blood-serum-creatinine', type: C('mg-dl'), content: 0.85, hdsRescaledFrom: { value: 8.5, unit: 'mg/L' }, valid: true },
    { itemKey: 'body-blood-serum-zinc', type: C('mcg-dl'), content: 95, hdsRescaledFrom: { value: 950, unit: 'ug/L' }, valid: true },
    { itemKey: 'body-blood-serum-zinc', type: C('mcg-dl'), content: 95, hdsRescaledFrom: { value: 0.95, unit: 'mg/L' }, valid: true },
    { itemKey: 'body-blood-serum-free-t3', type: C('pg-ml'), content: 3.2, hdsRescaledFrom: { value: 320, unit: 'pg/dL' }, valid: true },
    { itemKey: 'body-blood-serum-testosterone-free', type: C('pg-ml'), content: 12, hdsRescaledFrom: { value: 120, unit: 'pg/dL' }, valid: false, why: 'not in the item\'s list (no report seen)' },
    { itemKey: 'body-blood-serum-glucose-fasting', type: C('mg-dl'), content: 95, hdsRescaledFrom: { value: 0.95, unit: 'g/L' }, valid: true },
    { itemKey: 'body-blood-serum-vitamin-a', type: C('mcg-dl'), content: 1e-7, hdsRescaledFrom: { value: 1e-9, unit: 'mg/L' }, valid: true, why: 'String(1e-9) is in exponent form: shifted on the digits too (plausibility is the writer\'s check, not this one)' },
    { itemKey: 'body-blood-serum-bun', type: C('mg-dl'), content: 15, hdsRescaledFrom: { value: 150, unit: 'mg/L' }, valid: false, why: 'the item has no list: a rescale never crosses analytes' },
    { itemKey: 'body-height', type: 'length/m', content: 1.75, hdsRescaledFrom: { value: 175, unit: 'cm' }, valid: true, why: 'a scaled-quantity item (4.107.0): cm is its FHIR rendering, not a unit it stores' },
    { itemKey: 'body-height', type: 'length/m', content: 1.725, hdsRescaledFrom: { value: 172.5, unit: 'cm' }, valid: true },
    { itemKey: 'body-height', type: 'length/m', content: 1.75, hdsRescaledFrom: { value: 1.75, unit: 'm' }, valid: false, why: 'no entry reads as m: a value stored as printed carries no key' },
    { itemKey: 'body-height', type: 'length/ft', content: 5.74, hdsRescaledFrom: { value: 175, unit: 'cm' }, valid: false, why: 'the entry\'s to is not the event type (a stale key after a change of unit)' }
  ],
  write: [
    {
      itemKey: 'body-blood-serum-cholesterol-total',
      printed: { value: '1.85', unit: 'g/L', refRange: { lowerLimit: '1.50', upperLimit: '2.00', text: '1.50 - 2.00' } },
      event: { type: C('mg-dl'), content: 185, clientData: { hdsRefRange: { lowerLimit: 150, upperLimit: 200, text: '1.50 - 2.00' }, hdsRescaledFrom: { value: 1.85, unit: 'g/L' } } }
    },
    {
      itemKey: 'body-blood-serum-glucose-fasting',
      printed: { value: '0.95', unit: 'g/L', refRange: { lowerLimit: '0.70', upperLimit: '1.10', text: '0.70 - 1.10' } },
      event: { type: C('mg-dl'), content: 95, clientData: { hdsRefRange: { lowerLimit: 70, upperLimit: 110, text: '0.70 - 1.10' }, hdsRescaledFrom: { value: 0.95, unit: 'g/L' } } }
    },
    {
      itemKey: 'body-blood-serum-creatinine',
      printed: { value: '5', unit: 'mg/L', comparator: '<' },
      event: { type: C('mg-dl'), content: 0.5, description: '< 5 mg/L', clientData: { hdsComparator: '<', hdsRescaledFrom: { value: 5, unit: 'mg/L' } } }
    },
    {
      itemKey: 'body-blood-serum-cortisol',
      printed: { value: '125', unit: 'ng/mL', refRange: { lowerLimit: '50', upperLimit: '230', text: '50 - 230 ng/mL' } },
      event: { type: C('mcg-dl'), content: 12.5, clientData: { hdsRefRange: { lowerLimit: 5, upperLimit: 23, text: '50 - 230 ng/mL' }, hdsRescaledFrom: { value: 125, unit: 'ng/mL' } } }
    },
    {
      itemKey: 'body-blood-serum-zinc',
      printed: { value: '950', unit: 'ug/L' },
      event: { type: C('mcg-dl'), content: 95, clientData: { hdsRescaledFrom: { value: 950, unit: 'ug/L' } } }
    },
    {
      itemKey: 'body-blood-serum-cholesterol-total',
      printed: { value: '1.85', unit: 'g/L', refRange: { text: '3.9 - 5.2 mmol/L' } },
      event: { type: C('mg-dl'), content: 185, clientData: { hdsRefRange: { text: '3.9 - 5.2 mmol/L' }, hdsRescaledFrom: { value: 1.85, unit: 'g/L' } } }
    },
    {
      itemKey: 'body-blood-serum-cholesterol-total',
      printed: { value: '185', unit: 'mg/dL', refRange: { lowerLimit: '150', upperLimit: '200', text: '150 - 200' } },
      event: { type: C('mg-dl'), content: 185, clientData: { hdsRefRange: { lowerLimit: 150, upperLimit: 200, text: '150 - 200' } } }
    },
    {
      itemKey: 'body-height',
      printed: { value: '175', unit: 'cm' },
      event: { type: 'length/m', content: 1.75, clientData: { hdsRescaledFrom: { value: 175, unit: 'cm' } } }
    },
    {
      itemKey: 'body-height',
      printed: { value: '172.5', unit: 'cm' },
      event: { type: 'length/m', content: 1.725, clientData: { hdsRescaledFrom: { value: 172.5, unit: 'cm' } } }
    },
    {
      itemKey: 'body-height',
      printed: { value: '1.75', unit: 'm' },
      event: { type: 'length/m', content: 1.75, clientData: {} }
    }
  ]
};

function toBePublished () {
  return [{ title: 'Test vectors: a rescaled value (number.rescale, hdsRescaledFrom)', path: './test-vectors/', filename: 'rescale.json', type: 'json', content: vectors }];
}

module.exports = { vectors, toBePublished };
