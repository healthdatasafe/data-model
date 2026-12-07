# Custom fields & system stream — data-model side

This document describes what `data-model` ships for **template-scoped custom fields** and the **account-level system stream** introduced by Plan 45. It is the **data-model perspective** — what types exist, what `appStreams` declarations exist, how the storage shapes are constrained.

The runtime mechanics — `clientData`-driven validator with parent-chain inheritance, helper APIs, stream provisioning — live in **`hds-lib-js`** (see `hds-lib-js/ts/appTemplates/CUSTOM-FIELDS-AND-SYSTEM.md`, Plan 45 Phase 3.5).

---

## Why this exists

HDS's canonical data-model is intentionally narrow: every item has a clinical-domain identity (no questionnaire / app / vendor branding — see `AGENTS.md` §1). But forms and templates routinely need to capture data points that are **inherently non-interoperable**:

- Free-text comments specific to one study's data-collection contract.
- Operator-issued reminders / alerts attached to an active CollectorRequest.
- Per-form custom fields that don't deserve canonical modelling (because their semantics are study-private).

Plan 45 introduces two **template-scoped extensions** alongside the canonical model:

1. **Custom fields** — declared per-template via `customFields[]` on the `CollectorRequest`, captured as events on streams under `{templateId}-custom-*`. Storage shape is one of the existing `<class>/<implementation>` eventTypes (no new types added to `data-model` for custom fields).
2. **System stream** — account-level streams `app-system-out` (operator → user) and `app-system-in` (user → operator), provisioned once by the user's HDS-aware client app at account setup. Two new `message/*` eventTypes ship in this repo.

Both extensions sit **outside the canonical-item registry** (`pack.json.items`); their per-stream typing is carried inline on the stream's `clientData.hdsCustomField[<eventType>]` / `clientData.hdsSystemFeature[<messageType>]`. See Plan 45 §2.4 for the validator parent-chain walk.

---

## What this repo ships for Plan 45

### 1. Two new eventTypes — `definitions/eventTypes/eventTypes-hds.json`

#### `message/system-alert` *(operator → user)*

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["level", "title", "body"],
  "properties": {
    "level":       { "type": "string", "enum": ["info", "warning", "critical"] },
    "title":       { "type": "string", "maxLength": 200 },
    "body":        { "type": "string", "maxLength": 4000 },
    "ackRequired": { "type": "boolean" },
    "ackId":       { "type": "string", "format": "uuid" }
  }
}
```

Used on `app-system-out`. The operator generates a UUID `ackId` when an explicit user acknowledgement is required (`ackRequired: true`).

#### `message/system-ack` *(user → operator)*

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["ackId", "ackedAt"],
  "properties": {
    "ackId":    { "type": "string", "format": "uuid" },
    "ackedAt":  { "type": "string", "format": "date-time" },
    "userNote": { "type": "string", "maxLength": 1000 }
  }
}
```

Used on `app-system-in`. The user's app posts this when the user clicks Acknowledge on an alert with `ackRequired: true`. The `ackId` matches the originating alert's `ackId` (one-to-one linkage; latest ack supersedes for the same id).

### 2. Two new appStream entries — `definitions/appStreams.yaml`

```yaml
system-out:
  suffix: system-out
  eventType: message/system-alert
  display: system

system-in:
  suffix: system-in
  eventType: message/system-ack
  display: system
```

These declare the account-level `app-system-out` / `app-system-in` streams' default eventTypes for the `appStreams` directory consumed by `hds-lib-js`'s `HDSModelAppStreams` helper. **Provisioning** (the actual `streams.create` call with the correct `clientData.hdsSystemFeature`) happens in `hds-webapp` at account setup, with a defensive fallback in `hds-lib-js`'s `CollectorClient` for users who reach HDS via an invite without ever opening the webapp.

### 3. No new eventTypes for custom fields

Custom fields reuse the existing eventType taxonomy:

| Custom-field primitive | eventType | Source file |
|---|---|---|
| Free text | `note/txt` | `eventTypes-legacy.json` |
| Rich text | `note/html` | `eventTypes-legacy.json` |
| Boolean | `activity/plain` | `eventTypes-legacy.json` |
| Date | `date/iso-8601` | `eventTypes-legacy.json` |
| Number | `count/generic` | `eventTypes-legacy.json` |
| Single-select enum | `note/txt` (string; template-side `options[]` enforces the enum) | `eventTypes-legacy.json` |

