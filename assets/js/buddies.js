// Человечки-кубики по всему сайту (лёгкий SVG, без 3D).
//  1) стоят в шапках внутренних страниц и следят за курсором;
//  2) двигаешь мышь — спрыгивают и бегают за ней; мышь замерла — возвращаются в шапку или убегают за нижний край;
//  3) пока тихо, иногда выглядывают из-за краёв и углов окна;
//  4) при переходе между страницами тащат цветной «занавес», а на новой странице бегут за тобой дальше.
// Щёлкать они не мешают (pointer-events: none). Бег, выглядывание и занавес выключаются «спокойным режимом»
// и системной настройкой «меньше движения».
//
// ВАЖНО: пункты 2–4 сейчас ВЫКЛЮЧЕНЫ (26.11, «пока уберём, ещё подумаем»). Чтобы вернуть всё разом —
// поменять ниже SPUTNIKI = false на SPUTNIKI = true. Пункт 1 (взгляд в шапке) работает всегда.
(function () {
  "use strict";
  if (!window.requestAnimationFrame) return;
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var still = reduce || root.classList.contains("calm");
  var touch = window.matchMedia("(hover: none), (pointer: coarse)").matches;
  var weak = !!((navigator.connection || {}).saveData) || (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2;
  var SPUTNIKI = false;                               // ← true вернёт беготню за мышкой, выглядывание из краёв и занавес
  var perf = parseInt(root.getAttribute("data-perf"), 10) || 2;   // уровень анимаций (см. main.js): 1 — слабый, 2 — средний, 3 — мощный
  var lively = SPUTNIKI && !still && !weak && perf >= 3;          // можно ли бегать, выглядывать и делать занавес — только на мощном уровне
  var KEY = "brivskola-pt";
  var BASE = 150;                                     // ширина рисунка в px; нужный размер получаем уменьшением (так он чёткий)
  var SKINS = [{ body: "#8733fb", dark: "#6f29cf" }, { body: "#7ff9f4", dark: "#5fd6d0" }];
  var FOLLOW = [0.40, 0.31];                          // размер, когда бегут за мышкой (60 и 47 px)

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function now() { return performance.now(); }

  // ---------- рисунок ----------
  function eye(x) { return '<ellipse cx="' + x + '" cy="40" rx="12" ry="14" fill="#fff" stroke="#150d2b" stroke-width="1.6"/>'; }
  function iris(x) {
    return '<circle cx="' + (x + 1) + '" cy="41" r="8" fill="#7a4a22" stroke="#3d2210" stroke-width="1"/><circle cx="' + (x + 1) + '" cy="41.5" r="4.6" fill="#150d2b"/>' +
      '<circle cx="' + (x + 4) + '" cy="37.5" r="2.7" fill="#fff"/><circle cx="' + (x - 1.6) + '" cy="44.5" r="1.3" fill="#fff"/>';
  }
  function art(c) {
    return '<svg viewBox="0 0 120 110" shape-rendering="crispEdges" aria-hidden="true" focusable="false">' +
      '<rect x="22" y="106" width="76" height="3" fill="#140a33" opacity=".2"/>' +
      '<rect class="pb-leg-l" x="34" y="78" width="16" height="26" fill="' + c.dark + '"/><rect class="pb-leg-r" x="70" y="78" width="16" height="26" fill="' + c.dark + '"/>' +
      '<g class="pb-body"><rect x="2" y="44" width="16" height="14" fill="' + c.dark + '"/>' +
      '<g class="pb-arm"><rect x="102" y="44" width="16" height="14" fill="' + c.dark + '"/></g>' +
      '<rect x="38" y="8" width="44" height="10" fill="' + c.body + '"/><rect x="14" y="16" width="92" height="66" fill="' + c.body + '"/>' +
      '<rect x="14" y="16" width="92" height="6" fill="#fff" opacity=".18"/><rect x="14" y="76" width="92" height="6" fill="#000" opacity=".12"/>' +
      '<g class="pb-face" shape-rendering="geometricPrecision"><g class="pb-eyes">' + eye(44) + eye(76) + '<g class="pb-iris">' + iris(44) + iris(76) + '</g></g>' +
      '<g class="pb-mouth"><path d="M47 57 Q60 61 73 57 Q72 75.5 60 75.5 Q48 75.5 47 57 Z" fill="#5a0f24" stroke="#150d2b" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M48.6 58.4 Q60 62 71.4 58.4 L71 61.6 Q60 64.8 49 61.6 Z" fill="#fff"/><path d="M53.5 72.6 Q60 66.5 66.5 72.6 Q63.8 75 60 75 Q56.2 75 53.5 72.6 Z" fill="#ff6f8e"/></g></g></g></svg>';
  }
  function make(k, cls, parent) {
    var el = doc.createElement("span");
    el.className = cls; el.setAttribute("aria-hidden", "true"); el.innerHTML = art(SKINS[k]);
    parent.appendChild(el);
    var q = function (s) { return el.querySelector(s); };
    return { el: el, face: q(".pb-face"), eyes: q(".pb-eyes"), iris: q(".pb-iris"), arm: q(".pb-arm"), mouth: q(".pb-mouth"), legL: q(".pb-leg-l"), legR: q(".pb-leg-r"),
      gx: 0, gy: 0, hop: 0, joy: 0, blink: 0, blinkAt: 1 + k * 1.7, seed: k * 2.3, tilt: 0, near: false, x: 0, y: 0, s: FOLLOW[k], rot: 0, vx: 0, vy: 0 };
  }
  function poke(p) { if (p.hop > 0) return; p.hop = 1; p.joy = 1; }

  // лицо и конечности одного человечка: куда смотрит (gx, gy от -1 до 1), моргание, радость, шаги на бегу
  function animate(p, t, dt, gx, gy, running) {
    var k = 1 - Math.exp(-dt * 10);
    p.gx += (gx - p.gx) * k; p.gy += (gy - p.gy) * k;
    if (t > p.blinkAt) { p.blink = 0.14; p.blinkAt = t + 2.5 + Math.random() * 3.5; }
    p.blink = Math.max(0, p.blink - dt);
    p.hop = Math.max(0, p.hop - dt * 1.5); p.joy = Math.max(0, p.joy - dt * 0.7);
    var shut = p.blink > 0 ? 1 - Math.abs(p.blink / 0.14 * 2 - 1) : 0;
    var eyeH = Math.max(0.12, (1 - shut * 0.9) * (1 - p.joy * 0.4));
    p.face.setAttribute("transform", "translate(" + (p.gx * 4.5).toFixed(2) + " " + (p.gy * 3.5).toFixed(2) + ")");   // лицо целиком «переезжает» к курсору
    p.eyes.setAttribute("transform", "translate(0 " + (40 * (1 - eyeH)).toFixed(2) + ") scale(1 " + eyeH.toFixed(3) + ")");
    p.iris.setAttribute("transform", "translate(" + (p.gx * 3).toFixed(2) + " " + (p.gy * 3.4).toFixed(2) + ")");
    p.mouth.setAttribute("transform", "translate(60 57) scale(" + (1 + p.joy * 0.12).toFixed(3) + " " + (1 + p.joy * 0.35).toFixed(3) + ") translate(-60 -57)");
    var wave = !still && p.joy > 0.05 ? Math.sin(t * 14) * 30 * p.joy - 40 * p.joy : 0;
    p.arm.setAttribute("transform", "rotate(" + wave.toFixed(1) + " 104 50)");
    var step = running && !still ? Math.sin(t * 19 + p.seed) : 0;
    p.legL.setAttribute("transform", "translate(0 " + (-Math.max(0, step) * 9).toFixed(1) + ")");
    p.legR.setAttribute("transform", "translate(0 " + (-Math.max(0, -step) * 9).toFixed(1) + ")");
  }

  // ---------- мышь ----------
  var mx = null, my = null, movedAt = -1e9, energy = 0, side = 1, wantSide = 1;
  if (!still) window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    if (mx !== null) {
      var dx = e.clientX - mx;
      energy += Math.min(120, Math.hypot(dx, e.clientY - my));
      if (Math.abs(dx) > 3) wantSide = dx > 0 ? -1 : 1;     // держатся «сзади» по ходу мышки
    }
    mx = e.clientX; my = e.clientY; movedAt = now();
  }, { passive: true });
  root.addEventListener("mouseleave", function () { movedAt = -1e9; energy = 0; });

  // ---------- 1. человечки в шапке внутренней страницы ----------
  var home = [];
  var wrap = doc.querySelector(".page-head > .wrap");
  if (wrap) {
    home = [0, 1].map(function (k) { return make(k, "pb pb--" + (k ? "b" : "a"), wrap); });
    wrap.parentElement.classList.add("has-pb");          // картинки-заглушки из CSS больше не нужны
    home.forEach(function (p) {
      p.el.addEventListener("pointerenter", function () { poke(p); });
      p.el.addEventListener("click", function () { poke(p); });
    });
  }
  function homeRect(i) { return home[i].el.getBoundingClientRect(); }
  function homeInView() {
    if (!home.length) return false;
    var r = homeRect(0);
    return r.width > 0 && r.bottom > 95 && r.top < window.innerHeight - 40;
  }
  function drawHome(t, dt) {
    home.forEach(function (p, k) {
      var r = p.el.getBoundingClientRect(), gx = 0, gy = 0;
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      if (mx !== null && !touch) {
        var cx = r.left + r.width / 2, cy = r.top + r.height * 0.4, dx = mx - cx, dy = my - cy;
        // считаем от краёв окна: куда бы ни двинулась мышь, взгляд меняется
        gx = clamp(dx / Math.max(170, dx < 0 ? cx : window.innerWidth - cx), -1, 1);
        gy = clamp(dy / Math.max(130, dy < 0 ? cy : window.innerHeight - cy), -1, 1);
        gx = (gx < 0 ? -1 : 1) * Math.pow(Math.abs(gx), 0.65); gy = (gy < 0 ? -1 : 1) * Math.pow(Math.abs(gy), 0.65);
        var close = Math.hypot(dx, dy) < 115;
        p.near = close;
      } else if (!still) { gx = Math.sin(t * 0.5 + p.seed) * 0.8; gy = Math.sin(t * 0.33 + p.seed) * 0.3; }   // телефон: сам оглядывается
      animate(p, t, dt, gx, gy, false);
      var jump = still ? 0 : Math.sin(p.hop * Math.PI) * 14, bob = still ? 0 : Math.sin(t * 2 + p.seed) * 2;
      p.tilt += ((still ? 0 : p.gx * 10) - p.tilt) * Math.min(1, dt * 7);
      var lean = still ? 0 : p.gx * 7;
      p.el.firstElementChild.style.transform = "translate(" + lean.toFixed(1) + "px, " + (-jump + bob).toFixed(1) + "px) rotate(" + ((k ? 6 : -6) + p.tilt).toFixed(2) + "deg)";
    });
  }

  // ---------- 2–4. спутники ----------
  var pals = lively ? [0, 1].map(function (k) { return make(k, "buddy buddy--" + (k ? "b" : "a"), doc.body); }) : [];
  var mode = "rest";                     // rest | follow | return | leave | peek | curtain
  var peek = null, nextPeek = now() + 7000, peeks = 0, lastCheer = 0, suppressed = false, checkedAt = 0;
  var sheet = null, curtain = null;

  function show(on) { pals.forEach(function (p) { p.el.classList.toggle("is-on", on); }); }
  function homeAway(away) { home.forEach(function (p) { p.el.classList.toggle("is-away", away); }); }
  function place(p, bob) {
    var w = BASE, h = BASE * 110 / 120;
    p.el.style.transform = "translate3d(" + (p.x - w / 2).toFixed(1) + "px, " + (p.y - h / 2 + (bob || 0)).toFixed(1) + "px, 0) rotate(" + p.rot.toFixed(1) + "deg) scale(" + p.s.toFixed(3) + ")";
  }
  function glide(p, tx, ty, ts, rate, dt) {
    var k = 1 - Math.exp(-dt * rate), ox = p.x, oy = p.y;
    p.x += (tx - p.x) * k; p.y += (ty - p.y) * k; p.s += (ts - p.s) * k;
    p.vx = (p.x - ox) / Math.max(dt, 0.001); p.vy = (p.y - oy) / Math.max(dt, 0.001);
  }
  // взгляд спутника: прямо на курсор (или на середину окна, пока мышь не двигали)
  function lookAt(p) {
    var tx = mx === null ? window.innerWidth / 2 : mx, ty = my === null ? window.innerHeight / 2 : my;
    return [clamp((tx - p.x) / 70, -1, 1), clamp((ty - p.y) / 60, -1, 1)];
  }
  // когда спутникам лучше не лезть: открыто окно заявки или меню, человек печатает, или на экране уже есть свои кубики
  function checkSuppressed() {
    var a = doc.activeElement;
    if (doc.querySelector("dialog.apply[open]") || doc.querySelector(".nav.is-open")) return true;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
    return [].some.call(doc.querySelectorAll(".pals, [data-journey-stage]"), function (el) {
      var r = el.getBoundingClientRect(), seen = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
      return r.width > 0 && seen > Math.min(r.height, window.innerHeight) * 0.4;
    });
  }
  function startFollow() {
    if (mode === "rest") {
      if (homeInView()) {                                  // спрыгивают из шапки
        pals.forEach(function (p, k) {
          var r = homeRect(k); p.x = r.left + r.width / 2; p.y = r.top + r.height / 2; p.s = r.width / BASE; p.rot = k ? 6 : -6;
          poke(p);
        });
      } else {                                             // выбегают из-за ближнего края
        var fromLeft = mx < window.innerWidth / 2;
        pals.forEach(function (p, k) { p.x = fromLeft ? -60 - k * 70 : window.innerWidth + 60 + k * 70; p.y = clamp(my + 50, 120, window.innerHeight - 40); p.s = FOLLOW[k]; p.rot = 0; });
      }
    } else if (mode === "peek" && peek) {                  // второй подбегает с той же стороны
      var seen = pals[peek.who], other = pals[1 - peek.who];
      other.x = peek.fromX; other.y = peek.fromY; other.s = FOLLOW[1 - peek.who]; seen.s = Math.max(seen.s, FOLLOW[peek.who]);
    }
    peek = null; peeks = 0; mode = "follow";
    homeAway(true); show(true);
  }
  function toRest() { mode = "rest"; show(false); homeAway(false); nextPeek = now() + 8000; }

  function stepFollow(t, dt) {
    var W = window.innerWidth, H = window.innerHeight;
    side += (wantSide - side) * Math.min(1, dt * 2.5);
    var ax = mx + side * 80, ay = my + 46;
    if (ay > H - 40) ay = my - 56;
    ax = clamp(ax, 36, W - 36); ay = clamp(ay, 108, H - 36);
    if (Math.abs(ax - mx) < 46 && Math.abs(ay - my) < 46) ax = clamp(mx + (mx > W / 2 ? -84 : 84), 36, W - 36);   // не залезать под саму стрелку
    glide(pals[0], ax, ay, FOLLOW[0], 6.5, dt);
    var bx = clamp(pals[0].x + side * 58, 30, W - 30), by = clamp(pals[0].y + 10, 106, H - 30);
    glide(pals[1], bx, by, FOLLOW[1], 4.6, dt);
  }
  function stepReturn(dt) {
    var done = true;
    pals.forEach(function (p, k) {
      var r = homeRect(k), tx = r.left + r.width / 2, ty = r.top + r.height / 2, ts = home[k].el.offsetWidth / BASE;
      glide(p, tx, ty, ts, 5.5, dt);
      if (Math.hypot(tx - p.x, ty - p.y) > 5 || Math.abs(ts - p.s) > 0.03) done = false;
    });
    if (done) toRest();
  }
  function stepLeave(dt) {
    var gone = true;
    pals.forEach(function (p, k) {
      glide(p, p.x + (k ? 20 : -20), window.innerHeight + 160, FOLLOW[k], 3.2, dt);
      if (p.y < window.innerHeight + 90) gone = false;
    });
    if (gone) toRest();
  }

  // --- выглядывание из-за краёв ---
  var spot = Math.floor(Math.random() * 4);
  function startPeek() {
    var W = window.innerWidth, H = window.innerHeight, s = touch ? 0.38 : 0.58, inx = 150 * s * 0.2;
    var spots = touch ? [
      { fx: -70, fy: H * 0.56, tx: inx, ty: H * 0.56, rot: 24 }, { fx: W + 70, fy: H * 0.44, tx: W - inx, ty: H * 0.44, rot: -24 }
    ] : [
      { fx: -90, fy: H * 0.66, tx: inx, ty: H * 0.66, rot: 26 },                       // из-за левого края
      { fx: W + 90, fy: H * 0.36, tx: W - inx, ty: H * 0.36, rot: -26 },               // из-за правого края
      { fx: -80, fy: H + 70, tx: 34, ty: H - 28, rot: 42 },                            // из левого нижнего угла
      { fx: W * 0.68, fy: H + 90, tx: W * 0.68, ty: H - 22, rot: -6 }                  // снизу
    ];
    spot = (spot + 1) % spots.length;
    var c = spots[spot], who = peeks % 2;
    peek = { who: who, c: c, t: 0, s: s, fromX: c.fx, fromY: c.fy, waved: false };
    var p = pals[who]; p.x = c.fx; p.y = c.fy; p.s = s; p.rot = c.rot;
    mode = "peek"; peeks++;
    pals[who].el.classList.add("is-on");
  }
  function stepPeek(dt) {
    var p = pals[peek.who], c = peek.c;
    peek.t += dt;
    var v = peek.t < 0.55 ? ease(peek.t / 0.55) : peek.t < 2.7 ? 1 : 1 - ease(Math.min(1, (peek.t - 2.7) / 0.45));
    p.x = c.fx + (c.tx - c.fx) * v; p.y = c.fy + (c.ty - c.fy) * v; p.rot = c.rot; p.s = peek.s; p.vx = p.vy = 0;
    if (!peek.waved && peek.t > 1.2) { peek.waved = true; p.joy = 1; }
    if (peek.t >= 3.2) { peek = null; mode = "rest"; show(false); nextPeek = now() + 9000 + Math.random() * 7000; }
  }

  // --- занавес между страницами ---
  function curtainSpot(k) {
    var W = window.innerWidth, H = window.innerHeight, base = clamp(W / 1280, 0.5, 1);
    return { x: W * (k ? 0.61 : 0.44), y: H * (k ? 0.46 : 0.55), s: base * (k ? 0.66 : 0.86) };
  }
  function drawSheet(offset) { sheet.style.transform = "translate3d(" + offset.toFixed(1) + "px, 0, 0)"; }
  function makeSheet() {
    if (!sheet) { sheet = doc.createElement("div"); sheet.className = "pt"; sheet.setAttribute("aria-hidden", "true"); doc.body.appendChild(sheet); }
  }
  function dropSheet() { if (sheet) { sheet.remove(); sheet = null; } pals.forEach(function (p) { p.el.classList.remove("is-front"); }); }
  function startCover(dir, url) {                          // dir: -1 — занавес едет справа налево, 1 — слева направо
    var span = window.innerWidth * 1.32;
    makeSheet(); drawSheet(-dir * span);
    var wasOut = mode !== "rest";
    var from = pals.map(function (p, k) {
      if (!wasOut) { p.x = dir < 0 ? window.innerWidth + 80 + k * 90 : -80 - k * 90; p.y = curtainSpot(k).y; p.s = curtainSpot(k).s; p.rot = 0; }
      return { x: p.x, y: p.y, s: p.s };
    });
    pals.forEach(function (p) { p.el.classList.add("is-front"); poke(p); });
    peek = null; mode = "curtain"; homeAway(true); show(true);
    curtain = { phase: "cover", dir: dir, url: url, t: 0, from: from, span: span, sent: false };
  }
  function startReveal(dir) {
    var span = window.innerWidth * 1.32;
    makeSheet(); drawSheet(0);
    root.classList.remove("pt-in");
    pals.forEach(function (p, k) { var c = curtainSpot(k); p.x = c.x; p.y = c.y; p.s = c.s; p.rot = 0; p.el.classList.add("is-front"); p.joy = 0.8; });
    mode = "curtain"; homeAway(true); show(true);
    curtain = { phase: "reveal", dir: dir, t: -0.08, span: span };
  }
  function stepCurtain(t, dt) {
    var c = curtain;
    c.t += dt;
    if (c.phase === "cover") {
      var v = ease(clamp(c.t / 0.42, 0, 1));
      drawSheet(-c.dir * c.span * (1 - v));
      pals.forEach(function (p, k) {                       // забегают на середину, будто тащат занавес за собой
        var to = curtainSpot(k), f = c.from[k], q = ease(clamp(c.t / (0.40 + k * 0.05), 0, 1));
        p.x = f.x + (to.x - f.x) * q; p.y = f.y + (to.y - f.y) * q - Math.sin(q * Math.PI) * 26; p.s = f.s + (to.s - f.s) * q;
        p.rot = c.dir * 14 * (1 - q * 0.7); p.vx = c.dir * 600 * (1 - q);
      });
      if (!c.sent && c.t >= 0.47) {
        c.sent = true;
        try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d: c.dir })); } catch (e) {}
        window.location.href = c.url;
      }
      if (c.t > 4.5) { curtain = null; dropSheet(); toRest(); }   // переход почему-то не случился — убираем занавес
    } else {
      var u = ease(clamp(c.t / 0.55, 0, 1));
      drawSheet(c.dir * c.span * u);
      pals.forEach(function (p, k) { var to = curtainSpot(k); p.x = to.x + c.dir * Math.sin(u * Math.PI) * 70; p.y = to.y - Math.sin(u * Math.PI) * (30 + k * 14); p.rot = c.dir * 10 * Math.sin(u * Math.PI); p.vx = c.dir * 500 * (1 - u); });
      if (c.t >= 0.55) {                                   // занавес уехал — бегут дальше: в шапку, к мышке или за край
        curtain = null; dropSheet();
        if (mx !== null && !touch && now() - movedAt < 1500) mode = "follow";
        else mode = homeInView() ? "return" : "leave";
      }
    }
  }

  if (lively) {
    // щелчок или наведение на главную кнопку — спутники радуются
    window.addEventListener("pointerdown", function (e) {
      if (mode === "rest" || mode === "curtain") return;
      var best = pals[0];
      if (Math.hypot(pals[1].x - e.clientX, pals[1].y - e.clientY) < Math.hypot(best.x - e.clientX, best.y - e.clientY)) best = pals[1];
      poke(best);
    }, { passive: true });
    doc.addEventListener("pointerover", function (e) {
      if (!e.target.closest || !e.target.closest(".btn--primary, .btn--hot") || now() - lastCheer < 1800) return;
      lastCheer = now();
      pals.forEach(function (p, k) { setTimeout(function () { poke(p); }, k * 130); });
    });

    // переход по ссылке внутри сайта — с занавесом
    doc.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      var url;
      try { url = new URL(a.href, window.location.href); } catch (err) { return; }
      if (url.protocol !== window.location.protocol || url.host !== window.location.host) return;     // чужие сайты, tel:, mailto:
      if (!/(\.html|\/)$/.test(url.pathname) || url.pathname === window.location.pathname) return;     // PDF и якоря на этой же странице
      e.preventDefault();
      if (curtain && curtain.phase === "cover") return;
      startCover((e.clientX || window.innerWidth) >= window.innerWidth / 2 ? -1 : 1, url.href);
    });

    // вернулись кнопкой «назад» — страница могла сохраниться вместе с занавесом
    window.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      try { sessionStorage.removeItem(KEY); } catch (err) {}
      curtain = null; dropSheet(); root.classList.remove("pt-in"); toRest();
    });

    var arrived = null;
    try { arrived = JSON.parse(sessionStorage.getItem(KEY) || "null"); sessionStorage.removeItem(KEY); } catch (e) {}
    if (arrived && Date.now() - arrived.t < 6000) startReveal(arrived.d === 1 ? 1 : -1);
    else root.classList.remove("pt-in");
  } else {
    root.classList.remove("pt-in");
  }

  // ---------- общий цикл ----------
  var t0 = now(), prev = t0, raf = 0, headSeen = true;
  if (!home.length && !pals.length) return;              // человечков на странице нет — цикл кадров не нужен (2.12)
  if (still) {
    home.forEach(function (p, k) {
      animate(p, 0, 0, 0, 0, false);
      p.el.firstElementChild.style.transform = "rotate(" + (k ? 6 : -6) + "deg)";
    });
    return;
  }
  if (home.length && !pals.length && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {               // шапка ушла с экрана — цикл останавливается, вернулась — снова идёт
      headSeen = es[0].isIntersecting;
      if (headSeen && !raf) { prev = now(); raf = requestAnimationFrame(frame); }
    }).observe(wrap);
  }
  function frame(ts) {
    raf = 0;
    if (!headSeen && !pals.length) return;
    raf = requestAnimationFrame(frame);
    var t = (ts - t0) / 1000, dt = clamp((ts - prev) / 1000, 0, 0.05);
    prev = ts;
    if (home.length) drawHome(t, dt);
    if (!pals.length) return;
    energy *= Math.exp(-dt / 0.45);
    if (ts - checkedAt > 180) { checkedAt = ts; suppressed = checkSuppressed(); }
    if (mode === "curtain") stepCurtain(t, dt);
    else {
      var idle = now() - movedAt;
      if (!touch && mx !== null && !suppressed && energy > 70 && mode !== "follow") startFollow();
      if (mode === "follow") {
        if (suppressed || idle > 2300) mode = homeInView() ? "return" : "leave";
        else stepFollow(t, dt);
      } else if (mode === "return") { if (!homeInView()) mode = "leave"; else stepReturn(dt); }
      else if (mode === "leave") { if (homeInView() && !suppressed) mode = "return"; else stepLeave(dt); }
      else if (mode === "peek") { if (suppressed || homeInView()) toRest(); else stepPeek(dt); }
      else if (!suppressed && !homeInView() && now() > nextPeek && idle > 5000 && peeks < (touch ? 3 : 4) && (!touch || window.scrollY > 500)) startPeek();
    }
    if (mode === "rest") return;
    pals.forEach(function (p, k) {
      if (!p.el.classList.contains("is-on")) return;
      var running = mode !== "peek" && Math.hypot(p.vx, p.vy) > 70;
      if (mode === "follow") p.rot += (clamp(p.vx * 0.035, -17, 17) - p.rot) * Math.min(1, dt * 9);
      else if (mode === "return" || mode === "leave") p.rot += ((mode === "return" ? (k ? 6 : -6) : 0) - p.rot) * Math.min(1, dt * 6);
      var g = mode === "curtain" ? [mx === null ? 0 : lookAt(p)[0], 0.15] : lookAt(p);
      animate(p, t, dt, g[0], g[1], running);
      place(p, (running ? -Math.abs(Math.sin(t * 19 + p.seed)) * 4 : Math.sin(t * 2.2 + p.seed) * 2) - Math.sin(p.hop * Math.PI) * 18);
    });
  }
  raf = requestAnimationFrame(frame);
})();
