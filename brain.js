// Cerebro 3D del inicio, en vista lateral: nube densa de puntos con surcos, cerebelo y tronco,
// neuronas que se encienden y pulsos que viajan por las conexiones. Canvas 2D, sin librerías.
// Sigue al puntero con --px/--py en :root (los pone app.js). Quieto si la persona pidió reducir movimiento.
// ponytail: forma procedural (elipsoides + pliegues con senos); para anatomía exacta, un modelo .glb con three.js.
(() => {
  const canvas = document.getElementById('brain');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const root = document.documentElement.style;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const sphere = () => { // dirección al azar, uniforme
    const u = rnd(-1, 1), t = rnd(0, 2 * Math.PI), s = Math.sqrt(1 - u * u);
    return [s * Math.cos(t), u, s * Math.sin(t)];
  };

  // Pliegues: suma de ondas en direcciones al azar. Donde |f| es casi 0 queda un surco (sin puntos).
  const waves = Array.from({ length: 6 }, () => [...sphere(), rnd(8, 12), rnd(0, 6)]);
  const fold = (x, y, z) => waves.reduce((f, [a, b, c, k, p]) => f + Math.sin((a * x + b * y + c * z) * k + p), 0) / 2.4;

  // Colores: 0 azul (arriba), 1 violeta, 2 magenta (abajo, chispas), 3 cian (conexiones)
  const COLORS = ['110,160,255', '150,120,255', '205,110,255', '94,231,255'];
  const pts = []; // [x, y, z, color, brillo]

  // x: lateral, y: arriba, z: frente (+) / nuca (−)
  function hemisphere(ux, uy, uz) {
    const side = ux < 0 ? -1 : 1;
    let x = side * (0.035 + Math.abs(ux) * 0.5);
    let y = uy * (0.6 + 0.07 * uz);
    let z = uz * 0.8;
    if (uz < 0) y *= 1 + 0.18 * uz;                          // nuca más baja
    if (y < -0.05 && z > -0.25 && z < 0.5) y -= 0.13 * Math.abs(ux); // lóbulo temporal
    return [x, y + 0.06, z];
  }
  while (pts.length < 9500) { // corteza
    const [ux, uy, uz] = sphere();
    const [x, y, z] = hemisphere(ux, uy, uz);
    const f = fold(x, y, z);
    if (Math.abs(f) < 0.3) continue; // surco
    const r = 1 + 0.03 * Math.tanh(f);
    const c = Math.abs(f) < 0.42 ? 3 : y > 0 ? 0 : 1; // borde del surco en cian
    pts.push([x * r, y * r, z * r, c, c === 3 ? 1 : Math.min(1, Math.abs(f))]);
  }
  for (let i = 0; i < 1800; i++) { // volumen interior (lo hace ver lleno)
    const [ux, uy, uz] = sphere(), k = Math.cbrt(Math.random()) * 0.88;
    const [x, y, z] = hemisphere(ux * k, uy * k, uz * k);
    pts.push([x, y, z, 1, 0.12]);
  }
  for (let n = 0; n < 1300;) { // cerebelo con láminas
    const [ux, uy, uz] = sphere();
    const y = -0.3 + uy * 0.14;
    if (Math.abs(Math.sin(y * 70 + uz * 4)) < 0.35) continue;
    pts.push([ux * 0.34, y, -0.42 + uz * 0.2, 2, 0.8]); n++;
  }
  for (let i = 0; i < 260; i++) { // tronco
    const [ux, , uz] = sphere(), y = rnd(-0.78, -0.25);
    pts.push([ux * (0.085 - y * 0.03), y, -0.18 + y * 0.25 + uz * 0.08, 2, 0.6]);
  }
  pts.sort((a, b) => a[3] - b[3]); // agrupar por color: se cambia fillStyle 4 veces por cuadro

  // Red: nodos en la corteza unidos a sus 2 vecinos más cercanos
  const nodes = [];
  for (let i = 0; i < pts.length; i += 15) if (pts[i][4] > 0.3) nodes.push(i);
  const links = [];
  for (const a of nodes) {
    const pa = pts[a];
    nodes.map((b) => [b, (pa[0] - pts[b][0]) ** 2 + (pa[1] - pts[b][1]) ** 2 + (pa[2] - pts[b][2]) ** 2])
      .filter(([, d]) => d > 0 && d < 0.03).sort((p, q) => p[1] - q[1]).slice(0, 2)
      .forEach(([b]) => links.push([a, b, Math.random(), rnd(0.00025, 0.0006)]));
  }
  const firing = nodes.filter(() => Math.random() < 0.12).map((i) => [i, Math.random() * 10, rnd(0.6, 1.4)]);

  // Destello pre-renderizado (resplandor suave en vez de bordes duros)
  const glow = document.createElement('canvas');
  glow.width = glow.height = 64;
  const g = glow.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(225,170,255,0.75)');
  grad.addColorStop(0.5, 'rgba(150,110,255,0.18)');
  grad.addColorStop(1, 'rgba(120,90,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);

  let w = 0, h = 0, dpr = 1;
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
  }

  const proj = new Float32Array(pts.length * 3);
  let rotY = Math.PI / 2, rotX = 0.05;
  function draw(t) {
    const px = +root.getPropertyValue('--px') || 0;
    const py = +root.getPropertyValue('--py') || 0;
    // Vista lateral que se balancea (no gira completo: de frente parecería una esfera)
    const sway = still ? 0 : Math.sin(t * 0.00022) * 0.55;
    rotY += (Math.PI / 2 + sway + px * 0.8 - rotY) * 0.06;
    rotX += (0.05 + py * 0.4 - rotX) * 0.06;
    const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
    const s = Math.min(w * 0.5, h * 0.66), ox = w / 2, oy = h * 0.44;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    // Halo detrás del cerebro
    const halo = ctx.createRadialGradient(ox, oy, 0, ox, oy, s * 1.05);
    halo.addColorStop(0, 'rgba(110,80,255,0.22)');
    halo.addColorStop(1, 'rgba(110,80,255,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < pts.length; i++) {
      const [x, y, z] = pts[i];
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      const y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      const k = 2.8 / (2.8 + z2);
      proj[i * 3] = ox + x1 * s * k; proj[i * 3 + 1] = oy - y1 * s * k; proj[i * 3 + 2] = z2;
    }

    // Conexiones y pulsos que viajan por ellas
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = `rgb(${COLORS[3]})`;
    ctx.globalAlpha = 0.13;
    ctx.beginPath();
    for (const [a, b] of links) { ctx.moveTo(proj[a * 3], proj[a * 3 + 1]); ctx.lineTo(proj[b * 3], proj[b * 3 + 1]); }
    ctx.stroke();
    if (!still) {
      for (const [a, b, phase, speed] of links) {
        const p = (t * speed + phase) % 1;
        if (p > 0.35) continue; // solo una parte de los enlaces lleva pulso a la vez
        const q = p / 0.35;
        const X = proj[a * 3] + (proj[b * 3] - proj[a * 3]) * q, Y = proj[a * 3 + 1] + (proj[b * 3 + 1] - proj[a * 3 + 1]) * q;
        ctx.globalAlpha = Math.sin(q * Math.PI) * 0.8;
        ctx.drawImage(glow, X - 5, Y - 5, 10, 10);
      }
    }

    // Puntos: más brillantes adelante y en las crestas de los pliegues
    let color = -1;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p[3] !== color) { color = p[3]; ctx.fillStyle = `rgb(${COLORS[color]})`; }
      const depth = (1 - proj[i * 3 + 2]) / 2;
      ctx.globalAlpha = (0.03 + depth ** 1.6 * 0.95) * (0.4 + p[4] * 0.6);
      const r = 0.7 + depth * 1.2;
      ctx.fillRect(proj[i * 3] - r / 2, proj[i * 3 + 1] - r / 2, r, r);
    }

    // Neuronas que se encienden
    for (const [i, phase, speed] of firing) {
      const f = still ? 0.3 : Math.max(0, Math.sin(t * 0.0015 * speed + phase)) ** 8;
      if (f < 0.02) continue;
      const depth = (1 - proj[i * 3 + 2]) / 2, size = 8 + f * 22 * (0.5 + depth);
      ctx.globalAlpha = f * (0.4 + depth * 0.6);
      ctx.drawImage(glow, proj[i * 3] - size / 2, proj[i * 3 + 1] - size / 2, size, size);
    }
  }

  let raf = 0;
  const loop = (t) => { draw(t); raf = requestAnimationFrame(loop); };
  new ResizeObserver(() => { resize(); if (still) draw(0); }).observe(canvas);
  if (!still) {
    // Solo anima mientras se ve (ahorra batería al bajar por la página)
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(loop);
    }).observe(canvas);
  }
})();
