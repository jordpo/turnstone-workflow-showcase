import type { PriceChange } from './catalog.ts';
import type { Request, Result } from './graph.ts';

const expected: PriceChange = { version: 1, priceCents: 1400 };

/** Stands in for live agents so every run is identical. Its first build confuses dollars with cents. */
export async function scriptedAgent({ role, draft = '', findings = [] }: Request): Promise<Result> {
  switch (role) {
    case 'plan':
      return pass('Set the price to 1400 cents, based on catalog version 1.');
    case 'challenge':
      return pass('The plan states the unit and the version it expects.');
    case 'build':
      return pass(JSON.stringify(findings.length > 0 ? expected : { ...expected, priceCents: 14 }));
    case 'verify':
      return verifyPrice(draft);
    case 'review':
      return pass('Only the price changes. Nothing to simplify.');
  }
}

function verifyPrice(draft: string): Result {
  const { priceCents }: PriceChange = JSON.parse(draft);
  if (priceCents === expected.priceCents) return pass(`The price is ${priceCents} cents.`);

  return {
    output: 'The price does not match the request.',
    findings: [`Expected ${expected.priceCents} cents, received ${priceCents}.`],
  };
}

function pass(output: string): Result {
  return { output, findings: [] };
}
