/* Exchange 404 — switchboard interaction.
   Vanilla TypeScript, no dependencies. All URL-derived rendering uses
   textContent / DOM APIs only — the broken path is never inserted as HTML.
   Sound is silent until the visitor flips the AUDIO toggle. */

const REAL_ROUTES: Array<{ path: string; name: string }> = [
  { path: '/', name: 'Home' },
  { path: '/about', name: 'About' },
  { path: '/directory', name: 'Directory' },
  { path: '/archive', name: 'Archive' },
];

/* --- deterministic hashing / PRNG (same URL -> same slip, wave, fragment) --- */
function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* --- overheard fragments: original writing, kind and safe, 2 lines each --- */
const FRAGMENTS: string[] = [
  "Line held open since 02:14. Whoever asked for this number left the receiver off the hook — the porch light is still on back at Home.",
  "The caller asked for the moon forecast twice. The moon declined to comment, but the line stayed polite.",
  "A voice asked for the harbour log. The tide came in, the tide went out, and the log remembered the ship anyway.",
  "Someone rang for the midnight platform. The board still shows one departure: home, on time.",
  "The caller wanted the weather on a street that never existed. It is clear and cold there. Bring a coat.",
  "A child asked the exchange for a story. The operator read the directory aloud until the child fell asleep.",
  "The line crackled like a fireplace. On the other end, someone was learning to play the piano, badly and happily.",
  "Caller asked for yesterday. Yesterday is not taking calls, but it left a message: you did fine.",
  "The number rang three times, then a kettle whistled. Whoever it was, they are having tea now.",
  "A sailor asked for the lighthouse log. The light is still turning. The ships are still grateful.",
  "The caller asked for a song nobody recorded. The operator hummed it anyway, off-key, on purpose.",
  "Line open. Somewhere a radio is playing a station that closed in 1974, and it sounds wonderful.",
  "The caller wanted directions to a room that was never built. The directions are simple: turn left at home.",
  "A voice, very small, asked if the exchange was still there. It is. It never left.",
  "The caller asked for the last train. The last train left years ago, but the platform light is still on.",
  "Someone rang to say thank you to a number that never answered. The exchange passes it on.",
  "The line carried the smell of rain. The caller said the garden is doing fine without them.",
  "A caller asked for the operator by name. She has no name on the board. She answers anyway.",
  "The caller asked what time it is on the moon. It is always 02:14 there, and the porch light is on.",
  "A voice asked for the lost-and-found. The lost things are all here. The found things went home.",
  "The caller rang from a phone box that no longer exists. The coins are still in the slot. They are yours.",
  "Line held. On the other end, a cat is asleep on a warm switchboard. Do not wake it.",
  "The caller wanted the recipe for a cake their grandmother made. The exchange does not know it. The smell of it, though — that it remembers.",
  "A caller asked for the way back. The way back is the way you came, only kinder.",
  "The line whispered a name the caller had forgotten. The caller cried, then laughed, then said thank you.",
  "Someone rang to check whether anyone was listening. Someone is. Someone always is.",
  "The caller asked for the sea. The sea is busy, but it sends its regards and a wave.",
  "A voice asked for the attic key. The key is under the mat, where it has always been.",
  "The caller wanted to know if the stars are still there. They are. They never went anywhere.",
  "Line open since the last transmission. The operator is still on shift. She will walk you home.",
  "The caller asked for a lullaby in a language nobody speaks. The exchange sang it in static, and it was beautiful.",
  "A caller rang for a door that was never built. The door is open anyway. Mind the step.",
];

/* --- fuzzy route matcher: token overlap + Levenshtein --- */
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = new Array<number>(n + 1);
  const cur = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = cur[j];
  }
  return prev[n];
}
function suggestRoute(path: string): { path: string; name: string } {
  const segments = path.toLowerCase().split('/').filter(Boolean);
  let best = REAL_ROUTES[0];
  let bestScore = -Infinity;
  for (const route of REAL_ROUTES) {
    const routeTokens = route.path.toLowerCase().split('/').filter(Boolean);
    let score = 0;
    for (const seg of segments) {
      if (routeTokens.includes(seg)) score += 3;
      if (route.name.toLowerCase().includes(seg) || seg.includes(route.name.toLowerCase())) score += 2;
    }
    const dist = levenshtein(path.toLowerCase(), route.path);
    score -= dist / Math.max(path.length, route.path.length, 1);
    if (route.path !== '/' && segments.length > 0) score += 0.1;
    if (score > bestScore) {
      bestScore = score;
      best = route;
    }
  }
  return best;
}

