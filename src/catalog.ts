import { createHash } from 'node:crypto';

export type PriceChange = { version: number; priceCents: number };

/** The ID is derived from the content, so approving it approves exactly that content. */
export function proposalId(proposal: string) {
  return createHash('sha256').update(proposal).digest('hex').slice(0, 12);
}

/** A fictional, in-memory catalog holding one price. */
export function createCatalog() {
  let current: PriceChange = { version: 1, priceCents: 1200 };

  function apply(proposal: string, approvedId: string) {
    if (approvedId !== proposalId(proposal)) return 'not_approved';

    const { version, priceCents }: PriceChange = JSON.parse(proposal);
    if (version !== current.version) return 'stale_version';
    if (!Number.isSafeInteger(priceCents) || priceCents <= 0) return 'invalid_price';

    current = { version: version + 1, priceCents };
    return 'applied';
  }

  return { apply, read: () => current };
}
