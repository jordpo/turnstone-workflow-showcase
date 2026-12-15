import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runGraph, type Agent, type Request, type Result } from '../src/graph.ts';
import { instructions, type Role } from '../src/instructions.ts';

/** Passes every step with a new draft each time, except where a test overrides a role. */
function agentWith(overrides: Partial<Record<Role, (call: number) => Result>> = {}) {
  const requests: Request[] = [];

  const agent: Agent = async (request) => {
    requests.push(request);
    const call = requests.filter(({ role }) => role === request.role).length;
    return overrides[request.role]?.(call) ?? pass(`${request.role} ${call}`);
  };

  return { agent, requests, roles: () => requests.map(({ role }) => role) };
}

const pass = (output: string): Result => ({ output, findings: [] });
const object = (finding: string): Result => ({ output: 'Objection', findings: [finding] });
const objectOnce = (call: number) => (call === 1 ? object('Fix this') : pass('Resolved'));

test('a clean run uses one call per role and waits for a human', async () => {
  const { agent, roles } = agentWith();
  const run = await runGraph('task', agent);

  assert.ok(run.status === 'awaiting_human_review');
  assert.equal(run.proposal, 'build 1');
  assert.deepEqual(roles(), ['plan', 'challenge', 'build', 'verify', 'review']);
});

test('a failed challenge returns to plan', async () => {
  const { agent, roles } = agentWith({ challenge: objectOnce });
  await runGraph('task', agent);

  assert.deepEqual(roles().slice(0, 4), ['plan', 'challenge', 'plan', 'challenge']);
});

test('failed verification returns to build without paying for a review', async () => {
  const { agent, roles } = agentWith({ verify: objectOnce });
  await runGraph('task', agent);

  assert.deepEqual(roles().slice(2), ['build', 'verify', 'build', 'verify', 'review']);
});

test('a failed review returns to build', async () => {
  const { agent, roles } = agentWith({ review: objectOnce });
  await runGraph('task', agent);

  assert.deepEqual(roles().slice(2), ['build', 'verify', 'review', 'build', 'verify', 'review']);
});

test('a retry receives the rejected draft and its findings', async () => {
  const { agent, requests } = agentWith({ verify: objectOnce });
  await runGraph('task', agent);

  const retry = requests.filter(({ role }) => role === 'build')[1];
  assert.equal(retry.draft, 'build 1');
  assert.deepEqual(retry.findings, ['Fix this']);
});

test('the reviewer sees only the request, the plan and the draft', async () => {
  const { agent, requests } = agentWith({ verify: objectOnce });
  await runGraph('task', agent);

  assert.deepEqual(
    requests.find(({ role }) => role === 'review'),
    {
      role: 'review',
      task: 'task',
      instruction: instructions.review,
      plan: 'plan 1',
      draft: 'build 2',
    },
  );
});

test('the attempt limit stops the run', async () => {
  const { agent, roles } = agentWith({ verify: () => object('Still wrong') });
  const run = await runGraph('task', agent, 2);

  assert.equal(run.status, 'blocked');
  assert.equal(roles().filter((role) => role === 'build').length, 2);
});

test('an unchanged draft stops the run instead of being checked again', async () => {
  const { agent, roles } = agentWith({
    build: () => pass('Same draft'),
    verify: () => object('Still wrong'),
  });
  const run = await runGraph('task', agent);

  assert.equal(run.status, 'blocked');
  assert.deepEqual(roles().slice(2), ['build', 'verify', 'build']);
});

test('a blocked builder stops the run', async () => {
  const { agent, roles } = agentWith({ build: () => object('Missing access') });
  const run = await runGraph('task', agent);

  assert.equal(run.status, 'blocked');
  assert.equal(roles().at(-1), 'build');
});

test('an agent failure keeps the completed steps', async () => {
  const { agent } = agentWith({
    verify: () => {
      throw new Error('Timed out');
    },
  });
  const run = await runGraph('task', agent);

  assert.ok(run.status === 'failed');
  assert.match(run.error, /Timed out/);
  assert.deepEqual(
    run.steps.map(({ role }) => role),
    ['plan', 'challenge', 'build'],
  );
});

for (const invalid of [null, {}, { output: 'No findings list' }, { output: '', findings: [1] }]) {
  test(`an invalid result fails the run: ${JSON.stringify(invalid)}`, async () => {
    const run = await runGraph('task', async () => invalid as unknown as Result);

    assert.ok(run.status === 'failed');
    assert.match(run.error, /Invalid result from plan/);
  });
}

for (const limit of [0, -1, 1.5, NaN, Infinity]) {
  test(`an attempt limit of ${limit} is rejected`, async () => {
    await assert.rejects(runGraph('task', agentWith().agent, limit), RangeError);
  });
}
