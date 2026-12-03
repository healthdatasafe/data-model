// JSON Schema of the `content.hds` block of the `notification/alert-cmc` kinds of a conversation (task-status,
// notice, question, proposed-values, answer, service-state), documentation/CONVERSATION.md and CUSTOM-FIELDS-AND-SYSTEM.md.
// The alert type is upstream-owned (the CMC plugin's) and the cores do not validate `hds`, so writers, third
// parties included, validate against this file: published as json-schemas/hds-conversation-alert.json, tested in
// tests/conversation.test.js. It validates the `hds` object only, not the alert envelope.
// Portable subset: compiles under draft-04 (the cores) and draft-07, so no const, not, if/then/else or $ref,
// and no lookaround in a pattern.

const ID = { type: 'string', maxLength: 64, pattern: '^[a-zA-Z0-9_-]+$' };
const CODE = { type: 'string', pattern: '^[a-z0-9][a-z0-9-]{0,63}$' };
const COUNT = { type: 'integer', minimum: 0 };

const STATUSES = ['received', 'reading', 'on-hold', 'awaiting-answers', 'done', 'error'];
// service-state (4.75.0)
const SERVICE_STATES = ['available', 'limited', 'paused'];
const SERVICE_WHATS = ['chart', 'picture'];
const SERVICE_SCOPES = ['person', 'relationship', 'system'];

const hdsConversationAlert = {
  $id: 'https://model.datasafe.dev/json-schemas/hds-conversation-alert.json',
  title: 'HDS notification/alert-cmc content.hds, conversation kinds',
  description: 'The hds block of a conversation alert: kinds, event ids, codes and counts only, never a value, a printed line, a name, a date of a document, an item key or a stream id. The ids point into the relationship\'s own child of conversation-items, or at a document shared in it. See documentation/CONVERSATION.md.',
  type: 'object',
  required: ['kind'],
  oneOf: [
    branch('task-status', 'contact to person: the state of the work on one document. Alerts are immutable: the state is the latest by alert time, attempt breaking a tie.', ['about', 'status', 'attempt'], {
      about: { ...ID, description: 'The event id of the document.' },
      status: { type: 'string', enum: STATUSES, description: 'on-hold (4.33.0): the contact has the document and cannot work on it now.' },
      attempt: { description: 'Attempt on this document, from 1: a label and a tie-break, never the order (a restarted contact may not know the last one).', type: 'integer', minimum: 1 },
      counts: {
        description: 'Counts only, never what was counted.',
        type: 'object',
        additionalProperties: false,
        properties: { proposed: COUNT, questions: COUNT, keptAside: COUNT, dropped: COUNT, notRead: COUNT }
      },
      errorCode: { ...CODE, description: 'With status error: a code, never a message.' },
      holdCode: { ...CODE, description: 'With status on-hold only, optional (4.60.0): why the work waits, a code, never a message (daily-limit, monthly-limit (4.67.0), busy, paused). Absent: not said.' },
      progress: {
        description: 'With status reading only, optional (4.69.0): how far the reading has gone, a step code and counts whose unit the step defines, never what was read (grid-found with total; rows-read with done of total rows). An unknown step reads as the plain reading.',
        type: 'object',
        additionalProperties: false,
        required: ['step'],
        properties: {
          step: CODE,
          done: { ...COUNT, maximum: 9999, description: 'Units of the step done so far.' },
          total: { type: 'integer', minimum: 1, maximum: 9999, description: 'Units of the step in all.' }
        }
      }
    }),
    branch('notice', 'contact to person: a message the app renders from its code. Never free text.', ['code'], {
      code: CODE,
      about: { ...ID, description: 'The event id of the document, when the notice is about one.' }
    }),
    branch('question', 'contact to person: a question event was written on the received child.', ['eventId', 'about'], {
      eventId: { ...ID, description: 'The id of the question event (message/hds-conversation-v1) on the person\'s account.' },
      about: { ...ID, description: 'The event id of the document the question is about.' }
    }),
    branch('proposed-values', 'contact to person: proposed-value (or proposed-document) events for one document were written on the received child. A wake-up only: the person\'s app lists the child by about, never trusts count.', ['about', 'count'], {
      about: { ...ID, description: 'The event id of the document.' },
      count: { description: 'How many proposed-value and proposed-document events were written for it in this batch.', type: 'integer', minimum: 1 }
    }),
    branch('answer', 'person to contact: an answer event was written on the sent child.', ['eventId', 'inReplyTo', 'about'], {
      eventId: { ...ID, description: 'The id of the answer event (message/hds-conversation-v1) on the person\'s account.' },
      inReplyTo: { ...ID, description: 'The id of the question or proposed-value event it answers.' },
      about: { ...ID, description: 'The event id of the document.' }
    }),
    branch('service-state', 'contact to person, 4.75.0: what the contact can be asked in this relationship now, said up front, about no document. The state is the one with the highest version.', ['state', 'version'], {
      state: { type: 'string', enum: SERVICE_STATES, description: 'limited: what it names would wait if it were asked now. paused: the contact works on nothing new that needs its reading service. available: neither, said only when the contact knows it.' },
      reason: { ...CODE, description: 'With limited and paused only: a holdCode (daily-limit, monthly-limit, paused), never busy (a writer MUST, not in the schema), never a message. Absent: not said.' },
      what: {
        description: 'With limited only: what waits. picture: a page with no text layer (a scan, a photo), charts included. chart: a dated grid alone, other documents are read. Absent: picture. A document with a text layer is never named.',
        type: 'array',
        minItems: 1,
        uniqueItems: true,
        items: { type: 'string', enum: SERVICE_WHATS }
      },
      scope: { type: 'string', enum: SERVICE_SCOPES, description: 'With limited and paused only: whose limit it is. person: her account\'s. relationship: this relationship\'s. system: everyone\'s, as a state only, never how much of it is used. Absent: not said.' },
      until: { type: 'integer', minimum: 0, description: 'With limited only, Unix seconds: the limit does not lift by itself before this. Never a promise for a document that waits.' },
      version: { type: 'integer', minimum: 1, maximum: 9007199254740991, description: 'Higher than every one posted before in the relationship, a repeat and the contact\'s restarts included. Compared, never read as anything else.' }
    })
  ]
};

function branch (kind, description, required, properties) {
  return {
    description: kind + ' (' + description + ')',
    type: 'object',
    additionalProperties: false,
    required: ['kind', ...required],
    properties: { kind: { type: 'string', enum: [kind] }, ...properties }
  };
}

function toBePublished () {
  return [
    { title: 'Json Schema notification/alert-cmc content.hds, conversation kinds', path: './json-schemas/', filename: 'hds-conversation-alert.json', type: 'json', content: hdsConversationAlert }
  ];
}

module.exports = {
  hdsConversationAlert,
  STATUSES,
  SERVICE_STATES,
  SERVICE_WHATS,
  SERVICE_SCOPES,
  toBePublished
};
