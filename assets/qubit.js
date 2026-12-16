(() => {
  const canvas = document.querySelector(".qubit");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;

  const tau = 2 * Math.PI;
  const { sin, cos, sqrt, exp } = Math;
  const clamp = v => Math.max(-1, Math.min(1, v));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const home = { x: .63, y: -.57 };
  const state = { ...home };
  let target = home, frame, lastTime;
  let width, height, radius, sky, globe;

  // Use the sphere radius as the unit of length. Cache the still layers.
  function layer(paint) {
    const buffer = document.createElement("canvas");
    buffer.width = canvas.width;
    buffer.height = canvas.height;
    const g = buffer.getContext("2d");
    g.setTransform(ctx.getTransform());
    paint(g);
    return buffer;
  }

  function glow(g, x, y, size, opacity) {
    const gradient = g.createRadialGradient(x, y, 0, x, y, size);
    gradient.addColorStop(0, "rgba(255,255,255," + opacity + ")");
    gradient.addColorStop(.3, "rgba(255,255,255," + opacity * .24 + ")");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gradient;
    g.fillRect(x - size, y - size, 2 * size, 2 * size);
  }

  function line(g, x, y, u, v, opacity, weight = 1) {
    g.strokeStyle = "rgba(255,255,255," + opacity + ")";
    g.lineWidth = weight / radius;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.stroke();
  }

  function background(g) {
    const w = width / radius, h = height / radius;
    g.fillStyle = "#080808";
    g.fillRect(-w / 2, -h / 2, w, h);
    glow(g, 0, 0, 2.4, .19);
    let seed = 79;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < width * height / 95; ++i) {
      const x = (random() - .5) * w, y = (random() - .5) * h;
      const r = (.28 + random() ** 6 * 1.23) / radius;
      g.fillStyle = "rgba(255,255,255," + (.08 + random() ** 4 * .7) + ")";
      g.fillRect(x, y, r, r);
      if (i % 87 === 0) glow(g, x, y, .05, .35);
    }
  }

  // The ribbons are cross sections through two twisted sheets.
  function waves() {
    const half = width / (2 * radius);
    const phase = (state.x - home.x) * .95;
    const lift = (state.y - home.y) * .35;
    ctx.globalCompositeOperation = "lighter";
    for (const side of [-1, 1]) {
      const strands = side === 1 ? 44 : 24;
      for (let j = 0; j <= strands; ++j) {
        const t = j / strands - .5;
        ctx.lineWidth = (j % 11 === 0 ? .95 : .58) / radius;
        ctx.strokeStyle = "rgba(255,255,255," + (side === 1 ? .44 : .17) + ")";
        ctx.beginPath();
        for (let i = 0; i <= 240; ++i) {
          const u = i / 120 - 1;
          const a = u * 7.5 + phase + side * .5;
          const swell = .74 + .14 * cos(5 * u + lift) + .08 * u;
          const y = swell * (.84 * sin(a + 1.45 * t) * side +
            .72 * t * cos(4 * u - phase) + .28 * sin(12 * u + 2 * t + lift)) +
            lift * cos(4 * u) - .25 * u;
          ctx.lineTo(u * half, y);
        }
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }

  function label(g, text, x, y) {
    g.font = (Math.max(13, radius * .156) / radius) + 'px "Latin Modern Math", serif';
    g.textBaseline = "middle";
    g.fillStyle = "white";
    g.strokeStyle = "#101010";
    g.lineWidth = 3 / radius;
    g.lineJoin = "round";
    g.strokeText(text, x, y);
    g.fillText(text, x, y);
  }

  // Orthographic projection with the north pole tilted toward the viewer.
  const tilt = .31;
  function sphere(g) {
    const shadow = g.createRadialGradient(0, 0, .94, 0, 0, 1.53);
    shadow.addColorStop(0, "rgba(8,8,8,.98)");
    shadow.addColorStop(.45, "rgba(8,8,8,.73)");
    shadow.addColorStop(1, "rgba(8,8,8,0)");
    g.fillStyle = shadow;
    g.fillRect(-1.53, -1.53, 3.06, 3.06);
    const surface = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    surface.addColorStop(0, "#101010");
    surface.addColorStop(.74, "#151515");
    surface.addColorStop(.95, "#262626");
    surface.addColorStop(1, "#696969");
    g.fillStyle = surface;
    g.beginPath();
    g.arc(0, 0, 1, 0, tau);
    g.fill();
    g.strokeStyle = "#ddd";
    g.lineWidth = .95 / radius;
    g.stroke();
    g.save();
    g.clip();
    glow(g, .59, -.91, .74, .67);
    glow(g, -.75, .69, .64, .38);
    // Fine points follow parallels and become denser near the limb.
    g.fillStyle = "#fff";
    for (let i = 1; i < 96; i++) {
      const lat = Math.PI * (i / 96 - .5);
      const count = Math.round(190 * cos(lat));
      for (let j = 0; j < count; j++) {
        const lon = tau * j / count;
        const x = cos(lat) * sin(lon);
        const z = cos(lat) * cos(lon);
        const depth = z * cos(tilt) + sin(lat) * sin(tilt);
        if (depth < 0) continue;
        const y = -sin(lat) * cos(tilt) + z * sin(tilt);
        g.globalAlpha = .23 + .65 * (1 - depth);
        g.fillRect(x, y, .0105, .0105);
      }
    }
    g.restore();

    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 8 + .18;
      g.beginPath();
      for (let j = 0; j <= 160; j++) {
        const t = tau * j / 160;
        g.lineTo(cos(t) * cos(angle), sin(t) * cos(tilt) + cos(t) * sin(angle) * sin(tilt));
      }
      g.strokeStyle = "rgba(255,255,255,.23)";
      g.lineWidth = .6 / radius;
      g.stroke();
    }
    for (let i = -4; i <= 4; ++i) {
      const lat = i * Math.PI / 10;
      g.beginPath();
      g.ellipse(0, -sin(lat) * cos(tilt), cos(lat), cos(lat) * sin(tilt), 0, 0, tau);
      g.strokeStyle = i ? "rgba(255,255,255,.25)" : "#bbb";
      g.lineWidth = (i ? .58 : 1) / radius;
      g.stroke();
    }
    for (const a of [.42, .42 + Math.PI / 2]) {
      const x = cos(a) * 1.28, y = sin(a) * sin(tilt) * 1.28;
      line(g, 0, 0, x, y, .85);
      g.setLineDash([.04, .04]);
      line(g, 0, 0, -x, -y, .6);
      g.setLineDash([]);
    }
    line(g, 0, -1.22, 0, 1.22, .9);
    label(g, "|0⟩", .075, -1.16);
    label(g, "|1⟩", .075, 1.16);
  }

  function vector() {
    const { x, y } = state;
    const depth = sqrt(Math.max(0, 1 - x*x - y*y));
    const z = depth * cos(tilt) + y * sin(tilt);
    ctx.setLineDash([.036, .032]);
    line(ctx, x, y, x, z * sin(tilt), .75);
    line(ctx, x, z * sin(tilt), 0, 0, .75);
    ctx.setLineDash([]);
    glow(ctx, x, y, .42, .66);
    glow(ctx, x, y, .14, .98);
    line(ctx, 0, 0, x, y, 1, 2);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(y, x));
    const tip = Math.min(1, Math.hypot(x, y) / .22);
    ctx.scale(tip, tip);
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-.15, .046);
    ctx.lineTo(-.15, -.046);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, .027, 0, tau);
    ctx.moveTo(x + .032, y);
    ctx.arc(x, y, .032, 0, tau);
    ctx.fillStyle = "#fff";
    ctx.fill();
    label(ctx, "|ψ⟩", x + (x < 0 ? -.37 : .13), y + (y < 0 ? -.045 : .045));
  }

  function draw() {
    ctx.drawImage(sky, -width/(2*radius), -height/(2*radius), width/radius, height/radius);
    waves();
    ctx.drawImage(globe, -width/(2*radius), -height/(2*radius), width/radius, height/radius);
    vector();
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    radius = height * .36;
    const scale = Math.min(2.5, Math.max(2, devicePixelRatio));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(radius * scale, 0, 0, radius * scale, canvas.width / 2, canvas.height / 2);
    sky = layer(background);
    globe = layer(sphere);
    draw();
  }

  function animate(now) {
    const step = reduced.matches ? 1 : 1 - exp(-Math.max(1, now - lastTime) / 95);
    lastTime = now;
    state.x += step * (target.x - state.x);
    state.y += step * (target.y - state.y);
    if (Math.hypot(state.x - target.x, state.y - target.y) < .001) {
      Object.assign(state, target);
      frame = null;
    } else {
      frame = requestAnimationFrame(animate);
    }
    draw();
  }

  function steer(x, y) {
    const scale = Math.max(1, Math.hypot(x, y) / .975);
    target = { x: x / scale, y: y / scale };
    if (!frame) {
      lastTime = performance.now() - 16;
      frame = requestAnimationFrame(animate);
    }
  }
  function point(event) {
    const box = canvas.getBoundingClientRect();
    steer(clamp(2 * (event.clientX - box.left) / width - 1) * 1.3,
          clamp(2 * (event.clientY - box.top) / height - 1) * 1.2);
  }
  const reset = () => steer(home.x, home.y);
  canvas.addEventListener("pointermove", point);
  canvas.addEventListener("pointerdown", point);
  canvas.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") reset(); });
  canvas.addEventListener("pointercancel", reset);
  canvas.addEventListener("blur", reset);
  canvas.addEventListener("keydown", e => {
    if (e.key === "Escape") return reset();
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!delta) return;
    e.preventDefault();
    steer(target.x + delta[0] * .09, target.y + delta[1] * .09);
  });
  new ResizeObserver(resize).observe(canvas);
  document.fonts.load('16px "Latin Modern Math"').then(resize, resize);
})();
