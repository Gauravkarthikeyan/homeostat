// Post-deploy gate: probe a deployed URL, judge it with the shared policy,
// exit non-zero (so CI rolls back) when the release breaches the SLO.
import { writeFileSync } from 'node:fs';
import { analyze, plan } from '../public/lib/policy.js';

const url = process.argv[2];
if (!url) { console.error('usage: node controller/index.js <base-url> [probes]'); process.exit(2); }
const probes = Number(process.argv[3] || 30);

const samples = [];
for (let i = 0; i < probes; i++) {
  const t = Date.now();
  try {
    const r = await fetch(new URL('/api/health', url), { headers: { 'x-vercel-protection-bypass': process.env.VERCEL_BYPASS || '' } });
    samples.push({ ok: r.ok, ms: Date.now() - t });
  } catch { samples.push({ ok: false, ms: Date.now() - t }); }
  await new Promise((r) => setTimeout(r, 200));
}
const analysis = analyze(samples);
const decision = plan(analysis, 100);
writeFileSync('controller-report.json', JSON.stringify({ url, analysis, decision }, null, 2));
console.log(`${decision.action.toUpperCase()}: ${decision.reason}`);
console.log(`success ${(analysis.successRate * 100).toFixed(1)}%  p95 ${analysis.p95} ms  samples ${analysis.n}`);
process.exit(decision.action === 'rollback' ? 1 : 0);
