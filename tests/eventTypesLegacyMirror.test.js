const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const AjvDraft04 = require('ajv-draft-04');
const addFormats = require('ajv-formats');

const LEGACY_PATH = path.join(__dirname, '../definitions/eventTypes/eventTypes-legacy.json');
const HDS_PATH = path.join(__dirname, '../definitions/eventTypes/eventTypes-hds.json');

// The CMC event types are owned by pryv/data-types and hardcoded as ET_* constants in @pryv/cmc.
// The ten below are the ones HDS code writes today (hds-lib-js, doctor-dashboard, hds-webapp,
// bridge-mira, bridge-redcap), so the mirror must keep carrying them. Dictionary 1.6.0 carries 14
// `*-cmc` types; `notification/ack-cmc`, `consent/member-access-cmc`, `consent/member-revoke-cmc`
// and `consent/relationship-cmc` are platform-written and left out. No `*-cmc` type may ever be copied into eventTypes-hds.json
// ([ETLM-CMC-2]): src/eventTypes.js throws on a duplicate key across the two files.
const CMC_TYPES = [
  'consent/request-cmc',
  'consent/accept-cmc',
  'consent/refuse-cmc',
  'consent/revoke-cmc',
  'consent/back-channel-cmc',
  'consent/scope-request-cmc',
  'consent/scope-update-cmc',
  'consent/invalidate-link-cmc',
  'message/chat-cmc',
  'notification/alert-cmc'
];

