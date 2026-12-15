import { runGraph } from './graph.ts';
import { sampleCatalog } from './catalog.ts';

const catalog = sampleCatalog();
const request = {id: 'sample-01', version: 1, priceCents: 1400};
let candidate = request;
let builds = 0;
const run = await runGraph('Set the fictional demo catalog price to $14.00', async role => {
  if (role === 'build') {
    candidate = {...request, priceCents: ++builds === 1 ? 14 : request.priceCents};
  }
  if (role === 'verify' && candidate.priceCents !== request.priceCents) {
    return {pass: false, summary: 'Price unit mismatch', findings: ['Expected 1400 cents; received 14.']};
  }
  const summaries = {
    plan: 'Propose a price update against catalog version 1.',
    skeptic: 'Require integer cents and preserve the expected version.',
    build: 'Prepared candidate: ' + candidate.priceCents + ' cents.',
    verify: 'Candidate matches the requested cents and base version.',
    review: 'Scripted review: candidate is scoped to the proposed price.',
    eval: 'Evidence is ready for a human decision; nothing has been written.'
  };
  return {pass: true, summary: summaries[role], findings: []};
}, {maxPlanReviews: 1, maxBuildReviews: 2}, ({role, result}) => {
  console.log(role + ': ' + [result.summary, ...result.findings].join(' '));
});
console.log('gate:', run.status);
if (run.status === 'awaiting_human_release') {
  const approved = process.argv.includes('--approve');
  console.log('decision:', catalog.apply(candidate, approved));
  if (approved) {
    console.log('retry:', catalog.apply(candidate, true).status);
    console.log('stale proposal:', catalog.apply({...request, id: 'sample-02'}, true).status);
  }
}
console.log('catalog:', catalog.snapshot());
