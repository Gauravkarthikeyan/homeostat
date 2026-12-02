// Shared release metadata + fault injection, used by every endpoint.
export function release() {
  return {
    version: process.env.npm_package_version || '1.0.0',
    commit: (process.env.VERCEL_GIT_COMMIT_SHA || process.env.GIT_SHA || 'local').slice(0, 7),
    env: process.env.VERCEL_ENV || 'development',
    region: process.env.VERCEL_REGION || 'local',
    deployedAt: process.env.DEPLOYED_AT || null,
  };
}

// CHAOS_ERROR_RATE (0..1) and CHAOS_LATENCY_MS let you ship a deliberately
// bad release to watch the controller detect it and roll back.
export async function chaos() {
  const latency = Number(process.env.CHAOS_LATENCY_MS || 0);
  if (latency > 0) await new Promise((r) => setTimeout(r, latency));
  const rate = Number(process.env.CHAOS_ERROR_RATE || 0);
  return Math.random() < rate;
}
