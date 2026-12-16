const Ajv = require('ajv');

// The table that says which coded stream a lab result with no item of its own goes to
// (definitions/labResultThemes.yaml, documentation/BLOOD-CHEMISTRY.md § Which coded stream). The schema checks the
// shape; src/labResultThemes.js checks what it cannot (streams, items, check digits, one owner per code).

module.exports = {
  checkLabResultThemesShape,
  toBePublished
};

const key = '^[a-z][a-z0-9-]*$';

const labResultThemesSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  title: 'Lab result themes',
  type: 'object',
  required: ['system', 'themes', 'streams', 'codes'],
  additionalProperties: false,
  properties: {
    // the code system of `codes`
    system: { const: 'http://loinc.org' },
    // a theme is a consent unit of its own; `closed`: only a code listed under it is ever written to its streams
    themes: {
      type: 'object',
      minProperties: 1,
      propertyNames: { pattern: key },
      additionalProperties: {
        type: 'object',
        required: ['closed'],
        additionalProperties: false,
        properties: { closed: { type: 'boolean' } }
      }
    },
    // a specimen's coded stream (the residual one) → theme → the stream of that theme beside it
    streams: {
      type: 'object',
      minProperties: 1,
      propertyNames: { pattern: key },
      additionalProperties: {
        type: 'object',
        propertyNames: { pattern: key },
        additionalProperties: { type: 'string', pattern: key }
      }
    },
    // a code's theme, whatever the specimen
    codes: {
      type: 'object',
      propertyNames: { pattern: '^[0-9]{1,7}-[0-9]$' },
      additionalProperties: { type: 'string', pattern: key }
    }
  }
};

const ajv = new Ajv({ allErrors: true });
const validate = ajv.compile(labResultThemesSchema);

function checkLabResultThemesShape (table) {
  if (!validate(table)) {
    throw new Error(`Lab result themes are invalid: ${ajv.errorsText(validate.errors, { dataVar: 'labResultThemes' })}`);
  }
}

function toBePublished () {
  return [{
    title: 'Json Schema Lab result themes',
    path: './json-schemas/',
    filename: 'labResultThemes.json',
    type: 'json',
    content: labResultThemesSchema
  }];
}
