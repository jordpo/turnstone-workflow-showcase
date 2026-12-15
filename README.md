# Turnstone Workflow Showcase

[![CI](https://github.com/jordpo/turnstone-workflow-showcase/actions/workflows/ci.yml/badge.svg)](https://github.com/jordpo/turnstone-workflow-showcase/actions/workflows/ci.yml)

**Agents write the code. People decide what goes in and what comes out.** This is the smallest version of that idea I could build: a workflow in five short files that runs without an account.

```text
Scripted demo · Set the sample price to $14.00

✓ plan       Set the price to 1400 cents, based on catalog version 1.
✓ challenge  The plan states the unit and the version it expects.
✓ build      {"version":1,"priceCents":14}
✗ verify     The price does not match the request. Expected 1400 cents, received 14.
✓ build      {"version":1,"priceCents":1400}
✓ verify     The price is 1400 cents.
✓ review     Only the price changes. Nothing to simplify.

Awaiting human review
Decision needed: apply {"version":1,"priceCents":1400}?
Proposal ID: 92ef13bd96c1
```

The first build confuses dollars with cents. Verification catches it, the builder gets one specific finding, and the run stops for a person. The agent is scripted, so you will see exactly this output.

## Try it

You need Node 22.18 or newer. There is nothing to install.

```sh
npm run demo
```

Press Enter to decline, or type the proposal ID to approve. The catalog is fictional and lives in memory.

## Why I built it

I'm Jordan Morano, a staff engineer, frontend lead and the founder of Turnstone Tech. I build and manage AI workflows at work and at my own company.

I was quick to let go of writing code by hand. What I found is that the gaps are now the human parts: what we give the agents, and what we check when they finish. Many of the inefficiencies left in our industry are habits from before AI, often tied to ego. I would rather drop them and put the effort where judgment matters.

## How it works

```mermaid
flowchart LR
  T[Request] --> P[Plan] --> C{Challenge}
  C -->|findings| P
  C -->|accepted| B[Build] --> V{Verify}
  V -->|findings| B
  V -->|passed| R{Review}
  R -->|findings| B
  R -->|passed| H[Human decision]
```

Four rules shape it:

1. **Simplicity is a gate.** The challenge looks for anything the request does not need. The review looks for anything that could be simpler. Both can send work back.
2. **No extra runs.** Checks stop at the first objection. Attempts are limited, and an unchanged draft ends the run.
3. **Reviewers think for themselves.** A reviewer gets the request, the plan and the draft. It never sees what another checker concluded.
4. **Approval covers exact content.** The proposal ID is a hash of the proposal. If the proposal changes, the approval no longer matches.

Each file has one job:

| File | Job |
| --- | --- |
| [graph.ts](src/graph.ts) | Decides what runs next and when to stop |
| [instructions.ts](src/instructions.ts) | Tells each role what to do |
| [scripted-agent.ts](src/scripted-agent.ts) | Stands in for live agents |
| [catalog.ts](src/catalog.ts) | Applies an approved proposal |
| [demo.ts](src/demo.ts) | Shows the evidence and asks for a decision |

## Use it on real work: Handoff

This repository explains the idea. [Handoff by Turnstone](https://github.com/Turnstone-Tech-LLC/handoff) is the working template. It adds checks scaled to risk, a panel of reviewers whose disagreements stay visible, and a portable HTML review. [Open a sample review](https://turnstone-tech-llc.github.io/handoff/) to see what the person deciding receives. Its edits and votes are scripted, and its browser captures are real.

Handoff has also been run with live agents on a small to-do app. In [one of those runs](https://github.com/Turnstone-Tech-LLC/handoff/blob/main/benchmark/README.md#what-happened), the request was to hide completed tasks from a list. The plan wrongly assumed a "Completed" filter already existed, and the agent built one nobody asked for. That run took 70.4 seconds and five calls. A single direct call took 23.7 seconds.

I find that result useful. A wrong assumption in the plan can survive every later step, and more steps cost more time. The goal is to make changes easier to understand and review with confidence. Whether this workflow achieves that, or saves anyone time, has not been measured.

## What this does not show

The demo says nothing about model quality or speed. Typing an ID is a local confirmation, not proof of who approved. Timeouts and sandboxing belong in the agent you connect.

## License

[MIT](LICENSE) · Turnstone Tech LLC
