// 3D-приз в блоке акции: игровая приставка (в духе PS5 — белые изогнутые боковины, чёрный корпус, синяя подсветка)
// и коробка с диском игры-приза на медленно вращающейся подставке. Подставку можно крутить мышью или пальцем.
// Всё собрано в коде, без чужих моделей и картинок: обложка и наклейка диска — своё оформление в закатных цветах,
// название игры набрано обычным шрифтом сайта (без официального логотипа и обложки). Пока 3D не загрузилось — остаётся фото.
import { THREE, createStage, blobShadow, sparkles } from "./scene-kit.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

var canvas = document.getElementById("prize3d");
if (canvas) {
  // подождать шрифт, чтобы надпись на коробке нарисовалась нужным шрифтом (но не дольше 2,5 с)
  var fontReady = (document.fonts && document.fonts.load) ? document.fonts.load("800 100px Geologica") : Promise.resolve();
  var timeout = new Promise(function (r) { setTimeout(r, 2500); });
  Promise.race([fontReady.catch(function () {}), timeout]).then(function () { init(canvas); });
}

var RU = (document.documentElement.lang || "").indexOf("ru") === 0;
var TXT = RU ? { top: "ПРИЗ РОЗЫГРЫША", small: "Brīvskola · зимняя акция" } : { top: "IZLOZES BALVA", small: "Brīvskola · ziemas akcija" };
var GAME = "GTA VI";                                  // название игры-приза — обычным текстом своим шрифтом (без официального логотипа и обложки)

