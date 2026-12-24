// JSON Schemas of the documented `clientData` keys that have a closed shape (documentation/PROVENANCE.md).
// Most keys are conventions defined in prose; these have a closed shape, so it is pinned here, tested
// (tests/hdsReader.test.js, tests/conversation.test.js, tests/curation.test.js, tests/fileSourceKeys.test.js,
// tests/chartPrep.test.js) and published as json-schemas/hds-source-anchor.json,
// hds-extraction.json, hds-document-pending.json, hds-document-values.json and hds-printed-in.json (4.26.0), and
// hds-source-grid.json (4.51.0), hds-curation.json (4.59.0), hds-file-source-keys.json (4.68.0),
// hds-chart-prep.json (4.76.0), hds-rescaled-from.json (4.101.0, tests/rescaleLoincContract.test.js).
// The eventType `message/hds-reader-v1` inlines the same shapes (no `$ref` in event type schemas, AGENTS.md), and a
// test pins each copy to the schema below.
// Portable subset: compiles under draft-04 (the cores) and draft-07, so no const, not, if/then/else or $ref. Compile
// the published files as draft-07, not 2020-12 (the tuple `items` array would mean something else there).

// Values of the lab and date keys documented in prose (BLOOD-CHEMISTRY.md, PARTIAL-DATES.md), for the copies
// that carry them in a closed shape (message/hds-reader-v1 `proposal.clientData`).
const enums = {
  hdsInterpretation: ['H', 'L', 'N', 'A', 'HH', 'LL'],
  hdsComparator: ['<', '<=', '>', '>='],
  hdsTimePrecision: ['minute', 'day', 'month', 'year', 'approx', 'unknown']
};

const hdsSourceAnchor = sourceAnchorSchema();
const hdsSourceGrid = sourceGridSchema();
const hdsExtraction = extractionSchema();
const hdsDocumentPending = documentPendingSchema();
const hdsDocumentValues = documentValuesSchema();
const hdsPrintedIn = printedInSchema();
const hdsCuration = curationSchema();
const hdsFileSourceKeys = fileSourceKeysSchema();
const hdsChartPrep = chartPrepSchema();
const hdsRescaledFrom = rescaledFromSchema();

module.exports = {
  hdsSourceAnchor,
  hdsSourceGrid,
  hdsCuration,
  hdsFileSourceKeys,
  hdsChartPrep,
  hdsExtraction,
  hdsDocumentPending,
  hdsDocumentValues,
  hdsPrintedIn,
  hdsRescaledFrom,
  enums,
  toBePublished
};

function sourceAnchorSchema () {
  const percent = { type: 'number', minimum: 0, maximum: 100 };
  return {
    $id: 'https://model.datasafe.dev/json-schemas/hds-source-anchor.json',
    title: 'HDS clientData.hdsSourceAnchor',
    description: 'Where the value was printed in the source document (the file/xds-v1 event in clientData.related): the document, an attachment, a page and a box, nothing of what is printed there. Self-contained: whoever may read both the event and the document finds the zone from the anchor alone. See documentation/PROVENANCE.md.',
    type: 'object',
    additionalProperties: false,
    required: ['attachmentId', 'page'],
    properties: {
      eventId: {
        description: 'The id of the file/xds-v1 document event, the one clientData.related names (it stays there for queries). Absent on anchors written before 4.25.0: the document is then the one related names.',
        type: 'string',
        maxLength: 64,
        pattern: '^[a-zA-Z0-9_-]+$'
      },
      attachmentId: {
        description: 'The id of the document event\'s attachment (Pryv attachments[].id) the value was read from.',
        type: 'string',
        maxLength: 64,
        pattern: '^[a-zA-Z0-9_-]+$'
      },
      page: {
        description: 'Page number within that attachment, from 1 (an image is page 1).',
        type: 'integer',
        minimum: 1
      },
      bbox: {
        description: '[x, y, width, height] of the printed line the value was read from, in percent of the page as displayed (x and width of its width, y and height of its height), origin at the top left. Absent when the reader has no box it trusts.',
        type: 'array',
        items: [percent, percent, percent, percent],
        additionalItems: false,
        minItems: 4,
        maxItems: 4
      }
    }
  };
}

