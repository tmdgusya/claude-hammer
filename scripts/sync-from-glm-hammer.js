#!/usr/bin/env node
'use strict';
// Re-vendor skills/, agents/, and hooks/scripts/ from upstream glm-hammer.
//
// claude-hammer does NOT use a git submodule: Claude Code plugin installs don't fetch
// submodules and plugin skill/agent discovery doesn't follow symlinks, so the upstream
// files are copied in as real files. This script refreshes those copies from a chosen
// glm-hammer ref, so upstream changes can be pulled in deliberately (with a diff to review).
//
// Usage:
//   node scripts/sync-from-glm-hammer.js [ref]   # ref defaults to the default branch
// Then review `git diff` and commit.

const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const REPO = 'https://github.com/tmdgusya/glm-hammer.git';
const ROOT = path.resolve(__dirname, '..');
const ref = process.argv[2] || '';

// What we vendor: [source-relative-to-upstream-root, dest-relative-to-plugin-root]
const VENDOR = [
  ['skills', 'skills'],
  ['agents', 'agents'],
  ['hooks/scripts', 'hooks/scripts'],
];

function run(cmd, args, opts) {
  return execFileSync(cmd, args, { stdio: 'inherit', ...opts });
}

function rmrf(p) { fs.rmSync(p, { recursive: true, force: true }); }

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'glm-hammer-sync-'));
try {
  console.log(`Cloning ${REPO}${ref ? ` @ ${ref}` : ''} ...`);
  run('git', ['clone', '--depth', '1', ...(ref ? ['--branch', ref] : []), REPO, tmp]);

  for (const [from, to] of VENDOR) {
    const src = path.join(tmp, from);
    const dest = path.join(ROOT, to);
    if (!fs.existsSync(src)) throw new Error(`upstream missing ${from}`);
    console.log(`Vendoring ${from} -> ${to}`);
    rmrf(dest);
    copyDir(src, dest);
  }

  const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: tmp }).toString().trim();
  console.log(`\nDone. Synced from glm-hammer @ ${sha}`);
  console.log('Review with `git diff`, run `node tests/smoke.test.js`, then commit.');
} finally {
  rmrf(tmp);
}