describe('[ETLM] eventTypes-legacy.json upstream mirror', () => {
  let legacy;
  let hds;

  before(() => {
    legacy = JSON.parse(fs.readFileSync(LEGACY_PATH, 'utf-8'));
    hds = JSON.parse(fs.readFileSync(HDS_PATH, 'utf-8'));
  });

  describe('[ETLM-AJV] every schema compiles, under both validator flavours', function () {
    // Compiling every schema takes about 0.6 s per test when idle and went past mocha's 2 s default
    // on a busy machine (B-2026-11-02-8).
    this.timeout(15000);
    // A schema that does not compile makes its event type unwritable wherever it IS compiled,
    // because the compile throws and the caller reports a content-format error. Dictionary 1.1.0
    // shipped four such schemas (numset/*, audiogram/data, clinical/fhir, contact/facebook) for
    // months without anything failing; upstream repaired them in 1.1.2.
    //
    // Both flavours are checked on purpose, because they disagree:
    //   - plain ajv 8 (draft-07) is what a modern JS consumer of the pack will use;
    //   - `ajv-draft-04` plus `ajv-formats` is what open-pryv.io uses
    //     (components/utils/src/jsonValidator.ts).
    // Writing only for draft-07 is how questionnaire/request-v1 came to use a numeric
    // `exclusiveMinimum`, which draft-04 spells incompatibly, so it compiled everywhere we looked
    // and nowhere the platform would have looked. Keep schemas in the portable subset.
    // That rule binds eventTypes-hds.json. The mirror is byte-faithful and cannot be edited, so an
    // upstream construct outside the subset is pinned in KNOWN_DRAFT07_INCOMPATIBLE instead.
    //
    // This matters even though nothing enforces these schemas today: the cores only compile types
    // from pryv's own dictionary, none of the HDS custom types appear there, so a core treats every
    // one of them as unknown and skips content validation entirely ("Unknown types can just be
    // created as normal events", methods/events.ts). These assertions guard latent defects, and the
    // next consumer to compile a schema is the one they protect.
    // Mirrors the core's own options (jsonValidator.ts createValidator): a fresh instance per
    // schema, strict off, formats registered.
    function compileFailures (types, makeAjv) {
      const failures = [];
      for (const [key, schema] of Object.entries(types)) {
        try {
          makeAjv().compile(schema);
        } catch (err) {
          failures.push(key + ': ' + err.message);
        }
      }
      return failures;
    }

    const draft07 = () => new Ajv({ strict: false, allErrors: true, logger: false });
    const draft04 = () => {
      const ajv = new AjvDraft04({ strict: false, allErrors: true, coerceTypes: false, validateFormats: true, logger: false });
      addFormats(ajv);
      return ajv;
    };

    // Upstream constructs ajv 8 (draft-07) refuses, pinned by type key + the exact ajv message (which
    // carries the JSON path), so any other non-portable construct still trips [ETLM-AJV-1]. The cores
    // compile them ([ETLM-AJV-3]). 1.3.4 spells `expireAfter > 0` the draft-04 way
    // (`exclusiveMinimum: true`), the dictionary's only such construct.
    const KNOWN_DRAFT07_INCOMPATIBLE = [
      'consent/member-access-cmc: schema is invalid: data/properties/expireAfter/exclusiveMinimum must be number'
    ];

    it('[ETLM-AJV-1] all legacy event type schemas compile (ajv 8, draft-07)', () => {
      const failures = compileFailures(legacy.types, draft07).filter((f) => !KNOWN_DRAFT07_INCOMPATIBLE.includes(f));
      assert.deepStrictEqual(failures, [], 'uncompilable legacy schemas:\n' + failures.join('\n'));
    });

    it('[ETLM-AJV-1b] every pinned draft-07 exception is still needed', () => {
      const failures = compileFailures(legacy.types, draft07);
      const fixed = KNOWN_DRAFT07_INCOMPATIBLE.filter((f) => !failures.includes(f));
      assert.deepStrictEqual(fixed, [], 'now compiles under draft-07, remove from KNOWN_DRAFT07_INCOMPATIBLE:\n' + fixed.join('\n'));
    });

    it('[ETLM-AJV-2] all HDS custom event type schemas compile (ajv 8, draft-07)', () => {
      const failures = compileFailures(hds.types, draft07);
      assert.deepStrictEqual(failures, [], 'uncompilable HDS schemas:\n' + failures.join('\n'));
    });

    it('[ETLM-AJV-3] all legacy event type schemas compile (ajv-draft-04, as the cores do)', () => {
      const failures = compileFailures(legacy.types, draft04);
      assert.deepStrictEqual(failures, [], 'legacy schemas the cores could not compile:\n' + failures.join('\n'));
    });

    it('[ETLM-AJV-4] all HDS custom event type schemas compile (ajv-draft-04, as the cores do)', () => {
      const failures = compileFailures(hds.types, draft04);
      assert.deepStrictEqual(failures, [], 'HDS schemas the cores could not compile:\n' + failures.join('\n'));
    });
  });

  describe('[ETLM-CMC] CMC consent types stay present and open', () => {
    it('[ETLM-CMC-1] all ten CMC event types are carried by the mirror', () => {
      const missing = CMC_TYPES.filter((t) => !legacy.types[t]);
      assert.deepStrictEqual(missing, [], 'CMC types missing from the mirror: ' + missing.join(', '));
    });

    it('[ETLM-CMC-2] no `*-cmc` type is defined in eventTypes-hds.json', () => {
      // src/eventTypes.js throws on any duplicate key, so a copy here breaks the whole build.
      const duplicated = Object.keys(hds.types).filter((t) => t.endsWith('-cmc'));
      assert.deepStrictEqual(duplicated, [], 'CMC types must stay upstream-owned: ' + duplicated.join(', '));
    });

    it('[ETLM-CMC-3] notification/alert-cmc still accepts the plan 90 data-export envelope', () => {
      // buildDataExportRequestContent (hds-lib-js ts/cmc/dataExport.ts) rides an `hds` key that
      // this upstream schema does not declare. Asserting `additionalProperties !== false` was too
      // narrow: a tightening could also arrive as an additionalProperties SCHEMA, as
      // patternProperties, or as an `hds` property declared with a conflicting type. Compiling the
      // real schema and validating a representative envelope catches all of those.
      const schema = legacy.types['notification/alert-cmc'];
      assert.ok(schema, 'notification/alert-cmc should exist');
      const ajv = new Ajv({ strict: false, allErrors: true, logger: false });
      const validate = ajv.compile(schema);
      const envelope = {
        level: 'info',
        title: { en: 'Data export request' },
        body: { en: 'A data export has been requested.' },
        ackRequired: true,
        ackId: '11111111-2222-3333-4444-555555555555',
        hds: { kind: 'data-export-request', requestedAt: '2026-09-17T00:00:00.000Z' }
      };
      assert.ok(
        validate(envelope),
        'the plan 90 data-export envelope no longer validates against notification/alert-cmc: ' +
          JSON.stringify(validate.errors) +
          '\nRe-check hds-lib-js ts/cmc/dataExport.ts before taking this mirror.'
      );
    });

    it('[ETLM-CMC-4] consent/scope-update-cmc still accepts the content.hds scope-change note', () => {
      // The `hds` block (removed / added / asked / message) is an HDS convention on top of pryv's
      // schema (documentation/CUSTOM-FIELDS-AND-SYSTEM.md). Validated under both flavours, as for
      // [ETLM-CMC-3]: a tightening upstream would make those writes fail at the core.
      const schema = legacy.types['consent/scope-update-cmc'];
      assert.ok(schema, 'consent/scope-update-cmc should exist');
      const draft04 = new AjvDraft04({ strict: false, allErrors: true, logger: false });
      addFormats(draft04);
      const validators = [
        new Ajv({ strict: false, allErrors: true, logger: false }).compile(schema),
        draft04.compile(schema)
      ];
      const notes = [
        {
          accessId: 'ckaccess0001',
          newPermissions: [{ streamId: 'body-temperature', level: 'read' }],
          hds: { removed: ['body-weight'], message: { en: 'Stopped sharing Body weight.', fr: 'Partage du poids arrêté.' } }
        },
        {
          accessId: 'ckaccess0001',
          newPermissions: [{ streamId: 'body-temperature', level: 'read' }, { streamId: 'body-weight', level: 'read' }],
          hds: { added: ['body-weight'], message: { en: 'Sharing Body weight again.' } }
        },
        { scopeRequestEventId: 'ckrequest0001', accept: false, reason: { en: 'Not now.' }, hds: { asked: ['body-weight'] } }
      ];
      for (const validate of validators) {
        for (const note of notes) {
          assert.ok(
            validate(note),
            'a scope-change note no longer validates against consent/scope-update-cmc: ' +
              JSON.stringify(validate.errors) +
              '\nRe-check documentation/CUSTOM-FIELDS-AND-SYSTEM.md before taking this mirror.'
          );
        }
      }
    });

    it('[ETLM-CMC-5] consent/scope-request-cmc still accepts the content.hds data-set update', () => {
      // A connection's data-set update rides `hds.formSpec` / `hds.formSpecHash` on pryv's scope
      // request (documentation/CUSTOM-FIELDS-AND-SYSTEM.md). Same check as [ETLM-CMC-4].
      const schema = legacy.types['consent/scope-request-cmc'];
      assert.ok(schema, 'consent/scope-request-cmc should exist');
      const draft04 = new AjvDraft04({ strict: false, allErrors: true, logger: false });
      addFormats(draft04);
      const validators = [
        new Ajv({ strict: false, allErrors: true, logger: false }).compile(schema),
        draft04.compile(schema)
      ];
      const request = {
        newPermissions: [{ streamId: 'body-weight', level: 'read' }],
        message: { en: 'Your data set was updated.' },
        hds: {
          formSpec: { version: 1, title: { en: 'Follow-up' }, description: { en: 'Weekly weight.' }, permissions: [{ streamId: 'body-weight', level: 'read' }], sections: [] },
          formSpecHash: 'sha256:' + '0'.repeat(64)
        }
      };
      for (const validate of validators) {
        assert.ok(
          validate(request),
          'a data-set update no longer validates against consent/scope-request-cmc: ' +
            JSON.stringify(validate.errors) +
            '\nRe-check documentation/CUSTOM-FIELDS-AND-SYSTEM.md before taking this mirror.'
        );
      }
    });

    it('[ETLM-CMC-6] message/chat-cmc keeps `from` and `sentBy` optional, with only `content` required', () => {
      // Readers tell the user's own line from a received one by the absence of `content.from`
      // (hds-support-js messages.ts, hds-lib Contact.chatEventInfos), and the user's own outgoing
      // line never carries one. A `from` or `sentBy` made required, or a closed schema, would
      // change that contract (data-types 1.5.0 added both as platform-set properties).
      // Since 1.6.0 `sentBy` need not name an account: on the receiving side it may carry only a
      // `pseudonym` (the group's memberAttribution setting), so a reader must not assume
      // `sentBy.username`.
      const schema = legacy.types['message/chat-cmc'];
      assert.ok(schema, 'message/chat-cmc should exist');
      assert.deepStrictEqual(schema.required, ['content']);
      assert.strictEqual(schema.additionalProperties, undefined, 'message/chat-cmc must not constrain additionalProperties');
      const draft04 = new AjvDraft04({ strict: false, allErrors: true, logger: false });
      addFormats(draft04);
      const validators = [
        new Ajv({ strict: false, allErrors: true, logger: false }).compile(schema),
        draft04.compile(schema)
      ];
      const lines = [
        { content: 'Hello' },
        { content: 'Hello', from: { username: 'support', host: 'demo.datasafe.dev' } },
        { content: 'Hello', from: { username: 'support', host: 'demo.datasafe.dev' }, sentBy: { username: 'agent', host: 'demo.datasafe.dev' } },
        { content: 'Hello', from: { username: 'support', host: 'demo.datasafe.dev' }, sentBy: { pseudonym: 'mp_abcdefghijklmnopqrstuv' } },
        { content: 'Hello', sentBy: { username: 'agent', host: 'demo.datasafe.dev', pseudonym: 'mp_abcdefghijklmnopqrstuv', disclosure: 'pseudonym' } },
        { content: 'Hello', sentBy: { username: 'agent', host: 'demo.datasafe.dev', disclosure: 'none' } }
      ];
      for (const validate of validators) {
        for (const line of lines) {
          assert.ok(validate(line), 'a chat line no longer validates against message/chat-cmc: ' + JSON.stringify(validate.errors));
        }
        for (const sentBy of [
          { username: 'agent' },
          { username: 'agent', host: 'demo.datasafe.dev', disclosure: 'pseudonym' },
          { pseudonym: 'mp_short' }
        ]) {
          assert.ok(!validate({ content: 'Hello', sentBy }), 'message/chat-cmc should refuse sentBy ' + JSON.stringify(sentBy));
        }
      }
    });
  });

  describe('[ETLM-INLINE] inlined shapes stay in step with the type they copy', () => {
    it('[ETLM-INLINE-1] medication/prescription-v1 posology.frequency matches frequency/times-period', () => {
      // The $ref was inlined because schemas compile standalone ([ETLM-REF]). Inlining duplicates
      // the shape, so the two copies can now drift silently. They are one concept and must agree
      // on everything except the description, which is deliberately more specific at the use site.
      const inlined = { ...hds.types['medication/prescription-v1'].properties.posology.properties.frequency };
      const standalone = { ...hds.types['frequency/times-period'] };
      delete inlined.description;
      delete standalone.description;
      assert.deepStrictEqual(
        inlined,
        standalone,
        'the inlined frequency shape has drifted from the standalone frequency/times-period type'
      );
    });
  });

  describe('[ETLM-REF] no schema relies on cross-type $ref', () => {
    // Event type schemas are compiled one at a time, with no dictionary root to resolve against
    // (jsonValidator.ts createValidator builds a fresh ajv per schema), so a "#/types/..." pointer
    // cannot resolve and the compile throws. medication/prescription-v1 shipped that way in
    // be77036; it went unnoticed because nothing compiles the HDS schemas yet (see [ETLM-AJV-2]).
    // Upstream's 366 types contain no $ref at all. Inline the shape instead.
    // Walks the schema looking for an actual `$ref` KEY, rather than matching the serialised text.
    // A substring search over JSON.stringify cannot tell a key from a value, so it also fires on a
    // string that merely equals `$ref`: a data field named `$ref` listed in `required`, or such a
    // value in an `enum`. Prose is safe either way, because JSON.stringify escapes quotes inside
    // string values, so a description mentioning "$ref" never produces the unescaped token. That is
    // a subtle property to depend on, and it is not what the check is trying to express.
    //
    // Known limitation, shared with the string form: a schema declaring a data property literally
    // named `$ref` is flagged too. No such property exists in either dictionary, and the failure is
    // loud rather than silent, so it is left unhandled rather than guessed at.
    function typesWithRefKey (types) {
      function hasRefKey (node) {
        if (node === null || typeof node !== 'object') return false;
        if (Array.isArray(node)) return node.some(hasRefKey);
        if (Object.prototype.hasOwnProperty.call(node, '$ref')) return true;
        return Object.values(node).some(hasRefKey);
      }
      return Object.keys(types).filter((k) => hasRefKey(types[k]));
    }

    it('[ETLM-REF-1] no legacy schema contains a $ref', () => {
      const offenders = typesWithRefKey(legacy.types);
      assert.deepStrictEqual(offenders, [], 'legacy schemas using $ref: ' + offenders.join(', '));
    });

    it('[ETLM-REF-2] no HDS schema contains a $ref', () => {
      const offenders = typesWithRefKey(hds.types);
      assert.deepStrictEqual(offenders, [], 'HDS schemas using $ref (inline them instead): ' + offenders.join(', '));
    });

    it('[ETLM-REF-3] the detector finds a $ref wherever it is nested', () => {
      // Guards the guard: a detector that silently matches nothing would make REF-1/2 pass forever.
      assert.deepStrictEqual(typesWithRefKey({ a: { type: 'object' } }), []);
      assert.deepStrictEqual(typesWithRefKey({ a: { $ref: '#/types/x' } }), ['a']);
      assert.deepStrictEqual(typesWithRefKey({ a: { properties: { b: { $ref: '#/types/x' } } } }), ['a']);
      assert.deepStrictEqual(typesWithRefKey({ a: { oneOf: [{ type: 'null' }, { $ref: '#/types/x' }] } }), ['a']);
      // The case that separates this detector from the substring form it replaced: a string value
      // equal to "$ref" is a data field name, not a reference. The old check fired on it.
      assert.deepStrictEqual(typesWithRefKey({ a: { type: 'object', required: ['$ref'] } }), []);
      assert.deepStrictEqual(typesWithRefKey({ a: { type: 'string', enum: ['$ref', 'other'] } }), []);
    });
  });

  describe('[ETLM-APPS] appStreams eventTypes resolve', () => {
    // src/appStreams.js does not check that the eventType it names exists. appStreams.yaml
    // referenced message/hds-chat-v1 and settings/hds-react-timeline while neither was declared
    // in either dictionary, so the model published app streams keyed on types it never defined:
    // a consumer resolving the stream found no schema, no label and no unit behind its eventType.
    it('[ETLM-APPS-1] every eventType named in appStreams.yaml is declared', () => {
      const yaml = require('yaml');
      const source = fs.readFileSync(path.join(__dirname, '../definitions/appStreams.yaml'), 'utf-8');
      const appStreams = yaml.parse(source);
      const missing = [];
      for (const [key, def] of Object.entries(appStreams)) {
        const eventType = def && def.eventType;
        if (eventType == null) continue;
        if (!legacy.types[eventType] && !hds.types[eventType]) missing.push(key + ' -> ' + eventType);
      }
      assert.deepStrictEqual(missing, [], 'appStreams eventTypes not declared: ' + missing.join(', '));
    });
  });

  describe('[ETLM-KEYS] the two dictionaries stay disjoint', () => {
    it('[ETLM-KEYS-1] no key collides between legacy and HDS types', () => {
      const collisions = Object.keys(hds.types).filter((k) => legacy.types[k]);
      assert.deepStrictEqual(collisions, [], 'colliding type keys: ' + collisions.join(', '));
    });

    it('[ETLM-KEYS-2] no key collides between legacy and HDS extras', () => {
      const legacyExtras = legacy.extras || {};
      const hdsExtras = hds.extras || {};
      const collisions = Object.keys(hdsExtras).filter((k) => legacyExtras[k]);
      assert.deepStrictEqual(collisions, [], 'colliding extra keys: ' + collisions.join(', '));
    });
  });
});