// On a value written from a dated-grid proposal, 4.51.0: the box it was read from, the proposed value's `grid`
// (message/hds-conversation-v1, same bounds; a test pins them). Beside hdsSourceAnchor, never without it.
function sourceGridSchema () {
  return {
    $id: 'https://model.datasafe.dev/json-schemas/hds-source-grid.json',
    title: 'HDS clientData.hdsSourceGrid',
    description: 'The box of a dated grid a value was read from: its row and column, nothing of what is written there. Written with hdsSourceAnchor, whose page it is on, never without it: on a value, or (4.64.0) on a contact\'s correction/entry-v1 add and the value applied from it; no date is stored here (the day is the event time). See documentation/PROVENANCE.md.',
    type: 'object',
    additionalProperties: false,
    required: ['row', 'column'],
    properties: {
      row: {
        description: 'The grid\'s row on its page, from the top, from 1, every row of the printed grid counted, the empty ones too.',
        type: 'integer',
        minimum: 1,
        maximum: 99
      },
      column: {
        description: 'The box\'s printed column number.',
        type: 'integer',
        minimum: 1,
        maximum: 99
      }
    }
  };
}

function extractionSchema () {
  return {
    $id: 'https://model.datasafe.dev/json-schemas/hds-extraction.json',
    title: 'HDS clientData.hdsExtraction',
    description: 'Which program read the value from a document, with which knowledge base and backend, and the role of who confirmed it. Ids and versions only: no document text, no prompt or model output, no name or account id. See documentation/PROVENANCE.md.',
    type: 'object',
    additionalProperties: false,
    required: ['engine', 'engineVersion', 'kbVersion', 'backend', 'confirmedBy'],
    properties: {
      engine: {
        description: 'Stable id of the reading program, lowercase (hds-reader); the <tool> of the sourceKey it writes.',
        type: 'string',
        maxLength: 64,
        pattern: '^[a-z][a-z0-9]*(-[a-z0-9]+)*$'
      },
      engineVersion: {
        description: 'The program\'s version, semver MAJOR.MINOR.PATCH with an optional pre-release.',
        type: 'string',
        maxLength: 64,
        pattern: '^(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)(-[0-9A-Za-z-]+(\\.[0-9A-Za-z-]+)*)?$'
      },
      kbVersion: {
        description: 'The version of the knowledge-base pack the program used, semver MAJOR.MINOR.PATCH.',
        type: 'string',
        maxLength: 32,
        pattern: '^(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)$'
      },
      backend: {
        description: 'Opaque id of the program\'s backend configuration record that read the printed line, never parsed (for example <runtime>:<model>, or text-layer when no backend ran). No spaces; never a URL, a host name, a device name or a user name.',
        type: 'string',
        minLength: 1,
        maxLength: 128,
        pattern: '^[A-Za-z0-9][A-Za-z0-9._:/+-]*$'
      },
      confirmedBy: {
        description: 'The role of who confirmed the value before it was written: person (the account holder, from her own app); delegate (4.63.0: an account delegate acting for her account; the event is created with hdsCuration, activity confirm and the delegate\'s declared role, and a reader may meet delegate without it once she kept the value or anyone edited it); contact (4.64.0: a contact checked the value and handed it over as a correction/entry-v1 add, which carries the key; her app copies it as is when she applies the add, with hdsCuration, activity confirm, appliedBy person; a reader may meet contact without it once she kept the value or anyone edited it). Never a name or an account id. The list grows by addition.',
        type: 'string',
        enum: ['person', 'delegate', 'contact']
      },
      corrected: {
        description: 'true when the person, her delegate (4.63.0) or the contact (4.64.0) changed the value, the item or the unit before it was written. Absent otherwise.',
        type: 'boolean',
        enum: [true]
      }
    }
  };
}