Templates declare per-field constraints (`maxLength`, `options[]`, `min`, `max`, `step`, `required`, …) inline on each stream's `clientData.hdsCustomField[<eventType>]`. The data-model validator only enforces the eventType's storage shape — the form-engine enforces the template's constraints at submit time.

### 4. No `data-model` validator changes

`data-model/src/items.js` is the **build-time loader** for canonical item definitions. Runtime event validation against `clientData.hdsCustomField` / `hdsSystemFeature` lives in `hds-lib-js` (parent-chain walk). This repo's contribution is solely the new eventTypes + appStream declarations above.

---

## How a custom-field event looks at runtime

A patient writing a comment via a STORMM template's `daily-notes` custom field produces an event like:

```jsonc
{
  "streamIds": ["stormm-woman-custom-daily-notes"],
  "type": "note/txt",
  "content": "Took 81mg aspirin today. Spotting earlier this morning.",
  "time": 1730000000
}
```

The stream `stormm-woman-custom-daily-notes` was provisioned at CollectorRequest acceptance with:

```jsonc
{
  "id": "stormm-woman-custom-daily-notes",
  "parentId": "stormm-woman-custom",
  "clientData": {
    "hdsCustomField": {
      "note/txt": {
        "version": "v1",
        "templateId": "stormm-woman",
        "key": "daily-notes",
        "label": { "en": "Daily comments", "fr": "Commentaires quotidiens" },
        "section": "daily",
        "maxLength": 2000
      }
    }
  }
}
```

The `clientData.hdsCustomField[note/txt]` block declares the field-def. Runtime validators (in `hds-lib-js`) walk the parent chain looking for this declaration; finding it, they validate the event's `content` against the `note/txt` eventType's storage shape (here: any string up to 4MB). The `maxLength: 2000` constraint is enforced earlier by the form engine, not by the validator.

---

## How a system-message event looks at runtime

An operator posting an alert via `app-system-out`:

```jsonc
{
  "streamIds": ["app-system-out"],
  "type": "message/system-alert",
  "content": {
    "level": "warning",
    "title": "Lab results uploaded",
    "body": "Please review your latest hCG reading and contact us if questions.",
    "ackRequired": true,
    "ackId": "8f3a-...-uuid"
  },
  "time": 1730001000
}
```

The stream `app-system-out` was provisioned at account setup with:

```jsonc
{
  "id": "app-system-out",
  "parentId": "app-system",
  "clientData": {
    "hdsSystemFeature": {
      "message/system-alert": {
        "version": "v1",
        "levels": ["info", "warning", "critical"]
      }
    }
  }
}
```

The user clicks Acknowledge on the alert; their app posts:

```jsonc
{
  "streamIds": ["app-system-in"],
  "type": "message/system-ack",
  "content": {
    "ackId": "8f3a-...-uuid",
    "ackedAt": "2026-04-27T12:34:56Z",
    "userNote": "Got it, will check tomorrow."
  },
  "time": 1730001050
}
```

The operator's dashboard reads `app-system-in`, joins the ack to the alert by `ackId`, renders the alert as ✓ Acknowledged.

---

## CMC system messages carrying an HDS payload: data-export requests, documents, reminders, conversations, scope requests and updates

The CMC plugin (open-pryv.io `components/cmc`) forwards only its own event types between a
patient and a doctor; a type HDS would define here would never be delivered. HDS therefore rides
the plugin's **system channel** for structured exchanges and namespaces its payload under
`content.hds`. The plugin validates the envelope (`level`, localizable `title` and `body`,
`ackRequired`, `ackId`) and delivers every other content key verbatim, stamping `content.from` on
the receiving side.

### `notification/alert-cmc` with `hds.kind = data-export-request` *(patient → doctor)*

GDPR / HIPAA portability: the patient asks the doctor for an export of the data the doctor holds
about them. Written by the patient on its own `<scope>:collectors:<doctorSlug>` stream; the plugin
delivers it to the doctor's `<scope>:collectors:<patientSlug>` stream.

```json
{
  "level": "info",
  "title": { "en": "Data export request" },
  "body": { "en": "Please provide an export of the data you hold about me.\nRequested by: 2026-10-01" },
  "ackRequired": true,
  "ackId": "hds-data-export:<uuid>",
  "hds": { "kind": "data-export-request", "requestedAt": 1789000000, "dueAt": 1791000000, "note": "PDF please" }
}
```

