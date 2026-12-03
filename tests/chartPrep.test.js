const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const AjvDraft04 = require('ajv-draft-04');

// clientData.hdsChartPrep (4.76.0): the roles of a chart photo's attachments, and the check on the device. See
// documentation/DOCUMENTS.md § A chart photo prepared on the device.

const keys = require('../src/schemas/clientDataKeys');

const FLAVOURS = [
  ['draft-04 (the cores)', () => new AjvDraft04({ strict: false, allErrors: true, coerceTypes: false, logger: false })],
  ['draft-07', () => new Ajv({ strict: false, allErrors: true, coerceTypes: false, logger: false })]
];
const PORTABLE = /"(if|then|else|const|not|\$ref)"/;

const full = (patch = {}) => ({
  v: 1,
  lib: 'hds-chart-prep@0.1.0',
  files: { original: 'chart.jpg', reprocessed: 'chart-reprocessed.jpg', payload: 'chart-prep.json' },
  check: { status: 'ok', codes: [] },
  ...patch
});
const withFiles = (files) => full({ files: { original: 'chart.jpg', ...files } });
const withCheck = (check) => full({ check: { status: 'ok', ...check } });
// one wrong name, the other roles as they should be
const inRole = (role, name) => full({ files: { ...full().files, [role]: name } });
const ROLES = ['original', 'reprocessed', 'payload'];
// the codes of hds-chart-prep 0.1.0
const CHECK_CODES = ['decode-failed', 'decode-unsupported', 'decode-too-large', 'too-small', 'low-resolution', 'not-a-chart', 'no-grid', 'chart-cut',
  'columns-missing', 'rows-missing', 'placement-not-proven', 'tilted', 'too-tilted', 'blurred', 'too-dark', 'uneven-light', 'not-checked'];
const without = (o, k) => { const c = { ...o }; delete c[k]; return c; };
const codes = (n, length = 4) => Array.from({ length: n }, (_, i) => ('a' + i).padEnd(length, 'x'));