// On a document event (file/xds-v1), 4.26.0: which of its fields still wait for her confirmation (DOCUMENTS.md).
function documentPendingSchema () {
  return {
    $id: 'https://model.datasafe.dev/json-schemas/hds-document-pending.json',
    title: 'HDS clientData.hdsDocumentPending',
    description: 'On a document event (file/xds-v1): the fields she has not confirmed yet. time: the event time is the moment she added the document, not its date; kind: class and type are the kind other as a placeholder. Removed field by field when she sets or confirms it; null when none is left. See documentation/DOCUMENTS.md.',
    type: 'array',
    minItems: 1,
    maxItems: 2,
    uniqueItems: true,
    items: { type: 'string', enum: ['time', 'kind'] }
  };
}

// On a document event (file/xds-v1), 4.26.0: an index of her value events tied to it, with their role (PROVENANCE.md).
function documentValuesSchema () {
  return {
    $id: 'https://model.datasafe.dev/json-schemas/hds-document-values.json',
    title: 'HDS clientData.hdsDocumentValues',
    description: 'On a document event (file/xds-v1): her value events read from this document, keyed by event id, with their role, source (the value\'s clientData.related names the document). An index for readers, written by her app; ids only, never a value. A reader skips an id it cannot read, and an entry whose role it does not know. A value she already had that the document also prints is not listed here: it carries hdsPrintedIn. See documentation/PROVENANCE.md.',
    type: 'object',
    maxProperties: 1000,
    additionalProperties: false,
    patternProperties: {
      '^[a-zA-Z0-9_-]{1,64}$': { type: 'string', enum: ['source'] }
    }
  };
}

// On a value event, 4.26.0: the documents that print this value, although it was not read from them (PROVENANCE.md).
function printedInSchema () {
  return {
    $id: 'https://model.datasafe.dev/json-schemas/hds-printed-in.json',
    title: 'HDS clientData.hdsPrintedIn',
    description: 'On a value event already in her record: the document events (file/xds-v1) that also print this value, keyed by event id, value true. Not its source: the value keeps its own related, sourceKey and anchor. Written by her app when her conversation finds the value already there (an automatic duplicate). See documentation/PROVENANCE.md.',
    type: 'object',
    maxProperties: 100,
    additionalProperties: false,
    patternProperties: {
      '^[a-zA-Z0-9_-]{1,64}$': { type: 'boolean', enum: [true] }
    }
  };
}

