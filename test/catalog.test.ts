import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {sampleCatalog} from '../src/catalog.ts';

const change = {id: 'sample-01', version: 1, priceCents: 1400};
test('unapproved proposals do not write', () => {
  const catalog = sampleCatalog();
  assert.equal(catalog.apply(change, false).status, 'approval_required');
  assert.deepEqual(catalog.snapshot(), {version: 1, priceCents: 1200, writes: 0});
});
test('an approved retry has one effect; conflicting and stale writes stop', () => {
  const catalog = sampleCatalog();
  const approved = catalog.apply(change, true);
  const retried = catalog.apply(change, true);
  assert.equal(approved.status, 'applied');
  assert.equal(retried.status, 'already_applied');
  if ('receipt' in approved && 'receipt' in retried) assert.deepEqual(approved.receipt, retried.receipt);
  assert.equal(catalog.apply({...change, priceCents: 1500}, true).status, 'conflicting_retry');
  assert.equal(catalog.apply({...change, id: 'other'}, true).status, 'stale_version');
  assert.deepEqual(catalog.snapshot(), {version: 2, priceCents: 1400, writes: 1});
});
test('invalid price does not consume the approval or write', () => {
  const catalog = sampleCatalog();
  assert.equal(catalog.apply({...change, priceCents: 0}, true).status, 'invalid_price');
  assert.equal(catalog.snapshot().writes, 0);
});
for (const approved of [false, true]) {
  test('CLI catches unit regression, then enforces approval: ' + approved, () => {
    const run = spawnSync(process.execPath, ['src/demo.ts', ...(approved ? ['--approve'] : [])], {encoding: 'utf8'});
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /Expected 1400 cents; received 14/);
    assert.match(run.stdout, /awaiting_human_release/);
    assert.match(run.stdout, approved ? /writes: 1/ : /writes: 0/);
    if (approved) {
      assert.match(run.stdout, /already_applied/);
      assert.match(run.stdout, /stale_version/);
    }
  });
}
