import test from 'node:test';
import assert from 'node:assert/strict';
import {estimatePayoff} from '../src/lib/finance-payoff.mjs';
test('zero percent financing',()=>assert.deepEqual(estimatePayoff(1000,0,100),{months:10,interest:0}));
test('extra payment reduces duration and interest',()=>{
  const standard=estimatePayoff(20000,6,400), extra=estimatePayoff(20000,6,650);
  assert.ok(standard && extra && extra.months<standard.months && extra.interest<standard.interest);
});
test('insufficient payment and invalid entries',()=>{
  assert.equal(estimatePayoff(10000,12,100),null);
  assert.equal(estimatePayoff(1000,-1,100),null);
  assert.equal(estimatePayoff(NaN,5,100),null);
});
