const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const AjvDraft04 = require('ajv-draft-04');

// clientData.hdsFileSourceKeys (4.68.0): every file known to be an imported document. See documentation/PROVENANCE.md
// § clientData.hdsFileSourceKeys and documentation/DOCUMENTS.md § FHIR.

const keys = require('../src/schemas/clientDataKeys');

const FLAVOURS = [
  ['draft-04 (the cores)', () => new AjvDraft04({ strict: false, allErrors: true, coerceTypes: false, logger: false })],
  ['draft-07', () => new Ajv({ strict: false, allErrors: true, coerceTypes: false, logger: false })]
];
const PORTABLE = /"(if|then|else|const|not|\$ref)"/;
// The segment grammar of an events.get clientData path (open-pryv.io eventMatchQuery SEGMENT_REGEXP).
const PATH_SEGMENT = /^[a-zA-Z0-9_:-]+$/;

const sha = (k) => crypto.createHash('sha256').update(k, 'utf8').digest('hex');
const entry = (k) => [sha(k), k];
const PDF = 'ehrbridge:Binary:src1/XR-197198634';
const HTML = 'ehrbridge:Binary:src1/TR-197198634';
const INLINE = 'ehrbridge:sha256:' + 'ab'.repeat(32);
const DOTTED = 'ehrbridge:Binary:src1/e0w0LEDCYtfckT6N.CkJKCw3';

function jsonBlocks (file) {
  const text = fs.readFileSync(path.join(__dirname, '../documentation', file), 'utf-8');
  return [...text.matchAll(/```json\n([\s\S]*?)\n```/g)].map((m) => JSON.parse(m[1]));
}
const doc = (file) => fs.readFileSync(path.join(__dirname, '../documentation', file), 'utf-8').replace(/\s+/g, ' ');

