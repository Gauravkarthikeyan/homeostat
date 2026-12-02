import { release, chaos } from './_release.js';

export default async function handler(req, res) {
  const started = Date.now();
  const failed = await chaos();
  const body = {
    status: failed ? 'degraded' : 'ok',
    ...release(),
    uptimeSec: Math.round(process.uptime()),
    latencyMs: Date.now() - started,
  };
  res.setHeader('Content-Type', 'application/json');
  res.status(failed ? 503 : 200).end(JSON.stringify(body));
}
