import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, plan, percentile, SLO } from '../public/lib/policy.js';

const healthy = (n, ms = 120) => Array.from({ length: n }, () => ({ ok: true, ms }));

test('percentile picks the nearest-rank value', () => {
  assert.equal(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95), 10);
  assert.equal(percentile([], 95), 0);
});

test('holds when there is not enough evidence', () => {
  assert.equal(plan(analyze(healthy(5)), 5).action, 'hold');
});

test('advances a healthy canary through the stages, then promotes', () => {
  const a = analyze(healthy(40));
  assert.deepEqual([plan(a, 5).to, plan(a, 25).to, plan(a, 50).to], [25, 50, 100]);
  assert.equal(plan(a, 100).action, 'promote');
});

test('rolls back on error budget breach', () => {
  const samples = [...healthy(45), ...Array.from({ length: 5 }, () => ({ ok: false, ms: 50 }))];
  const decision = plan(analyze(samples), 25);
  assert.equal(decision.action, 'rollback');
  assert.match(decision.reason, /success rate/);
});

test('rolls back on latency breach', () => {
  const decision = plan(analyze(healthy(40, SLO.maxP95Ms + 200)), 50);
  assert.equal(decision.action, 'rollback');
  assert.match(decision.reason, /p95/);
});

test('reports steady production', () => {
  assert.equal(plan(analyze(healthy(40))).action, 'steady');
});