/* --- main --- */
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const rawPath = window.location.pathname;
const path = rawPath === BASE ? '/' : rawPath.startsWith(BASE + '/') ? rawPath.slice(BASE.length) : rawPath;
const withBase = (p: string): string => (p === '/' ? BASE + '/' : BASE + p);
const seed = fnv1a(path);
const rng = mulberry32(seed);

const announcer = document.getElementById('announcer') as HTMLElement | null;
function announce(msg: string): void {
  if (!announcer) return;
  announcer.textContent = '';
  window.requestAnimationFrame(() => {
    if (announcer) announcer.textContent = msg;
  });
}

/* Broken path, rendered as text only. */
const brokenEl = document.getElementById('broken-path');
if (brokenEl) brokenEl.textContent = path;

/* Suggested route (fuzzy match), glowing green. */
const suggested = suggestRoute(path);
const suggestedEl = document.getElementById('suggested-route');
if (suggestedEl) {
  suggestedEl.textContent = '';
  const label = document.createTextNode('Nearest working line: ');
  const link = document.createElement('a');
  link.href = withBase(suggested.path);
  link.textContent = `${suggested.name} (${suggested.path})`;
  const tail = document.createTextNode(' — the exchange thinks this is where you meant to go.');
  suggestedEl.append(label, link, tail);
  const jack = document.querySelector<HTMLButtonElement>(`.jack[data-route="${suggested.path}"]`);
  if (jack) jack.classList.add('suggested-jack');
}

/* --- audio: default OFF, created lazily on first user gesture --- */
let audioCtx: AudioContext | null = null;
let audioOn = false;
const audioToggle = document.getElementById('audio-toggle') as HTMLButtonElement | null;
if (audioToggle) {
  audioToggle.addEventListener('click', () => {
    audioOn = !audioOn;
    audioToggle.setAttribute('aria-pressed', String(audioOn));
    audioToggle.textContent = audioOn ? 'AUDIO: ON' : 'AUDIO: OFF';
    if (audioOn && !audioCtx) {
      try {
        audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      } catch {
        audioCtx = null;
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') void audioCtx.resume();
    announce(audioOn ? 'Sound on. The exchange will click when you patch.' : 'Sound off.');
  });
}
function relayClick(): void {
  if (!audioOn || !audioCtx) return;
  try {
    const ctx = audioCtx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1800, t);
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.05);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
  } catch {
    /* audio is decorative; never let it break the page */
  }
}

/* --- cord drawing --- */
const wrap = document.querySelector('.patchboard-wrap') as HTMLElement | null;
const cordLayer = document.getElementById('cord-layer') as unknown as SVGSVGElement | null;
const plugDot = document.querySelector('.plug-dot') as HTMLElement | null;
let cordPath: SVGPathElement | null = null;
let cordPlug: SVGCircleElement | null = null;
if (cordLayer) {
  cordPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  cordPlug = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  cordPlug.setAttribute('r', '9');
  cordPlug.setAttribute('class', 'cord-plug');
  cordLayer.append(cordPath, cordPlug);
}
function wrapPoint(el: Element): { x: number; y: number } {
  const w = wrap!.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - w.left + r.width / 2, y: r.top - w.top + r.height / 2 };
}
function sizeCordLayer(): void {
  if (!wrap || !cordLayer) return;
  cordLayer.setAttribute('width', String(wrap.clientWidth));
  cordLayer.setAttribute('height', String(wrap.clientHeight));
  cordLayer.setAttribute('viewBox', `0 0 ${wrap.clientWidth} ${wrap.clientHeight}`);
}
function cordD(from: { x: number; y: number }, to: { x: number; y: number }, sag: number): string {
  const mx = (from.x + to.x) / 2;
  const my = Math.max(from.y, to.y) + sag;
  return `M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`;
}
function coilD(from: { x: number; y: number }): string {
  // Resting state: a loose coil hanging below the incoming plug.
  const x = from.x;
  const y = from.y;
  return `M ${x} ${y} c -14 8, 14 16, 0 24 c -14 8, 14 16, 0 24 c -10 6, 10 12, 0 18`;
}
let cordTargetEl: Element | null = null;
let cordFrame: number | undefined;
function drawCord(progress: number): void {
  if (!wrap || !cordLayer || !cordPath || !cordPlug || !plugDot) return;
  sizeCordLayer();
  const from = wrapPoint(plugDot);
  if (!cordTargetEl) {
    cordPath.setAttribute('d', coilD(from));
    cordPlug.setAttribute('cx', String(from.x));
    cordPlug.setAttribute('cy', String(from.y + 66));
    return;
  }
  const to = wrapPoint(cordTargetEl);
  const ease = 1 - Math.pow(1 - progress, 3);
  const endX = from.x + (to.x - from.x) * ease;
  const endY = from.y + (to.y - from.y) * ease;
  const sag = 60 * (1 - ease) + 26;
  cordPath.setAttribute('d', cordD(from, { x: endX, y: endY }, sag));
  cordPlug.setAttribute('cx', String(endX));
  cordPlug.setAttribute('cy', String(endY));
}
function animateCordTo(target: Element): void {
  cordTargetEl = target;
  if (cordFrame !== undefined) window.cancelAnimationFrame(cordFrame);
  if (reducedMotion) {
    drawCord(1);
    return;
  }
  const start = performance.now();
  const dur = 450;
  const step = (now: number) => {
    const p = Math.min((now - start) / dur, 1);
    drawCord(p);
    if (p < 1) cordFrame = requestAnimationFrame(step);
  };
  cordFrame = requestAnimationFrame(step);
}
window.addEventListener('resize', () => drawCord(1));
drawCord(0);

