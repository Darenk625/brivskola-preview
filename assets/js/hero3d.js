// 3D в разделе под первым экраном («Elastīga…»): два живых человечка-кубика в цветах логотипа (фиолетовый и бирюзовый).
// Смотрят на мышь/палец, моргают, дышат, иногда машут и переглядываются; по клику подпрыгивают и радуются.
import { THREE, createStage, blobShadow, sparkles, buddy } from "./scene-kit.js";

var canvas = document.getElementById("hero3d");
if (canvas) init(canvas);

function init(canvas) {
  // сенсорный экран без мыши: пока пальцем не водят, покачиваются сами. С мышью следят всегда, даже в узком окне
  var noMouse = window.matchMedia("(hover: none)").matches;
  var stage = createStage(canvas, {
    fov: 30, z: 13.5, exposure: 1.1, followWindow: true,
    onResize: function (w, h, cam) { cam.position.z = w / h < 1.05 ? 16 : 13.5; }
  });
  if (!stage) return;
  var scene = stage.scene, pointer = stage.pointer;

  // свет: ключевой тёплый + холодная подсветка сзади
  var key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 8); scene.add(key);
  var rim = new THREE.PointLight(0x7ff9f4, 60, 30); rim.position.set(-6, -1, 5); scene.add(rim);
  var pink = new THREE.PointLight(0xef0081, 34, 30); pink.position.set(6, -4, 3); scene.add(pink);

  var group = new THREE.Group();
  scene.add(group);

  var violet = buddy({ reduce: stage.reduce, gaze: 1, material: {
    color: 0x8733fb, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06,
    sheen: 0.6, sheenColor: new THREE.Color(0xc7a4ff), sheenRoughness: 0.4
  } });
  var cyan = buddy({ reduce: stage.reduce, gaze: 1, limb: 0x3fd9cf, material: {
    color: 0x74f3ea, emissive: 0x16d6cc, emissiveIntensity: 0.3, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04
  } });
  var pals = [
    { b: violet, home: new THREE.Vector3(-1.05, -0.95, 0), size: 2.3, turn: 0.18 },
    { b: cyan, home: new THREE.Vector3(1.05, 0.6, 0.8), size: 1.9, turn: -0.22 }
  ];
  pals.forEach(function (p) {
    p.b.root.scale.setScalar(p.size);
    p.b.root.position.copy(p.home);
    group.add(p.b.root);
    p.shadow = blobShadow(p.size * 0.75, 0.3);
    p.shadow.position.set(p.home.x, p.home.y - p.size * 0.78, p.home.z);
    group.add(p.shadow);
  });

  var dust = sparkles(stage.low ? 36 : 70, { x: 9, y: 7, z: 4 });
  group.add(dust);

  // клик по человечку — подпрыгивает и радуется
  var ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  canvas.addEventListener("pointerdown", function (e) {
    var r = canvas.getBoundingClientRect();
    v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v2, stage.camera);
    pals.forEach(function (p) { if (ray.intersectObject(p.b.root, true).length) p.b.poke(); });
  });

  // мышь заехала на их окошко — оба радуются
  canvas.addEventListener("pointerenter", function () { pals.forEach(function (p, i) { setTimeout(function () { p.b.poke(); }, i * 140); }); });

  var cx = 0, cy = 0, intro = stage.reduce ? 1 : 0;

  // маленький «сценарий»: время от времени один машет, иногда переглядываются или подпрыгивают сами
  var nextAct = 2.5, act = null, actEnd = 0;

  stage.run(function (t, dt) {
    intro = Math.min(1, intro + dt * 0.9);
    var e = 1 - Math.pow(1 - intro, 4);          // плавный въезд при загрузке
    var idle = noMouse && performance.now() - pointer.at > 2000;
    var tx = idle ? Math.sin(t * 0.4) * 0.5 : pointer.x, ty = idle ? 0 : pointer.y;
    cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07;

    if (!stage.reduce && t > nextAct) {
      var r = performance.now() - pointer.at < 2500 ? Math.random() * 0.45 : Math.random();   // пока мышь двигается, друг на друга не отворачиваются
      act = r < 0.45 ? { kind: "wave", who: Math.random() < 0.5 ? 0 : 1 } : r < 0.8 ? { kind: "glance" } : { kind: "hop", who: Math.random() < 0.5 ? 0 : 1 };
      if (act.kind === "hop") pals[act.who].b.poke();
      actEnd = t + (act.kind === "wave" ? 1.6 : 1.4);
      nextAct = t + 4 + Math.random() * 4;
    }
    if (act && t > actEnd) act = null;

    group.rotation.y = cx * 0.13;
    group.rotation.x = 0.08 + cy * 0.12;
    group.scale.setScalar(0.8 + 0.2 * e);

    pals.forEach(function (p, i) {
      var b = p.b, bob = stage.reduce ? 0 : Math.sin(t * 1.2 + i * 1.7) * 0.08;
      b.root.position.set(p.home.x + (i ? 1 : -1) * (1 - e) * 3.2, p.home.y + bob, p.home.z);
      b.root.rotation.y = p.turn * 0.6 + cx * 0.1;
      // смотрит на мышь; при «переглядывании» — друг на друга
      var busy = performance.now() - pointer.at < 2500;
      var look = act && act.kind === "glance" && !busy ? { x: i ? -1 : 1, y: i ? -0.4 : 0.4 } : { x: cx * 1.25 - (i ? 0.12 : -0.12), y: -cy * 1.15 };
      b.update(t, dt, { look: look, wave: act && act.kind === "wave" && act.who === i });
      p.shadow.position.x = b.root.position.x;
      var sc = 1 - Math.min(0.4, Math.abs(bob) * 2); p.shadow.scale.set(sc, sc, sc);
    });

    if (!stage.reduce) {
      dust.rotation.y = t * 0.03;
      dust.position.y = Math.sin(t * 0.3) * 0.15;
    }
  });
}
