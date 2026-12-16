// Общая заготовка для 3D-сцен: рендерер, свет-«студия», размер, пауза вне экрана.
// Three.js подключается через importmap в страницах (см. исходники/pages/index.html).
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export { THREE };

// слабое устройство: мало ядер/памяти или узкий экран — тогда рисуем легче (меньше точек, ниже разрешение)
export var LOW_POWER = (function () {
  var cores = navigator.hardwareConcurrency || 4;
  var mem = navigator.deviceMemory || 4;
  var small = window.matchMedia("(max-width: 700px)").matches;
  return cores <= 4 || mem <= 3 || (small && cores <= 6);
})();

// Каждый шаг подготовки сцены — отдельная задача браузера.
var stageSteps = [], stageStepPending = false;
function queueStageStep(fn) {
  stageSteps.push(fn);
  if (stageStepPending) return;
  stageStepPending = true;
  function next() {
    var step = stageSteps.shift();
    function done() {
      stageStepPending = false;
      if (stageSteps.length) schedule();
    }
    try { Promise.resolve(step()).then(done, done); } catch (e) { done(); }
  }
  function schedule() {
    stageStepPending = true;
    if (window.requestIdleCallback) window.requestIdleCallback(next, { timeout: 500 });
    else setTimeout(next, 0);
  }
  schedule();
}

