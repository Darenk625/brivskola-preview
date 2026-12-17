// «Путь по уровням» в 3D: живой человечек прыгает по платформам к выпускной шапочке и аттестату.
// Какой шаг сейчас, берём у блока управления в main.js (window.brivJourney: кнопки «Назад / Дальше»,
// номера уровней, свайп, клавиши). Прокрутка страницы здесь больше не участвует — страница листается как обычно.
// Тот же герой и ступени в компактной камере телефона. Без WebGL и при ограничении движения остаётся плоская CSS-сцена.
import { THREE, createStage, blobShadow, sparkles, buddy } from "./scene-kit.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

var canvas = document.getElementById("journey3d");
var section = document.getElementById("journey");
if (canvas && section && window.brivJourney) init(window.brivJourney);

function numberTexture(n, outline) {
  var c = document.createElement("canvas"); c.width = c.height = 256;
  var x = c.getContext("2d");
  x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
  x.font = "800 " + (n === "★" ? 200 : 160) + "px Geologica, Arial, sans-serif";
  // К18 (Ричард): цифра с небольшим контуром цвета своей ступеньки — заметнее на любом цвете; сначала контур, поверх белая заливка
  x.lineWidth = 20; x.strokeStyle = outline; x.strokeText(String(n), 128, 140);
  x.fillStyle = "#ffffff"; x.fillText(String(n), 128, 140);
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function buildCap() {
  var g = new THREE.Group();
  var black = new THREE.MeshPhysicalMaterial({ color: 0x15102b, roughness: 0.3, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.15 });
  var gold = new THREE.MeshPhysicalMaterial({ color: 0xffc94a, roughness: 0.25, metalness: 0.7, clearcoat: 0.6 });
  var board = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.09, 1.9, 3, 0.03), black);
  board.rotation.y = Math.PI / 4; board.position.y = 0.46;
  var base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.42, 40), black);
  base.position.y = 0.2;
  var knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 20), gold); knob.position.y = 0.53;
  // кисточка
  var cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.95, 8), gold);
  cord.rotation.z = Math.PI / 2; cord.position.set(0.5, 0.52, 0);
  var tail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 8), gold);
  tail.position.set(0.97, 0.3, 0);
  var tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 16), gold);
  tuft.position.set(0.97, 0.0, 0); tuft.rotation.x = Math.PI;
  g.add(board, base, knob, cord, tail, tuft);
  return g;
}

function buildDiploma() {
  var g = new THREE.Group();
  var paper = new THREE.MeshPhysicalMaterial({ color: 0xfff4d6, roughness: 0.55, clearcoat: 0.2 });
  var roll = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.5, 32), paper);
  roll.rotation.z = Math.PI / 2;
  var capL = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 32), new THREE.MeshPhysicalMaterial({ color: 0xf0d9a0, roughness: 0.5 }));
  capL.rotation.z = Math.PI / 2; capL.position.x = -0.76;
  var ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.04, 12, 40), new THREE.MeshPhysicalMaterial({ color: 0xef0081, roughness: 0.3, clearcoat: 1 }));
  ribbon.rotation.y = Math.PI / 2;
  g.add(roll, capL, ribbon);
  return g;
}