/* --- oscilloscope --- */
const scope = document.getElementById('scope') as HTMLCanvasElement | null;
const scopeCtx = scope ? scope.getContext('2d') : null;
const waveParams = { a1: 18 + rng() * 14, a2: 8 + rng() * 8, f1: 1 + Math.floor(rng() * 3), f2: 3 + Math.floor(rng() * 4), phase: rng() * Math.PI * 2 };
function drawScope(t: number): void {
  if (!scope || !scopeCtx) return;
  const w = scope.width;
  const h = scope.height;
  scopeCtx.clearRect(0, 0, w, h);
  scopeCtx.strokeStyle = '#9dff7a';
  scopeCtx.lineWidth = 2;
  scopeCtx.beginPath();
  for (let x = 0; x <= w; x += 4) {
    const u = x / w;
    const y =
      h / 2 +
      Math.sin(u * Math.PI * 2 * waveParams.f1 + waveParams.phase + t * 0.0012) * waveParams.a1 +
      Math.sin(u * Math.PI * 2 * waveParams.f2 + t * 0.0021) * waveParams.a2;
    if (x === 0) scopeCtx.moveTo(x, y);
    else scopeCtx.lineTo(x, y);
  }
  scopeCtx.stroke();
}
function drawScopeIdle(): void {
  if (!scope || !scopeCtx) return;
  const w = scope.width;
  const h = scope.height;
  scopeCtx.clearRect(0, 0, w, h);
  scopeCtx.strokeStyle = 'rgba(157, 255, 122, 0.35)';
  scopeCtx.lineWidth = 1;
  scopeCtx.beginPath();
  scopeCtx.moveTo(0, h / 2);
  scopeCtx.lineTo(w, h / 2);
  scopeCtx.stroke();
}
drawScopeIdle();
let scopeRunning = false;
function wakeScope(): void {
  if (scopeRunning) return;
  scopeRunning = true;
  const scopeLabel = document.querySelector('.scope-label');
  if (scopeLabel) scopeLabel.textContent = 'CARRIER · 40.4 MHz · LIVE';
  if (reducedMotion) {
    drawScope(0);
    return;
  }
  const start = performance.now();
  const tick = (now: number) => {
    drawScope(now - start);
    if (scopeRunning) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* --- trunk slip --- */
const slip = document.getElementById('slip') as HTMLElement | null;
const slipPath = document.getElementById('slip-path');
const slipTime = document.getElementById('slip-time');
const slipFragment = document.getElementById('slip-fragment');
const slipWave = document.getElementById('slip-wave') as unknown as SVGSVGElement | null;
function drawSlipWave(): void {
  if (!slipWave) return;
  while (slipWave.firstChild) slipWave.removeChild(slipWave.firstChild);
  const waveRng = mulberry32(seed ^ 0x9e3779b9);
  const pts: string[] = [];
  for (let i = 0; i <= 26; i++) {
    const x = (i / 26) * 260;
    const y = 24 + Math.sin(i * 0.9 + waveRng() * 2) * (6 + waveRng() * 12);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  poly.setAttribute('points', pts.join(' '));
  poly.setAttribute('fill', 'none');
  poly.setAttribute('stroke', '#7a3a3e');
  poly.setAttribute('stroke-width', '2');
  slipWave.append(poly);
}
function printSlip(): void {
  if (!slip) return;
  if (slipPath) slipPath.textContent = path;
  if (slipTime) slipTime.textContent = new Date().toLocaleString();
  if (slipFragment) slipFragment.textContent = FRAGMENTS[seed % FRAGMENTS.length];
  drawSlipWave();
  slip.hidden = false;
  requestAnimationFrame(() => slip.classList.add('show'));
}
let copyTimer: number | undefined;
const copyBtn = document.getElementById('copy-slip') as HTMLButtonElement | null;
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    const text = [
      'EXHIBIT NO. 404 — INTERCEPTED TRUNK SLIP',
      `Caller asked for: ${path}`,
      `Exchange time: ${slipTime ? slipTime.textContent : ''}`,
      `Overheard on the line: ${slipFragment ? slipFragment.textContent : ''}`,
      'We kept its absence.',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = 'Slip copied';
      announce('Trunk slip copied to the clipboard.');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.append(ta);
      ta.select();
      try {
        document.execCommand('copy');
        copyBtn.textContent = 'Slip copied';
        announce('Trunk slip copied to the clipboard.');
      } catch {
        announce('Copy did not work in this browser — you can select the slip text by hand.');
      }
      ta.remove();
    }
    if (copyTimer !== undefined) window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copyBtn.textContent = 'Copy slip';
    }, 2000);
  });
}

