# AI usage and allowance on the managed store (4.67.0)

An HDS AI service (today the HDS Reader) accounts for the work it does for a person on her own account, in the
platform-controlled **managed store** of open-pryv.io (`docs/managed-storage.md`, rc.97+): stream ids that start with
`:_managed:`, written by the platform's own accesses, read by her under the platform's user policy. Two event types, one
per stream. Neither stream is a model stream: they are not in the stream tree, no item is on them, no consent request
names them, and no app of hers can write them.

| Stream | EventType | Written by | Read by |
|---|---|---|---|
| `:_managed:ai-usage` | `usage/ai-v1` | the service, through its platform access (`platform:<writer>`) | her (user policy `read`), the service |
| `:_managed:ai-budget` | `budget/ai-v1` | HDS (the platform), through the account's managed root | her (user policy `read`), the service |

Both streams are shared by every AI service: each event names its `service`.

## Registered codes

| Field | Codes |
|---|---|
| `service` | `hds-reader`: the HDS Reader |
| `writer` (`hds-reader`) | `hds-reader-chat`: the Reader in her chat; `hds-reader-partner`: the Reader checking a document for a partner she follows |
| `kind` (`hds-reader`) | `laboratory-report` (a documentKinds key), `menstrual-cycle-chart` (a chart read as one) |

## `usage/ai-v1`: one step of work

One event per step that did work: for the Reader, a read, an answer that reads the document again, a preparation. The
step's cost records are summed (hds-reader-core `sumCost`), so one step is one write and one line of her audit log.

- `service`, `writer`, `engineVersion` (the writing process's version).
- `task`, `kind`: the cost record's task, and the kind of document the service read it as, when it decided (registered
  above).
- `model`, `backend`, `device`: as in the cost record; absent when the step mixed several. Never an ARN, a path or a URL.
- `calls`, `inputTokens`, `outputTokens`, `ms`: whole numbers. `calls: 0` is work with no model call, recorded and never
  blocked.
- `chf`, `pricing`: the cost from the versioned pricing data and that version, present together. `chf` is over 0,
  rounded to 6 decimals (a priced cost under that is written 0.000001). It is absent on a step with `calls: 0` (it costs
  nothing and counts as 0) and when a model call of the step is unpriced: never 0 for "unknown".
- `period` (`YYYY-MM`): the calendar month (UTC) of the event's `time`, which is when the step ended.
- `monthToDate` (`steps`, `calls`, `chf`): **this writer's** sums for the period so far, this step included.
  `monthToDate.chf` is absent when a step with calls over 0 was unpriced, or when nothing has cost yet (`calls` tells
  which).

**Period totals.** The service's total for a month is the sum, over its writers, of each writer's latest record's
`monthToDate`. There is no total event and no update. A writer reads its own latest record when it starts, so its
sums survive a restart, and each writer counts only its own steps, so two writers never race on one counter.

**Nothing of a document's content.** Never in it: a document, event, attachment or session id, a file name, a subject, a
label, a value, a name, a date read from a document. The schema is closed, so no other field can be added; the values of
`task`, `kind`, `model`, `backend` and `pricing` come from the service's fixed lists, never from text derived from a
document (the service's privacy tests guard this). A record does say that a document of a kind was worked on at a time,
with which model, at what cost: `kind` and `task` name the category of her document.

## `budget/ai-v1`: activation and monthly allowance

One event per change, never updated and never backdated: for each `service`, the latest one by `time` rules, and the
earlier ones are the activation log.

- `active`: `false` pauses the service's paid work for her (her documents wait, `on-hold` with `holdCode: paused`).
- `monthlyCapCalls` (1 or more): model calls a calendar month (UTC) allows, all the service's writers together; past it a
  document waits (`on-hold`, `holdCode: monthly-limit`, CONVERSATION.md § Notice and error codes) until the next month.
  A chart is read whole or not at all, so the check uses the calls it reserves. Absent: no monthly cap.
- `setBy: hds`: in this version only the platform sets it. `reason`: `enabled`, `resumed`, `relationship-accepted`,
  `relationship-revoked`, `cap-changed`, `suspended`.

The service's own caps (a day's calls per person and in all) apply as well; the tightest wins. An account with no
managed store (not enabled, or a core without managed storage) has no budget event: the service applies its own caps
only and counts the account as unmanaged.

## What she sees

She reads both streams with her own token, by naming them (`events.get` with `streams`; the store is explicit-only), and
the platform's writes in her audit log (method and access id, never the content). Her apps hold at most what the user
policy gives (read). A contact's grant (a partner) sees nothing of the store.

**Her state from the store (4.75.0).** Her app may work out, before she shares anything, what the service would hold: the
latest `budget/ai-v1` of the service with `active: false` is `paused`; with `monthlyCapCalls`, the sum of each writer's
latest `monthToDate.calls` of the month at or over it is `monthly-limit`, until the 1st of the next month (UTC); a chart
needs more calls than a page, so it may wait before that. Otherwise the store says nothing of the service's other limits (a
day's calls, a pause of everyone's): a contact that reads documents says those in the conversation, with the alert
`service-state` (CONVERSATION.md § What the contact can be asked now), which carries no number. Her own count and allowance
are shown to her only: never to a contact, and nothing here or there tells her anyone else's.

## Compatibility

New optional fields and new values of `device`, `reason`, `setBy` and the registered codes are minor releases. A reader
shows an unknown value generically, ignores a field it does not know, and never rejects the record for either.

## Retention

Set by the core (`managedStorage.onUserDelete`, `retentionDays`), not by this model. With `onUserDelete: keep` the
records outlive the account, and `kind` and `task` say what category of health document she had read. A deployment that
bills or keeps these records after an account is deleted needs a legal basis and a retention period first.
