// The decision policy of the autonomic loop.
// Shared verbatim by the browser dashboard and the CI controller, so what you
// see in the simulator is exactly what decides real deployments.

export const SLO = Object.freeze({
  minSuccessRate: 0.99, // at least 99% of probes must succeed
  maxP95Ms: 800,        // 95th percentile latency budget
  minSamples: 20,       // don't decide on less evidence than this
});

export const CANARY_STAGES = Object.freeze([5, 25, 50, 100]);

export function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

// ANALYZE: turn raw samples ({ ok, ms }) into a verdict against the SLO.
export function analyze(samples, slo = SLO) {
  const n = samples.length;
  const okCount = samples.filter((s) => s.ok).length;
  const successRate = n ? okCount / n : 1;
  const p95 = Math.round(percentile(samples.map((s) => s.ms), 95));
  const breaches = [];
  if (n >= slo.minSamples) {
    if (successRate < slo.minSuccessRate) {
      breaches.push(`success rate ${(successRate * 100).toFixed(1)}% is under ${(slo.minSuccessRate * 100).toFixed(0)}%`);
    }
    if (p95 > slo.maxP95Ms) {
      breaches.push(`p95 latency ${p95} ms is over ${slo.maxP95Ms} ms`);
    }
  }
  return { n, successRate, p95, breaches, enoughData: n >= slo.minSamples };
}

// PLAN: choose the next action for a release in flight (or for production).
// stage is the current canary traffic % (null when judging production itself).
export function plan(analysis, stage = null) {
  if (analysis.breaches.length) {
    return { action: 'rollback', reason: analysis.breaches.join('; ') };
  }
  if (!analysis.enoughData) {
    return { action: 'hold', reason: `collecting evidence (${analysis.n} samples)` };
  }
  if (stage === null) return { action: 'steady', reason: 'production within SLO' };
  const next = CANARY_STAGES.find((s) => s > stage);
  if (next === undefined) return { action: 'promote', reason: 'canary healthy at full traffic' };
  return { action: 'advance', to: next, reason: `healthy at ${stage}%, widening to ${next}%` };
}
