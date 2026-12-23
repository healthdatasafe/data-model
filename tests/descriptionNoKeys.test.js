const assert = require('assert');

// AGENTS.md § 6b: a description is shown to the person, so it never names an item key. A pointer to a twin or a
// replacement is said in words; the key goes in `devNotes` (B-2026-11-19-6, B-32 / C-36, 4.98.1).

describe('[DESCKEY] Item descriptions name no item key', () => {
  const { itemsById } = require('../src/items');
  const keys = new Set(Object.keys(itemsById));

  it('[DESCKEY-1] no en or fr description holds an item key', () => {
    const found = [];
    for (const [key, item] of Object.entries(itemsById)) {
      for (const lang of ['en', 'fr']) {
        const text = item.description?.[lang];
        if (typeof text !== 'string') continue;
        for (const token of text.match(/[a-z0-9]+(?:-[a-z0-9]+)+/g) || []) {
          if (keys.has(token)) found.push(`${key}.${lang}: ${token}`);
        }
      }
    }
    assert.deepStrictEqual(found, []);
  });

  it('[DESCKEY-2] every presence twin names its graded twin in devNotes, on the same stream', () => {
    let count = 0;
    for (const [key, item] of Object.entries(itemsById)) {
      if (item.eventType !== 'activity/plain' || !item.deprecated) continue;
      const m = (item.devNotes || '').match(/^Presence twin of `([a-z0-9-]+)`/);
      const graded = Object.values(itemsById).some(o => o !== item && !o.deprecated && o.streamId === item.streamId);
      if (!graded) continue;
      assert.ok(m, `${key}: devNotes start with "Presence twin of \`<key>\`"`);
      count++;
      assert.ok(itemsById[m[1]], `${key}: twin ${m[1]} exists`);
      assert.strictEqual(itemsById[m[1]].streamId, item.streamId, key);
      assert.ok(item.label.fr && item.description.fr, `${key}: en and fr`);
    }
    assert.ok(count >= 63, `${count} presence twins`);
  });
});
