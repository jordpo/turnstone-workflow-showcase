import { instructions, type Role } from './instructions.ts';

/** An empty `findings` list is the only way to pass. */
export type Result = { output: string; findings: string[] };

export type Step = Result & { role: Role };

type Context = { plan?: string; draft?: string; findings?: string[] };

export type Request = Context & { role: Role; task: string; instruction: string };

export type Agent = (request: Request) => Promise<Result>;

export type Run =
  | { status: 'awaiting_human_review'; proposal: string; steps: Step[] }
  | { status: 'blocked'; steps: Step[] }
  | { status: 'failed'; error: string; steps: Step[] };

/** Plan, then build. Each draft must pass its checks before the run moves on. */
export async function runGraph(task: string, agent: Agent, maxAttempts = 3): Promise<Run> {
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1) {
    throw new RangeError('maxAttempts must be a positive whole number');
  }

  const steps: Step[] = [];

  try {
    const plan = await refine('plan', ['challenge']);
    if (plan === undefined) return { status: 'blocked', steps };

    const proposal = await refine('build', ['verify', 'review'], plan);
    if (proposal === undefined) return { status: 'blocked', steps };

    return { status: 'awaiting_human_review', proposal, steps };
  } catch (error) {
    return { status: 'failed', error: String(error), steps };
  }

  /** Redraft until every check passes. Stop early if the maker is blocked or repeats itself. */
  async function refine(maker: Role, checkers: Role[], plan?: string) {
    let draft: string | undefined;
    let findings: string[] = [];

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const next = await ask(maker, { plan, draft, findings });
      if (next.findings.length > 0 || next.output === draft) return undefined;

      draft = next.output;
      findings = await firstFindings(checkers, { plan, draft });
      if (findings.length === 0) return draft;
    }
  }

  /** Run checks in order and stop at the first that objects. */
  async function firstFindings(checkers: Role[], context: Context) {
    for (const checker of checkers) {
      const { findings } = await ask(checker, context);
      if (findings.length > 0) return findings;
    }
    return [];
  }

  async function ask(role: Role, context: Context) {
    const result = await agent({ ...context, role, task, instruction: instructions[role] });
    assertResult(role, result);
    steps.push({ role, ...result });
    return result;
  }
}

function assertResult(role: Role, result: Result) {
  const isValid =
    typeof result?.output === 'string' &&
    Array.isArray(result.findings) &&
    result.findings.every((finding) => typeof finding === 'string');

  if (!isValid) throw new TypeError(`Invalid result from ${role}`);
}
