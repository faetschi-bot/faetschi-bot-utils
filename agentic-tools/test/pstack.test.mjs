import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installPstack } from '../lib/pstack.mjs';

test('installPstack adds the marketplace and installs pstack for Claude Code at project scope', () => {
  const calls = [];
  const result = installPstack({
    provider: 'claude',
    scope: 'project',
    cwd: '/work/app',
    run: (args, options) => {
      calls.push({ args, cwd: options.cwd });
      return { ok: true, message: 'ok' };
    },
  });
  assert.deepEqual(result, { ok: true, provider: 'claude', plugin: 'pstack@cursor-plugins', scope: 'project' });
  assert.deepEqual(calls, [
    { args: ['plugin', 'marketplace', 'add', 'cursor/plugins', '--scope', 'project', '--json'], cwd: '/work/app' },
    { args: ['plugin', 'install', 'pstack@cursor-plugins', '--scope', 'project', '--json'], cwd: '/work/app' },
  ]);
});

test('installPstack uses user scope for a global Claude Code install', () => {
  const calls = [];
  const result = installPstack({
    provider: 'claude',
    scope: 'user',
    cwd: '/work/app',
    run: (args) => {
      calls.push(args);
      return { ok: true, message: 'ok' };
    },
  });
  assert.equal(result.ok, true);
  assert.equal(result.scope, 'user');
  assert.ok(calls.every((args) => args.includes('--scope') && args[args.indexOf('--scope') + 1] === 'user'));
});

test('installPstack uses the Codex plugin CLI at user scope', () => {
  const calls = [];
  const result = installPstack({
    provider: 'codex',
    scope: 'project',
    cwd: '/work/app',
    run: (args, options) => {
      calls.push({ args, cwd: options.cwd });
      return { ok: true, message: 'ok' };
    },
  });
  assert.deepEqual(result, { ok: true, provider: 'codex', plugin: 'pstack@cursor-plugins', scope: 'user' });
  assert.deepEqual(calls, [
    { args: ['plugin', 'marketplace', 'add', 'cursor/plugins', '--json'], cwd: '/work/app' },
    { args: ['plugin', 'add', 'pstack@cursor-plugins', '--json'], cwd: '/work/app' },
  ]);
});

test('installPstack stops on the first failure and reports the manual command', () => {
  const calls = [];
  const result = installPstack({
    provider: 'claude',
    run: (args) => {
      calls.push(args);
      return { ok: false, message: 'network unavailable' };
    },
  });
  assert.equal(result.ok, false);
  assert.equal(result.message, 'network unavailable');
  assert.equal(result.step, 'claude plugin marketplace add cursor/plugins --scope project');
  assert.equal(calls.length, 1);
});

test('installPstack reports the failing install step when the marketplace add succeeds', () => {
  let count = 0;
  const result = installPstack({
    provider: 'claude',
    run: () => {
      count += 1;
      return count === 1 ? { ok: true, message: 'added' } : { ok: false, message: 'plugin install failed' };
    },
  });
  assert.equal(result.ok, false);
  assert.equal(result.message, 'plugin install failed');
  assert.equal(result.step, 'claude plugin install pstack@cursor-plugins --scope project');
});

test('installPstack reports the failing Codex step', () => {
  let count = 0;
  const result = installPstack({
    provider: 'codex',
    run: () => {
      count += 1;
      return count === 1 ? { ok: true, message: 'added' } : { ok: false, message: 'plugin not found' };
    },
  });
  assert.equal(result.ok, false);
  assert.equal(result.message, 'plugin not found');
  assert.equal(result.step, 'codex plugin add pstack@cursor-plugins');
});
