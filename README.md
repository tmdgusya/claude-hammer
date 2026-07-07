# claude-hammer

Claude Code build of [glm-hammer](https://github.com/tmdgusya/glm-hammer) — a
forge-and-hammer engineering harness: storyline-driven design tokens verified by a
designer panel (crucible), recon-first strong planning verified by a 3-critic panel,
and a worker-validator-critic implementation loop with security/QA review gates
enforced by hooks.

## How it relates to glm-hammer

glm-hammer is ZCode-native. claude-hammer reuses its skills, agents, and hook scripts
**unchanged** via a git submodule (`glm-hammer/`), converting only the hook-runtime
differences between ZCode and Claude Code:

- `hooks/hooks.json` is Claude Code-native (`type: command`, `timeout` in seconds).
- Hook commands run the submodule scripts with `GLM_HAMMER_EMIT=claude`, which switches
  glm-hammer's `emitContext` to Claude Code's `hookSpecificOutput` schema.
- `skills/` and `agents/` are symlinks into the submodule (pure markdown, no conversion).

## Install (local)

    git clone --recurse-submodules <this-repo> ~/claude-hammer
    # In Claude Code: /plugin → add local marketplace → path ~/claude-hammer → install claude-hammer

If you cloned without `--recurse-submodules`:

    git -C ~/claude-hammer submodule update --init

Note: the submodule is currently a local-path submodule (not yet GitHub-hosted), and
modern git blocks `file://` submodule transport by default. Until it's migrated to a
GitHub URL, use:

    git -C ~/claude-hammer -c protocol.file.allow=always submodule update --init

## License

MIT