| `hds` field | Type | Meaning |
|---|---|---|
| `kind` | `"data-export-request"` | Discriminator; the `ackId` prefix `hds-data-export:` is a secondary marker |
| `requestedAt` | unix seconds | When the patient asked |
| `dueAt` | unix seconds, optional | Deadline the patient proposes |
| `note` | string, optional | Free text for the doctor |

### `notification/ack-cmc` *(doctor → patient)*: fulfilment

The doctor marks the request fulfilled with the plugin's standard ack, `{ alertEventId, ackId }`,
written on its own collectors stream and delivered back. A request is **pending** until an ack
with the same `ackId` (or `alertEventId`) exists on the same stream, then **fulfilled** at the ack's
time. The export itself is delivered out of band (the doctor's app), exactly as before; what this
adds is a structured, timestamped record on both accounts.

Implementation: `hds-lib` `cmcDataExport` (`requestDataExport`, `fulfillDataExportRequest`,
`listDataExportRequests`); doctor-dashboard shows the queue per patient, hds-webapp lets the
patient send a request and see its status. The document kinds below follow the same pattern.

### Documents in a conversation: `notification/alert-cmc` kinds *(3.37.0)*

A person shares one document with a contact, takes it back, or a contact sends one (Route B). The
document itself is read through the data grant by its event id; the alert only tells the other side.
Streams and rules: [DOCUMENTS.md](DOCUMENTS.md#sharing-one-document-the-document-shares-root-3370).

Written by the sender on its own `<scope>:collectors:<peerSlug>` stream; the plugin delivers it.

```json
{
  "level": "info",
  "title": { "en": "Document shared" },
  "body": { "en": "A document was shared with you in this conversation." },
  "code": "hds-document-shared",
  "hds": { "kind": "document-shared", "eventId": "<the document's event id>" }
}
```

- `level: 'info'`, and a **fixed** localised `title` and `body` per kind (the plugin requires both),
  **never the document's title**: the alert stays in the receiver's account through any take-back.
- `code: 'hds-<kind>'` is a secondary marker; `hds.kind` is the discriminator. No `ackRequired`.

| `hds.kind` | Direction | `hds` fields | Meaning |
|---|---|---|---|
| `document-shared` | person → contact | `eventId` | One document is now readable by the contact (a share child was added to it). |
| `document-unshared` | person → contact | `eventId` | Taken back. |
| `document-sent` | contact → person | `eventId` | The id returned by the contact's create in the person's account (Route B). |

**Reading.** The receiver keys bubbles by `(kind, eventId)`, so a duplicate (two devices) shows once;
between `document-shared` and `document-unshared` of one `eventId` the later event `time` wins. On
`document-unshared`, a 403 or a missing event, the reader shows "no longer available" and drops any
cached file. On `document-sent` the person's app moves the event to `documents` (DOCUMENTS.md) and
refuses what is not a `file/xds-v1` document.

### Reminding a person about one item: `notification/alert-cmc` kind `item-reminder` *(3.40.0)*

A contact (a doctor) asks the person to fill in one item of the data set they share: an item of a
recurring section that is due or overdue, or of a permanent section still missing. That is all it
does: nothing stores a reminder state, the request's sections do not change, and the item's own
`reminder` definition is not touched.

Three things share the word: the item's `reminder` field (`definitions/items/*.yaml`) is the
person's schedule, hds-lib `computeReminders` derives a status from it, and this kind is one message
a contact sends about one item. None feeds another; the contact's app may *use* the status to decide
when to send.

Written by the contact on its own `<scope>:collectors:<personSlug>` stream; the plugin delivers it to
the person's `<scope>:collectors:<contactSlug>` stream.

```json
{
  "level": "info",
  "title": { "en": "Reminder" },
  "body": { "en": "Your contact asks you to fill in an entry." },
  "code": "hds-item-reminder",
  "hds": { "kind": "item-reminder", "itemKey": "body-weight" }
}
```

| `hds.kind` | Direction | `hds` fields | Meaning |
|---|---|---|---|
| `item-reminder` | contact → person | `itemKey` | The contact asks the person to fill in this item. |

- `itemKey` is the key of one item of the model (`items.json`). A reminder about several items is
  one alert per item.
- **Writer rule.** `itemKey` names an item of a section of the request the stream belongs to, and
  one a person can enter (`isEnterable`: not `system`, `imported` or `attachments`). A contact never
  reminds about an item outside its request: asking for more goes through
  `consent/scope-request-cmc`.
- `level: 'info'`, a **fixed** localised `title` and `body`, and `code: 'hds-item-reminder'`, as for
  the document kinds. The item is named by the reader from its model (the item's `label` for
  `itemKey`), never from text carried in the event. No `ackRequired`: the answer is the entry
  itself, which the contact sees through its grant.

**Reading.** The person's app shows each reminder as a bubble in the conversation, in time order,
naming the item. The bubble offers to open the item's form **only while** the grant of the
relationship whose collectors stream carries the alert (the one the reader also takes the item's
section from; another grant of the same contact that covers the stream may serve as a fallback)
covers the stream the entry would be written to: the section's `itemCustomizations[itemKey].context`
stream when the request sets one, else the item's `streamId` (on that stream, a parent of it, or
`*`). The grant is read at display time, never from the alert. An `itemKey` the reader's model does
not know (a newer model), or a known one that is not enterable, shows the bubble without the action.
A deprecated key still resolves (`forKey` returns it, same `streamId:eventType` as its replacement),
so the form opens; the contact writes the key as it stands in its request.

The person's app never writes this kind. A reader keeps only alerts carrying `content.from`
(stamped by the plugin on delivery); an alert without `from` on a stream is the writer's own copy,
which only the contact's app reads back (to show when it last reminded the person of an item).

### Research: `notification/alert-cmc` kinds `research-invitation` and `research-eligibility-request`

Sent by HDS (`hds-research`) to a person who opted in to research, ids only (`studyId`, `requestId`); the person's app
fetches the study or request by id. Same envelope rules as above; schema `json-schemas/hds-research-alert.json`. See
[RESEARCH.md](RESEARCH.md#alert-kinds).

### A conversation: `notification/alert-cmc` kinds *(4.22.0)*

A contact asks the person questions and proposes values read from a document she shared; she answers. The questions,
the proposed values and her answers are `message/hds-conversation-v1` events on her account, in the relationship's
children of `conversation-items`; these alerts only point at them. The contract, its rules and what never travels:
[CONVERSATION.md](CONVERSATION.md).

Written by the sender on its own `<scope>:collectors:<peerSlug>` stream; the plugin delivers it.

```json
{
  "level": "info",
  "title": { "en": "Proposed values", "fr": "Valeurs proposées" },
  "body": { "en": "Your contact proposes values read from a document. Please check them.", "fr": "Votre contact propose des valeurs lues dans un document. Merci de les vérifier." },
  "code": "hds-proposed-values",
  "hds": { "kind": "proposed-values", "about": "ckq3w8n1x0001", "count": 12 }
}
```

| `hds.kind` | Direction | `hds` fields | Meaning |
|---|---|---|---|
| `task-status` | contact → person | `about`, `status`, `attempt`, `counts?`, `errorCode?`, `holdCode?` (4.60.0), `progress?` (4.69.0) | The state of the contact's work on one document. |
| `notice` | contact → person | `code`, `about?` | A message the person's app renders from its code. |
| `question` | contact → person | `eventId`, `about` | A question event was written on her `received` child. |
| `proposed-values` | contact → person | `about`, `count` | `count` proposed-value events for that document were written on her `received` child. |
| `answer` | person → contact | `eventId`, `inReplyTo`, `about` | Her answer event was written on her `sent` child. |
| `service-state` (4.75.0) | contact → person | `state`, `version`, `reason?`, `what?`, `scope?`, `until?` | What the contact can be asked in this relationship now, about no document (CONVERSATION.md § What the contact can be asked now). |

- `about` (a `service-state` has none) is always the event id of a document shared in the relationship; `eventId` and `inReplyTo` are event ids
  on the person's account. Every id matches `^[a-zA-Z0-9_-]+$`, at most 64 characters. The `hds` block is closed per
  kind and published as `json-schemas/hds-conversation-alert.json`; every writer validates against it (the cores do
  not validate `hds`).
- `status` is one of `received`, `reading`, `on-hold` (4.33.0), `awaiting-answers`, `done`, `error`; the state of a document
  is its latest `task-status` by alert `time`, `attempt` (from 1) only labelling it and breaking a tie: a contact that restarts may
  not know the last attempt. `counts` holds `proposed`, `questions`, `keptAside`, `dropped`, `notRead` (4.36.0; 4.77.0: with each `ask` without
  `proposal`), integers only.
  `errorCode` is a code, MUST with `error`. `progress` (4.69.0, with `reading` only) is `{ step, done?, total? }`, a code
  and counts (CONVERSATION.md § The flow). `notice.code` and `errorCode` are codes, bare for HDS's and `x-<vendor>-`
  for a third party's (CONVERSATION.md § Notice and error codes).
- `proposed-values` is a wake-up only: the person's app lists the `received` child by `about` and never trusts
  `count` (which only says how many the batch held).
- `level: 'info'`, a **fixed** localised `title` and `body` per kind, and `code: 'hds-<kind>'`, as for the document
  kinds. The words never say anything about the document, and the person's app renders from `hds.kind`, never from
  `title` or `body`. No `ackRequired`: the answer is an event.

| `hds.kind` | `title` en / fr | `body` en / fr |
|---|---|---|
| `task-status` | Document update / Suivi du document | Your contact updated the status of a document. / Votre contact a mis à jour l'état d'un document. |
| `notice` | Message / Message | Your contact sent you a message. / Votre contact vous a envoyé un message. |
| `question` | Question / Question | Your contact asks you a question. / Votre contact vous pose une question. |
| `proposed-values` | Proposed values / Valeurs proposées | Your contact proposes values read from a document. Please check them. / Votre contact propose des valeurs lues dans un document. Merci de les vérifier. |
| `answer` | Answer / Réponse | The person answered. / La personne a répondu. |
| `service-state` | Service update / État du service | Your contact updated what it can do now. / Votre contact a mis à jour ce qu'il peut faire en ce moment. |

**Reading.** A reader keeps only alerts carrying `content.from` (stamped on delivery) and resolves each pointer only
inside the relationship (CONVERSATION.md R11). A duplicate (two devices) shows once, keyed per kind:

| `hds.kind` | Duplicate key |
|---|---|
| `task-status` | `(kind, about, attempt, status, progress.step, progress.done)` (the last two absent without `progress`, 4.69.0); the state is still the latest by `time` |
| `notice` | `(kind, code, about)` |
| `question`, `answer` | `(kind, eventId)` |
| `proposed-values` | `(kind, about)`: a wake-up, the items are listed from the child |
| `service-state` | `(kind, version)`: the state is the one with the highest `version` |

Of two alerts with one key, the latest by `time` is kept (4.69.0): a document shared again after an `error` is read
again from `attempt` 1, and its new `received` must not fold into the first one's.

A pointer whose event is gone shows as no longer available. The sender's own copy (no `from`) is its record of what
it sent, deleted with the rest (CONVERSATION.md R10).

### `consent/scope-request-cmc` with a `content.hds` block *(connection → person)*: the updated data set *(3.41.0)*

A person who accepted an invitation keeps a frozen copy of the data set (the FormSpec): hds-lib copies the
invite's `hdsFormSpec` onto her `consent/accept-cmc` event and her app reads only that copy. When the
connection (a doctor) changes the data set, the new version reaches her **inside a scope request**, and her
acceptance replaces her copy. Every change is confirmed by the person, including one that stays within
what she already shares.

The platform delivers the request's whole content (plus `from`); its validator checks `newPermissions`,
`expires` and `message` and lets other keys through (open-pryv.io `components/cmc/src/validators.ts`,
`validateSystemScopeRequest`). The mirrored schema declares no `additionalProperties`, and `[ETLM-CMC-5]`
keeps it that way.

```json
{
  "newPermissions": [{ "streamId": "body-weight", "level": "read" }, { "streamId": "body-temperature", "level": "read" }],
  "message": { "en": "Your data set was updated: Body temperature was added.", "fr": "…" },
  "hds": {
    "formSpec": { "version": 1, "title": { "en": "Cycle follow-up" }, "description": { "en": "…" }, "permissions": [], "sections": [] },
    "formSpecHash": "sha256:<64 hex>"
  }
}
```

| `hds` field | Type | Meaning |
|---|---|---|
| `formSpec` | object | The data set as it stands once the person accepts: always a complete hds-lib `FormSpec` (`version: 1` is its shape version), the same shape as the invite's `hdsFormSpec`. Never carries `openLink`; may carry `source` (the public template it was imported from). |
| `formSpecHash` | string, `sha256:<hex>` | The writer's hds-lib `formSpecFingerprint(formSpec)` (computed without `source` and `openLink`), so the connection matches a person's version without recomputing it. Present whenever `formSpec` is. A reader never checks it. |

**Who can write it.** `@pryv/cmc` (3.22.0) `proposeScopeUpdate` writes a fixed content (`newPermissions`,
`message`, `expires`), so the `hds` block comes from an hds-lib helper (to be added in `cmcScope`) that
writes the event with `events.create` and waits for delivery as `proposeScopeUpdate` does. Written by the
connection on its own `<scope>:collectors:<personSlug>` stream; the plugin delivers it to the person's
`<scope>:collectors:<connectionSlug>` stream.

**Rules.**

- **The permissions are authoritative; `formSpec` is what the app shows.** `newPermissions` is the full set
  the grant will hold (pryv's rule). The writer makes it cover every permission the data set needs
  (`deriveCmcPermissions(formSpec)`); it may be wider: narrowing the grant to the data set is the
  connection's choice, never automatic. A data set with no permissions derives to `hds-noop`, so
  `newPermissions` then carries `hds-noop` (the schema requires at least one entry). A reader never derives
  the grant from `formSpec.permissions` and does not check the cover: the grant is what the platform
  applied, and items it does not cover stay in the person's form and are simply not read by the connection.
- **A change within the grant is a request too**, with `newPermissions` equal to the current grant. The
  platform applies an unchanged set like any other (the grant does not change) and records the answer.
- **No capability in a copy.** `openLink` holds the permanent link's capability URL: the writer removes it
  from every FormSpec sent to a person, here and in the invite's `hdsFormSpec`.
- **Requests go out in order, and lapse.** The platform knows nothing of superseded requests: an older
  request still unanswered and unexpired can be accepted later and sets the grant to its older set. So the
  writer sends a new request on a relationship only once the previous one is delivered (`remoteEventId`
  recorded on its trigger) or has failed, so that delivery order is send order on both accounts, and it
  sets `expires` (hds-lib default: 30 days).
- **One current request per relationship.** An unanswered request carrying `hds.formSpec` is superseded
  as soon as a later request (event `time`) on the same collectors stream carries one, whether that later
  request is answered, expired or still open: accepting the older one would bring back an older data set and
  grant. Only the latest request carrying `hds.formSpec` can be current. A request without `hds.formSpec`
  neither supersedes nor is superseded; the platform alone governs it. The person's app does not offer to
  answer a superseded request and leaves it unanswered (a refusal would be a write on her behalf); the
  connection's app does not count it as pending (a request of the connection's own whose delivery failed
  never reached the person and does not supersede; one still in flight does). Each request carries a full
  set, so a narrowing followed by a widening ends on the widening.
- The words for the person go in pryv's `message`; the `hds` block carries no text.
- Every field is optional for a reader, which ignores keys it does not know; new keys are added here first.
  `formSpec` is always complete: a later diff form would use another key, never this one.

**Reading (person).** The person's copy of the request carries `from`, then `status` and `responseEventId`
once answered. An expired request is shown as lapsed and cannot be answered (the platform refuses it,
`cmc-scope-request-expired`). On acceptance, once the platform reports the grant applied (`applied: true` or
`status: 'completed'` on her `consent/scope-update-cmc`), the app replaces `hdsFormSpec` on her
`consent/accept-cmc` event of that relationship with `hds.formSpec`. On a refusal, an expiry or a request
without `hds.formSpec`, her copy stays as it is. Item keys inside `formSpec` are checked as for the
invite's snapshot (hds-lib `validateFormSpecItemKeys`: unknown, deprecated, system).

**Reading (connection).** The connection's own copy of the request has no `from` and carries the platform's
`remoteEventId` and `status`. The answer names the person's copy, not the connection's: the delivered
`consent/scope-update-cmc` carries `scopeRequestEventId` = the id of the person's copy, which is the
`remoteEventId` on the connection's request; the connection joins the two on that id. The version a person
holds is the `formSpecHash` of the request carrying `hds.formSpec` whose acceptance is the most recent (by
the `time` of the delivered `consent/scope-update-cmc`), else the fingerprint of the invite's snapshot.

### `consent/scope-update-cmc` with a `content.hds` block *(patient → connection)*: what changed, and why

When a person stops sharing one type of data with a connection, shares it again, or answers the
connection's `consent/scope-request-cmc`, the app writes a `consent/scope-update-cmc`. The platform
applies the permissions and delivers the event's whole content (plus `from`) to the connection
(open-pryv.io `components/cmc/src/handleSystem.ts`, `deliverSystemToPeer`). The permission set alone
does not say what the person decided, or in which words the connection was told, so the app adds an
`hds` block. This is a **convention only**: the mirrored schema is pryv's and is not changed; it
declares no `additionalProperties`, so the extra key validates, and `[ETLM-CMC-4]` keeps it that way.

Self-initiated (the person stops sharing `body-weight`):

```json
{
  "accessId": "<the connection's data-grant access id>",
  "newPermissions": [{ "streamId": "body-temperature", "level": "read" }],
  "hds": {
    "removed": ["body-weight"],
    "message": { "en": "Anna stopped sharing Body weight with you on 26 October 2026.", "fr": "…" }
  }
}
```

Answer to a request (the person declines; `asked` is what the request asked for that was not shared;
the words for the connection go in pryv's own `reason`, see the rules):

```json
{
  "scopeRequestEventId": "<the request event id>",
  "accept": false,
  "reason": { "en": "I prefer not to share my weight.", "fr": "…" },
  "hds": { "asked": ["body-weight"] }
}
```

**Who can write it.** `@pryv/cmc` (3.22.0) `acceptScopeUpdate` and `refuseScopeUpdate` write a fixed
content, `{ scopeRequestEventId, accept }` plus an optional `reason` on a refusal, and take no other field.
An `hds` block can therefore only come from a helper that writes the `consent/scope-update-cmc` event with
`events.create` itself (an hds-lib helper, so every HDS app writes the same content) and then waits for the
outcome as those functions do.

| `hds` field | Type | Meaning |
|---|---|---|
| `removed` | array of streamIds, optional | Self-initiated: the streams this update stops sharing |
| `added` | array of streamIds, optional | Self-initiated: the streams this update shares again |
| `asked` | array of streamIds, optional | On an answer: the streams the request asked for that were not shared when the person answered, so both sides can still say what was decided |
| `message` | object, language code → text, optional | Self-initiated (and an acceptance): the notice for the connection, in every language the writing app has; the same shape as `message` on `consent/scope-request-cmc` |

**Rules.**

- **The permissions are authoritative; `hds` is the explanation.** What is shared is what the platform
  recorded on the trigger (`applied: true`, `newPermissions`). A reader never derives the grant from
  `removed` / `added`; when they disagree with the permissions, the permissions win.
- Every field is optional, and a reader ignores keys it does not know. New keys are added here first.
- Streams are listed by `streamId`; a reader names them from the model (item label for the stream),
  never from a label carried in the event.
- The `hds` block is written by the person's app only. The platform's own keys (`status`, `applied`,
  `responseEventId`, `from`) stay at the top level, as pryv defines them.
- **One text, one place.** On a refusal the person's words go in pryv's `reason` (a language code → text
  object), never also in `hds.message`; `hds.message` carries the notice only where pryv has no field for
  it (a self-initiated update, an acceptance). `hds.asked` is not text: it lists streams, and a reader names
  them from the model, so it never repeats `reason`.
- No field is added for a conversation's documents. A `document-shares` child appears in
  `newPermissions` (and `removed` / `added`) like any stream; the model does not know it, so a reader
  labels it from its `clientData.hdsDocumentShare.direction` (DOCUMENTS.md), never from its name.

**Read-only fallback, time-boxed.** An early hds-webapp prototype wrote `removed`, `added`, `asked` and
`message` at the top level of the content, on events written before 2026-10-26 on the demo platform. No
writer may do so. A reader may accept those keys at the top level for such events, and drops the fallback
at the next minor release of this model: pryv may later define a top-level `message` with another shape.

## Cross-references

- **Plan 45** — design doc, open-question log, full rationale (internal planning docs).
- **Plan 45 spec** — locked TS types, JSON schemas, validator pseudocode, helper API (internal planning docs).
- **`hds-lib-js/ts/appTemplates/CUSTOM-FIELDS-AND-SYSTEM.md`** *(Plan 45 Phase 3.5)* — the runtime side: parent-chain walk, helper APIs (`resolveStreamCustomField`, `streamCustomFieldToVirtualItem`, …), `CollectorRequest`/`CollectorClient` extensions, sandbox-prefix enforcement.
- **Plan 25** *(closed)* — `{app-id}-app/` convention precedent (internal planning docs).
- **`AGENTS.md`** §1 (this repo) — "Items are domain-named, source-agnostic" — the principle that custom fields preserve by living *outside* the canonical item registry.
