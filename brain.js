// Cerebro 3D (inicio y resultados), en vista lateral: nube densa de puntos con pliegues sinuosos,
// cerebelo y tronco, neuronas que se encienden y pulsos suaves. Canvas 2D, sin librerías.
// Se dibuja en cada <canvas class="brain-canvas">. Sigue al puntero con --px/--py en :root (los pone app.js).
// Quieto si la persona pidió reducir movimiento.
// ponytail: forma procedural (elipsoides deformados + pliegues con ondas); para anatomía exacta, un modelo .glb con three.js.
(() => {
  const canvases = document.querySelectorAll('canvas.brain-canvas');
  if (!canvases.length) return;
  const root = document.documentElement.style;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const sphere = () => { // dirección al azar, uniforme
    const u = rnd(-1, 1), t = rnd(0, 2 * Math.PI), s = Math.sqrt(1 - u * u);
    return [s * Math.cos(t), u, s * Math.sin(t)];
  };
  const norm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

  // Pliegues sinuosos: ondas cuya fase se tuerce con otra onda (así los surcos serpentean como giros reales).
  const waves = Array.from({ length: 4 }, () => [sphere(), sphere(), rnd(9, 13), rnd(4, 7), rnd(0, 6)]);
  const fold = (x, y, z) => waves.reduce((f, [[a, b, c], [d, e, g], k, k2, p]) =>
    f + Math.sin((a * x + b * y + c * z) * k + 1.6 * Math.sin((d * x + e * y + g * z) * k2) + p), 0) / 2;

  // Colores de arriba a abajo (azul → violeta → magenta) y chispas rosadas
  const COLORS = ['120,150,255', '150,122,255', '188,112,250', '235,160,255'];
  const pts = []; // [x, y, z, color, brillo, nx, ny, nz]

  // x: lateral, y: arriba, z: frente (+) / nuca (−)
  function hemisphere(ux, uy, uz) {
    const side = ux < 0 ? -1 : 1;
    const lobes = 1 + 0.05 * Math.sin(3 * ux + 1) * Math.sin(2.5 * uz) + 0.035 * Math.sin(4 * uy + 2 * uz);
    const x = side * (0.03 + Math.abs(ux) * 0.5) * lobes;
    let y = uy * (0.6 + 0.07 * uz) * lobes;
    const z = uz * 0.8 * lobes;
    if (uz < 0) y *= 1 + 0.18 * uz;                                  // nuca más baja
    if (y < -0.05 && z > -0.25 && z < 0.5) y -= 0.13 * Math.abs(ux); // lóbulo temporal
    return [x, y + 0.06, z];
  }
  const colorFor = (y) => (y > 0.18 ? 0 : y > -0.12 ? 1 : 2);

  while (pts.length < 13000) { // corteza: los surcos son líneas finas sin puntos
    const [ux, uy, uz] = sphere();
    const [x, y, z] = hemisphere(ux, uy, uz);
    const f = fold(x, y, z);
    if (Math.abs(f) < 0.17) continue;
    const r = 1 + 0.025 * Math.tanh(f * 2);
    pts.push([x * r, y * r, z * r, Math.random() < 0.025 ? 3 : colorFor(y), Math.min(1, Math.abs(f) * 1.4), ...norm(ux, uy, uz)]);
  }
  for (let i = 0; i < 2200; i++) { // volumen interior (lo hace ver lleno); normal nula = brillo fijo
    const [ux, uy, uz] = sphere(), k = Math.cbrt(Math.random()) * 0.9;
    const [x, y, z] = hemisphere(ux * k, uy * k, uz * k);
    pts.push([x, y, z, 1, 0.1, 0, 0, 0]);
  }
  for (let n = 0; n < 1400;) { // cerebelo, metido bajo el lóbulo occipital, con láminas finas
    const [ux, uy, uz] = sphere();
    const y = -0.28 + uy * 0.15;
    if (Math.abs(Math.sin(y * 80 + uz * 5)) < 0.22) continue;
    pts.push([ux * 0.33, y, -0.44 + uz * 0.21, 2, 0.5, ux, uy, uz]); n++;
  }
  for (let i = 0; i < 280; i++) { // tronco
    const [ux, , uz] = sphere(), y = rnd(-0.78, -0.22);
    pts.push([ux * (0.085 - y * 0.03), y, -0.16 + y * 0.25 + uz * 0.08, 2, 0.4, ux, 0, uz]);
  }
  pts.sort((a, b) => a[3] - b[3]); // agrupar por color: se cambia fillStyle 4 veces por cuadro

  // Red: nodos en la corteza unidos a sus 2 vecinos más cercanos (casi invisible; lo que se ve son los pulsos)
  const nodes = [];
  for (let i = 0; i < pts.length; i += 17) if (pts[i][4] > 0.3 && (pts[i][5] || pts[i][6] || pts[i][7])) nodes.push(i);
  const links = [];
  for (const a of nodes) {
    const pa = pts[a];
    nodes.map((b) => [b, (pa[0] - pts[b][0]) ** 2 + (pa[1] - pts[b][1]) ** 2 + (pa[2] - pts[b][2]) ** 2])
      .filter(([, d]) => d > 0 && d < 0.03).sort((p, q) => p[1] - q[1]).slice(0, 2)
      .forEach(([b]) => links.push([a, b, Math.random(), rnd(0.00025, 0.0006)]));
  }
  const firing = nodes.filter(() => Math.random() < 0.18).map((i) => [i, Math.random() * 10, rnd(0.6, 1.4)]);

  // Destello pre-renderizado (resplandor suave)
  const glow = document.createElement('canvas');
  glow.width = glow.height = 64;
  const g = glow.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(225,170,255,0.7)');
  grad.addColorStop(0.5, 'rgba(150,110,255,0.15)');
  grad.addColorStop(1, 'rgba(120,90,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);

  canvases.forEach((canvas) => {
    const ctx = canvas.getContext('2d');
    const bloom = 'filter' in ctx; // sin filtros en canvas (Safari viejo) se ve igual, sin resplandor
    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
    };

    const proj = new Float32Array(pts.length * 4); // x, y, profundidad, cuánto mira a la cámara
    let rotY = Math.PI / 2, rotX = 0.05;
    function draw(t) {
      if (!w || !h) return;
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
      const halo = ctx.createRadialGradient(ox, oy, 0, ox, oy, s * 1.05);
      halo.addColorStop(0, 'rgba(110,80,255,0.2)');
      halo.addColorStop(1, 'rgba(110,80,255,0)');
      ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < pts.length; i++) {
        const [x, y, z, , , nx, ny, nz] = pts[i];
        const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
        const y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
        const k = 2.8 / (2.8 + z2), o = i * 4;
        proj[o] = ox + x1 * s * k; proj[o + 1] = oy - y1 * s * k; proj[o + 2] = z2;
        // De frente a la cámara brilla; en el contorno queda tenue y no parece un borde recortado
        const nz1 = -nx * sy + nz * cy;
        proj[o + 3] = nx || ny || nz ? Math.max(0, -(ny * sx + nz1 * cx)) : 0.6;
      }

      // Conexiones apenas visibles y pulsos que viajan por ellas
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = 'rgb(150,170,255)';
      ctx.globalAlpha = 0.045;
      ctx.beginPath();
      for (const [a, b] of links) { ctx.moveTo(proj[a * 4], proj[a * 4 + 1]); ctx.lineTo(proj[b * 4], proj[b * 4 + 1]); }
      ctx.stroke();
      if (!still) {
        for (const [a, b, phase, speed] of links) {
          const p = (t * speed + phase) % 1;
          if (p > 0.3) continue;
          const q = p / 0.3, A = a * 4, B = b * 4;
          const X = proj[A] + (proj[B] - proj[A]) * q, Y = proj[A + 1] + (proj[B + 1] - proj[A + 1]) * q;
          ctx.globalAlpha = Math.sin(q * Math.PI) * 0.55 * (0.3 + proj[A + 3]);
          ctx.drawImage(glow, X - 4, Y - 4, 8, 8);
        }
      }

      // Puntos: más brillantes adelante, de frente a la cámara y en las crestas de los pliegues
      let color = -1;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], o = i * 4;
        if (p[3] !== color) { color = p[3]; ctx.fillStyle = `rgb(${COLORS[color]})`; }
        const depth = (1 - proj[o + 2]) / 2;
        ctx.globalAlpha = Math.min(1, (0.05 + depth ** 1.4 * 1.3) * (0.35 + p[4] * 0.65) * (0.35 + 0.8 * proj[o + 3]));
        const r = 0.8 + depth * 1.2;
        ctx.fillRect(proj[o] - r / 2, proj[o + 1] - r / 2, r, r);
      }

      // Resplandor: una copia borrosa encima suaviza el conjunto, como luz real
      if (bloom) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.filter = `blur(${6 * dpr}px)`;
        ctx.globalAlpha = 0.4;
        ctx.drawImage(canvas, 0, 0);
        ctx.filter = 'none';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      // Neuronas que se encienden
      for (const [i, phase, speed] of firing) {
        const f = still ? 0.25 : Math.max(0, Math.sin(t * 0.0015 * speed + phase)) ** 8;
        if (f < 0.02) continue;
        const o = i * 4, depth = (1 - proj[o + 2]) / 2, size = 6 + f * 18 * (0.5 + depth);
        ctx.globalAlpha = f * (0.35 + depth * 0.65) * (0.4 + 0.6 * proj[o + 3]);
        ctx.drawImage(glow, proj[o] - size / 2, proj[o + 1] - size / 2, size, size);
      }
    }

    let raf = 0;
    const loop = (t) => { draw(t); raf = requestAnimationFrame(loop); };
    new ResizeObserver(() => { resize(); if (still) draw(0); }).observe(canvas);
    if (!still) {
      // Solo anima mientras se ve (ahorra batería; en resultados, solo con esa vista abierta)
      new IntersectionObserver(([e]) => {
        cancelAnimationFrame(raf);
        if (e.isIntersecting) raf = requestAnimationFrame(loop);
      }).observe(canvas);
    }
  });
})();
