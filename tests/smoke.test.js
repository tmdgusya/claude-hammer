'use strict';
// Zero-dep smoke test for claude-hammer. Run from repo root: node tests/smoke.test.js
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
let failures = 0;
function check(name, cond, detail) {
  console.log(`${cond ? 'ok  ' : 'FAIL'} - ${name}${!cond && detail ? ` :: ${detail}` : ''}`);
  if (!cond) failures++;
}

// hooks.json parses
let hooks;
try { hooks = JSON.parse(fs.readFileSync(path.join(ROOT, 'hooks', 'hooks.json'), 'utf8')); }
catch (e) { check('hooks.json parses', false, String(e)); }

if (hooks) {
  const entries = [];
  for (const event of Object.keys(hooks.hooks)) {
    for (const group of hooks.hooks[event]) {
      for (const h of group.hooks) entries.push({ event, h });
    }
  }
  check('exactly 9 hook entries', entries.length === 9, `got ${entries.length}`);

  for (const { event, h } of entries) {
    check(`[${event}] type is command`, h.type === 'command', h.type);
    check(`[${event}] timeout is integer seconds`, Number.isInteger(h.timeout) && h.timeout < 1000, String(h.timeout));
    check(`[${event}] no statusMessage`, !('statusMessage' in h), 'has statusMessage');
    check(`[${event}] sets GLM_HAMMER_EMIT=claude`, /^GLM_HAMMER_EMIT=claude /.test(h.command), h.command);
    check(`[${event}] uses CLAUDE_PLUGIN_ROOT`, h.command.includes('${CLAUDE_PLUGIN_ROOT}/hooks/scripts/'), h.command);

    const m = h.command.match(/scripts\/([\w-]+\.js)/);
    const scriptExists = m && fs.existsSync(path.join(ROOT, 'hooks', 'scripts', m[1]));
    check(`[${event}] referenced script exists`, !!scriptExists, h.command);
  }
}

// skills and agents must be vendored real files, not symlinks (Claude Code plugin
// discovery does not follow symlinks, and plugin installs do not fetch git submodules).
for (const dir of ['skills', 'agents']) {
  const p = path.join(ROOT, dir);
  let st;
  try { st = fs.lstatSync(p); } catch (e) { check(`${dir}/ exists`, false, String(e)); continue; }
  check(`${dir}/ is a real directory (not a symlink)`, st.isDirectory() && !st.isSymbolicLink());
}
check('skills has the 4 harness skills', ['blueprint', 'crucible', 'forge', 'hammer']
  .every(s => fs.existsSync(path.join(ROOT, 'skills', s, 'SKILL.md'))));
check('agents/ has judge markdown files', (() => {
  try { return fs.readdirSync(path.join(ROOT, 'agents')).filter(f => f.endsWith('.md')).length >= 6; }
  catch { return false; }
})());
check('no glm-hammer submodule dir remains', !fs.existsSync(path.join(ROOT, 'glm-hammer')));

console.log(failures ? `\n${failures} FAILED` : '\nall ok');
process.exit(failures ? 1 : 0);
