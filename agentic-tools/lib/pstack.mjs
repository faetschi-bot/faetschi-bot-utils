import { spawnSync } from 'node:child_process';

export const PSTACK = {
  name: 'pstack',
  description: 'Optional: rigorous engineering workflow skills for Claude Code and Codex',
  providers: ['claude', 'codex'],
  marketplace: 'cursor/plugins',
  plugin: 'pstack@cursor-plugins',
};

function parseJson(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return undefined;
  try {
    return JSON.parse(trimmed);
  } catch {
    const lines = trimmed.split(/\r?\n/).filter(Boolean);
    try {
      return JSON.parse(lines[lines.length - 1]);
    } catch {
      return undefined;
    }
  }
}

function runCli(binary, args, { cwd }) {
  const options = {
    cwd,
    encoding: 'utf8',
    timeout: 180000,
    stdio: ['ignore', 'pipe', 'pipe'],
  };
  // On Windows the CLIs can be .cmd shims; shell mode needs one command string,
  // and the arguments are all fixed constants.
  const result = process.platform === 'win32'
    ? spawnSync([binary, ...args].join(' '), { ...options, shell: true })
    : spawnSync(binary, args, options);
  const data = parseJson(result.stdout);
  if (result.status === 0 && data?.outcome !== 'failed') return { ok: true, message: data?.message || '' };
  const detail = data?.message || String(result.stderr || result.stdout || '').trim() || result.error?.message || `${binary} exited with status ${result.status}`;
  if (result.error?.code === 'ENOENT' || /not recognized|command not found/i.test(detail)) {
    return { ok: false, message: `${binary} CLI not found on PATH; install it or follow agentic-tools/install/pstack.md manually` };
  }
  return { ok: false, message: detail };
}

export function installPstack({ provider = 'claude', scope = 'project', cwd = process.cwd(), run } = {}) {
  const effectiveScope = provider === 'claude' ? (scope === 'user' ? 'user' : 'project') : 'user';
  let binary;
  let steps;
  if (provider === 'claude') {
    binary = 'claude';
    steps = [
      ['plugin', 'marketplace', 'add', PSTACK.marketplace, '--scope', effectiveScope, '--json'],
      ['plugin', 'install', PSTACK.plugin, '--scope', effectiveScope, '--json'],
    ];
  } else if (provider === 'codex') {
    binary = 'codex';
    steps = [
      ['plugin', 'marketplace', 'add', PSTACK.marketplace, '--json'],
      ['plugin', 'add', PSTACK.plugin, '--json'],
    ];
  } else {
    return { ok: false, provider, message: `unsupported provider for pstack: ${provider}` };
  }
  const runner = run || ((args, cwdOptions) => runCli(binary, args, cwdOptions));
  for (const args of steps) {
    const result = runner(args, { cwd });
    if (!result.ok) {
      return { ok: false, provider, step: `${binary} ${args.filter((arg) => arg !== '--json').join(' ')}`, message: result.message };
    }
  }
  return { ok: true, provider, plugin: PSTACK.plugin, scope: effectiveScope };
}
