# Health links: the SMART Health Links a person made

How HDS records a **SMART Health Link** the person made to share a summary of her health data with someone (a
clinician abroad, an emergency service, another app), in her own account. A SMART Health Link is the HL7 format
([SMART Health Cards and Links IG](https://hl7.org/fhir/uv/smart-health-cards-and-links/), STU1): a URL, usually shown
as a QR code, that carries a manifest address and a decryption key. Whoever holds the link (and its passcode, when it
has one) opens an encrypted summary in any SHL viewer.

The design in plain words:

- **The key never reaches a server.** The person's app encrypts the summary in her browser with a fresh key `k`, puts
  the ciphertext in her account and the key only in the link. No server, Pryv included, can read the summary.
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
| `exp` | yes | When the link expires. Also the expiry of the link's access (`expireAfter`). |
| `scopeKeys` | yes | The data-model `fhirScopes` keys (`pack.fhirScopes`) whose data the snapshot holds; on an API link, also what the API access reads. At least one, no duplicate. |
| `demographics` | yes | Whether the snapshot holds the person's name and birth date. |
| `passcode` | | `{ kid, salt, iter, verifier }`, all four required: the verifier of the passcode, made by the link service (salt chosen by the service, PBKDF2, then a keyed hash with the service's key `kid`). Absent: the link has no passcode. Never the passcode itself. |
| `attempts` | | `{ max, left }`, integers from 0: wrong passcode tries allowed over the link's life, and those left. `left` 0 means **locked**. |
| `accessId` | yes | The id of the link's shared access. |
| `apiAccessId` | | The id of the API access, on an API link only (one that also lets the recipient's app read the chosen data live). |
| `opened` | | `{ count, lastAt, lastRecipient }`, all optional: how often the link was opened, when last, and the recipient name the last viewer gave (at most 80 characters, control characters stripped by the service). |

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

1. **No app requests access to `health-links`.** Only two kinds of access name it: the person's own apps (her
   personal token), and each link's shared access, created by her app with `contribute` on this root and the link's
   expiry, which the link service uses. A consent request for another app never lists it. The root is **not**
   `explicitGrantOnly`: an app the person gave `*` read (or `*` with a higher level) sees the records. They hold no
   health data and no usable secret (the ciphertext needs the key in the link; the verifier needs the service's key),
   but they show each link's label, the kinds of data shared, its expiry and the name a viewer gave.
2. **Writers.** The person's app creates the record with one `events.create` carrying `ips.jwe` (and adds `api.jwe`
   once with `events.addAttachment` on an API link); afterwards it only deletes it. **The link service is the only
   updater**: it writes `attempts` and `opened`, always sends the whole content it read (`events.update` replaces
   `content`), and does so under its per-link lock. It writes `opened` at most once a minute.
3. **Revoke order.** The app deletes the API access, then the link's access, then the record. A failure at either
   access is shown as "not revoked"; deleting the record first would leave a working access. Pryv's `events.delete`
   trashes first and removes on a second call: a trashed record is already a dead link (rule 4), but its ciphertext
   stays in the account until the second call, so the app makes both. Expired links are cleaned up the same way. No
   history of revoked links is kept.
4. **A record the service cannot use is a dead link.** Missing, trashed, past `exp` or its access's expiry, or
   `attempts.left` 0: the viewer gets the same "not found".
5. **The schema is advisory.** The cores accept any content for `health-link/shl-v1` (AGENTS.md, "What the cores
   actually enforce"); only this repo's tests and a client that compiles the schema enforce it. A new field is a model
   release.

## Consumers that must tolerate it

Introduced in 4.95.0. The `type: system` marker is generic, so the consumers that hide `sync-status` and
`consent-record` hide `health-link` with no change:

- **hds-lib**: `HDSItemDef.isSystem`; `itemsDefs.getAllActive()` keeps enterable items only; form specs report a
  system item as unsupported; conversations, corrections and eligibility tests refuse it.
- **hds-webapp**: the diary, the timeline, the "everything" view and the trash skip system events; pickers read
  `getAllActive()`.
- **hds-forms-js**: pickers and builders offer enterable types only; a form section skips a system item.
- **doctor-dashboard**: data views and completion panels skip system items and events.
- **hds-mcp-js**: lists the root among the model roots, and its "all data" connection names every root that is not
  `explicitGrantOnly`, so such a connection reaches `health-links` (rule 1).