export function createStage(canvas, opts) {
  opts = opts || {};
  var holder = canvas.parentElement;
  var renderer;

  var scene = new THREE.Scene();
  scene.environmentIntensity = opts.envIntensity || 1;

  var halfOrtho = Math.max(0, opts.orthoHeight || 0) / 2;  // К22.2: opt-in camera for non-distorted glass badges.
  var camera = halfOrtho ? new THREE.OrthographicCamera(-halfOrtho, halfOrtho, halfOrtho, -halfOrtho, 0.1, 100) : new THREE.PerspectiveCamera(opts.fov || 32, 1, 0.1, 100);
  camera.position.set(0, 0, opts.z || 14);

  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (renderer) renderer.setSize(w, h, false);
    if (halfOrtho) {camera.left = -halfOrtho * w / h; camera.right = -camera.left;}
    else camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (opts.onResize) opts.onResize(w, h, camera);
    if (opts.onDemand) wake();
  }
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);
  resize();

  // указатель: -1..1 относительно центра сцены
  // opts.followWindow — для маленькой сцены: -1 и 1 это края ОКНА, а не сцены, иначе взгляд «упирается» и перестаёт меняться
  var pointer = { x: 0, y: 0, down: false, at: -1e9 };
  window.addEventListener("pointermove", function (e) {
    var r = canvas.getBoundingClientRect();
    pointer.at = performance.now();
    if (opts.followWindow) {
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy;
      pointer.x = Math.max(-1, Math.min(1, dx / Math.max(180, dx < 0 ? cx : window.innerWidth - cx)));
      pointer.y = Math.max(-1, Math.min(1, dy / Math.max(140, dy < 0 ? cy : window.innerHeight - cy)));
      return;
    }
    pointer.x = Math.max(-1.5, Math.min(1.5, ((e.clientX - r.left) / r.width - 0.5) * 2));
    pointer.y = Math.max(-1.5, Math.min(1.5, ((e.clientY - r.top) / r.height - 0.5) * 2));
    if (opts.onDemand && !(opts.ignoreTouchPointer && e.pointerType === "touch") && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) wake();
  }, { passive: true });

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clock = new THREE.Clock();
  var tick = null, started = false, running = false, visible = false, lost = false, ready = false, firstFrame = null;

  // цикл крутится только когда сцена на экране, вкладка активна и контекст жив — экономит батарею
  var lastDraw = 0, interval = reduce ? 400 : (opts.frameInterval || 0);   // интервал между кадрами, мс (0 — каждый кадр экрана)
  function frame() {
    if (!ready || !visible || document.hidden || lost) { running = false; return; }
    if (interval) {                                // при «уменьшить анимацию» и в покое — редкая перерисовка, чтобы не тратить батарею
      var nowMs = performance.now();
      if (nowMs - lastDraw < interval - 4) { requestAnimationFrame(frame); return; }
      lastDraw = nowMs;
    }
    var dt = Math.min(clock.getDelta(), 0.05);
    try {
      var keepGoing = tick && tick(clock.elapsedTime, dt);
      renderer.render(scene, camera);
    } catch (e) { lost = true; running = false; holder.classList.remove("has-3d"); return; }
    if (!started) { started = true; holder.classList.add("has-3d"); }
    if (firstFrame) firstFrame();
    if (opts.onDemand && keepGoing === false) { running = false; return; }
    requestAnimationFrame(frame);
  }
  function wake() { if (ready && !running && tick && visible && !document.hidden && !lost) { running = true; clock.getDelta(); frame(); } }

  var stage = {
    THREE: THREE, scene: scene, camera: camera, pointer: pointer, reduce: reduce, low: LOW_POWER || opts.low === true,
    run: function (fn) { tick = fn; wake(); },
    limit: function (ms) { interval = reduce ? 400 : (ms || 0); },     // сцена в покое рисуется реже (например 42 мс ≈ 24 кадра/с)
    resize: resize, wake: wake
  };

  queueStageStep(function () {
    try {
      var config = { canvas: canvas, antialias: true, alpha: true };
      if (opts.powerPreference) config.powerPreference = opts.powerPreference;
      renderer = new THREE.WebGLRenderer(config);
      stage.renderer = renderer;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.dprCap || (LOW_POWER ? 1.5 : 1.75)));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = opts.exposure || 1.05;
      resize();
    } catch (e) { lost = true; }
  });
  queueStageStep(function () {
    if (lost) return;
    var pmrem;
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    } catch (e) { lost = true; }
    finally { if (pmrem) pmrem.dispose(); }
  });
  queueStageStep(function () {
    if (lost) return;
    if (typeof renderer.compileAsync === "function") return renderer.compileAsync(scene, camera);
  });
  queueStageStep(function () {
    if (lost) return;
    return new Promise(function (resolve) {
      var timer = setTimeout(finish, 1000);
      function finish() { clearTimeout(timer); firstFrame = null; resolve(); }
      firstFrame = finish;
      ready = true;
      wake();
    });
  });

  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; wake(); }).observe(canvas);
  document.addEventListener("visibilitychange", wake);

  // если браузер «потерял» видеокарту — показываем запасную картинку, при возврате продолжаем
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); lost = true; holder.classList.remove("has-3d"); started = false; });
  canvas.addEventListener("webglcontextrestored", function () { lost = false; wake(); });

  return stage;
}

// мягкая тень-«пятно» под предметами
export function blobShadow(radius, opacity) {
  var c = document.createElement("canvas");
  c.width = c.height = 128;
  var x = c.getContext("2d");
  var g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, "rgba(20,5,60," + (opacity || 0.5) + ")");
  g.addColorStop(1, "rgba(20,5,60,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  var tex = new THREE.CanvasTexture(c);
  var m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}