// On a value event, 4.59.0: a third party curated the current version (PROVENANCE.md § clientData.hdsCuration).
// `role` is the vocabulary professional-role (a test pins the enum to it, in order). The closed oneOf branches carry the
// conditional fields in the portable subset: a curator's correction with accessId and replacesModified, never basedOn;
// the person's applied correction with basedOn, never accessId; 4.63.0, a delegate's confirm at create with accessId and
// an empty changed, never reason, replacesModified or basedOn; 4.64.0, the person's applied add of a contact's checked
// value (confirm, basedOn, an empty changed), never accessId, reason or replacesModified.
function curationSchema () {
  const id = { type: 'string', maxLength: 64, pattern: '^[a-zA-Z0-9_-]+$' };
  const properties = {
    activity: {
      description: 'correct: the value was wrong and this version fixes it (FHIR Observation.status corrected). confirm (4.63.0): an account delegate confirmed the proposed value before it was written, the event\'s first version, nothing replaced (FHIR: a creating Provenance, the delegate as a verifier agent); 4.64.0, with appliedBy person: a contact checked it and her app wrote it from the contact\'s correction/entry-v1 add (basedOn). The list grows by addition (amend, verify, retract reserved; verify is a check of a value already written).',
      type: 'string',
      enum: ['correct', 'confirm']
    },
    role: {
      description: 'The curator\'s role, vocabulary professional-role (FHIR Provenance.agent.role); with confirm, the role the delegate declared, or (4.64.0, appliedBy person) the correction\'s authorRole when it counts, else other. Never a name or an identifier. A reader reads a role it does not know as other.',
      type: 'string',
      enum: ['physician', 'midwife', 'nurse', 'pharmacist', 'psychologist', 'dietitian', 'physiotherapist', 'health-educator', 'other']
    },
    appliedBy: {
      description: 'curator: the third party wrote this version with its own access (a delegate\'s confirm); person: her app applied the third party\'s correction/entry-v1 (basedOn): a change with correct, or (4.64.0) a checked add with confirm.',
      type: 'string',
      enum: ['curator', 'person']
    },
    accessId: Object.assign({ description: 'With curator only: the id of the access that wrote this version (the event\'s modifiedBy then; with confirm, its createdBy). Her app resolves a name from it; no name is stored.' }, id),
    recorded: {
      description: 'When this version was written, Unix seconds (FHIR Provenance.recorded).',
      type: 'number',
      minimum: 0
    },
    reason: {
      description: 'Why (FHIR Provenance.reason): misread (the program or the reading was wrong), entry-error (she typed or picked it wrong), method-rule (a rule of the method gives another value), date-misplaced (the value belongs on another moment), other.',
      type: 'string',
      enum: ['misread', 'entry-error', 'method-rule', 'date-misplaced', 'other']
    },
    changed: {
      description: 'The event fields that differ from the version replaced: at least one with correct, none with confirm (nothing is replaced). A reader ignores an entry it does not know.',
      type: 'array',
      maxItems: 6,
      uniqueItems: true,
      items: { type: 'string', enum: ['type', 'content', 'time', 'duration', 'streamIds', 'clientData'] }
    },
    replacesModified: {
      description: 'The modified (Unix seconds) of the version this one replaces: the key into the event history (FHIR Provenance.entity, role revision). Required with curator.',
      type: 'number',
      minimum: 0
    },
    basedOn: Object.assign({ description: 'With person only: the id of the correction/entry-v1 event applied (a change, or 4.64.0 an add), also in clientData.related.' }, id)
  };
  const common = ['activity', 'role', 'appliedBy', 'recorded', 'changed'];
  const branch = (activity, appliedBy, extra, absent, changed) => {
    const props = {};
    for (const k of Object.keys(properties)) if (!absent.includes(k)) props[k] = {};
    props.activity = { enum: [activity] };
    props.appliedBy = { enum: [appliedBy] };
    props.changed = changed;
    return { additionalProperties: false, properties: props, required: [...common, ...extra] };
  };
  return {
    $id: 'https://model.datasafe.dev/json-schemas/hds-curation.json',
    title: 'HDS clientData.hdsCuration',
    description: 'On a value event: a third party (a professional, under her consent) curated the current version, which replaces the version in the event history at replacesModified; or (4.63.0, activity confirm) her account delegate confirmed the value before it was written, nothing replaced; or (4.64.0, confirm with person) a contact checked the value and her app wrote it from the contact\'s correction/entry-v1 add. A role, never an identity; no previous value (it is the history version) and no free text. See documentation/PROVENANCE.md.',
    type: 'object',
    additionalProperties: false,
    required: common,
    properties,
    oneOf: [
      branch('correct', 'curator', ['reason', 'accessId', 'replacesModified'], ['basedOn'], { minItems: 1 }),
      branch('correct', 'person', ['reason', 'basedOn'], ['accessId'], { minItems: 1 }),
      branch('confirm', 'curator', ['accessId'], ['reason', 'replacesModified', 'basedOn'], { maxItems: 0 }),
      branch('confirm', 'person', ['basedOn'], ['accessId', 'reason', 'replacesModified'], { maxItems: 0 })
    ]
  };
}

