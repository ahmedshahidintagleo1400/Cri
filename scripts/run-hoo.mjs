#!/usr/bin/env node
/**
 * One-command HOO runner.
 *
 * - If the saved QE session (auth/qe.json) is missing or expired, this launches the
 *   headed login step automatically and waits for it to finish (you still type your
 *   password and 2FA code yourself — that step is never skipped or automated).
 * - Once a valid session exists, it runs the full HOO suite with no further input.
 *
 * Usage: node scripts/run-hoo.mjs [...extra playwright args]
 * Env:   HOO_ALLOW_WRITE=1 is set automatically (this is the "all tests" runner).
 */
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const AUTH_FILE = 'auth/qe.json';

function sessionLooksValid() {
  if (!existsSync(AUTH_FILE)) return false;
  try {
    const state = JSON.parse(readFileSync(AUTH_FILE, 'utf8'));
    const cookies = state.cookies ?? [];
    if (cookies.length === 0) return false;
    const now = Date.now() / 1000;
    // If every cookie with an expiry is already expired, the session is dead.
    const withExpiry = cookies.filter((c) => typeof c.expires === 'number' && c.expires > 0);
    if (withExpiry.length > 0 && withExpiry.every((c) => c.expires < now)) return false;
    return true;
  } catch {
    return false;
  }
}

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit', shell: true });
  return result.status ?? 1;
}

if (!sessionLooksValid()) {
  console.log('\nNo valid QE session found (or it has expired).');
  console.log('Opening the login browser now — log in and enter your 2FA code there.\n');
  const authExit = run('npx', ['playwright', 'test', '--project=auth']);
  if (authExit !== 0) {
    console.error('\nLogin step did not complete. Fix the issue above and run this again.');
    process.exit(authExit);
  }
  console.log('\nSession saved. Continuing straight into the HOO suite...\n');
} else {
  console.log('Existing QE session looks valid — skipping the login step.\n');
}

const extraArgs = process.argv.slice(2);
process.env.HOO_ALLOW_WRITE = '1';
const testExit = run('npx', ['playwright', 'test', '--project=hoo', ...extraArgs]);
process.exit(testExit);
