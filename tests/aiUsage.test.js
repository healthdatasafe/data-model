const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const AjvDraft04 = require('ajv-draft-04');
const addFormats = require('ajv-formats');
const YAML = require('yaml');

// AI usage and allowance on the managed store (4.67.0, plan 128 D87). See documentation/AI-USAGE.md.

describe('[AIU] AI usage and allowance (4.67.0)', () => {
  const { eventTypesById } = require('../src/eventTypes');
  const { itemsById } = require('../src/items');
  const USAGE = 'usage/ai-v1';
  const BUDGET = 'budget/ai-v1';

  const usage = {
    service: 'hds-reader',
    writer: 'hds-reader-chat',
    engineVersion: '0.54.0',
    task: 'form-creighton',
    kind: 'menstrual-cycle-chart',
    model: 'eu.anthropic.claude-sonnet-5-5',
    backend: 'bedrock:eu.anthropic.claude-sonnet-5-5',
    device: 'provider',
    calls: 12,
    inputTokens: 40210,
    outputTokens: 9120,
    ms: 81234,
    chf: 0.21,
    pricing: 'bedrock-2026-11-24',
    period: '2026-12',
    monthToDate: { steps: 3, calls: 14, chf: 0.24 }
  };
  const textLayer = { service: 'hds-reader', writer: 'hds-reader-partner', engineVersion: '0.54.0', task: 'reading-print', kind: 'laboratory-report', backend: 'text-layer', device: 'host-ch', calls: 0, ms: 412, period: '2026-12', monthToDate: { steps: 1, calls: 0 } };
  const budget = { service: 'hds-reader', active: true, monthlyCapCalls: 1500, setBy: 'hds', reason: 'enabled' };

  for (const [flavour, make] of [
    ['draft-04 (the cores)', () => new AjvDraft04({ strict: false, allErrors: true, coerceTypes: false, validateFormats: true, logger: false })],
    ['draft-07', () => new Ajv({ strict: false, allErrors: true, coerceTypes: false, logger: false })]
  ]) {
    describe(`[AIU-ET] ${flavour}`, () => {
      let vUsage;
      let vBudget;
      before(() => {
        const ajv = make();
        addFormats(ajv);
        vUsage = ajv.compile(eventTypesById(USAGE));
        vBudget = ajv.compile(eventTypesById(BUDGET));
      });

      it('[AIU-ET-1] a priced model step, a text-layer step, a budget', () => {
        assert.ok(vUsage(usage), JSON.stringify(vUsage.errors));
        assert.ok(vUsage(textLayer), JSON.stringify(vUsage.errors));
        assert.ok(vBudget(budget), JSON.stringify(vBudget.errors));
        assert.ok(vBudget({ service: 'hds-reader', active: false, setBy: 'hds', reason: 'relationship-revoked' }), JSON.stringify(vBudget.errors));
        for (const reason of ['enabled', 'resumed', 'relationship-accepted', 'relationship-revoked', 'cap-changed', 'suspended']) assert.ok(vBudget({ ...budget, reason }), reason);
      });

      it('[AIU-ET-2] closed: no id, name, label, value or date of a document can be added', () => {
        for (const extra of [{ documentId: 'ck1' }, { eventId: 'ck1' }, { session: 's' }, { fileName: 'a.pdf' }, { label: 'Ferritine' }, { value: 41 }, { documentDate: '2026-11-03' }, { subject: 'x' }, { account: 'alice' }]) {
          assert.ok(!vUsage({ ...usage, ...extra }), JSON.stringify(extra));
          assert.ok(!vBudget({ ...budget, ...extra }), JSON.stringify(extra));
        }
        assert.ok(!vUsage({ ...usage, monthToDate: { ...usage.monthToDate, last: 'ck1' } }), 'monthToDate closed');
        assert.ok(!vBudget({ ...budget, monthlyCapChf: 5 }), 'no CHF cap in v1');
      });

      it('[AIU-ET-3] chf over 0 or absent, with pricing; counts whole and not negative; a cap of at least 1', () => {
        assert.ok(!vUsage({ ...usage, chf: 0 }), 'chf 0');
        assert.ok(vUsage({ ...usage, chf: 0.000001 }), 'the smallest priced cost');
        assert.ok(!vUsage({ ...usage, monthToDate: { ...usage.monthToDate, chf: 0 } }), 'monthToDate.chf 0');
        const { pricing: _p, ...noPricing } = usage;
        assert.ok(!vUsage(noPricing), 'chf without pricing');
        const { chf: _c, ...noChf } = usage;
        assert.ok(!vUsage(noChf), 'pricing without chf');
        assert.ok(!vBudget({ ...budget, monthlyCapCalls: 0 }), 'a cap of 0: active false instead');
        assert.ok(vBudget({ ...budget, monthlyCapCalls: 1 }));
        for (const k of ['calls', 'inputTokens', 'outputTokens', 'ms']) {
          assert.ok(!vUsage({ ...usage, [k]: -1 }), k + ' -1');
          assert.ok(!vUsage({ ...usage, [k]: 1.5 }), k + ' 1.5 (whole)');
        }
        assert.ok(!vUsage({ ...usage, monthToDate: { steps: 1 } }), 'monthToDate.calls required');
      });

      it('[AIU-ET-4] codes and versions are constrained', () => {
        for (const [k, v] of [['writer', 'Reader Chat'], ['service', 'HDS Reader'], ['device', 'cloud'], ['period', '2026-13'], ['period', '2026-12-01'], ['engineVersion', 'v0.54.0'], ['task', 'Form Creighton'], ['kind', 'Lab report'], ['model', ' claude'], ['model', 'm'.repeat(97)], ['backend', 'b'.repeat(129)], ['pricing', '2026/11']]) {
          assert.ok(!vUsage({ ...usage, [k]: v }), `${k} ${JSON.stringify(v).slice(0, 40)}`);
        }
        for (const k of ['service', 'writer', 'engineVersion', 'task', 'device', 'calls', 'ms', 'period', 'monthToDate']) {
          const { [k]: _, ...partial } = usage;
          assert.ok(!vUsage(partial), 'without ' + k);
        }
        assert.ok(!vBudget({ ...budget, setBy: 'person' }), 'setBy hds only');
        assert.ok(!vBudget({ ...budget, reason: 'because' }));
        assert.ok(!vBudget({ ...budget, active: 'yes' }));
        for (const k of ['service', 'active', 'setBy', 'reason']) {
          const { [k]: _, ...partial } = budget;
          assert.ok(!vBudget(partial), 'without ' + k);
        }
      });
    });
  }

  describe('[AIU-MODEL] place in the model', () => {
    it('[AIU-MODEL-1] no item is on these types (managed-store streams, not model streams), and no if/then', () => {
      const on = Object.entries(itemsById).filter(([, i]) => [USAGE, BUDGET].includes(i.eventType)).map(([k]) => k);
      assert.deepStrictEqual(on, []);
      for (const t of [USAGE, BUDGET]) assert.ok(!/"(if|then|else)"/.test(JSON.stringify(eventTypesById(t))), t);
    });

    it('[AIU-MODEL-2] AI-USAGE.md names both types, both streams, the registered codes and the content rule', () => {
      const doc = fs.readFileSync(path.join(__dirname, '../documentation/AI-USAGE.md'), 'utf-8');
      for (const s of [USAGE, BUDGET, ':_managed:ai-usage', ':_managed:ai-budget', 'Nothing of a document\'s content', 'holdCode: monthly-limit', 'holdCode: paused', '`hds-reader`', '`hds-reader-chat`', '`hds-reader-partner`']) assert.ok(doc.includes(s), s);
      for (const t of [USAGE, BUDGET]) assert.doesNotMatch(eventTypesById(t).description, /\bD[0-9]+\b/, 'no plan-internal decision id in published text');
    });

    it('[AIU-MODEL-3] the registered kinds: laboratory-report is a documentKinds key, menstrual-cycle-chart is registered in AI-USAGE.md', () => {
      const kinds = YAML.parse(fs.readFileSync(path.join(__dirname, '../definitions/documentKinds.yaml'), 'utf-8'));
      assert.ok(Object.keys(kinds.kinds).includes('laboratory-report'));
      const doc = fs.readFileSync(path.join(__dirname, '../documentation/AI-USAGE.md'), 'utf-8');
      assert.match(doc, /\| `kind` \(`hds-reader`\) \| `laboratory-report` [^|]*`menstrual-cycle-chart`/);
    });
  });
});