// On an imported document event (file/xds-v1), 4.68.0: the sourceKey of every file known to be this document, so a later
// run naming any one of them finds it (PROVENANCE.md § clientData.hdsFileSourceKeys). Keyed by the SHA-256 of the
// value because events.get reaches a clientData value only through object keys of [a-zA-Z0-9_:-] (no array, no `.`
// or `/`), and a file's sourceKey may hold `/` and `.`.
function fileSourceKeysSchema () {
  return {
    $id: 'https://model.datasafe.dev/json-schemas/hds-file-source-keys.json',
    title: 'HDS clientData.hdsFileSourceKeys',
    description: 'On an imported document event (file/xds-v1): the sourceKey of every file known to be this document, each under the lowercase hex SHA-256 of its UTF-8 bytes; an entry does not mean the file is attached. A later run naming any one of the files finds the document: events.get clientData [{ path: "sourceKey", in: [<keys>] }] and, per key, [{ path: "hdsFileSourceKeys.<hex>", eq: "<key>" }], the union of the hits, the oldest created. Written by the importer: a tool adds only entries with its own <tool>: prefix and never touches another\'s; the sourceKey is one of the values when the tool that wrote it created the map. Entries are added on a hit, a trashed document included (it stays trashed), never removed, also when she deletes the file; at 50 entries nothing is added or evicted (counted), and a candidate with more files writes its key file\'s key first, then the others in sorted order. Values are printable ASCII without spaces; an importer with other ids encodes them. Visible to every reader of the event: a sha256: value fingerprints the file\'s content, <source> is opaque (never a URL or a name). See documentation/PROVENANCE.md.',
    type: 'object',
    minProperties: 1,
    maxProperties: 50,
    additionalProperties: false,
    patternProperties: {
      '^[0-9a-f]{64}$': {
        description: 'A file\'s sourceKey, <tool>:<kind>:<id> (PROVENANCE.md § sourceKey); its property name is the SHA-256 of this value.',
        type: 'string',
        maxLength: 256,
        pattern: '^[a-z][a-z0-9-]*:[A-Za-z0-9-]+:[!-~]+$'
      }
    }
  };
}

// On a chart photo (file/xds-v1) prepared on the device, 4.76.0: which attachment has which role, and how the check on the device
// ended (DOCUMENTS.md § A chart photo prepared on the device). The payload file's own format is the library's, not here.
function chartPrepSchema () {
  const fileName = (description, name) => ({ description, type: 'string', enum: [name] });
  return {
    $id: 'https://model.datasafe.dev/json-schemas/hds-chart-prep.json',
    title: 'HDS clientData.hdsChartPrep',
    description: 'On a chart photo (file/xds-v1) prepared on the device before its upload: the file name of each role, and how the check on the device ended. About the picture and the check: nothing of what is written or stuck on the chart, no free text, no measurement of the device. A reader that does not know v, or that this schema refuses, ignores the key and reads the first attachment. See documentation/DOCUMENTS.md.',
    type: 'object',
    additionalProperties: false,
    required: ['v', 'lib', 'files'],
    properties: {
      v: {
        description: 'The version of this shape and of its file names. A reader that does not know it ignores the key.',
        type: 'integer',
        enum: [1]
      },
      lib: {
        description: 'The library the app carries for this check, <name>@<version>; also when the check did not run. Never parsed for more than that; never a URL, a device name or a user name.',
        type: 'string',
        maxLength: 80,
        pattern: '^[a-z][a-z0-9]*(-[a-z0-9]+)*@[0-9][0-9A-Za-z.+-]*$'
      },
      files: {
        description: 'The file name of each role; the names are fixed in v 1. A role counts only when exactly one attachment of the event has that name and the expected type. A reprocessed picture comes with a payload.',
        type: 'object',
        additionalProperties: false,
        required: ['original'],
        properties: {
          original: fileName('The picture as the app uploads it (image/jpeg), the first attachment.', 'chart.jpg'),
          reprocessed: fileName('The same picture turned and straightened (image/jpeg). Absent when there is none, or not yet.', 'chart-reprocessed.jpg'),
          payload: fileName('Where the printed grid is in the pictures (application/json, at most 64 kB). Absent when no grid was found, or not yet.', 'chart-prep.json')
        },
        dependencies: { reprocessed: ['payload'] }
      },
      check: {
        description: 'How the check on the device ended.',
        type: 'object',
        additionalProperties: false,
        required: ['status'],
        properties: {
          status: {
            description: 'What the app did, not the library\'s word. ok: nothing to say. advice: something could be better. blocked: the check asked for a new photo. not-run: the check did not run, or did not finish (why).',
            type: 'string',
            enum: ['ok', 'advice', 'blocked', 'not-run']
          },
          codes: {
            description: 'The library\'s codes for what it saw of the picture (blur, light, a cut side), the blocking ones first. A reader ignores one it does not know.',
            type: 'array',
            maxItems: 8,
            uniqueItems: true,
            items: { type: 'string', maxLength: 40, pattern: '^[a-z][a-z0-9]*(-[a-z0-9]+)*$' }
          },
          sentAnyway: {
            description: 'With blocked only: true when she was asked for a new photo and sent this one. Absent otherwise.',
            type: 'boolean',
            enum: [true]
          },
          why: {
            description: 'With not-run, always and only: why the check did not run or finish.',
            type: 'string',
            enum: ['unsupported', 'failed', 'timeout']
          }
        },
        dependencies: {
          sentAnyway: { properties: { status: { enum: ['blocked'] } } },
          why: { properties: { status: { enum: ['not-run'] } } }
        },
        anyOf: [
          { properties: { status: { enum: ['ok', 'advice', 'blocked'] } } },
          { required: ['why'] }
        ]
      }
    }
  };
}

