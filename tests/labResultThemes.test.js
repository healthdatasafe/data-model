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

  // Round 3 (4.94.0): the codes an importer reported on a hospital archive. What CI cannot prove stays a review
  // fact: that a code is ACTIVE in LOINC, and that two codes are method twins (same component, property and scale).
  describe('[LABT-R3] round 3: figure codes of the screens, method twins of the immunity codes', () => {
    const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const doc = read('documentation/LAB-CODES.md');
    const flat = (text) => text.replace(/^# ?/gm, '').replace(/\s+/g, ' ');
    const rowOf = (code) => doc.split('\n').find((l) => l.startsWith('| ') && l.split('|')[4]?.trim() === `\`${code}\``);
    const themeOf = (code) => labResultThemes.codes[code];
    const section = (theme) => {
      const at = doc.indexOf(`<!-- theme: ${theme} -->`);
      return doc.slice(at, doc.indexOf('<!-- theme:', at + 10)).split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| Result'));
    };
    const ROUND3 = {
      infection: ['30083-0', '106938-4', '5185-4', '5191-2', '5198-7', '41399-7', '25416-9', '25417-7', '5223-3', '25729-5', '25730-3', '10723-5', '5388-4', '5390-0', '63464-2', '5404-9',
        '58452-4', '31845-1', '22316-4', '22327-1', '22357-8', '11597-2', '8048-1'],
      immunity: ['5194-6', '39535-0', '75409-3', '58770-9', '49189-4', '58787-3', '7966-5', '40667-8', '63462-6', '17763-4', '41512-5', '22313-1', '5180-5', '5368-6', '7985-5', '7986-3', '7987-1',
        '85955-3', '86038-7', '86081-7', '86108-8', '86129-4', '86138-5', '40905-2', '40911-0', '86148-4', '86166-6', '40926-8', '86099-9', '86123-7', '85974-4', '85992-6', '47356-1', '86010-6', '40913-6',
        '40915-1', '86021-3', '86046-0', '86053-6', '86061-9', '47349-6']
    };

    it('[LABT-R3-1] the 64 codes of round 3, each with its theme: 23 infection, 41 immunity', () => {
      assert.strictEqual(ROUND3.infection.length, 23);
      assert.strictEqual(ROUND3.immunity.length, 41);
      assert.strictEqual(new Set([...ROUND3.infection, ...ROUND3.immunity]).size, 64);
      for (const [theme, codes] of Object.entries(ROUND3)) for (const c of codes) assert.strictEqual(themeOf(c), theme, c);
      // the totals are held by [LABT-7] (the table, the page and the printed counts); here only that nothing left
      assert.ok(codesOf('infection').length >= 139 && codesOf('immunity').length >= 104 && codesOf('drugs').length >= 63);
    });

    it('[LABT-R3-2] a screen printed as a figure: its [Units/volume] code is listed beside its [Presence] code, both infection', () => {
      // [Presence] code → the [Units/volume] codes of the same component (by Immunoassay, methodless)
      const screens = {
        '5195-3': ['63557-3', '58452-4'], // HBsAg
        '13954-3': ['5191-2', '31845-1'], // HBeAg
        '16933-4': ['106938-4', '22316-4'], // anti-HBc
        '24113-3': ['5185-4'], // anti-HBc IgM: the immunoassay code only
        '16128-1': ['5198-7', '22327-1'], // anti-HCV
        '56888-1': ['58900-2'], // HIV Ag/Ab combined: no methodless [Units/volume] code
        '24110-9': ['63464-2', '11597-2'], // treponemal antibodies
        '21597-0': ['5404-9', '8048-1'] // VZV IgM
      };
      for (const [presence, figures] of Object.entries(screens)) {
        assert.strictEqual(themeOf(presence), 'infection', presence);
        assert.match(rowOf(presence), /\[Presence\]/, presence);
        for (const c of figures) {
          assert.strictEqual(themeOf(c), 'infection', c);
          assert.match(rowOf(c), /\[Units\/volume\]/, c);
        }
      }
      // HIV: antibodies only (third generation) is not the combined test; both are infection
      for (const c of ['5223-3', '22357-8']) {
        assert.strictEqual(themeOf(c), 'infection', c);
        assert.match(rowOf(c), /^\| HIV 1\+2 Ab \[Units\/volume\]/, c);
        assert.match(rowOf(c), /[Aa]ntibodies only/, c);
      }
      // the page states the rule (whatever its line wrap), and the note of 58900-2 no longer sends an index to the
      // [Presence] code
      const page = flat(doc);
      assert.ok(page.includes('**A screen printed as a figure** (an index, S/CO, UA/mL, with or without a verdict) takes the `[Units/volume]` code of its component, never the `[Presence]` one'));
      assert.ok(page.includes('**A figure with no unit printed** takes a quantitative code only when the unit is stated elsewhere for that line'));
      assert.doesNotMatch(rowOf('58900-2'), /valueText on 56888-1/);
      assert.match(rowOf('58900-2'), /56888-1 is for a verdict with no figure/);
      // one spelling of the index unit: a row whose LOINC example unit is the lower-case {index_val} says what to
      // store, so that two writers do not split one series
      const lower = doc.split('\n').filter((l) => l.startsWith('| ') && l.split('|')[3]?.trim() === '`{index_val}`');
      assert.ok(lower.length >= 3);
      for (const l of lower) assert.ok(l.includes('{Index_val}'), l.slice(0, 80));
      // an IgM, and an antibody to an agent with no vaccine, are never immunity
      for (const c of ['5185-4', '41399-7', '25417-7', '25730-3', '5390-0', '5404-9', '8048-1', '30083-0', '25416-9', '25729-5', '10723-5', '5388-4']) assert.strictEqual(themeOf(c), 'infection', c);
    });

    it('[LABT-R3-3] immunity: a method twin of a listed code is listed with it, except a method that reads a recent infection', () => {
      // listed since 4.91.0 → its twins of round 3 (another method, or none)
      const twins = {
        '16935-9': ['5194-6'], // anti-HBs, units: by RIA
        '22322-2': ['39535-0', '75409-3'], // anti-HBs, presence: by RIA, rapid test
        '53935-3': ['58770-9'], // tetanus toxoid IgG: by immunofluorescence
        '48654-8': ['49189-4'], // diphtheria toxin IgG: methodless
        '13227-4': ['58787-3'], // diphtheria IgG: by immunoassay
        '25418-5': ['7966-5'], // mumps IgG: methodless
        '25514-1': ['40667-8', '63462-6'], // rubella IgG, presence: by immunoassay, latex
        '8047-3': ['17763-4'], // VZV IgG, units: by immunofluorescence
        '19162-7': ['41512-5'], // VZV IgG, presence: by immunofluorescence
        '5179-7': ['22313-1', '5180-5'], // hepatitis A IgG: methodless, by RIA
        '8031-7': ['5368-6'] // pneumococcal IgG, units: by immunoassay
      };
      for (const [listed, added] of Object.entries(twins)) {
        assert.strictEqual(themeOf(listed), 'immunity', listed);
        for (const c of added) assert.strictEqual(themeOf(c), 'immunity', c);
      }
      // every pneumococcal serotype: the methodless code and its by Immunoassay twin, 24 of each
      const bySerotype = {};
      for (const l of section('immunity')) {
        const m = /^\| Streptococcus pneumoniae Danish serotype (\w+) IgG Ab \[Mass\/volume\] in Serum( by Immunoassay)? \|/.exec(l);
        if (m) (bySerotype[m[1]] ??= []).push(m[2] ? 'immunoassay' : 'methodless');
      }
      assert.strictEqual(Object.keys(bySerotype).length, 24);
      for (const [s, forms] of Object.entries(bySerotype)) assert.deepStrictEqual(forms.sort(), ['immunoassay', 'methodless'], `serotype ${s}`);
      // polio antibodies in units per volume, one code per type
      for (const c of ['7985-5', '7986-3', '7987-1']) {
        assert.strictEqual(themeOf(c), 'immunity', c);
        assert.match(rowOf(c), /^\| Polio virus [123] Ab \[Units\/volume\] in Serum \|/, c);
      }
      // the exception: a polio titre by complement fixation is in no theme (infection by the class rule), has no row,
      // and the page says why
      for (const c of ['5282-9', '5284-5', '5286-0']) {
        assert.strictEqual(themeOf(c), undefined, c);
        assert.strictEqual(rowOf(c), undefined, c);
      }
      assert.ok(flat(doc).includes('A polio titre by complement fixation (`5282-9`, `5284-5`, `5286-0`) is not listed: it was a test of recent infection, not a measure of protection, and stays `infection` by the class rule.'));
    });

    it('[LABT-R3-4] what no code fits: a serotype 19 with no subtype, a viral load with no unit', () => {
      const at = doc.indexOf('## No code fits');
      assert.ok(at > doc.indexOf('<!-- theme: end -->'));
      const none = doc.slice(at);
      assert.match(none, /\*\*Pneumococcal serotype 19 IgG with no subtype printed\*\*: No plain serotype 19 code/);
      assert.match(none, /\*\*CMV or EBV DNA \(any viral load\) printed as a figure with no unit\*\*: No code is neutral between copies\/mL and UI\/mL/);
      // the four ambiguous serotype 19 codes are DEPRECATED in LOINC: never in the table
      for (const c of ['22547-4', '9457-3', '27390-4', '27230-2']) assert.strictEqual(themeOf(c), undefined, c);
    });

    it('[LABT-R3-5] the total motile count owns 107482-2 and its method twin on import only: the export stays the HDS item coding', () => {
      const item = itemsById['body-semen-tmc'];
      assert.deepStrictEqual(item.references, { snomed: ['167806003'], loincMethod: ['107482-2', '81282-6'] });
      assert.strictEqual(item.references.loinc, undefined, 'no exported LOINC code');
      assert.deepStrictEqual(item.fhir.code, { system: 'https://hds.ngo/fhir/CodeSystem/item', code: 'body-semen-tmc', display: 'Total motile count' });
      assert.deepStrictEqual(item.fhir.alsoMatch, [
        { system: 'http://loinc.org', code: '107482-2', display: 'Spermatozoa Motile [#] in Semen' },
        { system: 'http://loinc.org', code: '81282-6', display: 'Spermatozoa Motile [#] in Semen by Automated count' }
      ]);
      // the one unit is the guard: a plain count in {#} (the example unit of 107482-2) does not import as millions
      assert.deepStrictEqual(item.fhir.value, { kind: 'quantity', units: { 'count/mega': '10*6' } });
      // the progressive count by automated count is not a total motile count as the codes above state it: unowned
      const owned = Object.values(itemsById).flatMap((i) => [...(i.references?.loinc || []), ...(i.references?.loincMethod || [])]);
      assert.ok(!owned.includes('81319-6'));
      // an owned code is no coded result: the table refuses it
      for (const c of item.references.loincMethod) {
        const t = clone();
        t.codes[c] = 'infection';
        assert.throws(() => checkLabResultThemes(t), new RegExp(`code ${c} is owned by the item "body-semen-tmc"`));
      }
    });

    it('[LABT-R3-6] the closed theme by its names: an antibody to a vaccine antigen, on blood, never an IgM, an IgA or an antigen', () => {
      // LOINC is not in the repo, so the rule is held on the long common names of the page ([LABT-7] holds the page
      // and the table equal).
      const rows = section('immunity');
      assert.strictEqual(rows.length, codesOf('immunity').length);
      for (const l of rows) {
        const name = l.split('|')[1].trim();
        const [what, method] = name.split(' by ');
        assert.match(what, / in (Serum|Serum or Plasma|Serum, Plasma or Blood)$/, name);
        assert.match(what, / Ab \[|neutralizing antibody \[/, name);
        assert.doesNotMatch(name, /IgM|IgA| Ag |DNA|RNA/, name);
        assert.doesNotMatch(method || '', /Complement fixation/, name);
      }
      // and no IgM row of the page is anywhere but infection
      for (const theme of ['immunity', 'drugs', 'none']) for (const l of section(theme)) assert.doesNotMatch(l.split('|')[1], /IgM/, l.slice(0, 80));
    });

    it('[LABT-R3-7] the method-twin rule has one wording: the table, the page, BLOOD-CHEMISTRY.md and AGENTS.md', () => {
      const rule = 'A method twin of a listed code (same component, so the same vaccine antigen and antibody class; same property and scale; a blood system; another method or none) is listed with it, ' +
        'so that one person\'s vaccine serology is one consent unit whichever code her lab sends. ' +
        'The exception is a method that reads a recent infection and not protection (complement fixation), which stays `infection` like an IgM.';
      for (const file of ['definitions/labResultThemes.yaml', 'documentation/LAB-CODES.md', 'documentation/BLOOD-CHEMISTRY.md', 'AGENTS.md']) assert.ok(flat(read(file)).includes(rule), file);
    });
  });
});
