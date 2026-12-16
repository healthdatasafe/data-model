// Add the current lab result themes table to definitions/labResultThemes.lock.json (npm run labthemes:lock).
// The lock records what a release published: each theme with its closed flag, each theme stream beside its residual
// stream, and each LOINC code with its theme. It never rewrites an entry; the build fails if a locked code changes
// theme or is removed, a locked theme is removed or changes its closed flag, or a locked theme stream is removed or
// replaced. Run it before releasing a new code, theme or stream, and commit the lock with the change.
const fs = require('fs');
const { labResultThemes, readLock, mergeLock, LOCK_FILE_PATH } = require('../src/labResultThemes'); // loading runs every check, the current lock included

const before = readLock();
const after = mergeLock(before, labResultThemes);
const count = (lock) => Object.keys(lock.themes).length + Object.values(lock.streams).reduce((n, byTheme) => n + Object.keys(byTheme).length, 0) + Object.keys(lock.codes).length;
const added = count(after) - count(before);
for (const [code, theme] of Object.entries(after.codes)) if (before.codes[code] == null) console.log(`+ ${code}: ${theme}`);
for (const [residual, byTheme] of Object.entries(after.streams)) {
  for (const [theme, streamId] of Object.entries(byTheme)) if (before.streams[residual]?.[theme] == null) console.log(`+ ${residual} / ${theme}: ${streamId}`);
}
fs.writeFileSync(LOCK_FILE_PATH, JSON.stringify(after, null, 2) + '\n', 'utf8');
console.log(added === 0 ? 'lab result themes lock: up to date' : `lab result themes lock: ${added} entr${added === 1 ? 'y' : 'ies'} added`);
