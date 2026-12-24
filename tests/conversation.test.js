const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const AjvDraft04 = require('ajv-draft-04');
const addFormats = require('ajv-formats');

// A conversation between a person and a contact (plan 128): the conversation-items root, the eventType
// message/hds-conversation-v1 and the hds block of the conversation alerts. See documentation/CONVERSATION.md.

const TYPE = 'message/hds-conversation-v1';
const keys = require('../src/schemas/clientDataKeys');
const alertSchemas = require('../src/schemas/conversationAlert');
const { eventTypesById } = require('../src/eventTypes');
const streams = require('../src/streams');
const { itemsById } = require('../src/items');
const legacy = require('../definitions/eventTypes/eventTypes-legacy.json');

const ALERT = alertSchemas.hdsConversationAlert;
const FLAVOURS = [
  ['draft-04 (the cores)', () => new AjvDraft04({ strict: false, allErrors: true, coerceTypes: false, validateFormats: true, logger: false })],
  ['draft-07', () => new Ajv({ strict: false, allErrors: true, coerceTypes: false, logger: false })]
];
const PORTABLE = /"(if|then|else|const|not|\$ref)"/;
const strip = (schema) => { const s = structuredClone(schema); delete s.description; delete s.$id; delete s.title; return s; };
const ID_RE = '^[a-zA-Z0-9_-]+$';

const DOC = 'ckq3w8n1x0001';
const GRID = 'ckq3w8n1x0002';
const TABLE = 'ckq3w8n1x0003';
const PICTURE = 'ckq3w8n1x0004';
const BOX = { eventId: GRID, attachmentId: 'ckq3w8n1x0002a', page: 1, bbox: [40.6, 22.4, 2.5, 12.9] };
const SHOT = { eventId: PICTURE, attachmentId: 'ckq3w8n1x0004a', page: 1 };
const ANCHOR = { eventId: 'ckq3w8n1x0001', attachmentId: 'ckq3w8n1x0001a', page: 1, bbox: [8.5, 41.2, 83, 2.1] };
const EXTRACTION = { engine: 'hds-reader', engineVersion: '0.3.0', kbVersion: '0.4.0', backend: 'text-layer' };
const PAGES = 'ckq3w8n1x0005';
const PAGE2 = { eventId: PAGES, attachmentId: 'ckq3w8n1x0005a', page: 2 };
const HDS_CODES = ['which-specimen', 'which-unit', 'which-analyte', 'which-date', 'is-fasting', 'is-this-yours', 'which-document-kind', 'which-document-date', 'which-row-date', 'which-column-date', 'which-page-date'];
const SPECIMENS = ['serum-plasma', 'whole-blood', 'citrated-plasma', 'rbc', 'urine', 'urine-24h', 'semen', 'csf', 'stool', 'saliva'];
const KIND = require('../src/documentKinds').documentKinds.kinds;

const branch = (s, k) => s.oneOf.find((b) => b.properties.kind.enum[0] === k);

// DOCUMENTS.md also holds JSON fragments (a kind's row): parse the blocks that are whole objects only.
function jsonBlocksLoose (file) {
  const text = fs.readFileSync(path.join(__dirname, '../documentation', file), 'utf-8');
  return [...text.matchAll(/```json\n([\s\S]*?)\n```/g)].flatMap((m) => { try { return [JSON.parse(m[1])]; } catch { return []; } });
}

function jsonBlocks (file) {
  const text = fs.readFileSync(path.join(__dirname, '../documentation', file), 'utf-8');
  return [...text.matchAll(/```json\n([\s\S]*?)\n```/g)].map((m) => JSON.parse(m[1]));
}

const proposed = {
  kind: 'proposed-value',
  about: DOC,
  candidateId: 'c-3f9a1e0b',
  printed: { label: 'Ferritine', value: '48', unit: 'ng/mL', refRange: '30 - 400', flag: 'H', section: 'Biochimie' },
  anchor: ANCHOR,
  proposal: {
    itemKey: 'body-blood-serum-ferritin',
    type: 'concentration/ug-l',
    content: 48,
    time: 1773316800,
    clientData: { hdsTimePrecision: 'day', hdsRefRange: { lowerLimit: 30, upperLimit: 400, text: '30 - 400' }, hdsFlag: 'H', hdsInterpretation: 'H', hdsComparator: '<' }
  },
  status: 'clear',
  askOneByOne: false,
  extraction: EXTRACTION
};
const VALID = {
  question: [
    { kind: 'question', about: DOC, code: 'which-unit', candidateId: 'c-78', options: ['g/dL', 'g/L', 'mmol/L'] },
    { kind: 'question', about: DOC, code: 'is-fasting', candidateId: 'c-80', options: ['yes', 'no'] },
    { kind: 'question', about: DOC, code: 'which-date', context: { dates: [{ day: '2026-03-12', text: '12.03.2026', label: 'Prélèvement', role: 'sampling' }, { day: '2026-03-13', text: '13/03/26', role: 'report' }] } },
    { kind: 'question', about: DOC, code: 'which-date', candidateId: 'c-3f9a1e0b' },
    { kind: 'question', about: DOC, code: 'is-this-yours', context: { identity: { name: 'DUPONT Marie', birthDate: '14.03.1985', birthDay: '1985-03-14' }, anchor: ANCHOR } },
    { kind: 'question', about: DOC, code: 'is-this-yours' },
    { kind: 'question', about: DOC, code: 'x-acme-which-lab', candidateId: 'c-1' },
    { kind: 'question', about: DOC, code: 'which-specimen', candidateId: 'c-77', options: ['serum-plasma', 'whole-blood'] },
    { kind: 'question', about: DOC, code: 'which-document-kind', candidateId: 'd-1', options: ['laboratory-report', 'other'] },
    { kind: 'question', about: DOC, code: 'which-document-date', candidateId: 'd-1', context: { dates: [{ day: '2026-03-13', text: '13/03/26', label: 'Édité le', role: 'report' }] } },
    { kind: 'question', about: TABLE, code: 'which-column-date', context: { column: { index: 2 }, anchor: { eventId: TABLE, attachmentId: 'ckq3w8n1x0003a', page: 1, bbox: [52.1, 18.3, 11.4, 4.2] } } },
    // a picture (4.47.0): a date a model read, offered with its box; the identity block's box, no name read
    { kind: 'question', about: PICTURE, code: 'which-date', context: { dates: [{ day: '2026-03-12', text: '12.03.2026', role: 'sampling', anchor: { ...SHOT, bbox: [60.2, 9.1, 18.5, 2.4] } }] } },
    { kind: 'question', about: PICTURE, code: 'is-this-yours', context: { anchor: { ...SHOT, bbox: [5.1, 6.3, 42, 7.8] } } },
    // a document dated per page (4.49.0): the page, with its top band when the contact has it, else the whole page
    { kind: 'question', about: PAGES, code: 'which-page-date', context: { anchor: { ...PAGE2, bbox: [0, 0, 100, 14.5] } } },
    { kind: 'question', about: PAGES, code: 'which-page-date', context: { anchor: { ...PAGE2, page: 3 } } },
    { kind: 'question', about: GRID, code: 'which-row-date', context: { grid: { row: 2, column: 1 }, anchor: { ...BOX, bbox: [7.4, 22.4, 2.5, 12.9] } } }
  ],
  'proposed-value': [
    proposed,
    { kind: 'proposed-value', about: DOC, candidateId: 'c-77', printed: { label: 'Cholestérol HDL', value: '1,2', unit: 'mmol/l' }, status: 'kept-aside', reason: 'no-item', requestKey: 'serum-plasma|loinc:2085-9', extraction: EXTRACTION },
    { kind: 'proposed-value', about: DOC, candidateId: 'c-78', printed: { label: 'Hémoglobine', value: '13.5' }, anchor: { attachmentId: 'f2', page: 2 }, status: 'unit-missing', specimenImplied: true, extraction: { ...EXTRACTION, backend: 'ollama:qwen2.5vl:7b' } },
    { ...proposed, proposal: { itemKey: 'body-blood-coded', type: 'lab-result/coded-v1', content: { analyte: { label: { en: 'X' }, codes: [{ system: 'http://loinc.org', code: '2947-0' }] }, value: 140, unit: 'mmol/L' } } },
    { ...proposed, candidateId: 'c-78b', replaces: 'c-78', printed: { label: 'Hémoglobine', value: '13.5' }, proposal: { itemKey: 'body-blood-serum-ferritin', type: 'concentration/ug-l', content: 13.5 }, status: 'check' },
    { ...proposed, candidateId: 'c-79', printed: { ...proposed.printed, samplingTime: '08:30' }, anchor: { ...proposed.anchor, eventId: DOC } },
    // a table read per column on a picture (4.39.0): a value of column 2, once its day is hers and the one read
    { ...proposed, about: TABLE, candidateId: 'c-t2-1', column: { index: 2 }, anchor: { eventId: TABLE, attachmentId: 'ckq3w8n1x0003a', page: 1, bbox: [8.5, 30.1, 83, 2.1] } },
    // a document dated per page (4.49.0): a value of page 2, once she gave the page's day
    { ...proposed, about: PAGES, candidateId: 'c-p2-1', anchor: { ...PAGE2, bbox: [8.5, 30.1, 83, 2.1] } },
    // a dated grid (4.36.0): the parts of one box, a null content, a box not read
    { kind: 'proposed-value', about: GRID, candidateId: 'c-r1c14-a', printed: { label: '14', value: '10KL x2' }, anchor: BOX, grid: { row: 2, column: 14 }, proposal: { itemKey: 'body-vulva-mucus-inspect', type: 'vulva-mucus-inspect/9d-vector', content: { vectors: { stretchability: 1 }, source: { key: 'creighton', sourceData: '10KL', annotations: { frequency: 'X2' } } }, time: 1773316800, clientData: { hdsTimePrecision: 'day' } }, status: 'check', extraction: EXTRACTION },
    { kind: 'proposed-value', about: GRID, candidateId: 'c-r1c14-b', printed: { label: '14', value: 'P' }, anchor: BOX, grid: { row: 2, column: 14 }, proposal: { itemKey: 'fertility-cycles-peak-day', type: 'activity/plain', content: null, time: 1773316800, clientData: { hdsTimePrecision: 'day' } }, status: 'check', extraction: EXTRACTION },
    { kind: 'proposed-value', about: GRID, candidateId: 'c-r1c15', printed: { label: '15' }, anchor: { ...BOX, bbox: [43.1, 22.4, 2.5, 12.9] }, grid: { row: 2, column: 15 }, status: 'unmapped', reason: 'not-read', extraction: EXTRACTION },
    // a box the chart marks unsure (4.77.0): asked, with the reading without its mark; and with no single reading, no proposal
    { kind: 'proposed-value', about: GRID, candidateId: 'c-r1c18', printed: { label: '18', value: '10WL ?' }, anchor: { ...BOX, bbox: [50.9, 22.4, 2.5, 12.9] }, grid: { row: 2, column: 18 }, proposal: { itemKey: 'body-vulva-mucus-inspect', type: 'vulva-mucus-inspect/9d-vector', content: { vectors: { stretchability: 1 }, source: { key: 'creighton', sourceData: '10WL' } }, time: 1773662400, clientData: { hdsTimePrecision: 'day' } }, status: 'ask', reason: 'marked-unsure', extraction: EXTRACTION },
    { kind: 'proposed-value', about: GRID, candidateId: 'c-r1c19', printed: { label: '19', value: 'L ? AD' }, anchor: { ...BOX, bbox: [53.5, 22.4, 2.5, 12.9] }, grid: { row: 2, column: 19 }, status: 'ask', reason: 'marked-unsure', extraction: EXTRACTION },
    // a box's stamp (4.78.0): a fourth part of its box, seen on the picture; and a box whose stamp and writing differ, asked whole
    { kind: 'proposed-value', about: GRID, candidateId: 'c-r1c14-s', printed: { label: '14', value: 'green' }, anchor: BOX, grid: { row: 2, column: 14 }, proposal: { itemKey: 'fertility-cycles-chart-stamp', type: 'fertility/chart-stamp-v1', content: { method: 'creighton', stamp: 'green' }, time: 1773316800, clientData: { hdsTimePrecision: 'day' } }, status: 'check', extraction: { ...EXTRACTION, backend: 'pixels' } },
    { kind: 'proposed-value', about: GRID, candidateId: 'c-r1c20-a', printed: { label: '20', value: '10KL' }, anchor: { ...BOX, bbox: [56.1, 22.4, 2.5, 12.9] }, grid: { row: 2, column: 20 }, proposal: { itemKey: 'body-vulva-mucus-inspect', type: 'vulva-mucus-inspect/9d-vector', content: { vectors: { stretchability: 1 }, source: { key: 'creighton', sourceData: '10KL' } }, time: 1773835200, clientData: { hdsTimePrecision: 'day' } }, status: 'ask', reason: 'stamp-differs', extraction: EXTRACTION },
    { kind: 'proposed-value', about: GRID, candidateId: 'c-r1c20-s', printed: { label: '20', value: 'red' }, anchor: { ...BOX, bbox: [56.1, 22.4, 2.5, 12.9] }, grid: { row: 2, column: 20 }, proposal: { itemKey: 'fertility-cycles-chart-stamp', type: 'fertility/chart-stamp-v1', content: { method: 'creighton', stamp: 'red' }, time: 1773835200, clientData: { hdsTimePrecision: 'day' } }, status: 'ask', reason: 'stamp-differs', extraction: { ...EXTRACTION, backend: 'pixels' } }
  ],
  'proposed-document': [
    { kind: 'proposed-document', about: DOC, candidateId: 'd-5c2e9a14', proposal: { documentKind: 'laboratory-report', time: 1773316800, timePrecision: 'day' }, anchor: ANCHOR, status: 'clear', extraction: EXTRACTION },
    { kind: 'proposed-document', about: DOC, candidateId: 'd-1', proposal: { documentKind: 'laboratory-report' }, status: 'check' },
    { kind: 'proposed-document', about: DOC, candidateId: 'd-2', replaces: 'd-1', proposal: { time: 1772366400, timePrecision: 'month' }, status: 'check' }
  ],
  answer: [
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0012', about: DOC, action: 'confirm', candidateIds: ['c-3f9a1e0b', 'c-79'], written: [{ candidateId: 'c-3f9a1e0b', eventId: 'ckq3w8n1x0020' }, { candidateId: 'c-79', eventId: 'ckq3w8n1x0021' }] },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0013', about: DOC, action: 'correct', candidateIds: ['c-3f9a1e0b'], written: [{ candidateId: 'c-3f9a1e0b', eventId: 'ckq3w8n1x0022' }] },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0014', about: DOC, action: 'choose', option: 'g/dL', candidateIds: ['c-78'] },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0015', about: DOC, action: 'not-mine' },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0015', about: DOC, action: 'confirm', basis: 'profile-match' },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0016', about: DOC, action: 'confirm', time: 1773316800, timePrecision: 'day' },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0016', about: DOC, action: 'confirm', timePrecision: 'unknown' },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0017', about: DOC, action: 'duplicate', candidateIds: ['c-3f9a1e0b'] },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0017', about: DOC, action: 'duplicate', candidateIds: ['c-3f9a1e0b', 'c-79'], basis: 'existing-value' },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0018', about: DOC, action: 'skip', candidateIds: ['c-77'] },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0019', about: DOC, action: 'skip', candidateIds: ['c-79'], note: 'I think this one was taken after lunch.' },
    // a professional's copy (4.87.0): values handed over to the person, as proposed and as corrected
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0018', about: DOC, action: 'skip', candidateIds: ['c-77', 'c-3f9a1e0b'], basis: 'handed-over' },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0019', about: DOC, action: 'skip', candidateIds: ['c-79'], basis: 'handed-over-corrected' },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0024', about: DOC, action: 'confirm', candidateIds: ['d-5c2e9a14'], applied: ['time', 'kind'], note: 'The follow-up blood test.' },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0025', about: DOC, action: 'choose', option: 'laboratory-report', candidateIds: ['d-1'] },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0026', about: DOC, action: 'confirm', candidateIds: ['d-1'], time: 1773316800, timePrecision: 'day' },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0027', about: DOC, action: 'skip', candidateIds: ['d-2'], basis: 'not-pending' },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0028', about: GRID, action: 'confirm', time: 1773316800, timePrecision: 'day' },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0040', about: TABLE, action: 'confirm', time: 1773316800, timePrecision: 'day' },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0050', about: PAGES, action: 'confirm', time: 1773316800, timePrecision: 'day' },
    { kind: 'answer', inReplyTo: 'ckq3w8n1x0051', about: PAGES, action: 'skip' }
  ]
};
const KINDS = Object.keys(VALID);

