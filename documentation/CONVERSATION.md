# Conversation: questions, proposed values and answers between a person and a contact

A contact (a doctor, a reading service such as the HDS Reader, a third party's service) talks with a person through
the standard conversation of a CMC relationship: the chat, the documents she shares, and the structured items this
page defines, questions, proposed values and her answers. This page is the **wire contract**: any counterparty
implements it, and any person's app renders it, without knowing who is on the other side. The person's app
dispatches on `hds.kind` and on `content.kind`, never on the contact's app code.

**Normative** (4.22.0; 4.26.0 adds a document's date and kind, her `note`, and the specimen codes; 4.27.0 the notice
`ready`; 4.33.0 the status `on-hold`; 4.36.0 a dated grid, § A dated grid; 4.39.0 a table read per column; 4.45.0 four
notice codes, § Notice and error codes; 4.47.0 her other names in the match (§ R3), an anchor per date, the notice
`pages-not-read`; 4.49.0 a document dated per page; 4.51.0 a written value's box; 4.60.0 why a document is on hold;
4.66.0 a dated grid's undated values, a row's pre-filled day and a day handed back; 4.69.0 a row's printed day and month,
the boxes whose written date disagrees with her day, the progress of a reading, the error `not-accepted`; 4.70.0 the notice `picture-too-small`; 4.72.0 a printed day and month never pre-fills a day her app would refuse; 4.73.0 the year of a printed day and month, never from today, no `which-row-date` confirmed without her act, one `is-this-yours` per document; 4.75.0 the alert kind `service-state`; 4.76.1 its tightening always said, only its loosening capped; 4.77.0 a value the document marks unsure, status `ask`; 4.78.0 a box's stamp, proposed by a contact; the reason `stamp-differs`; 4.79.0 a yellow stamp proposed as any other, per relationship; 4.82.0 a stamp beside a `not-read`, proposed as seen; 4.87.0 a value handed over, `basis` `handed-over` and `handed-over-corrected`; 4.88.0 rows that overlap on paper; 4.93.0 a box outside the picture, reason `not-visible`). "MUST" and "never" bind writers; readers follow § Writers validate, readers dispatch.

## The principle: the conversation is standard, the content travels by reference

Anything that carries a value, a printed line or an identity is an **event on the person's account**, in a child of
`conversation-items` that only this contact is granted. What travels over CMC, and is therefore stored on both
accounts, is a **pointer**: a `notification/alert-cmc` whose `hds` block carries kinds, event ids, codes and counts
only. This is the `document-shared` pattern of [DOCUMENTS.md](DOCUMENTS.md#sharing-one-document-the-document-shares-root-3370)
applied to the rest of the conversation.

| Need | Mechanism |
|---|---|
| She sends a document or a picture | the existing document share: a `document-shares` child, `document-shared` / `document-unshared` alerts ([DOCUMENTS.md](DOCUMENTS.md#sharing-one-document-the-document-shares-root-3370)) |
| The contact reports the state of its work | alert `task-status` |
| The contact tells her something | alert `notice`: a code her app renders |
| The contact says up front that it is limited, and when it no longer is (4.75.0) | alert `service-state`, about no document (§ What the contact can be asked now) |
| The contact asks a question, with what she needs to answer it | a `question` event on the `received` child + alert `question` |
| The contact proposes values read from a document | `proposed-value` events on the `received` child + one alert `proposed-values` per batch |
| The contact proposes a document's date and kind (4.26.0) | a `proposed-document` event on the `received` child + alert `proposed-values` |
| She answers | her app writes the values she confirmed (or the document's date and kind), then an `answer` event on the `sent` child + alert `answer`; her comment, if she types one, is the answer's `note` |
| Typed text, both ways | `message/chat-cmc` (`features.chat` set at invite); never a value, a name or a date from the contact's side (§ Chat) |

**Her app writes the values.** The contact proposes; once she confirms, her own app writes each value event with her
token. The contact never holds a grant on a clinical stream, and no clinical stream id reaches its account.

## Where it lives: the `conversation-items` root

| | |
|---|---|
| Stream | `conversation-items` ("Conversation items"), a root, **`explicitGrantOnly`** ([GENETICS.md](GENETICS.md#explicitgrantonly)); its children are created by the person's app |
| Item | none, anywhere in the subtree |
| Stream key | `clientData.hdsConversationItems` on each child ([PROVENANCE.md](PROVENANCE.md)) |
| EventType | `message/hds-conversation-v1` (§ below) |
| Alerts | `task-status`, `notice`, `question`, `proposed-values`, `answer`, `service-state` (4.75.0) ([CUSTOM-FIELDS-AND-SYSTEM.md](CUSTOM-FIELDS-AND-SYSTEM.md#a-conversation-notificationalert-cmc-kinds-4220)) |

**Why a marked root.** Proposed values hold what a document prints, and an `is-this-yours` question holds the name
and birth date it prints: a `*` grant (an assistant connected through MCP, a full export) must not read them, and a
grant on another root must not reach them. The person's app creates the root (with its model name) before the first
grant, as for `document-shares`.

**Two children per relationship, created by the person's app** when she accepts a contact that declares the
conversation (its invite), or before the contact's first item:

- `id` = `conv-` + 12 lowercase base36 characters: random, never derived from a name, never reused across
  relationships, even with the same contact. `name` = the id itself (the name must carry nothing).
- `clientData.hdsConversationItems = { relationship: <CMC relationship id>, direction: 'received' | 'sent' }`.

| `direction` | Holds | Contact's level | Written by |
|---|---|---|---|
| `received` | the contact's `question`, `proposed-value` and `proposed-document` events | `contribute` (it writes, and deletes under § Retention) | the contact only |
| `sent` | the person's `answer` events | `read` | the person's app only |

Granted by `consent/scope-update-cmc`, one child at a time, never the root. The contact cannot write an answer: it
holds `read` on `sent`.

**Labels.** Readers never show a child's name. They label it from `direction`, from the viewer's side:

| `direction` | Viewer | en | fr | es |
|---|---|---|---|---|
| `received` | the person | Received in conversations | Reçu dans les conversations | Recibido en las conversaciones |
| `received` | the contact | Items you send | Éléments que vous envoyez | Elementos que usted envía |
| `sent` | the person | Your answers | Vos réponses | Sus respuestas |
| `sent` | the contact | Answers shared with you | Réponses partagées avec vous | Respuestas compartidas con usted |

**When a relationship ends** (full revoke), the person's app deletes both children with `mergeEventsWithParent:
false`. The values she wrote stay: they are hers, on their items. A restore recreates streams but not accesses: her
app deletes a child whose relationship no longer exists.

## The flow, for one document

Before any document, once per relationship, a contact that reads documents may say it is ready (notice `ready`,
4.27.0).

1. She shares a document (`document-shared`, `eventId` = the document's event id). The contact reads the event and its
   attachment by id.
2. The contact posts `task-status` (`received`, then `reading`, `attempt` from 1).
3. It writes its `proposed-value` events (and a `proposed-document` when the document waits for its date or kind),
   then its `question` events, on `received`, each with `about` = the document's event id, and posts one `proposed-values` alert per batch and one `question` alert per question. Then
   `task-status` `awaiting-answers`, with `counts`.
4. Her app reads the events the alerts point at (§ R11), shows them, and she answers. For each value she confirms or
   corrects, her app writes the value event (§ Writing a value), then writes the `answer` on `sent`, listing what it
   wrote in `written`, then posts the `answer` alert.
5. The contact reads the answer, and posts `task-status` `done` once nothing waits.
6. Retention (§ R10) removes what is no longer needed, on both accounts.

A notice may come at any step; `no-result-found`, `several-sampling-dates`, `several-result-columns`,
`grid-not-located`, `picture-too-small` (4.70.0) and `kind-not-read` end the work on a document with no question (§ Notice and error codes).

**`on-hold` (4.33.0): the contact has the document and cannot work on it now, for a reason of its own.** She has nothing
to do. A contact that cannot start or go on posts `on-hold`, instead of `reading` (which says the work has started) or
after it, and only while no question or proposed value of the document waits for her answer: with one open it posts no
status, and the state stays `awaiting-answers`. Going on hold is not an attempt: `on-hold` carries the `attempt` of the
work it holds back, and the status that follows keeps it. It carries no `counts` and no `errorCode`; it may carry a
`holdCode` (4.60.0, § Notice and error codes) saying why it waits. When the reason changes it may post `on-hold` again,
within the limit below; past it the earlier code stays, so a `holdCode` is the reason when it was posted, never a promise. A later `task-status`
supersedes it (R4). A contact does not alternate `on-hold` and `reading` while it retries. It posts `on-hold` again at
least once per 24 h while it lasts (its own copy is deleted within 24 h, R10), and any current status at most twice per
24 h per document. A contact whose schema is older than 4.33.0 cannot write it and posts `received`.

**`progress` (4.69.0): how far a reading has gone.** While it reads, a contact may post `reading` again with `progress`,
`{ step, done?, total? }`: a step code and counts, never what was read (R6). `step` is an open code, whose unit `done`
and `total` count: `grid-found` (a dated grid is located; `total`: the grid rows it will read, every page counted) or
`rows-read` (`done` of `total` rows read so far); a third party's own steps start with `x-<vendor>-`. A step a reader
does not know is shown as the plain `reading`. Each one is a write on both accounts (the contact's own account receives
the copies of every person it reads for), so a contact posts it only on a change of `step` or of `done`, at least 15 s
after its previous status, at most 5 times per `attempt` and at most 10 times per document per 24 h; never one that says
everything was read (`done` equal to `total`: the status that follows says it), never on a read made for her answers
(the state then stays `awaiting-answers`), and never while a question or a proposed value of the document waits for her
answer (an undated value does not, § A dated grid). These statuses are not counted in the twice-per-24-h limit above.
`progress` appears with `reading` only; a later status without it supersedes it (R4), and at equal `time` and `attempt`
a status without `progress` wins.

## `message/hds-conversation-v1`

One event per item, on a child of `conversation-items`. `content.kind` discriminates; each kind is a closed object
(`additionalProperties: false`). Times are Unix seconds (`printed.samplingTime` is a printed time of day, display
only). Every event carries `about` (the document's event id) and
`clientData.related.<document event id>: true`.

| `kind` | Child | Written by | Content |
|---|---|---|---|
| `question` | `received` | the contact | `about`, `code`, `candidateId?`, `options?` (codes), `context?` (`identity?`, `dates?`, `grid?`, `column?`, `anchor?`, `printedDate?` and `mismatches?` (4.69.0)) |
| `proposed-value` | `received` | the contact | `about`, `candidateId`, `replaces?` (the candidateId it replaces), `printed` (`label`, `value` (absent only with reason `not-read`, 4.36.0, or `not-visible`, 4.93.0), `unit?`, `refRange?`, `flag?`, `section?`, `samplingTime?`: the line as printed; `samplingTime` is the time printed over the value's column, normalised to `HH:MM`, display only), `anchor?` (`hdsSourceAnchor`, with `eventId` = `about`), `grid?` (`row`, `column`, 4.36.0: § A dated grid), `mismatch?` (on a `not-read` box, 4.69.0: § A dated grid), `column?` (`index`, 4.39.0: § A table read per column), `proposal?` (`itemKey`, `type`, `content`, `time?`, `clientData?`: the event proposed; `clientData` holds `hdsRefRange`, `hdsFlag`, `hdsInterpretation`, `hdsComparator`, `hdsTimePrecision` and, 4.101.0, `hdsRescaledFrom`: § A value rescaled by its item), `status` (`clear`, `check`, `unmapped`, `unit-missing`, `kept-aside`, `ask` (4.77.0: § A value the document marks unsure)), `reason?`, `requestKey?`, `askOneByOne?`, `specimenImplied?`, `extraction` (`engine`, `engineVersion`, `kbVersion`, `backend`) |
| `proposed-document` (4.26.0) | `received` | the contact | `about`, `candidateId`, `replaces?`, `proposal` (at least one of `documentKind`, a `documentKinds` key, and `time` with `timePrecision`: `day`, `month`, `year`), `anchor?` (where the date is printed), `status` (`clear`, `check`), `extraction?` (§ A document's date and kind) |
| `answer` | `sent` | the person's app | `inReplyTo`, `about`, `action` (`confirm`, `correct`, `not-mine`, `skip`, `choose`, `request-item`, `duplicate`), `candidateIds?`, `option?`, `time?`, `timePrecision?` (`day`, `month`, `year`, `unknown`), `basis?` (`profile-match`, `existing-value`, `not-pending`, `handed-over` and `handed-over-corrected` (4.87.0: § A value handed over)), `written?` (`[{ candidateId, eventId }]`), `applied?` (`time`, `kind`: on a proposed document, 4.26.0), `note?` (plain text, at most 1000 characters, 4.26.0: § Her note) |

`reason` is one of `no-item`, `unit-not-offered`, `no-coded-stream`, `timed-draw`, `implausible-value`,
`ambiguous-label`, `qualitative-result`, `derived-index`, `not-read` (4.36.0, § A dated grid), `marked-unsure` (4.77.0,
with status `ask` only: why she is asked, § A value the document marks unsure), `stamp-differs` (4.78.0, with status `ask`
only: a box whose stamp and writing differ, same section), `not-visible` (4.93.0, with status `unmapped` only: a box of a
dated grid outside the picture, § A dated grid). `requestKey` is the key of the item request for a metric no
item holds yet, so a kept-aside value can be offered again once its item ships. `unmapped` and `kept-aside` are set
when the line is read, never after an answer (`unmapped`: the contact cannot say which metric it is, or, with `not-read`, what is written there, or, with `not-visible` (4.93.0), nothing could be seen there; `kept-aside`: it
can, but no item holds it yet).

There is no job, summary or notice kind on the person's account: the state of the work and the notices are alerts
only (§ Alerts), and a kept-aside line is a `proposed-value` with `status: kept-aside`.

### A document's date and kind: `proposed-document` (4.26.0)

She may add a document without saying when it is from or what it is: her app then writes it as a placeholder, kind
`other`, at the moment she added it, with `clientData.hdsDocumentPending` naming the fields she has not confirmed
([DOCUMENTS.md](DOCUMENTS.md#a-document-waiting-for-its-date-and-kind-4260)). A contact she shares it with proposes
them in the conversation; she confirms in one tap.

- **Only onto a document waiting for it.** A contact writes a `proposed-document`, or asks `which-document-kind` or
  `which-document-date`, only while the document's `hdsDocumentPending` holds at least one field it proposes or asks
  about. A document added before 4.26.0, or by an app that does not write the flag, never gets one, so an older app
  never receives a kind it skips or a question it cannot answer.
- **What is proposed.** `proposal.documentKind` is a `documentKinds` key of the pack, never a Coding: her app copies the class
  and type from the pack, so nothing the contact writes reaches the document but a key and a date. `proposal.time` is
  the document's date as § Which date is a document's date of DOCUMENTS.md decides (for a lab report, `timeBasis:
  service`, the sampling day, the same day the values carry; its report date only as a fallback, with `status: check`),
  at 12:00 UTC at the start of its period with `timePrecision` (PARTIAL-DATES.md); never `unknown`: a contact that
  does not know the date proposes none, or asks `which-document-date`.
- **`status`.** `clear`: read with no doubt; `check`: one field is a fallback. Both need her tap: nothing changes on
  the document before her `confirm` or `correct` (R3).
- **`extraction` is optional.** A person (a doctor) may propose a date and a kind, and no vouching applies (R9): only
  a pack key and a date reach the document, on her tap.
- **One open at a time.** A contact keeps at most one unanswered `proposed-document` per document: it rewrites it in
  place while the proposal is the same candidate, or writes a new one with `replaces` and deletes the stale one at
  once (unlike a replaced proposed value, kept until `done`). Her app treats a `replaces` naming an item that is gone
  as normal.
- **A question fills what the proposal lacks.** `which-document-kind` (options: kind keys) and `which-document-date`
  (`context.dates`) name the `proposed-document` in `candidateId`; her answer supplies the missing field when she
  confirms it (§ Writing a document's date and kind). Neither triggers a re-proposal, and `which-date` stays the sampling
  day of values.
- **The first confirmation wins.** Her app applies a proposed field only while it is pending on the document: a field
  she set herself, or confirmed from another contact's proposal, is never overwritten by a contact.
- **It does not hold up the work.** A contact does not wait for an answer to a `proposed-document`, nor to the two
  document questions, to post `done`, and does not count them in `task-status.counts` (`proposed`, `questions`).
- **Answered** means: an answer whose `inReplyTo` is the `proposed-document` (a `which-document-date` answer that
  names it in `candidateIds` answers its question, not the proposal).
- **It may arrive after `done`.** Her app lists the `received` child on every `proposed-values` alert, whatever the
  task status.

### A dated grid (4.36.0)

A document that bears one box per day (a paper cycle chart: one row per cycle, one column per day). The contact proposes
what it read in a box as ordinary proposed values, and says which boxes it did not read, so that a box with writing never
looks like an empty day.

- **A box, its parts.** Every proposed value of a grid carries `grid`, its box: `row`, the grid's row on its page, from the top, from 1,
  every row of the printed grid counted, the empty ones too (from its lines, never from the rows read), and `column`, the box's
  printed column number (from the grid, never from a model). A contact that is not sure of a box's row and column (a grid it
  cannot find, a page cut above its first row) writes nothing from the document, no value, no `not-read`, no question, and sends
  the notice `grid-not-located` (4.45.0: a contact reads a dated-grid document whole or not at all; `no-result-found` before). A grid cut beside a column, or
  partly outside the picture, is read only when the contact is still sure of every box's row and column: its boxes
  outside the picture are then `not-visible` (4.93.0, below); else it sends `grid-not-located`. A box that holds an observation, a bleeding and a mark is three candidates, one per `itemKey`, with the same `grid` and `anchor`, and its stamp, a fourth (4.78.0), `fertility-cycles-chart-stamp`, with the same `grid` and `anchor`: `printed.value` is the stamp's id; read from the picture, never drawn from the code; `yellow` or `yellow-baby` only where the relationship has them on (4.79.0, § A box's stamp, below). The record of R5 is the attachment, the page, `grid` and the
  `itemKey`. Her app orders, groups and names boxes from `grid`, never from `bbox`. A grid value without `anchor` loses its box on
  her record (`hdsSourceGrid` needs the anchor, 4.51.0): a contact writes `anchor` on every grid value. `printed.label` is the column number too, and
  `printed.value` the part as written ("10KL x2"); a text longer than `value` allows is never cut: the part is `not-read`.
- **`not-read`.** Status `unmapped`, reason `not-read`: the contact sees writing in this box and proposes nothing from it, or not
  from all of it (it cannot read it, or reads nothing of that kind; 4.66.0: a row not dated is no longer a reason, its
  values stay undated, below). It carries `printed.label`, `grid` and
  `anchor` (with `bbox`), no `printed.value`, no `proposal`, no `requestKey`. One per box at most. A box read in part has its
  proposed values and one `not-read` with the same `grid`: her app says part of it was not read. A box with no writing, or
  with only its date or its stamp, is none of them (a box cut by the picture's edge apart, 4.93.0, below). Such a box, and a `not-read` box, may carry a stamp value (4.78.0, § A
  box's stamp).
- **`not-visible` (4.93.0).** Status `unmapped`, reason `not-visible`: a box of a row the contact read lies outside the
  picture, wholly or in part (past its edge, or in the blank around a turned photo), and nothing is seen in the part
  the picture shows, if any. A row the contact read is a row with at least one value or `not-read`: a blank row cut
  at the edge yields no `not-visible`. The picture is her
  attachment as displayed (the frame of `bbox`), never a copy the contact straightened or cropped. It carries
  `printed.label`, `grid` and `anchor` (with `bbox`, clipped to the picture; `anchor` without `bbox` when nothing of the
  box is in it, or when the clipped box has no width or no height), no `printed.value`, no `proposal`, no `requestKey`,
  no `mismatch`, and nothing else (the schema holds it to that). One per box at most, and never with another value of
  the same `grid`: a box cut by the picture's edge with something seen in it, if only a stamp or a written date, is
  never `not-visible`: what is read of it is proposed, and it carries a `not-read` (its other part may bear writing),
  also when only its date or its stamp is seen. Her app shows that day as not visible on the photo, so she can tell
  it from a day she left blank and enter it herself.
  - **What she does with it.** It is never confirmable: never `confirm`, `correct`, `request-item` or `duplicate`; a
    `skip` settles it, as for a `not-read`. A value she types in for that day is an entry of her own, as for a
    `not-read`. It does not hold up the work, and stays after `done` until she answers it, as a `not-read` (R10). It is
    in none of `task-status.counts`, and no day is set from it. The `proposed-values` alert's `count` includes it, so a
    batch of `not-visible` alone still wakes her app.
  - **No value, no box of its row.** A `not-visible` is no value and no box of its row in any rule of this section: not
    the last box of a row (§ A row's pre-filled day), not a box that would fall after today (§ The printed day and
    month, 4.72.0), not one of a row's boxes
    with a value (§ A day handed back, the 10 %), not a box of an overlap (§ Rows that overlap on paper).
  - **One record with the box's `not-read`.** Its record (R5) is the box, the one a `not-read` of that box has, and
    `reason` is part of what its `candidateId` derives from: a re-read that turns a `not-read` into a `not-visible`, or
    the reverse, writes another candidate, which supersedes the earlier one at once (One candidate per record, below);
    one that sees something in the box deletes the `not-visible` as it writes the box's values.
  - **Release order.** A contact writes it only once every app that renders its relationship's conversation ignores or
    renders it as above: HDS's, hds-lib 2.135.0 or later, hds-forms-js 0.96.0 or later, hds-reader-ui 0.28.0 or later
    and hds-feminine-cycle-ui 0.27.0 or later; a third party's app only once it does the same. An app before 4.93.0
    reads the reason as a generic "not saved" (R8), not confirmable; it may `skip` it, or `request-item` it (an app that
    offers it on any `unmapped` value), which the contact reads as a `skip`.
- **A code without its frequency is not a `not-read`** (4.59.1). A Creighton observation proposed without
  `source.annotations.frequency` ([MENSTRUAL-CYCLE.md](MENSTRUAL-CYCLE.md)) has no frequency read in its box: everything
  in the box is proposed, so the contact writes no `not-read` for it, and her app says so on that value (the frequency is
  not on the chart), never that the box was not read.
- **A box's stamp (4.78.0).** A contact that read a stamp-based paper chart (Creighton) may propose the stamp (sticker) it
  saw in a box as one more part of that box: `proposal.itemKey` `fertility-cycles-chart-stamp`, `type`
  `fertility/chart-stamp-v1`, `content` `{ method, stamp }` ([MENSTRUAL-CYCLE.md](MENSTRUAL-CYCLE.md) § Charted stamp),
  `printed.value` the stamp's id, the box's `grid` and `anchor`, dated as the box's other parts. It is the stamp seen on
  the picture, never one drawn from the box's code; `yellow` and `yellow-baby` as any other, in a relationship that has them
  on (4.79.0, below). One per box. Status `check`, never `clear`: never confirmed with the written values; one act may confirm several
  stamps only when each was shown with its box. Or `ask` with reason `stamp-differs` when it and the box's writing differ
  (§ A value the document marks unsure). It may stand alone in its box, or beside a `not-read`: in a box with a
  `not-read`, the stamp is proposed as seen, `check`, also when it differs from the part read (4.82.0; before, such a
  stamp was not proposed). The parts read keep their status, the box keeps its `not-read` for the part not read, and
  nothing in it is asked: a difference with a partial reading is no reason to hold the stamp. Her `confirm` of that
  stamp answers the stamp only: the `not-read` stays open (What she does with it, below). A box asked `marked-unsure` carries none. A contact not sure of a stamp proposes none, and nothing says that a stamp
  was seen and not proposed. `extraction.backend` names what read it, opaque as ever (`pixels`: read from the picture,
  not by a model).
  - **Her app never confirms a stamp it does not show.** A `confirm` or `correct` that covers a stamp comes only from an
    act of hers that showed her that stamp (its colour) and the box's picture (its crop); never from a confirmation that
    names only the written values (a row's or a day's confirm of the codes). `correct` writes the stamp she picks
    (`hdsExtraction.corrected: true`); `skip` sets it aside. A stamp she confirmed is hers: it wins over the drawn one
    (MENSTRUAL-CYCLE.md), also once she changes that day's code; an open stamp of a box whose code she corrected stays open.
  - **Release order.** No contact writes a stamp before every app that renders this conversation, embedding hds-forms-js
    or not, shows it and confirms it only as above. HDS's: hds-lib 2.122.0 or later (it refuses a `confirm` that covers
    a stamp without the caller's `stampsShown`), hds-feminine-cycle-ui 0.23.0 or later (its `sameLayer` fix: a proposed
    stamp alone never turns a day she already has into a differing one), hds-forms-js 0.88.0 or later, and hds-reader-ui
    0.17.0 or later. A third party's app, its own chart check included, only once it does the
    same. Before that, an app would confirm a stamp unseen with a row's codes.
  - **`yellow` and `yellow-baby`, per relationship (4.79.0).** The contact reports the chart as it is: a yellow stamp it
    saw is proposed and confirmed as any other (`check`, or `ask` with `stamp-differs`, which says when a yellow differs; the
    rules above, no wording of its own), and a method's rule never holds a stamp it sees clearly. It proposes them only in
    a relationship where it turned them on: a setting of the contact for that relationship (a reading service may keep it
    per partner), off unless set, not on the wire. Where they are off it proposes neither, as for a stamp it is not sure
    of: nothing says one was seen, and a stamp not proposed for this reason is logged as any stamp not proposed (no colour,
    no code of its own). It turns them on only once every app that renders that relationship's conversation shows and
    confirms a yellow stamp as any other: HDS's, hds-lib 2.123.0 or later, hds-forms-js 0.89.0 or later and hds-reader-ui
    0.18.0 or later; a third party's app only once it does the same. hds-lib 2.122.x shows a yellow stamp, not confirmable
    (she may `skip` it). Her app reads no setting: it shows whatever stamp is proposed. When she corrects a proposed stamp
    (4.79.0), her app offers every stamp of the method, yellow included, whatever her preference (MENSTRUAL-CYCLE.md §
    Charted stamp): the correction is what her chart shows, and a correction to yellow does not change her preference.
- **What she does with it.** `skip`, once she has seen it (a `request-item` from an older app is read as a `skip`). A value she types
  in from it is an entry of her own (no `hdsExtraction`, no engine `sourceKey`); it is not a `correct`, since nothing was proposed.
  It does not hold up the work, and stays after `done` like a kept-aside line, until she answers it (R10). A `skip` her app
  sends without `basis`, where R3 allows it, answers it the same way (4.73.2).
- **`counts.notRead`**: the proposed values with reason `not-read` (4.77.0: and each `ask` without `proposal`), in neither `proposed` nor `keptAside`; a `not-visible` is in none of them (4.93.0). `counts` are those of the
  reading: `proposed` counts the values read, dated or not, a stamp included (4.78.0) (an undated value counts in `proposed`, never in `notRead`;
  `proposed` does not change when a row is dated, the records are the same). Her app counts the items.
- **Nothing is confirmed without its day (4.66.0; "nothing is proposed without its day" before).** The contact asks the
  day, `which-row-date`, one question per row, with `context.grid` and `context.anchor` naming one box of the row: its
  first box with a written date, else its first with writing; the `bbox` covers the written date. She answers the day of
  that box, with its year, from her own document. The contact may propose a row's values before that answer: such a value
  carries `grid`, `anchor` and `proposal`, **without `proposal.time`** (and without `hdsTimePrecision`); it is *undated*.
  Her app shows it as waiting for its row's day: it is not confirmable, not correctable (no `correct`, no value typed
  over it), not compared with a value she already has (§ A value she already has), and her app offers no answer on it
  (an answer on it would be lost when the row is dated: other `candidateId`s). An undated value never holds up the work,
  its row's question does; at `done` the contact deletes it though it has no answer (R10). After her `confirm` of the
  row's question the contact derives the days from the columns (her app never computes a value's day) and proposes the
  row again, each value with `proposal.time` (12:00 UTC) and `hdsTimePrecision: day`, while the state is
  `awaiting-answers`, with their `proposed-values` alert and no new `task-status`; it deletes the row's undated
  candidates (one candidate per record). A record never has an undated and a dated candidate at once. A contact that
  proposes nothing before the answer (before 4.66.0) stays conformant. An app before 4.66.0 shows an undated value as
  not confirmable (§ Writing a value, since 4.36.0), may offer `skip` on it (lost when the row is dated), and shows a
  handed-back question as a new one.
- **A row's pre-filled day (4.66.0).** Rows of a chart are consecutive cycles, so her app may pre-fill a row's question
  with the day that follows the row above; a pre-filled day is never an answer: she saves it, or changes it. From 4.66.0
  every app computes it the same way: the day of row n's asked box = her day for row n − 1's asked box + (the last
  column of row n − 1 − row n − 1's asked column) + 1 + (row n's asked column − 1). It is offered only when all hold:
  rows n − 1 and n are on the same attachment and page, and their `grid.row` values differ by one (a printed row with no
  question between them breaks it); row n − 1's question has a `confirm` that counts (not voided, R3); the last box of
  row n − 1 (the highest `grid.column` among its proposed values, whatever their state, a `not-visible` apart, 4.93.0) has a part that was read, not a
  `not-read` alone (an `ask` is a part that was read, 4.77.0: its place is not in doubt; so is a stamp, 4.78.0); and row n's last box (when row n has no proposed value, its asked box) would not fall after today,
  her device's day. A question that was handed back (below) is never pre-filled with the day that was not kept. The
  first asked row of the first page is pre-filled only from a first day her app was given (the day of column 1, hers or
  her monitor's): that day + (its asked column − 1). The first row of any other page is never pre-filled. A known
  limit: days at the end of a row with no value proposed (only a date, or a stamp the contact does not propose) are not
  counted, so the day is then early. The same holds when row n − 1 has `not-visible` boxes after its last value (4.93.0): row
  n's pre-filled day may be early. Every row with a value is asked, also one whose cycle continues from the row above.
- **The printed day and month (4.69.0; 4.72.0: never a day her app would refuse; 4.73.0: the year never from today).** When the asked box has a written date the
  contact read, the question carries it in `context.printedDate`, `{ dayOfMonth, month }` (1 to 31, 1 to 12), never a year: a
  chart prints none, and the contact infers none. Absent (never `null`) when the box has no written date, or the contact could
  not read it whole, or does not trust it. Her app may pre-fill the day from it, the year being hers, and every app computes
  the year the same way: the first date with that day and month on or after the day that gives the year. Since 4.73.0 that
  day is the day of the asked box of the nearest row before it that has a day, on the same attachment, the rows taken in
  order (page, then `grid.row`), whichever its page: her day when that row's question has a `confirm` that counts, else the
  day her app pre-fills for that row in the same pass (from its own printed day and month, or the day that follows the row
  above, § A row's pre-filled day, unchanged: only after a row with her `confirm` that counts, or from the first day), the
  rows computed from the first to the last. A row with no day (no `confirm` that counts and nothing pre-filled,
  a row set aside, a row with no question) is passed over. When no row before it has a day, the day that gives the year is
  the first day her app was given for the chart (the day of column 1, hers or her monitor's, as above), on the attachment
  of the first asked row only; on another attachment, or when it was given none, nothing is pre-filled from the printed
  day and month. Today never gives the year: before 4.73.0 a row with no kept
  row above took the latest such date not after today, which gave a chart from an earlier year this year's dates. A
  pre-filled day that gives the year dates nothing and is no answer; when she saves another day for its row, the rows after
  it are computed again. A known limit: the pages are taken in the attachment's order; a sheet scanned out of the chart's
  order may get the year after its own, which she corrects. Nothing is
  pre-filled from it when: that day does not exist in the year found (a 29.02, or a misread 31.02); or, since 4.72.0, when
  with that day a box of the row, its asked box or one with a proposed value, would fall after today; or the row would not start after the
  last box of the nearest row above that has her day, or not end before the first box of the nearest row below that has her
  day (same attachment and page); or the date found is more than 100 days after the day she gave for the row above's asked
  box, since 4.73.0 after the day that gives the year, whichever it is (a row is one cycle: a date that far, the next year's for a written date that precedes the row above's, is a date
  misread or miswritten, or rows that do not follow each other, never a year to guess); or, since 4.73.0, the row would not
  start after the last box of the row that gives the year (its asked box when it has no proposed value), whichever its
  page; this drop has no object when the first day gives the year. Her app then tries no other year, and
  does not pre-fill the day that follows the row above in its place: the question stays asked, and she gives the day from her
  document. Nor, after a drop, does it take the year from a row further up. A pre-filled day is never an answer: she saves it, or changes it
  (R3: her app never sends it by itself). Where the asked box has a `printedDate`, the day
  it gives, or none, replaces the day that follows the row above; a disagreement between them is hers to settle, on her
  document. On a handed-back question, the printed day and month may be pre-filled, never the day that was not kept.
- **A written date that disagrees (4.69.0).** When her day gives a box a day whose day and month are not the box's written
  date, the contact says which box, what was read and the day given, in the item she sees next: on a kept row, the box's
  `not-read` carries `mismatch`, `{ printedDate: { dayOfMonth, month }, day }` (`day`: the day her answer gives the box,
  `YYYY-MM-DD`); on a row whose day is handed back (below), the rewritten question carries `context.mismatches`, a list of
  such entries, each with the box's `column`. A box that would fall after today, or a row handed back because two rows
  overlap, carries none: an absent `context.mismatches` on a handed-back question says nothing of why. `mismatch` is part
  of what a `not-read` box's `candidateId` derives from (R5): a box whose `mismatch` appears, changes or goes is another
  candidate, which replaces the box's earlier one at once (one candidate per record, below). `context.mismatches` speaks of
  the `confirm` the rewrite voided: her app shows it only while no answer on the question is later than the question's
  `modified`, and the contact never rewrites the question to clear it. Her app shows both with the box's crop; it never
  computes them. An app before 4.69.0 ignores both (R8).
- **Never a date for the whole document.** On a document with a `which-row-date`, the contact asks no `which-date`, and writes no
  value with `proposal.time` before her `confirm` of its row; her app takes a value's day from `proposal.time` only (§ Writing a value). A document's
  own date never dates a value.
- **A row set aside** (she answered `skip`): its values stay undated, and the contact no longer waits for that question;
  `done` waits for every other. While the question exists, a later `confirm` counts as a first answer: the contact
  proposes the row with its days. At `done` the question is deleted, answered or skipped, and so are the undated values
  (R10); after that she shares the document again. A `skip` her app sends without `basis` on the row's question, where
  R3 allows it, sets the row aside the same way (4.73.2). It is on the question only: an undated value still gets no
  answer (above).
- **A day handed back (4.66.0).** A `confirm` the contact cannot keep (boxes of the row whose written date contradicts
  it or that fall after today: more than one, or more than 10 % of the row's boxes with a value; two rows that run
  backwards, or that overlap where the paper does not back it (below)): the contact rewrites the row's question in place, with the same content (4.69.0: but for
  `context.mismatches`, set to the boxes whose written date disagrees with that day, or left out when none does), so her answer is void
  (R3: the question was modified after the answer) and the question waits again; the row's values stay, or go back to,
  undated (the same `candidateId`s as before its day). The contact rewrites only after reading her latest answer on the
  question; every earlier answer on it is void too, a `skip` and a kept `confirm` included; it checks that the question's
  `modified` is later than that answer's `created`. Never on a row with a written value: its question is not
  rewritten. Her app tells a handed-back question from one never answered by her latest `confirm` on it, now void, and
  may say which day was not kept. One box of a kept row whose own day is in doubt (its written date, or after today)
  stays `not-read` (4.69.0: with `mismatch` when its written date disagrees). Before 4.66.0 the contact wrote such a row's boxes as `not-read`; a reader meeting that shape (an
  answered question, the row's boxes all `not-read`, no value dated) shows the day as not kept.
- **Rows that overlap on paper (4.88.0).** A row may run on past the first days of the next dated row below. The
  contact keeps both rows when all hold: the row below starts later (the day of its column 1) and its last box with a
  value is on no earlier a day than the row above's; each row has at least three boxes with a value whose written day
  and month are the day her answer gives them, each backed by another box of the row by position, their days crossing a
  ten or a month, and no box with a value on either row has a written date that disagrees with her day; and the row
  above has such a box on or after the day of the row below's first box with a value. A shared day then has a box on
  each row, each its own record and candidate (R5), proposed on its row's day; she confirms each, and her app writes
  each as a value of its own (§ A value she already has: a value written from this document never makes another of
  its values a duplicate). A row with a written value is judged the same way, and only when her latest answer on it
  gives its written values the days they were written with; its question is never rewritten: when that answer does
  not, or the paper does not back the overlap, the other row's day is handed back.
  Before sending, her app still refuses a day after today, and a row that does not start after the nearest dated row
  above starts, or whose nearest dated row below does not start after it starts (HDS's: hds-lib 2.130.0 or later); it
  no longer refuses an overlap of a neighbour's last or first days, which the contact judges. A pre-filled day never
  overlaps a neighbour (4.72.0, unchanged). An app before 4.88.0 that refuses any overlap stays conformant: she cannot
  send such a day.
- **She changes the day.** Until a value of the row is in a `written`, a later `confirm` replaces the earlier: the contact
  proposes the row again (other days, so other `candidateId`s) and deletes the row's earlier candidates that are not
  written; a new day it cannot keep returns the row to undated (above). Once one is written, a later answer changes
  nothing; her app shows each value's own day, never the question's answer. After `done` and a new share, a row that
  has a written value is asked again; the contact proposes its other boxes only if her day is the day the written
  values carry, else it hands the day back.
- **One candidate per record.** Before writing a candidate, the contact deletes the candidates of the same record under another
  `candidateId` that are not written, answered or not, and writes none for a record that has a `written` entry.

### A value the document marks unsure (4.77.0)

The document itself says that what is written is unsure: on a chart, the writer put a "?" in the box. The contact read
something, and does not propose it as a value to confirm; it asks her about that one item. Since 4.78.0 the same `ask`
also carries a box whose stamp and writing differ (`stamp-differs`, below): the rules of this section hold for both
reasons, unless one is named.

- **`ask`.** Status `ask`, reason `marked-unsure` (the writer marked it unsure; the doubt is the document's, not the
  contact's). The contact vouches for nothing; she is asked about that one item. `marked-unsure` is on an `ask` only, and an
  `ask` carries a `reason` always.
- **`stamp-differs` (4.78.0).** On a dated grid, the stamp the contact saw in a box (§ A dated grid, A box's stamp) and the
  box's writing differ (a mucus code with a green stamp, a dry code with a red one): the contact proposes neither alone.
  A `yellow` or `yellow-baby` stamp (4.79.0) differs from the writing only where any stamp that is not red would (a
  bleeding code), never because the code would draw another stamp: a yellow is given on the instructor's instruction,
  whatever the code.
  Every part of the box, the stamp included, is an `ask` with reason `stamp-differs` and its `proposal` (never the shape
  without `proposal`); `printed.value` as for a `check` (the part as written; the stamp's id for the stamp). Her app shows
  her both, the stamp and the writing, beside the crop; she confirms both, corrects one, or skips: a `confirm` names every
  open part of the box; after a `correct` of one part, the others stay asked. `stamp-differs` is on an `ask` only, and
  only in a box that holds a stamp part. A box marked unsure stays `marked-unsure` (its rules, above and below,
  unchanged), with no stamp; a box with a `not-read` is never asked `stamp-differs`: in a box with a `not-read`, a stamp
  that differs from the part read is proposed as seen, `check` (4.82.0, § A dated grid, A box's stamp).
- **What it carries.** `printed.value`, as written, the mark included ("10WL ?"; with `stamp-differs`, as above); a text
  longer than `value` allows is never cut: the box is `not-read`. On a dated grid, `grid` and `anchor` with its `bbox`, as every value of the grid. It MAY carry
  `proposal`, the reading without the mark, when the contact has one single reading; none when it has not (its readings
  disagree). No `requestKey`. `askOneByOne` is implied on an `ask`, and ignored when written.
- **A box is asked whole.** Every part of a box with an `ask` is an `ask`, with one reason (the mark, or the difference, is the box's): a box is never part
  `ask` and part `check` or `clear`, and has no `not-read` beside an `ask`. An `ask` without `proposal` is alone in its
  box: one per box, never beside an `ask` that carries one. A box whose own place or reading is in doubt for
  another reason (crossed out, overwritten, its date in doubt) stays `not-read`, a "?" in it or not.
- **Never in a batch, never answered by her app.** Her app never answers an `ask` by itself (no `duplicate` with `basis`,
  § R3), and never with another item: a `confirm` that covers an `ask` names candidates of one box only (the same
  attachment, page and `grid`); outside a grid, exactly one. Her app shows the item beside its crop (`anchor`).
- **With a `proposal`:** she may `confirm` it (her app writes the value as for any confirmed value; the mark is not
  written: once confirmed, the value is hers), `correct` it, or `skip` it. It waits for her answer as a `check` does, so the
  document stays `awaiting-answers` until she answers or skips it.
- **Without a `proposal`:** no `confirm`, no `correct`. What she types in from it is an entry of her own (no
  `hdsExtraction`, no engine `sourceKey`), then a `skip`, as for a `not-read` box (§ A dated grid). It does not hold up the
  work.
- **Otherwise as any proposed value:** its dating (an `ask` of a row with no day yet is undated, shown and not answered,
  § A dated grid), one candidate per record, `replaces`, R3, R5 and R10 (a skipped or written `ask` is deleted at `done`).
- **`counts`:** an `ask` with a `proposal` counts in `proposed`, one without in `notRead`. The alert schema is unchanged.
- **An app that does not implement this section** never offers `confirm` or `correct` on an `ask`, nor includes it in a
  row's, a day's or a batch's confirm: an app before 4.77.0 shows it as not confirmable (R8: an unknown `status`). It may
  `skip` it, which settles it (as an app before 4.66.0 may skip an undated value).
- **Release order.** No contact writes `ask` before the apps that render it are released: HDS's (hds-forms-js 0.87.0 or
  later, and the hds-reader-ui release that follows it), and a third party's app that embeds hds-forms-js below 0.87.0
  only once it has moved to 0.87.0 or later. `stamp-differs` (4.78.0) comes with a stamp, so it waits for the apps that
  show stamps (§ A dated grid, A box's stamp: hds-forms-js 0.88.0 or later): an app between 0.87.0 and 0.88.0 would ask
  the box as marked unsure.

### A table read per column (4.39.0)

A picture of a cumulative report (one result column per sampling day) that the contact reads column by column. A model can
misread a column's date the same way twice, and nothing on the page tells it; so on a picture the person dates each column.

- **One question per column, `which-column-date`,** with `context.column` (`index`: the result column, from the left, from 1, the
  empty ones counted) and `context.anchor` with its `bbox`: the box of everything printed above that column, its heading. A
  column the contact has no heading box for is not asked, and not proposed. The question carries no date, and a date a model
  read is never offered without its box (`context.dates` is copied from a text layer, or with its anchor): she reads the day
  from the heading. She answers the day, with
  its year: `confirm` (+ `time` at 12:00 UTC, `timePrecision: day`), or `skip`. Two columns may have the same day.
- **Nothing of the column is proposed before her answer, and her day must be the day read.** Her answer and the model's reading
  are two readings of one heading. When her day is the day the contact read, it proposes the column's values, each with
  `column`, `proposal.time` = that day and `hdsTimePrecision: day`, each with its own status (`clear` allowed), while the state
  is `awaiting-answers`, with their `proposed-values` alert and no new `task-status`. When it is not, the column is not dated.
  `counts.proposed` counts the values read that are proposed once their column is dated.
- **Never a date for the whole document.** On a document with a `which-column-date`, the contact asks no `which-date`, and writes
  no value to confirm without `proposal.time`; her app takes a value's day from `proposal.time` only (§ Writing a value).
- **A column not dated** (she answered `skip`, or her day is not the day read): the contact proposes none of its values, sends
  the notice `columns-not-read` once for the document, and no longer waits for that question; `done` waits for every other.
  While the question exists, a later `confirm` counts as a first answer. At `done` the question is deleted, answered or skipped
  (R10). A `skip` her app sends without `basis` on the column's question, where R3 allows it, counts as a `skip` she
  answered (4.73.2).
- **She changes the day.** Until a value of the column is in a `written`, a later `confirm` replaces the earlier: the contact
  deletes the column's earlier candidates that are not written and proposes it again if the new day is the day read. Once one is
  written, a later answer changes nothing.
- **One candidate per record.** The record of R5 is the attachment, the page, `column.index`, the printed line (`section` and
  `label`) and the `itemKey`; before writing a candidate, the contact deletes the candidates of the same record under another
  `candidateId` that are not written, and writes none for a record that has a `written` entry.
- A report with a text layer is read per column from its text, with each column's printed day, and is never asked this.

### A document dated per page (4.49.0)

A document whose pages may be from different days (several reports scanned together, a picture per page) that the
contact reads page by page. A page with no day the contact holds certain is dated by the person, page by page.

- **One question per page, `which-page-date`,** for each page that holds result lines and has no day the contact holds
  certain, with `context.anchor` naming the page (`attachmentId`, `page`; `bbox` = the page's top band when the contact
  has it, else her app shows the whole page). The question carries no date: no date a model read, and no other page's
  date, is shown or offered. She gives the day, with its year: `confirm` (+ `time` at 12:00 UTC, `timePrecision: day`),
  or `skip`. A full day only; her app refuses a day later than today. Two pages may have the same day; each page is
  answered on its own. Her app answers `which-page-date` before any contact asks it (release order: hds-lib, forms and
  the webapp, then the engine).
- **Nothing of the page is proposed before her answer.** Then the contact proposes the page's values, each with `anchor`
  on that page, `proposal.time` = her day and `hdsTimePrecision: day`, while the state is `awaiting-answers`, with their
  `proposed-values` alert and no new `task-status`. Her answer dates the values anchored on that page only.
  `counts.proposed` counts the values read that are proposed once their page is dated; `counts.questions` counts each
  `which-page-date`.
- **Never a date for the whole document.** On a document with a `which-page-date`, the contact asks no `which-date`. A
  page whose day the contact holds certain (printed on it in its text layer, or a page it holds to continue such a page)
  has its values proposed with that day in `proposal.time`; any other page that holds result lines is asked. Her app
  takes a value's day from `proposal.time` only (§ Writing a value).
- **A page not dated** (she answered `skip`): the contact proposes none of its values, sends the notice `pages-not-read`
  once for the document, and no longer waits for that question; `done` waits for every other. While the question exists, a
  later `confirm` counts as a first answer. At `done` the question is deleted, answered or skipped (R10). A `skip` her app
  sends without `basis` on the page's question, where R3 allows it, counts as a `skip` she answered (4.73.2).
- **She changes the day.** Until a value of the page is in a `written`, a later `confirm` replaces the earlier: the contact
  deletes the page's candidates that are not written and proposes them again with the new day. Once one is written, a
  later answer changes nothing.
- **One candidate per record.** The record of R5 is the attachment, the page, the printed line (`section` and `label`)
  and the `itemKey`, never the day; before writing a candidate, the contact deletes the candidates of the same record
  under another `candidateId` that are not written, and writes none for a record that has a `written` entry.
- Never on a dated grid or a table read per column. `not-mine` stays the whole document's, on `is-this-yours` only.

### A value rescaled by its item (4.101.0)

A report prints a value in a unit the item does not offer, and the item's `number.rescale` lists that unit
([BLOOD-CHEMISTRY.md § Units](BLOOD-CHEMISTRY.md#units): total cholesterol printed `1,85 g/L`, an item in mg/dL and
mmol/L that lists `g/L` → mg/dL × 100). The contact proposes the value rescaled and says what was printed:

- **What it carries.** `proposal.type` is the entry's `to`; `proposal.content` is the printed figure with its decimal
  point moved by the entry's k (factor 10^k), on the digits, never a float product; `proposal.clientData.hdsRescaledFrom`
  is `{ value, unit }`, the figure as printed (dot decimal) and the UCUM code of the unit as printed (`ng/L` stays
  `ng/L` on an entry from `pg/mL`; only the spelling is UCUM's: `µg` is `ug`) ([PROVENANCE.md](PROVENANCE.md#clientdatahdsrescaledfrom--the-printed-value-and-unit-of-a-rescaled-value-41010)).
  `hdsRefRange` limits are shifted the same way, `text` as printed; with `hdsComparator`, `content` is the shifted
  limit. `printed` stays the line as read (`value: "1,85"`, `unit: "g/L"`).
- **Plausibility.** The contact checks the shifted value against the item's `number.plausible` envelope for
  `proposal.type`, where one exists. A value outside it is not proposed: it goes out with `reason: implausible-value`
  and no `proposal`, as any implausible reading.
- **Only from the item's list.** A unit the item offers is stored as printed, with no key; a unit neither offered nor
  listed stays `unit-not-offered` (or goes to `lab-result/coded-v1`). The list is the item's, never a unit's.
- **Her app checks it** before it shows or writes the value (R9): the key is confirmable only when an entry of the
  item's list has a `from` that reads as `unit` and a `to` equal to `proposal.type`, and `content` is `value` so
  shifted. She sees the value as stored and "printed 1.85 g/L" beside it.
- **Her `correct` is typed in the printed unit** ("1.85 g/L", as on her document): her app applies the same entry to
  her figure, writes the value on the stored scale with `hdsRescaledFrom` rewritten to her figure and
  `hdsExtraction.corrected: true`; the answer is a `correct` as any other. A correction to another unit or item drops
  the key (`null`, PROVENANCE.md, stale key).
- **A value handed over** (§ A value handed over): a professional's app that hands a rescaled value over as proposed
  (`handed-over`) puts `hdsRescaledFrom` on the `add` beside `hdsExtraction`, and her app copies it when she applies it
  ([CORRECTIONS.md § A value a contact checked](CORRECTIONS.md#a-value-a-contact-checked-provenance-on-an-add-4640));
  one handed over corrected (`handed-over-corrected`) carries no key.
- **An app on 4.101.0 or later that does not implement this section** shows such a proposal as not confirmable, and
  may `skip` it. An app before 4.101.0 does not know the key at all (R8, the row of `hdsRescaledFrom`): it ignores it,
  so the release order below is what protects it.
- **Release order.** No contact writes `hdsRescaledFrom` before the apps that read it are released: first the cores'
  pack (4.101.0), then hds-lib, hds-forms-js and hds-webapp (and a third party's app that embeds hds-forms-js only once
  it has moved to that release), and only then the engine. An app before 4.101.0 would otherwise ignore the key, confirm
  the value by R8 and R9 and write it rescaled with no trace of what was printed (its § Writing a value copies a fixed
  list of keys). On the hand-over path, the professional's hand-over app puts the key on an `add` only once her apps
  apply it (CORRECTIONS.md, release order).

### Question codes

Bare codes are HDS's, listed here. A third party's own codes start with `x-<vendor>-`. In this version a code carries
no text, so an `x-` code is shown, not answerable: the fields that would let a third party label its own question
and options (`text`, `optionLabels`) are reserved for a later minor release. An unknown bare code (a newer model) is
shown, not answerable.

| `code` | `candidateId` | `options` | `context` | Allowed answers |
|---|---|---|---|---|
| `which-specimen` | MUST | MUST: specimen codes | none | `choose` (+ `option`), `skip` |
| `which-unit` | MUST | MUST: UCUM codes | none | `choose` (+ `option`), `skip` |
| `which-analyte` | MUST | MUST: item keys | none | `choose` (+ `option`), `skip` |
| `is-fasting` | MUST | MUST: exactly `yes`, `no` | none | `choose` (+ `option`), `skip` |
| `which-date` | MAY (absent: the whole document) | none | `dates?` | `confirm` (+ `timePrecision`, `time` unless `unknown`), `skip` |
| `is-this-yours` | none | none | `identity?`, `anchor?` | `confirm` (+ `basis?`), `not-mine`, `skip` |
| `which-document-kind` (4.26.0) | MUST: a `proposed-document` | MUST: 2 to 8 `documentKinds` keys | none | `choose` (+ `option`), `skip` |
| `which-document-date` (4.26.0) | MUST: a `proposed-document` | none | `dates?` | `confirm` (+ `timePrecision`, `time` unless `unknown`), `skip` |
| `which-row-date` (4.36.0) | none | none | MUST: `grid` and `anchor`; MAY: `printedDate`, and `mismatches` once handed back (4.69.0); nothing else | `confirm` (+ `time`, `timePrecision: day`), `skip` |
| `which-column-date` (4.39.0) | none | none | MUST: `column` and `anchor`, only | `confirm` (+ `time`, `timePrecision: day`), `skip` |
| `which-page-date` (4.49.0) | none | none | MUST: `anchor`, only | `confirm` (+ `time`, `timePrecision: day`), `skip` |

- `context.identity` appears on `is-this-yours` only, `context.anchor` on `is-this-yours`, `which-row-date`, `which-column-date`
  and `which-page-date` (4.49.0) only, `context.grid`, `context.printedDate` and `context.mismatches` on `which-row-date` only
  (4.36.0, 4.69.0), `context.column` on `which-column-date` only (4.39.0), `context.dates` on
  `which-date` and `which-document-date` only. The
  anchor of `is-this-yours` points at where the identity block is printed, for her app's anchored view of her own copy of the document;
  a date points at where it is printed with its own `context.dates[].anchor` (4.47.0).
- **A date not copied from a text layer** (read by a model, on a picture) carries `anchor`, with its `bbox` and
  `eventId` = `about` (4.47.0): her app shows it with the crop of her own copy, so she checks the date against the page
  before she picks it. A date without one is not offered: the contact leaves it out of `context.dates`. A date copied
  from a text layer may carry one. An app that does not know `dates[].anchor` shows the date as before (R8).
- `which-date` is asked only when no sampling date is certain and at least one proposed value waits for a date.
- **`is-this-yours` is answered by her app on a match.** The contact holds no profile of hers, so it cannot tell a
  match: a contact that reads values typically asks `is-this-yours` for each document it reads; her app answers it without a tap when the printed identity matches her
  profile or one of her other names (§ R3, `basis: profile-match`), so she is asked only on doubt (no match, or no
  identity printed). On a picture, the contact reads no name (§ R7): the question carries the identity block's box in
  `context.anchor` and no `identity`, and she answers it by tap.
- **One `is-this-yours` per document (4.73.0).** While one exists on `received` for the document, answered or not, the
  contact writes no other: on a re-read or a restart it keeps the one that is there (an unanswered one may be rewritten
  in place, only when its content differs; an answered one is never updated, R3). It asks again only once that one is gone (R10: with `identity`,
  deleted on `not-mine`, on `document-unshared` and at `done`). One without `identity` stays, with her answer, and is not
  asked again. A reader is unchanged: it still requires a `confirm` on every `is-this-yours` it finds (R3), as a contact
  before 4.73.0 may have written two.
- A picked `day` from `context.dates` becomes `time` at 12:00 UTC with `timePrecision: day`
  ([PARTIAL-DATES.md](PARTIAL-DATES.md)).
- **An answer to a question writes no value.** The contact answers a `choose` on `which-specimen`, `which-unit` or
  `which-analyte` (and on `is-fasting` when fasting changes the item) with a new `proposed-value`, a new
  `candidateId` carrying `replaces` = the candidate the question was about, which she confirms like any other. Once a
  replacement exists, the replaced proposed value is shown as not confirmable. An answer to `which-date` or
  `is-this-yours` settles that question only. One to `which-row-date` writes nothing: the contact then proposes the row's values with their days (4.66.0: or hands the day back, § A dated grid); one to `which-column-date`, the column's; one to `which-page-date`, that page's. An answer to `which-document-kind` or `which-document-date` writes
  nothing either: it supplies a field of its `proposed-document`, written when she confirms that one.

### Specimen codes

The options of `which-specimen`, registered here (4.26.0). Her app labels them; an unknown option is not selectable
(R8). They name the specimen of the item's stream (BLOOD-CHEMISTRY.md: specimen is part of the item key), never a
printed text.

| Code | en | fr | es |
|---|---|---|---|
| `serum-plasma` | Serum or plasma | Sérum ou plasma | Suero o plasma |
| `whole-blood` | Whole blood | Sang total | Sangre total |
| `citrated-plasma` | Citrated plasma (coagulation) | Plasma citraté (coagulation) | Plasma citratado (coagulación) |
| `rbc` | Red blood cells | Globules rouges | Glóbulos rojos |
| `urine` | Urine | Urine | Orina |
| `urine-24h` | 24-hour urine | Urines de 24 heures | Orina de 24 horas |
| `semen` | Semen | Sperme | Semen |
| `csf` | Cerebrospinal fluid | Liquide céphalorachidien | Líquido cefalorraquídeo |
| `stool` | Stool | Selles | Heces |
| `saliva` | Saliva | Salive | Saliva |

### Answers, by what they answer

| The answer is to | `action` | With |
|---|---|---|
| a proposed value | `confirm`, `correct`, `skip`, `request-item` (a kept-aside or unmapped one, never `not-read` or `not-visible`), `duplicate`; a `not-visible` (4.93.0): `skip` only | `candidateIds`; `written` with `confirm` and `correct`; `basis: existing-value` only on an automatic `duplicate` (§ R3); `basis: handed-over` or `handed-over-corrected` only on a `skip` of values handed over (4.87.0, § A value handed over) |
| an `ask` (4.77.0) | `confirm` and `correct` (with a `proposal` only), `skip`; never `request-item`, never an automatic `duplicate` | as for a proposed value; a `confirm` covers the candidates of its box only (§ A value the document marks unsure) |
| a box's stamp (4.78.0) | as a proposed value (or an `ask`, with `stamp-differs`); `confirm` and `correct` only from an act that showed her the stamp and the box's crop | as a proposed value; never in a confirm that names only written values (§ A dated grid, A box's stamp); with `stamp-differs`, a `confirm` names every open part of the box; after a `correct` of one part, the others stay asked |
| a `which-specimen`, `which-unit`, `which-analyte` or `is-fasting` question | `choose` | `option`, one of the question's `options`; `candidateIds` naming the question's `candidateId` |
| a `which-date` question | `confirm` | `timePrecision`, and `time` unless `timePrecision` is `unknown`; `candidateIds` naming the question's `candidateId` when it has one |
| an `is-this-yours` question | `confirm` or `not-mine` | `basis: profile-match` only on an automatic `confirm` (§ R3) |
| a `proposed-document` | `confirm`, `correct`, `skip` | `candidateIds` naming it; `applied` (the fields her app wrote, `time`, `kind`) with `confirm` and `correct`, never `written`; `basis: not-pending` only on an automatic `skip`, when none of its fields is still pending on the document (§ Writing a document's date and kind) |
| a `which-document-kind` question | `choose` | `option`, one of the question's kind keys; `candidateIds` naming its `proposed-document` |
| a `which-document-date` question | `confirm` | as for `which-date`; `candidateIds` naming its `proposed-document` |
| a `which-row-date` question | `confirm` | `time` (12:00 UTC of the day of the question's box) and `timePrecision: day` |
| a `which-column-date` question (4.39.0) | `confirm` | `time` (12:00 UTC of the day printed above the question's column) and `timePrecision: day` |
| a `which-page-date` question (4.49.0) | `confirm` | `time` (12:00 UTC of the day she gives for the question's page) and `timePrecision: day` |

Any question, proposed value or proposed document may be answered with `skip`, which settles nothing. `not-mine` is
always about the whole document and answers `is-this-yours` only. An answer whose `action` is not in this table for
what it answers is ignored: never a confirmation, never a `not-mine`.

### Her note (4.26.0)

She may comment on what she answers by typing: her app puts the text in the answer's `note`, on any action. A comment
alone is a `skip` with a `note`, `inReplyTo` the item she comments on, and has every effect of a `skip`: the item is
set aside, may leave nothing waiting, and is deleted at `done` (R10). Her app says so before sending it; a later
`confirm` still counts while the item exists.

- **Plain text, at most 1000 characters,** hers. It never changes the action's meaning: a `note` that says "yes" on a
  `skip` is still a `skip`, and no app or contact reads a decision from it.
- **On `sent` only.** It travels in no alert (R6), and the contact never echoes it, in an item, an alert or a chat
  message. A contact that does not read notes says so once per document, with the notice `note-not-read`.
- **Removed after `done`.** Her app removes `note` from an answer (an `events.update` of the answer, writing nothing
  else) once a `task-status` `done` of the contact for the document is later than the answer, whatever status follows that
  `done` (the document shared again, then read or on hold); when the contact's latest `task-status` is `done` and not later
  than the answer (a proposed document answered after the work), or on `not-mine` and on `document-unshared`, 24 h after
  the answer, so the contact may read it first (R10). An answer written while the work is in progress again waits for the
  next `done`. A `task-status` `error` still the contact's latest status 24 h after it was sent (the alert's `time`) ends
  the work for her notes, as a `done` does: each answer's own 24 h then applies, and a later status supersedes the error
  (R4). So a contact still retrying posts a status within 24 h of its error, or her notes are removed for good. Answers
  are ordered by `created`:
  an answer's `modified` never matters (R3, R4). The removal assumes the platform keeps no event history; where it
  does, the note stays in it.
- Her app shows that the contact reads it, as for the chat (§ Chat).

**Which answer settles a proposed value.** A `written` entry (from a `confirm` or `correct`) settles it for good.
Otherwise the latest answer that counts decides. A `duplicate`, automatic or tapped, may therefore be followed by a
`confirm` or `correct` that adds the value anyway; that is the only case of a second answer settling a candidate (R5:
an answer counts once per `candidateId` until a `written` entry ends it).

**`correct`.** Her app writes the value as she corrected it (on any type and item the pack allows, § R9) with
`hdsExtraction.corrected: true`. The answer carries exactly one `candidateIds` entry and its `written` entry: the
contact learns that its reading was changed, never to what. Corrections stay on her account. On a rescaled value
(4.101.0) she types in the printed unit, and her app shifts her figure through the item's entry (§ A value rescaled by
its item).

### A value handed over (4.87.0)

A professional may check a person's document on a copy on its own account, where the professional is the person of the
conversation, and hand each value it checked to the person the document is about, as a `correction/entry-v1` `add` on
its `corr-` child of her account ([CORRECTIONS.md § A value a contact checked](CORRECTIONS.md#a-value-a-contact-checked-provenance-on-an-add-4640)).
Nothing is written on the professional's account, so its app answers each value sent with `skip`, and says why with
`basis`:

- **`handed-over`:** sent as proposed: the proposal's item, type and content, and its day (the proposal's, or the one
  answered for it: a value without `proposal.time` takes its day from an answer and is still `handed-over`).
- **`handed-over-corrected`:** sent as the professional corrected it (another value, item or unit), or typed for a box
  the contact did not read (no proposal).
- **A rescaled value (4.101.0)** sent as proposed carries the proposal's `hdsRescaledFrom` on its `add`, beside
  `hdsExtraction`; one sent corrected carries none (§ A value rescaled by its item).

- **Written by the hand-over, once its `add`s are on her child** (written, or found there already from an earlier run),
  naming only the values sent. A hand-over that sends both kinds writes two answers, one per `basis`. What the check
  leaves open takes a `skip` without `basis` (§ R3).
- **An `ask` is named only when handed over under the rules of an `ask`** (the asks of its one box; a box asked
  `stamp-differs` whole; a stamp only if shown).
- **A plain `skip` stays valid.** A writer before 4.87.0, or one whose loaded pack does not list these values, answers
  the values it handed over with a `skip` without `basis`; that answer is conformant and reads as skipped, not known
  whether handed over.
- **Read as any `skip`:** the value is skipped, nothing waits for it, and the contact deletes it at `done`
  (R10). It writes nothing and confirms nothing on the professional's account.
- **Which skip says it:** among the `skip` answers that count for a value, the latest one carrying a hand-over `basis`
  says whether and how it was handed over. A later `skip` without `basis` (an end-of-check sweep, an older device) does
  not take it back.
- **What the contact learns:** that the professional's app says it sent the value to the person, as read or changed,
  never what was sent or to whom; it cannot read her account to check it. A contact may count the two apart (a reading
  kept as proposed, a reading corrected). On a candidate that is a `not-read` box or an `ask` without `proposal`,
  `handed-over-corrected` means typed, not a reading corrected: a contact counting corrections leaves those out. Her own
  app, on her own documents, never sends either.

### What a writer MUST include

The schema cannot express conditions between fields, so writers check them before writing:

| When | The event MUST |
|---|---|
| any `answer` to a proposed value or a proposed document, or to a question with a `candidateId` | carry `candidateIds`, naming the answered item or the question's candidate |
| `answer` with `action: choose` | carry `option`, one of the question's `options` |
| `answer` with `confirm` or `correct` on a proposed value | carry `written`, one entry per candidate whose value her app wrote; `correct` covers exactly one candidate |
| `answer` with `confirm` or `correct` on a proposed document | carry exactly one `candidateIds` entry and `applied`, the fields her app wrote; no `written` |
| `answer` with any other action, or to a question | carry no `written` and no `applied` |
| `answer` to a `which-date` or `which-document-date` question | carry `timePrecision`; `time` unless `timePrecision` is `unknown`, and then no `time` |
| `answer` with `basis: profile-match` | be a `confirm` on an `is-this-yours` question (§ R3) |
| `answer` with `basis: existing-value` | be a `duplicate` on proposed values, each one already in her record (§ R3, § A value she already has) |
| `answer` with `basis: not-pending` | be a `skip` on one proposed document none of whose proposed fields is pending on the document (4.26.0) |
| `answer` with `basis: handed-over` or `handed-over-corrected` (4.87.0) | be a `skip` on proposed values of a professional's copy, written by the hand-over that sent each of them to the person as a correction `add` (§ A value handed over): `handed-over` when every one was sent as proposed, `handed-over-corrected` when every one was sent as the professional corrected or typed it; never on a question or a proposed document |
| `question` | follow its row of § Question codes (`candidateId`, `options`, `context`) |
| `question` or `answer` with a `candidateId` | name a `proposed-value` (or, for the two document codes and an answer to a proposed document, a `proposed-document`) of the same document on the same relationship's `received` child |
| `question` with `context.identity` | be `is-this-yours`; with `context.anchor`, be `is-this-yours`, `which-row-date`, `which-column-date` or `which-page-date`; with `context.dates`, be `which-date` or `which-document-date` |
| `question` with `context.dates` (4.47.0) | list a date not copied from the document's text layer only with its `anchor`, and that anchor's `bbox`; leave a date with no box out; such a date carries no `label` (its `role` says what it is, the crop shows the printed label) and a `text` holding only the date as read |
| `question` `is-this-yours` (4.47.0) | carry `context.identity` only when copied verbatim from the document's text layer; otherwise none, and `context.anchor` with its `bbox` (the identity block) when the contact located it |
| `question` `which-row-date` (4.36.0) | carry `context.grid`, and `context.anchor` with its `bbox`; be the only one of its document for that attachment, page and `grid.row`; be on a document with no `which-date` question |
| `question` `which-column-date` (4.39.0) | carry `context.column`, and `context.anchor` with its `bbox`; be the only one of its document for that attachment, page and `column.index`; be on a document with no `which-date` question |
| `question` `which-page-date` (4.49.0) | carry `context.anchor` with `attachmentId` and `page`, and no other context; be the only one of its document for that attachment and page; be on a document with no `which-date`, `which-row-date` or `which-column-date` question |
| `proposed-value` on a document with a `which-page-date` question (4.49.0) | carry `anchor` (`attachmentId`, `page`), never `grid` or `column`; when it has a `proposal`, `proposal.time` at 12:00 UTC with `hdsTimePrecision: day`; on an asked page, be written only after her `confirm`, with her day |
| `proposed-value` on a document with a `which-row-date` question, `not-read` and `not-visible` (4.93.0) apart | carry `grid` and `anchor`; `proposal.time` (12:00 UTC, `hdsTimePrecision: day`) only once the question of its attachment, page and `grid.row` has her `confirm` that counts, and then the day of the answer the row was dated with (her latest `confirm` that counts; once a value of the row is in a `written`, the day those values carry) plus the value's `grid.column` minus the question's; otherwise no `proposal.time` and no `hdsTimePrecision` (an undated value, 4.66.0) |
| `question` `which-row-date` rewritten in place (4.66.0) | keep its content unchanged but for `context.mismatches` (4.69.0), and be rewritten only to hand back a `confirm` the contact cannot keep (§ A dated grid) |
| `question` `which-row-date` with `context.printedDate` (4.69.0) | carry the day and month written in the box of `context.grid`, as read, both; no year |
| `context.mismatches` (4.69.0), `mismatch` (4.69.0) | be on a `which-row-date` handed back, or on a `not-read` box of a row her day dated, respectively; each entry names a box of that row whose written date (`printedDate`) is not the day and month of `day`, the day the `confirm` it speaks of gives it; at most one entry per `column`; a `not-read` box with `mismatch` has a `candidateId` derived from it too (R5) |
| `task-status` with `progress` (4.69.0) | have `status: reading`; `grid-found` carries `total`, `rows-read` carries `done` and `total`, `done` below `total` |
| `service-state` (4.75.0) | `available`: none of `reason`, `what`, `scope`, `until`; `what` and `until` with `limited` only; `until` later than the time it is posted; `reason` never `busy`, `paused` with `paused` only, `daily-limit` and `monthly-limit` with `limited` only; a `version` higher than every one it posted in the relationship |
| `proposed-value` on a document with a `which-column-date` question | carry `column`, never `grid`; when it has a `proposal`, `proposal.time` at 12:00 UTC with `hdsTimePrecision: day` |
| `answer` to a `which-row-date`, `which-column-date` or `which-page-date` question with `confirm` | carry `time` at 12:00 UTC and `timePrecision: day` |
| `proposed-value` with reason `not-read` (4.36.0) | have `status: unmapped`, carry `grid` and `anchor` with its `bbox`, and no `printed.value`, `proposal` or `requestKey` |
| `proposed-value` with `status: ask` (4.77.0) | carry `reason: marked-unsure` (or `stamp-differs`, 4.78.0) and `printed.value` as written, the mark included; on a dated grid, `grid` and `anchor` with its `bbox`; no `requestKey`; `proposal` only when the contact has one single reading; every part of its box `ask`, with the same reason, and no `not-read` in that box; without `proposal`, be the only item of its box |
| `proposed-value` with reason `marked-unsure` (4.77.0) | have `status: ask` |
| `proposed-value` with reason `stamp-differs` (4.78.0) | have `status: ask`, `grid`, `anchor` with its `bbox`, and `proposal`; be in a box that holds one `fertility-cycles-chart-stamp` part, every part of it `ask` with reason `stamp-differs` |
| `proposed-value` with `proposal.itemKey` `fertility-cycles-chart-stamp` (4.78.0) | be on a dated grid, with `grid` and `anchor` with its `bbox`; carry `printed.value` = `proposal.content.stamp`, a stamp seen on the picture, never drawn from the code; `yellow` or `yellow-baby` only in a relationship where the contact turned them on (4.79.0); have `status: check`, or `ask` with reason `stamp-differs`; be the only stamp part of its box; never be in a box asked `marked-unsure`; in a box with a `not-read`, have `status: check`, whether or not it agrees with the part read (4.82.0) |
| `proposed-value` with `proposal.itemKey` `fertility-sexual-activity` on a dated grid (4.86.0, the Creighton intercourse mark) | carry `printed.value` = the chart's mark as written (`I`); have `proposal.content` `unspecified` (a bare mark states no protection), `status: check`, never `ask`; be one part of its box, with the same `grid` and `anchor` as the box's other parts; at most one such part a box, never the only part of its box (an engine rule: hds-lib's writer does not check it) |
| `answer` with `confirm` or `correct` covering an `ask` (4.77.0) | answer an `ask` with a `proposal`; name candidates of that one box only (same attachment, page and `grid`), outside a grid exactly one; carry no `basis` |
| `proposed-value` with reason `not-visible` (4.93.0) | have `status: unmapped`, carry `grid` and `anchor` (its `bbox` clipped to the picture, or none), `printed.label` only, and none of `printed.value`, `proposal`, `requestKey`, `mismatch`, `column`, `askOneByOne`, `specimenImplied`, `replaces`; be the only item of its box (same attachment, page and `grid`) |
| `proposed-value` with any other reason, or none | carry `printed.value` |
| `proposed-value` or `proposed-document` with `replaces` | name an item of the same kind and the same document on the same child, not written (no `written` entry, no answer with `applied`); for a proposed value, one the person answered a question about |
| `proposed-value` or `proposed-document` with `anchor`, `question` with `context.anchor` (from 4.25.0) or a `context.dates[].anchor` (4.47.0) | carry `anchor.eventId` = `about` (PROVENANCE.md, a self-contained anchor) |
| `proposed-document` | carry a `proposal.documentKind` that is a `documentKinds` key of the pack, not deprecated; `proposal.time` at 12:00 UTC at the start of its period; be the only unanswered one of its contact for the document; be written only while the document's `hdsDocumentPending` holds at least one proposed field |
| `which-document-kind`, `which-document-date` question | be asked only while the document's `hdsDocumentPending` holds `kind`, `time` respectively |
| `answer` with `note` | carry nothing of the note anywhere else (an alert, another field) |
| `proposed-value` with `status: kept-aside`, `unmapped` or `ask` | carry `reason` |
| `proposal` with `time` | carry `clientData.hdsTimePrecision`; `unknown` only on a re-proposal after she answered `which-date` with `unknown` |
| `proposal` with `clientData.hdsRescaledFrom` (4.101.0) | name an entry of the item's `number.rescale` whose `from` reads as `unit` (`unit` the UCUM code of the unit as printed), with `type` its `to`; carry `content`, `hdsRefRange` limits and a comparator limit shifted by its k on the printed digits, `text` as printed; carry a `content` inside the item's `number.plausible` for `type` when it has one (otherwise no `proposal`, `reason: implausible-value`); be written only after the release order of § A value rescaled by its item |

## Alerts

Six `notification/alert-cmc` kinds, defined in
[CUSTOM-FIELDS-AND-SYSTEM.md](CUSTOM-FIELDS-AND-SYSTEM.md#a-conversation-notificationalert-cmc-kinds-4220) with their
fixed titles and bodies. Their `hds` block is published as a JSON Schema,
`json-schemas/hds-conversation-alert.json` (source `src/schemas/conversationAlert.js`, draft-04 and draft-07): the
cores do not validate `hds`, so every writer validates against it.

| `hds.kind` | Direction | `hds` fields |
|---|---|---|
| `task-status` | contact → person | `about`, `status` (`received`, `reading`, `on-hold` (4.33.0), `awaiting-answers`, `done`, `error`), `attempt` (from 1, a label), `counts?` (`proposed`, `questions`, `keptAside`, `dropped`, `notRead` (4.36.0)), `errorCode?` (with `error`, MUST), `holdCode?` (with `on-hold` only, 4.60.0), `progress?` (`step`, `done?`, `total?`: with `reading` only, 4.69.0, § The flow) |
| `notice` | contact → person | `code`, `about?` (a document event id) |
| `question` | contact → person | `eventId` (the question event), `about` |
| `proposed-values` | contact → person | `about`, `count` (from 1): a wake-up, her app lists the `received` child by `about` and never trusts `count`; also sent for a `proposed-document` (4.26.0), counted in `count`, and for a `not-visible` box (4.93.0), counted in `count` too (the fixed words are not rendered, R12) |
| `answer` | person → contact | `eventId` (the answer event), `inReplyTo`, `about` |
| `service-state` (4.75.0) | contact → person | `state` (`available`, `limited`, `paused`), `version`, `reason?` (a `holdCode`), `what?` (`chart`, `picture`), `scope?` (`person`, `relationship`, `system`), `until?`: about no document, § What the contact can be asked now |

### What the contact can be asked now: `service-state` (4.75.0)

A contact whose reading is limited may say so **before** she shares anything, so that her app does not offer what would
only wait, and say when it no longer is. It is about the relationship, never about a document, and it replaces no
`task-status`: a document that waits has its own `on-hold`, and goes on by itself. It is optional, and never an order: the
contact enforces its limits itself, whatever her app offers.

- **`state`.** `limited`: what `what` names would wait if she shared it now. `paused`: the contact's reading is paused, for a
  reason of its own. `available`: neither holds. A contact says `available` only when it knows it, never from silence, and
  only to a relationship it told `limited` or `paused`. Close to a limit is not `limited`: a contact never says "soon", and a
  limit that ends close to it is a lift like any other. A contact that does not know (its provider is out) says nothing.
- **`what`**, with `limited` only: `picture`, a page with no text layer (a scan, a photo), charts included; `chart`, a dated
  grid alone (a contact reads one whole or not at all, so one may wait while a single page is read). Absent: `picture`.
  A document with a text layer is never named: her app offers it in every state.
- **`reason`**, with `limited` and `paused` only: a `holdCode` (§ Notice and error codes), never `busy` (a service that is
  briefly out is not a limit). Absent: not said.
- **`scope`**, with `limited` and `paused` only: whose limit. `person`: her account's. `relationship`: this relationship's.
  `system`: everyone's, as a state only. Her app may word it ("the service", "your month"); it never changes what is offered. A
  contact may leave it out; one that serves few people leaves `system` out (it would hint at the others' use).
- **`until`**, with `limited` only, Unix seconds: the limit does not lift by itself before it (the next day, the next calendar
  month, UTC). Her app shows it as a day at most, never as a promise for a document that waits.
- **`version`**: each `service-state` a contact posts in a relationship, a repeat included, carries a higher one than every
  earlier one, across its restarts (its clock in milliseconds, or the previous version + 1 when that is larger). Her app keeps the received `service-state` with the highest `version`, whatever
  the alerts' order and `time`, and never compares it with any other source's.
- **Never a number.** No count, limit, share or remaining amount, hers or anyone's, and no "soon" (R6).

**How long it is trusted.** `available`: 10 minutes after the alert's `time`. `limited`: until `until`, else 25 h. `paused`:
25 h. Past it her app knows nothing: it offers everything, and claims nothing. An `on-hold` with a `holdCode`, about a
document of the relationship, whose alert `time` is later than that of the `service-state` with the highest `version`, counts
on its own, as before 4.75.0. An earlier one says nothing more of what she may ask, also once that state is no longer trusted;
it stays that document's status (R4).

**Who is told, and how often.** A contact tells only a relationship that has a document waiting, or a document shared or the
relationship accepted in the last 30 days; the others learn it when they share. It tells the lift only to those it told; a
lift at or after the `until` it gave needs no alert: her app already knows. **A tightening is always said; every other
change is capped** (4.76.1). A tightening, posted whenever it holds and never capped: a `limited` or `paused` where her
app holds none (it was told nothing, told `available`, or what it was told is no longer trusted, § How long it is
trusted); one that withholds more than the one told (`limited` with `what` `chart` to one that names `picture`, or to
`paused`); and a lasting state with no `until`, posted again 24 h to 25 h after its post, unchanged. Every other change
counts as a loosening: a lift, a state that withholds less (`picture` or `paused` to `limited` with `chart` alone), or one
that withholds as much with another `state`, `reason`, `scope` or `until`, a later `until` included (her app drops the
limit at the `until` it was told, and a limit that still holds then is a tightening again). At most 2 loosenings per
relationship in any 24 h (sliding), and one that is not a lift only as the first of the two, so that a lift is always
left. The same state, still trusted, is not posted again, the repeat of one with no `until` apart. When the 2 are spent the contact posts no loosening: her app
keeps the state it was told (the safe side) until it is no longer trusted, or until the lift, posted once fewer than 2
loosenings fall in the last 24 h. A contact that cannot post (an older schema) says nothing: the document's `on-hold` says
it.

**Rendering.** Not a line of the conversation, not a notification (R12), not counted as unread: her app uses it where it would
offer an action that asks the contact, withdraws that action, and says why in its place, with the words it has for the
`holdCode`. An app that does not know the kind skips it and behaves as before (R8). Only in the relationship it was posted
in: on a professional's account that holds the relationship, it is that professional's state, and says nothing of a person.

### Notice and error codes

Codes, never text. As for question codes, bare codes are HDS's and a third party's own start with `x-<vendor>-`; an
unknown code is shown with a generic text.

| `notice.code` | `about` | Meaning |
|---|---|---|
| `no-result-found` | the document | The contact read the document and recognised no result line: nothing is proposed, no question is asked, the work ends `done` with zero counts. Not "not a lab report": a scan in which no line was recognised has none either. A read that failed is the error `reading-failed`, not this notice. A picture too small to read is `picture-too-small` (4.70.0), not this notice. |
| `several-sampling-dates` | the document | The document prints its results for several sampling days, one value column per day (a cumulative report), and the contact proposes no value from it: it does not tell which value was taken which day. Nothing is proposed, no question is asked, the work ends `done` with zero counts. Sent instead of `no-result-found`, never both for one read. A contact that reads each column under its own day sends neither. Not `which-date`, which asks for the one day all the waiting values share. The notice names no date (R6). Before 4.45.0 also sent for `several-result-columns`. |
| `several-result-columns` | the document | The document prints its results in several value columns, and the contact tells fewer than two sampling days apart (two samples of one day with no time or sample number that differs, or columns with no heading), so it proposes no value from them (4.45.0). Nothing is proposed, no question is asked, the work ends `done` with zero counts. Sent instead of `no-result-found` and `several-sampling-dates`: one of the three per read, `several-sampling-dates` when two days or more are told apart. On a document with a `which-column-date` question, or read per column, `columns-not-read` is sent instead, also when no column is proposed. The notice names no date and no time (R6). |
| `columns-not-read` | the document | A table read column by column on a picture (4.39.0): at least one result column is not proposed (she skipped its `which-column-date`, her day is not the day read, or the contact could not read that column on its own). The other columns' values stand. Once per document. The notice names no date and no column (R6). |
| `pages-not-read` | the document | A document read page by page (4.47.0): at least one page of the document was not read (the contact could not read it, or could not date it, or she skipped its `which-page-date`, 4.49.0), and its values are not proposed. The other pages' values stand. Also sent when no page's value is proposed; `no-result-found` is then not sent. Once per document. It does not end the work. The notice names no page and no date (R6). `columns-not-read` stays for the columns of a table read per column. |
| `lines-may-be-missing` | the document | Values read from a picture (4.45.0), a dated grid apart: the contact has evidence that the page prints more result lines than it read (proposed, kept aside and dropped lines alike), so a line may be missing from what is proposed. The proposed values stand, each with its own status; she compares them with her document. Sent once per document, with or after its first `proposed-values` alert; never on a read that writes no proposed value. A dated grid says this box by box with `not-read`, never with this notice. The notice names no line and no count (R6). |
| `grid-not-located` | the document | The document is, or may be, a dated grid (a paper cycle chart), and the contact cannot locate its grid with certainty (cut above its first row, cut beside a column or partly hidden so that a box's row or column is in doubt, folded, or its kind in doubt), so it reads nothing of the document (4.45.0; `no-result-found` before). A grid partly outside the picture whose every box's row and column the contact is still sure of is read, its boxes outside the picture `not-visible` (4.93.0, § A dated grid); this notice is for a grid it cannot place. Nothing is proposed, no question is asked, the work ends `done` with zero counts. Sent instead of `no-result-found`. Not a picture that is whole and too small (`picture-too-small`, 4.70.0). Her app's text never says the document is a chart; when it is one, a clearer picture of the whole grid, shared again, may be read. |
| `picture-too-small` | the document | A picture of the document (a photo, or a page with no text layer) has fewer pixels than the contact needs, and the contact read nothing of the document for that reason (4.70.0; `no-result-found` or `grid-not-located` before): nothing is proposed, no question is asked, the work ends `done` with zero counts. A contact may still read a small picture; it then never sends this notice. Only when nothing of the document is read: when other pages are read, the small page is one `pages-not-read` speaks of, and this notice is not sent. Not sent for a picture the contact read and found nothing in. The floor is the contact's own. The same document shared again is too small again; a larger picture (the original photo, not a reduced copy), added as a document and shared, may be read. Sent instead of `no-result-found` and `grid-not-located`, never with them. Not an `error`: the file was fetched and opened (`reading-failed` is a read that failed). The notice names no size and never says what the document is (R6). Her app renders it before any contact sends it (release order: hds-lib and the webapp, then the engine). |
| `kind-not-read` | the document | The contact recognises the kind of the document and does not read that kind (4.45.0): nothing is proposed, no question is asked, the work ends `done` with zero counts. The kind is what the document is, not its file type (`no-attachment`). It may still propose the document's kind (§ A document's date and kind). It promises nothing about when or whether it will. Not `on-hold` (the contact reads that kind and cannot work now), not `no-result-found` (it read the document and found no result line). A contact that does not read dated grids sends this or `no-result-found`, never `grid-not-located`. The notice names no kind (R6). |
| `typed-text-not-read` | none | The contact does not read typed text (§ Chat). At most one per relationship per 24 h. |
| `note-not-read` | the document | The contact does not read her notes (§ Her note, 4.26.0). At most one per document. The notice names no text of the note (R6). |
| `ready` | none | The contact is ready to read the documents she shares in this conversation (4.27.0). Sent once per relationship, right after the contact receives her accept (a contact that starts sending it later sends it once to each relationship it already has). Optional: a contact that does not read documents does not send it. To know it sent one, the contact keeps a marker per relationship: the relationship id and the fact, nothing else, deleted when the relationship ends (R10). |

**A notice speaks of one read.** A notice about a document is about the read it was sent in: her app shows it only when
it is not earlier than the contact's latest `task-status` `received` about that document (4.45.0). A document shared again
and read again keeps none of the earlier read's notices.

**Rendering `ready`.** Her app shows it at its place in time (the first message of a new relationship), as a fixed
text with the contact's name ([APP-DESCRIPTION.md](APP-DESCRIPTION.md) § The rule), for example en "{name} can read
your documents: share one in this conversation", fr « {name} peut lire vos documents : partagez-en un dans cette
conversation ». When the app holding the relationship is `vouched`, it adds the app's `description` as that rule gives
it (the catalogue entry's, else the vouched manifest's), in her language, else `en`. An `unvouched` manifest's
description is never shown here. Like every notice, it carries no text of the contact's (R6, R12); her app shows only
the first `ready` of a relationship. An app that does not know the code shows the generic notice text (R8).

| `task-status.errorCode` | Meaning |
|---|---|
| `no-attachment` | The shared document has no attachment, or none of a type the contact reads. Not retried. |
| `write-failed` | The contact could not write its items on the person's account. |
| `reading-failed` | The document has an attachment of a type the contact reads, but fetching or reading it failed. The contact retries on its own: a later `task-status` (another `attempt`) supersedes the error (R4), and the person has nothing to do. The error stands once the contact stops retrying. A contact still retrying posts a status within 24 h of the error: past that, the error is final for her notes (§ Her note). |
| `not-accepted` | The contact does not accept this document: it is one the contact is set never to read (4.69.0). Nothing of it is read, nothing is proposed. Not retried. A share of it again is checked again: while the contact still does not accept it, it posts `error` / `not-accepted` again (no `received`, no `reading`), at most twice per 24 h per document. It says neither which rule nor why (R6). Not `no-attachment` (the file is there, of a type it reads), not the notice `kind-not-read` (a kind of document it recognises and does not read). A contact before 4.69.0 sends `no-attachment` instead. |

A share of the document again after an `error` starts its work again (4.69.0): the contact reads it anew, its attempts
counted from 1, whatever the error, `not-accepted` apart (above).

| `task-status.holdCode` (4.60.0, with `on-hold` only) | Meaning |
|---|---|
| `daily-limit` | A reading limit of the contact is reached (hers, or everyone's), one that resets at least once per 24 h. The contact tries again on its own after the reset, and may post `daily-limit` again; it promises no day and no hour. She has nothing to do. |
| `monthly-limit` | A monthly reading allowance of her account is reached, one that resets with the calendar month (4.67.0). The contact tries again on its own after the reset, and may post `monthly-limit` again; it promises no hour. She has nothing to do in the conversation. |
| `busy` | The contact's reading service is busy or briefly unavailable. It retries on its own; it promises no time. |
| `paused` | The contact's reading is paused, for a reason of its own; it promises no time. |

A `holdCode` names no service, provider, limit value, count or reset time (R6). Absent: the reason is not said, as before
4.60.0. (A `service-state` may say a reset time, `until`, 4.75.0.) A reader ignores it on any other status. A document that waits for several reasons (pages held for different ones)
gives the longest: `paused`, then `monthly-limit`, then `daily-limit`, then `busy`. A document that needs more reading than a whole limit allows
is never `daily-limit` or `monthly-limit`.

## Rules

**R1. Everything points at its document.** Every `message/hds-conversation-v1` event carries `about` and
`clientData.related.<about>: true`; every event id in content (`inReplyTo`, `written[].eventId`) is mirrored in
`clientData.related` ([PROVENANCE.md](PROVENANCE.md#clientdatarelatedeventid--a-link-to-another-event)).

**R2. The child decides who wrote it.** A `question`, `proposed-value` or `proposed-document` counts only on the
relationship's `received` child; an `answer` counts only on its `sent` child. A reader ignores any other kind found on a child, and any item of
this type outside the relationship's two children.

**R3. Nothing is written before an answer, and an answer binds to what was shown.**
- Her app writes a value only for a proposed value she answered with `confirm` or `correct`, and only once every
  `is-this-yours` question of the document has a `confirm` answer (when one was asked) and the value has a date (its
  `proposal.time`, or her answer to `which-date`). `not-mine` writes nothing from the document.
- **A proposed document** changes nothing on the document before her `confirm` or `correct`, and only its fields still
  pending (§ Writing a document's date and kind). It needs no `is-this-yours` (it is about her document, not about
  her), and is refused once the document is `not-mine`.
- A proposed value, a proposed document or a question that has an answer is never updated (R5 says when a re-read
  writes a new one). One exception (4.66.0): a `which-row-date` whose `confirm` the contact cannot keep is rewritten in
  place, unchanged but for `context.mismatches` (4.69.0), to void that answer (§ A dated grid, a day handed back).
- An answer covers `inReplyTo`, each of its `candidateIds`, and the question's `candidateId`. It is void when any event
  it covers was modified after the answer was created (that event's `modified` is later than the answer's
  `created`). Just before writing, her app re-reads what an answer covers and does not write if one changed since it
  was shown.
- A batch answer's `inReplyTo` is the first proposed value of the batch; its `candidateIds` lists every one, that one
  included.
- **`basis: profile-match`** (an answer her app gave without a tap): only with `confirm` on `is-this-yours`, and only
  when all hold after normalisation (case, accents, hyphens, commas and spaces, order of given and family name): the
  full given name and the full family name both equal her profile's, or those of one of her other names (4.47.0, below)
  (an initial or a missing given name never matches), and `context.identity.birthDay` is present and equal to her
  profile's birth date. A profile without a birth date is never matched. At most one `profile-match` answer per
  document; the card says "matched to your profile" and offers `not-mine` until the work is `done`; the latest
  `is-this-yours` answer wins. A `not-mine` after values were written: her app deletes them, from the `written` entries
  of the document's answers; it is hers only, never a delegate's (4.63.0, § A delegate in the conversation). An
  unknown `basis` is never a confirmation.
  - **Her other names (4.47.0).** Each `other-name` event of hers (`contact/other-name-v1`, on the `other-names` root,
    [PROFILE.md](PROFILE.md#other-names-4460)) gives one more pair to compare, normalised the same way: its `given`, else
    her profile's given name, with its `family`, else her profile's family name. A part that is empty after
    normalisation never matches. An other name whose `use` is `nickname`, or a `use` her app does not know, never
    matches; one without `use` does. The birth date condition is unchanged. The contact never reads her other names
    (the match needs no grant on that root; once the production `*` accesses are masked for it, PROFILE.md § Other
    names, no grant on `profile` or `*` reaches it either) and never learns which name matched: the answer is the same
    `confirm` with `basis: profile-match`.
  - **"Remember this name".** After her own `confirm` (a tap, no `basis`) on an `is-this-yours` whose printed name
    matched none of her names, her app may offer to save that name as an other name, for her to accept or change.
    Never automatically, and nothing of it reaches the contact.
- **`basis: existing-value`** (also without a tap): only with `duplicate`, on proposed values her app would offer to
  confirm (an open candidate, a confirmable `status`, `clear` or `check`, never `ask` (4.77.0), a proposal R9 accepts from a vouched engine), each already in
  her record (§ A value she already has), and only while no `is-this-yours` of the document is open or answered
  `not-mine`. Her app answers it for any contact's proposed values, never for one contact only. Each comparison run
  writes one answer: `inReplyTo` the first matched candidate, `candidateIds` every matched one (as a batch answer
  above). It writes nothing.
  - **What the contact learns.** That she already holds a value equal to each of those candidates, never which event
    or its value. This is a disclosure about her record to a contact she shares the document with, hence the
    restriction to confirmable proposals of a vouched engine. (From 4.26.0 her app links the matched event to the
    document with `hdsPrintedIn`, on that event, which the document's readers do not see: § Writing a value.)
  - **What she sees.** Her app shows these values as already in her record, from the answer's `candidateIds` (her
    answers stay on `sent`), and offers to add each one anyway while its proposed value exists, that is until the
    work is `done`: a later `confirm` or `correct` writes it (§ Answers, which answer settles a proposed value).
  - **The contact** treats it as any `duplicate`: the value is settled, and deleted at `done` (R10). With every value
    of a document matched, nothing waits and the work may end at once.
- **`basis: not-pending`** (4.26.0, also without a tap): only with `skip` on a proposed document none of whose
  proposed fields is still pending on the document (she set them, or confirmed another contact's). It writes nothing
  and tells the contact nothing it cannot read on the shared document; the contact deletes the proposal (R10).
- **No day without her act (4.73.0).** The three `basis` values `profile-match`, `existing-value` and `not-pending` are the only answers her app gives by itself, a
  `skip` without `basis` apart (4.73.1, below). It sends a `confirm` on a `which-row-date` only after she saved that day
  for that row, shown to her with the row's box: never by itself, whatever gave the day (the printed day and month, the
  day that follows the row above, a first day it was given, a monitor, the day its written values carry), and never
  again by itself when the rules later give another day than the one she saved (it may offer the new day). One act of
  hers may save several rows, each shown to her with its day and its box. No `basis` exists for it.
  - **A `skip` without `basis` (4.73.1, a clarification: no wire change).** It is not one of the three and carries no
    `basis`: it confirms nothing, writes nothing, says nothing of her record, and has every effect of a `skip` she taps
    (§ Answers, by what they answer). Her app may send it for several open items on one act of hers (a "Done" that
    closes a panel), once it has told her, before or in that act, which questions and proposed values the act sets
    aside. It sends one by itself only on a professional's copy of a person's document (a copy on the professional's
    account, bound to that person, for a check): on an open `is-this-yours`, which is not the professional's to answer,
    and on what is still open when the check ends (handed over, or ended by her app when left open), before the copy is
    unshared. From 4.87.0, on a pack that lists them, the values the hand-over sent take `handed-over` or
    `handed-over-corrected`; a plain `skip` on them (a writer before 4.87.0, or an older pack) stays valid and reads as
    skipped, not known whether handed over (§ A value handed over). No other action is ever sent by itself without
    `profile-match`, `existing-value` or `not-pending`. A contact reads such a
    `skip` as any other. Never on an undated value of a dated grid (4.73.2): its row's question takes the `skip` (§ A
    dated grid).
- **`basis: handed-over`, `handed-over-corrected`** (4.87.0): not answers her app gives by itself, but the reason of a
  `skip` written by a professional's hand-over: only on proposed values of the professional's copy that the hand-over
  sent to the person (§ A value handed over).

**R4. The state of the work is the latest `task-status`** of the document by alert `time`; `attempt` labels it and
breaks a tie, never orders it (the contact deletes its alert copies, R10, so after a restart it may not know the last
attempt). Alerts are immutable; a contact that restarts re-derives its pending work from the person's account (its
items on `received`, her answers on `sent`).

**R5. Idempotency is per `candidateId`.** The contact derives `candidateId` deterministically from the document, the
record and the proposal: the same on every re-read while the proposal is the same, a new one only when it differs
(PROVENANCE.md, "same source record, same key"). It is opaque, never parsed. On a re-read, an unanswered candidate is
written again in place; a candidate found in an answer's `written` is never proposed again (this is why her answers
stay on `sent`). An answer counts once per `candidateId`, until a `written` entry settles it (§ Answers). The record
includes the column of a report printing one value column per day: two columns of one row are two candidates, even
with equal values on one day. In a dated grid it is the box and the item (4.36.0); a `not-read` box's `candidateId` also
derives from its `mismatch` (4.69.0), so a box whose `mismatch` appears, changes or goes is a new candidate, never an
update of one she may have answered. A `not-visible` box (4.93.0) has the record of that box's `not-read`, the box,
and its `reason` is part of what its `candidateId` derives from: a re-read that turns a `not-read` into a `not-visible`,
or the reverse, writes a new candidate that supersedes the other. The contact knows a candidate is written from
`answer.written`; her app knows it from the value's `sourceKey` (§ Writing a value). A `proposed-document`'s
`candidateId` derives from the document, its attachment and the proposal, the same way.

**R6. Never over CMC.** No alert, no chat message of the contact and no alert `title` or `body` carries a value, a
printed line, a name, a birth date, a date or a time of the document, an item key, a document kind, a stream id, free
text from a model or her `note`. They
carry kinds, event ids, codes and counts (4.75.0: a `service-state` carries states, codes, a version and the time before
which a limit of the contact does not lift, never a count of any kind; 4.69.0: a reading's `progress` is a step code and counts; that a dated grid
of so many rows was found is said, as `grid-not-located` says one was not). What the document prints is only on the person's account: in
`proposed-value.printed`, `question.context`, and the values her app writes.

**R7. Some lines never become items.** Identity fields, a practitioner's name, administrative and other non-clinical
lines, a printed interpretation, a result in a special category (genetics) the person has not asked for, and lines
about another person are dropped before anything is written, and only counted in `task-status.counts.dropped`, never
split by reason (a count per category would say that a genetic result exists). The printed name and birth date appear
only in `context.identity` of an `is-this-yours` question, copied verbatim from the document's text layer, never
produced or completed by a model; no other identity field (address, insurance or patient number, sex, age,
practitioner) is carried anywhere. On a document read without a text layer (a picture), no model reads the name or the
birth date: the contact's `is-this-yours` carries no `identity`, only the identity block's box in `context.anchor`
(4.47.0), and her app shows her the crop. `context.dates` carries dates, their labels and, for a date not copied from
a text layer, its anchor (4.47.0), never the birth date or a person's name; a date not copied from a text layer carries
no `label`, and its `text` holds only the date as read. Apps render both as plain text.

**R8. Writers validate, readers dispatch.** A writer validates every event against this type, and every alert's `hds`
against `hds-conversation-alert.json`, before writing. A reader never validates on read: it dispatches on `kind`,
reads the fields it knows, ignores the rest, and skips a kind it does not know. New kinds, fields and enum values are
additive (a minor release); a breaking change is a `-v2` type. A value a reader does not know falls back:

| Field | Unknown value is read as |
|---|---|
| `task-status.status` | in progress: not settled, nothing is confirmable yet (`on-hold` before 4.33.0) |
| `proposed-value.status` | shown, not confirmable (`ask` before 4.77.0) |
| `reason` | a generic "not saved" (`not-read` before 4.36.0, `not-visible` before 4.93.0); on an `ask` (4.77.0), a generic "check this against your document" (`stamp-differs` before 4.78.0): still answerable under the rules of an `ask` (one item, beside its crop) |
| `question.code` (bare or `x-`) | shown, not answerable |
| `answer.action` | ignored by the contact, never a confirmation |
| `answer.basis` | never a confirmation; the answer does not count. On a `duplicate` with `existing-value`, a contact that does not know it sees the value still open and never reaches `done`, and an older app shows it open: a contact reads `existing-value` before any app sends it. `not-pending` comes only from a 4.26.0 app, on a proposed document only a 4.26.0 contact writes, and `done` never waits for it. `handed-over` and `handed-over-corrected` (4.87.0): a contact that does not know them sees the values handed over still open and never reaches `done`, so a contact reads them before any professional's app sends them (release order: the cores' pack, the contacts, then the hand-over writers). An older professional's app shows the values open again on its own copy; a second hand-over of them writes no `add` twice (CORRECTIONS.md, the same add is found and reused) |
| `context.dates[].role` | `other` |
| `context.dates[].anchor` (a field, 4.47.0) | ignored: an app before 4.47.0 shows the date as before, without its crop; her app shows the crop before any contact lists such a date (release order: forms and the webapp, then the engine) |
| `proposal.clientData.hdsComparator` | the proposal is not confirmable |
| `proposal.clientData.hdsRescaledFrom` (a field, 4.101.0) | an app before 4.101.0 ignores it and would confirm and write the value rescaled, with no key: no contact writes it before her apps read it (release order, § A value rescaled by its item). An app on 4.101.0 or later that does not implement that section: the proposal is not confirmable |
| `timePrecision`, `proposal.clientData.hdsTimePrecision` | absent |
| `proposal.clientData.hdsInterpretation` | absent |
| `notice.code`, `task-status.errorCode` | a generic text |
| `task-status.progress` (4.69.0) | ignored: the plain `reading`; a `step` it does not know, the same |
| `context.printedDate`, `context.mismatches`, `mismatch` (4.69.0) | ignored: an app before 4.69.0 pre-fills nothing from the box and says nothing of a written date |
| `service-state.state` (4.75.0) | not known: everything is offered, nothing is claimed; the alert still counts by its `version` |
| `service-state.what`, `scope`, `reason`, `until` (4.75.0) | an entry or a value it does not know is ignored; `what` with no known entry: as if absent; `reason`: a generic text; any of them on a state it does not go with: ignored |
| `task-status.holdCode` (4.60.0) | absent: the generic on-hold text; on a status other than `on-hold`, ignored; a code it does not know (`monthly-limit` before 4.67.0): the generic on-hold text |
| a code as `proposal.content` (4.86.0) | shown and checked against `proposal.type` as any proposal (R9: the type's own options, e.g. `reproductive-sexuality/detailed` since 4.58.0); a writer or a core on an older pack refuses the item at creation, so a contact writes none before the cores carry 4.86.0 (release order) |
| an option code (`question.options`) | not selectable |
| `proposed-document.proposal.documentKind` | the proposal is not confirmable |
| `answer.note` | ignored by a contact that does not read notes (it may send `note-not-read`); never an action |
| `answer.applied` | a field name it does not know is ignored; the answer still settles its proposed document |
| an alert kind (`service-state` before 4.75.0) | skipped: her app shows nothing for it |
| a kind (`proposed-document` before 4.26.0) | skipped: an older app shows nothing, and the contact does not wait for it |

**R9. The proposal is checked before it is shown, and before it is written.**
- `proposal.content` is a number, an object, a code (4.86.0: lowercase letters, digits and single hyphens, a word starting with
  a letter, optionally after numeric parts such as `6-12-months`, at most 64 characters, for an eventType whose content is a
  string option, such as `reproductive-sexuality/detailed` or `fertility/monitor-reading-v1`; never free text), or null (a `not-read` box, an `activity/plain` mark).
  Its shape is the type's: the envelope only says which JSON kinds may stand there.
- Her app validates `proposal.content` against `proposal.type` from the pack, and checks that `proposal.itemKey` is an
  item of the pack on that type, whose `type` is neither `system` nor `attachments`, and whose stream is not under an
  `explicitGrantOnly` root. Unlike a reminder (`isEnterable`), an `imported` item is allowed: a value read from a
  document is an import, and coded lab results (`body-blood-coded`) are `imported`. A correction is checked the same
  way. A proposal that fails is shown as not confirmable.
- **A rescaled value (4.101.0).** A proposal with `clientData.hdsRescaledFrom` is confirmable only if an entry of the
  item's `number.rescale` has a `from` that reads as its `unit` (hds-lib `ucumUnitKey`, never the string) and a `to`
  equal to `proposal.type`, and `proposal.content` is its `value` with the decimal point moved by that entry's k
  (PROVENANCE.md, the invariant). A reader that shows "printed …" on a stored event runs the same check, and ignores
  the key when it fails.
- **The engine is bound to the relationship.** `extraction.engine` is self-declared, and it becomes the `<tool>` of the
  `sourceKey` and the `engine` of `hdsExtraction`. Her app accepts proposals only from a relationship whose app is
  vouched (catalogue, [APP-DESCRIPTION.md](APP-DESCRIPTION.md)) for that engine; in this version, `hds-reader` from the
  HDS Reader's relationship only. Proposals from any other relationship, or with another engine, are shown as not
  confirmable. This reads the contact's app identity as an authorisation check, not to choose how to render: every
  relationship's items render the same way.
- **A proposed document** is checked too: `proposal.documentKind` is a `documentKinds` key of the pack, not deprecated;
  `about` is a `file/xds-v1` event shared in this relationship (R11), not trashed, and at least one of the proposed
  fields is still in its `hdsDocumentPending`. No engine binding applies (§ A document's date and kind). One that
  fails is shown as not confirmable.

**R10. Retention.** The items are the person's, on her account; the contact keeps nothing beyond the work on a
document. Deleted means deleted (twice), not only trashed.
- **On her account, the contact deletes** (it holds `contribute` on `received`), once the work on a document is `done`:
  the proposed values whose candidate is in an answer's `written`, those answered `skip`, `duplicate` or
  `request-item`, those replaced (`replaces`), and the questions answered (a `which-row-date`, `which-column-date` or `which-page-date` answered or skipped). An `is-this-yours` question carrying
  `identity` is deleted on `not-mine`, on `document-unshared` and when the work is `done`, whatever else stays. A
  kept-aside value stays until she dismisses it or its item ships; offering it again means reading the document again
  (it must still be shared). A `not-read` one stays until she answers it (4.36.0), and so does an `ask` without
  `proposal` (4.77.0), and a `not-visible` one (4.93.0); an undated one (4.66.0, § A dated
  grid) is deleted at `done` with its row's question, answered or not, since it can never be confirmed;
  the contact keeps reading her answers about it until it is gone. In a dated grid, the contact also deletes at once the
  candidates, not written, that it supersedes (§ A dated grid).
- **A `proposed-document`** is deleted by the contact once answered (an answer whose `inReplyTo` is it) with
  `confirm`, `correct`, or `skip` with `basis: not-pending`, or once replaced, whenever that happens, and the
  `which-document-kind` and `which-document-date` questions about it with it. An unanswered one, or one she skipped
  herself, stays after `done`: she may confirm it later. The contact keeps reading her answers about it until it is
  gone.
- **`not-mine`, `document-unshared` and a document gone win over everything above:** every item of that document is
  deleted, kept-aside values included.
- **Her answers** stay on `sent` until the relationship ends: they carry ids, codes and her date only, once her app
  has removed her `note` (after `done` or a final `error`, or 24 h after the answer, § Her note).
- **On the contact's account**, the delivered copies of the conversation alerts and of her chat messages, and its own
  copies of what it sent, are deleted once the work they are about is `done`, at the latest 24 h after they arrived.
  The `ready` marker of a relationship (its id and the fact, § Notice and error codes) is kept until the relationship
  ends. So is what a contact keeps to bound its `service-state` (4.75.0): the relationship's id or its hash, the last state's
  codes, `until` and `version`, when it was posted, and the times of the loosenings it posted in the last 24 h (4.76.1),
  times only.
- **After a revoke**, her app deletes both children (§ Where it lives); the contact deletes everything it still holds
  about the relationship.

**R11. Pointers resolve only inside the relationship.** A `question` alert's `eventId` is read only on the
relationship's `received` child, an `answer` alert's only on its `sent` child, and every `about` only among the
documents shared in that relationship (its `document-shares` `shared` child) or covered by its grant. A pointer that
resolves elsewhere is ignored: an alert never makes her app show any other event of her account. The same holds for
an item's anchor, and a date's: her app shows the anchored view from `about` only, and ignores an `anchor` whose `eventId` is not
`about` (it drops it, never rewrites it, when it writes the value).

**R12. The alert's words are fixed and not rendered.** Every conversation alert carries the fixed `title` and `body`
of its kind (the CMC plugin requires both), never anything about the document. Her app renders from `hds.kind`, never
from `title` or `body`; no app shows them in a notification list or a push notification.

## Writing a value

Her app writes each confirmed value as an ordinary event on its item, with her token (or, in a managed session, her
account delegate's: § A delegate in the conversation, 4.63.0):

- `streamIds`: the item's stream; `type` and `content`: the proposal's, or her correction; `time` and
  `clientData.hdsTimePrecision`: `proposal.time` and its `hdsTimePrecision`, or, when the proposal has no `time`, the
  `time` and `timePrecision` of her `which-date` answer about it or about the whole document (PARTIAL-DATES.md; with
  `unknown`, no `time`: the value is written at its recording moment). On a document with a `which-row-date` (4.36.0), `which-column-date`
  (4.39.0) or `which-page-date` (4.49.0) question, the day comes from `proposal.time` only: a proposed value without it is not confirmable (an undated value of a
  dated grid, 4.66.0), whatever `which-date` answer exists.
- `clientData.related.<document event id>: true`; `clientData.sourceKey` = `<engine>:document:<document event
  id>:<candidateId>` ([PROVENANCE.md](PROVENANCE.md#clientdatasourcekey--the-identity-of-an-imported-record)), so a
  retry finds it (`state: 'all'`; a trashed one is left trashed);
- the proposal's `clientData` keys (`hdsRefRange`, `hdsFlag`, `hdsInterpretation`, `hdsComparator`,
  `hdsTimePrecision`, and `hdsRescaledFrom`, 4.101.0, after the check of R9; after her `correct` in the printed unit,
  rewritten with her figure, after any other `correct` of type, content or item, not written:
  § A value rescaled by its item); `hdsSourceAnchor` = the proposed value's `anchor` when it has one, with `eventId` = `about`
  (set by her app when the contact left it out); `hdsSourceGrid` = the proposed value's `grid` when it has one and the
  anchor is written (4.51.0, [PROVENANCE.md](PROVENANCE.md#clientdatahdssourcegrid--the-box-of-a-dated-grid-4510)), also
  after her `correct`; only from `grid`: a value from a table read per column (`column`, an index from the left) or
  dated per page carries none, and `column` is never copied there;
  `hdsExtraction` = its `extraction` plus `confirmedBy: 'person'` (`'delegate'` in a managed session, with
  `hdsCuration` `activity: confirm`, 4.63.0), and
  `corrected: true` after a correction ([PROVENANCE.md](PROVENANCE.md#values-read-from-a-document-by-a-program)).

Order: re-read (R3), write the values (looking each `sourceKey` up first), write the `answer` with `written`, post the
`answer` alert. A retry after a failure finds the values by `sourceKey` and does not write them twice.

**The document lists them (4.26.0).** Then her app adds each value it wrote to the document event's
`clientData.hdsDocumentValues` with the role `source`
([PROVENANCE.md](PROVENANCE.md#clientdatahdsdocumentvalues--the-values-read-from-a-document)). It is an index,
written after the answer and best effort: a failure does not void the answer, and her app restores a missing entry on
its next write, from the `written` entries of the document's answers. When it deletes values (a `not-mine`), it
removes their entries.

**A value she already had (4.26.0).** For each event an automatic `duplicate` matched (§ A value she already has), her
app adds `clientData.hdsPrintedIn.<document event id>: true` to that event, after the answer and best effort
([PROVENANCE.md](PROVENANCE.md#clientdatahdsprintedineventid--a-document-that-prints-a-value-she-already-had)): the
document's view lists it as found in the document, not read from it. Nothing about it is written on the document,
which the contacts it is shared with read. On `not-mine`, her app removes the document from the `hdsPrintedIn` of her
events.

## A delegate in the conversation (4.63.0)

An account delegate acting for her account (account delegation: her app in a managed session, the platform's
`access-info.delegation`) takes her place in the dialogue, with these limits:

- **Answers questions** (`is-this-yours`, the date questions, `which-unit`…) as she would. Each answer's `createdBy` is
  the delegate's access; the contact does not need to know who answered.
- **Confirms or corrects a proposed value only with a declared role.** The delegate declares a `professional-role`
  once for the session (`other` for a researcher or a parent); each value written then carries
  `hdsExtraction.confirmedBy: 'delegate'` and `clientData.hdsCuration = { activity: 'confirm', role, appliedBy:
  'curator', accessId: <the delegate's access id>, recorded, changed: [] }`
  ([PROVENANCE.md](PROVENANCE.md#confirm-her-delegate-confirmed-a-value-before-it-was-written-4630)). With no role
  declared, her app refuses Confirm and Change. A delegate is never stamped `person`.
- **Never removes her values.** `not-mine` is refused to a delegate once a value of the document is written (it would
  delete them); before that, it is allowed. Her app does not offer a delegate to replace her own records of a day by
  the document's: a difference stays for her, or for a curation (`correct`), which keeps history.
- **The first grant is hers.** A contact's grant on its conversation children and on its `shared` child
  (`consent/scope-update-cmc`) is written in her own session; an HDS app never attempts it from a delegated token (the
  platform refuses that write from a token obtained through account delegation). Once granted, a delegate shares documents with that contact (DOCUMENTS.md), answers and
  confirms with no further grant. Her app asks her (or whoever holds the account's own login) once, when she lets her
  delegates work with the contact.
- **The index keys.** `hdsDocumentValues` and `hdsPrintedIn` are written in the managed session as in hers.

A contact (a CMC relationship) is never a delegate: it never confirms, and corrects through `correction/entry-v1`. A
contact that read her chart with a program hands its checked values over as `add` corrections, which she applies
([CORRECTIONS.md § A value a contact checked](CORRECTIONS.md#a-value-a-contact-checked-provenance-on-an-add-4640),
4.64.0).

## Writing a document's date and kind (4.26.0)

When she confirms a `proposed-document`, her app updates the document event, with her token:

1. Re-read (R3): the `proposed-document` and the questions about it (their `modified` is the void test), and the
   document event for its pending fields and `content` (its own `modified` is not part of the void test: her index
   writes and share edits change it).
2. Take each field: from her `correct` when she changed it; else from the proposal; else from her answer to
   `which-document-kind` (`option`) or `which-document-date` (`time`, `timePrecision`) about it.
3. Keep only the fields still pending on the document (DOCUMENTS.md, a stale flag counts as not pending). With none
   left, write no update: answer `skip` with `basis: not-pending` instead (her app does this without a tap when it
   finds such a proposal).
4. One `events.update` of the document: the whole `content` with `class` and `type` replaced by the kind's Codings
   from the pack (`type` = `[kind.type]`, then `kind.detail` when it has one; the other fields of `content` as they are); `time` and
   `clientData.hdsTimePrecision` (with `unknown`, from her `which-document-date` answer: `time` stays the moment she
   added it, DOCUMENTS.md); `hdsDocumentPending` reduced by the fields written, `null` when empty. `streamIds`,
   `title`, `language`, `creation` and the attachments are not touched, and no `hdsExtraction` is written: the date and
   kind are her statement, and her answer on `sent` is the trace.
5. Write the `answer` (`confirm`, or `correct` when she changed a field) with `applied`, the fields written, and no
   `written` (a `written` entry is a value to delete on `not-mine`, never the document), then post the `answer`
   alert. The answer does not carry her correction; the document, which the contact reads, does.

**Filing is a second write (4.35.0).** When the screen she confirms on says where the document goes and who newly reads it,
her app also files it in the kind's `stream` ([DOCUMENTS.md § Filing](DOCUMENTS.md#filing-4350)), in a separate
`events.update` after step 4 that changes `streamIds` only: the two writes never race over a share id, and `applied` does
not list it. On any other screen, confirming a kind files nothing.

A retry finds the fields no longer pending and writes no second update. When the document already holds the values
this confirmation would write (the update went through, the answer did not), the retry writes the `confirm` (or
`correct`) with `applied`; `not-pending` is only for fields set by someone else. Her own edit of the document's date or kind
(her document viewer) removes that field from `hdsDocumentPending` the same way, so no contact's proposal overrides it.

## A value she already has

The comparison behind `basis: existing-value` (R3), the same for every contact. A proposed value is compared only
when its date is known at `day` precision: its `proposal.time` with `hdsTimePrecision: day`, or her `which-date` answer
at `day`. Day D is that UTC calendar day (the proposal's time is 12:00 UTC on it); a proposal at `month`, `year` or
`unknown` is never compared. It is already in her record when one of her events, not trashed, matches all three:

- **Same item:** on the stream of `proposal.itemKey`, of one of the item's types, and not written from this document
  by any engine (its `sourceKey` does not hold `:document:<about>:`), so a value she just added from the document never
  makes another of its values a duplicate.
- **Same day:**
  - her event at `day` precision: on UTC day D;
  - her event with an exact time (no `hdsTimePrecision`, or `minute`): in `[D 00:00 UTC − 14 h, D+1 00:00 UTC + 12 h)`,
    every instant at which day D is running in some time zone; with `clientData.hdsTimeZone`, on day D in that zone;
  - her event at `month`, `year`, `approx` or `unknown` precision never matches.
- **Equal value:**
  - **Same type:** equal content, numbers compared to 12 significant digits, and the same `hdsComparator` (absent
    equals absent). A content that is `null` equals one that is absent. A value of a convertible item (cervical fluid,
    mood) is equal by its method (`source.key`), reading (`source.sourceData`) and `source.annotations` (absent equals empty) and any other
    field, the `vectors`, `source.engineVersion` and `source.modelVersion` aside; with the method `_raw`, or without a method or a
    reading, the whole content is compared (4.36.0).
  - **Another type of the same item:** her value converted with the data model's conversions into the proposal's
    unit, then equal within a tolerance, with the same comparator. The tolerance is half a unit of the last digit
    printed in `printed.value`, taken in the printed unit and scaled into the proposal's by `proposal.content` divided
    by the printed number. `printed.value` is read as a plain number with one decimal separator, a comma or a point;
    anything else (text, a limit such as `< 5`, a thousands separator) never matches across types.
  - **`lab-result/coded-v1`:** an `analyte.codes` entry with the same `system` and `code`, and equal `content.value`,
    `content.unit` and `content.comparator` (absent equals absent), or an equal `content.valueText`. No conversion.

**One for one, per document.** Over one document, each of her events matches at most one candidate, so two equal
values of one day, two draws, stay two. Candidates already answered `existing-value` for the document keep the event
they matched (a later run, after a new batch (a row's values included), an `is-this-yours` confirmed or a late `which-date`, assigns only the events they leave). When an event
fits several candidates, it goes to the one on its own UTC day first, then the nearest in time, then the first in the
order of the candidates. Open candidates are never compared with each other. A contact may rely on this comparison: it need not hold back a value that the
person may already have.

## Chat

`message/chat-cmc` stays plain text. `features.chat` is fixed at the invite, so a contact that wants it declares it
there. What she types is stored on the contact's account (inherent to CMC): her app shows a one-line notice under the
composer for a service contact. A service contact never puts a value, a name or a date in its own chat messages, and
sends no model free text; one that does not read typed text answers with the notice `typed-text-not-read` (at most
once per relationship per 24 h), and deletes what she typed within 24 h (R10).

## What a counterparty implements, at the minimum

1. An HDS account and a CMC invite that declares the conversation (`features.chat` as wanted) and, for proposals, a
   vouched app (R9).
2. Read a shared document by its event id on `document-shared`; stop and delete on `document-unshared` and on revoke.
3. Post `task-status` for every document it takes, `on-hold` when it cannot work on one now (§ The flow) (and,
   optionally, the notice `ready` once per relationship, keeping its marker, R10; and `service-state`, 4.75.0).
4. Write `proposed-value` and `question` events (and, optionally, one `proposed-document`) on the `received` child,
   validated against this type and following § What a writer MUST include (an anchor names its document:
   `anchor.eventId` = `about`), each followed by its alert, validated against `hds-conversation-alert.json`.
5. Read her answers on `sent`, and only there (R2); honour the binding and void rules (R3), and read an automatic
   `duplicate` (`basis: existing-value`) as settling its values. A contact that does not read her `note` says so once
   per document (`note-not-read`).
6. Never put a value, a name or a date in an alert or a chat message (R6, R12); resolve nothing outside the
   relationship (R11).
7. Delete as R10 says, on her account and on its own.

The person's app implements the rest: the children, the values it writes (§ Writing a value), the checks of R9, and
the rendering of every kind with its fallbacks (R8).

## Examples

A question with its context, on the `received` child:

```json
{
  "streamIds": ["conv-k3x9q2m7a1b0"],
  "type": "message/hds-conversation-v1",
  "content": {
    "kind": "question",
    "about": "ckq3w8n1x0001",
    "code": "is-this-yours",
    "context": {
      "identity": { "name": "DUPONT Marie", "birthDate": "14.03.1985", "birthDay": "1985-03-14" },
      "anchor": { "eventId": "ckq3w8n1x0001", "attachmentId": "ckq3w8n1x0001a", "page": 1, "bbox": [6, 8.2, 40, 4.5] }
    }
  },
  "clientData": { "related": { "ckq3w8n1x0001": true } }
}
```

A proposed value:

```json
{
  "streamIds": ["conv-k3x9q2m7a1b0"],
  "type": "message/hds-conversation-v1",
  "content": {
    "kind": "proposed-value",
    "about": "ckq3w8n1x0001",
    "candidateId": "c-3f9a1e0b",
    "printed": { "label": "Ferritine", "value": "48", "unit": "ng/mL", "refRange": "30 - 400" },
    "anchor": { "eventId": "ckq3w8n1x0001", "attachmentId": "ckq3w8n1x0001a", "page": 1, "bbox": [8.5, 41.2, 83, 2.1] },
    "proposal": {
      "itemKey": "body-blood-serum-ferritin",
      "type": "concentration/ug-l",
      "content": 48,
      "time": 1773316800,
      "clientData": { "hdsTimePrecision": "day", "hdsRefRange": { "lowerLimit": 30, "upperLimit": 400, "text": "30 - 400" } }
    },
    "status": "clear",
    "extraction": { "engine": "hds-reader", "engineVersion": "0.3.0", "kbVersion": "0.4.0", "backend": "text-layer" }
  },
  "clientData": { "related": { "ckq3w8n1x0001": true } }
}
```

Her answer, on the `sent` child, after her app wrote the value:

```json
{
  "streamIds": ["conv-p0w4e8r2t6y1"],
  "type": "message/hds-conversation-v1",
  "content": {
    "kind": "answer",
    "inReplyTo": "ckq3w8n1x0012",
    "about": "ckq3w8n1x0001",
    "action": "confirm",
    "candidateIds": ["c-3f9a1e0b"],
    "written": [{ "candidateId": "c-3f9a1e0b", "eventId": "ckq3w8n1x0020" }]
  },
  "clientData": { "related": { "ckq3w8n1x0001": true, "ckq3w8n1x0012": true, "ckq3w8n1x0020": true } }
}
```

Her app's automatic answer, before she saw them, for two proposed values already in her record (§ A value she
already has); it writes nothing:

```json
{
  "streamIds": ["conv-p0w4e8r2t6y1"],
  "type": "message/hds-conversation-v1",
  "content": {
    "kind": "answer",
    "inReplyTo": "ckq3w8n1x0013",
    "about": "ckq3w8n1x0001",
    "action": "duplicate",
    "candidateIds": ["c-7a21d4c9", "c-90be3f12"],
    "basis": "existing-value"
  },
  "clientData": { "related": { "ckq3w8n1x0001": true, "ckq3w8n1x0013": true } }
}
```

A proposed date and kind for a document she added without them (4.26.0), on the `received` child:

```json
{
  "streamIds": ["conv-k3x9q2m7a1b0"],
  "type": "message/hds-conversation-v1",
  "content": {
    "kind": "proposed-document",
    "about": "ckq3w8n1x0001",
    "candidateId": "d-5c2e9a14",
    "proposal": { "documentKind": "laboratory-report", "time": 1773316800, "timePrecision": "day" },
    "anchor": { "eventId": "ckq3w8n1x0001", "attachmentId": "ckq3w8n1x0001a", "page": 1, "bbox": [62, 6.5, 30, 2.2] },
    "status": "clear",
    "extraction": { "engine": "hds-reader", "engineVersion": "0.4.0", "kbVersion": "0.4.0", "backend": "text-layer" }
  },
  "clientData": { "related": { "ckq3w8n1x0001": true } }
}
```

Her confirmation, after her app updated the document, with a comment:

```json
{
  "streamIds": ["conv-p0w4e8r2t6y1"],
  "type": "message/hds-conversation-v1",
  "content": {
    "kind": "answer",
    "inReplyTo": "ckq3w8n1x0014",
    "about": "ckq3w8n1x0001",
    "action": "confirm",
    "candidateIds": ["d-5c2e9a14"],
    "applied": ["time", "kind"],
    "note": "The follow-up blood test."
  },
  "clientData": { "related": { "ckq3w8n1x0001": true, "ckq3w8n1x0014": true } }
}
```

A dated grid (4.36.0): a row's question, a mark proposed once she answered, and a box not read:

```json
{
  "streamIds": ["conv-k3x9q2m7a1b0"],
  "type": "message/hds-conversation-v1",
  "content": {
    "kind": "question",
    "about": "ckq3w8n1x0002",
    "code": "which-row-date",
    "context": {
      "grid": { "row": 2, "column": 1 },
      "anchor": { "eventId": "ckq3w8n1x0002", "attachmentId": "ckq3w8n1x0002a", "page": 1, "bbox": [7.4, 22.4, 2.5, 12.9] }
    }
  },
  "clientData": { "related": { "ckq3w8n1x0002": true } }
}
```

```json
{
  "streamIds": ["conv-k3x9q2m7a1b0"],
  "type": "message/hds-conversation-v1",
  "content": {
    "kind": "proposed-value",
    "about": "ckq3w8n1x0002",
    "candidateId": "c-91be04d7",
    "printed": { "label": "14", "value": "P" },
    "anchor": { "eventId": "ckq3w8n1x0002", "attachmentId": "ckq3w8n1x0002a", "page": 1, "bbox": [40.6, 22.4, 2.5, 12.9] },
    "grid": { "row": 2, "column": 14 },
    "proposal": { "itemKey": "fertility-cycles-peak-day", "type": "activity/plain", "content": null, "time": 1773316800, "clientData": { "hdsTimePrecision": "day" } },
    "status": "check",
    "extraction": { "engine": "hds-reader", "engineVersion": "0.9.0", "kbVersion": "0.4.0", "backend": "bedrock:sonnet" }
  },
  "clientData": { "related": { "ckq3w8n1x0002": true } }
}
```

```json
{
  "streamIds": ["conv-k3x9q2m7a1b0"],
  "type": "message/hds-conversation-v1",
  "content": {
    "kind": "proposed-value",
    "about": "ckq3w8n1x0002",
    "candidateId": "c-0d55e1fa",
    "printed": { "label": "15" },
    "anchor": { "eventId": "ckq3w8n1x0002", "attachmentId": "ckq3w8n1x0002a", "page": 1, "bbox": [43.1, 22.4, 2.5, 12.9] },
    "grid": { "row": 2, "column": 15 },
    "status": "unmapped",
    "reason": "not-read",
    "extraction": { "engine": "hds-reader", "engineVersion": "0.9.0", "kbVersion": "0.4.0", "backend": "bedrock:sonnet" }
  },
  "clientData": { "related": { "ckq3w8n1x0002": true } }
}
```

A dated grid, a mark proposed before her answer (4.66.0, undated): no `proposal.time`, no `hdsTimePrecision`; proposed
again with its day (as `c-91be04d7` above) once she confirmed the row's day:

```json
{
  "streamIds": ["conv-k3x9q2m7a1b0"],
  "type": "message/hds-conversation-v1",
  "content": {
    "kind": "proposed-value",
    "about": "ckq3w8n1x0002",
    "candidateId": "c-5be1a0c3",
    "printed": { "label": "14", "value": "P" },
    "anchor": { "eventId": "ckq3w8n1x0002", "attachmentId": "ckq3w8n1x0002a", "page": 1, "bbox": [40.6, 22.4, 2.5, 12.9] },
    "grid": { "row": 2, "column": 14 },
    "proposal": { "itemKey": "fertility-cycles-peak-day", "type": "activity/plain", "content": null },
    "status": "check",
    "extraction": { "engine": "hds-reader", "engineVersion": "0.9.0", "kbVersion": "0.4.0", "backend": "bedrock:sonnet" }
  },
  "clientData": { "related": { "ckq3w8n1x0002": true } }
}
```

A dated grid, a box the chart marks unsure (4.77.0, § A value the document marks unsure): asked, with the reading
without its mark, once she confirmed the row's day:

```json
{
  "streamIds": ["conv-k3x9q2m7a1b0"],
  "type": "message/hds-conversation-v1",
  "content": {
    "kind": "proposed-value",
    "about": "ckq3w8n1x0002",
    "candidateId": "c-7e42c9b1",
    "printed": { "label": "16", "value": "10WL ?" },
    "anchor": { "eventId": "ckq3w8n1x0002", "attachmentId": "ckq3w8n1x0002a", "page": 1, "bbox": [45.7, 22.4, 2.5, 12.9] },
    "grid": { "row": 2, "column": 16 },
    "proposal": { "itemKey": "body-vulva-mucus-inspect", "type": "vulva-mucus-inspect/9d-vector", "content": { "vectors": { "stretchability": 1 }, "source": { "key": "creighton", "sourceData": "10WL" } }, "time": 1773489600, "clientData": { "hdsTimePrecision": "day" } },
    "status": "ask",
    "reason": "marked-unsure",
    "extraction": { "engine": "hds-reader", "engineVersion": "0.9.0", "kbVersion": "0.4.0", "backend": "bedrock:sonnet" }
  },
  "clientData": { "related": { "ckq3w8n1x0002": true } }
}
```

A dated grid, a box's stamp that differs from its writing (4.78.0, § A dated grid, A box's stamp): a green stamp on a box
written "0AD"; the box's observation is asked too, with the same reason, each with its `proposal`:

```json
{
  "streamIds": ["conv-k3x9q2m7a1b0"],
  "type": "message/hds-conversation-v1",
  "content": {
    "kind": "proposed-value",
    "about": "ckq3w8n1x0002",
    "candidateId": "c-3a91d0e4",
    "printed": { "label": "17", "value": "green" },
    "anchor": { "eventId": "ckq3w8n1x0002", "attachmentId": "ckq3w8n1x0002a", "page": 1, "bbox": [48.3, 22.4, 2.5, 12.9] },
    "grid": { "row": 2, "column": 17 },
    "proposal": { "itemKey": "fertility-cycles-chart-stamp", "type": "fertility/chart-stamp-v1", "content": { "method": "creighton", "stamp": "green" }, "time": 1773576000, "clientData": { "hdsTimePrecision": "day" } },
    "status": "ask",
    "reason": "stamp-differs",
    "extraction": { "engine": "hds-reader", "engineVersion": "0.9.0", "kbVersion": "0.4.0", "backend": "pixels" }
  },
  "clientData": { "related": { "ckq3w8n1x0002": true } }
}
```

The alerts of the flow, one per kind (written by the sender on its collectors stream; the words are the fixed ones
of [CUSTOM-FIELDS-AND-SYSTEM.md](CUSTOM-FIELDS-AND-SYSTEM.md#a-conversation-notificationalert-cmc-kinds-4220)):

```json
{
  "level": "info",
  "title": { "en": "Document update", "fr": "Suivi du document" },
  "body": { "en": "Your contact updated the status of a document.", "fr": "Votre contact a mis à jour l'état d'un document." },
  "code": "hds-task-status",
  "hds": { "kind": "task-status", "about": "ckq3w8n1x0001", "status": "awaiting-answers", "attempt": 1, "counts": { "proposed": 12, "questions": 1, "keptAside": 1, "dropped": 4 } }
}
```

```json
{
  "level": "info",
  "title": { "en": "Message", "fr": "Message" },
  "body": { "en": "Your contact sent you a message.", "fr": "Votre contact vous a envoyé un message." },
  "code": "hds-notice",
  "hds": { "kind": "notice", "code": "no-result-found", "about": "ckq3w8n1x0001" }
}
```

```json
{
  "level": "info",
  "title": { "en": "Question", "fr": "Question" },
  "body": { "en": "Your contact asks you a question.", "fr": "Votre contact vous pose une question." },
  "code": "hds-question",
  "hds": { "kind": "question", "eventId": "ckq3w8n1x0011", "about": "ckq3w8n1x0001" }
}
```

```json
{
  "level": "info",
  "title": { "en": "Proposed values", "fr": "Valeurs proposées" },
  "body": { "en": "Your contact proposes values read from a document. Please check them.", "fr": "Votre contact propose des valeurs lues dans un document. Merci de les vérifier." },
  "code": "hds-proposed-values",
  "hds": { "kind": "proposed-values", "about": "ckq3w8n1x0001", "count": 12 }
}
```

```json
{
  "level": "info",
  "title": { "en": "Answer", "fr": "Réponse" },
  "body": { "en": "The person answered.", "fr": "La personne a répondu." },
  "code": "hds-answer",
  "hds": { "kind": "answer", "eventId": "ckq3w8n1x0030", "inReplyTo": "ckq3w8n1x0012", "about": "ckq3w8n1x0001" }
}
```

```json
{
  "level": "info",
  "title": { "en": "Service update", "fr": "État du service" },
  "body": { "en": "Your contact updated what it can do now.", "fr": "Votre contact a mis à jour ce qu'il peut faire en ce moment." },
  "code": "hds-service-state",
  "hds": { "kind": "service-state", "state": "limited", "reason": "daily-limit", "what": ["picture"], "scope": "system", "until": 1773360000, "version": 1773316800123 }
}
```

## From `message/hds-reader-v1`

`message/hds-reader-v1` ([HDS-READER.md](HDS-READER.md)) is superseded: it stays in the pack so the demo events
written before 4.22.0 still validate, and no new writer uses it. No migration: the demo dialogues are deleted.

| reader-v1 | Now |
|---|---|
| `job`, `summary` | alert `task-status` (`counts`) |
| `notice` | alert `notice` |
| `reading` | `proposed-value` (+ `about`, `extraction`; without `confidence` and `kbEntries`) |
| `question`, `answer` | same names; `about` is the document's event id, a question names its candidate in `candidateId`; an answer carries no value and lists `written` |
| `access-request`, `access-result`, `written` | dropped: her app writes the values |
| `hds-reader-inbox`, `hds-reader-dialogue` | the document share, and the `conversation-items` children |

## Not in this version

- Several pages or attachments bearing the same grid: a contact reads one.
- `text` and `optionLabels` on a question with an `x-` code (a third party's own question), reserved: plain text,
  `en` required, an option without a label not selectable.
- Corrected values to the contact (learning from corrections): a later opt-in.
- A contact answering typed text with a model.
- A per-relationship list of the items a contact may propose (R9 binds the engine only).

Tests: `tests/conversation.test.js` (`[CNV-*]`), under draft-04 (the cores) and draft-07.
