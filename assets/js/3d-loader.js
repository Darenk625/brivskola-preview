// Подгружает 3D только там, где есть 3D-холсты, и только когда это не мешает:
// — не грузим при экономии трафика и очень слабом устройстве (остаются запасные картинки);
// — 3D-лестница работает и на телефонах: компактная камера, ограничение частоты и плотности пикселей;
// — при экономии трафика, на очень слабом устройстве или при снижении движения остаётся лёгкая плоская сцена;
// — тяжёлые сцены подгружаются, когда до них осталось ~700 px прокрутки.
(function () {
  var root = document.documentElement;
  var perf = Number(root.getAttribute("data-perf"));
  if (root.classList.contains("calm") || perf < 2) return;
  var conn = navigator.connection || {};
  var weak = conn.saveData || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  if (weak) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function load(file) {
    import(file).catch(function (e) {
      if (window.console) console.warn("3D не загрузилось:", file, e);      // картинки-заглушки и плоская сцена остаются
    });
  }
  function lazy(id, file, margin) {
    var el = document.getElementById(id);
    if (!el) return;
    if (!("IntersectionObserver" in window)) { load(file); return; }
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { io.disconnect(); load(file); }
    }, { rootMargin: (margin || 700) + "px 0px" });
    io.observe(el);
  }

  var compactJourney = window.matchMedia("(max-width: 900px)").matches;
  var small = compactJourney || window.matchMedia("(pointer: coarse)").matches;
  var cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  if (!reduce && compactJourney && cores >= 4 && mem >= 3 && "WebGL2RenderingContext" in window) {
    lazy("journey3d", "./journey3d.js?v=ba1d8bca01", 420);
  }
  // Existing desktop/other-scene policy is unchanged.
  if (perf !== 3) return;
  // К22: only commissioned on-screen glass scenes; fallback remains for touch/reduce.
  var guaranteeNode = document.getElementById("k22-guarantee");
  if (guaranteeNode) {
    var guaranteeWide = window.matchMedia("(min-width: 901px) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    var guaranteeQueued = false;
    function allowGuarantee() {
      if (guaranteeQueued || !guaranteeWide.matches || document.documentElement.classList.contains("calm") ||
          document.documentElement.getAttribute("data-perf") !== "3") return;
      guaranteeQueued = true;
      if (guaranteeWide.removeEventListener) guaranteeWide.removeEventListener("change",allowGuarantee);
      lazy("k22-guarantee", "./k22-glass.js");
    }
    allowGuarantee();
    if (!guaranteeQueued && guaranteeWide.addEventListener) guaranteeWide.addEventListener("change",allowGuarantee);
  }
  // К22.2: if an open About page grows to desktop, activate its existing lazy gate, once.
  var valuesWide = window.matchMedia("(min-width: 68.76rem) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  var valuesQueued = false;
  function allowValues() {
    if (!valuesQueued && valuesWide.matches && document.getElementById("k22-values")) {
      valuesQueued = true; lazy("k22-values", "./k22-glass.js");
    }
  }
  allowValues();
  if (document.getElementById("k22-values") && !valuesQueued && valuesWide.addEventListener) valuesWide.addEventListener("change",allowValues);
  if (!small && !reduce) lazy("hero3d", "./hero3d.js");        // человечки стоят под первым экраном (в первом экране теперь фото)
  if (!small && !reduce) lazy("prize3d", "./prize3d.js");
  var strong = cores > 4 && mem > 3 && !window.matchMedia("(max-width: 900px)").matches && !window.matchMedia("(pointer: coarse)").matches;
  if (!reduce && strong) lazy("journey3d", "./journey3d.js?v=ba1d8bca01", 1500);
})();
