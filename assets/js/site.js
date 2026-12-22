(() => {
  "use strict";

  /* ---------- Publication filter ---------- */
  const buttons = [...document.querySelectorAll(".filters button")];
  const papers = [...document.querySelectorAll(".pubs li")];
  buttons.forEach((button) => button.addEventListener("click", () => {
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    const tag = button.dataset.filter;
    papers.forEach((p) => { p.hidden = tag !== "all" && !p.dataset.tags.split(" ").includes(tag); });
  }));

  /* ---------- Text obfuscation demo ----------
     Metric differential privacy on a toy 3-D word map. For each word:
       1. take its position,
       2. add noise with density proportional to exp(-epsilon * |z|)
          (in 3-D: a uniform direction and a Gamma(3, 1/epsilon) length),
       3. output the vocabulary word nearest to the noisy point.
     Every run draws new noise, so changing epsilon changes the direction too:
     epsilon sets how long the noise is on average, never where it points.   */

  // [x, y, z]: x to the right, y down, z away from the viewer.
  const WORDS = {
    diabetes: [-2.8, -1.4, -1.0], asthma: [-3.6, -2.5, 0.6], migraine: [-1.9, -2.6, -2.2], insomnia: [-1.2, -1.7, 1.6],
    anaemia: [-3.7, -0.5, -2.4], hepatitis: [-1.7, -0.7, -2.5], arthritis: [-3.0, -0.2, 1.4], allergy: [-2.2, -2.4, 2.5],
    treatment: [-0.1, -1.1, -0.6], insulin: [-1.2, -0.1, -0.6], surgery: [0.7, -2.0, 0.8], therapy: [0.1, -2.7, -1.6],
    vaccine: [-0.2, 0.3, 1.2], dosage: [-0.4, 0.5, -2.3], recovery: [0.9, -2.7, 2.6],
    clinic: [1.5, -0.8, -1.2], hospital: [2.0, -1.7, 0.4], pharmacy: [0.9, 0.0, -2.6], laboratory: [2.3, -0.4, 1.9],
    school: [2.9, -2.5, -1.8], museum: [3.7, -1.3, -0.6], library: [3.6, -0.6, 2.5],
    Padua: [2.2, 1.4, -0.6], Venice: [3.3, 0.8, -2.0], Trieste: [3.7, 1.6, 0.8], Verona: [1.4, 0.9, 0.9],
    Bochum: [1.2, 2.3, 2.5], Barcelona: [2.6, 2.6, -2.4], Seoul: [0.6, 1.8, -1.4],
    weather: [-3.2, 2.3, 0.2], football: [-2.0, 2.6, -2.2], recipe: [-2.6, 1.1, -1.6], concert: [-1.2, 2.2, 1.0],
    train: [-0.2, 2.6, -0.4], holiday: [-1.1, 1.3, 2.6], garden: [-3.6, 0.9, 2.3]
  };
  const QUERY = ["diabetes", "treatment", "clinic", "Padua"];

  const svg = document.getElementById("map");
  const slider = document.getElementById("epsilon");
  const readout = document.getElementById("epsilon-value");
  const result = document.getElementById("obfuscated");
  if (!svg) return;

  const uniform = () => (crypto.getRandomValues(new Uint32Array(1))[0] + 1) / 4294967297;
  const drawNoise = (epsilon) => {
    const up = 2 * uniform() - 1, turn = 2 * Math.PI * uniform(); // uniform on the unit sphere
    const side = Math.sqrt(1 - up * up);
    const length = -Math.log(uniform() * uniform() * uniform()) / epsilon; // Gamma(3, 1/epsilon)
    return [side * Math.cos(turn), side * Math.sin(turn), up].map((v) => v * length);
  };

  const nearest = (p) => {
    let best = "", bestDistance = Infinity;
    for (const [word, q] of Object.entries(WORDS)) {
      const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      if (d < bestDistance) { best = word; bestDistance = d; }
    }
    return best;
  };

  // One run of the mechanism. `shown` is where each noisy point is drawn right now.
  let moves = QUERY.map((word) => ({ word, point: WORDS[word], output: word }));
  let shown = moves.map((m) => m.point);

  function run() {
    const epsilon = 10 ** Number(slider.value);
    moves = QUERY.map((word) => {
      const noise = drawNoise(epsilon);
      const point = WORDS[word].map((v, k) => v + noise[k]);
      return { word, point, output: nearest(point) };
    });
    result.replaceChildren(...moves.flatMap(({ word, output }) => {
      const span = document.createElement("span");
      span.textContent = output;
      if (word === output) span.className = "same";
      return [span, " "];
    }));
    const from = shown;
    animate("glide", 260, (t) => {
      shown = moves.map(({ point }, i) => point.map((v, k) => from[i][k] + (v - from[i][k]) * t));
    });
  }

  /* Animation: each named animation gets eased progress from 0 to 1. */
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const running = new Map();
  let frame = 0;
  function animate(name, duration, update) {
    running.set(name, { start: performance.now(), duration: still.matches ? 0 : duration, update });
    frame ||= requestAnimationFrame(tick);
  }
  function tick(now) {
    for (const [name, { start, duration, update }] of running) {
      const t = duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1;
      update(1 - (1 - t) ** 3);
      if (t === 1) running.delete(name);
    }
    draw();
    frame = running.size ? requestAnimationFrame(tick) : 0;
  }

  /* Camera */
  const CAMERA = 15, FLOOR = 3.3;
  let yaw = 0.5, pitch = 0.3, touched = false;
  let width = 0, height = 0, scale = 1;

  function project([x, y, z]) {
    const x1 = x * Math.cos(yaw) + z * Math.sin(yaw), z1 = z * Math.cos(yaw) - x * Math.sin(yaw);
    const depth = z1 * Math.cos(pitch) + y * Math.sin(pitch);
    const near = CAMERA / Math.max(3, CAMERA + depth); // bigger when closer
    return { x: width / 2 + x1 * scale * near, y: height * 0.43 + (y * Math.cos(pitch) - z1 * Math.sin(pitch)) * scale * near, depth, near };
  }

  const add = (name, attributes, text) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const key in attributes) el.setAttribute(key, attributes[key]);
    if (text) el.textContent = text;
    svg.append(el);
  };
  const line = (a, b, kind) => add("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: kind });

  function draw() {
    width = svg.clientWidth; height = svg.clientHeight;
    scale = Math.min(width / 10.5, height / 9.6);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.replaceChildren();

    for (let i = -4; i <= 4; i += 2) {
      line(project([i, FLOOR, -4]), project([i, FLOOR, 4]), "floor");
      line(project([-4, FLOOR, i]), project([4, FLOOR, i]), "floor");
    }

    const outputs = new Set(moves.map((m) => m.output));
    const words = Object.keys(WORDS).map((word) => ({
      word, ...project(WORDS[word]),
      kind: QUERY.includes(word) ? "from" : outputs.has(word) ? "to" : ""
    })).sort((a, b) => b.depth - a.depth);
    const fade = ({ depth }) => Math.min(1, Math.max(0.3, 0.7 - depth * 0.1)).toFixed(2);

    for (const p of words) if (!p.kind) add("circle", { cx: p.x, cy: p.y, r: 3.2 * p.near, class: "dot", opacity: fade(p) });
    moves.forEach(({ word, output }, i) => {
      const noisy = project(shown[i]);
      line(project(WORDS[word]), noisy, "noise");
      line(noisy, project(WORDS[output]), "noise snap");
      add("circle", { cx: noisy.x, cy: noisy.y, r: 3.8 * noisy.near, class: "noisy" });
    });
    for (const p of words) if (p.kind) add("circle", { cx: p.x, cy: p.y, r: 5.8 * p.near, class: p.kind });

    // Labels: the query and its replacements first, then the closest words that still fit.
    const taken = words.filter((p) => p.kind).map((p) => ({ x: p.x, y: p.y + 4, half: 7 }));
    const byImportance = [...words].reverse().sort((a, b) => Boolean(b.kind) - Boolean(a.kind));
    for (const p of byImportance) {
      if (!p.kind && width < 480) break;
      const half = p.word.length * 3.9 + 3, y = p.y + 19;
      const clash = taken.some((t) => Math.abs(t.x - p.x) < t.half + half && Math.abs(t.y - y) < 15);
      if (clash && !p.kind) continue;
      taken.push({ x: p.x, y, half });
      add("text", { x: p.x, y, class: p.kind, opacity: p.kind ? 1 : Math.max(0.65, fade(p)) }, p.word);
    }
    if (!touched) add("text", { x: width - 14, y: height - 12, class: "hint" }, "Drag to rotate");
  }

  function turn(dx, dy) {
    touched = true;
    running.delete("intro");
    yaw -= dx;
    pitch = Math.min(1.2, Math.max(-0.2, pitch + dy));
    frame ||= requestAnimationFrame(tick);
  }
  let last = null;
  svg.addEventListener("pointerdown", (e) => { last = [e.clientX, e.clientY]; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener("pointermove", (e) => {
    if (!last) return;
    turn((e.clientX - last[0]) * 0.008, (e.clientY - last[1]) * 0.008);
    last = [e.clientX, e.clientY];
  });
  for (const end of ["pointerup", "pointercancel"]) svg.addEventListener(end, () => { last = null; });
  svg.addEventListener("keydown", (e) => {
    const by = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
    if (by) { e.preventDefault(); turn(...by); }
  });

  // While dragging the slider, start a new run at most every PAUSE ms, and always one at the end.
  const PAUSE = 160;
  let timer = 0;
  slider.addEventListener("input", () => {
    const epsilon = (10 ** Number(slider.value)).toFixed(1);
    readout.textContent = epsilon;
    slider.setAttribute("aria-valuetext", epsilon);
    timer ||= setTimeout(() => { timer = 0; run(); }, PAUSE);
  });
  document.getElementById("resample").addEventListener("click", run);
  new ResizeObserver(draw).observe(svg);

  // A short opening turn shows that the map has depth.
  if (!still.matches) animate("intro", 3500, (t) => { yaw = -0.5 + t; });
  run();
})();
