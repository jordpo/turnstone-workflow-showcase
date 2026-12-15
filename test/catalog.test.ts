import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCatalog, proposalId, type PriceChange } from '../src/catalog.ts';

const original = { version: 1, priceCents: 1200 };
const propose = (change: PriceChange) => JSON.stringify(change);
const proposal = propose({ version: 1, priceCents: 1400 });

test('an approved proposal is applied once', () => {
  const catalog = createCatalog();

  assert.equal(catalog.apply(proposal, proposalId(proposal)), 'applied');
  assert.equal(catalog.apply(proposal, proposalId(proposal)), 'stale_version');
  assert.deepEqual(catalog.read(), { version: 2, priceCents: 1400 });
});

test('approval does not carry over to a changed proposal', () => {
  const catalog = createCatalog();
  const changed = propose({ version: 1, priceCents: 1500 });

  assert.equal(catalog.apply(changed, proposalId(proposal)), 'not_approved');
  assert.deepEqual(catalog.read(), original);
});

test('a proposal based on an old version is rejected', () => {
  const catalog = createCatalog();
  const stale = propose({ version: 1, priceCents: 1500 });
  catalog.apply(proposal, proposalId(proposal));

  assert.equal(catalog.apply(stale, proposalId(stale)), 'stale_version');
  assert.deepEqual(catalog.read(), { version: 2, priceCents: 1400 });
});

test('an invalid price is rejected even when approved', () => {
  const catalog = createCatalog();
  const free = propose({ version: 1, priceCents: 0 });

  assert.equal(catalog.apply(free, proposalId(free)), 'invalid_price');
  assert.deepEqual(catalog.read(), original);
});
