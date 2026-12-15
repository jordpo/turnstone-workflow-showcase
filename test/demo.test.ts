import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

function runDemo(input: string) {
  const { status, stdout, stderr } = spawnSync(process.execPath, ['src/demo.ts'], {
    input,
    encoding: 'utf8',
  });
  assert.equal(status, 0, stderr);
  return stdout;
}

test('declining leaves the catalog unchanged', () => {
  assert.match(
    runDemo('\n'),
    /Decision: not_approved\nCatalog: +\{ version: 1, priceCents: 1200 \}/,
  );
});

test('typing the proposal ID applies it', () => {
  const id = runDemo('').match(/Proposal ID: (\w+)/)?.[1];

  assert.match(
    runDemo(`${id}\n`),
    /Decision: applied\nCatalog: +\{ version: 2, priceCents: 1400 \}/,
  );
});

test('the README shows the real output', () => {
  const evidence = runDemo('').split('\nType the proposal ID')[0].trim();

  assert.ok(readFileSync('README.md', 'utf8').includes(evidence));
});