/* --- Operator's Log secret --- */
let patchCount = 0;
let logUnlocked = false;
const logPlaque = document.getElementById('log-plaque') as HTMLButtonElement | null;
const operatorLog = document.getElementById('operator-log') as HTMLElement | null;
function updateLogPlaque(): void {
  if (!logPlaque) return;
  if (patchCount === 0 && !logUnlocked) return;
  logPlaque.hidden = false;
  if (logUnlocked) {
    logPlaque.disabled = false;
    const isOpen = operatorLog ? !operatorLog.hidden : false;
    logPlaque.setAttribute('aria-expanded', String(isOpen));
    logPlaque.textContent = isOpen ? 'Operator’s Log — open' : 'Operator’s Log — closed';
  } else {
    logPlaque.disabled = true;
    logPlaque.textContent = `Operator’s Log — ${Math.max(0, 3 - patchCount)} patch${3 - patchCount === 1 ? '' : 'es'} to open`;
  }
}
function unlockLog(announceIt = true): void {
  if (logUnlocked) return;
  logUnlocked = true;
  if (operatorLog) operatorLog.hidden = false;
  if (logPlaque) logPlaque.setAttribute('aria-expanded', 'true');
  updateLogPlaque();
  if (announceIt) announce('The Night Operator’s Log is open.');
}
if (logPlaque) {
  logPlaque.addEventListener('click', () => {
    if (!logUnlocked || !operatorLog) return;
    operatorLog.hidden = !operatorLog.hidden;
    updateLogPlaque();
    announce(operatorLog.hidden ? 'The Night Operator’s Log is closed.' : 'The Night Operator’s Log is open.');
  });
}
let typed = '';
window.addEventListener('keydown', (ev) => {
  if (ev.key && ev.key.length === 1) {
    typed = (typed + ev.key).slice(-3);
    if (typed === '404') unlockLog();
  }
});

/* --- patching --- */
function clearPatched(): void {
  document.querySelectorAll('.jack.patched').forEach((el) => el.classList.remove('patched'));
}
let navTimer: number | undefined;
const jacks = document.querySelectorAll<HTMLButtonElement>('.jack[data-route]');
jacks.forEach((jack) => {
  jack.addEventListener('click', () => {
    if (navTimer !== undefined) window.clearTimeout(navTimer);
    const route = jack.dataset.route || '/';
    const name = jack.dataset.name || route;
    clearPatched();
    jack.classList.add('patched');
    animateCordTo(jack);
    relayClick();
    announce(`Patched into ${name}. Putting you through.`);
    const delay = reducedMotion ? 0 : 650;
    navTimer = window.setTimeout(() => {
      window.location.href = withBase(route);
    }, delay);
  });
});
const jack404 = document.getElementById('jack-404') as HTMLButtonElement | null;
if (jack404) {
  jack404.addEventListener('click', () => {
    if (navTimer !== undefined) window.clearTimeout(navTimer);
    clearPatched();
    jack404.classList.add('patched');
    const incomingText = document.querySelector('.incoming-text');
    if (incomingText) incomingText.textContent = 'Your incoming call — patched into Jack 404.';
    relayClick();
    patchCount += 1;
    printSlip();
    const logJustOpened = patchCount >= 3 && !logUnlocked;
    if (logJustOpened) unlockLog(false);
    updateLogPlaque();
    animateCordTo(jack404);
    wakeScope();
    announce(logJustOpened ? `Jack 404 patched. Your intercepted trunk slip for ${path} is printing. The Night Operator’s Log is open.` : `Jack 404 patched. Your intercepted trunk slip for ${path} is printing.`);
  });
}