// ---------- приставка ----------
// боковина: тонкая изогнутая пластина. Строим сеткой: по высоте y и по глубине u (0 — зад, 1 — перед).
// Сверху боковины расходятся в стороны (как у настоящей консоли), по глубине слегка выгнуты наружу.
var H = 3.9, Y0 = -H / 2;
function wingGeometry(side) {
  var R = 60, C = 28, TH = 0.05, RC = 0.09;            // RC — доля высоты, на которой скругляются углы
  function zBack(t) { return -1.2 - 0.12 * t; }
  function zFront(t) { return 0.72 + 0.5 * Math.pow(t, 1.5); }
  function point(i, j, inner) {
    var t = i / R, u = j / C, y = Y0 + H * t;
    var zb = zBack(t), zf = zFront(t), cut = 0;
    if (t > 1 - RC) { var d = (t - (1 - RC)) / RC; cut = 0.32 * (1 - Math.sqrt(Math.max(0, 1 - d * d))); }
    if (t < RC * 0.6) { var d2 = (RC * 0.6 - t) / (RC * 0.6); cut = 0.12 * (1 - Math.sqrt(Math.max(0, 1 - d2 * d2))); }
    var z = (zb + cut * 0.4) + (zf - cut - zb - cut * 0.4) * u;
    // верх боковины ниже сзади (острый «клинок» спереди), низ спереди чуть подрезан
    y -= Math.pow(t, 1.5) * 0.45 * (1 - u) * (1 - u);
    y += Math.pow(1 - t, 3) * 0.18 * u * u;
    var x = 0.325 + 0.3 * Math.pow(t, 2.2) + 0.06 * Math.sin(Math.PI * u);
    if (inner) x -= TH;
    return [side * x, y, z];
  }
  var pos = [], idx = [];
  function grid(inner) {
    var base = pos.length / 3;
    for (var i = 0; i <= R; i++) for (var j = 0; j <= C; j++) pos.push.apply(pos, point(i, j, inner));
    for (i = 0; i < R; i++) for (j = 0; j < C; j++) {
      var k = base + i * (C + 1) + j;
      idx.push(k, k + C + 1, k + 1, k + 1, k + C + 1, k + C + 2);
    }
  }
  function rim(list) {                                  // полоска-торец по краю пластины
    var base = pos.length / 3;
    list.forEach(function (ij) { pos.push.apply(pos, point(ij[0], ij[1], false)); pos.push.apply(pos, point(ij[0], ij[1], true)); });
    for (var n = 0; n < list.length - 1; n++) { var k = base + n * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  }
  grid(false); grid(true);
  var e = [], i, j;
  for (j = 0; j <= C; j++) e.push([0, j]); rim(e); e = [];
  for (j = 0; j <= C; j++) e.push([R, j]); rim(e); e = [];
  for (i = 0; i <= R; i++) e.push([i, 0]); rim(e); e = [];
  for (i = 0; i <= R; i++) e.push([i, C]); rim(e);
  var g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function buildConsole() {
  var g = new THREE.Group();
  var white = new THREE.MeshPhysicalMaterial({ color: 0xf2f3f6, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.22, side: THREE.DoubleSide });
  var gloss = new THREE.MeshPhysicalMaterial({ color: 0x0b0c10, roughness: 0.18, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04 });
  var matte = new THREE.MeshPhysicalMaterial({ color: 0x15161b, roughness: 0.7 });
  var port = new THREE.MeshStandardMaterial({ color: 0x05060a, roughness: 0.4 });
  var metal = new THREE.MeshStandardMaterial({ color: 0x9aa0ad, roughness: 0.3, metalness: 1 });
  var led = new THREE.MeshBasicMaterial({ color: 0x3d7bff });

  g.add(new THREE.Mesh(wingGeometry(-1), white), new THREE.Mesh(wingGeometry(1), white));
  // чёрный корпус между боковинами: матовые бока, глянцевая передняя панель
  var core = new THREE.Mesh(new RoundedBoxGeometry(0.62, H - 0.16, 2.2, 4, 0.06), matte);
  core.position.set(0, 0, -0.18); g.add(core);
  var face = new THREE.Mesh(new RoundedBoxGeometry(0.6, H - 0.3, 0.06, 3, 0.025), gloss);
  face.position.set(0, -0.02, 0.92); g.add(face);
  // вентиляционные прорези вверху передней панели
  for (var v = 0; v < 9; v++) {
    var slot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.018, 0.02), port);
    slot.position.set(0, 1.3 + v * 0.055, 0.955); g.add(slot);
  }
  // разъёмы: USB-A и USB-C, кнопка
  var usbA = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.052, 0.02), port); usbA.position.set(0, -0.05, 0.957); g.add(usbA);
  var usbAin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.014, 0.01), metal); usbAin.position.set(0, -0.045, 0.962); g.add(usbAin);
  var usbC = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.03, 0.02, 2, 0.012), port); usbC.position.set(0, -0.19, 0.957); g.add(usbC);
  // синяя подсветка в щелях между корпусом и боковинами
  [-1, 1].forEach(function (s) {
    var strip = new THREE.Mesh(new THREE.BoxGeometry(0.012, H - 0.5, 0.012), led);
    strip.position.set(s * 0.312, 0, 0.95); g.add(strip);
  });
  // щель дисковода на правой боковине
  var slit = new THREE.Mesh(new THREE.BoxGeometry(0.01, 1.05, 0.03), port);
  slit.position.set(0.39, -1.0, 0.8); slit.rotation.x = -0.12; g.add(slit);
  // круглая подставка
  var stand = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.74, 0.07, 64), gloss);
  stand.position.y = Y0 - 0.02; g.add(stand);
  var glow = new THREE.PointLight(0x3d7bff, 3, 4); glow.position.set(0, 0, 1.6); g.add(glow);
  return g;
}

