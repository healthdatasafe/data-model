const assert = require('assert');
const fs = require('fs');
const path = require('path');

// 4.91.0 (site-agents#79, #81, #83): the thematic coded streams and the table that says which coded stream a result
// goes to. See documentation/BLOOD-CHEMISTRY.md § Which coded stream.

describe('[LABT] lab result themes', () => {
  const { itemsById } = require('../src/items');
  const streams = require('../src/streams');
  const { labResultThemes, checkLabResultThemes, codedStreamFor, loincCheckDigitOk } = require('../src/labResultThemes');
  const clone = () => structuredClone(labResultThemes);
  const codesOf = (theme) => Object.entries(labResultThemes.codes).filter(([, t]) => t === theme).map(([c]) => c);
  const named = () => Object.entries(labResultThemes.streams).flatMap(([residual, byTheme]) => [residual, ...Object.values(byTheme)]);

  it('[LABT-1] three themes, immunity alone closed; six residual streams, each with an infection stream beside it', () => {
    assert.deepStrictEqual(labResultThemes.themes, { infection: { closed: false }, immunity: { closed: true }, drugs: { closed: false } });
    assert.deepStrictEqual(labResultThemes.streams, {
      'body-blood-coded': { infection: 'body-blood-infection-coded', immunity: 'body-blood-immunity-coded', drugs: 'body-blood-drugs-coded' },
      'body-urine-coded': { infection: 'body-urine-infection-coded', drugs: 'body-urine-drugs-coded' },
      'body-csf-coded': { infection: 'body-csf-infection-coded' },
      'body-semen-coded': { infection: 'body-semen-infection-coded' },
      'body-stool-coded': { infection: 'body-stool-infection-coded' },
      'body-other-coded': { infection: 'body-other-infection-coded', drugs: 'body-other-drugs-coded' }
    });
    assert.strictEqual(labResultThemes.system, 'http://loinc.org');
    // a test that looks for a pathogen has an infection stream on every specimen
    for (const [residual, byTheme] of Object.entries(labResultThemes.streams)) assert.ok(byTheme.infection, residual);
  });

  it('[LABT-2] every coded stream is named once, and is the stream of an imported lab-result/coded-v1 item', () => {
    const coded = Object.entries(itemsById).filter(([, i]) => i.type === 'imported' && i.eventType === 'lab-result/coded-v1').map(([k]) => k).sort();
    assert.deepStrictEqual(named().sort(), coded);
    assert.strictEqual(coded.length, 16);
    for (const key of coded) assert.strictEqual(itemsById[key].streamId, key);
  });

  it('[LABT-3] a theme stream is a sibling of its residual stream: a grant on one does not reach the other', () => {
    for (const [residual, byTheme] of Object.entries(labResultThemes.streams)) {
      const parent = streams.streamsById[residual].parentId;
      for (const [theme, id] of Object.entries(byTheme)) assert.strictEqual(streams.streamsById[id].parentId, parent, `${residual}.${theme}`);
    }
    assert.strictEqual(streams.streamsById['body-blood-coded'].parentId, 'body-blood');
    assert.strictEqual(streams.streamsById['body-stool'].parentId, 'body');
    assert.strictEqual(streams.streamsById['body-other'].parentId, 'body');
  });

  it('[LABT-4] infection and drugs are offered unticked (consentOptIn); immunity and the residual streams are plain', () => {
    const optIn = named().filter((id) => streams.streamsById[id].consentOptIn === true).sort();
    assert.deepStrictEqual(optIn, ['body-blood-drugs-coded', 'body-blood-infection-coded', 'body-csf-infection-coded', 'body-other-drugs-coded', 'body-other-infection-coded', 'body-semen-infection-coded', 'body-stool-infection-coded', 'body-urine-drugs-coded', 'body-urine-infection-coded']);
    // one theme, one flag: every infection and drugs stream is opt-in, the immunity stream is not
    for (const byTheme of Object.values(labResultThemes.streams)) {
      for (const [theme, id] of Object.entries(byTheme)) assert.strictEqual(streams.streamsById[id].consentOptIn === true, theme !== 'immunity', id);
    }
    // each stream says on the consent screen what it holds, en and fr, and its name is its English label
    for (const id of named()) {
      const s = streams.streamsById[id];
      assert.ok(s.label?.en && s.label?.fr && s.description?.en && s.description?.fr, id);
      assert.strictEqual(s.name, s.label.en, id);
    }
    // the residual streams that existed before 4.91.0 still say what a grant issued before reads
    assert.match(streams.streamsById['body-blood-coded'].description.en, /recorded earlier can include infectious disease tests and drug levels/);
    assert.match(streams.streamsById['body-urine-coded'].description.en, /recorded earlier can include infectious disease tests and drug screening/);
    assert.match(streams.streamsById['body-csf-coded'].description.en, /recorded earlier can include tests for infections/);
    for (const id of ['body-semen-coded', 'body-stool-coded', 'body-other-coded']) assert.doesNotMatch(streams.streamsById[id].description.en, /infection/, id);
  });

  it('[LABT-5] every code: a valid check digit, a declared theme, owned by no item', () => {
    const owned = new Map();
    for (const [key, item] of Object.entries(itemsById)) {
      for (const c of [...(item.references?.loinc || []), ...(item.references?.loincMethod || [])]) owned.set(c, key);
    }
    const codes = Object.entries(labResultThemes.codes);
    assert.ok(codes.length >= 60, `${codes.length} codes`);
    for (const [code, theme] of codes) {
      assert.ok(loincCheckDigitOk(code), `${code}: check digit`);
      assert.ok(labResultThemes.themes[theme], `${code}: theme ${theme}`);
      assert.ok(!owned.has(code), `${code} is owned by ${owned.get(code)}`);
    }
    for (const theme of Object.keys(labResultThemes.themes)) assert.ok(codesOf(theme).length > 0, theme);
    assert.strictEqual(loincCheckDigitOk('20447-9'), true);
    assert.strictEqual(loincCheckDigitOk('20447-8'), false);
    assert.strictEqual(loincCheckDigitOk('not-a-code'), false);
  });

  it('[LABT-6] codedStreamFor: the theme stream beside the specimen\'s coded stream, else that stream', () => {
    const [infection] = codesOf('infection');
    const [immunity] = codesOf('immunity');
    const [drugs] = codesOf('drugs');
    assert.strictEqual(codedStreamFor('body-blood-coded', infection), 'body-blood-infection-coded');
    assert.strictEqual(codedStreamFor('body-blood-coded', immunity), 'body-blood-immunity-coded');
    assert.strictEqual(codedStreamFor('body-blood-coded', drugs), 'body-blood-drugs-coded');
    assert.strictEqual(codedStreamFor('body-other-coded', infection), 'body-other-infection-coded');
    assert.strictEqual(codedStreamFor('body-urine-coded', drugs), 'body-urine-drugs-coded');
    assert.strictEqual(codedStreamFor('body-other-coded', drugs), 'body-other-drugs-coded');
    for (const residual of Object.keys(labResultThemes.streams)) assert.strictEqual(codedStreamFor(residual, infection), residual.replace(/-coded$/, '-infection-coded'));
    // a theme with no stream for the specimen: its coded stream
    assert.strictEqual(codedStreamFor('body-csf-coded', drugs), 'body-csf-coded');
    assert.strictEqual(codedStreamFor('body-urine-coded', immunity), 'body-urine-coded');
    assert.strictEqual(codedStreamFor('body-other-coded', immunity), 'body-other-coded');
    // a code the table does not list, or no LOINC code at all: the coded stream (the writer applies the class rule)
    assert.strictEqual(codedStreamFor('body-blood-coded', '2947-0'), 'body-blood-coded');
    assert.strictEqual(codedStreamFor('body-blood-coded', null), 'body-blood-coded');
    assert.strictEqual(codedStreamFor('body-blood-coded', 'toString'), 'body-blood-coded');
    // only a residual stream is asked: a theme stream, or any other stream, is refused
    assert.throws(() => codedStreamFor('body-blood-infection-coded', infection), /is not a specimen's coded stream/);
    assert.throws(() => codedStreamFor('body-blood-serum', infection), /is not a specimen's coded stream/);
    assert.throws(() => codedStreamFor('toString', infection), /is not a specimen's coded stream/);
  });

  it('[LABT-7] LAB-CODES.md is the pack table: every themed code under its theme, the residual ones under none', () => {
    const doc = fs.readFileSync(path.join(__dirname, '../documentation/LAB-CODES.md'), 'utf8');
    const part = (theme) => {
      const at = doc.indexOf(`<!-- theme: ${theme} -->`);
      assert.ok(at > 0, `the ${theme} tables are marked`);
      const end = doc.indexOf('<!-- theme:', at + 10);
      assert.ok(end > at, `the ${theme} tables are closed`);
      // the LOINC column, by position (the fourth cell), so a `|` in a note hides no row
      const rows = doc.slice(at, end).split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| Result'));
      return rows.map((l) => {
        const m = /^`(\d{1,7}-\d)`$/.exec(l.split('|')[4].trim());
        assert.ok(m, `no LOINC code in the fourth cell: ${l.slice(0, 60)}`);
        return m[1];
      });
    };
    const said = (re, n, what) => { const m = re.exec(doc); assert.ok(m, what); assert.strictEqual(Number(m[1]), n, what); };
    const themed = new Set();
    for (const theme of Object.keys(labResultThemes.themes)) {
      const listed = part(theme);
      assert.strictEqual(new Set(listed).size, listed.length, `${theme}: each code once`);
      assert.deepStrictEqual([...listed].sort(), codesOf(theme).sort(), theme);
      said(new RegExp(`Theme \`${theme}\`[^\\n]*: (\\d+) codes\\.`), listed.length, `the count the page prints for ${theme}`);
      for (const c of listed) themed.add(c);
    }
    assert.strictEqual(themed.size, Object.keys(labResultThemes.codes).length, 'no code under two themes');
    // the residual tables (no theme): no code of a theme, none an item owns
    const residual = part('none');
    assert.ok(residual.length > 0);
    assert.strictEqual(new Set(residual).size, residual.length, 'each residual code once');
    const owned = new Set(Object.values(itemsById).flatMap((i) => [...(i.references?.loinc || []), ...(i.references?.loincMethod || [])]));
    for (const c of residual) {
      assert.ok(loincCheckDigitOk(c), `${c}: check digit`);
      assert.ok(!themed.has(c) && labResultThemes.codes[c] === undefined, `${c} has a theme`);
      assert.ok(!owned.has(c), `${c} is owned by an item`);
    }
    said(/On `body-blood-coded`: (\d+) codes/, residual.length, 'the count the page prints for the codes with no theme');
    // BLOOD-CHEMISTRY.md points at the page, with the same counts
    const bc = fs.readFileSync(path.join(__dirname, '../documentation/BLOOD-CHEMISTRY.md'), 'utf8');
    assert.ok(bc.includes('### Verified codes, round 2 (4.91.0)') && bc.includes('[LAB-CODES.md](LAB-CODES.md)'));
    assert.ok(bc.includes(`${themed.size + residual.length} LOINC codes checked`), 'the total BLOOD-CHEMISTRY.md prints');
  });

  describe('[LABT-LOCK] what a release published never changes', () => {
    const { readLock, mergeLock, checkLabResultThemesLock } = require('../src/labResultThemes');
    const refuses = (mutate, re) => { const t = clone(); mutate(t); assert.throws(() => checkLabResultThemesLock(t), re); };
    it('[LABT-LOCK-1] the lock holds the whole table: npm run labthemes:lock is a no-op', () => {
      const lock = readLock();
      assert.deepStrictEqual(mergeLock(lock, labResultThemes), lock);
      assert.deepStrictEqual(lock.codes, labResultThemes.codes);
      assert.deepStrictEqual(lock.streams, labResultThemes.streams);
      assert.deepStrictEqual(lock.themes, labResultThemes.themes);
      checkLabResultThemesLock(clone());
    });
    it('[LABT-LOCK-2] a code never changes theme and is never removed', () => {
      const [code] = codesOf('infection');
      refuses((t) => { t.codes[code] = 'immunity'; }, new RegExp(`the published code ${code} changes theme: infection → immunity`));
      refuses((t) => { delete t.codes[code]; }, new RegExp(`the published code ${code} \\(infection\\) is removed`));
    });
    it('[LABT-LOCK-3] a theme keeps its closed flag; a theme stream is never removed or replaced', () => {
      refuses((t) => { t.themes.immunity.closed = false; }, /the published theme "immunity" changes its closed flag/);
      refuses((t) => { delete t.streams['body-urine-coded'].drugs; }, /the published drugs stream of "body-urine-coded" \("body-urine-drugs-coded"\) is removed or replaced/);
      refuses((t) => { delete t.streams['body-stool-coded']; }, /the published coded stream "body-stool-coded" is removed/);
    });
    it('[LABT-LOCK-4] additions pass, and the merge keeps what is locked', () => {
      const t = clone();
      t.codes['2947-0'] = 'drugs';
      checkLabResultThemesLock(t);
      assert.strictEqual(mergeLock(readLock(), t).codes['2947-0'], 'drugs');
      const [code] = codesOf('drugs');
      t.codes[code] = 'infection';
      assert.strictEqual(mergeLock(readLock(), t).codes[code], 'drugs', 'the merge never rewrites');
    });
  });

  describe('[LABT-REJ] what the loader refuses', () => {
    const refuses = (mutate, re) => { const t = clone(); mutate(t); assert.throws(() => checkLabResultThemes(t), re); };
    it('[LABT-REJ-1] accepts the model table', () => { checkLabResultThemes(clone()); });
    it('[LABT-REJ-2] a stream that is no coded stream, named twice, not a sibling, or a coded stream left out', () => {
      refuses((t) => { t.streams['body-blood-coded'].drugs = 'body-blood-serum'; }, /"body-blood-serum" \(the drugs stream of "body-blood-coded"\) is not the stream of an imported lab-result\/coded-v1 item/);
      refuses((t) => { t.streams['body-blood-coded'].drugs = 'body-nowhere'; }, /"body-nowhere" \(the drugs stream of "body-blood-coded"\) is no stream/);
      refuses((t) => { t.streams['body-urine-coded'].infection = 'body-blood-infection-coded'; }, /stream "body-blood-infection-coded" is named twice/);
      refuses((t) => { t.streams['body-urine-coded'].infection = 'body-other-infection-coded'; delete t.streams['body-other-coded'].infection; }, /"body-other-infection-coded" is not a sibling of "body-urine-coded"/);
      refuses((t) => { delete t.streams['body-stool-coded']; }, /the coded stream "body-stool-coded" is not named/);
    });
    it('[LABT-REJ-3] a theme that is none, with no stream, or closed and empty', () => {
      refuses((t) => { t.streams['body-blood-coded'].molecular = 'body-blood-drugs-coded'; }, /"molecular" is no theme/);
      refuses((t) => { t.themes.molecular = { closed: false }; }, /theme "molecular" has no stream/);
      refuses((t) => { for (const c of codesOf('immunity')) delete t.codes[c]; }, /the closed theme "immunity" lists no code/);
      refuses((t) => { t.themes.drugs.open = true; }, /invalid/);
    });
    it('[LABT-REJ-5] the streams of one theme that do not agree on consentOptIn; a code an item also matches on import', () => {
      const s = structuredClone(streams.streamsById);
      delete s['body-stool-infection-coded'].consentOptIn;
      assert.throws(() => checkLabResultThemes(clone(), itemsById, s), /the infection streams do not agree on consentOptIn/);
      const t = clone();
      t.codes['3141-9'] = 'drugs';
      assert.throws(() => checkLabResultThemes(t), /code 3141-9 is owned by the item "body-weight"/);
    });
    it('[LABT-REJ-4] a code with a wrong check digit, an unknown theme, or an item as owner', () => {
      refuses((t) => { t.codes['20447-8'] = 'infection'; }, /code 20447-8: the check digit is wrong/);
      refuses((t) => { t.codes[codesOf('drugs')[0]] = 'molecular'; }, /"molecular" is no theme/);
      refuses((t) => { t.codes['2160-0'] = 'drugs'; }, /code 2160-0 is owned by the item "body-blood-serum-creatinine"/);
      refuses((t) => { t.codes.abc = 'drugs'; }, /invalid/);
    });
  });

  it('[LABT-8] the total sperm count: a WHO core parameter, on count/mega, beside the total motile count', () => {
    const item = itemsById['body-semen-count-total'];
    assert.strictEqual(item.eventType, 'count/mega');
    assert.deepStrictEqual(item.references, { snomed: ['167804000'], loinc: ['107184-4'] });
    assert.strictEqual(streams.streamsById['body-semen-count-total'].parentId, 'body-semen');
    assert.notStrictEqual(item.streamId, itemsById['body-semen-tmc'].streamId);
  });
});