const VALID_ALERTS = [
  { kind: 'task-status', about: DOC, status: 'received', attempt: 1 },
  { kind: 'task-status', about: DOC, status: 'on-hold', attempt: 1 },
  { kind: 'task-status', about: DOC, status: 'awaiting-answers', attempt: 1, counts: { proposed: 12, questions: 1, keptAside: 2, dropped: 3 } },
  { kind: 'task-status', about: GRID, status: 'awaiting-answers', attempt: 1, counts: { proposed: 140, questions: 6, notRead: 11 } },
  { kind: 'task-status', about: DOC, status: 'error', attempt: 2, errorCode: 'x-acme-scanner-offline' },
  { kind: 'notice', code: 'no-result-found', about: DOC },
  { kind: 'notice', code: 'typed-text-not-read' },
  { kind: 'notice', code: 'several-sampling-dates', about: DOC },
  { kind: 'notice', code: 'columns-not-read', about: TABLE },
  { kind: 'notice', code: 'pages-not-read', about: PICTURE },
  { kind: 'notice', code: 'several-result-columns', about: DOC },
  { kind: 'notice', code: 'lines-may-be-missing', about: TABLE },
  { kind: 'notice', code: 'grid-not-located', about: GRID },
  { kind: 'notice', code: 'kind-not-read', about: GRID },
  { kind: 'notice', code: 'picture-too-small', about: PICTURE },
  { kind: 'notice', code: 'note-not-read', about: DOC },
  { kind: 'notice', code: 'ready' },
  { kind: 'task-status', about: DOC, status: 'error', attempt: 1, errorCode: 'reading-failed' },
  { kind: 'task-status', about: DOC, status: 'on-hold', attempt: 1, holdCode: 'daily-limit' },
  { kind: 'question', eventId: 'ckq3w8n1x0011', about: DOC },
  { kind: 'proposed-values', about: DOC, count: 12 },
  { kind: 'service-state', state: 'limited', reason: 'daily-limit', what: ['picture'], scope: 'system', until: 1773360000, version: 1773316800123 },
  { kind: 'service-state', state: 'limited', what: ['chart'], scope: 'relationship', version: 2 },
  { kind: 'service-state', state: 'paused', reason: 'paused', scope: 'person', version: 3 },
  { kind: 'service-state', state: 'available', version: 4 },
  { kind: 'answer', eventId: 'ckq3w8n1x0030', inReplyTo: 'ckq3w8n1x0012', about: DOC }
];
const ALERT_KINDS = ['task-status', 'notice', 'question', 'proposed-values', 'answer', 'service-state'];