// ---------- обложка и наклейка диска (своё оформление в закатных цветах) ----------
function art(x, w, h) {
  var g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#2b0b5e"); g.addColorStop(0.35, "#8e2a9e"); g.addColorStop(0.55, "#ff4f8b"); g.addColorStop(0.68, "#ff9a4d");
  g.addColorStop(0.69, "#3a1670"); g.addColorStop(1, "#12072e");
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  // солнце с горизонтальными прорезями
  var cx = w * 0.5, cy = h * 0.66, r = w * 0.3;
  var sg = x.createLinearGradient(0, cy - r, 0, cy);
  sg.addColorStop(0, "#ffe27a"); sg.addColorStop(1, "#ff5a6e");
  x.save(); x.beginPath(); x.rect(0, 0, w, h * 0.69); x.clip();
  x.fillStyle = sg; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#ff6a86";
  for (var i = 0; i < 6; i++) x.fillRect(cx - r, cy - r * 0.5 + i * r * 0.1, r * 2, r * (0.012 + i * 0.01));
  x.restore();
    // отражение в воде
  x.strokeStyle = "rgba(255,170,120,.6)"; x.lineCap = "round";
  for (var k = 0; k < 8; k++) {
    var yy = h * 0.72 + k * h * 0.032, ww = r * (1.05 - k * 0.11);
    x.lineWidth = Math.max(2, w * 0.008 - k * 0.6); x.beginPath(); x.moveTo(cx - ww, yy); x.lineTo(cx + ww, yy); x.stroke();
  }
  // сетка «ретро-горизонта» по воде
  x.strokeStyle = "rgba(127,249,244,.25)"; x.lineWidth = Math.max(1, w * 0.002);
  for (var n = -6; n <= 6; n++) { x.beginPath(); x.moveTo(cx + n * w * 0.02, h * 0.69); x.lineTo(cx + n * w * 0.18, h); x.stroke(); }
}
function gameTitle(x, cx, cy, size) {
  x.save(); x.textAlign = "center"; x.textBaseline = "middle";
  x.font = "800 " + size + "px Geologica, Arial, sans-serif";
  x.shadowColor = "rgba(255,60,140,.85)"; x.shadowBlur = size * 0.35;
  var tg = x.createLinearGradient(0, cy - size / 2, 0, cy + size / 2);
  tg.addColorStop(0, "#ffffff"); tg.addColorStop(1, "#ffd3ec");
  x.fillStyle = tg; x.fillText(GAME, cx, cy);
  x.shadowBlur = 0; x.lineWidth = size * 0.03; x.strokeStyle = "rgba(43,11,94,.6)"; x.strokeText(GAME, cx, cy);
  x.restore();
}
function coverTexture() {
  var W = 1024, Hh = 1290, c = document.createElement("canvas"); c.width = W; c.height = Hh;
  var x = c.getContext("2d");
  art(x, W, Hh);
  x.fillStyle = "#16121f"; x.fillRect(0, 0, W, Hh * 0.075);                 // верхняя полоса
  x.fillStyle = "#7ff9f4"; x.font = "800 50px Geologica, Arial, sans-serif"; x.textBaseline = "middle"; x.textAlign = "left"; x.fillText(TXT.top, 46, Hh * 0.04);
  gameTitle(x, W / 2, Hh * 0.27, 210);
  x.fillStyle = "rgba(255,255,255,.8)"; x.font = "600 38px Geologica, Arial, sans-serif"; x.textAlign = "left"; x.textBaseline = "middle"; x.fillText(TXT.small, W * 0.06, Hh * 0.95);
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function backTexture() {
  var c = document.createElement("canvas"); c.width = 512; c.height = 645;
  var x = c.getContext("2d");
  var g = x.createLinearGradient(0, 0, 0, 645); g.addColorStop(0, "#1c0b40"); g.addColorStop(1, "#0d0624");
  x.fillStyle = g; x.fillRect(0, 0, 512, 645);
  x.fillStyle = "#16121f"; x.fillRect(0, 0, 512, 48);
  x.fillStyle = "rgba(255,255,255,.18)";
  for (var i = 0; i < 9; i++) x.fillRect(40, 330 + i * 26, 432 - (i % 3) * 70, 9);
  x.fillStyle = "rgba(127,249,244,.45)"; x.fillRect(40, 110, 200, 150); x.fillStyle = "rgba(239,0,129,.45)"; x.fillRect(272, 110, 200, 150);
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function discTexture() {
  var S = 1024, c = document.createElement("canvas"); c.width = c.height = S;
  var x = c.getContext("2d");
  x.save(); x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); x.clip();
  art(x, S, S);
  gameTitle(x, S / 2, S * 0.23, 120);
  x.restore();
  x.fillStyle = "#d9dce6"; x.beginPath(); x.arc(S / 2, S / 2, S * 0.17, 0, Math.PI * 2); x.fill();   // прозрачное кольцо у центра
  x.globalCompositeOperation = "destination-out"; x.beginPath(); x.arc(S / 2, S / 2, S * 0.075, 0, Math.PI * 2); x.fill();
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ---------- коробка с диском ----------
function buildGame() {
  var g = new THREE.Group();
  var W = 1.35, Hc = 1.7, D = 0.15;
  var plastic = new THREE.MeshPhysicalMaterial({ color: 0x241c3d, roughness: 0.35, clearcoat: 0.6 });
  var cover = new THREE.MeshPhysicalMaterial({ map: coverTexture(), roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 });
  var back = new THREE.MeshPhysicalMaterial({ map: backTexture(), roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 });
  g.add(new THREE.Mesh(new RoundedBoxGeometry(W, Hc, D, 4, 0.035), plastic));
  var front = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.03, Hc - 0.03), cover); front.position.z = D / 2 + 0.002; g.add(front);
  var rear = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.03, Hc - 0.03), back); rear.position.z = -D / 2 - 0.002; rear.rotation.y = Math.PI; g.add(rear);
  var spine = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.02, Hc - 0.05), new THREE.MeshPhysicalMaterial({ color: 0xf4f4f8, roughness: 0.4 }));
  spine.rotation.y = -Math.PI / 2; spine.position.x = -W / 2 - 0.002; g.add(spine);

  // диск: зеркальная радужная сторона + наклейка, наполовину выдвинут из коробки вверх
  var disc = new THREE.Group(), r = 0.6;
  var shiny = new THREE.MeshPhysicalMaterial({ color: 0xdfe3ee, metalness: 1, roughness: 0.12, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 700], side: THREE.DoubleSide });
  var ring = new THREE.Mesh(new THREE.RingGeometry(0.045, r, 96), shiny);
  var label = new THREE.Mesh(new THREE.CircleGeometry(r * 0.995, 96), new THREE.MeshPhysicalMaterial({ map: discTexture(), transparent: true, roughness: 0.35, clearcoat: 0.5 }));
  label.position.z = 0.004;
  var under = ring.clone(); under.position.z = -0.004;
  disc.add(ring, label, under);
  disc.position.set(0.1, 0.8, 0);
  g.add(disc);
  g.userData.disc = disc;
  return g;
}

