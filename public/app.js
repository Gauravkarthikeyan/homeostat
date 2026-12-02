import { analyze, plan, SLO } from './lib/policy.js';

const $ = (id) => document.getElementById(id);
const PROFILES = {
  good:   { fail: 0.002, base: 110, name: 'healthy' },
  slow:   { fail: 0.003, base: 1000, name: 'slow' },
  broken: { fail: 0.15,  base: 130, name: 'failing' },
};
let stableVer = [1, 0, 0], release = null, window_ = [], timer = null, all = [];

const fmt = (v) => `v${v.join('.')}`;
$('stableName').textContent = fmt(stableVer);

function probe(profile) {
  const jitter = () => (Math.random() - 0.5) * 0.5;
  const ok = Math.random() >= profile.fail;
  return { ok, ms: Math.max(20, Math.round(profile.base * (1 + jitter()))) };
}

function log(kind, title, detail) {
  const ol = $('log');
  ol.querySelector('.empty')?.remove();
  const li = document.createElement('li');
  li.className = kind;
  li.innerHTML = `<b></b><span></span>`;
  li.firstChild.textContent = title;
  li.lastChild.textContent = detail;
  ol.prepend(li);
}

function setVerdict(state, title, reason) {
  const v = $('verdict');
  v.dataset.state = state;
  $('verdictAction').textContent = title;
  $('verdictReason').textContent = reason;
}

function setTraffic(pct) {
  $('canaryFill').style.width = pct + '%';
  $('canaryPct').textContent = pct + '%';
}

function draw() {
  const c = $('chart'), dpr = devicePixelRatio || 1;
  const w = c.clientWidth, h = 150;
  c.width = w * dpr; c.height = h * dpr;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const css = getComputedStyle(document.documentElement);
  const max = 1400, y = (ms) => h - 8 - (Math.min(ms, max) / max) * (h - 16);
  g.strokeStyle = css.getPropertyValue('--bad'); g.setLineDash([5, 5]);
  g.beginPath(); g.moveTo(0, y(SLO.maxP95Ms)); g.lineTo(w, y(SLO.maxP95Ms)); g.stroke(); g.setLineDash([]);
  g.fillStyle = css.getPropertyValue('--mute'); g.font = '12px sans-serif';
  g.fillText('800 ms limit', 4, y(SLO.maxP95Ms) - 4);
  const pts = all.slice(-90), step = w / 90;
  pts.forEach((p, i) => {
    g.fillStyle = css.getPropertyValue(p.ok ? (p.canary ? '--canary' : '--ok') : '--bad');
    g.beginPath(); g.arc(i * step + 4, y(p.ms), p.ok ? 3 : 4.5, 0, 7); g.fill();
  });
}

function tick() {
  const canaryPct = release ? release.stage : 0;
  // 4 requests per tick, routed by current traffic split
  for (let i = 0; i < 4; i++) {
    const toCanary = release && Math.random() * 100 < canaryPct;
    const s = probe(toCanary ? release.profile : PROFILES.good);
    all.push({ ...s, canary: !!toCanary });
    if (toCanary) window_.push(s);
  }
  draw();
  if (!release) return;

  const a = analyze(window_);
  $('mSuccess').textContent = (a.successRate * 100).toFixed(1) + '%';
  $('mP95').textContent = a.p95 + ' ms';
  $('mN').textContent = a.n;
  const d = plan(a, release.stage);

  if (d.action === 'hold') return setVerdict('hold', 'Collecting evidence', d.reason);
  if (d.action === 'advance') {
    setVerdict('advance', 'Widening traffic', d.reason);
    log('advance', `Traffic to ${d.to}%`, d.reason);
    release.stage = d.to; window_ = []; setTraffic(d.to);
  } else if (d.action === 'promote') {
    setVerdict('promote', 'Promoted', `${fmt(release.ver)} is now stable.`);
    log('promote', `Promoted ${fmt(release.ver)}`, d.reason);
    stableVer = release.ver; $('stableName').textContent = fmt(stableVer);
    finish();
  } else if (d.action === 'rollback') {
    setVerdict('rollback', 'Rolled back', d.reason);
    log('rollback', `Rolled back ${fmt(release.ver)}`, d.reason);
    setTraffic(0); finish();
  }
}

function finish() {
  clearInterval(timer); timer = null; release = null; window_ = [];
  $('canaryBox').classList.remove('live');
  $('canaryName').textContent = 'no release'; $('canaryRole').textContent = 'Idle';
  document.querySelectorAll('.buttons button').forEach((b) => (b.disabled = false));
}

function ship(kind) {
  const ver = [stableVer[0], stableVer[1] + 1, 0];
  release = { ver, profile: PROFILES[kind], stage: 5 };
  window_ = [];
  $('canaryBox').classList.add('live');
  $('canaryName').textContent = fmt(ver);
  $('canaryRole').textContent = `Canary (${PROFILES[kind].name})`;
  setTraffic(5);
  setVerdict('hold', 'Collecting evidence', 'Release received. Sending it 5% of traffic.');
  log('', `Shipped ${fmt(ver)}`, `A ${PROFILES[kind].name} release started at 5% of traffic.`);
  document.querySelectorAll('.buttons button').forEach((b) => (b.disabled = true));
  clearInterval(timer);
  timer = setInterval(tick, 1100 - Number($('speed').value) * 160);
}

document.querySelectorAll('.buttons button').forEach((b) => b.addEventListener('click', () => ship(b.dataset.kind)));
$('speed').addEventListener('input', () => { if (timer) { clearInterval(timer); timer = setInterval(tick, 1100 - Number($('speed').value) * 160); } });
addEventListener('resize', draw);
draw();