function init(ctl) {
  var N = ctl.n;
  if (N < 2) return;

  var compact = window.matchMedia("(max-width: 900px)").matches;
  var portrait = canvas.clientWidth / canvas.clientHeight < 0.95, fitCompact;
  var options = {
    fov: 32, z: 13, exposure: 1.05, onDemand: true,
    onResize: function (w, h) { portrait = w / h < 0.95; if (fitCompact) fitCompact(w, h); }
  };
  if (compact) Object.assign(options, {
    orthoHeight: 8, dprCap: 1.65, frameInterval: 33, powerPreference: "low-power",
    ignoreTouchPointer: true, low: true
  });
  var stage = createStage(canvas, options);
  if (!stage) return;                                  // 3D не вышло — остаётся плоская сцена (если видеокарту потеряют, сцена вернётся сама)
  if (compact) canvas.parentElement.classList.add("is-journey-compact");
  var scene = stage.scene, camera = stage.camera, pointer = stage.pointer;

  var key = new THREE.DirectionalLight(0xffffff, compact ? 1.95 : 1.7); key.position.set(4, 8, 6); scene.add(key);
  var rim = new THREE.PointLight(0x7ff9f4, compact ? 16 : 40, 40); rim.position.set(-6, 3, 4); scene.add(rim);
  var pink = new THREE.PointLight(0xef0081, compact ? 9 : 26, 40); pink.position.set(6, -2, 3); scene.add(pink);

  // Мобильная камера показывает один мягкий поворот влево у финиша; все пять ступеней остаются видимы.
  var pts = [], plats = [], stand = [];                  // pts — центры платформ; stand — где на платформе стоит фигурка
  var AHEAD = compact ? N - 1 : 2;                                         // К18: ступени дальше друг от друга — видно 2 ступеньки впереди фигурки; следующая появляется по мере прыжков (иначе верх сцены обрежет)
  var FRONT = compact ? 0.29 : 0.45;                                      // К18 (Ричард: «ботик застревает во 2-й ступени»): фигурка стоит ближе к краю, а следующая ступень отодвинута — в неё она больше не проваливается
  var STAND_X = compact ? -0.53 : -0.45, STAND_X_END = compact ? -0.46 : -0.7;               // К18: фигурка стоит левее центра, цифра — правее: камера смотрит справа-сверху, и фигурка больше не закрывает цифру своей ступеньки
  var violet = new THREE.Color(0x8733fb), cyan = new THREE.Color(0x7ff9f4);
  var platGeo = new RoundedBoxGeometry(2.7, 0.55, 2.4, 5, 0.22);   // К17: ступени крупнее; К18: чуть мельче в глубину, а шаг между ступенями больше (по просьбе Ричарда)
  var arcStart = Math.PI / 8, arcStep = Math.PI / 6, arcRadius = 5.7;
  var finishDepth = compact ? 2.65 : 3.0;  // запас перед четвёртой ступенью при посадке
  for (var i = 0; i < N; i++) {
    var last = i === N - 1;
    var pos;
    if (compact) {
      // Одинаковая дуга и подъём между центрами. Весь участок уходит вглубь.
      var angle = arcStart + i * arcStep;
      pos = new THREE.Vector3(
        arcRadius * (Math.sin(angle) - Math.sin(arcStart)),
        i * 0.70,
        arcRadius * (Math.cos(angle) - Math.cos(arcStart))
      );
    } else {
      pos = new THREE.Vector3(Math.sin(i * 0.95) * 2.2, i * 1.0, -i * 1.6 - (last ? 0.3 : 0));
    }
    pts.push(pos);
    stand.push(new THREE.Vector3(pos.x + (last ? STAND_X_END : STAND_X), pos.y, pos.z + (last ? 0.1 : FRONT)));
    var col = new THREE.Color().setHSL(0.74 - 0.24 * (i / (N - 1)), 0.9, 0.52 - 0.04 * (i / (N - 1)));
    var mat = new THREE.MeshPhysicalMaterial({
      color: col, roughness: compact ? 0.52 : 0.38, metalness: 0, clearcoat: compact ? 0.36 : 0.7, clearcoatRoughness: compact ? 0.28 : 0.18,
      envMapIntensity: compact ? 0.34 : 0.45, emissive: col, emissiveIntensity: 0.0
    });
    var mesh = new THREE.Mesh(last ? new RoundedBoxGeometry(3.2, 0.6, finishDepth, 5, 0.25) : platGeo, mat);
    mesh.position.copy(pos);
    // Половина угла дуги сохраняет плавный поворот и читаемость цифр.
    if (compact) mesh.rotation.y = (i - (N - 1) / 2) * arcStep / 2;
    scene.add(mesh);
    // К18: цифра — «ребёнок» ступени (ездит вместе с ней при покачивании и проседании), поэтому не может утонуть в ней; контур — тот же цвет, но темнее
    var outline = col.clone().multiplyScalar(0.4).getStyle();
    var num = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: numberTexture(last ? "★" : i + 1, outline), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    num.rotation.x = -Math.PI / 2; num.position.set(last ? 0.75 : 0.6, (last ? 0.3 : 0.275) + 0.006, last ? 0.45 : 0.3);
    num.renderOrder = 2;
    mesh.add(num);
    var show0 = i <= AHEAD ? 1 : 0;
    if (!show0) { mesh.scale.setScalar(0.001); mesh.visible = false; }
    plats.push({ mesh: mesh, mat: mat, base: pos.clone(), reached: 0, num: num, show: show0 });
  }
  if (compact) {
    // Fit the projected bounds of every step, the actor's jump, cap and scroll.
    var fitPoints = [];
    function addBounds(x, y0, y1, z, halfWidth, halfDepth, mesh) {
      [x-halfWidth,x+halfWidth].forEach(function(px){
        [y0,y1].forEach(function(py){
          [z-halfDepth,z+halfDepth].forEach(function(pz){
            var point = new THREE.Vector3(px,py,pz);
            fitPoints.push(mesh ? mesh.localToWorld(point) : point);
          });
        });
      });
    }
    pts.forEach(function (p,i) {
      var last = i === N-1;
      addBounds(0,-.35,.36,0,last?1.6:1.35,last?finishDepth/2:1.2,plats[i].mesh);
      addBounds(stand[i].x,p.y+.15,p.y+2.56,stand[i].z,.95,.81);
    });
    var capBase = pts[N-1];
    addBounds(stand[N-1].x,capBase.y+.75,capBase.y+2.43,stand[N-1].z,1.00,1.00);
    fitCompact = function (w,h) {
      if (!(w>0 && h>0)) return;
      var center = pts[0].clone().lerp(pts[N-1],.5);
      center.y += .95;
      camera.position.copy(center).add(new THREE.Vector3(3.9,5.3,12));
      camera.lookAt(center); camera.updateMatrixWorld(true);
      var bounds = new THREE.Box3().setFromPoints(fitPoints.map(function(p){return p.clone().applyMatrix4(camera.matrixWorldInverse);}));
      var origin = bounds.getCenter(new THREE.Vector3());
      var extent = bounds.getSize(new THREE.Vector3());
      var halfHeight = Math.max(extent.y/1.88,extent.x/(1.80*w/h));
      var halfWidth = halfHeight*w/h;
      camera.position.add(new THREE.Vector3(origin.x,origin.y,0).applyQuaternion(camera.quaternion));
      camera.left=-halfWidth;camera.right=halfWidth;camera.top=halfHeight;camera.bottom=-halfHeight;
      camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    };
    stage.resize();
  }
  // тонкая светящаяся линия между платформами
  var curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p.x, p.y + 0.3, p.z); }));
  var line = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.025, 8, false), new THREE.MeshBasicMaterial({ color: 0x7ff9f4, transparent: true, opacity: 0.5 }));
  if (!compact) scene.add(line);
  var lineVis = Math.min(N - 1, AHEAD);
  function setLine(v) { line.geometry.setDrawRange(0, Math.round(120 * v / (N - 1)) * 8 * 6); }   // линия — только до последней видимой ступеньки
  setLine(lineVis);

  // финал: шапочка + аттестат
  var endP = pts[N - 1], CAPY = compact ? 1.06 : 1.6;                    // К18: шапочка выше и чуть дальше — не закрывает лицо фигурки на финише
  var cap = buildCap(); cap.position.set(stand[N - 1].x - 0.5, endP.y + CAPY, endP.z - 0.5); cap.scale.setScalar(compact ? 0.64 : 0.9); cap.visible = true; scene.add(cap);
  var diploma = buildDiploma(); diploma.position.set(endP.x + 0.7, endP.y + 0.62, endP.z - 0.7); diploma.rotation.set(0, -0.6, 0.15); if (compact) { diploma.scale.setScalar(.78); diploma.position.set(endP.x + .64, endP.y + .48, endP.z - .73); } scene.add(diploma);

  // фигурка — живой человечек-кубик (моргает, смотрит вперёд, в прыжке поднимает ручки, на финише машет)
  var hero = buddy({ reduce: stage.reduce, limb: 0x3fd9cf, material: {
    color: 0x7ff9f4, emissive: 0x1fd8cf, emissiveIntensity: compact ? 0.18 : 0.3, roughness: 0.15, clearcoat: 1
  } });
  var pawn = hero.root;
  var heroScale = compact ? 1.18 : 0.95;
  pawn.scale.setScalar(heroScale);
  scene.add(pawn);
  var pawnShadow = blobShadow(compact ? 0.79 : 0.9, compact ? 0.47 : 0.35); scene.add(pawnShadow);

  var dust = sparkles(stage.low ? 40 : 90, { x: 14, y: 10, z: 10 }, [0x7ff9f4, 0xffffff, 0xef0081, 0xffd84a]);
  dust.position.set(endP.x * 0.3, endP.y * 0.5, endP.z * 0.5);
  if (!compact) scene.add(dust);

  // конфетти при финише
  var conf = null, confVel = null;
  function burst() {
    if (conf) return;
    var n = compact ? 25 : stage.low ? 60 : 140, geo = new THREE.BufferGeometry();
    var p = new Float32Array(n * 3), c = new Float32Array(n * 3); confVel = new Float32Array(n * 3);
    var pal = [0xef0081, 0x7ff9f4, 0xffd84a, 0x8733fb, 0xffffff].map(function (h) { return new THREE.Color(h); });
    for (var k = 0; k < n; k++) {
      p[k * 3] = endP.x; p[k * 3 + 1] = endP.y + 1.6; p[k * 3 + 2] = endP.z;
      confVel[k * 3] = (Math.random() - 0.5) * 6; confVel[k * 3 + 1] = 3 + Math.random() * 5; confVel[k * 3 + 2] = (Math.random() - 0.5) * 6;
      var cc = pal[k % pal.length]; c[k * 3] = cc.r; c[k * 3 + 1] = cc.g; c[k * 3 + 2] = cc.b;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(p, 3)); geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    conf = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true }));
    conf.userData.life = 0; scene.add(conf);
  }

  var goal = compact ? Math.max(0, Math.min(N - 1, Number(ctl.index) || 0)) : 0, step = goal, fromStep = step, toStep = step, phase = 1;
  // К21: при быстрых нажатиях ботик может отставать от выбранной цифры на несколько прыжков.
  ctl.hopsLeft = function () { return phase < 1 ? 1 + Math.abs(goal - toStep) : Math.abs(goal - step); };
  ctl.subscribe(function (i) { goal = i; stage.wake(); });

  // К18 (Ричард): нажатие на ступень (или на её цифру) — фигурка идёт к ней; над ступенями у мыши курсор-«рука».
  // Нажатие после перетаскивания (свайп по сцене) не считается.
  var ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), downAt = null, hoverEv = null, hoverFrame = 0;
  function stepAt(e) {
    var r = canvas.getBoundingClientRect(), list = [];
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    plats.forEach(function (p, k) { if (p.show > 0.5) { p.mesh.userData.k = p.num.userData.k = k; list.push(p.mesh, p.num); } });
    var h = ray.intersectObjects(list, false)[0];
    return h ? h.object.userData.k : -1;
  }
  canvas.addEventListener("pointerdown", function (e) { downAt = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener("click", function (e) {
    var moved = downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 10;
    downAt = null;
    if (moved || !ctl.go) return;
    var k = stepAt(e);
    if (k >= 0) ctl.go(k);
  });
  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    hoverEv = e;
    if (!hoverFrame) hoverFrame = requestAnimationFrame(function () { hoverFrame = 0; canvas.style.cursor = stepAt(hoverEv) >= 0 ? "pointer" : ""; });
  });
  canvas.addEventListener("pointerleave", function () { canvas.style.cursor = ""; });

  var shown = 0, lookAt = new THREE.Vector3(), camPos = new THREE.Vector3(), wasEnd = false;
  var cx = 0, cy = 0, LIFT = 1.1, ZOOM = 0.85;
  function smooth(t) { return t * t * (3 - 2 * t); }

  // Fit the revealed steps in the existing perspective, not by fading out the canvas edges.
  var followPos = camera.position.clone(), viewPoint = new THREE.Vector3(), fitShift = new THREE.Vector3();
  function frameDesktop() {
    var ySlope = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * 0.90;
    var xSlope = ySlope * camera.aspect;
    if (!(xSlope > 0 && ySlope > 0)) return;
    camera.updateMatrixWorld(true);
    var xLo = -Infinity, xHi = Infinity, yLo = -Infinity, yHi = Infinity, near = 0;
    function includeBox(center, w, h, d) {
      for (var x = -1; x <= 1; x += 2) for (var y = -1; y <= 1; y += 2) for (var z = -1; z <= 1; z += 2) {
        viewPoint.set(center.x + x*w, center.y + y*h, center.z + z*d).applyMatrix4(camera.matrixWorldInverse);
        xLo = Math.max(xLo, viewPoint.x + xSlope * viewPoint.z);
        xHi = Math.min(xHi, viewPoint.x - xSlope * viewPoint.z);
        yLo = Math.max(yLo, viewPoint.y + ySlope * viewPoint.z);
        yHi = Math.min(yHi, viewPoint.y - ySlope * viewPoint.z);
        near = Math.max(near, viewPoint.z + camera.near);
      }
    }
    plats.forEach(function (p, i) {
      if (!p.mesh.visible) return;
      var k = p.mesh.scale.x, last = i === N - 1;
      includeBox(p.mesh.position, k * (last ? 1.6 : 1.35), k * (last ? 0.30 : 0.275), k * (last ? finishDepth/2 : 1.2));
    });
    includeBox(pawn.position, 0.86, 0.81, 0.75);
    // Make room for the cap and diploma as their step grows, before they appear.
    var lastScale = smooth(Math.min(1, 2 * plats[N - 1].show));
    if (lastScale > 0) {
      includeBox(cap.position, 1.22 * lastScale, 0.74 * lastScale, 1.22 * lastScale);
      includeBox(diploma.position, 0.85 * lastScale, 0.42 * lastScale, 0.85 * lastScale);
    }
    // Move back only as far as the frame requires. Keep the look direction and perspective.
    var pull = Math.max(near, (xLo - xHi) / (2 * xSlope), (yLo - yHi) / (2 * ySlope));
    var offsetX = THREE.MathUtils.clamp(0, xLo - pull * xSlope, xHi + pull * xSlope);
    var offsetY = THREE.MathUtils.clamp(0, yLo - pull * ySlope, yHi + pull * ySlope);
    camera.position.add(fitShift.set(offsetX, offsetY, pull).applyQuaternion(camera.quaternion));
    camera.updateMatrixWorld(true);
  }

  stage.run(function (t, dt) {
    // Текущий прыжок завершается до начала следующего; цель можно менять сколько угодно.
    if (stage.reduce) { step = goal; phase = 1; }
    if (phase >= 1 && step !== goal) {
      fromStep = step; toStep = step + Math.sign(goal - step); phase = 0;
    }
    if (phase < 1) {
      phase = Math.min(1, phase + dt / (compact ? 0.41 : 0.52));
      if (phase === 1) {
        step = toStep;
        if (step === N - 1 && goal === N - 1) ctl.landed && ctl.landed();
      }
    }
    var flight = Math.max(0, Math.min(1, (phase - 0.12) / 0.76));
    var e = smooth(flight);
    var f = phase < 1 ? fromStep + (toStep - fromStep) * e : step;
    shown = f / (N - 1);
    var a = stand[phase < 1 ? fromStep : step], b = stand[phase < 1 ? toStep : step];

    // положение фигурки: прыжок по дуге между платформами
    var hop = 4 * flight * (1 - flight) * (compact ? 0.69 : 0.95);
    var squash = phase < 0.12 ? 1 - 0.12 * Math.sin(phase / 0.12 * Math.PI) :
      phase > 0.88 && phase < 1 ? 1 - 0.12 * Math.sin((1 - phase) / 0.12 * Math.PI) : 1 + 0.1 * Math.sin(flight * Math.PI);
    if (compact) squash = 1 + (squash - 1) * 0.64;
    function mobileDip(k) {
      // Active surface is shared by the rendered platform, the mascot and its contact shadow.
      if (phase >= 1) return k === step ? 0.026 : 0;
      if (k === fromStep && phase < 0.12) return 0.028 + .016 * Math.sin(phase / .12 * Math.PI);
      if (k === toStep && phase > 0.88) return 0.026 + .024 * Math.sin((phase - .88) / .12 * Math.PI);
      return 0;
    }
    function mobileTop(k) { return pts[k].y + (k === N-1 ? 0.30 : 0.275) - mobileDip(k); }
    var aIdx = phase < 1 ? fromStep : step, bIdx = phase < 1 ? toStep : step;
    var aTop = compact ? mobileTop(aIdx) : 0, bTop = compact ? mobileTop(bIdx) : 0;
    var groundY = compact ? aTop + (bTop-aTop)*e : a.y + (b.y - a.y) * e + 0.29;              // верх платформы под фигуркой
    pawn.position.set(a.x + (b.x - a.x) * e, groundY + (compact ? .700 * heroScale * squash + .006 : 0.72) + hop, a.z + (b.z - a.z) * e);
    pawn.scale.set(heroScale / Math.sqrt(squash), heroScale * squash, heroScale / Math.sqrt(squash));
    pawn.rotation.y = (compact ? .26 : 0.5) + (b.x - a.x) * 0.05 * e;
    pawn.rotation.x = (compact ? -.085 : -0.15) * Math.sin(e * Math.PI);
    var air = phase < 1 ? Math.sin(flight * Math.PI) : 0;
    hero.update(t, dt, { air: air, wave: shown > 0.985, look: { x: -0.2 + cx * 0.6, y: 0.3 - cy * 0.5 } });
    pawnShadow.position.set(pawn.position.x, groundY, pawn.position.z);
    var sh = 1 - hop * 0.25; pawnShadow.scale.set(sh, sh, sh);
    if (compact) {
      var shadowAt = flight < .5 ? aIdx : bIdx, shadowPos = stand[shadowAt];
      // Never cast a shadow in the void mid-hop; fade near the contact patches instead.
      pawnShadow.position.set(shadowPos.x, mobileTop(shadowAt) + .008, shadowPos.z);
      pawnShadow.material.opacity = Math.max(0, 1 - air * 1.1);
      pawnShadow.scale.set(1 + .26 * air, .74 + .13 * air, 1);
    }

    // подсветка пройденных платформ + лёгкое «проседание» под фигуркой; ступеньки дальше AHEAD спрятаны и вырастают по мере прыжков
    var reach = phase < 1 ? Math.max(fromStep, toStep) : step, busy = false;
    for (var k = 0; k < N; k++) {
      var P = plats[k], on = k <= f + 0.05 ? 1 : 0;
      var want = k <= reach + AHEAD ? 1 : 0;
      P.show = stage.reduce ? want : P.show + (want - P.show) * Math.min(1, dt * 6);
      if (Math.abs(want - P.show) > 0.01) busy = true; else P.show = want;
      var sc = Math.max(0.001, smooth(P.show));
      P.mesh.scale.setScalar(sc);
      P.mesh.visible = P.show > 0.002;
      P.reached += (on - P.reached) * Math.min(1, dt * 8);
      P.mat.emissiveIntensity = P.reached * (compact ? 0.20 : 0.38);
      var dip = Math.max(0, 1 - Math.abs(f - k) * 2.2) * 0.12;
      P.mesh.position.y = P.base.y - (compact ? mobileDip(k) : dip) + (compact || stage.reduce ? 0 : Math.sin(t * 0.8 + k) * 0.03);
    }

    var lineWant = Math.min(N - 1, reach + AHEAD);
    lineVis = stage.reduce ? lineWant : lineVis + (lineWant - lineVis) * Math.min(1, dt * 6);
    if (Math.abs(lineWant - lineVis) > 0.01) busy = true; else lineVis = lineWant;
    setLine(lineVis);
    cap.visible = diploma.visible = plats[N - 1].show > 0.5;

    // камера следует за фигуркой
    var cameraMoving = false;
    if (!compact) {
    var side = portrait ? 0.2 : 1;
    var targetLook = new THREE.Vector3((pawn.position.x - STAND_X) * 0.8, pawn.position.y + 0.2 + LIFT, pawn.position.z - 0.6);   // К18: камера смотрит чуть выше и глубже фигурки — впереди видно больше ступеней
    lookAt.lerp(targetLook, 1 - Math.exp(-dt * 4));
    cx += (pointer.x - cx) * 0.05; cy += (pointer.y - cy) * 0.05;
    camPos.set(lookAt.x + (3.0 + cx * 1.2) * side * ZOOM + (portrait ? 1 : 0), lookAt.y + (portrait ? 8.5 : 6.4 * ZOOM) - cy * 0.6, lookAt.z + (portrait ? 14 : 10.5 * ZOOM));   // К18: ZOOM < 1 — ступени крупнее в кадре
    followPos.lerp(camPos, 1 - Math.exp(-dt * 3.5));
    camera.position.copy(followPos);
    camera.lookAt(lookAt);
    frameDesktop();
    cameraMoving = lookAt.distanceTo(targetLook) > 0.01 || followPos.distanceTo(camPos) > 0.02 || Math.abs(pointer.x - cx) > 0.02 || Math.abs(pointer.y - cy) > 0.02;
    }
    // шапочка и диплом «просыпаются» на финише
    var end = shown > 0.985;
    if (compact) {
      var atLast = phase >= 1 && step === N - 1;
      if (atLast) {
        cap.position.set(pawn.position.x, pawn.position.y + .556 * pawn.scale.y, pawn.position.z - .02);
        cap.rotation.y = pawn.rotation.y;
      } else {
        cap.position.set(stand[N-1].x - .50, endP.y + CAPY, endP.z - .68);
        cap.rotation.y = .22;
      }
    } else cap.position.y = endP.y + CAPY + (end ? 0.15 + Math.sin(t * 2) * 0.08 : -0.05);
    if (!compact) cap.rotation.y += dt * (end ? 1.6 : 0.4);
    diploma.rotation.y = -0.6 + (end ? Math.sin(t * 1.5) * 0.15 : 0);
    if (end && !wasEnd && !stage.reduce) burst();
    if (end) wasEnd = true; else if (shown < 0.9) wasEnd = false;      // конфетти — один раз за проход до финала
    if (conf) {
      conf.userData.life += dt;
      var pa = conf.geometry.attributes.position.array;
      for (var q = 0; q < pa.length; q += 3) {
        confVel[q + 1] -= 9 * dt;
        pa[q] += confVel[q] * dt; pa[q + 1] += confVel[q + 1] * dt; pa[q + 2] += confVel[q + 2] * dt;
      }
      conf.geometry.attributes.position.needsUpdate = true;
      conf.material.opacity = Math.max(0, 1 - conf.userData.life / 3);
      if (conf.userData.life > 3) { scene.remove(conf); conf.geometry.dispose(); conf.material.dispose(); conf = null; }
    }
    if (!stage.reduce) dust.rotation.y = t * 0.03;
    // Дыхание, пыль и вращение замирают вместе со сценой, пока нет нового события.
    return busy || phase < 1 || step !== goal || !!conf || cameraMoving || plats.some(function (p, i) { return Math.abs(p.reached - (i <= f + 0.05 ? 1 : 0)) > 0.01; });
  });
}
