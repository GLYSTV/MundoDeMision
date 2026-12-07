/* Mundo de Misión — Pelea final estilo arcade (King of Fighters).
   Módulo independiente: window.MDMFight.start({name, sky, accent, level, onEnd(win)}) */
(() => {
  const W = 800, H = 500, GY = 410, TAU = Math.PI * 2, SC = 2;
  const wrap = document.querySelector('.cwrap');
  const cv = document.createElement('canvas'); cv.width = W * SC; cv.height = H * SC;
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:none;z-index:5;background:#000;aspect-ratio:auto';
  wrap.appendChild(cv); let c = cv.getContext('2d');
  const half = document.createElement('canvas'); half.width = W / 2; half.height = H / 2; const hc = half.getContext('2d');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- controles ----------
  const K = { l: 0, r: 0, u: 0, g: 0, p: 0, k: 0, s: 0 }, E = { p: 0, k: 0, s: 0, u: 0 };
  const ui = document.createElement('div');
  ui.style.cssText = 'position:absolute;inset:0;display:none;z-index:6;pointer-events:none;font-family:Rajdhani,sans-serif';
  const bs = 'position:absolute;bottom:10px;width:54px;height:54px;border-radius:50%;pointer-events:auto;touch-action:none;border:2px solid rgba(255,255,255,.45);background:rgba(10,14,24,.55);color:#fff;font-weight:700;font-size:15px;backdrop-filter:blur(4px)';
  [['l', '◀', 'left:10px'], ['r', '▶', 'left:74px'], ['u', '▲', 'left:42px;bottom:70px'],
   ['g', 'BLOQ', 'right:10px;bottom:70px'], ['p', 'PUÑO', 'right:150px'], ['k', 'PATADA', 'right:80px;font-size:11px'], ['s', 'PODER', 'right:10px;background:rgba(160,60,200,.6)']].forEach(([k, t, st]) => {
    const b = document.createElement('button'); b.textContent = t; b.style.cssText = bs + ';' + st; b.type = 'button';
    const on = e => { e.preventDefault(); press(k); b.style.background = 'rgba(255,255,255,.35)'; };
    const off = () => { K[k] = 0; b.style.background = k === 's' ? 'rgba(160,60,200,.6)' : 'rgba(10,14,24,.55)'; };
    b.addEventListener('pointerdown', on); ['pointerup', 'pointercancel', 'pointerleave'].forEach(v => b.addEventListener(v, off));
    b.addEventListener('contextmenu', e => e.preventDefault()); ui.appendChild(b);
  });
  wrap.appendChild(ui);
  function press(k) { if (!K[k] && E[k] !== undefined) E[k] = 1; K[k] = 1; }
  const KM = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', Space: 'u', KeyJ: 'p', KeyZ: 'p', KeyK: 'k', KeyX: 'k', KeyL: 's', KeyC: 's', ArrowDown: 'g', KeyS: 'g', ShiftLeft: 'g', ShiftRight: 'g' };
  addEventListener('keydown', e => { if (!G) return; const k = KM[e.code]; e.preventDefault(); e.stopImmediatePropagation(); if (k && !e.repeat) press(k); }, true);
  addEventListener('keyup', e => { if (!G) return; const k = KM[e.code]; if (k) K[k] = 0; e.stopImmediatePropagation(); }, true);

  // ---------- audio ----------
  let ac = null;
  function tone(f, d, type, vol, slide) {
    try {
      if (localStorage.getItem('mdm_mute') === '1') return;
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
      g.gain.setValueAtTime(vol || .08, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d);
    } catch (e) {}
  }
  const snd = { hit: () => { tone(120, .12, 'sawtooth', .12, -70); tone(900, .05, 'square', .05, -600); }, big: () => { tone(70, .35, 'sawtooth', .16, -40); tone(200, .2, 'square', .08, -150); },
    whoosh: () => tone(500, .12, 'triangle', .04, -380), fire: () => tone(260, .3, 'sawtooth', .07, 500), block: () => tone(1200, .06, 'square', .05, -500), ko: () => { tone(300, .9, 'sawtooth', .12, -250); } };

  // ---------- movimientos ----------
  const MV = {
    p1: { d: 16, a: [4, 8], dmg: 5, r: 58, kb: 2.5, an: 'p', arm: 0 }, p2: { d: 17, a: [4, 8], dmg: 6, r: 62, kb: 3, an: 'p', arm: 1 },
    p3: { d: 26, a: [8, 12], dmg: 10, r: 74, kb: 8, an: 'p3', kd: 1 }, k: { d: 26, a: [9, 13], dmg: 10, r: 82, kb: 6, an: 'k', kd: 1, lunge: 3 },
    up: { d: 34, a: [4, 15], dmg: 14, r: 62, kb: 3, an: 'up', kd: 1, jump: -12.5 }, sw: { d: 28, a: [8, 13], dmg: 8, r: 84, kb: 5, an: 'sw', kd: 1 }, ak: { d: 24, a: [3, 20], dmg: 9, r: 66, kb: 4, an: 'k' }, fb: { d: 30, cast: 14, an: 'cast', cost: 20 }, sup: { d: 80, cast: 34, an: 'sup', cost: 100 }
  };
  let G = null; // estado de la pelea

  function mk(x, face, o) { return Object.assign({ x, y: GY, vx: 0, vy: 0, face, hp: 100, lag: 100, pw: 0, st: 'idle', t: 0, mv: null, did: false, stun: 0, inv: 0, wins: 0, air: false, dt: 0 }, o); }
  const PAL = {
    hero: { skin: '#c99677', skin2: '#7a4a36', top: '#262c38', top2: '#07090d', pants: '#2e323a', pants2: '#0b0d11', boots: '#0a0a0a', belt: '#7a1820', hair: '#120d0a', band: '#b8222c', glow: '#7fe0ff' },
    boss: { skin: '#9a8fb8', skin2: '#4a4068', top: '#2a2040', top2: '#0c0818', pants: '#1c1630', pants2: '#08060e', boots: '#120c1c', belt: '#c89a2a', hair: '#120c1c', band: '#ffd24a', glow: '#b070ff' }
  };

  function mix(h, k) { const n = parseInt(h.replace('#', '').slice(0, 6), 16), ch = s => Math.round(clamp(((n >> s) & 255) * k, 0, 255)); return `rgb(${ch(16)},${ch(8)},${ch(0)})`; }
  function bossPal() { const a = /^#[0-9a-f]{6}$/i.test(G.acc) ? G.acc : '#b070ff'; return { skin: mix(a, .55), skin2: mix(a, .22), top: mix(a, .26), top2: mix(a, .07), pants: mix(a, .2), pants2: mix(a, .05), boots: '#0c0810', belt: '#b8902a', hair: '#0c0810', band: a, glow: a }; }
  function start(o) {
    const lv = o.level || 0;
    const NM = ['Rey Sombra', 'Señor de la Ceniza', 'Reina del Hielo', 'Titán del Cielo', 'Faraón de Arena', 'Kraken Abisal', 'Espectro del Bosque', 'Autómata Supremo', 'Comandante Orbital', 'Señor del Trueno', 'Guardián Magnético', 'Tritón de Coral', 'Medusa Eléctrica', 'Sacerdote Hundido', 'Coloso de Cristal', 'Rey de la Selva', 'Señor de la Lava', 'Reina Lunar', 'Lord Tormenta', 'El Leviatán'];
    o.name = NM[lv % 20];
    G = { o, sky: o.sky || ['#1a1030', '#4a2a6a', '#e08a4a'], acc: o.accent || '#b070ff', name: (o.name || 'REY SOMBRA').toUpperCase(), diff: clamp(.45 + lv * .03, .45, 1), lv, round: 1, ph: 'intro', pt: 0, t: 0, shots: [], gh: [], fx: [], hs: 0, shake: 0, flash: 0, combo: 0, comboT: 0, comboWho: 0, slow: 1, banner: '', timer: 3600, ai: { cd: 40, q: [], g: 0, in: {} }, em: [] };
    for (let i = 0; i < 40; i++) G.em.push({ x: rnd(0, W), y: rnd(0, GY), v: rnd(.3, 1.2), s: rnd(.8, 2.2) });
    resetRound(); buildBG(); cv.style.display = 'block'; ui.style.display = matchMedia('(pointer: coarse)').matches ? 'block' : 'none'; Object.keys(K).forEach(k => K[k] = 0); snd.fire();
  }
  function resetRound() {
    const a = G.p, b = G.b;
    G.p = mk(250, 1, { pal: PAL.hero, wins: a ? a.wins : 0, isP: 1, pw: a ? a.pw * .5 : 0 }); G.b = mk(550, -1, { pal: bossPal(), wins: b ? b.wins : 0, boss: 1, pw: b ? b.pw * .5 : 0, hpMax: 100 });
    G.shots = []; G.ph = 'intro'; G.pt = 0; G.timer = 3600; G.combo = 0;
  }

  // ---------- fondo cinematográfico (pre-renderizado) ----------
  function buildBG() {
    const b = document.createElement('canvas'); b.width = W * SC; b.height = H * SC; const x = b.getContext('2d'); x.scale(SC, SC); const s = G.sky;
    let g = x.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, s[0]); g.addColorStop(.55, s[1]); g.addColorStop(1, s[2]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    g = x.createRadialGradient(560, 150, 5, 560, 150, 220); g.addColorStop(0, 'rgba(255,240,210,.95)'); g.addColorStop(.12, 'rgba(255,220,170,.5)'); g.addColorStop(1, 'rgba(255,200,150,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    let seed = 11; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    [[.55, 175, 70, '#0000'], [.7, 215, 55, '#0000'], [.85, 255, 40, '#0000']].forEach(([al, base, amp], i) => {
      x.beginPath(); x.moveTo(0, GY); let y = base; for (let px = 0; px <= W; px += 14) { y = base + Math.sin(px * .011 + i * 2) * amp * .5 + (r() - .5) * amp * .45 + Math.sin(px * .037) * amp * .2; x.lineTo(px, y); } x.lineTo(W, GY); x.closePath();
      x.fillStyle = `rgba(${12 + i * 8},${10 + i * 6},${24 + i * 8},${.5 + i * .22})`; x.fill();
      const f = x.createLinearGradient(0, base - 30, 0, GY); f.addColorStop(0, 'rgba(255,230,200,0)'); f.addColorStop(1, `rgba(${s[2] === '#' ? 0 : 200},180,170,${.22 - i * .05})`); x.fillStyle = f; x.fillRect(0, base - 30, W, GY);
    });
    // castillo en ruinas (silueta) con ventanas encendidas
    x.fillStyle = '#0d0a16'; x.fillRect(300, 120, 200, 150); x.fillRect(280, 150, 40, 120); x.fillRect(480, 140, 44, 130); [[290, 80], [372, 60], [446, 80]].forEach(([px, py]) => { x.fillRect(px, py, 36, 90); x.beginPath(); x.moveTo(px - 4, py); x.lineTo(px + 18, py - 38); x.lineTo(px + 40, py); x.fill(); });
    for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(255,${150 + r() * 70 | 0},60,${.5 + r() * .4})`; x.fillRect(310 + (i % 7) * 26, 150 + Math.floor(i / 7) * 46, 8, 14); }
    // suelo de piedra con perspectiva y reflejo
    g = x.createLinearGradient(0, GY, 0, H); g.addColorStop(0, '#2c2638'); g.addColorStop(.5, '#17121f'); g.addColorStop(1, '#07050b'); x.fillStyle = g; x.fillRect(0, GY, W, H - GY);
    x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 1; for (let i = -10; i <= 18; i++) { x.beginPath(); x.moveTo(W / 2 + (i - 4) * 30, GY); x.lineTo(W / 2 + (i - 4) * 120, H); x.stroke(); }
    for (let i = 1; i < 6; i++) { x.beginPath(); const y = GY + (i * i) * 3.3; x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    g = x.createLinearGradient(0, GY, 0, GY + 40); g.addColorStop(0, 'rgba(255,200,150,.28)'); g.addColorStop(1, 'rgba(255,200,150,0)'); x.fillStyle = g; x.fillRect(0, GY, W, 40);
    // columnas laterales
    [[0, 1], [W - 70, -1]].forEach(([px]) => { const cg = x.createLinearGradient(px, 0, px + 70, 0); cg.addColorStop(0, '#0a0810'); cg.addColorStop(.5, '#2a2234'); cg.addColorStop(1, '#0a0810'); x.fillStyle = cg; x.fillRect(px, 0, 70, GY + 30); x.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 20; y < GY; y += 46) x.fillRect(px, y, 70, 2); });
    G.bg = b;
  }

  // ---------- lógica ----------
  function free(f) { return !f.mv && f.stun <= 0 && f.st !== 'down' && f.st !== 'fly'; }
  function startMv(f, n) { const m = MV[n]; f.mv = m; f.mn = n; f.t = 0; f.blk = false; f.did = false; if (m.jump) { f.vy = m.jump; f.air = true; } snd.whoosh(); }
  function stepFighter(f, inp, foe) {
    if (f.inv > 0) f.inv--;
    const gr = !f.air;
    if (f.st === 'fly' || f.stun > 0) {
      f.x += f.vx; f.vx *= f.st === 'fly' ? .97 : .85; if (f.air || f.st === 'fly') { f.vy += .75; f.y += f.vy; if (f.y >= GY) { f.y = GY; f.vy = 0; f.air = false; spark(f.x, GY - 4, '#9a92a8', 8); if (f.st === 'fly') { f.st = 'down'; f.dt = 0; G.shake = Math.max(G.shake, 6); fxRing(f.x, GY, '#fff', 40); snd.big(); } } }
      if (f.st !== 'fly') { f.stun--; if (f.stun <= 0) f.st = 'idle'; }
    } else if (f.st === 'down') { f.dt++; f.x += f.vx; f.vx *= .9; if (f.dt > 55 && f.hp > 0 && G.ph === 'fight') { f.st = 'idle'; f.inv = 40; } }
    else if (f.mv) {
      f.t++; const m = f.mv;
      if (m.lunge && f.t < m.a[1]) f.x += f.face * m.lunge;
      if (m.jump || f.air) { f.vy += .8; f.y += f.vy; f.x += f.face * 1.5; if (f.y >= GY) { f.y = GY; f.air = false; } }
      if (m.cast && f.t === m.cast) cast(f, f.mn);
      if (m.dmg && !f.did && f.t >= m.a[0] && f.t <= m.a[1]) tryHit(f, foe, m);
      // cadena de golpes (combo)
      if (f.did && inp.p && (f.mn === 'p1' || f.mn === 'p2') && f.t > m.a[0] + 2) startMv(f, f.mn === 'p1' ? 'p2' : 'p3');
      else if (f.did && inp.k && (f.mn === 'p2' || f.mn === 'p1') && f.t > m.a[0] + 2) startMv(f, 'k');
      else if (f.t >= m.d) { f.mv = null; }
    } else {
      const sp = inp.g ? 0 : 3.3 * (f.boss ? .7 + G.diff * .4 : 1); f.face = foe.x > f.x ? 1 : -1;
      if (gr) { f.vx = inp.l ? -sp : inp.r ? sp : 0; f.blk = !!inp.g; if (inp.u && !f.blk) { f.vy = -14; f.air = true; f.vx = (inp.r ? 1 : inp.l ? -1 : 0) * 4.2; } }
      f.x += f.vx; if (f.air) { f.vy += .82; f.y += f.vy; if (f.y >= GY) { f.y = GY; f.vy = 0; f.air = false; } }
      if (gr && inp.g && inp.k) startMv(f, 'sw'); else if (!gr && inp.k) startMv(f, 'ak');
      if (gr && !f.blk) {
        if (inp.s && f.pw >= 100) { f.pw -= 100; startMv(f, 'sup'); f.inv = 20; G.flash = 1; G.hs = 14; }
        else if (inp.s && f.pw >= 20) { f.pw -= 20; startMv(f, 'fb'); }
        else if (inp.p && inp.u) startMv(f, 'up'); else if (inp.p) startMv(f, 'p1'); else if (inp.k) startMv(f, 'k');
      }
    }
    if (f.st === 'idle' && f.stun <= 0 && free(f) && !f.air) f.st = Math.abs(f.vx) > .5 ? 'walk' : 'idle';
    if (f.air && free(f)) f.st = 'jump';
    f.x = clamp(f.x, 50, W - 50); f.anim = (f.anim || 0) + 1;
  }
  function cast(f, n) {
    const big = n === 'sup'; snd.fire();
    const col = f.isP ? (G.o.pc || '#7fe0ff') : G.acc, mk1 = (y, vy, dmg, kd) => G.shots.push({ x: f.x + f.face * 46, y, vy: vy || 0, vx: f.face * (big ? 9 : 7.5), own: f, dmg: dmg, big, col, life: 110, kd });
    if (big) mk1(f.y - 78, 0, 34, 1); else if (f.boss && G.lv % 3 === 1) { mk1(f.y - 78, -1.6, 8); mk1(f.y - 78, 0, 8); mk1(f.y - 78, 1.6, 8); } else if (f.boss && G.lv % 3 === 2) mk1(f.y - 40, 0, 14, 1); else mk1(f.y - 78, 0, 11);
  }
  function tryHit(f, foe, m) {
    const dx = (foe.x - f.x) * f.face, dy = Math.abs(foe.y - f.y);
    if (dx < -10 || dx > m.r || dy > 80 || foe.inv > 0 || foe.st === 'down' || foe.st === 'fly') return;
    f.did = true; land(f, foe, m.dmg, m.kb, m.kd, f.x + f.face * Math.min(m.r, dx), f.y - 85);
  }
  function land(f, foe, dmg, kb, kd, hx, hy) {
    const dirx = f.isP ? 1 : -1 * 1, guard = foe.blk && free(foe) && !foe.air && ((f.x - foe.x) * foe.face > 0) && !kd;
    if (guard) { foe.hp -= dmg * .12; foe.vx = f.face * 2.5; foe.x += f.face * 4; spark(hx, hy, '#9ad8ff', 6); snd.block(); G.hs = 3; foe.pw = Math.min(100, foe.pw + 2); return; }
    const own = f.isP ? 1 : 0; if (G.comboWho !== own || G.comboT <= 0) G.combo = 0; G.combo++; G.comboWho = own; G.comboT = 70;
    const sc = 1 - Math.min(.5, (G.combo - 1) * .07); dmg *= sc; foe.hp = Math.max(0, foe.hp - dmg); f.pw = Math.min(100, f.pw + dmg * .9); foe.pw = Math.min(100, foe.pw + dmg * .5);
    foe.mv = null; foe.vx = f.face * kb; foe.blk = false;
    if (kd || foe.hp <= 0) { foe.st = 'fly'; foe.vy = -8 - (kd > 1 ? 4 : 0); foe.vx = f.face * Math.max(kb, 4.5); foe.air = true; foe.stun = 0; } else { foe.stun = 15; foe.st = 'hit'; }
    G.hs = kd ? 8 : 4; G.shake = Math.max(G.shake, kd ? 9 : 4); spark(hx, hy, '#ffe9a0', kd ? 16 : 9); fxRing(hx, hy, '#fff', kd ? 50 : 28); kd ? snd.big() : snd.hit(); if (kd) G.flash = Math.max(G.flash, .35);
  }
  function spark(x, y, col, n) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(2, 9); G.fx.push({ k: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: rnd(12, 26), col, s: rnd(1.5, 3.5) }); } }
  function fxRing(x, y, col, r) { G.fx.push({ k: 'r', x, y, r: 6, mr: r, life: 14, col }); }

  // IA del jefe
  function ai() {
    const b = G.b, p = G.p, A = G.ai, i = A.in = { l: 0, r: 0, u: 0, g: 0, p: 0, k: 0, s: 0 }, d = Math.abs(p.x - b.x), sd = p.x < b.x ? -1 : 1, df = G.diff;
    if (G.ph !== 'fight' || !free(b)) { if (b.mv || b.stun > 0) A.g = 0; return i; }
    if (A.g > 0) { A.g--; i.g = 1; return i; }
    if (A.q.length) { const a = A.q[0]; Object.assign(i, a.i); if (--a.w <= 0) A.q.shift(); return i; }
    if (p.mv && d < 130 && Math.random() < .06 + df * .1) { A.g = 14 + Math.random() * 14; return i; }
    if (--A.cd > 0) { if (d > 95) { sd < 0 ? i.l = 1 : i.r = 1; } else if (d < 60) { sd < 0 ? i.r = 1 : i.l = 1; } return i; }
    A.cd = (46 - df * 22) * rnd(.6, 1.3); const r = Math.random();
    if (d > 260) { if (r < .45 && b.pw >= 20) A.q.push({ w: 1, i: { s: 1 } }); else if (r < .7) A.q.push({ w: 24, i: { u: 1, [sd < 0 ? 'l' : 'r']: 1 } }, { w: 1, i: {} }); else { A.q.push({ w: 30, i: { [sd < 0 ? 'l' : 'r']: 1 }, mv: 'x' }); } }
    else if (d > 110) { if (r < .3 && b.pw >= 20) A.q.push({ w: 1, i: { s: 1 } }); else if (r < .55) A.q.push({ w: 1, i: { k: 1 } }); else A.q.push({ w: 20, i: { [sd < 0 ? 'l' : 'r']: 1 }, mv: 'x' }); }
    else { if (p.air && r < .5) A.q.push({ w: 1, i: { p: 1, u: 1 } }); else if (b.pw >= 100 && r < .5) A.q.push({ w: 1, i: { s: 1 } }); else if (r < .5) A.q.push({ w: 1, i: { p: 1 } }, { w: 10, i: { p: 1 } }, { w: 10, i: { p: 1 } }); else if (r < .75) A.q.push({ w: 1, i: { k: 1 } }); else A.g = 20; }
    return i;
  }

  function update() {
    const p = G.p, b = G.b; G.t++;
    if (G.hs > 0) { G.hs--; return; }
    if (G.shake > 0) G.shake *= .86; if (G.flash > 0) G.flash *= .9; if (G.comboT > 0) G.comboT--;
    G.pt++;
    const ep = { l: K.l, r: K.r, u: K.u, g: K.g, p: E.p, k: E.k, s: E.s }; E.p = E.k = E.s = 0;
    if (G.ph === 'intro') { if (G.pt === 70) snd.big(); if (G.pt > 150) { G.ph = 'fight'; G.pt = 0; } }
    if (G.ph === 'fight') {
      G.timer--; const bi = ai();
      stepFighter(p, ep, b); stepFighter(b, bi, p);
      if (!p.air && !b.air && Math.abs(p.x - b.x) < 64) { const s = p.x < b.x ? -1 : 1; p.x += s * 2; b.x -= s * 2; }
      if (p.hp <= 0 || b.hp <= 0 || G.timer <= 0) { const pw = p.hp > 0 && (b.hp <= 0 || p.hp / 100 >= b.hp / 100); if (pw) p.wins++; else b.wins++; G.rw = pw; G.ph = 'ko'; G.pt = 0; G.slow = .35; snd.ko(); G.flash = 1; }
    } else if (G.ph === 'ko') {
      stepFighter(p, {}, b); stepFighter(b, {}, p); if (G.pt > 150) { G.slow = 1; if (p.wins >= 2 || b.wins >= 2) { G.ph = 'end'; G.pt = 0; } else { G.round++; resetRound(); } }
    } else if (G.ph === 'intro') { stepFighter(p, {}, b); stepFighter(b, {}, p); }
    else if (G.ph === 'end') { if (G.pt > 170) { finish(); return; } }
    for (const s of G.shots) {
      s.x += s.vx; s.y += s.vy || 0; s.life--; const f = s.own, foe = f.isP ? b : p;
      if (Math.abs(s.x - foe.x) < 30 && Math.abs((s.y + 60) - foe.y) < 90 && foe.st !== 'down' && foe.st !== 'fly' && foe.inv <= 0) { s.life = 0; land(f, foe, s.dmg, 6, s.kd, s.x, s.y); }
      for (const o of G.shots) if (o !== s && o.own !== s.own && !s.big && !o.big && Math.abs(o.x - s.x) < 22 && Math.abs(o.y - s.y) < 26) { s.life = 0; o.life = 0; spark(s.x, s.y, '#fff', 14); fxRing(s.x, s.y, '#fff', 40); snd.block(); }
      if (s.x < -40 || s.x > W + 40) s.life = 0;
    }
    G.shots = G.shots.filter(s => s.life > 0);
    for (const f of [p, b]) if (f.mv && f.mv.dmg && f.t >= f.mv.a[0] - 2 && f.t <= f.mv.a[1] + 3 && G.t % 2 === 0) G.gh.push({ f: Object.assign({}, f), l: 9 });
    G.gh.forEach(g => g.l--); G.gh = G.gh.filter(g => g.l > 0);
    for (const f of G.fx) { f.life--; if (f.k === 'p') { f.x += f.vx; f.y += f.vy; f.vy += .3; f.vx *= .96; } else f.r += (f.mr - f.r) * .35; }
    G.fx = G.fx.filter(f => f.life > 0); p.lag += (p.hp - p.lag) * .05; b.lag += (b.hp - b.lag) * .05; if (p.lag < p.hp) p.lag = p.hp; if (b.lag < b.hp) b.lag = b.hp;
    for (const e of G.em) { e.y -= e.v; e.x += Math.sin((G.t + e.s * 40) * .03) * .4; if (e.y < 0) { e.y = GY + 20; e.x = rnd(0, W); } }
  }
  function finish() { const win = G.p.wins >= 2, cb = G.o.onEnd; G = null; cv.style.display = ui.style.display = 'none'; Object.keys(K).forEach(k => K[k] = 0); if (cb) cb(win); }

  // ---------- dibujo de luchadores (esqueleto articulado con volumen) ----------
  const P = (o, a, l, s) => [o[0] + Math.sin(a) * l * s, o[1] + Math.cos(a) * l]; // 0 = hacia abajo, +π/2 = hacia delante
  function seg(a, b, w0, w1, c1, c2) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    const g = c.createLinearGradient(a[0] + nx * w0, a[1] + ny * w0, a[0] - nx * w0, a[1] - ny * w0); g.addColorStop(0, c2); g.addColorStop(.35, c1); g.addColorStop(.62, c1); g.addColorStop(1, c2);
    c.fillStyle = g; c.beginPath(); c.moveTo(a[0] + nx * w0, a[1] + ny * w0); c.lineTo(b[0] + nx * w1, b[1] + ny * w1); c.arc(b[0], b[1], w1, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, true);
    c.lineTo(a[0] - nx * w0, a[1] - ny * w0); c.arc(a[0], a[1], w0, Math.atan2(-ny, -nx), Math.atan2(-ny, -nx) + Math.PI, true); c.fill();
  }
  function pose(f) {
    const t = f.anim || 0, s = f.st, m = f.mv, br = Math.sin(t * .12), o = { tl: .1, hd: 0, fa: [1.0, 2.3], ba: [.7, 2.1], fl: [.3, .05], bl: [-.35, -.2], cr: 2 + br * 1.5, rot: 0 };
    if (s === 'walk') { const w = Math.sin(t * .28); o.fl = [.5 * w, .5 * w - .2]; o.bl = [-.5 * w, -.5 * w - .2]; o.cr = 3; }
    if (s === 'jump') { o.fl = [.9, 1.6]; o.bl = [.2, 1.3]; o.fa = [1.3, 2]; o.ba = [.9, 1.8]; o.cr = 0; }
    if (f.blk) { o.fa = [.9, 2.7]; o.ba = [.8, 2.6]; o.tl = .2; o.cr = 12; o.fl = [.5, .2]; o.bl = [-.5, -.3]; }
    if (s === 'hit') { o.tl = -.4; o.hd = -.3; o.fa = [.2, .5]; o.ba = [-.3, .3]; o.cr = 6; }
    if (s === 'fly') { o.rot = -1.1; o.fa = [2, 2.3]; o.ba = [2.4, 2.4]; o.fl = [.8, .9]; o.bl = [1, 1.4]; }
    if (s === 'down') { o.rot = -1.57; o.fa = [2.4, 2.4]; o.ba = [2.8, 2.6]; o.fl = [.1, .1]; o.bl = [-.1, -.1]; o.cr = -20; }
    if (m) {
      const u = clamp(f.t / m.d, 0, 1), a0 = m.a ? m.a[0] / m.d : .3, ex = m.a ? clamp((f.t - m.a[0] + 3) / 5, 0, 1) * (f.t > m.a[1] + 2 ? clamp(1 - (f.t - m.a[1] - 2) / 8, 0, 1) : 1) : 0;
      if (m.an === 'p' || m.an === 'p3') { const arm = m.arm ? 'ba' : 'fa'; o[arm] = [1 + ex * .6, 1.2 + ex * .4]; o.tl = .1 + ex * .35; o.fl = [.5, .1]; if (m.an === 'p3') { o.fa = [1.57, 1.57 * ex + .5]; o.tl = .5 * ex; o.cr = 6; } }
      if (m.an === 'k') { o.fl = [.4 + ex * 1.1, .3 + ex * 1.2]; o.tl = -.15 - ex * .3; o.cr = 0; o.bl = [-.15, -.05]; }
      if (m.an === 'sw') { o.cr = 34; o.fl = [.3 + ex * 1.2, .2 + ex * 1.25]; o.tl = -.35; o.fa = [.4, 1.2]; o.ba = [.2, 1]; o.bl = [-.6, .6]; }
      if (m.an === 'up') { o.fa = [2.9, 3.0]; o.tl = -.1; o.fl = [.9, 1.5]; o.bl = [.3, 1.2]; o.cr = 0; }
      if (m.an === 'cast' || m.an === 'sup') { const k = clamp(f.t / (m.cast || 14), 0, 1); o.fa = [1.57 * k, 1.57]; o.ba = [1.4 * k, 1.57]; o.tl = .25 * k; o.cr = 8; o.fl = [.6, .3]; o.bl = [-.6, -.3]; }
    }
    return o;
  }
  function drawFighter(f) {
    const pl = f.pal, o = pose(f), sc = 1.12, s = f.face, hip = [f.x, f.y - 80 + o.cr * .6];
    c.save(); if (o.rot) { c.translate(f.x, f.y); c.rotate(o.rot * s); c.translate(-f.x, -f.y - (f.st === 'down' ? 6 : 0)); }
    const k = sc, mkP = (b, a, l) => [b[0] + Math.sin(a) * l * k * s, b[1] + Math.cos(a) * l * k], up = (b, a, l) => [b[0] + Math.sin(a) * l * k * s, b[1] - Math.cos(a) * l * k];
    const sh = up(hip, o.tl, 46), nk = up(sh, o.tl + o.hd * .5, 8), hd = up(nk, o.tl + o.hd, 12);
    const leg = (hp, ang, dk) => { const kn = mkP(hp, ang[0], 38), an = mkP(kn, ang[1], 36); seg(hp, kn, 11, 8.5, dk ? pl.pants2 : pl.pants, pl.pants2); seg(kn, an, 8.5, 6, dk ? pl.pants2 : pl.pants, pl.pants2); const ft = [an[0] + s * 11, an[1] + 3]; seg(an, ft, 6.5, 5.5, pl.boots, '#000'); };
    const arm = (sp, ang, dk) => { const el = mkP(sp, ang[0], 29), wr = mkP(el, ang[1], 27); seg(sp, el, 8.5, 7, dk ? pl.top2 : pl.top, pl.top2); seg(el, wr, 7, 5.2, dk ? pl.skin2 : pl.skin, pl.skin2); c.fillStyle = dk ? '#7a4a30' : pl.skin; c.beginPath(); c.arc(wr[0], wr[1], 7.2, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(wr[0] - 2 * s, wr[1] - 2, 2.6, 0, TAU); c.fill(); if (!f.isP) { c.fillStyle = pl.band; c.fillRect(wr[0] - 6, wr[1] - 3, 12, 4); } if (f.mv && (f.mv.an === 'cast' || f.mv.an === 'sup') && !dk) { glow(wr[0], wr[1], 26, f.isP ? '#7fe0ff' : G.acc, .8); } };
    // cola/capa del jefe
    if (f.boss) { c.fillStyle = '#12091e'; c.beginPath(); c.moveTo(sh[0] - s * 6, sh[1]); const wv = Math.sin(f.anim * .08) * 8; c.bezierCurveTo(sh[0] - s * 40, sh[1] + 30, sh[0] - s * 52 - wv, sh[1] + 80, sh[0] - s * 36 - wv, f.y - 10); c.lineTo(sh[0] - s * 4, hip[1] + 20); c.closePath(); c.fill(); c.strokeStyle = G.acc; c.lineWidth = 1.5; c.globalAlpha = .6; c.stroke(); c.globalAlpha = 1; }
    arm([sh[0] - s * 3, sh[1] - 6], o.ba, 1); leg([hip[0] - s * 4, hip[1]], o.bl, 1);
    // torso con volumen
    const tw = 17, g = c.createLinearGradient(sh[0] - tw, 0, sh[0] + tw, 0); g.addColorStop(0, pl.top2); g.addColorStop(.45, pl.top); g.addColorStop(.7, pl.top); g.addColorStop(1, pl.top2);
    c.fillStyle = g; c.beginPath(); c.moveTo(sh[0] - tw * s * .0 - 15, sh[1]); c.lineTo(sh[0] + 15, sh[1]); c.lineTo(hip[0] + 11, hip[1]); c.lineTo(hip[0] - 11, hip[1]); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse((sh[0] + hip[0]) / 2 + 4 * s, (sh[1] + hip[1]) / 2 - 8, 6, 14, o.tl * s, 0, TAU); c.fill();
    c.fillStyle = f.isP ? pl.skin : '#5a4a7a'; c.beginPath(); c.moveTo(sh[0] - 6, sh[1]); c.lineTo(sh[0] + 6, sh[1]); c.lineTo(sh[0], sh[1] + 16); c.fill();
    c.fillStyle = pl.belt; c.fillRect(hip[0] - 12, hip[1] - 5, 24, 6); c.fillStyle = '#fff3'; c.fillRect(hip[0] - 3, hip[1] - 5, 6, 6);
    if (f.boss) { for (const q of [-1, 1]) { c.fillStyle = '#1a1030'; c.beginPath(); c.moveTo(sh[0] + q * 14, sh[1] - 4); c.lineTo(sh[0] + q * 30, sh[1] - 26); c.lineTo(sh[0] + q * 22, sh[1] + 6); c.closePath(); c.fill(); c.strokeStyle = G.acc; c.lineWidth = 1.4; c.stroke(); } glow(sh[0], sh[1] + 14, 14, G.acc, .5 + .2 * Math.sin(f.anim * .1)); }
    leg([hip[0] + s * 4, hip[1]], o.fl, 0);
    // cabeza
    const hg = c.createRadialGradient(hd[0] + 3 * s, hd[1] - 3, 2, hd[0], hd[1], 14); hg.addColorStop(0, pl.skin); hg.addColorStop(1, pl.skin2); c.fillStyle = hg; c.beginPath(); c.ellipse(hd[0], hd[1], 10.5, 12.5, 0, 0, TAU); c.fill();
    c.fillStyle = pl.hair; c.beginPath(); c.ellipse(hd[0] - s * 1.5, hd[1] - 6, 11.5, 8.5, 0, Math.PI, TAU); c.fill(); if (f.isP) { for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(hd[0] - s * (6 + i * 3), hd[1] - 8); c.lineTo(hd[0] - s * (18 + i * 5 + Math.sin(f.anim * .2 + i) * 3), hd[1] - 4 + i * 3); c.lineTo(hd[0] - s * (4 + i * 3), hd[1] - 4); c.fill(); } c.fillStyle = pl.band; c.fillRect(hd[0] - 11, hd[1] - 6, 22, 3.6); }
    c.strokeStyle = '#120a08'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(hd[0] + s * 1, hd[1] - 3); c.lineTo(hd[0] + s * 9, hd[1] - 1 + (f.st === 'hit' ? -2 : 1)); c.stroke();
    if (f.boss) { const v = G.lv % 4; c.fillStyle = v === 3 ? '#c8a030' : '#15101e';
      if (v === 0) for (const q of [-1, 1]) { c.fillStyle = '#c8a030'; c.beginPath(); c.moveTo(hd[0] + q * 9, hd[1] - 8); c.lineTo(hd[0] + q * 20, hd[1] - 30); c.lineTo(hd[0] + q * 4, hd[1] - 12); c.fill(); }
      if (v === 1) { c.beginPath(); c.ellipse(hd[0] - s * 3, hd[1] - 2, 14, 16, 0, 0, TAU); c.fill(); c.fillStyle = '#05030a'; c.beginPath(); c.ellipse(hd[0] + s * 3, hd[1], 8, 10, 0, 0, TAU); c.fill(); }
      if (v === 2) { c.beginPath(); c.ellipse(hd[0], hd[1] - 2, 12.5, 14, 0, Math.PI, TAU); c.fill(); c.fillRect(hd[0] - 12, hd[1] - 2, 24, 5); c.beginPath(); c.moveTo(hd[0] - s * 10, hd[1] - 12); c.lineTo(hd[0] - s * 4, hd[1] - 32); c.lineTo(hd[0] + s * 4, hd[1] - 12); c.fill(); }
      if (v === 3) for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(hd[0] + i * 8 - 4, hd[1] - 11); c.lineTo(hd[0] + i * 8, hd[1] - 26 + Math.abs(i) * 6); c.lineTo(hd[0] + i * 8 + 4, hd[1] - 11); c.fill(); } glow(hd[0] + s * 6, hd[1] - 1, 8, '#ff4030', .9); c.fillStyle = '#ffd0b0'; c.fillRect(hd[0] + s * 4, hd[1] - 2, 5, 2.2); }
    else { c.fillStyle = '#fff'; c.fillRect(hd[0] + s * 5, hd[1] - 2.5, 4, 2.5); c.fillStyle = '#1b130e'; c.fillRect(hd[0] + s * 7, hd[1] - 2.5, 2, 2.5); c.strokeStyle = '#7a3a2a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(hd[0] + s * 3, hd[1] + 6); c.lineTo(hd[0] + s * 8, hd[1] + (f.st === 'hit' ? 8 : 5.6)); c.stroke(); }
    arm([sh[0] + s * 3, sh[1] - 6], o.fa, 0);
    c.restore();
  }
  function glow(x, y, r, col, a) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a == null ? 1 : a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
  function shadowOf(f) { const a = 1 - clamp((GY - f.y) / 160, 0, .7); c.fillStyle = `rgba(0,0,0,${.45 * a})`; c.beginPath(); c.ellipse(f.x, GY + 4, 34 * a, 7 * a, 0, 0, TAU); c.fill(); }

  // ---------- render ----------
  function bar(x, y, w, h, v, lag, col, rtl) {
    c.fillStyle = 'rgba(0,0,0,.65)'; c.fillRect(x - 3, y - 3, w + 6, h + 6); const wv = w * v / 100, wl = w * lag / 100;
    const d = (px, pw, fill) => { c.fillStyle = fill; rtl ? c.fillRect(x + w - pw, y, pw, h) : c.fillRect(px, y, pw, h); };
    d(x, wl, '#e8c030'); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); d(x, wv, g);
    c.fillStyle = 'rgba(255,255,255,.28)'; rtl ? c.fillRect(x + w - wv, y, wv, h * .35) : c.fillRect(x, y, wv, h * .35); c.strokeStyle = '#d8d0e8'; c.lineWidth = 1.5; c.strokeRect(x - 3, y - 3, w + 6, h + 6);
  }
  function text(t, x, y, sz, col, al) { c.font = `700 ${sz}px Rajdhani, Impact, sans-serif`; c.textAlign = al || 'center'; c.lineWidth = sz / 7; c.strokeStyle = '#000'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
  function render() {
    const p = G.p, b = G.b; c.setTransform(SC, 0, 0, SC, 0, 0);
    const mid = (p.x + b.x) / 2, z = clamp(1.28 - Math.abs(p.x - b.x) / 850, 1, 1.18) + (G.ph === 'ko' ? .08 : 0), ox = clamp(W / 2 - mid * z, W - W * z, 0), oy = -(GY - 120) * (z - 1);
    c.save(); const sx = G.shake > .4 ? rnd(-G.shake, G.shake) : 0, sy = G.shake > .4 ? rnd(-G.shake, G.shake) : 0; c.translate(ox + sx, oy + sy); c.scale(z, z);
    c.drawImage(G.bg, 0, 0, W, H);
    // rayos de luz y niebla
    c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x0 = 420 + i * 60 + Math.sin(G.t * .01 + i) * 20; c.fillStyle = 'rgba(255,210,150,.05)'; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + 40, 0); c.lineTo(x0 - 220 + i * 40, GY); c.lineTo(x0 - 300 + i * 40, GY); c.fill(); } c.restore();
    for (const q of [[40, 120], [W - 40, 120]]) glow(q[0], q[1], 90 + Math.sin(G.t * .3 + q[0]) * 8, 'rgba(255,150,60,1)', .55);
    for (const e of G.em) { c.fillStyle = 'rgba(255,190,110,.7)'; c.fillRect(e.x, e.y, e.s, e.s); }
    // reflejo + sombra
    c.save(); c.beginPath(); c.rect(0, GY, W, H); c.clip(); c.translate(0, GY * 2 + 8); c.scale(1, -1); c.globalAlpha = .16; drawFighter(p); drawFighter(b); c.restore();
    shadowOf(p); shadowOf(b);
    for (const g of G.gh) { c.globalAlpha = g.l / 9 * .26; drawFighter(g.f); } c.globalAlpha = 1;
    drawFighter(b); drawFighter(p);
    for (const f of [p, b]) { const m = f.mv; if (!m || !m.dmg || f.t < m.a[0] - 1 || f.t > m.a[1] + 2) continue; const yy = m.an === 'sw' ? 20 : m.an === 'k' ? 65 : m.an === 'up' ? 95 : 85, up = m.an === 'up';
      c.save(); c.translate(f.x + f.face * 14, f.y - yy); c.scale(f.face, 1); c.lineCap = 'round'; c.strokeStyle = f.isP ? '#dff0ff' : G.acc; c.globalAlpha = .75; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, m.r * .8, up ? -1.9 : -.7, up ? -.6 : .7); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, m.r * .8 - 2, up ? -1.8 : -.6, up ? -.7 : .6); c.stroke(); c.restore(); }
    for (const s of G.shots) { glow(s.x, s.y + 20, s.big ? 120 : 56, s.col, .9); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(s.x, s.y + 20, s.big ? 44 : 14, s.big ? 20 : 9, 0, 0, TAU); c.fill(); for (let i = 1; i < 7; i++) { c.fillStyle = s.col; c.globalAlpha = .5 - i * .07; c.beginPath(); c.ellipse(s.x - s.vx * i * 2.4, s.y + 20, (s.big ? 40 : 12) - i, (s.big ? 18 : 8) - i * .7, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; }
    for (const f of G.fx) { if (f.k === 'p') { c.fillStyle = f.col; c.globalAlpha = clamp(f.life / 14, 0, 1); c.fillRect(f.x, f.y, f.s, f.s); c.globalAlpha = 1; } else { c.strokeStyle = f.col; c.globalAlpha = f.life / 14; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.stroke(); c.globalAlpha = 1; } }
    c.restore();
    // bloom barato (reduce y vuelve a dibujar con 'screen')
    hc.drawImage(cv, 0, 0, W / 2, H / 2); c.setTransform(1, 0, 0, 1, 0, 0); c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = .3; c.imageSmoothingQuality = 'high'; c.drawImage(half, 0, 0, W * SC, H * SC); c.restore(); c.setTransform(SC, 0, 0, SC, 0, 0);
    // etalonaje de color + viñeta + grano
    const v = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,.62)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,150,60,.05)'; c.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * .05})`; c.fillRect(Math.random() * W, Math.random() * H, 1.3, 1.3); }
    if (G.flash > .02) { c.fillStyle = `rgba(255,255,255,${G.flash * .55})`; c.fillRect(0, 0, W, H); }
    // HUD estilo KOF
    bar(48, 26, 300, 18, p.hp, p.lag, ['#6ff06a', '#2a9a2a'], false); bar(452, 26, 300, 18, b.hp, b.lag, ['#ff6a50', '#b0201a'], true);
    text('HÉROE', 48, 66, 20, '#fff', 'left'); text(G.name, 752, 66, 20, '#fff', 'right');
    c.fillStyle = 'rgba(0,0,0,.7)'; c.beginPath(); c.moveTo(366, 18); c.lineTo(434, 18); c.lineTo(424, 58); c.lineTo(376, 58); c.fill(); c.strokeStyle = '#d8d0e8'; c.stroke(); text(String(Math.max(0, Math.ceil(G.timer / 60))), 400, 50, 32, '#ffe27a');
    for (let i = 0; i < 2; i++) { c.fillStyle = i < p.wins ? '#ffd24a' : '#3a3548'; c.beginPath(); c.arc(60 + i * 20, 78, 6, 0, TAU); c.fill(); c.fillStyle = i < b.wins ? '#ffd24a' : '#3a3548'; c.beginPath(); c.arc(740 - i * 20, 78, 6, 0, TAU); c.fill(); }
    const pg = (f, x, rtl) => { c.fillStyle = 'rgba(0,0,0,.65)'; c.fillRect(x, 92, 220, 10); const full = f.pw >= 100, g = c.createLinearGradient(x, 0, x + 220, 0); g.addColorStop(0, '#6a2ad8'); g.addColorStop(1, full ? '#ffd24a' : '#c070ff'); c.fillStyle = g; const w = 220 * f.pw / 100; rtl ? c.fillRect(x + 220 - w, 92, w, 10) : c.fillRect(x, 92, w, 10); c.fillStyle = '#fff6'; [.2, .4, .6, .8].forEach(q => c.fillRect(x + 220 * q, 92, 1, 10)); if (full && Math.floor(G.t / 8) % 2) text('¡SÚPER LISTO!', x + 110, 108, 13, '#ffd24a'); };
    pg(p, 48, false); pg(b, 532, true);
    if (G.comboT > 0 && G.combo > 1) text(G.combo + ' GOLPES', G.comboWho ? 110 : 690, 150, 30 + Math.min(10, G.combo * 2), '#ffd24a');
    // banners cinematográficos
    let bn = '', sub = '';
    if (G.ph === 'intro') { if (G.pt < 70) bn = 'ROUND ' + G.round; else if (G.pt < 130) bn = '¡PELEA!'; }
    if (G.ph === 'ko') { bn = G.rw ? '¡K.O.!' : 'K.O.'; sub = G.rw ? '' : 'Te derrotaron'; }
    if (G.ph === 'end') { bn = G.p.wins >= 2 ? '¡VICTORIA!' : 'DERROTA'; sub = G.p.wins >= 2 ? G.name + ' ha caído' : 'Inténtalo de nuevo'; }
    if (bn) { const k = clamp((G.ph === 'intro' ? G.pt % 70 : G.pt) / 10, 0, 1); c.fillStyle = 'rgba(0,0,0,' + .5 * k + ')'; c.fillRect(0, 170, W, 120); c.save(); c.translate(W / 2, 250); c.scale(1 + (1 - k) * .6, 1 + (1 - k) * .6); c.globalAlpha = k; text(bn, 0, 0, 72, G.ph === 'ko' ? '#ff4a3a' : '#ffe27a'); c.restore(); if (sub) text(sub, W / 2, 278, 20, '#fff'); c.globalAlpha = 1; }
    if (G.ph === 'intro' && G.round === 1 && G.pt < 150) text('Puño ✊  Patada 🦵  Poder ✨  (Puño+Puño+Puño = combo)', W / 2, H - 46, 14, '#cfc8e8');
  }
  let last = performance.now(), acc = 0;
  (function loop(n) { requestAnimationFrame(loop); if (!G) { last = n; return; } acc += Math.min(100, n - last) * G.slow; last = n; while (acc >= 16.667) { update(); if (!G) return; acc -= 16.667; } render(); })(performance.now());
  function drawHero(x2, x, y, o) {
    const sv = c; c = x2; const f = { x: 0, y: 0, face: 1, st: o.jump ? 'jump' : o.walk ? 'walk' : 'idle', anim: o.t, pal: PAL.hero, isP: 1, blk: false, mv: o.cast ? { an: 'cast', cast: 14, d: 30 } : null, t: o.cast ? 14 : 0 };
    x2.save(); x2.translate(x, y); x2.scale(.44, .44); drawFighter(f); x2.restore(); c = sv;
  }
  window.MDMFight = { drawHero, start, get active() { return !!G; } };
})();