// мерцающие частицы
export function sparkles(count, spread, colors) {
  var geo = new THREE.BufferGeometry();
  var pos = new Float32Array(count * 3), col = new Float32Array(count * 3), seed = new Float32Array(count);
  var palette = (colors || [0x7ff9f4, 0xffffff, 0xef0081]).map(function (c) { return new THREE.Color(c); });
  for (var i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread.x;
    pos[i * 3 + 1] = (Math.random() - 0.5) * spread.y;
    pos[i * 3 + 2] = (Math.random() - 0.5) * spread.z;
    var c = palette[i % palette.length];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    seed[i] = Math.random() * 6.28;
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  var cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  var x = cv.getContext("2d");
  var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  var pts = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.16, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  pts.userData.seed = seed;
  pts.userData.base = pos.slice();
  return pts;
}

// Живой человечек-«пиксель»: коренастое тело-брусок, плоские цвета, мультяшное лицо (большие глаза
// с радужками и бликами, открытая улыбка с зубами и языком), ручки-выступы по бокам и две ножки-столбика.
// Всё лицо — на плоской передней грани, поэтому при повороте ничего не отходит.
// Сам дышит, покачивается, моргает (глаза сжимаются), иногда переступает ножками, водит глазами за мышкой;
// poke() — подпрыгивает и радуется (рот раскрывается шире); update(t, dt, {look, air, wave}) — каждый кадр.
// look: куда смотреть (-1..1, y вверх); air: 0..1 — насколько он в прыжке; wave: машет ручкой. Тело — ≈1 единица, ножки ниже на ≈0,3.
export function buddy(o) {
  o = o || {};
  var m = o.material || {};
  var root = new THREE.Group(), rig = new THREE.Group();
  root.add(rig);
  var col = new THREE.Color(m.color != null ? m.color : 0x8733fb);
  var bodyMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, metalness: 0, flatShading: true });
  if (m.emissive != null) { bodyMat.emissive = new THREE.Color(m.emissive); bodyMat.emissiveIntensity = (m.emissiveIntensity || 0.3) * 0.6; }
  var limbMat = bodyMat.clone(); limbMat.color = col.clone().multiplyScalar(0.82);
  var dark = new THREE.MeshStandardMaterial({ color: 0x150d2b, roughness: 0.4 });
  function box(w, h, d, mat, x, y, z) {
    var b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.12), mat);
    b.position.set(x || 0, y || 0, z || 0); return b;
  }

  // тело-брусок: шире, чем выше; чуть скошенные рёбра, чтобы ловить свет, но силуэт остаётся «пиксельным»
  var W = 1.06, H = 0.84, D = 0.74, FZ = D / 2;
  var body = box(W, H, D, bodyMat); rig.add(body);
  // верхняя «ступенька» — делает силуэт похожим на собранный из пикселей
  var cap = box(W * 0.62, 0.12, D * 0.82, bodyMat, 0, H / 2 + 0.05, 0); rig.add(cap);

  // мультяшное лицо (как в мультфильмах): большие белые глаза с карими радужками, зрачками и бликами,
  // открытая улыбка с зубами и языком. Всё лежит на плоской передней грани (координаты взяты из buddy-*.svg).
  var K = W / 92;                                            // 1 единица рисунка SVG → 3D
  function P(x, y) { return [(x - 60) * K, -(y - 49) * K]; }
  var white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 });
  var irisMat = new THREE.MeshBasicMaterial({ color: 0x7a4a22 });   // без отражений: при повороте не сереет
  var ringMat = new THREE.MeshBasicMaterial({ color: 0x3d2210 });
  var shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  var eyes = [-1, 1].map(function (side) {
    var c = P(side < 0 ? 44 : 76, 40);
    var g = new THREE.Group(); g.position.set(c[0], c[1], FZ); rig.add(g);
    var rx = 12 * K, ry = 14 * K;
    var rim = new THREE.Mesh(new THREE.CircleGeometry(1, 40), dark); rim.scale.set(rx + 1.6 * K, ry + 1.6 * K, 1); rim.position.z = 0.004; g.add(rim);
    var ball = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), white); ball.scale.set(rx, ry, 0.05); ball.position.z = 0.006; g.add(ball);
    var iris = new THREE.Group(); iris.position.set(K, -K, 0.06); g.add(iris);
    var ir = new THREE.Mesh(new THREE.CircleGeometry(9 * K, 32), ringMat); iris.add(ir);
    var ii = new THREE.Mesh(new THREE.CircleGeometry(8 * K, 32), irisMat); ii.position.z = 0.001; iris.add(ii);
    var pu = new THREE.Mesh(new THREE.CircleGeometry(4.6 * K, 28), dark); pu.position.set(0, -0.5 * K, 0.002); iris.add(pu);
    var h1 = new THREE.Mesh(new THREE.CircleGeometry(2.7 * K, 20), shine); h1.position.set(3 * K, 3.5 * K, 0.003); iris.add(h1);
    var h2 = new THREE.Mesh(new THREE.CircleGeometry(1.3 * K, 14), shine); h2.position.set(-2.6 * K, -3.5 * K, 0.003); iris.add(h2);
    return { g: g, iris: iris, side: side, x: c[0], y: c[1] };
  });
  // рот: открытая улыбка (тёмная форма с обводкой) + зубы + язык
  function shape(cmds) {
    var sh = new THREE.Shape(), q;
    cmds.forEach(function (c) {
      if (c[0] === "M") { q = P(c[1], c[2]); sh.moveTo(q[0], q[1]); }
      else if (c[0] === "L") { q = P(c[1], c[2]); sh.lineTo(q[0], q[1]); }
      else { var a = P(c[1], c[2]), b = P(c[3], c[4]); sh.quadraticCurveTo(a[0], a[1], b[0], b[1]); }
    });
    return new THREE.ShapeGeometry(sh, 16);
  }
  var mouth = new THREE.Group(); var m0 = P(60, 57); mouth.position.set(m0[0], m0[1], FZ); rig.add(mouth);
  function mpart(geo, mat, z) { var mm = new THREE.Mesh(geo, mat); mm.position.set(-m0[0], -m0[1], z); mouth.add(mm); return mm; }
  var lipGeo = shape([["M", 47, 57], ["Q", 60, 61, 73, 57], ["Q", 72, 75.5, 60, 75.5], ["Q", 48, 75.5, 47, 57]]);
  var lip = mpart(lipGeo, dark, 0.004); lip.scale.set(1.04, 1.06, 1);
  mpart(lipGeo, new THREE.MeshStandardMaterial({ color: 0x5a0f24, roughness: 0.5 }), 0.006);
  mpart(shape([["M", 48.6, 58.4], ["Q", 60, 62, 71.4, 58.4], ["L", 71, 61.6], ["Q", 60, 64.8, 49, 61.6]]), white, 0.008);
  mpart(shape([["M", 53.5, 72.6], ["Q", 60, 66.5, 66.5, 72.6], ["Q", 63.8, 75, 60, 75], ["Q", 56.2, 75, 53.5, 72.6]]), new THREE.MeshStandardMaterial({ color: 0xff6f8e, roughness: 0.5 }), 0.008);

  // ручки-выступы по бокам
  var arms = [-1, 1].map(function (side) {
    var p = new THREE.Group(); p.position.set(side * W / 2, -0.04, 0); rig.add(p);
    p.add(box(0.2, 0.16, 0.22, limbMat, side * 0.08, 0, 0));
    return p;
  });
  // ножки-столбики
  var legs = [-1, 1].map(function (side) {
    var p = new THREE.Group(); p.position.set(side * 0.27, -H / 2, 0); root.add(p);
    p.add(box(0.2, 0.3, 0.26, limbMat, 0, -0.13, 0.02));
    return p;
  });

  var kick = 0, vel = 0, happy = 0, blinkAt = 1 + Math.random() * 2, blink = 0, dbl = false;
  var lx = 0, ly = 0, vx = 0, vy = 0, seed = Math.random() * 10, reduce = !!o.reduce;
  var stepAt = 3 + Math.random() * 3, stepT = -1, glanceX = 0, glanceAt = 2;

  return {
    root: root, body: body,
    poke: function () { vel = 5.5; happy = 1; },
    update: function (t, dt, s) {
      s = s || {};
      var look = s.look || { x: 0, y: 0 }, air = s.air || 0;
      vel += (-kick * 60 - vel * 5) * dt; kick += vel * dt;       // прыжок-пружинка после poke()
      var jump = Math.max(0, kick), land = Math.max(0, -kick);
      happy = Math.max(0, happy - dt * 0.6);
      // моргание (иногда двойное): глаза-прямоугольники сжимаются по высоте
      if (t > blinkAt) { blink = 0.13; if (!dbl && Math.random() < 0.25) { dbl = true; blinkAt = t + 0.28; } else { dbl = false; blinkAt = t + 2.4 + Math.random() * 3.5; } }
      blink = Math.max(0, blink - dt);
      var shut = blink > 0 ? 1 - Math.abs(blink / 0.13 * 2 - 1) : 0;
      // взгляд на мягкой «пружине» + изредка короткий взгляд в сторону
      if (!reduce && t > glanceAt) { glanceX = Math.random() < 0.3 ? (Math.random() - 0.5) * 0.5 : 0; glanceAt = t + 1.2 + Math.random() * 2.5; }
      var tx = Math.max(-1, Math.min(1, look.x + glanceX)), ty = Math.max(-1, Math.min(1, look.y));
      vx += ((tx - lx) * 70 - vx * 14) * dt; lx += vx * dt;
      vy += ((ty - ly) * 70 - vy * 14) * dt; ly += vy * dt;
      var up = Math.min(1, air + jump * 1.6), joy = Math.max(happy, up * 0.8);

      var eyeH = Math.max(0.08, (1 - shut * 0.92) * (1 - joy * 0.15));
      var gz = o.gaze || 0;                                      // gaze: лицо само «переезжает» в сторону взгляда — слежение заметно издалека
      mouth.position.set(m0[0] + lx * gz * 3.2 * K, m0[1] + ly * gz * 2.2 * K, FZ);
      eyes.forEach(function (e) {
        e.g.position.set(e.x + lx * gz * 4 * K, e.y + ly * gz * 3 * K, FZ);
        e.g.scale.y = eyeH;
        e.iris.position.x = K + lx * 3.4 * K;
        e.iris.position.y = -K + ly * 3.6 * K;
      });
      mouth.scale.set(1 + joy * 0.1, 1 + joy * 0.25, 1);

      // тело: дышит, покачивается, чуть поворачивается к взгляду; в прыжке тянется, при приземлении приседает
      var breathe = reduce ? 0 : Math.sin(t * 2 + seed) * 0.018;
      rig.position.y = jump * 0.5 - land * 0.25;
      rig.scale.set(1 + breathe - up * 0.05 + land * 0.14, 1 - breathe + up * 0.1 - land * 0.18, 1 + breathe - up * 0.05 + land * 0.14);
      rig.rotation.z = (reduce ? 0 : Math.sin(t * 0.9 + seed) * 0.04 * (1 - up)) - vx * 0.012;
      rig.rotation.y = lx * (0.18 + 0.07 * gz);
      rig.rotation.x = -ly * (0.08 + 0.07 * gz);

      // ручки: покачиваются, в прыжке вверх, wave — машет правой
      var sway = reduce ? 0 : Math.sin(t * 1.8 + seed) * 0.08;
      arms[0].rotation.z = -sway - up * 0.9;
      arms[0].position.y = -0.04 + up * 0.12;
      if (s.wave && !reduce) { arms[1].rotation.z = 0.9 + Math.sin(t * 10) * 0.35; arms[1].position.y = 0.12; }
      else { arms[1].rotation.z = sway + up * 0.9; arms[1].position.y = -0.04 + up * 0.12; }

      // ножки: иногда переступают на месте; в прыжке поджимаются и расходятся
      if (!reduce && t > stepAt && stepT < 0) stepT = 0;
      var step = 0;
      if (stepT >= 0) { stepT += dt; step = stepT; if (stepT > 1.1) { stepT = -1; stepAt = t + 3 + Math.random() * 4; } }
      legs.forEach(function (l, i) {
        var lift = step > 0 ? Math.max(0, Math.sin(step * Math.PI * 3.6 + i * Math.PI)) * 0.05 : 0;
        l.position.y = -H / 2 + jump * 0.5 + up * 0.05 - land * 0.04 + lift;
        l.rotation.z = (i ? 1 : -1) * up * 0.25;
        l.rotation.x = -up * 0.2;
      });
    }
  };
}