describe('[CNV] conversation', () => {
  describe('[CNV-STR] the conversation-items root', () => {
    it('[CNV-STR-1] is a root marked explicitGrantOnly, with no children in the model, named for consent screens', () => {
      const root = streams.streamsById['conversation-items'];
      assert.ok(root, 'conversation-items must exist');
      assert.strictEqual(root.parentId, null);
      assert.strictEqual(root.explicitGrantOnly, true);
      assert.ok(!root.children || root.children.length === 0, 'its children are created by the person\'s app');
      assert.ok(streams.roots.find((r) => r.id === 'conversation-items'));
      assert.strictEqual(root.label.en, root.name);
      assert.ok(root.label.fr && root.description.en && root.description.fr);
    });

    it('[CNV-STR-2] no item on the root', () => {
      const on = Object.entries(itemsById).filter(([, i]) => i.streamId === 'conversation-items').map(([k]) => k);
      assert.deepStrictEqual(on, []);
    });

    it('[CNV-STR-3] the Reader\'s v1 app tree is still not a model stream', () => {
      for (const id of ['hds-reader', 'hds-reader-inbox', 'hds-reader-dialogue', 'hds-reader-app']) {
        assert.strictEqual(streams.streamsById[id], undefined, id);
      }
    });
  });

  for (const [flavour, make] of FLAVOURS) {
    describe(`[CNV-ET] ${TYPE}, ${flavour}`, () => {
      let validate;

      before(() => {
        const ajv = make();
        addFormats(ajv);
        validate = ajv.compile(eventTypesById(TYPE));
      });

      it('[CNV-ET-1] accepts an item of every kind', () => {
        for (const [k, list] of Object.entries(VALID)) {
          for (const m of list) assert.ok(validate(m), `${k}: ${JSON.stringify(m)} ${JSON.stringify(validate.errors)}`);
        }
      });

      it('[CNV-ET-2] every kind is closed, and so is every object in it', () => {
        for (const [k, list] of Object.entries(VALID)) {
          assert.ok(!validate({ ...list[0], comment: 'free text' }), k);
          if (k !== 'answer') assert.ok(!validate({ ...list[0], note: 'free text' }), k + ': a note is hers, on an answer only');
          assert.ok(!validate({ ...list[0], text: { en: 'Is this right?' } }), k + ': no text in this version');
        }
        const pd = VALID['proposed-document'][0];
        for (const bad of [
          { ...pd, printed: { label: 'Date', value: '12.03.2026' } },
          { ...pd, proposal: { ...pd.proposal, title: 'Bilan sanguin' } },
          { ...pd, proposal: { ...pd.proposal, class: { system: 'http://snomed.info/sct', code: '371525003' } } },
          { ...pd, anchor: { ...ANCHOR, text: '12.03.2026' } },
          { ...pd, extraction: { ...EXTRACTION, confirmedBy: 'person' } }
        ]) {
          assert.ok(!validate(bad), JSON.stringify(bad));
        }
        const [, , dateQ, , idQ] = VALID.question;
        for (const bad of [
          { ...idQ, context: { ...idQ.context, address: 'Rue X 1' } },
          { ...idQ, context: { identity: { ...idQ.context.identity, insuranceNumber: '756.1234' } } },
          { ...idQ, context: { identity: { ...idQ.context.identity, sex: 'F' } } },
          { ...idQ, context: { printed: { label: 'Nom', value: 'DUPONT' } } },
          { ...dateQ, context: { dates: [{ day: '2026-03-12', text: '12.03.2026', person: 'Dr Martin' }] } },
          { ...idQ, context: { anchor: { ...ANCHOR, text: 'DUPONT' } } },
          { ...proposed, printed: { ...proposed.printed, ocr: 'Ferritine 48 ng/mL' } },
          { ...proposed, anchor: { ...ANCHOR, text: 'Ferritine' } },
          { ...proposed, proposal: { ...proposed.proposal, note: 'x' } },
          { ...proposed, proposal: { ...proposed.proposal, clientData: { hdsTimeText: 'spring 2019' } } },
          { ...proposed, extraction: { ...EXTRACTION, confirmedBy: 'person' } },
          { ...proposed, extraction: { ...EXTRACTION, prompt: 'Read the lab report' } },
          { ...VALID.answer[0], written: [{ candidateId: 'c-3f9a1e0b', eventId: 'ckq3w8n1x0020', value: 48 }] }
        ]) {
          assert.ok(!validate(bad), JSON.stringify(bad));
        }
      });

      it('[CNV-ET-3] a missing or unknown kind fails; the reader-v1 kinds are not kinds here', () => {
        assert.ok(!validate({}));
        for (const kind of ['text', 'chat', 'job', 'summary', 'notice', 'reading', 'access-request', 'access-result', 'written', 'Question']) {
          assert.ok(!validate({ kind, about: DOC, code: 'x' }), kind);
        }
        assert.ok(!validate({ ...proposed, kind: 'question' }), 'a proposed-value shape under another kind');
      });

      it('[CNV-ET-4] required fields per kind', () => {
        const { about: _a, ...qNoAbout } = VALID.question[0];
        assert.ok(!validate(qNoAbout), 'question without about');
        assert.ok(!validate({ kind: 'question', about: DOC }), 'question without code');
        for (const f of ['about', 'candidateId', 'printed', 'status', 'extraction']) {
          const { [f]: _, ...partial } = proposed;
          assert.ok(!validate(partial), 'proposed-value without ' + f);
        }
        for (const f of Object.keys(EXTRACTION)) {
          const { [f]: _, ...partial } = EXTRACTION;
          assert.ok(!validate({ ...proposed, extraction: partial }), 'extraction without ' + f);
        }
        for (const f of ['inReplyTo', 'about', 'action']) {
          const { [f]: _, ...partial } = VALID.answer[0];
          assert.ok(!validate(partial), 'answer without ' + f);
        }
        assert.ok(!validate({ ...proposed, printed: { value: '48' } }), 'printed without label');
        assert.ok(!validate({ ...proposed, printed: { label: 'X' } }), 'printed without value');
        assert.ok(!validate({ ...proposed, printed: { label: 'X' }, status: 'unmapped', reason: 'no-item' }), 'printed without value, another reason');
        const notRead = VALID['proposed-value'].at(-1);
        for (const grid of [{}, { row: 2 }, { column: 14 }, { row: 0, column: 1 }, { row: 1, column: 100 }, { row: 1.5, column: 1 }, { row: 2, column: 14, part: 'mucus' }]) {
          assert.ok(!validate({ ...notRead, grid }), 'grid ' + JSON.stringify(grid));
          assert.ok(!validate({ ...VALID.question.at(-1), context: { ...VALID.question.at(-1).context, grid } }), 'context.grid ' + JSON.stringify(grid));
        }
        const colQ = VALID.question.find((q) => q.code === 'which-column-date');
        const colV = VALID['proposed-value'].find((v) => v.column);
        for (const column of [{}, { index: 0 }, { index: 100 }, { index: 1.5 }, { index: 2, page: 1 }]) {
          assert.ok(!validate({ ...colV, column }), 'column ' + JSON.stringify(column));
          assert.ok(!validate({ ...colQ, context: { ...colQ.context, column } }), 'context.column ' + JSON.stringify(column));
        }
        for (const content of [null, 48, {}]) assert.ok(validate({ ...proposed, proposal: { ...proposed.proposal, content } }), 'proposal.content ' + JSON.stringify(content));
        // 4.86.0: a code (a string option of the type, e.g. reproductive-sexuality/detailed `unspecified`), never free text
        for (const content of ['unspecified', 'low', '6-12-months', '2-4-per-month', '4-plus-per-week', 'a'.repeat(64)]) assert.ok(validate({ ...proposed, proposal: { ...proposed.proposal, content } }), 'proposal.content ' + JSON.stringify(content));
        for (const content of ['48', '2024-01-01', '12-', 'Unspecified', 'not stated', '-low', 'low-', 'low--high', 'a'.repeat(65), '']) assert.ok(!validate({ ...proposed, proposal: { ...proposed.proposal, content } }), 'proposal.content ' + JSON.stringify(content));
        const { content: _c, ...noContent } = proposed.proposal;
        assert.ok(!validate({ ...proposed, proposal: noContent }), 'proposal without content, null is written');
        assert.ok(!validate({ ...VALID.question[4], context: {} }), 'an empty context');
        assert.ok(!validate({ ...VALID.question[4], context: { identity: {} } }), 'an empty identity');
        assert.ok(!validate({ ...VALID.question[2], context: { dates: [] } }), 'no dates');
        assert.ok(!validate({ ...VALID.question[2], context: { dates: [{ day: '2026-03-12' }] } }), 'a date without its text');
        // a date's anchor (4.47.0): the hdsSourceAnchor shape, closed, nothing printed in it
        const picDate = VALID.question.find((q) => q.about === PICTURE && q.code === 'which-date');
        const withAnchor = (anchor) => ({ ...picDate, context: { dates: [{ ...picDate.context.dates[0], anchor }] } });
        assert.ok(validate(withAnchor({ attachmentId: 'ckq3w8n1x0004a', page: 1 })), 'a date anchor without eventId or bbox is still the anchor shape (the MUST asks bbox)');
        for (const anchor of [{}, { page: 1 }, { attachmentId: 'a' }, { ...SHOT, page: 0 }, { ...SHOT, bbox: [1, 2, 3] }, { ...SHOT, bbox: [1, 2, 3, 101] }, { ...SHOT, text: '12.03.2026' }, { ...SHOT, eventId: 'not an id' }, '12.03.2026']) {
          assert.ok(!validate(withAnchor(anchor)), 'dates[].anchor ' + JSON.stringify(anchor));
        }
        assert.ok(!validate({ ...VALID.answer[0], written: [] }), 'an empty written');
        assert.ok(!validate({ ...VALID.answer[0], written: [{ candidateId: 'c-1' }] }), 'written without eventId');
        const pd = VALID['proposed-document'][0];
        for (const f of ['about', 'candidateId', 'proposal', 'status']) {
          const { [f]: _, ...partial } = pd;
          assert.ok(!validate(partial), 'proposed-document without ' + f);
        }
        const { extraction: _e, anchor: _an, ...bare } = pd;
        assert.ok(validate(bare), 'proposed-document without extraction or anchor ' + JSON.stringify(validate.errors));
        assert.ok(!validate({ ...pd, proposal: {} }), 'an empty proposal');
        assert.ok(!validate({ ...pd, proposal: { time: 1773316800 } }), 'a time without its precision');
        assert.ok(!validate({ ...pd, proposal: { documentKind: 'other', timePrecision: 'day' } }), 'a precision without a time');
      });

      it('[CNV-ET-5] codes, ids, options and dates reject free text and values outside the lists', () => {
        const answer = { kind: 'answer', inReplyTo: 'ckq3w8n1x0016', about: DOC, action: 'confirm' };
        const q = VALID.question[0];
        for (const bad of [
          { ...q, code: 'Which unit is it?' },
          { ...q, code: 'X-acme-q' },
          { ...q, code: '-x' },
          { ...q, about: 'document' + ' ' },
          { ...q, about: 'x'.repeat(65) },
          { ...q, candidateId: 'Ferritine 48' },
          { ...q, options: ['grams per litre'] },
          { ...VALID.question[4], context: { identity: { birthDay: '14.03.1985' } } },
          { ...VALID.question[4], context: { identity: { name: 'x'.repeat(129) } } },
          { ...VALID.question[2], context: { dates: [{ day: '2026-3-12', text: '12.3.26' }] } },
          { ...VALID.question[2], context: { dates: [{ day: '2026-03-12', text: '12.03.26', role: 'birth' }] } },
          { ...VALID.question[2], context: { dates: Array(7).fill({ day: '2026-03-12', text: '12.03.26' }) } },
          { ...answer, inReplyTo: 'not an id' },
          { ...answer, action: 'choose', option: 'the second one' },
          { ...answer, action: 'correct', value: 4.8 },
          { ...answer, action: 'correct', eventType: 'concentration/ug-l' },
          { ...answer, action: 'correct', itemKey: 'body-blood-serum-ferritin' },
          { ...answer, basis: 'name-match' },
          { ...proposed, printed: { ...proposed.printed, time: '08:30' } },
          { ...proposed, printed: { ...proposed.printed, samplingTime: '8.30 am' } },
          { ...proposed, printed: { ...proposed.printed, samplingTime: '25:00' } },
          { ...proposed, printed: { ...proposed.printed, samplingTime: '8h30' } },
          { ...proposed, printed: { ...proposed.printed, samplingTime: 830 } },
          { ...proposed, anchor: { ...proposed.anchor, eventId: 'not an id' } },
          { ...answer, eventIds: ['ckq3w8n1x0020'] },
          { ...answer, candidateIds: ['Ferritine 48'] },
          { ...answer, time: '2026-03-12', timePrecision: 'day' },
          { ...answer, time: 1773316800, timePrecision: 'minute' },
          { ...answer, written: [{ candidateId: 'c-1', eventId: 'ck/../x' }] },
          { ...proposed, candidateId: 'Ferritine 48 ng/mL' },
          { ...proposed, replaces: 'Ferritine 48' },
          { ...q, options: ['x'.repeat(129)] },
          { ...answer, action: 'choose', option: 'x'.repeat(129) },
          { ...proposed, confidence: 0.92 },
          { ...proposed, kbEntries: ['alias.fr.ferritine'] },
          { ...proposed, requestKey: 'serum|label:fr:cholestérol hdl' },
          { ...proposed, reason: 'special-category' },
          { ...proposed, reason: 'other-person' },
          { ...proposed, status: 'written' },
          { ...proposed, proposal: { ...proposed.proposal, clientData: { hdsTimePrecision: 'approx' } } },
          { ...proposed, proposal: { ...proposed.proposal, content: '48' } },
          { ...proposed, extraction: { ...EXTRACTION, engine: 'HDS Reader' } },
          { ...proposed, extraction: { ...EXTRACTION, backend: 'read by Dr Martin' } },
          { ...answer, note: '' },
          { ...answer, note: 'x'.repeat(1001) },
          { ...answer, note: { en: 'yes' } },
          { ...answer, applied: ['date'] },
          { ...answer, applied: [] },
          { ...answer, applied: ['time', 'time'] },
          { ...answer, basis: 'pending' },
          { ...VALID['proposed-document'][0], proposal: { documentKind: 'Laboratory report' } },
          { ...VALID['proposed-document'][0], proposal: { documentKind: { system: 'http://snomed.info/sct', code: '4241000179101' } } },
          { ...VALID['proposed-document'][0], proposal: { documentKind: 'x'.repeat(65) } },
          { ...VALID['proposed-document'][0], proposal: { time: 1773316800, timePrecision: 'unknown' } },
          { ...VALID['proposed-document'][0], proposal: { time: 1773316800, timePrecision: 'approx' } },
          { ...VALID['proposed-document'][0], proposal: { time: '2026-03-12', timePrecision: 'day' } },
          { ...VALID['proposed-document'][0], status: 'unmapped' },
          { ...VALID['proposed-document'][0], status: 'kept-aside' },
          { ...VALID['proposed-document'][0], candidateId: 'Laboratory report' },
          { ...VALID['proposed-document'][0], about: 'not an id' }
        ]) {
          assert.ok(!validate(bad), JSON.stringify(bad));
        }
      });
    });

    describe(`[CNV-AL] the conversation alerts' hds block, ${flavour}`, () => {
      let validate, upstream;

      before(() => {
        const ajv = make();
        addFormats(ajv);
        validate = ajv.compile(ALERT);
        upstream = make().compile(legacy.types['notification/alert-cmc']);
      });

      it('[CNV-AL-1] accepts every kind', () => {
        for (const a of VALID_ALERTS) assert.ok(validate(a), JSON.stringify(a) + ' ' + JSON.stringify(validate.errors));
      });

      it('[CNV-AL-2] every kind is closed and carries no value, text, name, date, item key or stream id', () => {
        for (const a of VALID_ALERTS) {
          for (const extra of [{ value: 48 }, { label: 'Ferritine' }, { text: 'Please check' }, { name: 'DUPONT Marie' }, { date: '2026-03-12' }, { itemKey: 'body-weight' }, { streamId: 'conv-k3x9q2m7a1b0' }]) {
            assert.ok(!validate({ ...a, ...extra }), a.kind + ' ' + JSON.stringify(extra));
          }
        }
        assert.ok(!validate({ ...VALID_ALERTS[1], counts: { written: 3 } }), 'no written count: her app writes');
        assert.ok(!validate({ ...VALID_ALERTS[1], counts: { readings: 3 } }), 'no readings count');
        assert.ok(!validate({ ...VALID_ALERTS[1], counts: { notread: 3 } }), 'notRead, and no other spelling');
      });

      it('[CNV-AL-3] required fields, ids, codes and enums', () => {
        for (const bad of [
          {}, { kind: 'item-reminder', itemKey: 'body-weight' }, { kind: 'task-status', about: DOC, status: 'reading' },
          { kind: 'task-status', about: DOC, status: 'writing', attempt: 1 }, { kind: 'task-status', about: DOC, status: 'awaiting-access', attempt: 1 },
          { kind: 'task-status', about: DOC, status: 'reading', attempt: 0 }, { kind: 'task-status', about: DOC, status: 'error', attempt: 1, errorCode: 'Timeout reading Ferritine' },
          { kind: 'notice' }, { kind: 'notice', code: 'We could not read page 2' }, { kind: 'notice', code: 'x', about: 'Ferritine 48' },
          { kind: 'question', eventId: 'ckq3w8n1x0011' }, { kind: 'question', about: DOC }, { kind: 'question', eventId: 'x'.repeat(65), about: DOC },
          { kind: 'proposed-values', about: DOC }, { kind: 'proposed-values', about: DOC, count: 0 }, { kind: 'proposed-values', about: DOC, count: 1.5 },
          { kind: 'answer', eventId: 'ckq3w8n1x0030', about: DOC }, { kind: 'answer', eventId: 'ck/../x', inReplyTo: 'a', about: DOC }
        ]) {
          assert.ok(!validate(bad), JSON.stringify(bad));
        }
      });

      it('[CNV-AL-4] a full alert with each hds block is still accepted by the upstream notification/alert-cmc schema', () => {
        for (const hds of VALID_ALERTS) {
          const alert = { level: 'info', title: { en: 'T' }, body: { en: 'B' }, code: 'hds-' + hds.kind, hds };
          assert.ok(upstream(alert), JSON.stringify(upstream.errors));
        }
      });
    });
  }

  describe('[CNV-SHAPE] shapes, pinned', () => {
    const schema = eventTypesById(TYPE);
    const reader = eventTypesById('message/hds-reader-v1');

    it('[CNV-SHAPE-1] one closed branch per kind, discriminated by a one-value enum, in the portable subset', () => {
      for (const s of [schema, ALERT]) {
        assert.deepStrictEqual(s.required, ['kind']);
        assert.strictEqual(s.properties, undefined, 'no root properties');
        for (const b of s.oneOf) {
          assert.strictEqual(b.additionalProperties, false);
          assert.ok(b.required.includes('kind'));
          assert.strictEqual(b.properties.kind.enum.length, 1);
        }
        assert.ok(!PORTABLE.test(JSON.stringify(s)), 'no if/then/else/const/not/$ref (the cores compile draft-04)');
        assert.ok(!/\(\?[=!<]/.test(JSON.stringify(s)), 'no lookaround in a pattern (not every regex engine has it)');
      }
      assert.deepStrictEqual(schema.oneOf.map((b) => b.properties.kind.enum[0]), KINDS);
      assert.deepStrictEqual(ALERT.oneOf.map((b) => b.properties.kind.enum[0]), ALERT_KINDS);
    });

    it('[CNV-SHAPE-2] every kind has exactly these fields, and these required', () => {
      const SHAPES = {
        question: [['kind', 'about', 'code'], ['kind', 'about', 'code', 'candidateId', 'options', 'context']],
        'proposed-value': [['kind', 'about', 'candidateId', 'printed', 'status', 'extraction'], ['kind', 'about', 'candidateId', 'replaces', 'printed', 'anchor', 'grid', 'mismatch', 'column', 'proposal', 'status', 'reason', 'requestKey', 'askOneByOne', 'specimenImplied', 'extraction']],
        'proposed-document': [['kind', 'about', 'candidateId', 'proposal', 'status'], ['kind', 'about', 'candidateId', 'replaces', 'proposal', 'anchor', 'status', 'extraction']],
        answer: [['kind', 'inReplyTo', 'about', 'action'], ['kind', 'inReplyTo', 'about', 'action', 'candidateIds', 'option', 'time', 'timePrecision', 'basis', 'written', 'applied', 'note']]
      };
      const pdProposal = branch(schema, 'proposed-document').properties.proposal;
      assert.deepStrictEqual(Object.keys(pdProposal.properties), ['documentKind', 'time', 'timePrecision']);
      assert.deepStrictEqual(branch(schema, 'answer').properties.applied.items.enum, ['time', 'kind']);
      assert.strictEqual(pdProposal.minProperties, 1);
      assert.deepStrictEqual(pdProposal.dependencies, { time: ['timePrecision'], timePrecision: ['time'] });
      assert.deepStrictEqual(pdProposal.properties.timePrecision.enum, ['day', 'month', 'year']);
      assert.deepStrictEqual(branch(schema, 'proposed-document').properties.status.enum, ['clear', 'check']);
      const note = branch(schema, 'answer').properties.note;
      assert.deepStrictEqual([note.type, note.minLength, note.maxLength], ['string', 1, 1000]);
      for (const [k, [required, props]] of Object.entries(SHAPES)) {
        assert.deepStrictEqual(branch(schema, k).required, required, k + ' required');
        assert.deepStrictEqual(Object.keys(branch(schema, k).properties), props, k + ' properties');
      }
      const ctx = branch(schema, 'question').properties.context;
      assert.deepStrictEqual(Object.keys(ctx.properties), ['identity', 'dates', 'grid', 'column', 'anchor', 'printedDate', 'mismatches']);
      assert.deepStrictEqual([ctx.properties.column.required, Object.keys(ctx.properties.column.properties)], [['index'], ['index']]);
      assert.deepStrictEqual(strip(ctx.properties.column), strip(branch(schema, 'proposed-value').properties.column), 'a value\'s column is its question\'s');
      assert.deepStrictEqual(strip(ctx.properties.grid), strip(branch(schema, 'proposed-value').properties.grid));
      assert.deepStrictEqual(ctx.properties.grid.required, ['row', 'column']);
      assert.deepStrictEqual(Object.keys(ctx.properties.identity.properties), ['name', 'birthDate', 'birthDay']);
      assert.deepStrictEqual(ctx.properties.dates.items.required, ['day', 'text']);
      assert.deepStrictEqual(Object.keys(ctx.properties.dates.items.properties), ['day', 'text', 'label', 'role', 'anchor']);
      assert.deepStrictEqual(ctx.properties.dates.items.properties.role.enum, ['sampling', 'report', 'received', 'other']);
      const w = branch(schema, 'answer').properties.written.items;
      assert.deepStrictEqual(w.required, ['candidateId', 'eventId']);
      assert.deepStrictEqual(Object.keys(w.properties), ['candidateId', 'eventId']);
      const ALERT_SHAPES = {
        'task-status': [['kind', 'about', 'status', 'attempt'], ['kind', 'about', 'status', 'attempt', 'counts', 'errorCode', 'holdCode', 'progress']],
        notice: [['kind', 'code'], ['kind', 'code', 'about']],
        question: [['kind', 'eventId', 'about'], ['kind', 'eventId', 'about']],
        'proposed-values': [['kind', 'about', 'count'], ['kind', 'about', 'count']],
        answer: [['kind', 'eventId', 'inReplyTo', 'about'], ['kind', 'eventId', 'inReplyTo', 'about']],
        'service-state': [['kind', 'state', 'version'], ['kind', 'state', 'reason', 'what', 'scope', 'until', 'version']]
      };
      for (const [k, [required, props]] of Object.entries(ALERT_SHAPES)) {
        assert.deepStrictEqual(branch(ALERT, k).required, required, 'alert ' + k + ' required');
        assert.deepStrictEqual(Object.keys(branch(ALERT, k).properties), props, 'alert ' + k + ' properties');
      }
      assert.deepStrictEqual(Object.keys(branch(ALERT, 'task-status').properties.counts.properties), ['proposed', 'questions', 'keptAside', 'dropped', 'notRead']);
    });

    it('[CNV-DOC-STATUS] the two pages list exactly the statuses of the schema', () => {
      const { STATUSES } = require('../src/schemas/conversationAlert');
      for (const [file, line] of [['CONVERSATION.md', /^\| `task-status` \| contact → person \| .*$/m], ['CUSTOM-FIELDS-AND-SYSTEM.md', /^- `status` is one of [^;]*;/m]]) {
        const text = line.exec(fs.readFileSync(path.join(__dirname, '../documentation', file), 'utf8'))[0];
        const list = file === 'CONVERSATION.md' ? /`status` \((.*?`error`)\)/.exec(text)[1] : text;
        assert.deepStrictEqual([...list.matchAll(/`([a-z-]+)`/g)].map((m) => m[1]).filter((c) => c !== 'status'), STATUSES, file);
      }
    });

    it('[CNV-SHAPE-3] every enum is exactly this list', () => {
      assert.deepStrictEqual(branch(schema, 'answer').properties.action.enum, ['confirm', 'correct', 'not-mine', 'skip', 'choose', 'request-item', 'duplicate']);
      assert.deepStrictEqual(branch(schema, 'answer').properties.timePrecision.enum, ['day', 'month', 'year', 'unknown']);
      assert.deepStrictEqual(branch(schema, 'answer').properties.basis.enum, ['profile-match', 'existing-value', 'not-pending', 'handed-over', 'handed-over-corrected']);
      assert.deepStrictEqual(branch(ALERT, 'task-status').properties.status.enum, ['received', 'reading', 'on-hold', 'awaiting-answers', 'done', 'error']);
      assert.strictEqual(branch(schema, 'question').properties.code.enum, undefined, 'an open code');
      const codeRe = new RegExp(branch(schema, 'question').properties.code.pattern);
      for (const c of [...HDS_CODES, 'x-acme-which-lab']) assert.ok(codeRe.test(c), c);
    });

    it('[CNV-SHAPE-4] the copies are the same definitions as their sources', () => {
      const pv = branch(schema, 'proposed-value').properties;
      const rd = branch(reader, 'reading').properties;
      for (const f of ['candidateId', 'requestKey', 'askOneByOne', 'specimenImplied']) {
        assert.deepStrictEqual(strip(pv[f]), strip(rd[f]), 'proposed-value.' + f + ' = reader-v1 reading.' + f);
      }
      // status is reader-v1's plus ask (4.77.0)
      assert.deepStrictEqual({ ...strip(pv.status), enum: pv.status.enum.slice(0, -1) }, strip(rd.status), 'proposed-value.status = reader-v1 reading.status + ask');
      assert.deepStrictEqual(pv.status.enum, [...rd.status.enum, 'ask']);
      // reason is reader-v1's plus not-read, proposal's content may be null (4.36.0); plus marked-unsure (4.77.0) and
      // stamp-differs (4.78.0); plus not-visible (4.93.0)
      assert.deepStrictEqual(pv.reason.enum, [...rd.reason.enum, 'not-read', 'marked-unsure', 'stamp-differs', 'not-visible']);
      const nonNull = strip(pv.proposal);
      assert.deepStrictEqual(nonNull.properties.content.type, ['number', 'object', 'string', 'null']);
      nonNull.properties.content.type.pop();
      // plus clientData.hdsRescaledFrom (4.101.0), conversation-v1 only: reader-v1 is superseded and unchanged
      const cd = nonNull.properties.clientData;
      assert.deepStrictEqual(Object.keys(cd.properties), ['hdsRefRange', 'hdsFlag', 'hdsInterpretation', 'hdsComparator', 'hdsTimePrecision', 'hdsRescaledFrom']);
      const noDesc = (s) => JSON.parse(JSON.stringify(s).replace(/"description":"[^"]*",?/g, ''));
      assert.deepStrictEqual(noDesc(cd.properties.hdsRescaledFrom), noDesc(strip(keys.hdsRescaledFrom)), 'the copy is the key\'s schema');
      delete cd.properties.hdsRescaledFrom;
      cd.description = strip(rd.proposal).properties.clientData.description;
      assert.deepStrictEqual(nonNull, strip(rd.proposal), 'proposed-value.proposal = reader-v1 reading.proposal, null aside, plus clientData.hdsRescaledFrom');
      // printed is reader-v1's plus the column's printed time (4.25.0), display only, and value optional (4.36.0, not-read)
      const { samplingTime, ...printedV1 } = strip(pv.printed).properties;
      assert.deepStrictEqual({ ...strip(pv.printed), required: ['label', 'value'], properties: printedV1 }, strip(rd.printed), 'proposed-value.printed = reader-v1 reading.printed + samplingTime');
      assert.deepStrictEqual(pv.printed.required, ['label']);
      assert.deepStrictEqual([samplingTime.type, samplingTime.maxLength, samplingTime.pattern], ['string', 5, '^([01][0-9]|2[0-3]):[0-5][0-9]$']);
      assert.deepStrictEqual(strip(pv.anchor), strip(keys.hdsSourceAnchor));
      assert.deepStrictEqual(strip(branch(schema, 'question').properties.context.properties.anchor), strip(keys.hdsSourceAnchor));
      assert.deepStrictEqual(strip(branch(schema, 'question').properties.context.properties.dates.items.properties.anchor), strip(keys.hdsSourceAnchor), 'a date\'s anchor (4.47.0)');
      assert.deepStrictEqual(Object.keys(pv.extraction.properties), ['engine', 'engineVersion', 'kbVersion', 'backend']);
      for (const f of Object.keys(pv.extraction.properties)) {
        assert.deepStrictEqual(strip(pv.extraction.properties[f]), strip(keys.hdsExtraction.properties[f]), 'extraction.' + f);
      }
      assert.deepStrictEqual(strip(pv.replaces), strip(pv.candidateId));
      // a proposed document reuses the proposed value's id, anchor and extraction shapes
      const pd = branch(schema, 'proposed-document').properties;
      for (const f of ['about', 'candidateId', 'replaces']) assert.deepStrictEqual(strip(pd[f]), strip(pv.candidateId), 'proposed-document.' + f);
      assert.deepStrictEqual(strip(pd.anchor), strip(keys.hdsSourceAnchor));
      assert.deepStrictEqual(strip(pd.extraction), strip(pv.extraction));
      const kindRe = new RegExp(pd.proposal.properties.documentKind.pattern);
      for (const k of Object.keys(KIND)) assert.ok(kindRe.test(k), 'a kind key is a proposal kind: ' + k);
      // Options are reader-v1's but up to 128 characters, so a which-analyte option holds any item key.
      const q = branch(schema, 'question').properties;
      const rq = branch(reader, 'question').properties;
      const widen = (s) => JSON.parse(JSON.stringify(strip(s)).replace('{1,64}', '{1,128}').replace(/"description":"[^"]*",?/g, ''));
      assert.deepStrictEqual(widen(q.options), widen(rq.options));
      assert.deepStrictEqual(strip(branch(schema, 'answer').properties.option), widen(branch(reader, 'answer').properties.option));
      assert.strictEqual(q.options.items.pattern, branch(schema, 'answer').properties.option.pattern);
      const optionRe = new RegExp(q.options.items.pattern);
      for (const k of Object.keys(itemsById)) assert.ok(optionRe.test(k), 'an item key is an option: ' + k);
      assert.strictEqual(pv.proposal.properties.itemKey.maxLength, 128);
      for (const f of ['action', 'candidateIds', 'time', 'timePrecision']) {
        assert.deepStrictEqual(strip(branch(schema, 'answer').properties[f].enum || branch(schema, 'answer').properties[f]), strip(branch(reader, 'answer').properties[f].enum || branch(reader, 'answer').properties[f]), 'answer.' + f + ' enum');
      }
      assert.deepStrictEqual(strip(branch(schema, 'answer').properties.candidateIds.items), strip(pv.candidateId));
      assert.deepStrictEqual(strip(branch(schema, 'answer').properties.written.items.properties.candidateId), strip(pv.candidateId));
    });

    it('[CNV-SHAPE-5] every event id, here and in the alerts, has the related path pattern and at most 64 characters', () => {
      const ids = [
        branch(schema, 'question').properties.about, branch(schema, 'question').properties.candidateId,
        branch(schema, 'proposed-value').properties.about, branch(schema, 'proposed-value').properties.replaces,
        branch(schema, 'proposed-document').properties.about, branch(schema, 'proposed-document').properties.replaces,
        branch(schema, 'answer').properties.inReplyTo, branch(schema, 'answer').properties.about,
        branch(schema, 'answer').properties.written.items.properties.eventId,
        ...ALERT.oneOf.flatMap((b) => ['about', 'eventId', 'inReplyTo'].filter((f) => b.properties[f]).map((f) => b.properties[f]))
      ];
      assert.strictEqual(ids.length, 17);
      for (const id of ids) {
        assert.strictEqual(id.pattern, ID_RE);
        assert.strictEqual(id.maxLength, 64);
      }
      assert.strictEqual(branch(ALERT, 'notice').properties.code.pattern, branch(schema, 'question').properties.code.pattern);
      assert.strictEqual(branch(ALERT, 'task-status').properties.errorCode.pattern, branch(reader, 'job').properties.errorCode.pattern);
    });

    it('[CNV-SHAPE-6] the alert schema is published with the pack, under json-schemas/', () => {
      const files = alertSchemas.toBePublished();
      assert.deepStrictEqual(files.map((f) => f.path + f.filename), ['./json-schemas/hds-conversation-alert.json']);
      assert.strictEqual(files[0].content, ALERT);
      assert.strictEqual(ALERT.$id, 'https://model.datasafe.dev/json-schemas/hds-conversation-alert.json');
      const built = path.join(__dirname, '../dist/json-schemas/hds-conversation-alert.json');
      if (fs.existsSync(path.join(__dirname, '../dist/pack.json')) && fs.existsSync(built)) {
        assert.deepStrictEqual(JSON.parse(fs.readFileSync(built, 'utf-8')), ALERT);
      }
    });
  });

  describe('[CNV-DOC] documented examples and the writer MUSTs', () => {
    const schema = eventTypesById(TYPE);
    const docs = jsonBlocks('CONVERSATION.md').filter((e) => e.type === TYPE);

    it('[CNV-DOC-1] the CONVERSATION.md examples are valid events, related-mirrored, and the proposal is valid against its type and item', () => {
      const validate = new AjvDraft04({ strict: false, logger: false }).compile(schema);
      assert.deepStrictEqual(docs.map((e) => e.content.kind), ['question', 'proposed-value', 'answer', 'answer', 'proposed-document', 'answer', 'question', 'proposed-value', 'proposed-value', 'proposed-value', 'proposed-value', 'proposed-value']);
      assert.deepStrictEqual([docs[10].content.status, docs[10].content.reason], ['ask', 'marked-unsure'], 'an ask is documented (4.77.0)');
      assert.deepStrictEqual([docs[11].content.status, docs[11].content.reason, docs[11].content.proposal.itemKey], ['ask', 'stamp-differs', 'fertility-cycles-chart-stamp'], 'a stamp that differs is documented (4.78.0)');
      assert.strictEqual(docs[3].content.basis, 'existing-value', 'the automatic duplicate is documented');
      assert.strictEqual(docs[1].content.anchor.eventId, docs[1].content.about, 'a self-contained anchor names its document');
      for (const e of docs) {
        assert.ok(validate(e.content), JSON.stringify(validate.errors));
        assert.strictEqual(e.streamIds.length, 1);
        assert.match(e.streamIds[0], /^conv-[a-z0-9]{12}$/);
        const ids = [...new Set([e.content.about, e.content.inReplyTo, ...(e.content.written || []).map((w) => w.eventId)].filter(Boolean))];
        assert.deepStrictEqual(Object.keys(e.clientData.related).sort(), ids.sort(), 'every id in content is mirrored in related');
      }
      // the proposed document: a pack kind, on received; her confirmation lists the document itself, with her note
      const [pd, pdAnswer] = [docs[4].content, docs[5].content];
      assert.ok(KIND[pd.proposal.documentKind], 'a documentKinds key');
      assert.strictEqual(docs[4].streamIds[0], docs[0].streamIds[0], 'on the received child');
      assert.strictEqual(pdAnswer.written, undefined, 'never the document in written');
      assert.deepStrictEqual(pdAnswer.applied, ['time', 'kind']);
      assert.deepStrictEqual(pdAnswer.candidateIds, [pd.candidateId]);
      assert.ok(pdAnswer.note);
      // the proposals of a grid, null content included, are what her app would store
      for (const m of [...docs.map((e) => e.content), ...VALID['proposed-value']].filter((x) => x.grid && x.proposal)) {
        const v = new Ajv({ strict: false }).compile(eventTypesById(m.proposal.type));
        assert.ok(v(m.proposal.content), m.candidateId + ' ' + JSON.stringify(v.errors));
        const gridItem = itemsById[m.proposal.itemKey];
        assert.ok((gridItem.eventType ? [gridItem.eventType] : gridItem.variations.eventType.options.map((o) => o.value)).includes(m.proposal.type), m.proposal.itemKey);
        // 4.66.0: an undated value has neither time nor precision
        if (m.proposal.time !== undefined) assert.deepStrictEqual([m.proposal.time % 86400, m.proposal.clientData.hdsTimePrecision], [43200, 'day'], m.candidateId);
        else assert.strictEqual(m.proposal.clientData?.hdsTimePrecision, undefined, m.candidateId);
      }
      const { proposal } = docs[1].content;
      const validateProposal = new Ajv({ strict: false }).compile(eventTypesById(proposal.type));
      assert.ok(validateProposal(proposal.content), JSON.stringify(validateProposal.errors));
      const item = itemsById[proposal.itemKey];
      const itemTypes = item.eventType ? [item.eventType] : item.variations.eventType.options.map((o) => o.value);
      assert.ok(itemTypes.includes(proposal.type), 'the item stores that type');
      assert.strictEqual(docs[0].streamIds[0], docs[1].streamIds[0], 'question and proposed value on the same received child');
      assert.notStrictEqual(docs[2].streamIds[0], docs[0].streamIds[0], 'the answer on the sent child');
    });

    it('[CNV-DOC-2] the writer MUSTs the schema cannot express hold on every documented and test example', () => {
      const ALLOWED = {
        'which-specimen': ['choose', 'skip'],
        'which-unit': ['choose', 'skip'],
        'which-analyte': ['choose', 'skip'],
        'is-fasting': ['choose', 'skip'],
        'which-date': ['confirm', 'skip'],
        'is-this-yours': ['confirm', 'not-mine', 'skip'],
        'which-document-kind': ['choose', 'skip'],
        'which-document-date': ['confirm', 'skip'],
        'which-row-date': ['confirm', 'skip'],
        'which-column-date': ['confirm', 'skip'],
        'which-page-date': ['confirm', 'skip']
      };
      assert.deepStrictEqual(Object.keys(ALLOWED).sort(), [...HDS_CODES].sort());
      const messages = [...docs.map((e) => e.content), ...Object.values(VALID).flat()];
      const documentProposals = new Set(messages.filter((x) => x.kind === 'proposed-document').map((x) => x.candidateId));
      for (const m of messages.filter((x) => x.kind === 'question')) {
        if (m.code.startsWith('x-')) continue;
        assert.ok(ALLOWED[m.code], m.code);
        if (['which-specimen', 'which-unit', 'which-analyte', 'is-fasting', 'which-document-kind'].includes(m.code)) {
          assert.ok(m.candidateId && m.options?.length, m.code + ' carries candidateId and options');
          assert.strictEqual(m.context, undefined, m.code + ' carries no context');
        }
        if (m.code === 'is-fasting') assert.deepStrictEqual(m.options, ['yes', 'no']);
        if (m.code === 'which-specimen') for (const o of m.options) assert.ok(SPECIMENS.includes(o), 'a registered specimen code: ' + o);
        if (m.code === 'which-document-kind') {
          assert.ok(m.options.length >= 2 && m.options.length <= 8, '2 to 8 kinds');
          for (const o of m.options) assert.ok(KIND[o] && !KIND[o].deprecated, 'a kind key: ' + o);
        }
        if (m.code.startsWith('which-document-')) assert.ok(documentProposals.has(m.candidateId), m.code + ' names a proposed-document');
        if (['which-date', 'is-this-yours', 'which-document-date'].includes(m.code)) assert.strictEqual(m.options, undefined, m.code + ' has no options');
        if (m.code === 'is-this-yours') assert.strictEqual(m.candidateId, undefined);
        if (m.context?.identity) assert.strictEqual(m.code, 'is-this-yours', 'identity on is-this-yours only');
        if (m.context?.dates) assert.ok(['which-date', 'which-document-date'].includes(m.code), 'dates on the two date codes only');
        if (m.context?.anchor) assert.ok(['is-this-yours', 'which-row-date', 'which-column-date', 'which-page-date'].includes(m.code), 'a context anchor on these four only');
        if (m.code === 'which-page-date') {
          assert.deepStrictEqual(Object.keys(m.context), ['anchor'], 'its context is the page, only: no date a model read, no other page\'s date');
          assert.ok(m.context.anchor.attachmentId && m.context.anchor.page, 'names the page');
          assert.strictEqual(m.candidateId ?? m.options, undefined, 'no candidate, no options');
          const about = messages.filter((x) => x.about === m.about);
          assert.ok(!about.some((x) => x.kind === 'question' && ['which-date', 'which-row-date', 'which-column-date'].includes(x.code)), 'no which-date, which-row-date or which-column-date on a document dated per page');
          assert.strictEqual(about.filter((x) => x.kind === 'question' && x.code === 'which-page-date' && x.context.anchor.attachmentId === m.context.anchor.attachmentId && x.context.anchor.page === m.context.anchor.page).length, 1, 'one per page');
          const values = about.filter((x) => x.kind === 'proposed-value');
          const answers = messages.filter((x) => x.kind === 'answer' && x.about === m.about && x.action === 'confirm' && !x.candidateIds && typeof x.time === 'number');
          assert.ok(values.length > 0 && answers.length > 0, 'the fixtures hold a value and an answer of the document');
          for (const p of values) {
            assert.ok(p.anchor?.attachmentId && p.anchor.page, 'every value names its page');
            assert.ok(!p.grid && !p.column, 'never a grid or a column');
            if (p.proposal) assert.deepStrictEqual([p.proposal.time % 86400, p.proposal.clientData?.hdsTimePrecision], [43200, 'day'], 'its day at 12:00 UTC');
          }
          for (const a of answers) assert.deepStrictEqual([a.time % 86400, a.timePrecision], [43200, 'day'], 'a full day at 12:00 UTC');
        }
        if (m.context?.grid) assert.strictEqual(m.code, 'which-row-date', 'grid on which-row-date only');
        if (m.context?.column) assert.strictEqual(m.code, 'which-column-date', 'column on which-column-date only');
        // 4.47.0: a date not copied from a text layer is offered with its anchor and its box, else not at all; a picture
        // gets no name read by a model, only the identity block's box (the PICTURE fixtures are read without a text layer)
        for (const d of m.context?.dates ?? []) {
          if (m.about === PICTURE) {
            assert.ok(d.anchor?.bbox, 'a date read on a picture carries its anchor and its box');
            assert.strictEqual(d.label, undefined, 'and no label: its role says what it is, the crop shows the printed label');
          }
          if (d.anchor) assert.strictEqual(d.anchor.eventId, m.about, 'a date\'s anchor names its document');
        }
        if (m.code === 'is-this-yours' && m.about === PICTURE) {
          assert.strictEqual(m.context?.identity, undefined, 'no identity read by a model');
          if (m.context?.anchor) assert.ok(m.context.anchor.bbox, 'the identity block\'s box');
        }
        if (m.code === 'which-column-date') {
          assert.deepStrictEqual(Object.keys(m.context).sort(), ['anchor', 'column'], 'its context is the column and its heading, only: no date a model read');
          assert.ok(m.context.anchor.bbox, 'with the heading\'s box');
          assert.strictEqual(m.candidateId ?? m.options, undefined, 'no candidate, no options');
          const about = messages.filter((x) => x.about === m.about);
          assert.ok(!about.some((x) => x.kind === 'question' && x.code === 'which-date'), 'no which-date on a table read per column');
          const values = about.filter((x) => x.kind === 'proposed-value');
          const answers = messages.filter((x) => x.kind === 'answer' && x.about === m.about && x.action === 'confirm' && !x.candidateIds);
          assert.ok(values.length > 0 && answers.length > 0, 'the fixtures hold a value and an answer of the table');
          for (const p of values) assert.ok(p.column && p.proposal?.time !== undefined, 'every value names its column and has its day');
          for (const a of answers) assert.deepStrictEqual([a.time % 86400, a.timePrecision], [43200, 'day'], 'a day at 12:00 UTC');
        }
        if (m.code === 'which-row-date') {
          assert.deepStrictEqual(Object.keys(m.context).filter((k) => k !== 'printedDate' && k !== 'mismatches').sort(), ['anchor', 'grid'], 'its context is the box and its anchor, its printed day and month and its mismatches (4.69.0), only');
          assert.ok(m.context.anchor.bbox, 'with its box');
          assert.strictEqual(m.candidateId ?? m.options, undefined, 'no candidate, no options');
          const about = messages.filter((x) => x.about === m.about);
          assert.ok(!about.some((x) => x.kind === 'question' && x.code === 'which-date'), 'no which-date on a dated grid');
          // 4.66.0: a value may be undated (no time, no precision); one with a time has it at 12:00 UTC, day
          for (const p of about.filter((x) => x.kind === 'proposed-value' && x.reason !== 'not-read' && x.proposal?.time !== undefined)) {
            assert.deepStrictEqual([p.proposal.time % 86400, p.proposal.clientData?.hdsTimePrecision], [43200, 'day'], 'a value with proposal.time has it at 12:00 UTC, day');
          }
          assert.ok(about.some((x) => x.kind === 'proposed-value' && x.reason !== 'not-read' && x.proposal?.time === undefined && x.proposal?.clientData?.hdsTimePrecision === undefined), 'the fixtures hold an undated value (4.66.0)');
          for (const p of about.filter((x) => x.kind === 'proposed-value')) assert.ok(p.grid, 'every box says where it is');
          for (const a of messages.filter((x) => x.kind === 'answer' && x.about === m.about && x.action === 'confirm' && !x.candidateIds)) {
            assert.deepStrictEqual([a.time % 86400, a.timePrecision], [43200, 'day'], 'a day at 12:00 UTC');
          }
        }
      }
      for (const m of messages.filter((x) => x.kind === 'proposed-document')) {
        assert.ok(KIND[m.proposal.documentKind ?? 'other'], 'a pack kind');
        if (m.proposal.time !== undefined) assert.strictEqual(m.proposal.time % 86400, 43200, 'at 12:00 UTC');
        if (m.replaces) assert.ok(documentProposals.has(m.replaces) && m.replaces !== m.candidateId, 'replaces a proposed-document');
      }
      for (const m of messages.filter((x) => x.kind === 'answer' && x.candidateIds?.some((c) => documentProposals.has(c)))) {
        assert.strictEqual(m.candidateIds.length, 1, 'one proposed document per answer');
        assert.strictEqual(m.written, undefined, 'a proposed document is never in written');
        if (m.applied) assert.ok(['confirm', 'correct'].includes(m.action), 'applied only on a confirm or correct of the proposed document');
        if (m.basis === 'not-pending') assert.strictEqual(m.action, 'skip');
        assert.ok(['confirm', 'correct', 'skip', 'choose'].includes(m.action), m.action);
      }
      const proposals = messages.filter((x) => x.kind === 'proposed-value');
      for (const m of proposals.filter((x) => x.replaces)) {
        assert.notStrictEqual(m.replaces, m.candidateId);
        assert.ok(proposals.some((p) => p.candidateId === m.replaces && p.about === m.about), 'replaces names a proposed value of the same document');
      }
      for (const m of messages.filter((x) => x.kind === 'answer')) {
        if (m.action === 'choose') assert.ok(m.option && m.candidateIds?.length === 1, 'choose carries option and the candidate');
        if (m.action === 'not-mine') assert.strictEqual(m.candidateIds, undefined, 'not-mine is document-level');
        if (m.action === 'correct') assert.ok(m.candidateIds?.length === 1 && m.written?.length === 1, 'correct covers one candidate, written');
        if (['correct', 'duplicate', 'request-item'].includes(m.action)) assert.ok(m.candidateIds, m.action + ' answers a proposed value');
        if (m.written) {
          assert.ok(['confirm', 'correct'].includes(m.action), 'written only with confirm or correct');
          for (const w of m.written) assert.ok(m.candidateIds.includes(w.candidateId), 'a written candidate is covered');
        }
        if (m.basis === 'profile-match') assert.ok(m.action === 'confirm' && !m.candidateIds && !m.written, 'profile-match only on an is-this-yours confirm');
        if (m.basis === 'existing-value') assert.ok(m.action === 'duplicate' && m.candidateIds?.length && !m.written, 'existing-value only on a duplicate of proposed values, writing nothing');
        if (m.basis === 'handed-over' || m.basis === 'handed-over-corrected') {
          assert.ok(m.action === 'skip' && m.candidateIds?.length && !m.written && !m.applied, 'handed-over (4.87.0) only on a skip of proposed values, writing nothing');
          assert.ok(m.candidateIds.every((c) => proposals.some((p) => p.candidateId === c && p.about === m.about)), 'handed-over names proposed values, never a proposed document');
        }
        if (m.applied) assert.ok(!m.written && m.candidateIds?.length === 1, 'applied: one proposed document, no written');
        if (m.timePrecision === 'unknown') assert.strictEqual(m.time, undefined, 'no time with unknown');
        else if (m.timePrecision) assert.strictEqual(typeof m.time, 'number');
      }
      // a self-contained anchor (4.25.0) names the item's own document; a legacy one (c-78) has none
      for (const m of messages) {
        const anchor = m.anchor ?? m.context?.anchor;
        if (anchor?.eventId !== undefined) assert.strictEqual(anchor.eventId, m.about, 'anchor.eventId = about');
      }
      assert.ok(messages.some((m) => (m.anchor ?? m.context?.anchor) !== undefined && (m.anchor ?? m.context?.anchor).eventId === undefined), 'a legacy anchor stays valid');
      for (const m of messages.filter((x) => x.kind === 'proposed-value')) {
        if (['kept-aside', 'unmapped'].includes(m.status)) assert.ok(m.reason, 'kept-aside / unmapped carries reason');
        if (m.status === 'ask') {
          assert.ok(['marked-unsure', 'stamp-differs'].includes(m.reason) && m.printed.value && m.requestKey === undefined, 'ask (4.77.0): its reason, what is written, no requestKey');
          if (m.grid) assert.ok(m.anchor?.bbox, 'ask on a grid: its box');
        }
        if (m.reason === 'marked-unsure') assert.strictEqual(m.status, 'ask', 'marked-unsure only on an ask');
        if (m.reason === 'stamp-differs') assert.ok(m.status === 'ask' && m.grid && m.anchor?.bbox && m.proposal, 'stamp-differs (4.78.0): an ask on a grid, with its box and its proposal');
        if (m.proposal?.itemKey === 'fertility-cycles-chart-stamp') {
          const { stamp } = m.proposal.content;
          assert.ok(m.grid && m.anchor?.bbox, 'a stamp (4.78.0): on a dated grid, with its box');
          assert.strictEqual(m.printed.value, stamp, 'a stamp: printed.value is its id');
          assert.ok(m.status === 'check' || (m.status === 'ask' && m.reason === 'stamp-differs'), 'a stamp: check, or ask with stamp-differs; never clear');
        }
        if (m.reason === 'not-read') {
          assert.ok(m.status === 'unmapped' && m.anchor?.bbox && m.grid, 'not-read: unmapped, with its box');
          assert.deepStrictEqual([m.printed.value, m.proposal, m.requestKey], [undefined, undefined, undefined], 'not-read: nothing read');
        } else assert.ok(m.printed.value, 'a value read carries what is written');
        if (m.proposal?.time !== undefined) assert.ok(m.proposal.clientData?.hdsTimePrecision, 'a proposal with time carries hdsTimePrecision');
      }
      // 4.77.0: a box is asked whole (same about, page and grid): all ask or none, no not-read beside an ask, and an ask
      // without proposal alone in its box
      const boxes = new Map();
      for (const m of messages.filter((x) => x.kind === 'proposed-value' && x.grid)) {
        const key = [m.about, m.anchor?.page ?? 1, m.grid.row, m.grid.column].join('|');
        boxes.set(key, [...(boxes.get(key) ?? []), m]);
      }
      let asked = 0;
      let stamped = 0;
      for (const [key, parts] of boxes) {
        // 4.78.0: one stamp per box at most
        const stamps = parts.filter((p) => p.proposal?.itemKey === 'fertility-cycles-chart-stamp');
        assert.ok(stamps.length <= 1, key + ': one stamp per box');
        stamped += stamps.length;
        const asks = parts.filter((p) => p.status === 'ask');
        if (asks.length === 0) continue;
        asked += 1;
        assert.strictEqual(asks.length, parts.length, key + ': every part of a box with an ask is an ask, no not-read beside it');
        assert.strictEqual(new Set(asks.map((p) => p.reason)).size, 1, key + ': a box is asked with one reason');
        if (asks.some((p) => p.proposal === undefined)) assert.strictEqual(parts.length, 1, key + ': an ask without proposal is alone in its box');
        if (asks[0].reason === 'stamp-differs') assert.strictEqual(stamps.length, 1, key + ': stamp-differs in a box that holds a stamp');
        if (asks[0].reason === 'marked-unsure') assert.strictEqual(stamps.length, 0, key + ': a box marked unsure carries no stamp');
      }
      assert.ok(asked >= 3, 'the fixtures hold asked boxes');
      assert.ok(stamped >= 3, 'the fixtures hold stamps');
      for (const a of VALID_ALERTS.filter((x) => x.kind === 'task-status' && x.status === 'error')) assert.ok(a.errorCode);
    });

    it('[CNV-DOC-3] the documented alerts are valid, upstream and here, and carry the fixed words of their kind', () => {
      const text = fs.readFileSync(path.join(__dirname, '../documentation/CUSTOM-FIELDS-AND-SYSTEM.md'), 'utf-8');
      const section = text.slice(text.indexOf('### A conversation: `notification/alert-cmc` kinds'));
      const words = {};
      for (const m of section.matchAll(/^\| `([a-z-]+)` \| ([^|]+) \/ ([^|]+) \| ([^|]+?) \/ ([^|]+?) \|$/gm)) {
        words[m[1]] = { title: { en: m[2].trim(), fr: m[3].trim() }, body: { en: m[4].trim(), fr: m[5].trim() } };
      }
      assert.deepStrictEqual(Object.keys(words), ALERT_KINDS, 'one row of fixed words per kind');
      const alerts = [...jsonBlocks('CUSTOM-FIELDS-AND-SYSTEM.md'), ...jsonBlocks('CONVERSATION.md')].filter((a) => ALERT_KINDS.includes(a.hds?.kind));
      assert.deepStrictEqual([...new Set(alerts.map((a) => a.hds.kind))].sort(), [...ALERT_KINDS].sort(), 'one documented alert per kind at least');
      const ajv = new AjvDraft04({ strict: false, logger: false });
      const validate = ajv.compile(ALERT);
      const upstream = new AjvDraft04({ strict: false, logger: false }).compile(legacy.types['notification/alert-cmc']);
      for (const a of alerts) {
        assert.ok(validate(a.hds), JSON.stringify(validate.errors));
        assert.ok(upstream(a), JSON.stringify(upstream.errors));
        assert.strictEqual(a.level, 'info');
        assert.strictEqual(a.code, 'hds-' + a.hds.kind);
        assert.strictEqual(a.ackRequired, undefined);
        assert.deepStrictEqual({ title: a.title, body: a.body }, words[a.hds.kind]);
      }
    });

    it('[CNV-DOC-9] the registered notice and error codes are exactly these, bare, and valid in their alert', () => {
      const text = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8');
      const whole = text.slice(text.indexOf('### Notice and error codes'), text.indexOf('## Rules'));
      // the hold codes (4.60.0) have their own table, after the error codes
      const holdAt = whole.indexOf('| `task-status.holdCode`');
      assert.ok(holdAt > 0, 'the hold codes table');
      const section = whole.slice(0, holdAt);
      const holds = [...whole.slice(holdAt).matchAll(/^\| `([a-z0-9-]+)` \| [^|]+\|\s*$/gm)].map((m) => m[1]);
      assert.deepStrictEqual(holds, ['daily-limit', 'monthly-limit', 'busy', 'paused']);
      const notices = [...section.matchAll(/^\| `([a-z0-9-]+)` \| (the document|none) \|/gm)].map((m) => [m[1], m[2]]);
      const errors = [...section.matchAll(/^\| `([a-z0-9-]+)` \| (?!the document \||none \|)[^|]+\|\s*$/gm)].map((m) => m[1]);
      // every code row is parsed: the rows starting with a code, less the two header rows
      const rows = section.split('\n').filter((l) => l.startsWith('| `')).length - 2;
      assert.strictEqual(notices.length + errors.length, rows, 'a table row matched neither pattern');
      assert.deepStrictEqual(notices, [['no-result-found', 'the document'], ['several-sampling-dates', 'the document'], ['several-result-columns', 'the document'], ['columns-not-read', 'the document'], ['pages-not-read', 'the document'], ['lines-may-be-missing', 'the document'], ['grid-not-located', 'the document'], ['picture-too-small', 'the document'], ['kind-not-read', 'the document'], ['typed-text-not-read', 'none'], ['note-not-read', 'the document'], ['ready', 'none']]);
      // the notices that end the work are the ones § The flow names, and each says so in its row (4.45.0). An ending
      // notice row MUST say "the work ends `done` with zero counts": a row that proposes and asks nothing and omits it fails here.
      const codeRows = section.split('\n').filter((l) => /^\| `[a-z0-9-]+` \| (the document|none) \|/.test(l));
      const ending = codeRows.filter((l) => l.includes('the work ends `done` with zero counts')).map((l) => l.match(/^\| `([a-z0-9-]+)`/)[1]);
      for (const l of codeRows) {
        if (/nothing is proposed, no question is asked/i.test(l)) assert.ok(l.includes('the work ends `done` with zero counts'), 'an ending row says so: ' + l.slice(0, 40));
      }
      const flowAt = text.indexOf('A notice may come at any step;');
      const flow = text.slice(flowAt, text.indexOf('(§ Notice and error codes)', flowAt));
      assert.deepStrictEqual(ending, ['no-result-found', 'several-sampling-dates', 'several-result-columns', 'grid-not-located', 'picture-too-small', 'kind-not-read']);
      assert.deepStrictEqual([...flow.matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]), ending, '§ The flow lists every ending notice');
      assert.deepStrictEqual(errors, ['no-attachment', 'write-failed', 'reading-failed', 'not-accepted']);
      const validate = new AjvDraft04({ strict: false, logger: false }).compile(ALERT);
      for (const [code, about] of notices) {
        assert.ok(!code.startsWith('x-'), code + ' is a bare HDS code');
        assert.ok(validate(about === 'none' ? { kind: 'notice', code } : { kind: 'notice', code, about: DOC }), JSON.stringify(validate.errors));
      }
      for (const errorCode of errors) assert.ok(validate({ kind: 'task-status', about: DOC, status: 'error', attempt: 1, errorCode }), JSON.stringify(validate.errors));
      for (const holdCode of holds) assert.ok(validate({ kind: 'task-status', about: DOC, status: 'on-hold', attempt: 1, holdCode }), JSON.stringify(validate.errors));
    });

    it('[CNV-DOC-5] no description says an answer to a question writes a value', () => {
      const answer = schema.oneOf.find((b) => b.properties.kind.enum[0] === 'answer');
      assert.match(answer.description, /An answer to a question \(choose included\) writes nothing/);
      assert.doesNotMatch(JSON.stringify(schema), /confirm, correct or choose/);
      assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8'), /`choose`[^.]*\bwrites (?!no)/);
    });

    it('[CNV-DOC-6] the R9 allowlist is computable from the pack: the documented items in, system, attachments and marked roots out', () => {
      const rootOf = (id) => { let s = streams.streamsById[id]; while (s && s.parentId) s = streams.streamsById[s.parentId]; return s; };
      const allowed = new Set(Object.entries(itemsById)
        .filter(([, i]) => !['system', 'attachments'].includes(i.type) && !rootOf(i.streamId)?.explicitGrantOnly)
        .map(([k]) => k));
      assert.ok(allowed.size > 100);
      for (const k of ['body-blood-serum-ferritin', 'body-blood-coded', docs[1].content.proposal.itemKey]) assert.ok(allowed.has(k), k);
      for (const [k, i] of Object.entries(itemsById)) {
        if (['system', 'attachments'].includes(i.type) || rootOf(i.streamId)?.explicitGrantOnly) assert.ok(!allowed.has(k), k);
      }
      assert.ok(!allowed.has('genetics-variant') && !allowed.has('document'));
    });

    it('[CNV-DOC-7] the sourceKey her app builds is <engine>:document:<document event id>:<candidateId>, a PROVENANCE.md key', () => {
      const text = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8');
      assert.ok(text.replace(/\s+/g, ' ').includes('`<engine>:document:<document event id>:<candidateId>`'));
      const { about, candidateId, extraction } = docs[1].content;
      const key = `${extraction.engine}:document:${about}:${candidateId}`;
      const [tool, kind, ...id] = key.split(':');
      assert.match(tool, new RegExp(keys.hdsExtraction.properties.engine.pattern));
      assert.strictEqual(kind, 'document');
      assert.strictEqual(id.join(':'), `${about}:${candidateId}`);
      assert.doesNotMatch(key, /\s/);
    });

    it('[CNV-DOC-8] the alert reading keys name only fields each kind has', () => {
      const text = fs.readFileSync(path.join(__dirname, '../documentation/CUSTOM-FIELDS-AND-SYSTEM.md'), 'utf-8');
      const section = text.slice(text.indexOf('### A conversation: `notification/alert-cmc` kinds'));
      const rows = [...section.matchAll(/^\| (`[a-z-]+`(?:, `[a-z-]+`)*) \| `\(([^)]+)\)`/gm)];
      const seen = [];
      for (const [, kindsCell, tuple] of rows) {
        for (const kind of kindsCell.match(/[a-z-]+/g)) {
          seen.push(kind);
          const props = ALERT.oneOf.find((b) => b.properties.kind.enum[0] === kind).properties;
          // a field of an object field (4.69.0: progress.step)
          for (const f of tuple.split(',').map((s) => s.trim())) {
            const [top, sub] = f.split('.');
            assert.ok(props[top] && (sub === undefined || props[top].properties?.[sub]), `${kind} has ${f}`);
          }
        }
      }
      assert.deepStrictEqual(seen.sort(), [...ALERT_KINDS].sort());
    });

    it('[CNV-DOC-10] the specimen codes are registered, each with an en, fr and es label, and are valid options', () => {
      const text = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8');
      const section = text.slice(text.indexOf('### Specimen codes'), text.indexOf('### Answers, by what they answer'));
      const rows = [...section.matchAll(/^\| `([a-z0-9-]+)` \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$/gm)];
      assert.deepStrictEqual(rows.map((r) => r[1]), SPECIMENS);
      for (const [, , en, fr, es] of rows) for (const l of [en, fr, es]) assert.ok(l.trim().length > 0);
      const optionRe = new RegExp(branch(schema, 'question').properties.options.items.pattern);
      for (const c of SPECIMENS) assert.ok(optionRe.test(c), c);
    });

    it('[CNV-DOC-11] the two document keys: schemas, and the DOCUMENTS.md and PROVENANCE.md examples', () => {
      for (const [, make] of FLAVOURS) {
        const ajv = make();
        const pending = ajv.compile(keys.hdsDocumentPending);
        for (const ok of [['time', 'kind'], ['kind'], ['time']]) assert.ok(pending(ok), JSON.stringify(ok));
        for (const bad of [[], ['time', 'time'], ['date'], ['time', 'kind', 'title'], 'time', { time: true }]) assert.ok(!pending(bad), JSON.stringify(bad));
        const values = ajv.compile(keys.hdsDocumentValues);
        for (const ok of [{}, { ckq3w8n1x0020: 'source', 'ckpz7r2m4-0_9': 'source' }]) assert.ok(values(ok), JSON.stringify(ok));
        for (const bad of [{ ckq3w8n1x0020: 'matched' }, { ckq3w8n1x0020: 'read' }, { ckq3w8n1x0020: true }, { 'ck.x': 'source' }, { ['x'.repeat(65)]: 'source' }, ['ckq3w8n1x0020'], { ckq3w8n1x0020: { role: 'source', value: 48 } }]) {
          assert.ok(!values(bad), JSON.stringify(bad));
        }
        assert.ok(!values(Object.fromEntries(Array.from({ length: 1001 }, (_, i) => ['e' + i, 'source']))), 'at most 1000 entries');
        const printedIn = ajv.compile(keys.hdsPrintedIn);
        for (const ok of [{}, { ckq3w8n1x0001: true }]) assert.ok(printedIn(ok), JSON.stringify(ok));
        for (const bad of [{ ckq3w8n1x0001: false }, { ckq3w8n1x0001: 'source' }, { 'ck.x': true }, ['ckq3w8n1x0001'], Object.fromEntries(Array.from({ length: 101 }, (_, i) => ['d' + i, true]))]) {
          assert.ok(!printedIn(bad), JSON.stringify(bad).slice(0, 80));
        }
      }
      assert.ok(!PORTABLE.test(JSON.stringify([keys.hdsDocumentPending, keys.hdsDocumentValues, keys.hdsPrintedIn])));
      const placeholder = jsonBlocksLoose('DOCUMENTS.md').find((e) => e.clientData?.hdsDocumentPending);
      assert.ok(placeholder, 'DOCUMENTS.md shows the placeholder');
      const other = KIND.other;
      assert.deepStrictEqual(placeholder.content.class, other.class, 'class of the kind other');
      assert.deepStrictEqual(placeholder.content.type[0], other.type, 'type of the kind other');
      assert.strictEqual(placeholder.clientData.hdsTimePrecision, undefined, 'no precision on a pending time');
      const validateDoc = new Ajv({ strict: false }).compile(eventTypesById('file/xds-v1'));
      assert.ok(validateDoc(placeholder.content), JSON.stringify(validateDoc.errors));
      const indexed = jsonBlocks('PROVENANCE.md').find((e) => e.clientData?.hdsDocumentValues);
      assert.ok(indexed, 'PROVENANCE.md shows the index');
      assert.ok(new Ajv({ strict: false }).validate(keys.hdsDocumentValues, indexed.clientData.hdsDocumentValues));
      assert.deepStrictEqual([...new Set(Object.values(indexed.clientData.hdsDocumentValues))], ['source'], 'source entries only');
      const printed = jsonBlocks('PROVENANCE.md').find((e) => e.clientData?.hdsPrintedIn);
      assert.ok(printed && new Ajv({ strict: false }).validate(keys.hdsPrintedIn, printed.clientData.hdsPrintedIn), 'PROVENANCE.md shows hdsPrintedIn');
      assert.strictEqual(printed.clientData.related, undefined, 'a matched value is not related to the document');
      const conv = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8');
      assert.ok(conv.includes('never which event\n    or its value'), 'R3 keeps never which event');
    });

    it('[CNV-DOC-12] a document\'s date and kind: the document codes take no specimen, value or item key', () => {
      const text = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8');
      for (const s of ['### A document\'s date and kind: `proposed-document` (4.26.0)', '## Writing a document\'s date and kind (4.26.0)', '### Her note (4.26.0)']) assert.ok(text.includes(s), s);
      const pd = branch(schema, 'proposed-document');
      assert.strictEqual(pd.properties.printed, undefined, 'nothing printed');
      assert.strictEqual(pd.properties.proposal.properties.content, undefined, 'no content: a key and a date');
    });

    it('[CNV-DOC-13] 4.47.0: an anchor per date, her other names in the match, the notice pages-not-read', () => {
      const text = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8');
      const flat = text.replace(/\s+/g, ' ');
      assert.doesNotMatch(flat, /copied from a text layer only/, 'a date may come with its anchor');
      assert.doesNotMatch(flat, /reserved for later/, 'the anchor per date is no longer reserved');
      const notIn = text.slice(text.indexOf('## Not in this version'));
      assert.doesNotMatch(notIn, /dates\[\]\.anchor/);
      assert.ok(flat.includes('`context.dates` is copied from a text layer, or with its anchor'));
      assert.ok(flat.includes('| `question` with `context.dates` (4.47.0) | list a date not copied from the document\'s text layer only with its `anchor`, and that anchor\'s `bbox`'), 'the MUST row');
      assert.ok(flat.includes('| `context.dates[].anchor` (a field, 4.47.0) |'), 'the R8 row');
      assert.doesNotMatch(flat, /`is-this-yours` is asked only on doubt/, 'the contact has no profile: her app answers on a match');
      const r3 = text.slice(text.indexOf('**R3.'), text.indexOf('**R4.'));
      assert.match(r3, /one of her other names/);
      assert.ok(r3.indexOf('An unknown `basis` is never a confirmation.') < r3.indexOf('**Her other names (4.47.0).**'), 'the profile-match sentences stay on the parent bullet');
      assert.match(r3, /nothing of it reaches the contact\.\n/, 'the Remember sub-bullet ends there');
      assert.match(r3, /`nickname`, or a `use` her app does not know, never\s+matches/);
      assert.match(r3, /A part that is empty after\s+normalisation never matches/);
      assert.match(r3, /never learns\s+which name matched/);
      assert.match(r3, /Never automatically/);
      const notices = text.slice(text.indexOf('### Notice and error codes'), text.indexOf('## Rules'));
      const row = notices.split('\n').find((l) => l.startsWith('| `pages-not-read` |'));
      assert.match(row, /It does not end the work/);
      assert.match(row, /names no page and no date \(R6\)/);
    });

    it('[CNV-DOC-14] 4.49.0: a document dated per page, which-page-date in every table that lists the date codes', () => {
      const text = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8');
      const flat = text.replace(/\s+/g, ' ');
      const at = text.indexOf('### A document dated per page (4.49.0)');
      assert.ok(at > text.indexOf('### A table read per column (4.39.0)') && at < text.indexOf('### Question codes'), 'after § A table read per column');
      assert.ok(flat.includes('| `which-page-date` (4.49.0) | none | none | MUST: `anchor`, only | `confirm` (+ `time`, `timePrecision: day`), `skip` |'));
      assert.ok(flat.includes('| a `which-page-date` question (4.49.0) | `confirm` | `time` (12:00 UTC of the day she gives for the question\'s page) and `timePrecision: day` |'));
      assert.ok(flat.includes('| `question` `which-page-date` (4.49.0) | carry `context.anchor` with `attachmentId` and `page`, and no other context;'));
      assert.ok(flat.includes('| `proposed-value` on a document with a `which-page-date` question (4.49.0) | carry `anchor` (`attachmentId`, `page`), never `grid` or `column`;'));
      assert.ok(flat.includes('A page whose day the contact holds certain (printed on it in its text layer, or a page it holds to continue such a page) has its values proposed with that day in `proposal.time`; any other page that holds result lines is asked.'));
      assert.ok(flat.includes('for each page that holds result lines and has no day the contact holds certain'));
      assert.ok(flat.includes('**One candidate per record.** The record of R5 is the attachment, the page, the printed line (`section` and `label`) and the `itemKey`, never the day'));
      assert.ok(flat.includes('her app refuses a day later than today'));
      assert.ok(flat.includes('`counts.questions` counts each `which-page-date`'));
      assert.ok(flat.includes('`which-row-date`, `which-column-date` or `which-page-date` answered or skipped'), 'R10');
      assert.ok(flat.includes('or `which-page-date` (4.49.0) question, the day comes from `proposal.time` only'), '§ Writing a value');
      assert.ok(flat.includes('she skipped its `which-page-date`'), 'pages-not-read');
      assert.ok(flat.includes('one to `which-page-date`, that page\'s'));
      assert.match(branch(schema, 'question').properties.code.description, /which-page-date/);
      assert.match(branch(schema, 'question').properties.context.description, /which-page-date/);
      assert.deepStrictEqual(branch(schema, 'question').properties.context.properties.anchor.required, ['attachmentId', 'page'], 'bbox optional: the whole page');
    });

    it('[CNV-DOC-4] reader-v1 is marked superseded, and its schema is unchanged in shape', () => {
      const reader = eventTypesById('message/hds-reader-v1');
      assert.match(reader.description, /^SUPERSEDED by message\/hds-conversation-v1/);
      assert.deepStrictEqual(reader.oneOf.map((b) => b.properties.kind.enum[0]), ['job', 'notice', 'reading', 'question', 'answer', 'access-request', 'access-result', 'written', 'summary']);
      const doc = fs.readFileSync(path.join(__dirname, '../documentation/HDS-READER.md'), 'utf-8');
      assert.match(doc, /\*\*Superseded \(4\.22\.0\)\.\*\*/);
    });
  });

  describe('[CNV-PACK] built pack.json', () => {
    let pack;

    before(() => {
      const packPath = path.join(__dirname, '../dist/pack.json');
      if (!fs.existsSync(packPath)) return;
      pack = JSON.parse(fs.readFileSync(packPath, 'utf-8'));
    });

    it('[CNV-PACK-1] the pack carries the eventType and the marked root', function () {
      if (!pack || !pack.eventTypes.types[TYPE]) return this.skip(); // npm run build has not run since the change
      assert.ok(pack.eventTypes.types[TYPE]);
      const root = pack.streams.find((s) => s.id === 'conversation-items');
      assert.strictEqual(root.explicitGrantOnly, true);
    });
  });

  describe('[CNV-HOLD] why a document is on hold (4.60.0)', () => {
    it('[CNV-HOLD-1] holdCode: an optional code on task-status; the three documented, the fallback, R6', () => {
      const s = branch(ALERT, 'task-status').properties.holdCode;
      assert.strictEqual(s.pattern, branch(ALERT, 'task-status').properties.errorCode.pattern, 'a code like errorCode');
      assert.ok(!branch(ALERT, 'task-status').required.includes('holdCode'));
      const conv = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8').replace(/\s+/g, ' ');
      for (const s of [
        'it may carry a `holdCode` (4.60.0, § Notice and error codes) saying why it waits. When the reason changes it may post `on-hold` again, within the limit below; past it the earlier code stays, so a `holdCode` is the reason when it was posted, never a promise.',
        '| `daily-limit` | A reading limit of the contact is reached (hers, or everyone\'s), one that resets at least once per 24 h.',
        'it promises no day and no hour. She has nothing to do. |',
        '| `busy` | The contact\'s reading service is busy or briefly unavailable. It retries on its own; it promises no time. |',
        '| `paused` | The contact\'s reading is paused, for a reason of its own; it promises no time. |',
        'A `holdCode` names no service, provider, limit value, count or reset time (R6).',
        'A reader ignores it on any other status.',
        'gives the longest: `paused`, then `monthly-limit`, then `daily-limit`, then `busy`.',
        'A document that needs more reading than a whole limit allows is never `daily-limit` or `monthly-limit`.',
        '| `task-status.holdCode` (4.60.0) | absent: the generic on-hold text; on a status other than `on-hold`, ignored; a code it does not know (`monthly-limit` before 4.67.0): the generic on-hold text |'
      ]) assert.ok(conv.includes(s), s);
      const validate = new AjvDraft04({ strict: false, logger: false }).compile(ALERT);
      assert.ok(validate({ kind: 'task-status', about: DOC, status: 'on-hold', attempt: 1, holdCode: 'x-acme-scanner-queue' }), 'a vendor hold code');
      assert.ok(!validate({ kind: 'task-status', about: DOC, status: 'on-hold', attempt: 1, holdCode: 'Daily limit reached' }), 'a code, never a message');
    });

    it('[CNV-HOLD-2] monthly-limit (4.67.0): a calendar month, her account, valid in its alert, no count or date said', () => {
      const conv = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8').replace(/\s+/g, ' ');
      const row = conv.slice(conv.indexOf('| `monthly-limit` |'), conv.indexOf('| `busy` |'));
      assert.match(row, /resets with the calendar month \(4\.67\.0\)/);
      assert.match(row, /it promises no hour/);
      assert.doesNotMatch(row.replace('(4.67.0)', ''), /[0-9]/, 'no count, limit value or date in the meaning');
      const validate = new AjvDraft04({ strict: false, logger: false }).compile(ALERT);
      assert.ok(validate({ kind: 'task-status', about: DOC, status: 'on-hold', attempt: 1, holdCode: 'monthly-limit' }), JSON.stringify(validate.errors));
      assert.match(branch(ALERT, 'task-status').properties.holdCode.description, /monthly-limit/);
    });
  });

  describe('[CNV-SVC] what the contact can be asked now: service-state (4.75.0)', () => {
    const conv = () => fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8').replace(/\s+/g, ' ');
    const LIMITED = { kind: 'service-state', state: 'limited', reason: 'daily-limit', what: ['picture'], scope: 'system', until: 1773360000, version: 1773316800123 };

    it('[CNV-SVC-1] the enums are exactly these, the reason is the hold codes\' shape, and the copy of the schema is exported', () => {
      const p = branch(ALERT, 'service-state').properties;
      assert.deepStrictEqual(p.state.enum, ['available', 'limited', 'paused'], 'no limited-soon, no unknown');
      assert.deepStrictEqual(p.what.items.enum, ['chart', 'picture']);
      assert.deepStrictEqual(p.scope.enum, ['person', 'relationship', 'system']);
      assert.strictEqual(p.reason.pattern, branch(ALERT, 'task-status').properties.holdCode.pattern);
      assert.strictEqual(p.version.maximum, Number.MAX_SAFE_INTEGER);
      assert.deepStrictEqual([p.state.enum, p.what.items.enum, p.scope.enum], [alertSchemas.SERVICE_STATES, alertSchemas.SERVICE_WHATS, alertSchemas.SERVICE_SCOPES]);
    });

    for (const [flavour, make] of FLAVOURS) {
      it(`[CNV-SVC-2] closed: no document, no number but the version and the time, no free text, ${flavour}`, () => {
        const validate = make().compile(ALERT);
        assert.ok(validate(LIMITED), JSON.stringify(validate.errors));
        for (const extra of [{ about: DOC }, { eventId: DOC }, { used: 3 }, { cap: 800 }, { left: 3 }, { gauge: { unit: 'calls', period: 'day', used: 3, cap: 800 } }, { percent: 80 }, { count: 1 }, { code: 'ready' }, { account: 'x' }, { asOf: 1773316800 }, { v: 1 }]) {
          assert.ok(!validate({ ...LIMITED, ...extra }), JSON.stringify(extra));
        }
        for (const bad of [
          { state: 'limited-soon' }, { state: 'unknown' }, { state: 'busy' }, { what: [] }, { what: ['all'] }, { what: ['pdf'] }, { what: 'picture' }, { what: ['picture', 'picture'] },
          { scope: 'application' }, { scope: 'everyone' }, { reason: 'Daily limit reached' }, { version: 2 ** 53 }, { until: '2026-03-13' }, { until: 1.5 }, { until: -1 }, { version: 0 }, { version: 1.5 }, { version: 'a' }
        ]) assert.ok(!validate({ ...LIMITED, ...bad }), JSON.stringify(bad));
        assert.ok(!validate({ kind: 'service-state', state: 'available' }), 'without version');
        assert.ok(!validate({ kind: 'service-state', version: 1 }), 'without state');
        assert.ok(validate({ kind: 'service-state', state: 'available', version: 1 }), JSON.stringify(validate.errors));
        assert.ok(validate({ ...LIMITED, reason: 'x-acme-scanner-queue' }) && validate({ ...LIMITED, reason: 'busy-hours' }), 'a hold code of a third party');
      });
    }

    it('[CNV-SVC-3] the documented rules: version wins, no number, trust, who is told, tightening always said and loosening capped (4.76.1), not rendered, the fallbacks', () => {
      const text = conv();
      for (const s of [
        'A contact says `available` only when it knows it, never from silence, and only to a relationship it told `limited` or `paused`.',
        'Her app keeps the received `service-state` with the highest `version`, whatever the alerts\' order and `time`',
        '**Never a number.** No count, limit, share or remaining amount, hers or anyone\'s, and no "soon" (R6).',
        '`available`: 10 minutes after the alert\'s `time`. `limited`: until `until`, else 25 h. `paused`: 25 h. Past it her app knows nothing: it offers everything, and claims nothing.',
        '**A tightening is always said; every other change is capped** (4.76.1).',
        'At most 2 loosenings per relationship in any 24 h (sliding), and one that is not a lift only as the first of the two, so that a lift is always left.',
        'the times of the loosenings it posted in the last 24 h (4.76.1), times only.',
        'An earlier one says nothing more of what she may ask, also once that state is no longer trusted',
        'a lift at or after the `until` it gave needs no alert: her app already knows',
        'Not a line of the conversation, not a notification (R12), not counted as unread',
        'A document with a text layer is never named: her app offers it in every state.',
        '| an alert kind (`service-state` before 4.75.0) | skipped: her app shows nothing for it |',
        '| `service-state.state` (4.75.0) | not known: everything is offered, nothing is claimed; the alert still counts by its `version` |'
      ]) assert.ok(text.includes(s), s);
    });

    it('[CNV-SVC-4] the writer MUSTs the schema cannot say hold for every example here and in the pages', () => {
      const ex = [...VALID_ALERTS, ...[...jsonBlocks('CONVERSATION.md'), ...jsonBlocks('CUSTOM-FIELDS-AND-SYSTEM.md')].map((a) => a.hds).filter((h) => h != null)].filter((h) => h.kind === 'service-state');
      assert.ok(ex.length >= 5);
      for (const h of ex) {
        if (h.state === 'available') assert.deepStrictEqual(Object.keys(h).sort(), ['kind', 'state', 'version']);
        if (h.state !== 'limited') assert.deepStrictEqual([h.what, h.until], [undefined, undefined], h.state);
        assert.notStrictEqual(h.reason, 'busy');
        if (h.reason === 'paused') assert.strictEqual(h.state, 'paused');
        if (['daily-limit', 'monthly-limit'].includes(h.reason)) assert.strictEqual(h.state, 'limited');
      }
    });
  });

  describe('[CNV-C89] a row\'s printed day and month, a written date that disagrees, a reading\'s progress, not-accepted (4.69.0)', () => {
    const conv = () => fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8').replace(/\s+/g, ' ');
    const PRINTED_PARA = '- **The printed day and month (4.69.0; 4.72.0: never a day her app would refuse; 4.73.0: the year never from today).**';
    const ROW_Q = { kind: 'question', about: GRID, code: 'which-row-date', context: { grid: { row: 2, column: 1 }, anchor: BOX } };
    const NOT_READ_BOX = { kind: 'proposed-value', about: GRID, candidateId: 'g-nr-2-5', printed: { label: '5' }, grid: { row: 2, column: 5 }, anchor: BOX, status: 'unmapped', reason: 'not-read', extraction: EXTRACTION };

    for (const [flavour, make] of FLAVOURS) {
      it(`[CNV-C89-1] ${flavour}: context.printedDate and context.mismatches on a which-row-date, mismatch on a not-read box`, () => {
        const validate = make().compile(eventTypesById(TYPE));
        const ok = (c) => assert.ok(validate(c), JSON.stringify(validate.errors));
        const ko = (c, why) => assert.ok(!validate(c), why);
        const d = (dayOfMonth, month) => ({ dayOfMonth, month });
        ok({ ...ROW_Q, context: { ...ROW_Q.context, printedDate: d(27, 10) } });
        ok({ ...ROW_Q, context: { ...ROW_Q.context, printedDate: d(27, 10), mismatches: [{ column: 1, printedDate: d(27, 10), day: '2026-09-29' }] } });
        ok({ ...NOT_READ_BOX, mismatch: { printedDate: d(3, 11), day: '2026-11-04' } });
        ko({ ...ROW_Q, context: { ...ROW_Q.context, printedDate: { ...d(27, 10), year: 2026 } } }, 'never a year');
        ko({ ...ROW_Q, context: { ...ROW_Q.context, printedDate: { dayOfMonth: 27 } } }, 'day and month, both');
        ko({ ...ROW_Q, context: { ...ROW_Q.context, printedDate: d(32, 10) } }, 'a day of a month');
        ko({ ...ROW_Q, context: { ...ROW_Q.context, printedDate: null } }, 'absent, never null');
        ko({ ...ROW_Q, context: { ...ROW_Q.context, mismatches: [] } }, 'no empty list: left out');
        ko({ ...ROW_Q, context: { ...ROW_Q.context, mismatches: [{ column: 1, printedDate: d(27, 10) }] } }, 'the day given, always');
        ko({ ...NOT_READ_BOX, mismatch: { printedDate: d(3, 11), day: '4.11.2026' } }, 'a day, YYYY-MM-DD');
      });
    }

    it('[CNV-C89-2] the rules: no year inferred, her year, mismatches only when handed back, never over CMC', () => {
      const text = conv();
      for (const s of [
        'the question carries it in `context.printedDate`, `{ dayOfMonth, month }` (1 to 31, 1 to 12), never a year: a chart prints none, and the contact infers none.',
        'the first date with that day and month on or after the day that gives the year.',
        'A pre-filled day is never an answer: she saves it, or changes it',
        'on a kept row, the box\'s `not-read` carries `mismatch`, `{ printedDate: { dayOfMonth, month }, day }`',
        'on a row whose day is handed back (below), the rewritten question carries `context.mismatches`',
        'an absent `context.mismatches` on a handed-back question says nothing of why.',
        '`mismatch` is part of what a `not-read` box\'s `candidateId` derives from (R5)',
        'her app shows it only while no answer on the question is later than the question\'s `modified`',
        'with the same content (4.69.0: but for `context.mismatches`, set to the boxes whose written date disagrees with that day, or left out when none does)',
        '| `question` `which-row-date` rewritten in place (4.66.0) | keep its content unchanged but for `context.mismatches` (4.69.0)',
        '| `context.printedDate`, `context.mismatches`, `mismatch` (4.69.0) | ignored:'
      ]) assert.ok(text.includes(s), s);
      const schema = eventTypesById(TYPE);
      const ctx = branch(schema, 'question').properties.context.properties;
      const shape = (s) => strip({ ...s, description: undefined });
      assert.deepStrictEqual(shape(ctx.printedDate), shape(ctx.mismatches.items.properties.printedDate), 'one shape of a written date');
      assert.deepStrictEqual(shape(ctx.printedDate), shape(branch(schema, 'proposed-value').properties.mismatch.properties.printedDate));
    });

    it('[CNV-C89-3] progress: with reading only, a code and counts, the write limits, the duplicate key', () => {
      const text = conv();
      for (const s of [
        '`grid-found` (a dated grid is located; `total`: the grid rows it will read, every page counted) or `rows-read` (`done` of `total` rows read so far); a third party\'s own steps start with `x-<vendor>-`.',
        'at least 15 s after its previous status, at most 5 times per `attempt` and at most 10 times per document per 24 h',
        'never on a read made for her answers (the state then stays `awaiting-answers`)',
        'answer (an undated value does not, § A dated grid)',
        'at equal `time` and `attempt` a status without `progress` wins.',
        '| `task-status.progress` (4.69.0) | ignored: the plain `reading`',
        '| `task-status` with `progress` (4.69.0) | have `status: reading`; `grid-found` carries `total`, `rows-read` carries `done` and `total`, `done` below `total` |'
      ]) assert.ok(text.includes(s), s);
      const cf = fs.readFileSync(path.join(__dirname, '../documentation/CUSTOM-FIELDS-AND-SYSTEM.md'), 'utf-8').replace(/\s+/g, ' ');
      assert.ok(cf.includes('| `task-status` | `(kind, about, attempt, status, progress.step, progress.done)`'), 'two progress statuses of one attempt are not duplicates');
      assert.ok(cf.includes('Of two alerts with one key, the latest by `time` is kept (4.69.0)'));
      for (const [, make] of FLAVOURS) {
        const validate = make().compile(ALERT);
        assert.ok(validate({ kind: 'task-status', about: DOC, status: 'reading', attempt: 1, progress: { step: 'grid-found', total: 12 } }), JSON.stringify(validate.errors));
        assert.ok(validate({ kind: 'task-status', about: DOC, status: 'reading', attempt: 1, progress: { step: 'rows-read', done: 4, total: 12 } }), JSON.stringify(validate.errors));
        assert.ok(validate({ kind: 'task-status', about: DOC, status: 'reading', attempt: 1, progress: { step: 'x-acme-pages-read', done: 1, total: 3 } }), 'a vendor step');
        assert.ok(!validate({ kind: 'task-status', about: DOC, status: 'reading', attempt: 1, progress: { done: 4, total: 12 } }), 'a step, always');
        assert.ok(!validate({ kind: 'task-status', about: DOC, status: 'reading', attempt: 1, progress: { step: 'Row 4 of 12' } }), 'a code, never a message');
        assert.ok(!validate({ kind: 'task-status', about: DOC, status: 'reading', attempt: 1, progress: { step: 'rows-read', done: 4, total: 12, day: '2026-10-27' } }), 'counts only (R6)');
      }
    });

    it('[CNV-C89-4] not-accepted: its own code, never which or why; a share again restarts every other error', () => {
      const text = conv();
      const row = text.slice(text.indexOf('| `not-accepted` |'), text.indexOf('A share of the document again after an `error`'));
      assert.match(row, /It says neither which rule nor why \(R6\)\./);
      assert.match(row, /it posts `error` \/ `not-accepted` again \(no `received`, no `reading`\), at most twice per 24 h per document\./);
      assert.match(row, /A contact before 4\.69\.0 sends `no-attachment` instead\./);
      assert.ok(text.includes('A share of the document again after an `error` starts its work again (4.69.0): the contact reads it anew, its attempts counted from 1, whatever the error, `not-accepted` apart (above).'));
    });

    it('[CNV-C89-5] the printed day never pre-fills a day her app would refuse (4.72.0): four drops, no other year, no deduction in its place', () => {
      const text = conv();
      const para = text.slice(text.indexOf(PRINTED_PARA), text.indexOf('- **A written date that disagrees (4.69.0).**'));
      assert.ok(text.indexOf(PRINTED_PARA) >= 0 && para.length > 0, 'the paragraph');
      for (const s of [
        'Nothing is pre-filled from it when: that day does not exist in the year found (a 29.02, or a misread 31.02); or, since 4.72.0, when with that day a box of the row',
        'or, since 4.72.0, when with that day a box of the row, its asked box or one with a proposed value, would fall after today;',
        'or the row would not start after the last box of the nearest row above that has her day, or not end before the first box of the nearest row below that has her day (same attachment and page);',
        'or the date found is more than 100 days after the day she gave for the row above\'s asked box',
        'never a year to guess',
        'Her app then tries no other year, and does not pre-fill the day that follows the row above in its place: the question stays asked, and she gives the day from her document.',
        'Where the asked box has a `printedDate`, the day it gives, or none, replaces the day that follows the row above;'
      ]) assert.ok(para.includes(s), s);
      assert.ok(!para.includes('this day wins over'), 'the 4.69.0 sentence is replaced');
      assert.ok(text.includes('4.72.0 a printed day and month never pre-fills a day her app would refuse'), 'in the Normative list');
    });

    it('[CNV-C89-6] the year of a printed day and month never from today (4.73.0): the chain, firstDay, no day without her act, one is-this-yours', () => {
      const text = conv();
      const para = text.slice(text.indexOf(PRINTED_PARA), text.indexOf('- **A written date that disagrees (4.69.0).**'));
      assert.ok(text.indexOf(PRINTED_PARA) >= 0 && para.length > 0, 'the paragraph');
      for (const s of [
        'the first date with that day and month on or after the day that gives the year.',
        'Since 4.73.0 that day is the day of the asked box of the nearest row before it that has a day, on the same attachment, the rows taken in order (page, then `grid.row`), whichever its page:',
        'her day when that row\'s question has a `confirm` that counts, else the day her app pre-fills for that row in the same pass',
        'is passed over.',
        '§ A row\'s pre-filled day, unchanged: only after a row with her `confirm` that counts, or from the first day), the rows computed from the first to the last.',
        'When no row before it has a day, the day that gives the year is the first day her app was given for the chart',
        'on the attachment of the first asked row only; on another attachment, or when it was given none, nothing is pre-filled from the printed day and month.',
        'Today never gives the year:',
        'A pre-filled day that gives the year dates nothing and is no answer; when she saves another day for its row, the rows after it are computed again.',
        'A known limit: the pages are taken in the attachment\'s order; a sheet scanned out of the chart\'s order may get the year after its own, which she corrects.',
        'since 4.73.0 after the day that gives the year, whichever it is',
        'or, since 4.73.0, the row would not start after the last box of the row that gives the year (its asked box when it has no proposed value), whichever its page; this drop has no object when the first day gives the year.',
        'Nor, after a drop, does it take the year from a row further up.',
        '(R3: her app never sends it by itself)'
      ]) assert.ok(para.includes(s), s);
      assert.ok(!para.includes('else the latest such date not after today, her device\'s day.'), 'today never gives the year');
      assert.ok(!para.includes('(when that row has a `confirm` that counts), else'), 'the 4.69.0 year rule is replaced');
      for (const s of [
        '**No day without her act (4.73.0).** The three `basis` values `profile-match`, `existing-value` and `not-pending` are the only answers her app gives by itself, a `skip` without `basis` apart (4.73.1, below).',
        '**A `skip` without `basis` (4.73.1, a clarification: no wire change).**',
        'which questions and proposed values the act sets aside',
        'on a professional\'s copy of a person\'s document',
        'No other action is ever sent by itself without `profile-match`, `existing-value` or `not-pending`.',
        // 4.87.0: a plain skip on values handed over stays conformant (Fable review of data-model#200)
        'a plain `skip` on them (a writer before 4.87.0, or an older pack) stays valid and reads as skipped, not known whether handed over',
        'A later `skip` without `basis` (an end-of-check sweep, an older device) does not take it back.',
        'It sends one by itself only on a professional\'s copy of a person\'s document',
        'A contact reads such a `skip` as any other.',
        'never by itself, whatever gave the day',
        'and never again by itself when the rules later give another day than the one she saved (it may offer the new day).',
        'One act of hers may save several rows, each shown to her with its day and its box. No `basis` exists for it.',
        '**One `is-this-yours` per document (4.73.0).** While one exists on `received` for the document, answered or not, the contact writes no other:',
        'an unanswered one may be rewritten in place, only when its content differs; an answered one is never updated, R3',
        'One without `identity` stays, with her answer, and is not asked again.',
        'A reader is unchanged: it still requires a `confirm` on every `is-this-yours` it finds (R3)',
        '4.73.0 the year of a printed day and month, never from today, no `which-row-date` confirmed without her act, one `is-this-yours` per document'
      ]) assert.ok(text.includes(s), s);
      // 4.73.1: the rule is scoped to what her app confirms by itself; a `skip` without `basis` is not forbidden
      assert.ok(!text.includes('The three `basis` values above are the only answers her app gives by itself.'), '4.73.0 wording read as forbidding every skip');
      assert.ok(!text.includes('no `which-row-date` answered without her act'), 'a skip is an answer: the Normative line says confirmed');
      // 4.73.2: the four "she answered `skip`" places read with R3's `skip` without `basis`
      for (const s of [
        'until she answers it (R10). A `skip` her app sends without `basis`, where R3 allows it, answers it the same way (4.73.2).',
        'A `skip` her app sends without `basis` on the row\'s question, where R3 allows it, sets the row aside the same way (4.73.2). It is on the question only: an undated value still gets no answer (above).',
        'A contact reads such a `skip` as any other. Never on an undated value of a dated grid (4.73.2): its row\'s question takes the `skip` (§ A dated grid).',
        'A `skip` her app sends without `basis` on the column\'s question, where R3 allows it, counts as a `skip` she answered (4.73.2).',
        'A `skip` her app sends without `basis` on the page\'s question, where R3 allows it, counts as a `skip` she answered (4.73.2).'
      ]) assert.ok(text.includes(s), s);
    });
  });

  describe('[CNV-SMALL] picture-too-small (4.70.0)', () => {
    it('[CNV-SMALL-1] ends the work, instead of no-result-found and grid-not-located, names no size', () => {
      const text = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8').replace(/\s+/g, ' ');
      const row = text.slice(text.indexOf('| `picture-too-small` |'), text.indexOf('| `kind-not-read` |'));
      assert.match(row, /the work ends `done` with zero counts/);
      assert.match(row, /Sent instead of `no-result-found` and `grid-not-located`, never with them/);
      assert.match(row, /The notice names no size and never says what the document is \(R6\)\./);
      assert.match(row, /A contact may still read a small picture; it then never sends this notice\./);
      assert.match(row, /when other pages are read, the small page is one `pages-not-read` speaks of, and this notice is not sent\./);
      assert.ok(text.includes('A picture too small to read is `picture-too-small` (4.70.0), not this notice.'));
      assert.ok(text.includes('Not a picture that is whole and too small (`picture-too-small`, 4.70.0).'));
      assert.doesNotMatch(row.replace(/4\.70\.0|R6/g, ''), /[0-9]/, 'no pixel count in the contract');
    });
  });

  describe('[CNV-ASK] a value the document marks unsure (4.77.0)', () => {
    const ASK = VALID['proposed-value'].find((v) => v.candidateId === 'c-r1c18');
    const ASK_NO_PROPOSAL = VALID['proposed-value'].find((v) => v.candidateId === 'c-r1c19');

    for (const [flavour, make] of FLAVOURS) {
      it(`[CNV-ASK-1] ${flavour}: ask with and without a proposal; what is written, always`, () => {
        const validate = make().compile(eventTypesById(TYPE));
        const ok = (c) => assert.ok(validate(c), JSON.stringify(validate.errors));
        const ko = (c, why) => assert.ok(!validate(c), why);
        ok(ASK);
        ok(ASK_NO_PROPOSAL);
        const noValue = { ...ASK.printed };
        delete noValue.value;
        ko({ ...ASK, printed: noValue }, 'printed.value, as written');
        ko({ ...ASK, status: 'asked' }, 'a closed status');
        ko({ ...ASK, reason: 'question-mark' }, 'a closed reason');
      });
    }

    it('[CNV-ASK-2] the rules the schema cannot say: never in a batch, one box per confirm, no not-read beside it, release order', () => {
      const text = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8').replace(/\s+/g, ' ');
      for (const s of [
        '### A value the document marks unsure (4.77.0)',
        'a `confirm` that covers an `ask` names candidates of one box only (the same attachment, page and `grid`); outside a grid, exactly one.',
        'Every part of a box with an `ask` is an `ask`, with one reason (the mark, or the difference, is the box\'s): a box is never part `ask` and part `check` or `clear`, and has no `not-read` beside an `ask`.',
        '**Without a `proposal`:** no `confirm`, no `correct`.',
        'an `ask` with a `proposal` counts in `proposed`, one without in `notRead`. The alert schema is unchanged.',
        'An `ask` without `proposal` is alone in its box: one per box, never beside an `ask` that carries one.',
        '`askOneByOne` is implied on an `ask`, and ignored when written.',
        '**An app that does not implement this section** never offers `confirm` or `correct` on an `ask`, nor includes it in a row\'s, a day\'s or a batch\'s confirm',
        'It may `skip` it, which settles it',
        '**Release order.** No contact writes `ask` before the apps that render it are released',
        'a third party\'s app that embeds hds-forms-js below 0.87.0 only once it has moved to 0.87.0 or later.',
        'A `not-read` one stays until she answers it (4.36.0), and so does an `ask` without `proposal` (4.77.0)',
        '| `proposed-value.status` | shown, not confirmable (`ask` before 4.77.0) |',
        '| `proposed-value` with reason `marked-unsure` (4.77.0) | have `status: ask` |',
        'a confirmable `status`, `clear` or `check`, never `ask` (4.77.0)'
      ]) assert.ok(text.includes(s), s);
      const custom = fs.readFileSync(path.join(__dirname, '../documentation/CUSTOM-FIELDS-AND-SYSTEM.md'), 'utf-8').replace(/\s+/g, ' ');
      assert.ok(custom.includes('`notRead` (4.36.0; 4.77.0: with each `ask` without `proposal`)'), 'counts.notRead, mirrored');
    });
  });

  describe('[CNV-STAMP] a box\'s stamp, and the reason stamp-differs (4.78.0)', () => {
    const STAMP = VALID['proposed-value'].find((v) => v.candidateId === 'c-r1c14-s');
    const DIFFERS = VALID['proposed-value'].find((v) => v.candidateId === 'c-r1c20-s');
    const DIFFERS_CODE = VALID['proposed-value'].find((v) => v.candidateId === 'c-r1c20-a');

    for (const [flavour, make] of FLAVOURS) {
      it(`[CNV-STAMP-1] ${flavour}: a stamp check, a box asked stamp-differs; the reason stays closed`, () => {
        const validate = make().compile(eventTypesById(TYPE));
        const ok = (c) => assert.ok(validate(c), JSON.stringify(validate.errors));
        const ko = (c, why) => assert.ok(!validate(c), why);
        ok(STAMP);
        ok(DIFFERS);
        ok(DIFFERS_CODE);
        ko({ ...DIFFERS, reason: 'stamp-different' }, 'a closed reason');
        ko({ ...DIFFERS, status: 'differs' }, 'a closed status: no status of its own for a stamp');
      });
    }

    it('[CNV-STAMP-2] the proposals are what her app would store, on the stamp item', () => {
      const validateStamp = new Ajv({ strict: false }).compile(eventTypesById('fertility/chart-stamp-v1'));
      for (const m of [STAMP, DIFFERS]) {
        assert.ok(validateStamp(m.proposal.content), JSON.stringify(validateStamp.errors));
        assert.strictEqual(itemsById[m.proposal.itemKey].eventType, m.proposal.type);
      }
    });

    it('[CNV-STAMP-3] the rules the schema cannot say: never confirmed unseen, asked whole, release order', () => {
      const text = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8').replace(/\s+/g, ' ');
      for (const s of [
        '4.78.0 a box\'s stamp, proposed by a contact; the reason `stamp-differs`',
        'and its stamp, a fourth (4.78.0), `fertility-cycles-chart-stamp`, with the same `grid` and `anchor`: `printed.value` is the stamp\'s id; read from the picture, never drawn from the code;',
        'Such a box, and a `not-read` box, may carry a stamp value (4.78.0, § A box\'s stamp).',
        '**A box\'s stamp (4.78.0).**',
        'One per box. Status `check`, never `clear`: never confirmed with the written values; one act may confirm several stamps only when each was shown with its box.',
        'It may stand alone in its box, or beside a `not-read`: in a box with a `not-read`, the stamp is proposed as seen, `check`, also when it differs from the part read (4.82.0;',
        'A box asked `marked-unsure` carries none.',
        '**Her app never confirms a stamp it does not show.** A `confirm` or `correct` that covers a stamp comes only from an act of hers that showed her that stamp (its colour) and the box\'s picture (its crop); never from a confirmation that names only the written values',
        'No contact writes a stamp before every app that renders this conversation, embedding hds-forms-js or not, shows it and confirms it only as above.',
        'hds-lib 2.122.0 or later (it refuses a `confirm` that covers a stamp without the caller\'s `stampsShown`), hds-feminine-cycle-ui 0.23.0 or later (its `sameLayer` fix',
        'hds-forms-js 0.88.0 or later, and hds-reader-ui 0.17.0 or later.',
        '**`stamp-differs` (4.78.0).**',
        'Every part of the box, the stamp included, is an `ask` with reason `stamp-differs` and its `proposal` (never the shape without `proposal`)',
        'a `confirm` names every open part of the box; after a `correct` of one part, the others stay asked.',
        'a box with a `not-read` is never asked `stamp-differs`: in a box with a `not-read`, a stamp that differs from the part read is proposed as seen, `check` (4.82.0',
        'with `stamp-differs`, a `confirm` names every open part of the box; after a `correct` of one part, the others stay asked |',
        'never be in a box asked `marked-unsure`; in a box with a `not-read`, have `status: check`, whether or not it agrees with the part read (4.82.0) |',
        'Every part of a box with an `ask` is an `ask`, with one reason',
        '`stamp-differs` (4.78.0) comes with a stamp, so it waits for the apps that show stamps',
        'a stamp included (4.78.0)',
        'so is a stamp, 4.78.0',
        '| `proposed-value` with reason `stamp-differs` (4.78.0) | have `status: ask`, `grid`, `anchor` with its `bbox`, and `proposal`;',
        'have `status: check`, or `ask` with reason `stamp-differs`; be the only stamp part of its box;',
        '| a box\'s stamp (4.78.0) |',
        '(`stamp-differs` before 4.78.0)'
      ]) assert.ok(text.includes(s), s);
      const cycle = fs.readFileSync(path.join(__dirname, '../documentation/MENSTRUAL-CYCLE.md'), 'utf-8').replace(/\s+/g, ' ');
      assert.ok(cycle.includes('An app never proposes a stamp it would draw from the code; a contact that read a paper chart may propose the stamp it saw on the picture, for her to confirm'), 'MENSTRUAL-CYCLE.md § Charted stamp');
      const notes = itemsById['fertility-cycles-chart-stamp'].devNotes.replace(/\s+/g, ' ');
      assert.ok(notes.includes('A contact that read a paper chart may propose the stamp it saw on the picture, for her to confirm'), 'the item says a contact may propose one');
      assert.ok(notes.includes('never one drawn from the code'));
    });

    it('[CNV-STAMP-4] (4.79.0) a yellow stamp proposed as any other, only where the relationship has it on; corrected among all', () => {
      const text = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8').replace(/\s+/g, ' ');
      for (const s of [
        '4.79.0 a yellow stamp proposed as any other, per relationship',
        '`yellow` or `yellow-baby` only where the relationship has them on (4.79.0, § A box\'s stamp, below)',
        '`yellow` and `yellow-baby` as any other, in a relationship that has them on (4.79.0, below). One per box.',
        '**`yellow` and `yellow-baby`, per relationship (4.79.0).**',
        'a yellow stamp it saw is proposed and confirmed as any other (`check`, or `ask` with `stamp-differs`, which says when a yellow differs; the rules above, no wording of its own), and a method\'s rule never holds a stamp it sees clearly.',
        'It proposes them only in a relationship where it turned them on: a setting of the contact for that relationship (a reading service may keep it per partner), off unless set, not on the wire.',
        'Where they are off it proposes neither, as for a stamp it is not sure of: nothing says one was seen, and a stamp not proposed for this reason is logged as any stamp not proposed (no colour, no code of its own).',
        'shows and confirms a yellow stamp as any other: HDS\'s, hds-lib 2.123.0 or later, hds-forms-js 0.89.0 or later and hds-reader-ui 0.18.0 or later; a third party\'s app only once it does the same.',
        'hds-lib 2.122.x shows a yellow stamp, not confirmable (she may `skip` it).',
        'Her app reads no setting: it shows whatever stamp is proposed.',
        'When she corrects a proposed stamp (4.79.0), her app offers every stamp of the method, yellow included, whatever her preference',
        'and a correction to yellow does not change her preference.',
        'box\'s writing differ (a mucus code with a green stamp, a dry code with a red one)',
        'A `yellow` or `yellow-baby` stamp (4.79.0) differs from the writing only where any stamp that is not red would (a bleeding code), never because the code would draw another stamp',
        '`yellow` or `yellow-baby` only in a relationship where the contact turned them on (4.79.0); have `status: check`'
      ]) assert.ok(text.includes(s), s);
      assert.ok(!text.includes('never `yellow` or `yellow-baby`'), 'no longer "never yellow"');
      const cycle = fs.readFileSync(path.join(__dirname, '../documentation/MENSTRUAL-CYCLE.md'), 'utf-8').replace(/\s+/g, ' ');
      assert.ok(cycle.includes('a yellow one as any other, only in a relationship where the contact turned them on (4.79.0)'), 'MENSTRUAL-CYCLE.md: yellow per relationship');
      assert.ok(cycle.includes('she corrects a proposed stamp among all the method\'s stamps, yellow included, whatever the preference (4.79.0); a correction to yellow does not change the preference.'), 'MENSTRUAL-CYCLE.md: corrected among all');
      const notes = itemsById['fertility-cycles-chart-stamp'].devNotes.replace(/\s+/g, ' ');
      assert.ok(notes.includes('A contact proposes them as any stamp it saw, only in a relationship where it turned them on (4.79.0)'), 'devNotes: yellow per relationship');
      assert.ok(notes.includes('An app never stores a stamp it drew itself'), '[CYC-STAMP-3] unchanged');
      assert.ok(!notes.includes('ever proposes one'), 'devNotes: no longer "never proposes one"');
    });

    it('[CNV-STAMP-5] (4.82.0) a stamp beside a not-read, proposed as seen whether or not it agrees with the part read', () => {
      const text = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8').replace(/\s+/g, ' ');
      for (const s of [
        '4.82.0 a stamp beside a `not-read`, proposed as seen',
        'The parts read keep their status, the box keeps its `not-read` for the part not read, and nothing in it is asked: a difference with a partial reading is no reason to hold the stamp.',
        'Her `confirm` of that stamp answers the stamp only: the `not-read` stays open',
        'a box with a `not-read` is never asked `stamp-differs`'
      ]) assert.ok(text.includes(s), s);
      assert.ok(!text.includes('differs from the part read is not proposed'), 'no longer "is not proposed"');
      assert.ok(!text.includes('never differ from the part read'), 'the MUST table no longer says "never differ"');
    });
  });

  describe('[CNV-GRID-FREQ] a code without its frequency (4.59.1)', () => {
    it('[CNV-GRID-FREQ-1] is not a not-read: said on the proposed value, never that the box was not read', () => {
      const conv = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8').replace(/\s+/g, ' ');
      for (const s of [
        '**A code without its frequency is not a `not-read`** (4.59.1). A Creighton observation proposed without `source.annotations.frequency`',
        'so the contact writes no `not-read` for it, and her app says so on that value (the frequency is not on the chart), never that the box was not read.'
      ]) assert.ok(conv.includes(s), s);
      const mc = fs.readFileSync(path.join(__dirname, '../documentation/MENSTRUAL-CYCLE.md'), 'utf-8').replace(/\s+/g, ' ');
      assert.ok(mc.includes('`frequency` qualifies one observation, so it stays an annotation'), 'the frequency is an annotation of the observation');
    });
  });

  describe('[CNV-C92] a box outside the picture, reason not-visible (4.93.0)', () => {
    const NOT_VISIBLE = { kind: 'proposed-value', about: GRID, candidateId: 'g-nv-2-35', printed: { label: '35' }, grid: { row: 2, column: 35 }, anchor: BOX, status: 'unmapped', reason: 'not-visible', extraction: EXTRACTION };
    for (const [flavour, make] of FLAVOURS) {
      it(`[CNV-C92-1] ${flavour}: no printed value, no proposal; the anchor may have no bbox`, () => {
        const validate = make().compile(eventTypesById(TYPE));
        const ok = (c) => assert.ok(validate(c), JSON.stringify(validate.errors));
        ok(NOT_VISIBLE);
        ok({ ...NOT_VISIBLE, anchor: { eventId: BOX.eventId, attachmentId: BOX.attachmentId, page: BOX.page } });
        assert.ok(!validate({ ...NOT_VISIBLE, reason: 'not-seen' }), 'a closed reason');
        assert.ok(!validate({ ...NOT_VISIBLE, replaces: 'g-nr-2-35' }), 'no replaces: a re-read supersedes, it does not replace');
      });
      it(`[CNV-C92-3] ${flavour}: the schema holds it to its shape, and changes nothing for any other reason`, () => {
        const validate = make().compile(eventTypesById(TYPE));
        const PROPOSAL = { itemKey: 'fertility-cycles-chart-stamp', type: 'fertility/chart-stamp-v1', content: { method: 'creighton', stamp: 'green' } };
        const { grid, anchor, ...noBox } = NOT_VISIBLE;
        for (const [bad, why] of [
          [{ ...NOT_VISIBLE, proposal: PROPOSAL }, 'with a proposal'],
          [{ ...NOT_VISIBLE, printed: { label: '35', value: 'G' } }, 'with printed.value'],
          [{ ...NOT_VISIBLE, printed: { label: '35', unit: 'x' } }, 'printed.label only'],
          [{ ...NOT_VISIBLE, status: 'clear' }, 'status clear'],
          [{ ...NOT_VISIBLE, status: 'check' }, 'status check'],
          [{ ...NOT_VISIBLE, status: 'kept-aside' }, 'status kept-aside'],
          [{ ...NOT_VISIBLE, requestKey: 'k' }, 'with requestKey'],
          [{ ...NOT_VISIBLE, mismatch: { printedDate: { dayOfMonth: 3, month: 4 }, day: '2026-04-04' } }, 'with mismatch'],
          [{ ...NOT_VISIBLE, askOneByOne: true }, 'with askOneByOne'],
          [{ ...NOT_VISIBLE, column: { index: 2 } }, 'with column'],
          [{ ...noBox, anchor }, 'without grid'],
          [{ ...noBox, grid }, 'without anchor']
        ]) assert.ok(!validate(bad), why);
        const ok = (c) => assert.ok(validate(c), JSON.stringify(validate.errors));
        ok({ ...NOT_VISIBLE, reason: 'not-read' });
        ok({ ...NOT_VISIBLE, reason: 'not-read', printed: { label: '35', value: '10KL' }, mismatch: { printedDate: { dayOfMonth: 3, month: 4 }, day: '2026-04-04' } });
        ok({ ...NOT_VISIBLE, status: 'kept-aside', reason: 'no-item', printed: { label: '35', value: 'G' }, requestKey: 'k', askOneByOne: true });
        const checked = { ...NOT_VISIBLE, status: 'check', printed: { label: '35', value: 'G' }, proposal: PROPOSAL };
        delete checked.reason;
        ok(checked);
        assert.ok(!validate({ ...NOT_VISIBLE, reason: 'no-item' }), 'any other reason still needs printed.value');
      });
    }
    it('[CNV-C92-4] the schema: the first anyOf branch names every reason but not-visible', () => {
      const pv = eventTypesById(TYPE).oneOf.find((b) => b.properties.kind.enum[0] === 'proposed-value');
      assert.deepStrictEqual(pv.anyOf[0].properties.reason.enum, pv.properties.reason.enum.filter((r) => r !== 'not-visible'));
      assert.deepStrictEqual(pv.anyOf[1].properties.reason.enum, ['not-read']);
      assert.deepStrictEqual(pv.anyOf[2].properties.reason.enum, ['not-visible']);
      assert.deepStrictEqual(pv.anyOf[2].properties.status.enum, ['unmapped']);
      assert.deepStrictEqual(Object.keys(pv.anyOf[2].properties).filter((k) => !pv.properties[k]), [], 'names only fields of a proposed value');
    });
    it('[CNV-C92-2] the rules: unmapped only, never confirmable, in no count, shown as not visible', () => {
      const conv = fs.readFileSync(path.join(__dirname, '../documentation/CONVERSATION.md'), 'utf-8').replace(/\s+/g, ' ');
      for (const s of ['`not-visible` (4.93.0, with status `unmapped` only', 'no `printed.value`, no `proposal`, no `requestKey`, no `mismatch`',
        'never with another value of the same `grid`',
        'lies outside the picture, wholly or in part (past its edge, or in the blank around a turned photo), and nothing is seen in the part the picture shows, if any.',
        'A row the contact read is a row with at least one value or `not-read`: a blank row cut at the edge yields no `not-visible`.',
        'a box cut by the picture\'s edge with something seen in it, if only a stamp or a written date, is never `not-visible`: what is read of it is proposed, and it carries a `not-read` (its other part may bear writing), also when only its date or its stamp is seen.',
        'with only its date or its stamp, is none of them (a box cut by the picture\'s edge apart, 4.93.0, below).',
        'no `mismatch`, and nothing else (the schema holds it to that)',
        'The same holds when row n − 1 has `not-visible` boxes after its last value (4.93.0): row n\'s pre-filled day may be early.',
        'The picture is her attachment as displayed (the frame of `bbox`), never a copy the contact straightened or cropped.',
        'or when the clipped box has no width or no height',
        'It is never confirmable: never `confirm`, `correct`, `request-item` or `duplicate`; a `skip` settles it, as for a `not-read`.',
        'stays after `done` until she answers it, as a `not-read` (R10)', 'It is in none of `task-status.counts`, and no day is set from it.',
        'The `proposed-values` alert\'s `count` includes it',
        'A `not-visible` is no value and no box of its row in any rule of this section',
        'hds-lib 2.135.0 or later, hds-forms-js 0.96.0 or later, hds-reader-ui 0.28.0 or later and hds-feminine-cycle-ui 0.27.0 or later',
        'its boxes outside the picture are then `not-visible` (4.93.0, below); else it sends `grid-not-located`',
        'whose every box\'s row and column the contact is still sure of is read, its boxes outside the picture `not-visible`',
        '`value` (absent only with reason `not-read`, 4.36.0, or `not-visible`, 4.93.0)',
        'or, with `not-visible` (4.93.0), nothing could be seen there',
        '| `proposed-value` on a document with a `which-row-date` question, `not-read` and `not-visible` (4.93.0) apart |',
        '| `proposed-value` with reason `not-visible` (4.93.0) | have `status: unmapped`, carry `grid` and `anchor`',
        // the answers table, R5, R8, R10
        '`request-item` (a kept-aside or unmapped one, never `not-read` or `not-visible`), `duplicate`; a `not-visible` (4.93.0): `skip` only |',
        'A `not-visible` box (4.93.0) has the record of that box\'s `not-read`, the box, and its `reason` is part of what its `candidateId` derives from',
        '| `reason` | a generic "not saved" (`not-read` before 4.36.0, `not-visible` before 4.93.0);',
        'and so does an `ask` without `proposal` (4.77.0), and a `not-visible` one (4.93.0);']) {
        assert.ok(conv.includes(s), s);
      }
    });
  });
});
