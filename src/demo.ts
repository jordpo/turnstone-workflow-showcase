import { createInterface } from 'node:readline';
import { createCatalog, proposalId } from './catalog.ts';
import { runGraph } from './graph.ts';
import { scriptedAgent } from './scripted-agent.ts';

const task = 'Set the sample price to $14.00';
const catalog = createCatalog();

console.log(`Scripted demo · ${task}\n`);
const run = await runGraph(task, scriptedAgent);

for (const { role, output, findings } of run.steps) {
  const mark = findings.length > 0 ? '✗' : '✓';
  console.log(`${mark} ${role.padEnd(9)}  ${[output, ...findings].join(' ')}`);
}

if (run.status !== 'awaiting_human_review') {
  console.log(`\nStopped: ${run.status}`);
  process.exit(1);
}

console.log(`
Awaiting human review
Decision needed: apply ${run.proposal}?
Proposal ID: ${proposalId(run.proposal)}
`);

const answer = await ask('Type the proposal ID to approve, or press Enter to decline: ');
console.log(`\nDecision: ${catalog.apply(run.proposal, answer)}`);
console.log('Catalog: ', catalog.read());

async function ask(question: string) {
  process.stdout.write(question);
  for await (const line of createInterface({ input: process.stdin })) return line.trim();
  return '';
}
