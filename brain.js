// Cerebro 3D del inicio: nube de puntos con forma de cerebro, girando, en un <canvas> 2D.
// Sin librerías: se proyecta en perspectiva a mano. Sigue al puntero con --px/--py (los pone app.js).
// ponytail: forma procedural (elipsoides + surcos con senos); si se quiere anatomía real, cargar un modelo con three.js.
(() => {
  const canvas = document.getElementById('brain');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const hero = document.getElementById('hero');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Forma: dos hemisferios con surcos + cerebelo + tronco ──
  const pts = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  function sphere() { // dirección al azar uniforme
    const u = rnd(-1, 1), t = rnd(0, 2 * Math.PI), s = Math.sqrt(1 - u * u);
    return [s * Math.cos(t), u, s * Math.sin(t)];
  }
  for (let i = 0; i < 2600; i++) {
    const [ux, uy, uz] = sphere();
    const side = ux < 0 ? -1 : 1;
    const gyri = 1 + 0.06 * Math.sin(11 * ux + 3) * Math.sin(9 * uy + 1) * Math.sin(13 * uz);
    let x = side * (0.05 + Math.abs(ux) * 0.5) * gyri;
    let y = (uy * 0.5 + 0.08 * uz) * gyri; // frente más alta que la nuca
    const z = uz * 0.95 * gyri;
    if (y < -0.2) y = -0.2 + (y + 0.2) * 0.45; // base aplanada
    if (y < -0.1 && z > -0.1 && z < 0.45) y -= 0.12 * Math.abs(ux); // lóbulo temporal
    pts.push([x, y, z, side < 0 ? 0 : 1]);
  }
  for (let i = 0; i < 420; i++) { // cerebelo
    const [ux, uy, uz] = sphere();
    pts.push([ux * 0.42, -0.36 + uy * 0.18, -0.62 + uz * 0.26, 2]);
  }
  for (let i = 0; i < 120; i++) { // tronco
    const [ux, , uz] = sphere();
    pts.push([ux * 0.09, rnd(-0.75, -0.3), -0.25 + uz * 0.09, 2]);
  }

  // Conexiones cortas entre algunos puntos (las "sinapsis" que se encienden)
  const links = [];
  for (let i = 0; i < pts.length && links.length < 260; i += 7) {
    for (let j = i + 1; j < pts.length; j += 11) {
      const a = pts[i], b = pts[j];
      if ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 < 0.008) { links.push([i, j, Math.random() * 6]); break; }
    }
  }

  const COLORS = ['94,231,255', '167,139,255', '120,190,255']; // --hl, --violet, mezcla
  let w = 0, h = 0, dpr = 1;
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
  }

  const proj = new Float32Array(pts.length * 3);
  let rotY = 0.6, rotX = -0.25;
  function draw(t) {
    const px = +hero.style.getPropertyValue('--px') || 0;
    const py = +hero.style.getPropertyValue('--py') || 0;
    rotY += ((still ? 0.6 : t * 0.00018) + px * 0.9 - rotY) * 0.08;
    rotX += (-0.25 + py * 0.5 - rotX) * 0.08;
    const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
    const s = Math.min(w, h) * 0.5, ox = w / 2, oy = h / 2;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < pts.length; i++) {
      const [x, y, z] = pts[i];
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      const y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      const k = 2.6 / (2.6 + z2); // perspectiva
      proj[i * 3] = ox + x1 * s * k; proj[i * 3 + 1] = oy - y1 * s * k; proj[i * 3 + 2] = z2;
    }

    ctx.lineWidth = 0.8;
    for (const [a, b, phase] of links) {
      const glow = Math.max(0, Math.sin(t * 0.0012 + phase * 3)) ** 6;
      ctx.strokeStyle = `rgba(94,231,255,${0.08 + glow * 0.7})`;
      ctx.beginPath();
      ctx.moveTo(proj[a * 3], proj[a * 3 + 1]);
      ctx.lineTo(proj[b * 3], proj[b * 3 + 1]);
      ctx.stroke();
    }

    for (let i = 0; i < pts.length; i++) {
      const depth = (1 - proj[i * 3 + 2]) / 2; // 0 atrás, 1 adelante
      ctx.fillStyle = `rgba(${COLORS[pts[i][3]]},${0.12 + depth * 0.75})`;
      const r = 0.6 + depth * 1.3;
      ctx.fillRect(proj[i * 3] - r / 2, proj[i * 3 + 1] - r / 2, r, r);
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
