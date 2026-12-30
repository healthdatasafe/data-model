# Provenance — where a value came from, and what it was measured with

An event's platform fields already say **who wrote it**: `createdBy` / `modifiedBy` name the access (the
app, the connector, the person's own token), and consumers turn that into a source name. Everything finer
than the writing access is carried in **`clientData`**, under keys this repo defines. This page is the
index of those keys and defines the ones that are not owned by a domain document.

None of this changes an item, a stream or an eventType. `clientData` is free-form for the platform; the
conventions below are contracts between HDS apps, documented here so every writer and reader agrees.

## Index of HDS `clientData` keys

| Key | Meaning | Defined in |
|---|---|---|
| `clientData.hdsInstrument` | The instrument a measure was taken with | this page |
| `clientData.related.<eventId>` | A link to another event this one derives from or answers (an entry typed in answer to a connection's request: [below](#an-entry-typed-in-answer-to-a-connections-request)) | this page; first used by [QUESTIONNAIRE.md](QUESTIONNAIRE.md) |
| `clientData.hdsBasis` | What a value or its date comes from; the vocabulary is per item. On the four cycle boundaries, `'predicted'` or `'confirmed'` by its source; on `fertility-cycles-coverline`, `'auto'` (computed by the method's rule) or `'manual'` (drawn or moved by the person); on `fertility-pregnancy` (4.98.0), what `time` comes from: `'lmp'` (a stated LMP) or `'conception'` (derived from the linked `fertility-conception`). Absent = not stated everywhere. A correction ([CORRECTIONS.md](CORRECTIONS.md)) can set only the cycle values (`correction/entry-v1` `corrected.clientData.hdsBasis` is a closed enum of the four): it cannot set the pregnancy's | [MENSTRUAL-CYCLE.md](MENSTRUAL-CYCLE.md) (§ Pregnancy dating for the pregnancy) |
| `clientData.hdsCustomField`, `clientData.hdsSystemFeature` | Custom-field and system-stream declarations | [CUSTOM-FIELDS-AND-SYSTEM.md](CUSTOM-FIELDS-AND-SYSTEM.md) |
| `clientData.sourceKey` | The stable identity of an imported record in its source, for re-runs and removal | this page |
| `clientData.hdsFileSourceKeys` (on an imported document event, 4.68.0) | The `sourceKey` of every file known to be the document (an entry does not mean the file is attached), so a run naming any one of them finds it | this page, [below](#clientdatahdsfilesourcekeys-the-files-of-an-imported-document-4680) |
| `clientData.hdsTimePrecision`, `hdsTimeText`, `hdsTimeZone`, `hdsEndPrecision` | How much of `time` is known: partial and approximate dates ("March 1999", "about spring 1998") | [PARTIAL-DATES.md](PARTIAL-DATES.md) |
| `clientData.hdsRefRange`, `hdsFlag`, `hdsInterpretation` | The reference range and flag a lab printed for one result, and the flag normalised | [BLOOD-CHEMISTRY.md](BLOOD-CHEMISTRY.md#the-printed-reference-range-flag-and-interpretation-of-one-result) |
| `clientData.hdsComparator` | The value is a printed limit (`<`, `<=`, `>`, `>=`), not an exact figure | [BLOOD-CHEMISTRY.md](BLOOD-CHEMISTRY.md#a-censored-value-hdscomparator) |
| `clientData.hdsDocumentShare` | A share child's relationship and direction (stream clientData); visible to the contact granted the child | [DOCUMENTS.md](DOCUMENTS.md#sharing-one-document-the-document-shares-root-3370) |
| `clientData.hdsConversationItems` | A conversation child's relationship and direction (`received`, `sent`; stream clientData); visible to the contact granted the child | [CONVERSATION.md](CONVERSATION.md#where-it-lives-the-conversation-items-root) |
| `clientData.hdsSupport` | Which team member a support line comes from, on the group's copy of a support chat event; written by the support service, never forwarded to the person | [SUPPORT.md](SUPPORT.md#which-member-wrote-a-line-clientdatahdssupport) |
| `clientData.hdsApp` (on an **access**; for CMC, `requesterMeta.hdsApp` in the invite, mirrored as `content.hdsApp` on the accept event) | The app's manifest URL, from which HDS apps name the app that holds the access | [APP-DESCRIPTION.md](APP-DESCRIPTION.md) |
| `clientData.hdsGln`, `hdsZsr` | A provider's GLN and ZSR, bare values mirroring its content `identifiers`: the cross-writer lookup keys (GLN, then ZSR, then `sourceKey`) | [ENCOUNTER.md](ENCOUNTER.md#one-provider-one-event-clientdatahdsgln-hdszsr) |
| `clientData.hdsDocumentUniqueId` | A document's `uniqueId` as `<system>\|<value>`, mirroring its content: the cross-writer key that recognises a document already held | [DOCUMENTS.md](DOCUMENTS.md#filexds-v1) |
| `clientData.hdsSourceAnchor` | Where a value read from a document is printed in it: a page and a box, nothing of what is printed there | this page, [below](#clientdatahdssourceanchor--where-a-value-is-printed-in-its-document) |
| `clientData.hdsSourceGrid` (4.51.0) | The box of a dated grid a value was read from: its row and column, nothing of what is written there | this page, [below](#clientdatahdssourcegrid--the-box-of-a-dated-grid-4510) |
| `clientData.hdsExtraction` | Which program read a value from a document, with which knowledge base and backend, and the role of who confirmed it | this page, [below](#clientdatahdsextraction--which-program-read-a-value-and-who-confirmed-it) |
| `clientData.hdsDocumentValues` (on a document event, 4.26.0) | Her value events read from the document, by id, with their role (`source`) | this page, [below](#clientdatahdsdocumentvalues--the-values-read-from-a-document) |
| `clientData.hdsPrintedIn.<eventId>` (on a value event, 4.26.0) | The documents that print a value she already had, not its source | this page, [below](#clientdatahdsprintedineventid--a-document-that-prints-a-value-she-already-had) |
| `clientData.hdsDocumentPending` (on a document event, 4.26.0) | The fields of a document she has not confirmed yet (`time`, `kind`): a placeholder waiting for its date and kind | [DOCUMENTS.md](DOCUMENTS.md#a-document-waiting-for-its-date-and-kind-4260) |
| `clientData.hdsEntryCorrections` (stream clientData, 4.43.0) | A corrections child's relationship; visible to every reader of the `entry-corrections` root | [CORRECTIONS.md](CORRECTIONS.md#where-it-lives-the-entry-corrections-root) |
| `clientData.hdsTextFormat` (4.43.0) | The event's text is markdown (`text/markdown`), else plain | this page, [below](#clientdatahdstextformat--markdown-text) |
| `clientData.hdsCuration` (4.59.0) | A third party curated the value's current version: activity, role, reason, when; the value replaced is in the event history. 4.63.0: `confirm`, her account delegate confirmed it before it was written. 4.64.0: `confirm` with `appliedBy: person`, a contact checked it and she applied it | this page, [below](#clientdatahdscuration--a-third-party-curated-a-value-4590) |
| `clientData.hdsChartPrep` (on a chart photo, 4.76.0) | Which attachment is the original, the reprocessed picture and the payload, and how the check on the device ended | [DOCUMENTS.md](DOCUMENTS.md#a-chart-photo-prepared-on-the-device-4760) |
| `clientData.hdsRescaledFrom` (4.101.0) | The figure and the unit as printed of a value rescaled by its item's `number.rescale` (`1.85 g/L` stored as 185 mg/dL); `content` wins | this page, [below](#clientdatahdsrescaledfrom--the-printed-value-and-unit-of-a-rescaled-value-41010) |

A reader ignores any `clientData` key it does not know. A new key is `hds`-prefixed and documented here (or in
its domain document, and indexed here) before an app ships it. `related` and `sourceKey` predate the prefix
and keep their bare names.

---

## `clientData.hdsInstrument` — the instrument a measure was taken with

For some measures the device matters clinically: two thermometers differ by a few tenths of a degree,
which is the size of the shift a basal-temperature chart looks for. The person names the instruments they
use, and the app tags each measure with the one it was taken with.

```json
{
  "streamIds": ["body-temperature-basal"],
  "type": "temperature/c",
  "content": 36.42,
  "clientData": {
    "hdsInstrument": { "id": "i-lz4k1q-8f3a", "name": "Bedside thermometer", "brand": "Braun", "model": "ThermoScan 7" }
  }
}
```

| Field | Type | Required | Meaning |
|---|---|---|---|
| `id` | string | yes | Identifies this instrument within the person's account. Opaque, `[a-zA-Z0-9_-]`, at most 64 characters. Minted by the app the first time the instrument is named; every measure taken with it carries the same `id`. |
| `name` | string | yes | The name the person gave it. Readers display it exactly as written (no translation, no reformatting). |
| `brand` | string | no | The manufacturer. |
| `model` | string | no | The model name or number. |

**Rules.**

- **Written by the app that records the measure**, on create, and rewritten whole when the person
  changes the instrument of an existing measure. Setting `clientData.hdsInstrument` to `null` removes it.
- **It names a physical device, not the writer.** The app or connector that wrote the event is
  `createdBy`; an import from HealthKit or a connector does not set `hdsInstrument` unless it knows the
  device itself.
- **Measures only.** It is meaningful on events of a measured value (temperature, weight, blood pressure,
  …), not on answers, notes or self-reports.
- **`id` is the identity, `name` is a label.** Readers group and compare by `id`, and never parse or
  derive meaning from it. When the person renames an instrument, events already written keep the old
  `name`. **Interim, until the registry below exists:** a reader that shows the current name takes it from
  the most recent event with that `id`.
- **The `name` is visible to everyone who can read the measure.** It is free text from the person (it may
  say "Mum's thermometer"), so the app says so where the person names an instrument.
- Optional fields may be added later (for example the measurement site: oral, vaginal, wrist). A reader
  ignores fields it does not know.

**The default instrument of an item.** The person may keep one instrument as the one an item is measured
with ("always measure body temperature with the bedside thermometer"): the setting
`preferred-instrument-<itemKey>` (event type `settings/preferred-instrument`, content `{ itemKey, value }`, the
value an instrument `id`). It is a setting of the app that wrote it (hds-lib HDSSettings, on that app's
baseStream); the instrument `id` it names is account-level.

- **"She still has it"** means an instrument with that `id` is in the reader's list of her instruments: today the
  instruments found on her events and not forgotten on that device; later, the registry below. Then the entry
  form starts with it; otherwise the setting counts as none and the form starts with the instrument of her latest
  value of the item, as without it. A remember-it prompt may then be offered again and overwrite it.
- **A reader never clears it on its own** (a missing `id` may only be outside the events it loaded, or forgotten on
  another device): only the person's act clears it. A reader ignores a `value` that is not an `id` string, and
  never fails on it.
- **Only a named instrument** is kept, never "no instrument". It chooses nothing on an event already written.

**Not a registry.** The tag on each event is the source of truth today. An account-level list of the
person's instruments (one record per instrument, referenced by `id`) and a list of validated devices are a
planned follow-up; when they land, `id` is the key the events already carry, so nothing is migrated. The
default instrument of an item stays in its `preferred-instrument-<itemKey>` setting: a registry record carries
no per-item default, so it has one home.

### Cross-system mapping

| HDS | HL7 FHIR (R4 / R5) | Apple HealthKit |
|---|---|---|
| `hdsInstrument` (the object) | `Observation.device` → a `Device` resource | `HKObject.device` (`HKDevice`) |
| `id` | `Device.identifier` (a system local to the person's account) | `HKDevice.localIdentifier` |
| `name` | R4 `Device.deviceName` / R5 `Device.name`, with `type` = `patient-reported-name` | `HKDevice.name` |
| `brand` | `Device.manufacturer` | `HKDevice.manufacturer` |
| `model` | `Device.modelNumber` | `HKDevice.model` |
| *(writer)* `createdBy` | `Observation.performer` / `Provenance.agent` | `HKSourceRevision` (the writing app) |

The `name` is mapped as **`patient-reported-name`** rather than `user-friendly-name` because the person
chose it; FHIR's `user-friendly-name` is a manufacturer-assigned lay name. HealthKit keeps the writing app
(`HKSource`) and the device (`HKDevice`) apart, as HDS keeps `createdBy` and `hdsInstrument` apart: an
import that knows both should carry both.

---

## `clientData.related.<eventId>` — a link to another event

An event points at the events it derives from or answers, as a keyed object (Pryv's cross-reference
convention): one key per referenced event id, value `true`.

```json
{
  "streamIds": ["body-blood-serum-ferritin"],
  "type": "concentration/ug-l",
  "content": 48,
  "clientData": { "related": { "ckq3w8n1x0001": true } }
}
```

Here `ckq3w8n1x0001` is the document event (`file/xds-v1`, [DOCUMENTS.md](DOCUMENTS.md)) of the lab report the value
was read from or came with.

**Rules.**

- **The derived event points at its source**, never the other way: `related` is never set on a lab report for the
  values read from it. To find them, query events with `clientData.related.<reportId>` set. The document may also
  carry an index of them, `hdsDocumentValues` (4.26.0, [below](#clientdatahdsdocumentvalues--the-values-read-from-a-document)),
  for a reader that holds the document and wants its values without a query; `related` on each value stays the link.
- **`true` is the only value.** The kind of link follows from the two events' types (a value and a
  document: the document is where the value is reported, either because the value was read from it or because it
  came with it, as an imported result whose source delivered it with its report: a FHIR DiagnosticReport's `result`
  beside its `presentedForm`, plan 133, 4.65.0. The link says neither which nor whether anyone checked the value: a
  value read by a program carries `hdsExtraction`, and the document lists what she confirmed in `hdsDocumentValues`,
  which an importer never writes; an answer and a request: answers it; a procedure or a condition and the visit it
  happened during, `related` only: [ENCOUNTER.md](ENCOUNTER.md)). A link that needs more than that gets its
  own documented key.
- **Write the whole `related` object** when changing the set of links.
- **An event id held in content MUST be mirrored here.** When an eventType carries event ids in its content
  (`file/xds-v1` `supersedes[]`, `authors[].eventId`, `encounterId`; `encounter/visit-v1` `participants[].eventId`,
  `serviceProvider.eventId`; `provider/practitioner-v1` `organizations[].eventId`; `genetic-variant/coded-v1`
  `laboratory.eventId`; `message/hds-reader-v1` `inReplyTo` and `eventId`, [HDS-READER.md](HDS-READER.md);
  `message/hds-conversation-v1` `about`, `inReplyTo` and `written[].eventId`, [CONVERSATION.md](CONVERSATION.md);
  `correction/entry-v1` `entryId`, `about` and `replaces`, [CORRECTIONS.md](CORRECTIONS.md)), the writer sets
  `clientData.related.<eventId>: true` for each one, in the same create or update, so a cohort query finds the link
  without reading content. On an update, the key of an id that left the content is removed in the same call (write
  the whole `related` object). The content is the typed link (which field, which role); `related` is its index. If
  the two drift, the content is authoritative and the missing or stale keys are a writer bug. A measure (a number)
  has no place for an id: it keeps `related` only. A new eventType that carries an event id lists the field here.
  The id fields added with the encounter types carry the pattern `^[a-zA-Z0-9_-]+$`, so each id is a valid `related`
  path ([ENCOUNTER.md](ENCOUNTER.md#links)).
- **The kind of link is told apart by the event types only.** That holds while each pair of types has one kind of
  link; a second kind between the same types (a document appending to, or transforming, another besides replacing
  it) needs its own documented key.
- **A referenced event may be unreadable** by whoever reads the link: deleted, or on a stream the reader
  has no permission for. A reader shows the value without its source rather than failing.
- Event ids match the `clientData` query path grammar (`^[a-zA-Z0-9_-]+(\.[a-zA-Z0-9_-]+)*$`), so the
  link is queryable; see [QUESTIONNAIRE.md](QUESTIONNAIRE.md#cross-reference-convention--clientdatarelatedeventid-true).

**Cross-system.** FHIR `Observation.derivedFrom` (a reference to the `DocumentReference`, `Observation` or
`QuestionnaireResponse` it was derived from); for a questionnaire answer, the reference to the request. A value that
came with a report is, in FHIR, one of the report's `DiagnosticReport.result`; HDS stores no report event and renders
no DiagnosticReport, so the link to the document is all that is kept.

### An entry typed in answer to a connection's request

When the person types an entry because a connection (a doctor, a carer, a study) asked for it, the app that saves it
points at the request, so the conversation with that connection can show what she filled in for it, and nothing of
her everyday logging.

| She filled in | `related.<eventId>` points at |
|---|---|
| an item of a data set's one-off section (a FormSpec `permanent` section), from that connection's tasks | her accept event of that data set (`consent/accept-cmc`, the relationship's accept event id) |
| the item a connection's reminder asks for, from the reminder ("Fill in") | the reminder (`notification/alert-cmc`) on her collectors stream of that relationship |

- **Written by the app the person types it in**, at create, with any other `related` keys of the entry; when she
  changes an existing entry from the task or the reminder instead, the same update adds the key to the entry's
  `related` object, written whole. When the relationship's accept event is not known, no key is written. An app
  that updates the entry later keeps the key. An entry recorded otherwise (her daily logging, a recurring section, a
  device, an import) carries no such key, even when the item is one the connection reads.
- **Not retroactive.** Entries saved before an app wrote the key are not marked, and no app adds one from a guess.
- **The kind of link follows from the types**, as above: an entry and a `consent/accept-cmc` or a
  `notification/alert-cmc` event: answers it.
- **Visible to everyone who can read the entry**, like every `clientData` key: another reader sees that it points at
  some event, by its id, usually cannot read that event (it sits on the person's own CMC streams), and can tell that
  entries carrying the same id belong together. It carries no name and says nothing about who asked.
- **A reader finds the answers to one connection** among the entries it reads, by the keys of that relationship's
  accept events and reminders (ids in the person's account, not the connection's own copies), or with `events.get`
  `clientData: [{ "path": "related.<eventId>", "eq": true }]`, one call per id. The accept event keeps its id when the
  person accepts an updated data set (its copy of the data set is updated in place), so the link holds.

---

## `clientData.hdsTextFormat` — markdown text

4.43.0. The free text an event holds is markdown, not plain text.

```json
{
  "streamIds": ["my-app-notes"],
  "type": "note/txt",
  "content": "Next review: **day 12** of your cycle.",
  "clientData": { "hdsTextFormat": "text/markdown" }
}
```

| Value | The text is |
|---|---|
| `text/markdown` | CommonMark (the media type of RFC 7763) |
| absent, or any other value | plain text |

**Which text it formats** is set per eventType, and only these:

| eventType | The text |
|---|---|
| `note/txt` | `content` |
| `correction/entry-v1` | `content.comment` ([CORRECTIONS.md](CORRECTIONS.md)) |

**Rules.**

- **Written by the app that writes the text,** when the text is markdown, and removed (`null`) when an edit makes it
  plain.
- **Rendering stays safe.** A reader that renders it renders no raw HTML, loads no remote image (a remote image tells
  its host that she opened the text), allows links to `http`, `https` and `mailto` only, always with their destination
  visible, and shows no link preview.
- **A reader that does not render markdown shows the text as it is**: markdown reads as text.
- **Not everywhere.** A conversation answer's `note` and the chat stay plain text ([CONVERSATION.md](CONVERSATION.md)):
  the key is ignored on any eventType not listed above. A new one is added to this table, in a minor release.

**Cross-system.** FHIR `Annotation.text` is markdown already; a plain text rendered there needs no change. HealthKit has
no text field for it.

---

## `clientData.sourceKey` — the identity of an imported record

An importer or a bridge tags each event it writes with the identity of the record it came from, so that
running it again updates that event instead of writing a duplicate, and so that its whole import can be
found and removed (site-agents#33).

```json
{
  "streamIds": ["body-blood-serum-ferritin"],
  "type": "concentration/ug-l",
  "content": 48,
  "clientData": { "sourceKey": "healthfiles:lab:2024-03-12-ferritin" }
}
```

**Format:** `<tool>:<kind>:<id>`.

| Part | Meaning |
|---|---|
| `<tool>` | The importer, a stable lowercase name without `:` (`healthfiles`, `cyclefem`, `femm`). Every key the tool writes starts with `<tool>:`. |
| `<kind>` | The kind of source record (`lab`, `letter`, `day`, `cycle`). |
| `<id>` | The record's own identity in the source, stable from one run to the next. It may contain `:` (the bridges append the field: `femm:day:2026-03-02:mucus`). |

**Rules.**

- **Same source record, same key, on every run.** Derive it from the source, never from the run (no
  timestamps of the import, no counters).
- **One event per key** within an account. A re-run looks the key up, trashed events included
  (`state: 'all'`), and updates that event.
- **A re-run never restores what the person removed.** A trashed event keeps its key and is left trashed; it
  is not updated back to life nor written again. An event deleted for good can no longer be found by its key,
  so a re-run writes it again: that is accepted, and an importer that must avoid it keeps its own list of the
  keys it wrote.
- **A re-run never overwrites a curated value** (4.59.0): an event that carries `clientData.hdsCuration` is left as
  it is ([below](#clientdatahdscuration--a-third-party-curated-a-value-4590)).
- **No identifying data in the key.** It is visible to everyone who can read the event: no names,
  insurance or national numbers.
- **Bare name.** `sourceKey` predates the `hds` prefix (the bridges have always written it) and keeps it.

**Finding events by key.** `events.get` filters on `clientData`:
`clientData: [{ "path": "sourceKey", "eq": "<key>" }]` finds one record, and
`clientData: [{ "path": "sourceKey", "prefix": "<tool>:" }]` finds a whole import. The full re-run and
removal contract for bulk importers (dedicated access, scoped permissions, write order) is on the agents
site: <https://agents.datasafe.dev/llms-full.txt>, § "5f".

**Cross-system.** FHIR `Resource.identifier` with a `system` naming the tool; HealthKit
`HKMetadataKeyExternalUUID`, or `HKMetadataKeySyncIdentifier` (which HealthKit requires together with
`HKMetadataKeySyncVersion`).

### `clientData.hdsFileSourceKeys`: the files of an imported document (4.68.0)

An importer that keys a document on its files ([DOCUMENTS.md § FHIR](DOCUMENTS.md#fhir-documentreference-and-binary-420):
one document per file, the key file's key as its `sourceKey`) sees the same document again under another set of
files: a report's renditions in another order, or a later pull that no longer names the key file. `sourceKey` holds
one key, so a run naming only another of the document's files would miss it and write a second document. This key
records the keys of all the files known to be this document.

```json
{
  "streamIds": ["documents"],
  "type": "file/xds-v1",
  "clientData": {
    "sourceKey": "ehrbridge:Binary:src1/XR-197198634",
    "hdsFileSourceKeys": {
      "87aeab614690065a5d58dff92e942dfea7d6bd762bbc8c5e1cc0723ba6e2fb38": "ehrbridge:Binary:src1/XR-197198634",
      "3bbf01183353a90c36e251c6ff6fe655d0a1292020f7f242b0b0465902e32e3c": "ehrbridge:Binary:src1/TR-197198634",
      "8f5537ec80d6be29e9d133aa022ca5ecb3d41922c3fdcb6c1151764d2a93cc42": "ehrbridge:Binary:src1/XML-197198634"
    }
  }
}
```

- **Meaning.** The files known to be this document. An entry does not mean the file is attached to the event: the
  map names the files a source delivered as this document, and the attachments are whatever the event holds now.
- **Shape.** One entry per file: the value is the file's `sourceKey` (the key the importer would give a document
  keyed on that file alone, `<tool>:Binary:<source>/<id>` or `<tool>:sha256:<hex>` for a FHIR file), the property name
  the lowercase hex SHA-256 of the value's UTF-8 bytes. At least 1 entry, at most 50; a value of at most 256
  characters. Schema `json-schemas/hds-file-source-keys.json` (source `src/schemas/clientDataKeys.js`, tests
  `[FSK-*]`). The schema cannot check that a name is its value's hash: a mismatch is a writer bug, and a reader trusts
  the value.
- **Charset.** A value is printable ASCII without spaces (`!` to `~`), `<tool>:<kind>:<id>` with `<tool>` lowercase:
  narrower than `sourceKey`, which states no charset. An importer whose ids hold other characters encodes them (for
  example percent-encoding) and writes the same spelling in `sourceKey`.
- **Why a hash.** `events.get` reaches a `clientData` value only through object keys made of `[a-zA-Z0-9_:-]`: it
  does not look into arrays, and a file's `sourceKey` holds `/`, and `.` when the FHIR id has one. An array of keys
  could not be searched, and a map keyed by attachment id could only be searched by someone who already knows the
  event. The hash is a fixed-length, searchable spelling of the key; the value keeps the key readable.
- **`sourceKey` is unchanged.** It stays the document's identity (the key file's key). It is one of the values when
  the map was created by the tool that wrote `sourceKey`; a tool that creates the map on its own older event includes
  that `sourceKey`. The rules of `sourceKey` apply to every value: no identifying data, the same file gives the same
  key on every run.
- **Who writes it.** The importer, in the same create as `sourceKey`, on every document it keys on its files, one
  file included. On a later run that finds the document, by its keys or by `uniqueId` (a DiagnosticReport's document
  has no `uniqueId`, its DocumentReference twin may), it adds the keys of the candidate's files the map lacks, writing
  the whole object (re-read just before, as for `hdsPrintedIn`). **A tool adds only entries with its own `<tool>:`
  prefix** and never changes or removes another tool's. It never removes an entry and never changes `sourceKey`. Her
  app never writes it and keeps it on an update (`events.update` merges `clientData`).
- **At most 50 entries.** At 50 the importer adds nothing, evicts nothing, and counts it in its run report. A
  candidate with more than 50 files writes its key file's key first, then the others in sorted key order, up to 50.
- **Finding a document by any of its files.** For a candidate whose files have the keys `k1 … kn`, with `types:
  ['file/xds-v1']` and `state: 'all'`, the importer makes the call `clientData: [{ "path": "sourceKey", "in": ["k1",
  "…", "kn"] }]` (it also finds a document written before 4.68.0) and, for every `ki`, the call
  `clientData: [{ "path": "hdsFileSourceKeys.<sha256 hex of ki>", "eq": "ki" }]`. **It takes the union of all the
  hits and chooses the oldest `created`**, never merged, so the result depends neither on the order of the files nor
  on the order of the calls. The platform takes at most 100 `in` values: with more keys the `sourceKey` call is split.
  No stream filter: a document she filed is still found. When none is found, the
  `uniqueId` lookup of [DOCUMENTS.md](DOCUMENTS.md#filexds-v1), as before.
- **A document written before 4.68.0** has no map. It is found by `sourceKey` when a run names its key file, and that
  run adds the map; until then a run naming only another of its files still writes a second document.
- **A trashed document** is found like any other. Its keys are still added on a hit, so a later pull naming only a
  newer file of it does not write it again; it stays trashed and is never restored.
- **She deletes a file or files the document.** Deleting an attachment leaves its entry, so a pull naming that file
  finds the document instead of writing a second one. A run never adds a file to a found document (DOCUMENTS.md § A
  document already held), so a file she deleted is not attached again. Filing moves the event between streams and
  leaves `clientData` as it is.
- **Files shared by two documents.** A `<tool>:sha256:<hex>` key names bytes, with no source: identical bytes in two
  reports (a boilerplate page, a logo sent as its own file) make them one document, across pulls as within one.
- **Visible.** Every reader of the event, and each contact the document is shared with, sees the map. It keeps the
  key of a file she deleted, with its source id. A `sha256:` value is a fingerprint of the file's content: anyone
  holding the same file can tell it is this one. `<source>` is an opaque id the importer gives the server, never its
  URL or name.
- **Not rendered to FHIR:** an index for importers, nothing a reader of the document needs.

---


## Values read from a document by a program

A program that reads values from a document (a lab report photographed, scanned or downloaded) writes each value
the person confirmed as an ordinary event on its item, linked to the document by `clientData.related.<document event
id>` and identified by `clientData.sourceKey` (its `<tool>` is the program's `engine` id; the HDS Reader's is
`hds-reader`; in a conversation the person's app writes the value and builds the key as
`<engine>:document:<document event id>:<candidateId>`, [CONVERSATION.md](CONVERSATION.md#writing-a-value)). Two keys say how it was read, so a reader can show the person where the value came from and an audit
can tell which program and knowledge base produced it. The HDS Reader is the first writer
([HDS-READER.md](HDS-READER.md)); the keys name no program and any reader of documents may write them.

```json
{
  "streamIds": ["body-blood-serum-ferritin"],
  "type": "concentration/ug-l",
  "content": 48,
  "time": 1773316800,
  "clientData": {
    "related": { "ckq3w8n1x0001": true },
    "hdsTimePrecision": "day",
    "hdsRefRange": { "lowerLimit": 30, "upperLimit": 400, "text": "30 - 400" },
    "hdsSourceAnchor": { "eventId": "ckq3w8n1x0001", "attachmentId": "ckq3w8n1x0001a", "page": 1, "bbox": [8.5, 41.2, 83, 2.1] },
    "hdsExtraction": { "engine": "hds-reader", "engineVersion": "0.2.0", "kbVersion": "0.4.0", "backend": "text-layer", "confirmedBy": "person" }
  }
}
```

Both are closed objects. Their JSON Schemas (draft-04 and draft-07) are published with the pack as
`json-schemas/hds-source-anchor.json` and `json-schemas/hds-extraction.json` (source `src/schemas/clientDataKeys.js`,
tests `[RDR-KEY-*]`); the dialogue type `message/hds-reader-v1` inlines the same shapes. Compile them as draft-07 (or
draft-04), not 2020-12: the box's tuple `items` array means something else there.

**Content-free, by shape, as far as writers conform.** Neither key may carry document text, a value, a date, a
person's or practitioner's name, or an identifier that leads to one: every field is a number, a code, an id or a
version. Nothing on the platform validates `clientData`, so the shape is enforced by conforming writers, which
validate against the published schemas before writing and carry conformance tests for it. What the document prints
stays in the document (and, while the reading is in progress, on the dialogue events, which are the person's).

**No printed value here.** Values are stored as printed (BLOOD-CHEMISTRY.md § Units), so these keys hold none. The one
exception, an exact power-of-ten rescale an item lists in `number.rescale` (4.100.0; 25 items since 4.101.0), keeps the
printed value and unit under a key of its own, never in `hdsExtraction`:
[`hdsRescaledFrom`](#clientdatahdsrescaledfrom--the-printed-value-and-unit-of-a-rescaled-value-41010) (4.101.0).

### `clientData.hdsSourceAnchor` — where a value is printed in its document

| Field | Type | Required | Meaning |
|---|---|---|---|
| `eventId` | string, `^[a-zA-Z0-9_-]+$`, ≤ 64 | no (4.25.0) | The id of the `file/xds-v1` document event: the one `clientData.related` names, which stays there for queries. Absent on anchors written before 4.25.0. |
| `attachmentId` | string, `^[a-zA-Z0-9_-]+$`, ≤ 64 | yes | The id of the document event's attachment (Pryv `attachments[].id`) the value was read from. |
| `page` | integer ≥ 1 | yes | The page **within that attachment**, from 1; an image is page 1. |
| `bbox` | 4 numbers, each 0..100 | no | `[x, y, width, height]` of the printed line the value was read from, in **percent of the page as displayed**: `x` and `width` of the page width, `y` and `height` of its height, origin at the **top left**. For a PDF, the page as displayed is its CropBox after its `/Rotate`; for an image, the image after its orientation (EXIF) is applied. |

The anchor names the attachment because a document event may hold its pages as several attachments.

**One module, self-contained.** `{ eventId, attachmentId, page, bbox? }` says, on its own, which zone of which
document a thing points at: whoever may read both the event that carries it and the document finds the zone from the
anchor alone. Any event that points at a zone of a document uses this one shape, under this key: a value read from
it, a note about it, a conversation item (CONVERSATION.md: a proposed value's `anchor`, an `is-this-yours` question's
`context.anchor`).

**Rules.**

- **It points into the one document the event is related to.** Written only on an event whose `clientData.related`
  names exactly one `file/xds-v1` event; the anchor is in that document's attachment `attachmentId`. Writers set
  `eventId` to that document (from 4.25.0), and `eventId` MUST be a key of `clientData.related`: a reader ignores an
  anchor whose `eventId` is not, without fetching anything. A reader takes the document from `eventId` when present,
  else from `related`. An event linked to no document, or to several, carries no anchor.
- **A box only when the reader trusts it.** Without one, the anchor is `{ attachmentId, page }`: no box rather than a
  doubtful one. Writers keep `x + width ≤ 100` and `y + height ≤ 100`, width and height above 0, and round to two
  decimals.
- **Nothing of the line.** No text, no value, no OCR output: the box says where to look, the document says what is
  there. A reader renders the crop from the document itself. When it cannot read the document (deleted, or on a
  stream it has no permission for), or the document has no attachment `attachmentId`, it ignores the anchor.
- **It does not follow a replacement.** A document that supersedes another is a new event; values read from the older
  one keep their anchor into it.
- **Written by the program that read the value**, at create (4.64.0: or copied by her app from a contact's checked
  `add`). An app that moves the value to another document's
  reading writes the new anchor with the new `related` link, or removes it.

**Cross-system.** No FHIR or HealthKit element holds a position in a document. The link to the document could render
as `Observation.derivedFrom` (from `related`, which FHIR-MAPPING.md does not render today); the box could then be a
fragment on the file in the style of W3C Media Fragments, `Binary/<eventId>.<fileId>#page=<page>&xywh=percent:<x>,<y>,<width>,<height>`
(`<fileId>` is `attachmentId`, as FHIR-MAPPING.md names it; `page=` comes from the PDF fragment identifiers of
RFC 8118, and Media Fragments' `xywh` takes integers, so the percentages are rounded there).

### `clientData.hdsSourceGrid` — the box of a dated grid (4.51.0)

| Field | Type | Required | Meaning |
|---|---|---|---|
| `row` | integer 1..99 | yes | The grid's row on its page, from the top, from 1, every printed row counted, the empty ones too. |
| `column` | integer 1..99 | yes | The box's printed column number. |

The proposed value's `grid`, copied as it is ([CONVERSATION.md § A dated grid](CONVERSATION.md#a-dated-grid-4360));
closed (schema `json-schemas/hds-source-grid.json`), nothing of what is written in the box.

```json
{
  "streamIds": ["fertility-cycles-peak-day"],
  "type": "activity/plain",
  "content": null,
  "time": 1773316800,
  "clientData": {
    "related": { "ckq3w8n1x0002": true },
    "hdsTimePrecision": "day",
    "sourceKey": "hds-reader:document:ckq3w8n1x0002:c-91be04d7",
    "hdsSourceAnchor": { "eventId": "ckq3w8n1x0002", "attachmentId": "ckq3w8n1x0002a", "page": 1, "bbox": [40.6, 22.4, 2.5, 12.9] },
    "hdsSourceGrid": { "row": 2, "column": 14 },
    "hdsExtraction": { "engine": "hds-reader", "engineVersion": "0.9.0", "kbVersion": "0.4.0", "backend": "bedrock:sonnet", "confirmedBy": "person" }
  }
}
```

**Rules.**

- **With `hdsSourceAnchor`, never without it.** Her app writes it with the anchor (the page is the anchor's) on a value
  written from a dated-grid proposal. A reader ignores it on an event with no anchor. **Removed with the anchor, and
  whenever the anchor is rewritten.** Also (4.64.0) on a contact's `correction/entry-v1` `add` beside its anchor, and
  on the entry her app writes from it ([CORRECTIONS.md § A value a contact
  checked](CORRECTIONS.md#a-value-a-contact-checked-provenance-on-an-add-4640)).
- **Only from `grid`.** A value from a table read per column (`column`, an index from the left) or dated per page carries
  none; `column` is never copied here.
- **The row is identified** by the anchor's `eventId`, `attachmentId` and `page`, and `row`; a reader uses these ids
  even when it cannot read the document.
- **Where it was read, not which day it is.** A reader places a value by `row` and `column`, and shows its day from the
  event's `time`. The two may disagree after a correction of its `time`: the box stays, and a reader never derives a
  row's days from one value alone. No date is stored here.
- **Drawing.** A reader draws the values that carry it and lists the others without a box; it never infers a box from
  `time`.
- **Readers tolerate.** A reader reads `row` and `column` and ignores a field it does not know; the schema stays closed
  for writers.
- **Kept on a correction**, in both cases: her `correct` answer before the value is written (the grid is still copied,
  with `hdsExtraction.corrected`), and applying a `correction/entry-v1` `change` to the entry (the entry keeps it,
  [CORRECTIONS.md](CORRECTIONS.md)); and on a third party's curation (`hdsCuration`, 4.59.0). **Not retroactive:** a value written before 4.51.0 has none.
- Not in `hdsSourceAnchor` (a closed shape, one module for any zone of a document) and not in `sourceKey` (an identity).

**Cross-system.** Not rendered.

### `clientData.hdsExtraction` — which program read a value, and who confirmed it

| Field | Type | Required | Meaning |
|---|---|---|---|
| `engine` | string, `^[a-z][a-z0-9]*(-[a-z0-9]+)*$`, ≤ 64 | yes | The stable id of the reading program (`hds-reader`): the `<tool>` of the `sourceKey` it writes. |
| `engineVersion` | semver, optional pre-release, ≤ 64 | yes | The program's version (`0.2.0`, `0.3.0-rc.1`). |
| `kbVersion` | semver `MAJOR.MINOR.PATCH`, ≤ 32 | yes | The version of the knowledge-base pack the program used to read and map the line. |
| `backend` | string, `^[A-Za-z0-9][A-Za-z0-9._:/+-]*$`, ≤ 128 | yes | An **opaque** id of the program's backend configuration record that read the printed line, never parsed: for example `<runtime>:<model>` (`ollama:qwen2.5vl:7b`), or `text-layer` when no backend ran (a born-digital PDF's text read deterministically). No spaces; never a URL, a host name, a device name or a user name. |
| `confirmedBy` | `person` \| `delegate` \| `contact` | yes | The **role** of who confirmed the value before it was written: `person`, the account holder, from her own app; `delegate` (4.63.0), an account delegate acting for her account (an HDS app in a managed session); the event is created with [`hdsCuration`](#confirm-her-delegate-confirmed-a-value-before-it-was-written-4630) `activity: confirm` and the role the delegate declared, and a reader may meet `delegate` without it once she kept the value or anyone edited it; `contact` (4.64.0), a contact checked the value and handed it over as a `correction/entry-v1` `add` carrying the key, which her app copies as it is when she applies it, with [`hdsCuration`](#a-contact-checked-a-value-she-applied-4640) `confirm`, `appliedBy: person`; a reader may meet `contact` without it once she kept the value or anyone edited it. |
| `corrected` | `true` | no | The person, her delegate (4.63.0) or the contact (4.64.0) changed the value, the item or the unit before it was written. Absent otherwise. |

**Rules.**

- **Written only after a confirmation.** The key is written on a value the person, her delegate (4.63.0) or a contact
  (4.64.0) confirmed, so it always names a role. A value written with no confirmation carries no `hdsExtraction`.
- **A role, never an identity.** No name, no account id, no username. The writing access is already the event's
  `createdBy`; who answered is on the dialogue, on the person's own account. `confirmedBy` is the program's claim, and
  can be checked against the dialogue's answer events; with `contact` (4.64.0) it is the contact's claim, copied by
  her app, and the dialogue is not on her account.
- **Ids and versions only.** No prompt, no model output, no confidence, no document text. A correction is the value
  itself (or its item, or its unit), with `corrected: true`.
- **`backend` names a configuration, not a place or a person.** It is never a URL, a host name, a device name or a user
  name, even where the pattern would let one through: `ollama:qwen2.5vl:7b` conforms; `https://gpu1.lab.example/v1`,
  `annas-macbook` or `ollama:anna` do not.
- **What the versions audit.** The mapping from a printed line to an item is decided by the knowledge base, never by
  the backend, so `kbVersion` is what audits it; `backend` audits the reading of the line. `kbVersion` does not cover
  the person's own private corrections that the program may also apply (its private overlay, on her account).
- **As created.** The program writes under `create-only` and cannot update the event. When the event's `modifiedBy`
  differs from its `createdBy`, or when the event carries `hdsCuration` (4.59.0) other than a `confirm` written at
  create (4.63.0, 4.64.0), the key describes the event as it was created: a reader presents it as "originally read by".
- **A role list that grows by addition.** A reader that meets a `confirmedBy` it does not know shows the value as
  confirmed, without naming the role.
- **`person` is hers only (4.63.0).** A value confirmed in a managed session is `delegate`, whatever the delegate's
  role; a parent who manages a child's account is a delegate too. A value a contact checked is `contact` (4.64.0), on
  the contact's `add` and on the entry she applies from it, even though her app writes the entry. The professional
  role, when there is one, is in `hdsCuration.role` (or the correction's `authorRole`), not here.

**Cross-system.** A FHIR export may later render it as a `Provenance` (the program as an agent of type `assembler`, the
role as a `verifier`); not exported today.

### `clientData.hdsDocumentValues` — the values read from a document

On a document event (`file/xds-v1`), 4.26.0: an index of her value events read from it, keyed by event id, each with
its role. Her app writes it when a conversation settles values of the document
([CONVERSATION.md](CONVERSATION.md#writing-a-value)), so the document's view lists them without a query. A value she
already had that the document also prints is not listed here: it carries the link itself,
[`hdsPrintedIn`](#clientdatahdsprintedineventid--a-document-that-prints-a-value-she-already-had).

```json
{
  "streamIds": ["documents"],
  "type": "file/xds-v1",
  "clientData": {
    "hdsDocumentValues": { "ckq3w8n1x0020": "source", "ckq3w8n1x0021": "source" }
  }
}
```

| Role | The event | Its own link |
|---|---|---|
| `source` | was read from this document and written from it: confirmed or corrected from a proposed value, or (4.64.0) applied from a contact's checked `add` about it | `clientData.related.<document event id>`, its `sourceKey` (`<engine>:document:<document event id>:<candidateId>`) when written from her conversation, and its `hdsSourceAnchor` |

Schema: `json-schemas/hds-document-values.json` (source `src/schemas/clientDataKeys.js`). Keys are event ids
(`^[a-zA-Z0-9_-]{1,64}$`, a `clientData` query path), at most 1000 entries.

**Rules.**

- **An index, not the link.** `related` on the value is authoritative: when the two disagree, the value's `related`
  wins and the entry is stale. A lost entry is rebuilt from the `written` entries of the document's answers, or by
  querying `related.<document event id>`.
- **Written by her app only**, with her token or, in a managed session, her account delegate's (4.63.0), never by a
  contact, and only for events of her account. It writes the whole object (`events.update` merges `clientData` keys, not their contents), re-reading the document just before.
- **Dangling ids are expected.** A value can be deleted, trashed or moved to another document after it was listed. A
  reader skips an id it cannot read, one that is deleted or trashed, an entry whose event's `related` does not name the
  document, and an entry whose role it does not know; none of these is an error. Her app drops the dangling entries it
  finds the next time it writes the object; it does not sweep for them.
- **Removed with what it lists.** When her app deletes values written from the document (a `not-mine`), it removes their
  entries. A document's own deletion takes the index with it.
- **Visible to every reader of the document**, including each contact it is shared with: ids of the values written
  from it, which that contact already holds in her answers' `written`, and a role. Nothing new about her record.
- **A role list that grows by addition.** A new role is a minor release; a reader skips one it does not know.

### `clientData.hdsPrintedIn.<eventId>` — a document that prints a value she already had

On a value event, 4.26.0: the documents that print this value, though it was not read from them. When her
conversation finds that a proposed value is already in her record (an automatic `duplicate`, CONVERSATION.md § A value
she already has), her app adds the document to the event it matched, so the document's view lists that value too:
found in this document, not sourced from it.

```json
{
  "streamIds": ["body-blood-serum-ferritin"],
  "type": "concentration/ug-l",
  "content": 48,
  "clientData": { "hdsPrintedIn": { "ckq3w8n1x0001": true } }
}
```

Schema: `json-schemas/hds-printed-in.json`. One key per document event id, value `true`, at most 100.

**Rules.**

- **Not its source.** The value keeps its own `related`, `sourceKey`, `hdsSourceAnchor` and `hdsExtraction`;
  `hdsPrintedIn` never names the document it was read from, and a reader never shows it as read from these documents.
- **Written by her app only**, with her token or, in a managed session, her account delegate's (4.63.0), on events of
  her own record; `events.update` merges `clientData`
  keys, not their contents, so it writes the whole `hdsPrintedIn` object, re-reading the event just before. The event's `modified`
  changes; nothing else of it does.
- **Finding them.** The document's view queries `events.get` with
  `clientData: [{ "path": "hdsPrintedIn.<document event id>", "eq": true }]`, the same `clientData` filter as for
  `related.<eventId>` and `sourceKey` above (one call; the ids are query paths).
- **Removed** from the event when the document is `not-mine` (her app queries the key, then removes the document's
  entry, `null` when none is left). A reader ignores an entry whose document it cannot read or that is gone.
- **Visible to every reader of the value**, like `related`: a document id, usually unreadable to them. It names no
  contact, and the document's own readers learn nothing of it: 4.25.0's "never which event" holds (CONVERSATION.md R3).

**Cross-system.** FHIR has no reverse link on `DocumentReference`; the values' `Observation.derivedFrom` (from
`related`) is the forward one. Neither `hdsDocumentValues` nor `hdsPrintedIn` is rendered today.

### `clientData.hdsRescaledFrom` — the printed value and unit of a rescaled value (4.101.0)

On a value its writer rescaled by an entry of its item's `number.rescale`
([BLOOD-CHEMISTRY.md § Units](BLOOD-CHEMISTRY.md#units), "Store as printed"): the figure and the unit as printed,
before the decimal shift. A French report prints total cholesterol as `1,85 g/L`; the item offers mg/dL and mmol/L and
lists `{ from: g/L, to: concentration/mg-dl, factor: 100 }`, so the value is stored as 185 mg/dL, and what was printed
is kept here.

```json
{
  "streamIds": ["body-blood-serum-cholesterol-total"],
  "type": "concentration/mg-dl",
  "content": 185,
  "time": 1773316800,
  "clientData": {
    "related": { "ckq3w8n1x0001": true },
    "hdsTimePrecision": "day",
    "sourceKey": "hds-reader:document:ckq3w8n1x0001:c-5b1d00e2",
    "hdsRefRange": { "lowerLimit": 150, "upperLimit": 200, "text": "1,50 - 2,00" },
    "hdsSourceAnchor": { "eventId": "ckq3w8n1x0001", "attachmentId": "ckq3w8n1x0001a", "page": 1, "bbox": [8.5, 44.6, 83, 2.1] },
    "hdsExtraction": { "engine": "hds-reader", "engineVersion": "0.9.0", "kbVersion": "0.4.0", "backend": "text-layer", "confirmedBy": "person" },
    "hdsRescaledFrom": { "value": 1.85, "unit": "g/L" }
  }
}
```

| Field | Type | Required | Meaning |
|---|---|---|---|
| `value` | number | yes | The figure as printed, dot decimal, before the shift. With `hdsComparator`, the printed limit. |
| `unit` | string, a UCUM code (printable ASCII, no space), ≤ 64 | yes | The UCUM code of the unit as printed (`ug/L` for a print in µg/L; `ng/L` stays `ng/L`). It reads as the `from` of the entry applied. |

Closed (schema `json-schemas/hds-rescaled-from.json`, tests `[RSF-*]`). No factor (it follows from the two units and
the item's list) and no version field. The shared test vectors `test-vectors/rescale.json` (tests `[RSV-*]`) hold the
decimal shift, the UCUM readings, the reader's check and whole printed lines with the event stored.

**Rules.**

- **Only on a rescaled value.** Written exactly when the writer applied an entry of the item's list, so `type` is that
  entry's `to`. Never on a value stored as printed (its type is its printed unit), never on a `lab-result/coded-v1`
  result (always stored as printed), never for a conversion between the item's own units (`unitConversions` is for
  reading).
- **The invariant.** Let 10^k be the factor of the entry whose `from` reads as `unit` (hds-lib `ucumUnitKey`, the
  importer's reading) and whose `to` is the event's `type`. Then `content` is `value` with its decimal point moved k
  places on its digits: `Number(shiftDecimal(String(value), k)) === content`. `shiftDecimal` works on the decimal
  text, exponent form included (`String(1e-7)` is `1e-7`); never a float product (1.15 × 100 is 114.99999999999999).
- **`content` wins.** The stored value is authoritative, and the key never yields a value. A reader that shows
  "printed …" on a stored event MUST first check that an entry of the item's list has a `from` that reads as `unit`
  and a `to` equal to `type`, and that the invariant holds; when the check fails it ignores the key. The same check
  decides whether a proposal carrying the key is confirmable ([CONVERSATION.md R9](CONVERSATION.md#rules)).
- **`unit` is the unit as printed.** It is the UCUM code of the printed unit, not the entry's `from`: a free T4
  printed `11 ng/L` keeps `ng/L` though the item's entry is written `pg/mL`. The entry only fixes the spelling a print
  takes in UCUM (`µg/L` is `ug/L`, `g/l` may be `g/L`). Readers compare by reading, never by the string (`g/l` reads
  as `g/L`, `ng/mL` as `ug/L`).
- **Limits and comparator.** `hdsRefRange` limits are shifted by the same k, on their printed digits, and `text` stays
  exactly as printed; a range printed in a third unit stays `text` only. With `hdsComparator`, `content` holds the
  shifted limit and `value` the printed one; the comparator is kept (a positive factor keeps the order), `description`
  keeps the printed result, `hdsFlag` and `hdsInterpretation` are unaffected
  ([BLOOD-CHEMISTRY.md](BLOOD-CHEMISTRY.md#the-printed-reference-range-flag-and-interpretation-of-one-result)).
- **Stale key.** `events.update` merges `clientData` by key, so the key survives an edit unless it is removed: **any
  writer that changes `type`, `content` or `streamIds` (the item) writes `hdsRescaledFrom: null`**: a curation
  (`hdsCuration`), an applied correction, her `correct` on the stored scale, an edit in a form. The one exception is a
  correction she types in the printed unit ([CONVERSATION.md § Answers](CONVERSATION.md#answers-by-what-they-answer),
  `correct`): her app shifts her figure through the same entry and rewrites the key with it. Nulling the key is a side
  effect of the change: it does not count as `clientData` in `hdsCuration.changed`. A write of other `clientData` keys
  leaves it.
- **Restore my value** ([§ `hdsCuration`](#clientdatahdscuration--a-third-party-curated-a-value-4590)): her app writes
  that version's `hdsRescaledFrom` back with it (the key it carried, or `null` when it carried none).
- **A contact's checked `add`** (4.64.0): the `add` may carry the key beside `hdsExtraction`, and her app copies it
  when she applies the `add` as it is, under the check above
  ([CORRECTIONS.md § A value a contact checked](CORRECTIONS.md#a-value-a-contact-checked-provenance-on-an-add-4640)).
  A value the contact handed over corrected (`handed-over-corrected`) carries none.
- **Writers.** In a conversation the contact proposes it in `proposal.clientData` (`message/hds-conversation-v1`
  only; the superseded `message/hds-reader-v1` does not carry it) and her app copies it
  ([CONVERSATION.md § Writing a value](CONVERSATION.md#writing-a-value)). A FHIR importer may apply an item's list,
  shifting the decimal text of the delivered value. Manual entry forms do not rescale (4.101.0).
- **A scaled-quantity item: two valid paths to one stored value** (4.107.0, `body-height`). Its FHIR block renders
  `length/m` in `cm` (× 100), and its list holds `{ from: cm, to: length/m, factor: 0.01 }`. A FHIR `175 cm` is the
  item's own rendering, divided by the block's factor on import: it lands as `1.75` on `length/m` **with no key** (a
  scaled export, not a rescale). A **print** of `175 cm` (a report, a letter) is rescaled by the list: it lands as
  `1.75` on `length/m` **with** `hdsRescaledFrom: { value: 175, unit: "cm" }`. Both are right, and a reader never
  treats a height without the key as unchecked or one with it as converted. A print in `m` is stored as printed (the
  unit `length/m` stores), with no key; a writer matches a print against the unit each option **stores**, never
  against the block's rendered unit (`cm` stored as 175 on `length/m` would be a hundredfold error).
- **Readers show it** beside the value ("printed 1.85 g/L"), only after the check. **Visible to every reader of the
  value**, like the value: a figure and a unit, nothing beyond the value itself.

**Cross-system.** Not rendered: a FHIR export carries the stored value and unit.

---

## `clientData.hdsCuration` — a third party curated a value (4.59.0)

On a value event: a professional, under her consent, corrected the value, and the event's current version is the
result. **The value she had is not here: it is the version the event history keeps** (Pryv `events.getOne` with
`includeHistory`), at `replacesModified`. The key describes the current version only. The shape follows FHIR:
`Observation.status` `corrected` and a `Provenance` (activity, agent role, reason, recorded, entity `revision`).

| Field | Type | Required | Meaning |
|---|---|---|---|
| `activity` | `correct` \| `confirm` | yes | `correct`: the value was wrong and this version fixes it. `confirm` (4.63.0): her account delegate confirmed the value before it was written ([below](#confirm-her-delegate-confirmed-a-value-before-it-was-written-4630)); its fields differ, as the schema's third branch says; with `appliedBy: person` (4.64.0), a contact checked the value and she applied it ([below](#a-contact-checked-a-value-she-applied-4640)), the fourth branch. The list grows by addition (`amend`, `verify`, `retract` reserved). |
| `role` | a `professional-role` key | yes | The curator's role ([CORRECTIONS.md § The author's role](CORRECTIONS.md#the-authors-role)). Never a name or an identifier. |
| `appliedBy` | `curator` \| `person` | yes | `curator`: the third party wrote this version with its own access. `person`: her app applied the third party's `correction/entry-v1` (a `change` with `correct`; 4.64.0, a checked `add` with `confirm`). |
| `accessId` | string, `^[a-zA-Z0-9_-]+$`, ≤ 64 | with `curator`, only | The access that wrote this version (the event's `modifiedBy` then; with `confirm`, its `createdBy`). Her app resolves a name from it; no name is stored. |
| `recorded` | number ≥ 0 | yes | When this version was written, Unix seconds. |
| `reason` | `misread` \| `entry-error` \| `method-rule` \| `date-misplaced` \| `other` | with `correct` | `misread`: the program or the reading was wrong; `entry-error`: she typed or picked it wrong; `method-rule`: a rule of the method gives another value; `date-misplaced`: it belongs on another moment. |
| `changed` | 1 to 6 of `type`, `content`, `time`, `duration`, `streamIds`, `clientData`; empty with `confirm` | yes | The fields that differ from the version replaced (`clientData`: a key a correction may change, such as `hdsComparator` or `hdsTimePrecision`). A reader ignores an entry it does not know. |
| `replacesModified` | number ≥ 0 | with `curator` and `correct` | The `modified` of the version replaced: the key into the history. Optional with `person`; never with `confirm`. |
| `basedOn` | string, `^[a-zA-Z0-9_-]+$`, ≤ 64 | with `person`, only | The `correction/entry-v1` event applied (a `change`, or 4.64.0 an `add`), also in `clientData.related`. |

Closed (schema `json-schemas/hds-curation.json`), each `appliedBy` with its own fields. **No free text:** what the
professional has to say is a `correction/entry-v1` `comment`, on her corrections root behind its own consent
([CORRECTIONS.md](CORRECTIONS.md)), never copied to the entry.

```json
{
  "streamIds": ["body-vulva-bleeding"],
  "type": "ratio/proportion",
  "content": 0,
  "time": 1773316800,
  "clientData": {
    "related": { "ckq3w8n1x0002": true },
    "hdsTimePrecision": "day",
    "sourceKey": "hds-reader:document:ckq3w8n1x0002:c-91be04d7",
    "hdsSourceAnchor": { "eventId": "ckq3w8n1x0002", "attachmentId": "ckq3w8n1x0002a", "page": 1, "bbox": [40.6, 22.4, 2.5, 12.9] },
    "hdsSourceGrid": { "row": 2, "column": 14 },
    "hdsExtraction": { "engine": "hds-reader", "engineVersion": "0.9.0", "kbVersion": "0.4.0", "backend": "bedrock:sonnet", "confirmedBy": "person" },
    "hdsCuration": { "activity": "correct", "role": "health-educator", "appliedBy": "curator", "accessId": "ckq3w8n1x0900", "recorded": 1773400000, "reason": "misread", "changed": ["content"], "replacesModified": 1773320000.5 }
  }
}
```

**Rules.**

- **Who writes it.** `curator`: an account delegate, an access she granted that may update the value's stream,
  writing the new version and the key in one `events.update`. **An HDS app never requests `contribute` on a clinical
  stream to curate**; a contact that only reads her entries writes a `correction/entry-v1`. `person`: her app, with
  her token, when she applies a correction ([CORRECTIONS.md § A correction and the live
  entry](CORRECTIONS.md#a-correction-and-the-live-entry)). `confirm`: her app in a managed session, with her
  delegate's token, at create (below); with `person` (4.64.0), her app at create, applying a contact's checked `add`.
  A reading program never writes or reads it.
- **Needs the history.** A writer writes `curator` only on a platform that keeps event history; after the update it
  reads the event's history once and checks that the replaced version is there, and otherwise writes the value back
  as it was and does not curate. On such a platform every earlier value stays in history, her removed conversation
  notes too ([CONVERSATION.md § Her note](CONVERSATION.md#her-note-4260)).
- **No previous value in the key.** Nothing of the replaced version is copied here: the history holds it.
- **It describes the current version.** `events.update` merges `clientData` by key, so a stale key survives an edit:
  **any writer that changes `type`, `content`, `time`, `duration` or `streamIds` without curating writes
  `hdsCuration: null`**; a write of other `clientData` keys (her app's index writes) leaves it. A curator that changes
  `type`, `content` or `streamIds` also writes `hdsRescaledFrom: null` (4.101.0), which `changed` does not list. A re-run by
  `sourceKey` never overwrites an event that carries `hdsCuration` (§ `clientData.sourceKey`).
- **Restore my value.** Her value is the latest history version that carries no `hdsCuration`: a reader walks
  `replacesModified` back to it. Her app writes that version back with `hdsCuration: null` (and, 4.101.0, with that
  version's `hdsRescaledFrom`, or `null` when it carried none: § `hdsRescaledFrom`); the curated versions stay in the
  history. A walk that ends on a `confirm` version (4.63.0) finds no value of hers: her app offers that version
  back, or to remove the value.
- **The other keys are untouched.** `hdsExtraction` keeps describing the event as it was created (`confirmedBy`,
  `corrected` keep their meaning); `hdsSourceAnchor` and `hdsSourceGrid` stay where the value was read. A curation
  of `time` keeps the box, as a correction does.
- **A role, never an identity.** The name comes from `accessId` (or the correction's `createdBy`), resolved by her
  app from the relationship; any other reader shows the role only.
- **Trusted only when it matches.** The key is declared by its writer. With `curator`, a reader that reads the history
  shows the role only when the version the key describes has `modifiedBy` = `accessId`; otherwise it shows "Changed
  by an app" (as CORRECTIONS.md § Where a correction counts names an author).
- **Never removes a value.** A third party never trashes or deletes; a `remove` correction stays hers to apply.
- **Readers show it.** "Corrected by {role}", with "see previous value" when they can read the history; "originally
  read by HDS Reader" when `hdsExtraction` exists.
- **Readers tolerate; the schema stays closed for writers.** A reader never validates the key on read. An `activity`
  it does not know shows "Changed by {role}" when `changed` is not empty, else "Checked by {role}"; a `reason` or a
  `role` it does not know reads as `other`; a field it does not know is ignored.
- **Visible to every reader of the value**, like the value itself: a role, a reason and an access id (which
  `modifiedBy` already shows).

**Cross-system.** A FHIR export may render `correct` as `Observation.status` `corrected` and the key as a
`Provenance` (`target` the Observation, `recorded`, `activity`, `reason`, `agent.role` the role's SNOMED CT
occupation, `entity` the replaced version, role `revision`, and, with `basedOn`, the correction as a `Task` the
Provenance names in `basedOn`); not exported today.

### `confirm`: her delegate confirmed a value before it was written (4.63.0)

An account delegate, acting for her account (account delegation: an HDS app in a managed session), confirmed or corrected
a proposed value of a document conversation ([CONVERSATION.md § Writing a value](CONVERSATION.md#writing-a-value)),
and the value was written then. The key is written **at create**, in the same `events.create` as the value: the event's
first version, nothing replaced, nothing in the history.

| Field | With `confirm` |
|---|---|
| `activity` | `confirm` |
| `role` | the `professional-role` the delegate declared for the session (`other` for a researcher or a parent) |
| `appliedBy` | `curator` (the delegate's access wrote it) |
| `accessId` | the access that created the event (its `createdBy`), required |
| `recorded` | when it was written |
| `changed` | `[]`, required and empty: a reader of 4.59.0 to 4.62.0, which does not know `confirm`, shows "Checked by {role}" |
| `reason`, `replacesModified`, `basedOn` | never |

```json
{
  "streamIds": ["body-vulva-mucus-inspect"],
  "type": "vulva-mucus-inspect/9d-vector",
  "time": 1773316800,
  "clientData": {
    "related": { "ckq3w8n1x0002": true },
    "hdsTimePrecision": "day",
    "sourceKey": "hds-reader:document:ckq3w8n1x0002:r1c14-m",
    "hdsSourceAnchor": { "eventId": "ckq3w8n1x0002", "attachmentId": "ckq3w8n1x0002a", "page": 1, "bbox": [40.6, 22.4, 2.5, 12.9] },
    "hdsSourceGrid": { "row": 1, "column": 14 },
    "hdsExtraction": { "engine": "hds-reader", "engineVersion": "0.9.0", "kbVersion": "0.4.0", "backend": "bedrock:sonnet", "confirmedBy": "delegate", "corrected": true },
    "hdsCuration": { "activity": "confirm", "role": "other", "appliedBy": "curator", "accessId": "ckq3w8n1x0901", "recorded": 1773400000, "changed": [] }
  }
}
```

**Rules.**

- **Created with `hdsExtraction.confirmedBy: delegate`, and only then** (with `appliedBy: curator`; `appliedBy:
  person` goes with `contact`, [below](#a-contact-checked-a-value-she-applied-4640)). A `confirm` is never written on an event that
  is not `delegate` or `contact`; a `delegate` event may lose the `confirm` later (her "It is right", a plain edit). A delegate's correction before the write is
  an ordinary correction (`hdsExtraction.corrected: true`); the activity stays `confirm`, since nothing of hers was
  replaced. **A delegate is never stamped `person`**, whatever its role.
- **A declared role.** A delegate that declared no role for the session does not confirm: her app refuses Confirm and
  Change (the delegate may still answer the dialogue's questions). The role is the delegate's statement, never checked
  against an identity.
- **Trusted only when it matches.** With no history version, a `confirm` is trusted only when the event's `createdBy` =
  `accessId`; otherwise a reader shows "Changed by an app".
- **Needs no history.** Nothing is replaced, so the platform need not keep event history.
- **Restore my value: none.** There is no earlier version. Her app offers to remove the value, or to keep it as hers
  ("It is right"), which writes `hdsCuration: null` with her token: from then on the value reads as `confirmedBy:
  delegate` with no curation, as created. A later change of `type`, `content`, `time`, `duration` or `streamIds` by
  anyone writes `null` or a `correct` (rules above).
- **Never removes a value.** A delegate does not answer `not-mine` once a value of the document is written, and is
  not offered to replace her own records of a day by the document's (CONVERSATION.md § A delegate in the conversation).
- **Readers show it.** "Confirmed by {role}", and "read by HDS Reader" from `hdsExtraction`.

**Cross-system.** A creating `Provenance` (`activity` `CREATE`), the delegate as an agent of type `verifier` with
`agent.role` the role, as § `hdsExtraction` already renders a confirmation, `recorded`, no `entity`; not exported
today. The reserved `verify` is something else: a check of a value already written.

A re-run by `sourceKey` skips a delegate-confirmed value as it skips any event with `hdsCuration`, until she keeps it
(which clears the key) or removes it.

### A contact checked a value she applied (4.64.0)

A contact (a CMC relationship, a professional under her consent) read her chart with a reading program, checked a
value and handed it over as a `correction/entry-v1` `add` carrying `hdsExtraction` `confirmedBy: contact`
([CORRECTIONS.md § A value a contact checked](CORRECTIONS.md#a-value-a-contact-checked-provenance-on-an-add-4640));
she applied it, and her app wrote the value then, with her token. The key is written **at create**: nothing replaced.
In a managed session her app does not offer to apply a checked `add`; it stays open for her.

| Field | With `confirm` and `person` |
|---|---|
| `activity` | `confirm` |
| `role` | the correction's `authorRole` when the correction counts (CORRECTIONS.md § Where a correction counts), else `other` |
| `appliedBy` | `person` (her app wrote it) |
| `basedOn` | the `add` applied, also in `clientData.related`, required |
| `recorded` | when it was written |
| `changed` | `[]`, required and empty |
| `accessId`, `reason`, `replacesModified` | never |

The example is in [CORRECTIONS.md § Example](CORRECTIONS.md#example).

**Rules.**

- **Written with `hdsExtraction.confirmedBy: contact`, and only then.** Her app writes both, or neither: a plain `add`
  (no `hdsExtraction`) writes no `hdsCuration`. `hdsExtraction` is the contact's, copied as it is, never rewritten to
  `person`.
- **A claim.** `contact` and the role are her app's copy of what the contact declared. A reader of the entry alone
  cannot check `basedOn` and shows the role as written; her app, which reads the corrections, names the contact from
  the correction's `createdBy` as CORRECTIONS.md § Where a correction counts says.
- **Restore my value: none.** As with a delegate's `confirm`: her app offers to remove the value, or to keep it as hers
  ("It is right", `hdsCuration: null` with her token). A later change of `type`, `content`, `time`, `duration` or
  `streamIds` writes `null` or a `correct` (rules above).
- **Readers show it.** "Checked by {role}", and "read by HDS Reader" from `hdsExtraction`. A reader of 4.63.0, which
  meets `confirm` without `accessId`, may show "Changed by an app"; one of 4.59.0 to 4.62.0 shows "Checked by {role}".
- **Where it was read.** `hdsSourceAnchor` and `hdsSourceGrid` point at her own document when the `add` carried them
  and she can read it; no row date is stored, and nothing derives a row's days from the grid.

**Cross-system.** A creating `Provenance` with the contact as a `verifier` agent (`agent.role` the role) and `basedOn`
the correction as a `Task`; not exported today.
