# Health links: the SMART Health Links a person made

How HDS records a **SMART Health Link** the person made to share a summary of her health data with someone (a
clinician abroad, an emergency service, another app), in her own account. A SMART Health Link is the HL7 format
([SMART Health Cards and Links IG](https://hl7.org/fhir/uv/smart-health-cards-and-links/), STU1): a URL, usually shown
as a QR code, that carries a manifest address and a decryption key. Whoever holds the link (and its passcode, when it
has one) opens an encrypted summary in any SHL viewer.

The design in plain words:

- **The key never reaches a server.** The app that makes the link encrypts the summary in her browser with a fresh key
  `k`, puts the ciphertext in her account and the key only in the link. No server, Pryv included, can read the stored
  summary. The summary itself is assembled either in her browser from her records (the person's app) or, for the
  link-making app (rule 1), by her FHIR server from her SMART grant (`$summary`), in clear and transiently, then
  encrypted in her browser.
- **The summary is a snapshot** (an International Patient Summary, a FHIR `document` Bundle) made when the link is
  created. It does not follow later changes; a new link is cheap.
- **A link service** (hds-shl, one per core) answers the viewer's manifest request and streams the ciphertext. It
  holds no database: from the link's id it derives the token of the link's own shared access, reads the record below
  with that access, checks the passcode and the expiry, and answers. That access reaches this root only, so the
  service never opens health data.
- **Revoking** a link deletes its accesses, then its record. An expired, revoked or locked link answers the same "not
  found" to a viewer.

This is not clinical data. `health-links` is a non-clinical root, like `profile`, `sync-status` and `consents`, and
its one item is of `type: system`: written by apps, never entered in a form.

## Stream

```
health-links      Shared health links     ← item `health-link` registered here
```

One root, **no children**: every record sits on the root. A per-link child stream would not be declared in the model,
so hds-lib's `forEvent` would not resolve its events to the item; and the link's access needs nothing finer than the
root, since the records hold nothing usable without the link service's key.

## Item

| item | streamId | eventType | type | repeatable |
|---|---|---|---|---|
| `health-link` | `health-links` | `health-link/shl-v1` | **system** | any |

`type: system` hides it from pickers, form builders, forms and diaries (see [`SYNC-STATUS.md`](SYNC-STATUS.md) for the
marker). It has no `fhir` block and no `fhirScopes` key reaches the root: a link is never exported as FHIR, and no
SMART consent offers it.

## EventType `health-link/shl-v1`

Closed object (`additionalProperties: false`), draft-04, shape only. All times are **Unix seconds**.

| field | required | meaning |
|---|---|---|
| `label` | yes | The name the person gave the link, 1 to 80 characters. Shown in the link payload and in her list. |
| `exp` | yes | When the link expires, from 0 to 10^11 (a millisecond time is refused). The link's access is created to expire at the same time (its `expires`). |
| `scopeKeys` | yes | The data-model `fhirScopes` keys (`pack.fhirScopes`) whose data the snapshot holds; on an API link, also what the API access reads. At least one, no duplicate. |
| `demographics` | yes | Whether the snapshot holds the person's name and birth date. |
| `passcode` | | `{ kid, salt, iter, verifier }`, all four required: the verifier of the passcode, made by the link service (salt chosen by the service, PBKDF2, then a keyed hash with the service's key `kid`). Absent: the link has no passcode. Never the passcode itself. |
| `attempts` | | `{ max, left }`, both required: wrong passcode tries allowed over the link's life (`max`, at least 1), and those left (`left`, from 0). `left` 0 means **locked**. `left <= max` is the writer's rule (draft-04 cannot compare two fields), and `max` is never rewritten after creation. |
| `accessId` | yes | The id of the link's shared access. |
| `apiAccessId` | | The id of the API access, on an API link only (one that also lets the recipient's app read the chosen data live). |
| `opened` | | `{ count, lastAt, lastRecipient }`, `count` and `lastAt` required (`lastAt` in seconds, as `exp`): how often the link was opened, when last, and the recipient name the last viewer gave (optional, at most 80 characters, control characters stripped by the service). Absent until the first opening. |

`passcode` and `attempts` come together: the schema's `dependencies` require each when the other is present, which
draft-04 expresses with no `if`/`then`.

### Attachments

The encrypted files are attachments of the event, by name, never in its content:

| attachment | type | what |
|---|---|---|
| `ips.jwe` | `application/jose` | The summary: a compact JWE (`dir`, `A256GCM`) of the FHIR `document` Bundle, `cty` `application/fhir+json`. |
| `api.jwe` | `application/jose` | API links only: the encrypted `smart-api-access` file (an access token for the region's FHIR endpoint). |

### Never stored

The key `k`, the link id, the link's access token and the passcode are never written in the record or anywhere in
the account. The link's id is only in the link; the token is derived from it by the link service.

## Rules

1. **One third-party-facing app only is granted `health-links`.** Three kinds of access name it: the person's own apps
   (her personal token); the **link-making app** "Share FHIR data" (app id `fhir-share`), whose `app` access she grants
   from her app with exactly `contribute` on this root and nothing else; and each link's shared access, created by one
   of those two with `contribute` on this root and the link's expiry, which the link service uses. On its `/links`
   routes the link service accepts an app access only under a name in `SHL_LINK_APPS` and with exactly that
   permission; the core itself enforces neither, her consent does. A consent request for any other app never lists
   it; her own tools (hds-mcp-js) reach it only when she names the root herself. Two consequences of the link-making
   app's access. Removing it ends every link it made: the core deletes every link access it created, its records are
   then dead (rule 4) and removed by the person's app on its next load. And, holding `contribute` on the root, it could
   rewrite or delete any record, those of links made by the person's app included: reset `attempts.left`, alter
   `opened`, remove `passcode` (the link service then serves that link without a passcode), or trash a record (a dead
   link, rule 4). It cannot delete a link access it did not create, nor read a summary (no key). This residual is
   accepted for this one first-party app: the access is long-lived, its token is readable only with her personal
   token, and it reaches the app in a URL fragment, kept there in session storage only. The root is
   **`explicitGrantOnly`** ([GENETICS.md § `explicitGrantOnly`](GENETICS.md#explicitgrantonly)): no `*` grant and no
   grant on another root reaches it. Without the marker, a `*` access at contribute or manage could reset a link's
   passcode budget (`attempts.left`) or delete a record before its accesses (rule 3). An own app of the person that
   holds an app access with `*` (not her personal token) must name the root to reach it. The records hold no health
   data and no usable secret (the ciphertext needs the key in the link; the verifier needs the service's key), but
   they show each link's label, the kinds of data shared, its expiry and the name a viewer gave.
2. **Writers.** The app that makes the link (the person's app or the link-making app) creates the record with one
   `events.create` carrying `ips.jwe` (and adds `api.jwe` once with `events.addAttachment` on an API link);
   afterwards it only deletes it. API links are made by the person's app only (an access holding only `contribute` on
   this root cannot create one that reads health data). **The link service is the only updater**: it writes `attempts` and `opened`, always sends the whole content it read (`events.update` replaces
   `content`), and does so under its per-link lock. On a link with a passcode it writes `opened`
   before answering every successful opening (a guess is never answered without a write); on a link without one, at
   most once a minute.
3. **Revoke order.** The revoking app (the person's app for any link; the link-making app only for the links it made)
   deletes the API access, then the link's access, then the record. A failure at either
   access is shown as "not revoked"; deleting the record first would leave a working access. Pryv's `events.delete`
   trashes first and removes on a second call: a trashed record is already a dead link (rule 4), but its ciphertext
   stays in the account until the second call, so the app makes both. Expired links are cleaned up the same way. No
   history of revoked links is kept.
4. **A record the service cannot use is a dead link.** Missing, trashed, past `exp`, its access expired or deleted, or
   `attempts.left` 0: the viewer gets the same "not found".
5. **The schema is advisory.** The cores accept any content for `health-link/shl-v1` (AGENTS.md, "What the cores
   actually enforce"); only this repo's tests and a client that compiles the schema enforce it. A new field is a model
   release.

## Before the first write

In this order (an access minted with `*` covers a stream created later,
[GENETICS.md § Before the first write](GENETICS.md#before-the-first-write)), as for `other-names`
([PROFILE.md § Other names](PROFILE.md#other-names-4460)):

- **(a)** every minter of `*` accesses loads a pack of 4.95.0 or later, so it masks or leaves out the new root:
  app-web-user-account (`maskExplicitGrantOnly`), hds-mcp-js and hds-lib's CMC `*` expansion;
- **(b)** then the existing `*` accesses at contribute or manage on the production cores ch1 and us1 are swept with
  `mask-star-accesses`, each getting `{ streamId: 'health-links', level: 'none' }` (or re-minted), or the residual is
  accepted: an unswept `*` read access sees only each link's label, scope keys, expiry and the recipient name, the
  residual the design accepts (no health data, no usable secret). Record the outcome in GENETICS.md § Before the
  first write;
- **(c)** only then may hds-webapp or the link-making app write a link on production.

A mask given at sign-in carries a `defaultName`, so the core **creates the masked stream**: the webapp must tolerate
`health-links` already existing when it creates it before its first link (`item-already-exists` is a normal outcome).

## Consumers that must tolerate it

Introduced in 4.95.0. The `type: system` marker is generic, so the consumers that hide `sync-status` and
`consent-record` hide `health-link` with no change. Checked in each repository's source at the 4.95.0 change (none
names `sync-status` or `consent-record` by key to hide it); paths are given for the public ones:

- **hds-lib**: `HDSItemDef.isSystem` (`ts/HDSModel/HDSItemDef.ts`); `itemsDefs.getAllActive()` keeps enterable items
  only (`ts/HDSModel/HDSModel-ItemsDefs.ts`); form specs report a system item as unsupported (`ts/cmc/formSpec.ts`,
  reason `system`); conversations, corrections and eligibility tests refuse it (`ts/cmc/conversation.ts`,
  `ts/HDSModel/corrections.ts`, `ts/research/eligibility.ts`).
- **hds-webapp**: one helper resolves an item key or an event through `forKey` / `forEvent` and reads `isSystem`; the
  diary, the timeline, the "everything" view, the trash basket, contacts and add-data skip system items with it;
  pickers read `getAllActive()`.
- **hds-forms-js**: pickers offer enterable types only (`src/components/ItemSearchPicker.tsx`); builders read
  `getAllActive()` (`src/components/FormBuilder.tsx`, `src/components/QuestionnaireBuilder.tsx`); a form section
  skips a system item (`src/components/HDSFormSection.tsx`).
- **doctor-dashboard**: data views skip system events (`forEvent`, then `isSystem`); completion panels skip system
  items.
- **hds-mcp-js**: lists the root among the model roots (`src/tools/listModelStreams.ts`). Its "all data" connection
  names every root that is not `explicitGrantOnly` (`src/tools/connect.ts`, `allDataPermissions`), so on a 4.95.0
  pack it leaves `health-links` out; its HTTP connector asks `*` and relies on the platform's mask
  (`src/http/raw.ts`). It has no system-item filter: a session that names the root sees the records as they are.