// On a value rescaled by its item's `number.rescale` (4.101.0, D28): the figure and the UCUM unit as printed, before the
// decimal shift (PROVENANCE.md § clientData.hdsRescaledFrom). No factor (it follows from the two units) and no version.
// The unit pattern is the loader's for `number.rescale[].from` (src/items.js checkRescale).
function rescaledFromSchema () {
  return {
    $id: 'https://model.datasafe.dev/json-schemas/hds-rescaled-from.json',
    title: 'HDS clientData.hdsRescaledFrom',
    description: 'On a value its writer rescaled by an entry of the item\'s number.rescale: the figure and the unit as printed, before the decimal shift. content is authoritative: a reader shows the printed value only when an entry of the item\'s number.rescale has a from that reads as unit and a to equal to the event type, and content is value with its decimal point shifted by that entry\'s k (factor 10^k, on the digits, never a float product); otherwise it ignores the key. Never written on a value stored as printed. Any writer that changes type, content or streamIds writes it null, unless it rewrites it (a correction typed in the printed unit). See documentation/PROVENANCE.md.',
    type: 'object',
    additionalProperties: false,
    required: ['value', 'unit'],
    properties: {
      value: {
        description: 'The figure as printed, dot decimal, before the shift. With hdsComparator, the printed limit.',
        type: 'number'
      },
      unit: {
        description: 'The UCUM code of the unit as printed (ug/L for a print in µg/L; ng/L stays ng/L on an entry written pg/mL), not the entry\'s from; it reads as the from of the entry applied (hds-lib ucumUnitKey, the importer\'s reading). Readers compare by reading, never by the string.',
        type: 'string',
        pattern: '^[!-~]{1,64}$'
      }
    }
  };
}

function toBePublished () {
  return [
    { title: 'Json Schema clientData.hdsSourceAnchor', path: './json-schemas/', filename: 'hds-source-anchor.json', type: 'json', content: hdsSourceAnchor },
    { title: 'Json Schema clientData.hdsExtraction', path: './json-schemas/', filename: 'hds-extraction.json', type: 'json', content: hdsExtraction },
    { title: 'Json Schema clientData.hdsDocumentPending', path: './json-schemas/', filename: 'hds-document-pending.json', type: 'json', content: hdsDocumentPending },
    { title: 'Json Schema clientData.hdsDocumentValues', path: './json-schemas/', filename: 'hds-document-values.json', type: 'json', content: hdsDocumentValues },
    { title: 'Json Schema clientData.hdsPrintedIn', path: './json-schemas/', filename: 'hds-printed-in.json', type: 'json', content: hdsPrintedIn },
    { title: 'Json Schema clientData.hdsSourceGrid', path: './json-schemas/', filename: 'hds-source-grid.json', type: 'json', content: hdsSourceGrid },
    { title: 'Json Schema clientData.hdsCuration', path: './json-schemas/', filename: 'hds-curation.json', type: 'json', content: hdsCuration },
    { title: 'Json Schema clientData.hdsFileSourceKeys', path: './json-schemas/', filename: 'hds-file-source-keys.json', type: 'json', content: hdsFileSourceKeys },
    { title: 'Json Schema clientData.hdsChartPrep', path: './json-schemas/', filename: 'hds-chart-prep.json', type: 'json', content: hdsChartPrep },
    { title: 'Json Schema clientData.hdsRescaledFrom', path: './json-schemas/', filename: 'hds-rescaled-from.json', type: 'json', content: hdsRescaledFrom }
  ];
}
