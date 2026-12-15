# Turnstone Workflow Runner: public showcase

A small TypeScript workflow runner that shows where automated checks end and a human decision begins. This is a portfolio example using a fictional catalog. It uses a scripted adapter, not a live coding agent, and writes only to in-memory sample data.

## Try it

Requires Node.js 26; no dependencies, keys, or services.

```sh
npm run demo
npm run demo -- --approve
npm test
```

The first build proposes **14 cents** instead of **1,400 cents**. Verification catches the mismatch and the graph allows one repair. Then it becomes **awaiting human release**. The first command leaves the catalog unchanged. The explicit approval flag in the second command applies the change once, returns the same receipt on retry, and rejects a stale proposal.

```text
Plan → Challenge → Build → Verify → Independent review → Evaluate → Human decision
                    ↑       |
                    └───────┘  bounded on failed verification
```

- [Graph](src/graph.ts): enforces retry limits, structured results, and verification gates.
- [Demo](src/demo.ts): prints the evidence and decision for one change.
- [Tests](test/): cover retries, blocking failures, approval, duplicate writes, and stale versions.

The review step is scripted for reproducibility. Approval is a local CLI flag, not production identity or authorization. The demo does not measure model quality, performance, or adoption.