function init(canvas) {
  var stage = createStage(canvas, { fov: 30, z: 12, exposure: 1.05, envIntensity: 1.1 });
  if (!stage) return;
  var scene = stage.scene, pointer = stage.pointer;

  var key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 7, 6); scene.add(key);
  var fill = new THREE.DirectionalLight(0xc9d8ff, 0.8); fill.position.set(-5, 2, 4); scene.add(fill);
  var rim = new THREE.PointLight(0x7ff9f4, 40, 30); rim.position.set(-4, 2, -4); scene.add(rim);
  var pink = new THREE.PointLight(0xef0081, 26, 30); pink.position.set(5, -1, -3); scene.add(pink);

  // подставка
  var turn = new THREE.Group(); scene.add(turn);
  turn.position.y = -1.9;
  var plate = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.7, 0.22, 96), new THREE.MeshPhysicalMaterial({ color: 0x1c1240, roughness: 0.25, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }));
  plate.position.y = -0.11; turn.add(plate);
  var ring = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.03, 12, 160), new THREE.MeshBasicMaterial({ color: 0x7ff9f4 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = -0.02; turn.add(ring);
  var shadow = blobShadow(2.3, 0.55); shadow.position.y = 0.005; turn.add(shadow);

  var ps = buildConsole();
  ps.position.set(-0.5, -Y0 + 0.05, -0.15);
  turn.add(ps);

  var game = buildGame();
  game.position.set(1.35, 0.85, 0.75); game.rotation.y = -0.35; game.rotation.x = -0.05;
  turn.add(game);

  var dust = sparkles(stage.low ? 30 : 60, { x: 8, y: 7, z: 5 });
  scene.add(dust);

  // вращение: само по себе + перетаскивание мышью/пальцем
  var spin = -0.5, dragV = 0, dragging = false, lastX = 0;
  canvas.addEventListener("pointerdown", function (e) { dragging = true; lastX = e.clientX; });
  window.addEventListener("pointerup", function () { dragging = false; });
  window.addEventListener("pointercancel", function () { dragging = false; });
  window.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    dragV = (e.clientX - lastX) * 0.012; lastX = e.clientX; spin += dragV;
  });

  var cy = 0;
  stage.run(function (t, dt) {
    if (!dragging) { dragV *= Math.pow(0.04, dt); spin += dragV + (stage.reduce ? 0 : dt * 0.35); }
    turn.rotation.y = spin;
    cy += (pointer.y - cy) * 0.05;
    stage.camera.position.set(0, 1.2 - cy * 0.6, 12);
    stage.camera.lookAt(0, -0.1, 0);
    if (!stage.reduce) {
      game.userData.disc.rotation.z = t * 0.4;
      dust.rotation.y = t * 0.04;
    }
  });
}