describe('[FSK] clientData.hdsFileSourceKeys (4.68.0)', () => {
  for (const [flavour, make] of FLAVOURS) {
    describe(`[FSK-KEY] the schema, ${flavour}`, () => {
      let check;
      before(() => { check = make().compile(keys.hdsFileSourceKeys); });

      it('[FSK-KEY-1] accepts one file, several files, a dotted id, inline bytes, a mixed-tool map, a 256-character value, 50 entries', () => {
        assert.strictEqual(('ehrbridge:Binary:' + 'x'.repeat(239)).length, 256);
        for (const ok of [
          Object.fromEntries([entry(PDF)]),
          Object.fromEntries([entry(PDF), entry(HTML), entry(INLINE), entry(DOTTED)]),
          Object.fromEntries([entry(PDF), entry('other-bridge:Binary:s2/XR-197198634'), entry('healthfiles:letter:2024-03-12')]),
          Object.fromEntries([entry('ehrbridge:Binary:' + 'x'.repeat(239))]),
          Object.fromEntries(Array.from({ length: 50 }, (_, i) => entry(`ehrbridge:Binary:src1/f-${i}`)))
        ]) {
          assert.ok(check(ok), JSON.stringify(check.errors));
        }
      });

      it('[FSK-KEY-2] refuses an empty map, an array, a name that is not a 64-hex hash, a value that is not a sourceKey or is 257 characters, 51 entries', () => {
        const h = sha(PDF);
        assert.strictEqual(('ehrbridge:Binary:' + 'x'.repeat(240)).length, 257);
        for (const bad of [
          {}, [PDF], PDF, null,
          { [h.toUpperCase()]: PDF }, { [h.slice(1)]: PDF }, { [h + '0']: PDF }, { [PDF]: PDF },
          { [h]: true }, { [h]: [PDF] }, { [h]: { key: PDF } }, { [h]: '' },
          { [h]: 'Binary/XR-197198634' }, { [h]: 'ehrbridge:Binary' }, { [h]: 'EHR:Binary:src1/x' }, { [h]: 'ehrbridge:Binary:src1/a b' },
          { [h]: 'ehrbridge:Binary:' + 'x'.repeat(240) },
          Object.fromEntries(Array.from({ length: 51 }, (_, i) => entry(`ehrbridge:Binary:src1/f-${i}`)))
        ]) {
          assert.ok(!check(bad), JSON.stringify(bad).slice(0, 100));
        }
      });
    });
  }

  it('[FSK-KEY-3] portable subset, published with the pack, a property name is a searchable path segment', () => {
    assert.ok(!PORTABLE.test(JSON.stringify(keys.hdsFileSourceKeys)));
    const published = keys.toBePublished().find((f) => f.content === keys.hdsFileSourceKeys);
    assert.ok(published, 'published');
    assert.strictEqual(published.path + published.filename, './json-schemas/hds-file-source-keys.json');
    assert.strictEqual(keys.hdsFileSourceKeys.$id, 'https://model.datasafe.dev/json-schemas/hds-file-source-keys.json');
    for (const k of [PDF, HTML, INLINE, DOTTED]) assert.ok(PATH_SEGMENT.test(sha(k)), k);
    for (const k of [PDF, DOTTED]) assert.ok(!PATH_SEGMENT.test(k), 'the key itself is not a path segment: ' + k);
  });

  it('[FSK-DOC-1] PROVENANCE.md: the example validates, each name is its value\'s SHA-256, the sourceKey is one of the values', () => {
    const e = jsonBlocks('PROVENANCE.md').find((b) => b.clientData?.hdsFileSourceKeys);
    assert.ok(e, 'PROVENANCE.md shows the key');
    assert.strictEqual(e.type, 'file/xds-v1');
    const map = e.clientData.hdsFileSourceKeys;
    assert.ok(new Ajv({ strict: false }).validate(keys.hdsFileSourceKeys, map));
    for (const [name, value] of Object.entries(map)) assert.strictEqual(name, sha(value), value);
    assert.ok(Object.values(map).includes(e.clientData.sourceKey), 'the key file\'s key is in the map');
  });

  it('[FSK-DOC-2] the rules are stated: meaning, sourceKey, the cap, a deterministic lookup, trashed, other tools, visibility', () => {
    const p = doc('PROVENANCE.md');
    assert.ok(p.includes('| `clientData.hdsFileSourceKeys` (on an imported document event, 4.68.0) |'), 'index row');
    for (const s of [
      'The files known to be this document. An entry does not mean the file is attached to the event',
      '`sourceKey` is unchanged.',
      'It is one of the values when the map was created by the tool that wrote `sourceKey`; a tool that creates the map on its own older event includes that `sourceKey`.',
      // 3. the cap
      'At 50 the importer adds nothing, evicts nothing, and counts it in its run report.',
      'A candidate with more than 50 files writes its key file\'s key first, then the others in sorted key order, up to 50.',
      // 4. a deterministic lookup
      '`clientData: [{ "path": "sourceKey", "in": ["k1", "…", "kn"] }]`',
      '`clientData: [{ "path": "hdsFileSourceKeys.<sha256 hex of ki>", "eq": "ki" }]`',
      '**It takes the union of all the hits and chooses the oldest `created`**',
      'the result depends neither on the order of the files nor on the order of the calls.',
      // 5. trashed
      'Its keys are still added on a hit, so a later pull naming only a newer file of it does not write it again; it stays trashed and is never restored.',
      // 6. another writer's event
      '**A tool adds only entries with its own `<tool>:` prefix** and never changes or removes another tool\'s.',
      'by its keys or by `uniqueId`',
      'It never removes an entry',
      'Deleting an attachment leaves its entry',
      'A run never adds a file to a found document (DOCUMENTS.md § A document already held), so a file she deleted is not attached again.',
      '**A document written before 4.68.0** has no map.',
      'printable ASCII without spaces',
      'A `<tool>:sha256:<hex>` key names bytes, with no source',
      'A `sha256:` value is a fingerprint of the file\'s content',
      '`<source>` is an opaque id the importer gives the server, never its URL or name.'
    ]) assert.ok(p.includes(s), s);
    const d = doc('DOCUMENTS.md');
    for (const s of [
      '`clientData.hdsFileSourceKeys` holds the `sourceKey` of each file known to be this document',
      'takes the union of the hits and chooses the oldest `created`',
      'a trashed document included (it stays trashed)',
      'keys of its own `<tool>:` prefix the index lacks, up to 50 entries (then adds nothing and counts it)',
      'never another tool\'s touched',
      'a `sha256:` value is a fingerprint of the file\'s content',
      // 4.68.1 (B-2026-12-02-15): an importer never adds a file to an event it found
      'and never adds a file to it, also when the event has no attachment: an importer attaches files only in the create that writes the event, so it cannot tell a failed upload from a file she removed, and a re-run never restores what the person removed.',
      'Only the writer whose upload failed repairs it, by uploading the file again in its own run; any other writer leaves the event as it is. If she deletes it for good, the next import writes the document again.'
    ]) assert.ok(d.includes(s), s);
    assert.ok(!d.includes('adds its file only when'), 'the old rule is gone');
  });
});
