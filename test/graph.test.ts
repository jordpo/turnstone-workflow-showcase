import { test } from 'node:test'; import assert from 'node:assert/strict';
import {runGraph,type Role} from '../src/graph.ts';
const limits={maxPlanReviews:3,maxBuildReviews:3};
const pass={pass:true,summary:'ok',findings:[]};
const fail={pass:false,summary:'issue',findings:['one issue']};
test('skeptic, verify and review each retry with proper sequence',async()=>{
const seen:Role[]=[];const counts:Record<string,number>={};
const r=await runGraph('demo',async role=>{seen.push(role);counts[role]=(counts[role]||0)+1;return ['skeptic','verify','review'].includes(role)&&counts[role]===1?fail:pass;},limits);
assert.equal(r.status,'awaiting_human_release');assert.deepEqual(seen,['plan','skeptic','plan','skeptic','build','verify','build','verify','review','build','verify','review','eval']);
});
test('plan objections exhaust bound',async()=>{const r=await runGraph('x',async role=>role==='skeptic'?fail:pass,limits);assert.equal(r.status,'blocked');assert.equal(r.steps.length,6)});
test('verification failure never reaches review or shipping',async()=>{const r=await runGraph('x',async role=>role==='verify'?fail:pass,limits);assert.equal(r.status,'blocked');assert.equal(r.steps.filter(x=>x.role==='build').length,3);assert.ok(!r.steps.some(x=>x.role==='review'))});
test('malformed result fails closed',async()=>{await assert.rejects(runGraph('x',async()=>({pass:true,summary:'bad',findings:['contradiction']}),limits))});

test('failed final evaluation blocks an otherwise passing candidate', async () => {
  const result = await runGraph('fixture', async role => role === 'eval' ? fail : pass, limits);
  assert.equal(result.steps.at(-1)?.role, 'eval');
  assert.equal(result.status, 'blocked');
});

test('review receives the task without the author assessment', async () => {
  let reviewPrompt = '';
  await runGraph('Update the sample catalog', async (role, prompt) => {
    if (role === 'review') reviewPrompt = prompt;
    return {...pass, summary: 'author-only assessment'};
  }, limits);
  assert.match(reviewPrompt, /Update the sample catalog/);
  assert.doesNotMatch(reviewPrompt, /author-only assessment/);
});
