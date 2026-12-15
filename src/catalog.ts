export type Change = Readonly<{id: string; version: number; priceCents: number}>;

export function sampleCatalog() {
  let version = 1;
  let priceCents = 1200;
  const receipts = new Map<string, {change: Change; version: number}>();
  return {
    snapshot: () => ({version, priceCents, writes: receipts.size}),
    apply(change: Change, approved: boolean) {
      if (!approved) return {status: 'approval_required'} as const;
      const previous = receipts.get(change.id);
      if (previous) {
        if (previous.change.version !== change.version || previous.change.priceCents !== change.priceCents) {
          return {status: 'conflicting_retry'} as const;
        }
        return {status: 'already_applied', receipt: previous} as const;
      }
      if (change.version !== version) return {status: 'stale_version'} as const;
      if (!Number.isSafeInteger(change.priceCents) || change.priceCents <= 0) {
        return {status: 'invalid_price'} as const;
      }
      priceCents = change.priceCents;
      const receipt = {change: {...change}, version: ++version};
      receipts.set(change.id, receipt);
      return {status: 'applied', receipt} as const;
    }
  };
}
