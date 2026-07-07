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
  check('exactly 8 hook entries', entries.length === 8, `got ${entries.length}`);

  for (const { event, h } of entries) {
    check(`[${event}] type is command`, h.type === 'command', h.type);
    check(`[${event}] timeout is integer seconds`, Number.isInteger(h.timeout) && h.timeout < 1000, String(h.timeout));
    check(`[${event}] no statusMessage`, !('statusMessage' in h), 'has statusMessage');
    check(`[${event}] sets GLM_HAMMER_EMIT=claude`, /^GLM_HAMMER_EMIT=claude /.test(h.command), h.command);
    check(`[${event}] uses CLAUDE_PLUGIN_ROOT`, h.command.includes('${CLAUDE_PLUGIN_ROOT}/glm-hammer/hooks/scripts/'), h.command);

    const m = h.command.match(/scripts\/([\w-]+\.js)/);
    const scriptExists = m && fs.existsSync(path.join(ROOT, 'glm-hammer', 'hooks', 'scripts', m[1]));
    check(`[${event}] referenced script exists in submodule`, !!scriptExists, h.command);
  }
}

console.log(failures ? `\n${failures} FAILED` : '\nall ok');
process.exit(failures ? 1 : 0);