describe('[CHP] clientData.hdsChartPrep (4.76.0)', () => {
  for (const [flavour, make] of FLAVOURS) {
    describe(`[CHP-KEY] the schema, ${flavour}`, () => {
      let check;
      before(() => { check = make().compile(keys.hdsChartPrep); });

      it('[CHP-KEY-1] accepts the three files, the original alone, a payload without a reprocessed picture, each status, the bounds', () => {
        const longest = 'a@1'.padEnd(80, '0');
        assert.strictEqual(longest.length, 80);
        for (const ok of [
          full(),
          without(full(), 'check'),
          withFiles({}),
          withFiles({ payload: 'chart-prep.json' }),
          full({ lib: 'hds-chart-prep@0.1.0+core.24f9d89' }),
          full({ lib: longest }),
          ...['ok', 'advice', 'blocked'].map((status) => full({ check: { status } })),
          ...['unsupported', 'failed', 'timeout'].map((why) => full({ check: { status: 'not-run', why } })),
          full({ check: { status: 'blocked', sentAnyway: true } }),
          withCheck({ status: 'blocked', codes: ['too-small', 'chart-cut'], sentAnyway: true }),
          withCheck({ status: 'not-run', why: 'timeout', codes: ['not-checked'] }),
          withCheck({ codes: CHECK_CODES.slice(0, 8) }),
          ...CHECK_CODES.map((c) => withCheck({ codes: [c] })),
          withCheck({ codes: codes(8, 40) })
        ]) {
          assert.ok(check(ok), JSON.stringify(ok).slice(0, 200) + ' ' + JSON.stringify(check.errors));
        }
      });

      it('[CHP-KEY-2] refuses what is not an object, a missing field, an unknown key at each level', () => {
        for (const bad of [
          null, [], 'chart.jpg', 1, {},
          ...['v', 'lib', 'files'].map((k) => without(full(), k)),
          full({ files: { reprocessed: 'chart-reprocessed.jpg', payload: 'chart-prep.json' } }),
          full({ check: { codes: [] } }),
          full({ cells: [] }),
          withFiles({ light: 'chart-light.jpg' }),
          withCheck({ colour: 'green' }),
          withCheck({ text: 'free text' }),
          withCheck({ ms: 410 })
        ]) {
          assert.ok(!check(bad), JSON.stringify(bad));
        }
      });

      it('[CHP-KEY-3] refuses each field with a wrong type or out of its bounds', () => {
        for (const bad of [
          ...[0, 2, 1.5, '1', null, true].map((v) => full({ v })),
          ...['a@1'.padEnd(81, '0'), 1, null, {}].map((lib) => full({ lib })),
          ...[null, [], 'chart.jpg', ['chart.jpg']].map((files) => full({ files })),
          ...ROLES.flatMap((role) => ['', 'a'.repeat(65), 'a b.jpg', 'a/b.jpg', 'é.jpg', 'CHART.JPG', 1, null, ['chart.jpg']].map((name) => inRole(role, name))),
          ...[null, [], 'ok', true].map((c) => full({ check: c })),
          ...['', 'OK', 'warn', 'unchecked', 1, null].map((status) => withCheck({ status })),
          ...['blurred', null, {}, codes(9), codes(1, 41), [1], [null], [['blurred']]].map((c) => withCheck({ codes: c })),
          ...['true', 1, null].map((sentAnyway) => withCheck({ status: 'blocked', sentAnyway })),
          ...['', 'offline', 1, null].map((why) => withCheck({ status: 'not-run', why }))
        ]) {
          assert.ok(!check(bad), JSON.stringify(bad).slice(0, 240));
        }
      });

      it('[CHP-KEY-4] refuses free text, a URL, another name, a role reused, a reprocessed picture alone, a field without its status', () => {
        for (const bad of [
          ...['', 'x'.repeat(80), 'Marie Dupont, iPhone 17, Lausanne', 'https://evil.example/x?token=abc', 'hds-chart-prep', 'hds-chart-prep@'].map((lib) => full({ lib })),
          ...[['red sticker day 14', 'Marie: bleeding'], [''], ['blurred', 'blurred'], ['Blurred'], ['a b'], ['a', 'a']].map((c) => withCheck({ codes: c })),
          // the same file in the three roles
          full({ files: { original: 'chart.jpg', reprocessed: 'chart.jpg', payload: 'chart.jpg' } }),
          full({ files: { original: 'chart-reprocessed.jpg' } }),
          ...ROLES.flatMap((role) => ['..', 'x.exe', 'a.html'].map((name) => inRole(role, name))),
          withFiles({ reprocessed: 'chart-reprocessed.jpg' }),
          ...['ok', 'advice', 'blocked'].map((status) => full({ check: { status, why: 'timeout' } })),
          full({ check: { status: 'not-run' } }),
          ...['ok', 'advice'].map((status) => full({ check: { status, sentAnyway: true } })),
          full({ check: { status: 'not-run', why: 'timeout', sentAnyway: true } }),
          ...['ok', 'blocked'].map((status) => full({ check: { status, sentAnyway: false } }))
        ]) {
          assert.ok(!check(bad), JSON.stringify(bad).slice(0, 240));
        }
      });
    });
  }

  it('[CHP-SHAPE-1] closed at each level, portable, exactly these fields, published', () => {
    const s = keys.hdsChartPrep;
    assert.ok(!PORTABLE.test(JSON.stringify(s)));
    for (const o of [s, s.properties.files, s.properties.check]) assert.strictEqual(o.additionalProperties, false);
    assert.deepStrictEqual(Object.keys(s.properties), ['v', 'lib', 'files', 'check']);
    assert.deepStrictEqual(s.required, ['v', 'lib', 'files']);
    assert.deepStrictEqual(Object.keys(s.properties.files.properties), ['original', 'reprocessed', 'payload']);
    assert.deepStrictEqual(s.properties.files.required, ['original']);
    assert.deepStrictEqual(Object.keys(s.properties.check.properties), ['status', 'codes', 'sentAnyway', 'why']);
    assert.deepStrictEqual(s.properties.check.required, ['status']);
    const names = Object.fromEntries(Object.entries(s.properties.files.properties).map(([role, p]) => [role, p.enum]));
    assert.deepStrictEqual(names, { original: ['chart.jpg'], reprocessed: ['chart-reprocessed.jpg'], payload: ['chart-prep.json'] });
    assert.deepStrictEqual(s.properties.files.dependencies, { reprocessed: ['payload'] });
    assert.deepStrictEqual(s.properties.check.dependencies, {
      sentAnyway: { properties: { status: { enum: ['blocked'] } } },
      why: { properties: { status: { enum: ['not-run'] } } }
    });
    assert.deepStrictEqual(s.properties.check.anyOf, [{ properties: { status: { enum: ['ok', 'advice', 'blocked'] } } }, { required: ['why'] }]);
    const published = keys.toBePublished().find((f) => f.content === s);
    assert.ok(published, 'published');
    assert.strictEqual(published.path + published.filename, './json-schemas/hds-chart-prep.json');
    assert.strictEqual(s.$id, 'https://model.datasafe.dev/json-schemas/hds-chart-prep.json');
  });

  it('[CHP-DOC-1] DOCUMENTS.md: the example validates and names the files of the table; the rules are stated; PROVENANCE.md indexes the key', () => {
    const text = fs.readFileSync(path.join(__dirname, '../documentation/DOCUMENTS.md'), 'utf-8');
    const section = text.split('### A chart photo prepared on the device (4.76.0)\n')[1].split('\n## ')[0];
    const example = JSON.parse(section.match(/```json\n([\s\S]*?)\n```/)[1]);
    assert.strictEqual(example.type, 'file/xds-v1');
    const ajv = new Ajv({ strict: false });
    assert.ok(ajv.validate(keys.hdsChartPrep, example.clientData.hdsChartPrep), JSON.stringify(ajv.errors));
    for (const [role, name] of Object.entries(example.clientData.hdsChartPrep.files)) {
      assert.ok(section.includes(`| \`${role}\` | \`${name}\` |`), role);
    }
    const flat = section.replace(/\s+/g, ' ');
    for (const s of [
      'The original is the first attachment and the only one a reader must understand.',
      'A role is one attachment, by its name.',
      'It counts only when exactly one attachment of the event has the name `files` gives and the type above',
      'a reader uses the original only.',
      'or when `files.original` does not name the first attachment, a reader uses the original only.',
      'In the same run and with the same access, it adds the other files to the event it has just created',
      'No other program adds these files and none adds them later',
      'The reprocessed picture and the payload are made from the original and can be removed at any time, together, by her app',
      'The original is never removed alone: removing it is deleting the event.',
      'only the first attachment is a `DocumentReference.content` and a `Binary`; the other files are neither',
      'no writer puts a second file on an event on `documents` or below.',
      'Neither it nor the key holds anything of what is written or stuck on the chart.',
      'The payload\'s own format is not defined here'
    ]) assert.ok(flat.includes(s), s);
    const only = 'On an event that carries `clientData.hdsChartPrep` (whatever its `v`): the first attachment only;';
    for (const f of ['DOCUMENTS.md', 'FHIR-MAPPING.md']) {
      assert.ok(fs.readFileSync(path.join(__dirname, '../documentation', f), 'utf-8').replace(/\s+/g, ' ').includes(only), f);
    }
    const prov = fs.readFileSync(path.join(__dirname, '../documentation/PROVENANCE.md'), 'utf-8');
    assert.ok(prov.includes('| `clientData.hdsChartPrep` (on a chart photo, 4.76.0) |'), 'index row');
    assert.ok(prov.includes('(DOCUMENTS.md#a-chart-photo-prepared-on-the-device-4760)'), 'link');
  });
});
