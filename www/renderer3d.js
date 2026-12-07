/* Mundo de Misión — Renderer WebGL 3D Cinematográfico + Batalla de Jefes estilo King of Fighters.
   Renderiza escenarios 3D realistas con iluminación dramática, sombras de contacto, materiales metálicos,
   personajes articulados y cámara dinámica 2.5D para los duelos finales. */
(() => {
  const old = document.getElementById('game');
  const host = old && old.parentElement;
  if (!old || !host) return;
  const canvas = document.createElement('canvas');
  canvas.id = 'game3d';
  canvas.setAttribute('aria-label', 'Mundo de Misión en 3D Cinematográfico');
  canvas.style.cssText = 'display:block;width:100%;height:100%;aspect-ratio:16/10;touch-action:none;background:#091322';
  old.style.display = 'none';
  host.insertBefore(canvas, old.nextSibling);

  let gl;
  try {
    gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) ||
         canvas.getContext('experimental-webgl');
  } catch (_) { gl = null; }
  if (!gl) { canvas.remove(); old.style.display = 'block'; return; }

  const vs = `
    attribute vec3 p;
    attribute vec3 n;
    uniform mat4 mvp;
    uniform mat4 model;
    varying vec3 N;
    varying vec3 P;
    varying vec3 V;
    void main() {
      vec4 w = model * vec4(p, 1.0);
      P = w.xyz;
      N = normalize(mat3(model) * n);
      V = normalize(-w.xyz);
      gl_Position = mvp * vec4(p, 1.0);
    }
  `;

  // Shader PBR cinematográfico: iluminación key + rim light dramático, especular metálico, relieve procedural y niebla atmosférica
  const fs = `
    precision mediump float;
    uniform vec3 color;
    uniform vec3 fog;
    uniform float fogAmount;
    uniform float uTime;
    uniform float uMetal;
    uniform float uEmissive;
    varying vec3 N;
    varying vec3 P;
    varying vec3 V;

    float hash3(vec3 p) {
      p = fract(p * 0.3183099 + 0.1);
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float noise3(vec3 x) {
      vec3 i = floor(x), f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
        mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y),
        f.z
      );
    }

    void main() {
      vec3 nn = normalize(N);
      vec3 vv = normalize(V);

      // Luz principal cálida cinematográfica + luz secundaria fría de relleno + luz de contorno (Rim)
      vec3 L1 = normalize(vec3(-0.45, 0.85, 0.78));
      vec3 L2 = normalize(vec3(0.65, 0.35, -0.55));
      float dif1 = max(dot(nn, L1), 0.0);
      float dif2 = max(dot(nn, L2), 0.0) * 0.35;

      vec3 H1 = normalize(L1 + vv);
      float shininess = mix(24.0, 72.0, uMetal);
      float spec = pow(max(dot(nn, H1), 0.0), shininess) * mix(0.22, 0.85, uMetal);

      float hemi = 0.28 + 0.26 * max(nn.y, 0.0);
      float grain = noise3(P * vec3(22.0, 26.0, 20.0));
      float macro = noise3(P * 2.8 + vec3(uTime * 0.015, 0.0, 0.0));
      float tex = mix(0.86, 1.12, grain) * mix(0.93, 1.07, macro);

      // Rim light estilo cine / arcade moderno
      float fresnel = pow(1.0 - max(dot(nn, vv), 0.0), 3.2);
      vec3 rimCol = mix(vec3(0.55, 0.78, 1.0), vec3(1.0, 0.55, 0.25), uMetal) * fresnel * 0.38;

      vec3 base = color * tex;
      vec3 lit = base * (hemi + dif1 * 0.98 + dif2) + vec3(spec) * mix(vec3(1.0), base, uMetal * 0.6) + rimCol;
      lit += color * uEmissive;

      // Tone mapping cinematográfico ACES aproximado
      lit = (lit * (2.51 * lit + 0.03)) / (lit * (2.43 * lit + 0.59) + 0.14);

      float f = clamp(length(P) * fogAmount, 0.0, 0.68);
      gl_FragColor = vec4(mix(lit, fog, f), 1.0);
    }
  `;

  function shader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    canvas.remove();
    old.style.display = 'block';
    return;
  }
  gl.useProgram(prog);

  const loc = {
    p: gl.getAttribLocation(prog, 'p'),
    n: gl.getAttribLocation(prog, 'n'),
    mvp: gl.getUniformLocation(prog, 'mvp'),
    model: gl.getUniformLocation(prog, 'model'),
    color: gl.getUniformLocation(prog, 'color'),
    fog: gl.getUniformLocation(prog, 'fog'),
    fogAmount: gl.getUniformLocation(prog, 'fogAmount'),
    time: gl.getUniformLocation(prog, 'uTime'),
    metal: gl.getUniformLocation(prog, 'uMetal'),
    emissive: gl.getUniformLocation(prog, 'uEmissive')
  };

  function mesh(data) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return { b, count: data.length / 6 };
  }

  function tri(a, b, c, arr) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    [a, b, c].forEach(v => arr.push(...v, nx, ny, nz));
  }

  function cubeData() {
    let a = [];
    const f = [
      [[0,0,1], [[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]],
      [[0,0,-1], [[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]],
      [[1,0,0], [[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]]],
      [[-1,0,0], [[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]]],
      [[0,1,0], [[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]]],
      [[0,-1,0], [[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]]
    ];
    f.forEach(q => { let v = q[1]; tri(v[0], v[1], v[2], a); tri(v[0], v[2], v[3], a); });
    return a;
  }

  function sphereData() {
    let a = [], lat = 20, lon = 28;
    for (let y = 0; y < lat; y++) for (let x = 0; x < lon; x++) {
      const pt = (u, v) => {
        let th = u * Math.PI * 2, ph = v * Math.PI;
        return [Math.sin(ph) * Math.cos(th) * .5, Math.cos(ph) * .5, Math.sin(ph) * Math.sin(th) * .5];
      };
      let p0 = pt(x / lon, y / lat), p1 = pt((x + 1) / lon, y / lat), p2 = pt((x + 1) / lon, (y + 1) / lat), p3 = pt(x / lon, (y + 1) / lat);
      tri(p0, p1, p2, a); tri(p0, p2, p3, a);
    }
    return a;
  }

  function coneData() {
    let a = [], k = 28;
    for (let i = 0; i < k; i++) {
      let t = i / k * Math.PI * 2, u = (i + 1) / k * Math.PI * 2;
      tri([0, .5, 0], [Math.cos(t) * .5, -.5, Math.sin(t) * .5], [Math.cos(u) * .5, -.5, Math.sin(u) * .5], a);
      tri([0, -.5, 0], [Math.cos(u) * .5, -.5, Math.sin(u) * .5], [Math.cos(t) * .5, -.5, Math.sin(t) * .5], a);
    }
    return a;
  }

  function cylinderData() {
    let a = [], k = 24;
    for (let i = 0; i < k; i++) {
      let t = i / k * Math.PI * 2, u = (i + 1) / k * Math.PI * 2;
      let p = [Math.cos(t) * .5, -.5, Math.sin(t) * .5], q = [Math.cos(u) * .5, -.5, Math.sin(u) * .5];
      let r = [Math.cos(u) * .5, .5, Math.sin(u) * .5], s = [Math.cos(t) * .5, .5, Math.sin(t) * .5];
      tri(p, q, r, a); tri(p, r, s, a);
      tri([0, -.5, 0], q, p, a); tri([0, .5, 0], s, r, a);
    }
    return a;
  }

  const meshes = {
    cube: mesh(cubeData()),
    sphere: mesh(sphereData()),
    cone: mesh(coneData()),
    cylinder: mesh(cylinderData())
  };

  const I = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  function mul(a, b) {
    let o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  function model(x, y, z, sx, sy, sz, ry = 0) {
    let c = Math.cos(ry), s = Math.sin(ry);
    return [c * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, c * sz, 0, x, y, z, 1];
  }
  function perspective(fov, asp, n, f) {
    let t = 1 / Math.tan(fov / 2);
    return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { let l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  function look(eye, at) {
    let z = norm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]);
    let x = norm(cross([0, 1, 0], z));
    let y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
  }
  const hex = h => {
    let n = parseInt((h || '#6b8f61').replace('#', '').slice(0, 6), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };

  let VP = I(), W = 800, H = 500, frameTime = 0, smoothCamX = 4, smoothCamZ = 8.4;

  function draw(kind, x, y, z, sx, sy, sz, color, ry = 0, metal = 0.08, emissive = 0.0) {
    let m = model(x, y, z, sx, sy, sz, ry);
    gl.uniformMatrix4fv(loc.model, false, new Float32Array(m));
    gl.uniformMatrix4fv(loc.mvp, false, new Float32Array(mul(VP, m)));
    gl.uniform3fv(loc.color, hex(color));
    gl.uniform1f(loc.metal, metal);
    gl.uniform1f(loc.emissive, emissive);
    const q = meshes[kind] || meshes.cube;
    gl.bindBuffer(gl.ARRAY_BUFFER, q.b);
    gl.enableVertexAttribArray(loc.p);
    gl.vertexAttribPointer(loc.p, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(loc.n);
    gl.vertexAttribPointer(loc.n, 3, gl.FLOAT, false, 24, 12);
    gl.drawArrays(gl.TRIANGLES, 0, q.count);
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    const d = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * d));
    const h = Math.max(1, Math.round(r.height * d || r.width / 1.6 * d));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    W = canvas.width;
    H = canvas.height;
    gl.viewport(0, 0, W, H);
  }

  function tree(x, h, color, variant = 0) {
    const sway = Math.sin(frameTime * .8 + x * 1.7) * .035;
    draw('cylinder', x, .38, -.72, .16, h * .82, .16, '#4a3121', sway * .25, 0.05);
    if (variant % 2 === 0) {
      draw('cone', x + sway, .82 + h * .32, -.72, h * .85, h * .95, h * .85, color, sway, 0.04);
      draw('cone', x + sway * 1.4, .82 + h * .62, -.72, h * .64, h * .74, h * .64, color, sway * 1.4, 0.04);
      draw('cone', x + sway * 1.8, .82 + h * .83, -.72, h * .40, h * .54, h * .40, '#5a9952', sway * 1.8, 0.04);
    } else {
      draw('sphere', x + sway, .9 + h * .25, -.72, h * .92, h * .76, h * .82, color, 0, 0.04);
      draw('sphere', x - .24 + sway, 1.0 + h * .2, -.72, h * .52, h * .55, h * .52, '#3d7d44', 0, 0.04);
      draw('sphere', x + .22 + sway, 1.0 + h * .2, -.72, h * .52, h * .55, h * .52, '#5ba34b', 0, 0.04);
    }
  }

  // Héroe 3D articulado con postura de combate KOF, puños dinámicos y aura de poder
  function character(p, t, kof) {
    const x = (p.x + p.w / 2) / 100;
    const y = (380 - p.y - p.h / 2) / 100 + .36;
    const dir = p.face < 0 ? -1 : 1;
    const isKof = Boolean(kof);
    const atkT = isKof ? kof.heroAtkT : 0;
    const atkType = isKof ? kof.heroAtkType : '';
    const moveSp = Math.abs(p.vx || 0);
    const run = moveSp > 0.3 ? Math.sin((t || 0) * .28) : (isKof ? Math.sin((t || 0) * .16) * 0.25 : 0);

    // Sombra de contacto realista
    draw('sphere', x, 0.235, .48, .42, .03, .30, '#070b12', 0, 0);

    // Aura de poder KOF cuando carga especial o ejecuta súper
    if (isKof && (kof.heroPwr >= 50 || atkType === 'super' || atkType === 'wave')) {
      const pulse = 1 + Math.sin(frameTime * 14) * 0.12;
      const auraCol = (kof.heroPwr >= 100 || atkType === 'super') ? '#38bdf8' : '#facc15';
      draw('cone', x, y - .05, .46, .58 * pulse, .95 * pulse, .52 * pulse, auraCol, frameTime * 4, 0.2, 0.65);
    }

    // Capa heroica dinámica
    const capeSway = Math.sin(frameTime * 5) * 0.08 + (atkT > 0 ? -dir * 0.18 : 0);
    draw('cube', x - dir * .20, y - .01, .30, .22, .42, .16, '#8f1622', capeSway, 0.15);

    // Torso con armadura ligera realista
    draw('cube', x, y + .01, .48, .32, .42, .24, '#1d4ed8', run * .06, 0.35);
    draw('cube', x, y + .05, .605, .24, .22, .04, '#f59e0b', 0, 0.85, 0.1);
    draw('cube', x, y - .19, .49, .33, .08, .25, '#1e293b', 0, 0.6);

    // Piernas articuladas y botas blindadas
    const kickExt = (isKof && atkType === 'heavy' && atkT > 6) ? dir * 0.26 : 0;
    draw('cylinder', x - .09 + run * .06, y - .31, .50, .11, .30, .11, '#1e3a8a', run * .30, 0.2);
    draw('cylinder', x + .09 - run * .06 + kickExt * 0.5, y - .30 + Math.abs(kickExt) * 0.35, .50, .11, .30, .11, '#1e3a8a', -run * .30 - kickExt * 2.2, 0.2);
    draw('cube', x - .10 + run * .07, y - .46, .54, .18, .10, .28, '#334155', 0, 0.65);
    draw('cube', x + .10 - run * .07 + kickExt, y - .45 + Math.abs(kickExt) * 0.65, .54, .18, .10, .28, '#dc2626', 0, 0.65);

    // Brazos y puños estilo King of Fighters
    const punchReach = (isKof && atkT > 4 && (atkType === 'punch' || atkType === 'upper' || atkType === 'wave' || atkType === 'super')) ? dir * 0.34 : 0;
    // Brazo trasero en guardia
    draw('cube', x - dir * .21, y + .04, .36, .12, .28, .13, '#1d4ed8', -dir * 0.35, 0.3);
    draw('sphere', x - dir * .16, y + .12, .56, .12, .12, .12, '#dc2626', 0, 0.5);

    // Brazo delantero (lanza puño o bola de energía)
    draw('cube', x + dir * .22 + punchReach * 0.5, y + .03, .56, .13 + Math.abs(punchReach) * 0.8, .26, .13, '#2563eb', -dir * .28, 0.3);
    draw('sphere', x + dir * .24 + punchReach, y + .04, .58, .14, .13, .14, '#ef4444', 0, 0.55, punchReach !== 0 ? 0.35 : 0);

    // Destello de impacto en el puño
    if (punchReach !== 0) {
      draw('sphere', x + dir * .34 + punchReach, y + .04, .58, .22, .22, .22, '#fde047', 0, 0.1, 0.9);
    }

    // Cabeza realista, cinta roja de luchador y cabello esculpido
    draw('sphere', x, y + .30, .54, .25, .28, .24, '#e5b38a', 0, 0.05);
    draw('sphere', x, y + .44, .50, .28, .15, .26, '#1c1917', 0, 0.15);
    draw('cube', x, y + .36, .55, .26, .045, .25, '#dc2626', 0, 0.2);
    // Cinta flotante atrás
    draw('cube', x - dir * .18, y + .33 + Math.sin(frameTime * 8) * .02, .48, .18, .035, .04, '#dc2626', -dir * 0.3, 0.2);
    // Ojos determinados
    draw('sphere', x + dir * .07, y + .30, .75, .038, .035, .025, '#ffffff', 0, 0, 0.2);
    draw('sphere', x + dir * .08, y + .30, .775, .020, .022, .012, '#0f172a');
  }

  // Jefe Final 3D imponente con armadura oscura, hombreras metálicas, corona de guerra y ataques KOF
  function drawBoss3D(b, kof) {
    const x = (b.x + b.w / 2) / 100;
    const y = (380 - b.y - b.h / 2) / 100 + .12;
    const dir = b.dir < 0 ? -1 : 1;
    const isHit = b.flash > 0;
    const isAtk = kof && kof.bossAtkT > 0;
    const punchReach = (isAtk && kof.bossAtkType === 'melee') ? dir * 0.36 : 0;

    // Sombra de contacto
    draw('sphere', x, 0.235, .15, .68, .04, .48, '#05070c', 0, 0);

    // Aura oscura / fuego cuando está en duelo KOF
    if (kof) {
      const pulse = 1 + Math.sin(frameTime * 12) * 0.1;
      draw('cone', x, y + .05, .12, .85 * pulse, 1.35 * pulse, .75 * pulse, '#dc2626', -frameTime * 3.5, 0.2, 0.55);
    }

    const armorMain = isHit ? '#ffffff' : '#1e1b2e';
    const armorTrim = isHit ? '#fde047' : '#d97706';

    // Piernas pesadas blindadas
    const walk = b.awake ? Math.sin(frameTime * 7) * 0.08 : 0;
    draw('cylinder', x - .16 + walk, y - .30, .14, .18, .42, .18, '#0f172a', walk, 0.75);
    draw('cylinder', x + .16 - walk, y - .30, .14, .18, .42, .18, '#0f172a', -walk, 0.75);

    // Torso colosal con placas metálicas
    draw('cube', x, y + .06, .14, .56, .56, .38, armorMain, 0, 0.8);
    draw('cube', x, y + .12, .34, .34, .30, .06, armorTrim, 0, 0.9, 0.15);

    // Hombreras con púas
    draw('sphere', x - .34, y + .28, .14, .26, .24, .26, '#312e81', 0, 0.85);
    draw('sphere', x + .34, y + .28, .14, .26, .24, .26, '#312e81', 0, 0.85);
    draw('cone', x - .38, y + .44, .14, .12, .26, .12, '#e2e8f0', 0.25, 0.95);
    draw('cone', x + .38, y + .44, .14, .12, .26, .12, '#e2e8f0', -0.25, 0.95);

    // Brazos y garras de combate
    draw('cube', x - dir * .36, y + .05, .10, .18, .38, .18, armorMain, 0, 0.75);
    draw('cube', x + dir * .36 + punchReach * 0.6, y + .08, .24, .20 + Math.abs(punchReach) * 0.7, .38, .20, armorMain, 0, 0.75);
    draw('sphere', x + dir * .38 + punchReach, y + .04, .28, .20, .20, .20, '#b91c1c', 0, 0.6, isAtk ? 0.5 : 0.1);

    // Cabeza, yelmo y corona imperial
    draw('sphere', x, y + .46, .18, .34, .34, .32, '#27272a', 0, 0.75);
    draw('cylinder', x, y + .64, .18, .30, .14, .30, armorTrim, 0, 0.95, 0.2);
    draw('cone', x - .10, y + .74, .18, .08, .16, .08, '#fbbf24', 0, 0.95, 0.3);
    draw('cone', x, y + .78, .18, .09, .20, .09, '#fbbf24', 0, 0.95, 0.3);
    draw('cone', x + .10, y + .74, .18, .08, .16, .08, '#fbbf24', 0, 0.95, 0.3);

    // Ojos brillantes intimidantes
    const eyeGlow = b.awake ? 0.95 : 0.15;
    draw('sphere', x + dir * .09 - .05, y + .47, .34, .055, .04, .03, '#ef4444', 0, 0.1, eyeGlow);
    draw('sphere', x + dir * .09 + .07, y + .47, .34, .055, .04, .03, '#ef4444', 0, 0.1, eyeGlow);
  }

  function render(s) {
    if (!s) return;
    frameTime = (s.tick || 0) * .035;
    resize();
    gl.uniform1f(loc.time, frameTime);

    // Cámara cinematográfica: seguimiento suave en exploración y encuadre dinámico 2.5D en duelo KOF
    let targetCamX = ((s.camX || 0) + 400) / 100;
    let targetCamZ = 8.6;
    let targetCamY = 3.45;
    let lookY = 2.25;

    if (s.kof && s.boss && s.boss.alive && s.player) {
      const hx = (s.player.x + s.player.w / 2) / 100;
      const bx = (s.boss.x + s.boss.w / 2) / 100;
      const spread = Math.abs(hx - bx);
      targetCamX = (hx + bx) * 0.5;
      targetCamZ = Math.min(9.2, Math.max(6.4, 5.4 + spread * 0.72));
      targetCamY = 2.65;
      lookY = 1.65;
    }

    smoothCamX += (targetCamX - smoothCamX) * 0.16;
    smoothCamZ += (targetCamZ - smoothCamZ) * 0.14;

    const eye = [smoothCamX, targetCamY, smoothCamZ];
    const at = [smoothCamX, lookY, 0];
    VP = mul(perspective(40 * Math.PI / 180, W / H, .1, 120), look(eye, at));

    const sky = s.sky || ['#132a46', '#3d7ea6', '#d8e6f2'];
    gl.clearColor(...hex(sky[1]), 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform3fv(loc.fog, hex(sky[1]));
    gl.uniform1f(loc.fogAmount, .0085);

    const cx = smoothCamX * 100;

    // Sol / Luna cinematográfico + halo atmosférico
    draw('sphere', smoothCamX + 2.6, 4.65, -6.2, .75, .75, .18, (s.sun || sky[2] || '#fff0c0'), 0, 0, 0.8);

    // Cordilleras multicapa con profundidad realista
    for (let i = -2; i < 10; i++) {
      let x = (Math.floor(cx / 300) * 300 + i * 300) / 100;
      let h = 1.9 + ((i * 37 + (s.mission || 0) * 13) % 7 + 7) % 7 * .25;
      draw('cone', x, h * .42, -5.2, 3.6, h * 1.75, 1.4, sky[0], 0, 0.05);
      draw('cone', x + .65, h * .34, -4.4, 2.5, h * 1.35, 1.1, sky[1], 0, 0.05);
    }

    // Nubes volumétricas
    for (let i = -1; i < 7; i++) {
      let x = (Math.floor(cx / 420) * 420 + i * 420 + 120) / 100;
      let y = 3.85 + Math.sin(i * 2.1) * .22;
      draw('sphere', x, y, -3.8, .85, .22, .26, '#f8fafc', 0, 0, 0.12);
      draw('sphere', x + .42, y + .06, -3.8, .62, .26, .24, '#f1f5f9', 0, 0, 0.12);
    }

    // Suelo 3D texturizado y plataformas con borde metálico/rocoso
    (s.ground || []).forEach(g => {
      let x = (g.x + g.w / 2) / 100, w = g.w / 100;
      draw('cube', x, -.04, 0, w, .48, 1.85, s.groundColor || '#47553b', 0, 0.08);
      draw('cube', x, .208, .01, w, .055, 1.88, s.trim || '#6c8549', 0, 0.12);
    });

    (s.platforms || []).forEach(p => {
      draw('cube', (p[0] + p[2] / 2) / 100, (380 - p[1]) / 100, 0, p[2] / 100, .25, 1.15, s.platformColor || '#6b5b45', 0, 0.15);
      draw('cube', (p[0] + p[2] / 2) / 100, (380 - p[1] + 12) / 100, .02, p[2] / 100, .048, 1.18, s.trim || '#cbd5e1', 0, 0.45);
    });

    // Cajas misteriosas con brillo metálico dorado
    (s.blocks || []).forEach(b => {
      let c = b.used ? '#475569' : b.kind === 'heart' ? '#e11d48' : b.kind === 'power' ? '#0284c7' : '#eab308';
      draw('cube', (b.x + b.w / 2) / 100, (380 - b.y - b.h / 2) / 100, .12, .36, .36, .36, c, 0, 0.75, b.used ? 0 : 0.15);
    });

    // Pinchos de acero pulido
    (s.spikes || []).forEach(a => {
      for (let x = a[0]; x < a[1]; x += 22)
        draw('cone', (x + 10) / 100, .17, .1, .22, .44, .35, '#e2e8f0', Math.PI, 0.92);
    });

    // Decoración 3D ambiental
    (s.scenery || []).forEach(o => {
      let x = o.x / 100;
      if (x < smoothCamX - 9 || x > smoothCamX + 9) return;
      let h = Math.max(.7, Math.min(2.3, (o.h || 80) / 85)), k = o.k || o.type || 'bush', col = (s.decor || '#2d6a4f');
      if (k === 'tri' || k === 'pine' || k === 'cap') {
        tree(x, h, col, k === 'cap' ? 1 : 0);
      } else if (k === 'rock') {
        draw('sphere', x, .24, -.55, .46, .32, .44, '#64748b', .2, 0.25);
      } else if (k === 'arm') {
        draw('cylinder', x, .52, -.65, .10, 1.05, .10, '#5c4033', 0, 0.1);
        draw('sphere', x, .95, -.65, .28, .24, .28, col, 0, 0.05);
      } else {
        draw('sphere', x, .22, -.52, .28, .18, .28, col, 0, 0.05);
      }
    });

    // Monedas doradas giratorias y orbes de energía
    (s.coins || []).forEach(c => {
      if (!c.got) {
        let y = (380 - c.y) / 100;
        draw('cylinder', c.x / 100, y, .30, .14, .035, .14, '#fbbf24', frameTime * 2.5, 0.95, 0.25);
      }
    });

    (s.orbs || []).forEach(o => {
      let x = o.x / 100, y = (380 - o.y) / 100;
      draw('sphere', x, y, .25, .20, .20, .20, '#38bdf8', 0, 0.3, 0.75);
    });

    // Enemigos 3D con diseño profesional (armaduras, cascos y garras)
    (s.enemies || []).forEach(e => {
      if (!e.alive) return;
      let x = (e.x + e.w / 2) / 100, y = (380 - e.y - e.h / 2) / 100 + .22;
      draw('sphere', x, 0.235, .1, .34, .025, .26, '#070b12', 0, 0);
      if (e.type === 'bat') {
        const flap = Math.sin(frameTime * 14) * 0.45;
        draw('sphere', x, y, .1, .22, .20, .20, '#3b0764', 0, 0.4);
        draw('cone', x - .22, y + .04, .08, .28, .10, .14, '#7e22ce', -Math.PI / 2 + flap, 0.3);
        draw('cone', x + .22, y + .04, .08, .28, .10, .14, '#7e22ce', Math.PI / 2 - flap, 0.3);
        draw('sphere', x - .04, y + .03, .20, .03, .03, .02, '#f43f5e', 0, 0, 0.9);
        draw('sphere', x + .04, y + .03, .20, .03, .03, .02, '#f43f5e', 0, 0, 0.9);
      } else if (e.type === 'guard') {
        draw('cylinder', x, y + .02, .12, .28, .42, .24, '#334155', 0, 0.85);
        draw('sphere', x, y + .28, .14, .22, .22, .22, '#94a3b8', 0, 0.92);
        draw('cube', x + (e.dir || 1) * .16, y + .04, .24, .08, .32, .24, '#b91c1c', 0, 0.75);
        draw('sphere', x + (e.dir || 1) * .08, y + .28, .26, .05, .03, .03, '#f97316', 0, 0, 0.9);
      } else {
        draw('sphere', x, y, .1, .30, .28, .26, '#3f6212', 0, 0.35);
        draw('cone', x, y + .18, .1, .22, .18, .22, '#64748b', 0, 0.85);
        draw('sphere', x - .07, y + .08, .24, .04, .04, .03, '#facc15', 0, 0, 0.85);
        draw('sphere', x + .07, y + .08, .24, .04, .04, .03, '#facc15', 0, 0, 0.85);
      }
    });

    // Jefe Final 3D
    if (s.boss && s.boss.alive) {
      drawBoss3D(s.boss, s.kof);
    }

    // Héroe 3D
    if (s.player) {
      character(s.player, s.tick || 0, s.kof);
    }

    // Proyectiles estándar y ondas de energía KOF
    (s.bolts || []).forEach(b => {
      let x = b.x / 100, y = (380 - b.y) / 100;
      let c = b.k === 'fire' ? '#f97316' : b.k === 'ice' ? '#38bdf8' : '#fde047';
      draw('sphere', x, y, .5, .14, .11, .14, c, 0, 0.2, 0.9);
    });

    if (s.kof && s.kof.waves) {
      s.kof.waves.forEach(w => {
        let x = (w.x + w.w / 2) / 100, y = (380 - w.y - w.h / 2) / 100;
        let col = w.owner === 'hero' ? (w.super ? '#38bdf8' : '#facc15') : '#ef4444';
        let sc = w.super ? 0.36 : 0.22;
        draw('sphere', x, y, .45, sc * 1.4, sc, sc, col, frameTime * 10, 0.2, 0.95);
        draw('sphere', x, y, .45, sc * 0.8, sc * 0.6, sc * 0.6, '#ffffff', 0, 0, 1.0);
      });
    }

    if (s.liquid) {
      draw('cube', smoothCamX - 1, -.48, -.8, 14, .12, 1.2, s.liquid, 0, 0.6, 0.25);
    }
  }

  window.MDM3DRender = render;
  window.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    canvas.remove();
    old.style.display = 'block';
  }, { once: true });
})();
