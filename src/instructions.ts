export const instructions = {
  plan: 'Write a scoped plan with acceptance criteria and the checks that will prove them. Resolve any findings. Read only.',

  challenge:
    'Challenge the plan. Report missing requirements, wrong assumptions, edge cases and anything the request does not need. Read only.',

  build:
    'Implement the plan, or correct the findings, with the smallest change that works. Do not commit, deploy or contact anyone.',

  verify:
    'Run the checks the plan calls for and report what you observed. A check that fails, or that you could not run, is a finding. Do not edit.',

  review:
    'Judge the proposal against the request and the plan. Report defects, regressions and anything that could be simpler, with evidence. Read only.',
};

export type Role = keyof typeof instructions;
