// Brīvskola — общая логика страниц.
// Каждый блок обёрнут в safe(): если один сломается, остальные продолжат работать.
// В одном кадре сначала читаем размеры, затем меняем страницу.
var scrollReads = [], scrollWrites = [], scrollFrame = 0;
function scrollSchedule(read) {
  scrollReads.push(read);
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(function () {
    var reads = scrollReads, writes, i;
    scrollReads = []; scrollFrame = 0;
    for (i = 0; i < reads.length; i++) reads[i]();
    writes = scrollWrites; scrollWrites = [];
    for (i = 0; i < writes.length; i++) writes[i]();
  });
}
(function () {
  "use strict";
  var body = document.body;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // совсем слабое устройство (экономия трафика, 1–2 ядра, ≤2 ГБ памяти): лишние «украшения» на JS не включаем
  var weak = !!((navigator.connection || {}).saveData) || (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2;
  // уровень анимаций (3.12): 1 — слабый (ничего не движется, это и есть «спокойный режим» — класс calm), 2 — средний, 3 — мощный (по умолчанию: 4.12 Денис — без ответа на баннер, после крестика и «только необходимые» — максимум; после «принять все» — по проверке устройства).
  // Его определяет маленький скрипт в <head> (partials/layout.html) и пишет в <html data-perf>; «меньше движения» в системе всегда даёт 1.
  var perf = parseInt(document.documentElement.getAttribute("data-perf"), 10) || 3;
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn("Brīvskola:", e); } }
  // К20: на больших экранах корень страницы растёт (1rem > 16 px, см. начало style.css). Всё, что скрипт считает «в px» вручную (снежинки, конфетти, смещения), умножаем на этот коэффициент: 1 = как на ноутбуке 1536.
  var remKCache = 0;                                                  // считаем один раз, пересчёт — при смене размера окна (корень зависит только от окна)
  function remK() { if (!remKCache) remKCache = (parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16) / 16; return remKCache; }
  window.addEventListener("resize", function () { remKCache = 0; }, { passive: true });
  // К18 (11.12, Ричард и Денис): на телефоне первый экран без анимации — неподвижное фото v16, без ролика вступления и без слежения за пальцем/мышью.
  // Условие то же, что у <source> в .hero__photo (телефонная раскладка первого экрана: до 900 px и вертикальный планшет); на ПК и планшете боком всё как было.
  var heroPhone = window.matchMedia("(max-width: 900px), (max-width: 1180px) and (max-aspect-ratio: 4/5)");

  // ---------- тексты, которые скрипт вставляет сам: латышский и русский (язык берём из <html lang>) ----------
  var TXT = {
    lv: {
      perf: { label: "Sīkdatnes", title: "Sīkdatnes", askShort: "Izmantojam nepieciešamās sīkdatnes. Ar jūsu piekrišanu — arī funkcionālās, lai pielāgotu animācijas jūsu ierīcei. Dati netiek nekur sūtīti.", ask: "Mēs izmantojam nepieciešamās sīkdatnes, lai vietne darbotos un atcerētos jūsu izvēli. Ar jūsu piekrišanu izmantosim arī funkcionālās sīkdatnes: vietne pārbaudīs jūsu ierīces jaudu un izvēlēsies piemērotu animāciju līmeni. Dati netiek nekur sūtīti.", policy: "Sīkdatņu politika", yes: "Pieņemt visas", no: "Tikai nepieciešamās", close: "Aizvērt (tikai nepieciešamās)", next: "Izvēle saglabāta. Jaunais animāciju režīms tiks lietots nākamajā lapas ielādē.", saved: "Sīkdatņu iestatījumi saglabāti.", autoNext: "Sīkdatņu iestatījumi saglabāti. Automātiskā izvēle tiks lietota nākamajā lapas ielādē.", necessarySaved: "Atstātas tikai nepieciešamās sīkdatnes.", notSaved: "Iestatījumus neizdevās saglabāt." },
      menuOpen: "Atvērt izvēlni", menuClose: "Aizvērt izvēlni",
      hello: function (n, k, t) { return "Sveiki! Mani sauc " + n + ". Vēlos uzzināt par mācībām Brīvskolā." + (k ? " Interesē: " + k + "." : "") + " Mans tālrunis: " + t + "."; },
      sentHead: function (n) { return "Paldies, " + n + "! Pieteikums saņemts."; },
      sentText: "Piezvanīsim darba dienās no 9.00 līdz 16.00. Ja gribi ātrāk — raksti mums WhatsApp.",
      wa: "Rakstīt WhatsApp",
      manualHead: function (n) { return "Gandrīz viss gatavs, " + n + "! Atliek nosūtīt"; },
      manualText: "Nospied vienu no pogām — ziņa jau sagatavota. Pieteikums nonāks pie mums tikai pēc nosūtīšanas.",
      sendWa: "Nosūtīt WhatsApp", sendMail: "Nosūtīt e-pastā", call: "Piezvanīt", edit: "Labot", mailSubject: "Pieteikums mācībām",
      failHead: "Nevarējām pārliecināties, ka pieteikums saņemts.", failText: "Iespējams, tas jau ir pie mums — lūdzu, nesūti to vēlreiz. Uzraksti mums WhatsApp vai piezvani, un mēs pārbaudīsim:", waShort: "WhatsApp",
      checkMsg: function (n, k, t) { return "Sveiki! Mani sauc " + n + ". Sūtīju pieteikumu vietnē, bet neredzēju apstiprinājumu — lūdzu, pārbaudiet, vai tas ir saņemts." + (k ? " Interesē: " + k + "." : "") + " Mans tālrunis: " + t + "."; },
      errName: "Ieraksti vārdu", errNameLetters: "Vārdā jābūt vismaz vienam burtam.", errTel: "Ieraksti tālruņa numuru.", errTelShort: "Tālruņa numurā ir pārāk maz ciparu.", errTelLong: "Tālruņa numurā ir pārāk daudz ciparu.", errTelRepeat: "Tālruņa numurs nevar sastāvēt tikai no viena atkārtota cipara.", sending: "Sūtām…",
      promoEnded: "Akcija ir beigusies", promoHead: "Uzzini aktuālo cenu un atlaides",
      promoLead: "Piesakies, un mēs pastāstīsim par pašreizējiem nosacījumiem.", priceAsk: "Cenu uzzini konsultācijā",
      promoBtn: "Pieteikties", promoPrice: "Aktuālo mācību maksu uzzini konsultācijā.", promoStat: "<b>Cena</b><span>aktuālo uzzini konsultācijā</span>",
      faqLess: "Rādīt mazāk", faqMore: function (n) { return "Rādīt vēl " + n + " jautājumus"; },
      discount: function (p) { return "Atlaide " + p + " %"; }, noDiscount: "Bez atlaides",
      nextDays: function (n) { return "<b>" + n + "</b> " + (n % 10 === 1 && n % 100 !== 11 ? "diena" : "dienas"); },
      nextHours: function (h, m) { return "<b>" + h + "</b> h <b>" + m + "</b> min"; },
      cdWords: [["diena", "dienas"], ["stunda", "stundas"], ["minūte", "minūtes"]],
      nextTail: "līdz akcijas beigām",
      j: {
        hint: "Soļus var pārslēgt, nospiežot uz pakāpiena vai ar bultiņu taustiņiem ← →.",
        count: function (n, t) { return "Solis " + n + " no " + t; },
        dot: function (n, s) { return n + ". solis: " + s; }, prizeDialog: "Atver izlozes logu.",
        finHead: "Finišs! Visi līmeņi pieveikti.", finText: "Tāds ir ceļš Brīvskolā. Vai sāksim tavējo?",
        apply: "Pieteikties", how: "Kā iestāties"
      }
    },
    ru: {
      perf: { label: "Файлы cookie", title: "Файлы cookie", askShort: "Мы используем необходимые cookie. С вашего согласия — и функциональные, чтобы подобрать анимации под ваше устройство. Данные никуда не отправляются.", ask: "Мы используем необходимые файлы cookie, чтобы сайт работал и запоминал ваш выбор. С вашего согласия — также функциональные: сайт проверит мощность вашего устройства и подберёт подходящий уровень анимаций. Данные никуда не отправляются.", policy: "Политика cookie", yes: "Принять все", no: "Только необходимые", close: "Закрыть (только необходимые)", next: "Выбор сохранён. Новый режим анимаций включится при следующей загрузке страницы.", saved: "Настройки cookie сохранены.", autoNext: "Настройки cookie сохранены. Автоподбор начнёт действовать при следующей загрузке страницы.", necessarySaved: "Оставлены только необходимые файлы cookie.", notSaved: "Не удалось сохранить настройки." },
      menuOpen: "Открыть меню", menuClose: "Закрыть меню",
      hello: function (n, k, t) { return "Здравствуйте! Меня зовут " + n + ". Хочу узнать об обучении в Brīvskola." + (k ? " Интересует: " + k + "." : "") + " Мой телефон: " + t + "."; },
      sentHead: function (n) { return "Спасибо, " + n + "! Заявка получена."; },
      sentText: "Позвоним в рабочие дни с 9.00 до 16.00. Если хотите быстрее — напишите нам в WhatsApp.",
      wa: "Написать в WhatsApp",
      manualHead: function (n) { return "Почти готово, " + n + "! Осталось отправить"; },
      manualText: "Нажмите одну из кнопок — сообщение уже подготовлено. Заявка дойдёт до нас только после отправки.",
      sendWa: "Отправить в WhatsApp", sendMail: "Отправить по e-mail", call: "Позвонить", edit: "Изменить", mailSubject: "Заявка на обучение",
      failHead: "Не удалось подтвердить, что заявка получена.", failText: "Возможно, она уже у нас — пожалуйста, не отправляйте её повторно. Напишите нам в WhatsApp или позвоните — мы проверим:", waShort: "WhatsApp",
      checkMsg: function (n, k, t) { return "Здравствуйте! Меня зовут " + n + ". Я отправлял(а) заявку на сайте, но не увидел(а) подтверждения — проверьте, пожалуйста, получена ли она." + (k ? " Интересует: " + k + "." : "") + " Мой телефон: " + t + "."; },
      errName: "Впишите имя", errNameLetters: "В имени должна быть хотя бы одна буква.", errTel: "Впишите номер телефона в правильном формате.", errTelShort: "В номере телефона слишком мало цифр.", errTelLong: "В номере телефона слишком много цифр.", errTelRepeat: "Номер телефона не может состоять из одной повторяющейся цифры.", sending: "Отправляем…",
      promoEnded: "Акция закончилась", promoHead: "Узнайте актуальную цену и скидки",
      promoLead: "Оставьте заявку — мы расскажем о действующих условиях.", priceAsk: "Цену уточняйте на консультации",
      promoBtn: "Записаться", promoPrice: "Актуальную цену уточняйте на консультации.", promoStat: "<b>Цена</b><span>актуальную уточняйте на консультации</span>",
      faqLess: "Показать меньше",
      faqMore: function (n) { var m = n % 10, h = n % 100, w = (m === 1 && h !== 11) ? "вопрос" : (m >= 2 && m <= 4 && (h < 12 || h > 14)) ? "вопроса" : "вопросов"; return "Показать ещё " + n + " " + w; },
      discount: function (p) { return "Скидка " + p + " %"; }, noDiscount: "Без скидки",
      nextDays: function (n) { var a = n % 10, b = n % 100; return "<b>" + n + "</b> " + (a === 1 && b !== 11 ? "день" : a >= 2 && a <= 4 && (b < 12 || b > 14) ? "дня" : "дней"); },
      nextHours: function (h, m) { return "<b>" + h + "</b> ч <b>" + m + "</b> мин"; },
      nextTail: "до конца акции",
      j: {
        hint: "Шаги можно переключать нажатием на ступень или стрелками ← →.",
        count: function (n, t) { return "Шаг " + n + " из " + t; },
        dot: function (n, s) { return "Шаг " + n + ": " + s; }, prizeDialog: "Открывает окно розыгрыша.",
        finHead: "Финиш! Все уровни пройдены.", finText: "Так учатся в школе Brīvskola. Начнём и ваш путь?",
        apply: "Записаться", how: "Как поступить"
      }
    }
  };
  var X = TXT[document.documentElement.lang === "ru" ? "ru" : "lv"];

  // слабый уровень = прежний «спокойный режим»: класс calm на <html> (его ставит скрипт в <head>); CSS и скрипты ниже на него опираются
  var calm = document.documentElement.classList.contains("calm");

  safe(function () {
    $$(".lang a[hreflang]").forEach(function (a) {
      a.addEventListener("click", function () {
        var lang = a.getAttribute("hreflang"), saved = false;
        if (lang !== "lv" && lang !== "ru") return;
        try {
          document.cookie = "brivskola_lang=" + lang + "; max-age=31536000; path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
          saved = new RegExp("(?:^|;\\s*)brivskola_lang=" + lang + "(?:;|$)").test(document.cookie);
        } catch (e) {}
        if (!saved) try { localStorage.setItem("brivskola_lang", lang); } catch (e) {}
      });
    });
  });

  // ---------- нижняя панель на телефоне: на первом экране главной спрятана (кнопка уже есть в шапке), дальше выезжает ----------
  safe(function () {
    var hero = $(".hero"), dock = $(".dock");
    if (!hero || !dock) return;
    var ticking = false;
    function check() { ticking = false; var tucked = hero.getBoundingClientRect().bottom > window.innerHeight * 0.55; scrollWrites.push(function () { dock.classList.toggle("is-tucked", tucked); }); }
    function schedule() { if (!ticking) { ticking = true; scrollSchedule(check); } }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
  });

  // ---------- первый экран темнеет при прокрутке (4.12, как у Plata): прошёл блок — внимание уходит дальше ----------
  safe(function () {
    var hero = $(".hero");
    if (!hero) return;
    var dim = document.createElement("div"), ticking = false, last = -1;
    dim.className = "hero__dim"; dim.setAttribute("aria-hidden", "true");
    hero.appendChild(dim);
    function check() {
      ticking = false;
      var h = hero.offsetHeight || 1, k = Math.max(0, Math.min(1, -hero.getBoundingClientRect().top / (h * 0.7)));
      var v = Math.round(k * 55) / 100;                                     // до 55 % тёмного слоя, когда пройдено 70 % экрана
      if (v === last) return;
      last = v;
      scrollWrites.push(function () { dim.style.opacity = v; });
    }
    function schedule() { if (!ticking) { ticking = true; scrollSchedule(check); } }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
  });

  // ---------- девушка на первом экране: фото чуть сдвигается за мышью, голова поворачивается; «дыхание» кадра — в CSS ----------
  // 6.12: позы головы посчитаны LivePortrait (поворот ±6°, наклон ±3°) и сохранены как поля сдвигов (golova/polya.png, 5×3);
  // WebGL смешивает поля и сдвигает по ним само фото — без двоения и в полной чёткости. Код WebGL писал Codex, проверял Claude.
  // В позе 0 canvas скрыт — видно само фото.
  safe(function () {
    var img = $(".hero__photo img"), pic = img && img.closest("picture");
    if (!img || !pic || !finePointer || reduce || calm) return;
    var hero = img.closest(".hero");
    // 6.12 (замечание Codex): условие ровно как у компьютерного правила в style.css («фото — фон первого экрана»), иначе в щели 0,800–0,801 по пропорциям canvas не совпал бы с фото
    var desk = window.matchMedia("(min-width: 1180.02px), (min-width: 900.02px) and (min-aspect-ratio: 801/1000)");
    var deep = !weak && !!img.getAnimations && !!pic.after && !!document.createElement("canvas").getContext;
    var YAW_SIGN = -1, PITCH_SIGN = 1;
    var YS = [-6, -3, 0, 3, 6], PS = [-3, 0, 3];
    var tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    var gy = 0, gp = 0, cy = 0, cp = 0, gx = 0, gazeY = 0, ex = 0, ey = 0, drawn = "";
    var state = 0, head = null, cnv = null, gl = null, gpu = null, load = null, geo = null;
    // state: 0 нет, 1 грузится, 2 готово, 3 не вышло

    function intro() { return hero.classList.contains("is-intro"); }

    function drop() {                                                      // убрать эффект — остаётся обычное фото
      var old = gl, g = gpu;
      gl = gpu = null;
      if (load && load.field) load.field.onload = load.field.onerror = load.eyes.onload = load.eyes.onerror = load.photo.onload = load.photo.onerror = null;
      load = null;
      if (old) {
        try {
          if (g) {
            if (g.photo) old.deleteTexture(g.photo);
            if (g.field) old.deleteTexture(g.field);
            if (g.eyes) old.deleteTexture(g.eyes);
            if (g.buffer) old.deleteBuffer(g.buffer);
            if (g.program) old.deleteProgram(g.program);
            if (g.vertex) old.deleteShader(g.vertex);
            if (g.fragment) old.deleteShader(g.fragment);
          }
          var ext = old.getExtension("WEBGL_lose_context");
          if (ext) ext.loseContext();
        } catch (e) {}
      }
      if (head) head.remove();
      head = cnv = null;
      drawn = "";
      if (state !== 3) state = 0;
    }

    function fail(mine) {
      if (mine && load !== mine) return;
      state = 3;
      drop();
    }

    function build() {
      var src = img.currentSrc;
      if (!deep || state || !src || !desk.matches || src.indexOf("-s.") !== -1) return;
      state = 1;
      var xl = src.indexOf("-xl") !== -1, mine = { src: src, field: new Image(), eyes: new Image(), photo: new Image(), left: 3, loaded: false };
      geo = xl
        ? { xl: true, nw: 3072, nh: 2240, x: 1802, y: 180, s: 880 }
        : { xl: false, nw: 1536, nh: 1120, x: 901, y: 90, s: 440 };
      load = mine;
      [mine.field, mine.eyes, mine.photo].forEach(function (im) {
        im.decoding = "async";
        im.onerror = function () { fail(mine); };
        im.onload = function () {
          function done() {
            if (load !== mine || state !== 1) return;
            if (--mine.left) return;
            mine.loaded = true;
            ready(mine);
          }
          if (im.decode) im.decode().then(done, function () { fail(mine); });
          else done();
        };
      });
      mine.field.src = src.replace(/[^\/]*$/, "") + "golova/polya.png";
      mine.eyes.src = src.replace(/[^\/]*$/, "") + "golova/glaza.png";
      // 6.12: копия фото без srcset — у неё naturalWidth = настоящие пиксели файла (у img из srcset Chrome даёт 1280 вместо 3072)
      mine.photo.src = src;
    }

    function ready(mine) {
      if (state !== 1 || load !== mine || !mine.loaded) return;
      if (!desk.matches || img.currentSrc !== mine.src) { drop(); return; }
      if (!img.complete) return;                                           // дождаться загрузки самого фото
      if (!img.naturalWidth || !img.naturalHeight) { fail(mine); return; }
      if (mine.field.naturalWidth !== 640 || mine.field.naturalHeight !== 384 ||
          mine.eyes.naturalWidth !== 760 || mine.eyes.naturalHeight !== 320) {
        fail(mine);
        return;
      }
      if (intro()) { setTimeout(function () { ready(mine); }, 300); return; }

      try {
        head = document.createElement("div");
        head.className = "hero__head";
        head.setAttribute("aria-hidden", "true");
        cnv = document.createElement("canvas");
        cnv.width = cnv.height = geo.s;
        head.appendChild(cnv);

        gl = cnv.getContext("webgl", {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          preserveDrawingBuffer: true
        });
        if (!gl) throw new Error("WebGL недоступен");
        gpu = {};

        var context = gl;
        cnv.addEventListener("webglcontextlost", function () {
          if (gl === context) fail();
        });

        var precision = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
        var p = precision && precision.precision ? "highp" : "mediump";
        var vertexSource = [
          "attribute vec2 a_pos;",
          "varying " + p + " vec2 v_uv;",
          "void main() {",
          "  gl_Position = vec4(a_pos, 0.0, 1.0);",
          "  v_uv = vec2((a_pos.x + 1.0) * 0.5, (1.0 - a_pos.y) * 0.5);",
          "}"
        ].join("\n");
        var fragmentSource = [
          "precision " + p + " float;",
          "varying " + p + " vec2 v_uv;",
          "uniform sampler2D u_photo;",
          "uniform sampler2D u_field;",
          "uniform sampler2D u_eyes;",
          "uniform vec2 u_gaze;",
          "uniform vec2 u_c00;",
          "uniform vec2 u_c10;",
          "uniform vec2 u_c01;",
          "uniform vec2 u_c11;",
          "uniform vec2 u_mix;",
          "vec2 fieldAt(vec2 cell) {",
          "  vec2 uv = (cell * 128.0 + 0.5 + v_uv * 127.0) / vec2(640.0, 384.0);",
          "  return (texture2D(u_field, uv).rg * 255.0 - 128.0) * (0.35 / 880.0);",
          "}",
          "vec2 eyeAt(vec2 cell, vec2 e) {",
          "  vec2 uv = (cell * vec2(380.0, 160.0) + 0.5 + e * vec2(379.0, 159.0)) / vec2(760.0, 320.0);",
          "  return (texture2D(u_eyes, uv).rg * 255.0 - 128.0) * 0.12;",
          "}",
          "void main() {",
          "  vec2 f0 = mix(fieldAt(u_c00), fieldAt(u_c10), u_mix.x);",
          "  vec2 f1 = mix(fieldAt(u_c01), fieldAt(u_c11), u_mix.x);",
          "  vec2 shift = mix(f0, f1, u_mix.y);",
          "  vec2 q = v_uv + shift;",
          "  vec2 e = (q * 880.0 - vec2(250.0, 370.0)) / vec2(380.0, 160.0);",
          "  if (e.x >= 0.0 && e.x <= 1.0 && e.y >= 0.0 && e.y <= 1.0) {",
          "    vec2 ds = max(u_gaze.x, 0.0) * eyeAt(vec2(0.0, 0.0), e) + max(-u_gaze.x, 0.0) * eyeAt(vec2(1.0, 0.0), e)",
          "      + max(u_gaze.y, 0.0) * eyeAt(vec2(0.0, 1.0), e) + max(-u_gaze.y, 0.0) * eyeAt(vec2(1.0, 1.0), e);",
          "    q += ds / 880.0;",
          "  }",
          "  gl_FragColor = vec4(texture2D(u_photo, q).rgb, 1.0);",
          "}"
        ].join("\n");

        function shader(type, source) {
          var sh = gl.createShader(type);
          if (!sh) throw new Error("Не удалось создать шейдер");
          if (type === gl.VERTEX_SHADER) gpu.vertex = sh;
          else gpu.fragment = sh;
          gl.shaderSource(sh, source);
          gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error("Ошибка шейдера");
          return sh;
        }

        gpu.vertex = shader(gl.VERTEX_SHADER, vertexSource);
        gpu.fragment = shader(gl.FRAGMENT_SHADER, fragmentSource);
        gpu.program = gl.createProgram();
        if (!gpu.program) throw new Error("Не удалось создать программу");
        gl.attachShader(gpu.program, gpu.vertex);
        gl.attachShader(gpu.program, gpu.fragment);
        gl.linkProgram(gpu.program);
        if (!gl.getProgramParameter(gpu.program, gl.LINK_STATUS)) throw new Error("Ошибка программы");
        gl.useProgram(gpu.program);

        gpu.buffer = gl.createBuffer();
        if (!gpu.buffer) throw new Error("Не удалось создать буфер");
        gl.bindBuffer(gl.ARRAY_BUFFER, gpu.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
          -1, -1, 1, -1, -1, 1, 1, 1
        ]), gl.STATIC_DRAW);
        var pos = gl.getAttribLocation(gpu.program, "a_pos");
        if (pos < 0) throw new Error("Не найдены координаты");
        gl.enableVertexAttribArray(pos);
        gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);

        function texture(unit, source) {
          var tex = gl.createTexture();
          if (!tex) throw new Error("Не удалось создать текстуру");
          if (unit === 0) gpu.photo = tex;
          else if (unit === 1) gpu.field = tex;
          else gpu.eyes = tex;
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        }

        var photo = document.createElement("canvas");
        photo.width = photo.height = geo.s;
        var ctx = photo.getContext("2d");
        if (!ctx) throw new Error("Не удалось подготовить фото");
        var raw = mine.photo, kx = raw.naturalWidth / geo.nw, ky = raw.naturalHeight / geo.nh;
        if (!kx || !ky) throw new Error("Фото без размеров");
        ctx.drawImage(raw, geo.x * kx, geo.y * ky, geo.s * kx, geo.s * ky, 0, 0, geo.s, geo.s);

        texture(0, photo);
        texture(1, mine.field);
        texture(2, mine.eyes);
        gl.uniform1i(gl.getUniformLocation(gpu.program, "u_photo"), 0);
        gl.uniform1i(gl.getUniformLocation(gpu.program, "u_field"), 1);
        gl.uniform1i(gl.getUniformLocation(gpu.program, "u_eyes"), 2);
        gpu.gaze = gl.getUniformLocation(gpu.program, "u_gaze");
        gpu.c00 = gl.getUniformLocation(gpu.program, "u_c00");
        gpu.c10 = gl.getUniformLocation(gpu.program, "u_c10");
        gpu.c01 = gl.getUniformLocation(gpu.program, "u_c01");
        gpu.c11 = gl.getUniformLocation(gpu.program, "u_c11");
        gpu.mix = gl.getUniformLocation(gpu.program, "u_mix");
        gl.viewport(0, 0, geo.s, geo.s);
        if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw new Error("Ошибка WebGL");

        pic.after(head);
        sync();
        head.style.translate = img.style.translate;
        place();
        state = 2;
        drawn = "";
        draw();
        if (!raf) raf = requestAnimationFrame(step);
      } catch (e) {
        fail(mine);
      }
    }

    function sync() {                                                      // одно «дыхание» у фото и canvas: общий старт
      var a0 = img.getAnimations()[0], a = head && head.getAnimations()[0];
      if (!a0 || !a) return;
      if (a0.startTime != null) { if (a.startTime !== a0.startTime) a.startTime = a0.startTime; }
      else a.currentTime = a0.currentTime;                                 // фото ещё не стартовало — сверим в step()
    }

    function place() {                                                     // object-fit: cover + object-position: 100% 0
      if (!cnv) return;
      var w = head.clientWidth, h = head.clientHeight, k = Math.max(w / geo.nw, h / geo.nh), offX = w - geo.nw * k;
      cnv.style.left = (offX + geo.x * k) + "px";
      cnv.style.top = (geo.y * k) + "px";
      cnv.style.width = cnv.style.height = (geo.s * k) + "px";
    }

    function cell(list, v) {                                               // соседние позы и доля между ними
      var i = 0;
      while (i < list.length - 2 && v > list[i + 1]) i++;
      return [i, Math.min(1, Math.max(0, (v - list[i]) / (list[i + 1] - list[i])))];
    }

    function draw() {
      if (state !== 2 || !cnv || !gl) return;
      var zero = cy === 0 && cp === 0 && ex === 0 && ey === 0;
      cnv.style.visibility = zero ? "hidden" : "";
      var key = cy + "," + cp + "," + ex + "," + ey;
      if (key === drawn) return;
      drawn = key;
      if (zero) return;

      try {
        var a = cell(YS, cy), b = cell(PS, cp);
        gl.uniform2f(gpu.c00, a[0], b[0]);
        gl.uniform2f(gpu.c10, a[0] + 1, b[0]);
        gl.uniform2f(gpu.c01, a[0], b[0] + 1);
        gl.uniform2f(gpu.c11, a[0] + 1, b[0] + 1);
        gl.uniform2f(gpu.mix, a[1], b[1]);
        gl.uniform2f(gpu.gaze, ex, ey);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) fail();
      } catch (e) {
        fail();
      }
    }

    function step() {
      if (intro()) { raf = 0; return; }
      var end = Number(hero.dataset.introEnd), progress = end ? Math.min(1, Math.max(0, (performance.now() - end) / 1500)) : 1;
      var strength = progress * progress * (3 - 2 * progress);
      x += (tx * strength - x) * 0.07; y += (ty * strength - y) * 0.07;
      var t = x.toFixed(2) + "px " + y.toFixed(2) + "px", more = progress < 1 || Math.abs(tx * strength - x) + Math.abs(ty * strength - y) > 0.05;
      img.style.translate = t;
      if (state === 2 && head) {
        head.style.translate = t;
        sync();
        var targetY = gy * strength, targetP = gp * strength, targetX = gx * strength, targetEyeY = gazeY * strength;
        cy += (targetY - cy) * 0.06; cp += (targetP - cp) * 0.06;
        ex += (targetX - ex) * 0.16; ey += (targetEyeY - ey) * 0.16;
        if (Math.abs(targetY - cy) + Math.abs(targetP - cp) > 0.02 || Math.abs(targetX - ex) + Math.abs(targetEyeY - ey) > 0.002) more = true;
        else { cy = targetY; cp = targetP; ex = targetX; ey = targetEyeY; }
        draw();
      }
      raf = more ? requestAnimationFrame(step) : 0;
    }

    document.addEventListener("pointermove", function (e) {
      if (intro() || heroPhone.matches) return;
      if (window.scrollY > innerHeight) return;
      build();
      var fx = e.clientX / innerWidth - 0.5, fy = e.clientY / innerHeight - 0.5;
      tx = -fx * 16 * remK(); ty = -fy * 8 * remK();   // К20: сдвиг фото за мышью растёт вместе с корнем (на ноутбуке 1536 K = 1 — как было)
      gy = Math.max(-6, Math.min(6, YAW_SIGN * fx * 12));
      gp = Math.max(-3, Math.min(3, PITCH_SIGN * fy * 6));
      if (geo && desk.matches) {
        var r, eyeX, eyeY;
        if (cnv) {
          r = cnv.getBoundingClientRect();
          eyeX = r.left + r.width * 435 / 880; eyeY = r.top + r.height * 445 / 880;
        } else {
          r = img.getBoundingClientRect();
          var k = Math.max(r.width / geo.nw, r.height / geo.nh);
          eyeX = r.right - geo.nw * k + (geo.x + geo.s * 435 / 880) * k;
          eyeY = r.top + (geo.y + geo.s * 445 / 880) * k;
        }
        gx = Math.max(-1, Math.min(1, (e.clientX - eyeX) / (innerWidth * 0.35)));
        gazeY = Math.max(-0.6, Math.min(0.8, (eyeY - e.clientY) / (innerHeight * 0.45)));
      }
      if (!raf) raf = requestAnimationFrame(step);
    }, { passive: true });

    window.addEventListener("resize", function () {
      if (geo && state && (img.currentSrc.indexOf("-xl") !== -1) !== geo.xl) {
        drop();
        state = 0;
        return;
      }
      place();
    });

    img.addEventListener("load", function () {                              // currentSrc может смениться после resize
      if (geo && state && (img.currentSrc.indexOf("-xl") !== -1) !== geo.xl) {
        drop();
        state = 0;
        return;
      }
      if (state === 1 && load) {
        if (img.currentSrc !== load.src) drop();
        else ready(load);
      }
    });
    img.addEventListener("error", function () {
      if (state === 1 && load) fail(load);
    });

    function onPhone() {
      if (!desk.matches) drop();
      if (heroPhone.matches) { tx = ty = x = y = gy = gp = cy = cp = gx = gazeY = ex = ey = 0; img.style.translate = ""; }   // К18: окно стало «телефоном» — фото снова неподвижно
    }
    if (desk.addEventListener) desk.addEventListener("change", onPhone);
    else if (desk.addListener) desk.addListener(onPhone);

    window.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      tx = ty = x = y = gy = gp = cy = cp = gx = gazeY = ex = ey = 0;
      img.style.translate = "";
      if (head) { head.style.translate = ""; drawn = ""; draw(); }
    });
  });

  // ---------- вступление девушки на первом экране ----------
  safe(function () {
    var hero = $(".hero"), img = $(".hero__photo img"), photoBox = $(".hero__photo");
    if (!hero || !img || !photoBox || reduce || calm || weak || perf < 2 ||
        typeof HTMLVideoElement === "undefined" || window.scrollY > innerHeight / 2 || heroPhone.matches) return;   // телефон — без ролика (К18): его даже не загружаем
    var active = false;
    function start() {
      if (active || window.scrollY > innerHeight / 2 || heroPhone.matches) return;
      active = true;
      hero.classList.add("is-intro");
      img.style.translate = "";
      var video = document.createElement("video"), canvas, ctx, layer, frame = 0, videoFrames = false;
      var done = false, started = false, timer;
      try {
        canvas = document.createElement("canvas");
        ctx = canvas.getContext("2d");
      } catch (e) { ctx = null; }
      if (ctx) {
        canvas.className = "hero__intro";
        canvas.setAttribute("aria-hidden", "true");
        video.className = "hero__intro-src";
        layer = canvas;
      } else {
        canvas = null;
        video.className = "hero__intro";
        layer = video;
      }
      video.muted = true;
      video.setAttribute("muted", "");
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.preload = "auto";
      video.setAttribute("aria-hidden", "true");
      video.tabIndex = -1;
      video.disablePictureInPicture = true;
      // крупный показ (большой или чёткий экран) и не медленная сеть — ролик 1672 px, иначе 836 px
      var src0 = img.currentSrc || img.src, r0 = img.getBoundingClientRect(), net = navigator.connection || {};
      var px = 836 * (src0.indexOf("-s.") !== -1 ? r0.width / 768 : Math.max(r0.width / 1536, r0.height / 1120)) * (window.devicePixelRatio || 1);
      var big = px > 1000 && !net.saveData && !/2g|3g/.test(net.effectiveType || "");
      video.src = new URL(big ? "devushka-intro-v16-2k.mp4" : "devushka-intro-v16.mp4", src0).href;
      photoBox.appendChild(video);
      if (canvas) photoBox.appendChild(canvas);
      function place() {
        var p = photoBox.getBoundingClientRect(), r = img.getBoundingClientRect();
        var k, left, top;
        if ((img.currentSrc || img.src).indexOf("-s.") !== -1) {
          k = r.width / 768;
          left = r.left - p.left + (700 - 768) * k;
          top = r.top - p.top - 96 * k;
        } else {
          k = Math.max(r.width / 1536, r.height / 1120);
          left = r.right - p.left - 836 * k;
          top = r.top - p.top;
        }
        [video, canvas].forEach(function (el) {
          if (!el) return;
          el.style.left = left + "px";
          el.style.top = top + "px";
          el.style.width = el.style.height = 836 * k + "px";
        });
        if (canvas && video.videoWidth) {
          var size = Math.max(1, Math.min(video.videoWidth, Math.round(836 * k * (window.devicePixelRatio || 1))));
          if (canvas.width !== size || canvas.height !== size) {
            canvas.width = canvas.height = size;
            ctx.imageSmoothingQuality = "high";
            paint();
          }
        }
      }
      function paint() {
        if (!ctx || video.readyState < 2 || !video.videoWidth) return;
        try {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          layer.classList.add("is-on");
        } catch (e) {
          canvas.remove();
          canvas = ctx = null;
          video.className = "hero__intro";
          layer = video;
          layer.classList.add("is-on");
        }
      }
      function nextFrame() {
        frame = 0;
        if (done || !ctx) return;
        place();
        paint();
        if (!ctx) return;
        videoFrames = typeof video.requestVideoFrameCallback === "function";
        frame = videoFrames ? video.requestVideoFrameCallback(nextFrame) : requestAnimationFrame(nextFrame);
      }
      function finish() {
        if (done) return;
        done = true;
        clearTimeout(timer);
        window.removeEventListener("resize", place);
        document.removeEventListener("visibilitychange", tryPlay);
        if (frame) {
          if (videoFrames && video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frame);
          else if (!videoFrames) cancelAnimationFrame(frame);
        }
        layer.classList.remove("is-on");
        setTimeout(function () {
          if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
          if (video.parentNode) video.parentNode.removeChild(video);
          hero.dataset.introEnd = String(performance.now());
          hero.classList.remove("is-intro");
          active = false;
        }, 950);
      }
      function tryPlay() {
        // play() сразу, не ждём canplaythrough: iPhone без вызова play() ролик не грузит, и вступление «застряло» бы
        if (done || started || document.hidden) return;
        started = true;
        document.removeEventListener("visibilitychange", tryPlay);
        place();
        timer = setTimeout(finish, 6000);                                   // за 6 с не заиграл (медленная сеть) — без вступления
        try {
          var result = video.play();
          if (result && result.catch) result.catch(finish);
        } catch (e) { finish(); }
      }
      video.addEventListener("canplaythrough", tryPlay);
      video.addEventListener("playing", function () {
        if (done) return;
        clearTimeout(timer);
        timer = setTimeout(finish, ((video.duration || 8) + 3) * 1000);    // застрял посреди ролика — плавно вернуть фото
        if (!ctx) video.classList.add("is-on");
        else if (!frame) nextFrame();
      });
      video.addEventListener("ended", function () { paint(); finish(); });
      video.addEventListener("error", finish);
      window.addEventListener("resize", place);
      document.addEventListener("visibilitychange", tryPlay);
      tryPlay();
    }
    start();
    window.addEventListener("pageshow", function (e) {
      if (e.persisted && !active) start();
    });
  });

  // ---------- меню на телефоне ----------
  safe(function () {
    var burger = $(".burger"), nav = $("#nav");
    if (!burger || !nav) return;
    function setOpen(open) {
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? X.menuClose : X.menuOpen);
      nav.classList.toggle("is-open", open);
    }
    // Каждый раз открываем меню с первого действия, включая повторное открытие с клавиатуры.
    var bar = burger.closest(".topbar");
    burger.addEventListener("click", function () {
      var open = burger.getAttribute("aria-expanded") !== "true";
      setOpen(open);
      if (open) {
        nav.scrollTop = 0;
        var links = $$('a[href],button:not([disabled])', nav);
        var first = links.find(function (item) {return item.getClientRects().length && getComputedStyle(item).visibility === "visible";});
        if (first) first.focus({preventScroll:true});
      }
    });
    document.addEventListener("focusin", function (e) {
      if (bar && burger.getAttribute("aria-expanded") === "true" && !bar.contains(e.target)) setOpen(false);
    });
    nav.addEventListener("click", function (e) { if (e.target.closest("a, [data-open-apply]")) setOpen(false); });   // К16: кнопка «Pieteikties» в меню закрывает меню и открывает окно заявки
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && burger.getAttribute("aria-expanded") === "true") { setOpen(false); burger.focus(); } });
    document.addEventListener("click", function (e) { if (!e.target.closest(".topbar")) setOpen(false); });
  });

  // ---------- «путь по уровням»: игра с кнопками. Страница листается как обычно, прокрутка не захватывается ----------
  // Лестница доступна при любом режиме. Без JavaScript остаются статичная лестница и список; в спокойных режимах — кнопки, но без прыжков.
  // Сцена: 3D (journey3d.js, только на мощных компьютерах) или плоская CSS-сцена на остальных устройствах.
  safe(function () {
    var sec = $("#journey");
    if (!sec) return;
    var journeyMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function stillJourney() { return journeyMotion.matches || document.documentElement.classList.contains("calm"); }
    var J = X.j, list = $("[data-journey-list]", sec), stage = $("[data-journey-stage]", sec), main = $(".journey__main", sec), links = $(".journey__links", sec);
    if (!list || !stage || !main) return;
    var steps = $$("[data-step]", list).map(function (li) { return { n: $("b", li).textContent, t: $("span", li).textContent }; });
    var N = steps.length;
    if (N < 2) return;
    function mk(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
    var idx = 0, subs = [];

    // --- плоская сцена: платформы, фигурка, шапочка, конфетти ---
    var fb = $(".journey__fallback", stage), pawn = mk("div", "jpawn"), conf = mk("div", "jconf"), plats = [];
    stage.style.setProperty("--jn", N - 1);   // К16: шагов стало 5 — лесенка растягивается на ту же ширину и высоту, что раньше 9
    pawn.appendChild(mk("i"));
    steps.forEach(function (s, i) {
      var p = mk("i", "jp" + (i === N - 1 ? " jp--end" : ""));
      p.style.setProperty("--i", i); p.style.setProperty("--h", (266 - 86 * i / (N - 1)).toFixed(0));
      p.appendChild(mk("u", "", s.n)); fb.appendChild(p); plats.push(p);
    });
    fb.insertAdjacentHTML("beforeend", '<svg class="jcap" viewBox="0 0 64 48"><path d="M32 4 62 18 32 32 2 18z" fill="#15102b"/><path d="M14 26v9c0 7 36 7 36 0v-9L32 34z" fill="#2c2160"/><path d="M58 19v15" stroke="#ffc94a" stroke-width="3"/><circle cx="58" cy="37" r="3.5" fill="#ffc94a"/></svg>');
    fb.appendChild(pawn); fb.appendChild(conf);
    function confetti() {
      if (stage.classList.contains("has-3d")) return;                  // в 3D конфетти рисует сама сцена
      var pal = ["#ef0081", "#7ff9f4", "#ffd84a", "#8733fb", "#ffffff"];
      conf.textContent = "";
      for (var k = 0; k < 18; k++) {
        var s = mk("s"), a = (k / 18) * Math.PI * 2 + Math.random() * 0.4, d = 40 + Math.random() * 90;
        s.style.setProperty("--c", pal[k % pal.length]);
        s.style.setProperty("--dx", (Math.cos(a) * d * remK()).toFixed(0) + "px"); s.style.setProperty("--dy", ((Math.sin(a) * d * 0.7 + 60 + Math.random() * 50) * remK()).toFixed(0) + "px");
        s.style.setProperty("--r", ((Math.random() - 0.5) * 720).toFixed(0) + "deg");
        conf.appendChild(s);
      }
      setTimeout(function () { conf.textContent = ""; }, 1700);
    }

    // --- панель управления ---
    var game = mk("div", "journey__game"), hint = mk("p", "sr-only", J.hint);
    game.setAttribute("role", "group"); game.setAttribute("aria-labelledby", "journey-h"); game.setAttribute("aria-describedby", "journey-hint"); hint.id = "journey-hint";
    var live = mk("div", "journey__live"), count = mk("p", "journey__count"), card = mk("div", "journey__card"), num = mk("b", "journey__num"), txt = mk("p", "journey__txt");
    live.setAttribute("aria-live", "polite"); live.setAttribute("aria-atomic", "true"); num.setAttribute("aria-hidden", "true");
    card.appendChild(num); card.appendChild(txt); live.appendChild(count); live.appendChild(card);
    var dots = mk("div", "journey__dots"), dotEls = steps.map(function (s, i) {
      var b = mk("button", "journey__dot", s.n); b.type = "button"; b.setAttribute("aria-label", J.dot(i + 1, s.t));
      b.addEventListener("click", function () { go(i); }); dots.appendChild(b); return b;
    });
    // К18 (11.12, Ричард): кнопок «Назад / Дальше» и ссылок под лестницей нет — только ступени и цифры 1–4 ★ (на них и на сами ступени можно нажать)
    var reward = mk("div", "journey__reward"), rh = mk("b", "", J.finHead), rp = mk("p", "", J.finText), rb = mk("div", "btns"), ra = mk("button", "btn btn--primary btn--sm", J.apply), rl = mk("a", "link", J.how);
    ra.type = "button"; ra.setAttribute("data-open-apply", ""); rl.href = "#ka-iestaties"; reward.hidden = true;
    rb.appendChild(ra); rb.appendChild(rl); reward.appendChild(rh); reward.appendChild(rp); reward.appendChild(rb);
    // К18: блок «Финиш» с кнопкой и ссылкой тоже не показываем — только лестница (Денис: «оставить только лестницу»)
    [hint, live, dots].forEach(function (e) { game.appendChild(e); });

    // К21: цель меняется сразу, а окно ждёт приземления. Запускаем ожидание только из go().
    var pop = $("#rzpop", sec), prizeTimer = 0;
    if (pop && typeof pop.showModal !== "function") pop = null;
    var prizeImg = pop && $("img", pop), starDot = dotEls[N - 1];
    function labelStar() {
      var available = pop && !pop.hidden;
      starDot.setAttribute("aria-label", J.dot(N, steps[N - 1].t) + (available ? " " + J.prizeDialog : ""));
      if (available) { starDot.setAttribute("aria-haspopup", "dialog"); starDot.setAttribute("aria-controls", pop.id); }
      else { starDot.removeAttribute("aria-haspopup"); starDot.removeAttribute("aria-controls"); }
    }
    function inJourneyView() {
      var r = sec.getBoundingClientRect();
      return !document.hidden && r.bottom > 0 && r.top < window.innerHeight;
    }
    function openAfterTravel() {
      if (!inJourneyView()) { cancelPrize(); return; }
      openPrize();
    }
    function cancelPrize() {
      clearTimeout(prizeTimer);
      prizeTimer = 0;
    }
    function openPrize() {
      cancelPrize();
      if (!pop || pop.hidden || pop.open || idx !== N - 1 || (dlg && dlg.open)) return;
      refreshCycleDates();
      pop.showModal();
      document.documentElement.classList.add("rzpop-open");
    }
    function waitForPrize(dist) {
      if (stillJourney()) { openAfterTravel(); return; }
      if (stage.classList.contains("has-3d")) {
        var hops = ctl.hopsLeft ? ctl.hopsLeft() : 0, deadline = Date.now() + 20000;
        if (!hops) { openAfterTravel(); return; }
        function recheck() {
          if (!inJourneyView() || Date.now() >= deadline) { cancelPrize(); return; }
          if (!stage.classList.contains("has-3d") || !ctl.hopsLeft || !ctl.hopsLeft()) { openAfterTravel(); return; }
          prizeTimer = setTimeout(recheck, 300);
        }
        // При низкой частоте кадров время таймера не означает, что фигурка уже приземлилась.
        prizeTimer = setTimeout(recheck, 600 * hops + 1000);
      } else {
        var duration = parseFloat(pawn.style.getPropertyValue("--hd"));
        prizeTimer = setTimeout(function () {
          if (stage.classList.contains("has-3d")) waitForPrize(dist);  // 3D успела загрузиться во время прыжка
          else openAfterTravel();
        }, duration * 1000 + 250);
      }
    }
    if (pop) {
      labelStar();
      document.addEventListener("focusin", function (e) {
        if (prizeTimer && !sec.contains(e.target)) cancelPrize();
      });
      pop.addEventListener("click", function (e) {
        // Закрываем до обработчика заявки на document. Клик по подложке приходит на сам dialog.
        if (e.target === pop || e.target.closest(".rzpop__close, [data-open-apply]")) pop.close();
      });
      pop.addEventListener("close", function () {
        if (pop.open) return;
        document.documentElement.classList.remove("rzpop-open");
        if (!dlg || !dlg.open) dotEls[N - 1].focus();
      });
      // Акция может закончиться, пока окно открыто.
      new MutationObserver(function () {
        labelStar();
        if (!pop.hidden) return;
        cancelPrize();
        if (pop.open) pop.close();
      }).observe(pop, { attributes: true, attributeFilter: ["hidden"] });
    }

    function render(dir, dist, animate) {
      var last = idx === N - 1;
      count.textContent = J.count(idx + 1, N); num.textContent = steps[idx].n; txt.textContent = steps[idx].t;
      card.classList.toggle("is-star", last);
      dotEls.forEach(function (b, k) {
        b.classList.toggle("is-active", k === idx); b.classList.toggle("is-done", k < idx);
        if (k === idx) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
      reward.hidden = !last;
      plats.forEach(function (p, k) { p.classList.toggle("on", k <= idx); p.classList.toggle("is-cur", k === idx); });
      stage.classList.toggle("is-end", last);
      pawn.style.setProperty("--hd", Math.min(1.1, 0.42 + 0.1 * Math.max(0, dist - 1)).toFixed(2) + "s");
      stage.style.setProperty("--k", idx);
      if (animate && !stillJourney()) {
        card.style.setProperty("--sx", dir > 0 ? "1rem" : "-1rem");
        card.classList.remove("is-swap"); pawn.classList.remove("hop");
        void card.offsetWidth;
        card.classList.add("is-swap"); pawn.classList.add("hop");
        if (last) confetti();
      }
      ctl.index = idx;
      subs.forEach(function (fn) { fn(idx); });
    }
    function go(i) {
      i = Math.max(0, Math.min(N - 1, i));
      if (prizeImg && !pop.hidden) { prizeImg.loading = "eager"; prizeImg = null; }
      if (i === idx) {
        if (i === N - 1 && !prizeTimer) {
          if (stage.classList.contains("has-3d") && ctl.hopsLeft && ctl.hopsLeft() > 0) waitForPrize(0);
          else openPrize();
        }
        return;
      }
      cancelPrize();
      var dir = i > idx ? 1 : -1, dist = Math.abs(i - idx);
      idx = i; render(dir, dist, true);
      if (idx === N - 1 && pop && !pop.hidden) waitForPrize(dist);
    }
    // К18: нажатие на ступень плоской сцены (телефон, планшет, слабые ПК) — ботик идёт к ней; в 3D то же делает journey3d.js через ctl.go
    plats.forEach(function (p, k) { p.addEventListener("click", function () { go(k); }); });

    // клавиши ← → Home End, пока фокус на кнопках блока
    game.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var to = e.key === "ArrowRight" ? idx + 1 : e.key === "ArrowLeft" ? idx - 1 : e.key === "Home" ? 0 : e.key === "End" ? N - 1 : null;
      if (to === null) return;
      e.preventDefault();
      if (to >= 0 && to < N && to !== idx) go(to);
      if (e.target.classList && e.target.classList.contains("journey__dot")) dotEls[idx].focus();
    });
    // свайп или перетаскивание по сцене и по карточке (вертикальная прокрутка страницы не трогается)
    [stage, card].forEach(function (el) {
      var id = null, x0 = 0, y0 = 0;
      el.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" && e.button !== 0) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; });
      el.addEventListener("pointerup", function (e) {
        if (e.pointerId !== id) return;
        id = null;
        var dx = e.clientX - x0, dy = e.clientY - y0;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) go(idx + (dx < 0 ? 1 : -1));
      });
      el.addEventListener("pointercancel", function () { id = null; });
    });

    // доступ для 3D-сцены: она берёт текущий шаг отсюда
    var ctl = { n: N, index: 0, subscribe: function (fn) { subs.push(fn); fn(idx); }, go: function (i) { go(i); } };
    ctl.landed = function () { if (prizeTimer && stage.classList.contains("has-3d")) openAfterTravel(); };
    window.brivJourney = ctl;
    main.insertBefore(game, links || null);
    if (links) game.appendChild(links);
    render(1, 0, false);
    sec.classList.add("is-game");
  });

  // ---------- крупные цифры: отсчёт от нуля, когда блок появился на экране ----------
  safe(function () {
    var els = $$(".stats__grid b");
    if (!els.length || reduce || calm || !("IntersectionObserver" in window)) return;
    function run(el) {
      var txt = el.textContent, m = txt.match(/(\d+(?:[.,]\d+)?)/);
      if (!m) return;
      var raw = m[1], target = parseFloat(raw.replace(",", ".")), dec = (raw.split(/[.,]/)[1] || "").length, comma = raw.indexOf(",") > -1;
      var pre = txt.slice(0, m.index), post = txt.slice(m.index + raw.length), t0 = null, dur = 900;
      el.parentNode.setAttribute("aria-label", txt + " " + (el.nextElementSibling ? el.nextElementSibling.textContent : ""));
      function frame(ts) {
        if (t0 === null) t0 = ts;
        var k = Math.min(1, (ts - t0) / dur), v = (target * (1 - Math.pow(1 - k, 3))).toFixed(dec);
        el.textContent = pre + (comma ? v.replace(".", ",") : v) + post;
        if (k < 1) requestAnimationFrame(frame); else el.textContent = txt;
      }
      requestAnimationFrame(frame);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } });
    }, { threshold: 0.6 });
    els.forEach(function (el) { io.observe(el); });
  });


  // ---------- значки первого экрана и карточки учителей реагируют на указатель ----------
  safe(function () {
    if (!finePointer || reduce || calm || perf < 3) return;       // наклон за указателем — только на мощном уровне
    $$(".teacher").forEach(function (card) {
      var fig = $(".teacher__fig", card);
      card.addEventListener("pointermove", function (e) {
        var r = fig.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        fig.style.setProperty("--ry", (x * 10).toFixed(2) + "deg");
        fig.style.setProperty("--rx", (-y * 10).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", function () { fig.style.removeProperty("--rx"); fig.style.removeProperty("--ry"); });
    });
  });

  // ---------- таймер: считает отрезками (CONFIG → PROMO_CYCLE_DAYS); дошёл до нуля — начинается следующий, но не дальше конца акции ----------
  function timerEnd(el) {
    var until = new Date(el.dataset.until).getTime(), first = new Date(el.dataset.cycleEnd).getTime();
    var len = (parseInt(el.dataset.cycleDays, 10) || 0) * 86400000, now = Date.now(), end = first;
    if (!len || isNaN(first)) return until;
    if (now >= first) end = first + (Math.floor((now - first) / len) + 1) * len;
    return Math.min(end, until);
  }


  // Дата в обеих карточках розыгрыша синхронизирована с отсчётом, в календаре Риги.
  var cycleDates = $$("[data-cycle-date]"), rigaDate;
  function refreshCycleDates() {
    if (!rigaDate) return;
    var lv = (document.documentElement.lang || "lv").indexOf("ru") !== 0;
    var M = lv ? ["janvārim", "februārim", "martam", "aprīlim", "maijam", "jūnijam", "jūlijam", "augustam", "septembrim", "oktobrim", "novembrim", "decembrim"]
               : ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
    cycleDates.forEach(function (el) {
      var end = timerEnd(el); if (isNaN(end) || el.dataset.shownEnd === String(end)) return;
      var day, month;
      rigaDate.formatToParts(new Date(end)).forEach(function (part) {
        if (part.type === "day") day = Number(part.value);
        if (part.type === "month") month = Number(part.value);
      });
      if (!day || !month) return;
      el.textContent = day + (lv ? ". " : " ") + M[month - 1];
      el.dataset.shownEnd = String(end);
    });
  }
  safe(function () {
    if (!cycleDates.length || typeof Intl === "undefined") return;
    rigaDate = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Riga", day: "numeric", month: "numeric" });
    if (typeof rigaDate.formatToParts !== "function") { rigaDate = null; return; }
    refreshCycleDates();
    var cycleTimer = setInterval(function () {
      refreshCycleDates();
      if (cycleDates.every(function (el) {
        var until = new Date(el.dataset.until).getTime(); return isNaN(until) || until <= Date.now();
      })) { clearInterval(cycleTimer); document.removeEventListener("visibilitychange", refreshCycleDates); }
    }, 5000);
    document.addEventListener("visibilitychange", refreshCycleDates);
  });

  // ---------- первый экран: плашка со снежинкой. Дни; когда меньше суток — часы и минуты (без секунд). На телефоне только время ----------
  safe(function () {
    $$("[data-next]").forEach(function (a) {
      var em = $("[data-next-left]", a), timer, shown = "";
      function draw() {
        var until = new Date(a.dataset.until).getTime();
        if (isNaN(until) || until - Date.now() <= 0) {                     // акция кончилась: убираем и обещание розыгрыша
          a.hidden = true; $$("[data-promo-only]").forEach(function (el) { el.hidden = true; }); clearInterval(timer); document.removeEventListener("visibilitychange", draw); return;
        }
        var left = timerEnd(a) - Date.now(), min = Math.max(1, Math.floor(left / 60000));
        var time = left >= 86400000 ? X.nextDays(Math.floor(left / 86400000)) : X.nextHours(Math.floor(min / 60), min % 60);
        if (!em || time === shown) return;
        shown = time;
        em.innerHTML = '<span class="hero__next-time">' + time + '</span> <span class="hero__next-tail">' + X.nextTail + "</span>";
        a.setAttribute("aria-label", em.textContent);
      }
      draw();
      if (!a.hidden) {
        timer = setInterval(draw, 10000);
        document.addEventListener("visibilitychange", draw);
      }
    });
  });

  // ---------- кнопки: «перекат» текста при наведении (мышь, без «уменьшить анимацию») ----------
  safe(function () {
    if (!finePointer || reduce || calm) return;
    $$(".btn").forEach(function (b) {
      var t = b.textContent.trim();
      if (b.children.length || !t) return;
      var wrap = document.createElement("span"), inner = document.createElement("span");
      wrap.className = "roll"; inner.className = "roll__in"; inner.setAttribute("data-t", t); inner.textContent = t;
      b.textContent = ""; wrap.appendChild(inner); b.appendChild(wrap);
    });
  });

  // ---------- анимации появления и прокрутки (идеи сайта Ландо Норриса; в calm и при «меньше движения» не работают) ----------
  safe(function () {
    var root = document.documentElement;
    if (!root.classList.contains("rv")) return;                       // класс ставит маленький скрипт в <head>; без него всё просто видно
    if (reduce || calm || !("IntersectionObserver" in window)) { root.classList.remove("rv"); return; }
    root.classList.add("rv-ok");
    var vh = window.innerHeight, idx = new Map();
    var sel = ".feature, .perk, .steps li, .fee, .teacher, .docs-box, .price-card, .calc, .table-wrap, .stats__grid li, .faq details, .contact-list li, .grade, .prize, .footer__big, .garantija__list li, .garantija__note";
    var items = [], pending = [], headings = [];
    $$(sel).forEach(function (el) {
      if (el.closest("dialog") || el.closest("[hidden]")) return;
      if (el.getBoundingClientRect().top < vh * 0.96) return;        // уже на экране при загрузке — не прячем
      pending.push(el);
    });
    $$('[data-split="scroll"]').forEach(function (el) {
      headings.push({ el: el, onScreen: el.getBoundingClientRect().top < vh * 0.96 });
    });
    pending.forEach(function (el) {
      var p = el.parentNode, n = idx.get(p) || 0; idx.set(p, n + 1);
      el.setAttribute("data-rv", ""); el.style.setProperty("--d", Math.min(n, 5));
      items.push(el);
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target; io.unobserve(el); el.classList.add("is-in");
        if (el.hasAttribute("data-rv")) setTimeout(function () { el.removeAttribute("data-rv"); el.classList.remove("is-in"); el.style.removeProperty("--d"); }, 1500);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    headings.forEach(function (h) {   // заголовок на экране показываем сразу
      if (h.onScreen) h.el.classList.add("is-in", "rv-now"); else items.push(h.el);
    });
    items.forEach(function (el) { io.observe(el); });
  });

  // ---------- манифест: слова «загораются» по мере прокрутки ----------
  safe(function () {
    var p = $("[data-scrub]");
    if (!p || reduce || calm) return;
    var words = [];
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.nodeValue.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement("span"); s.className = "sw"; s.textContent = part; frag.appendChild(s); words.push(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(p);
    p.classList.add("sc");
    var lit = 0, ticking = false;
    function upd() {
      ticking = false;
      var r = p.getBoundingClientRect(), h = window.innerHeight;
      // A short, one-way emphasis: all words stay legible even before the highlight.
      var range = Math.max(90, Math.min(r.height * 0.72, h * 0.27));
      var k = Math.max(0, Math.min(1, (h * 0.86 - r.top) / range));
      var n = Math.round(k * words.length);
      scrollWrites.push(function () {
        if (n <= lit) return;
        for (var i = lit; i < n; i++) words[i].classList.add("on");
        lit = n;
      });
    }
    function schedule() { if (!ticking) { ticking = true; scrollSchedule(upd); } }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
  });

  // ---------- мышь: подсветка карточек ----------
  safe(function () {
    if (!finePointer || reduce || calm || perf < 3) return;       // подсветка карточек — только на мощном уровне
    $$(".fee, .perk, .price-card, .steps li").forEach(function (c) {
      if (c.closest("#ka-iestaties")) return;      // карточки фактов с иконками (.stats__grid li) сюда не входят: видимого «квадрата» вокруг иконки нет (12.12)
      c.classList.add("glow");
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty("--gx", (e.clientX - r.left) + "px"); c.style.setProperty("--gy", (e.clientY - r.top) + "px");
      }, { passive: true });
    });
  });

  // ---------- окно заявки ----------
  var dlg = $("#apply");
  safe(function () {
    if (!dlg) return;
    var lastFocus = null;
    function open(e) {
      if (e) e.preventDefault();
      if (typeof dlg.showModal !== "function") { location.href = ($("#pieteikties") ? "#pieteikties" : "kontakti.html"); return; }
      lastFocus = (e && e.target && e.target.closest && e.target.closest("[data-open-apply]")) || document.activeElement; if (lastFocus && lastFocus.closest && lastFocus.closest(".nav")) lastFocus = $(".burger") || lastFocus;   // К16: открыли из меню телефона — после закрытия фокус на кнопку меню (само меню уже закрыто)
      if (lastFocus && lastFocus.closest("#rzpop")) lastFocus = $("#journey .journey__dot:last-child");
      if (!dlg.open) { dlg.showModal(); document.documentElement.classList.add("apply-open"); }
      var first = $("input[name=name]", dlg);
      if (first && !dlg.querySelector(".lead-form.is-done")) setTimeout(function () { if (dlg.open) first.focus(); }, 60);
    }
    function close() { if (dlg.open) dlg.close(); }
    document.addEventListener("click", function (e) { if (e.target.closest("[data-open-apply]")) open(e); });
    // ушёл в WhatsApp или почту — окно закрываем, чтобы по возвращении страница не была заблокирована
    dlg.addEventListener("click", function (e) { if (e.target.closest('a[href^="https://wa.me"], a[href^="mailto:"]')) setTimeout(close, 400); });
    var quick = $("[data-quick-apply]");
    if (quick) {
      var quickPhone = $("input[name=tel]", quick);
      if (quickPhone) {
        function clearQuickError() {
          quickPhone.setCustomValidity(""); quickPhone.removeAttribute("aria-invalid");
        }
        quickPhone.addEventListener("input", clearQuickError);
        quickPhone.addEventListener("change", clearQuickError);
        bindPhoneFormat(quickPhone);
        quick.addEventListener("submit", function (e) {
          e.preventDefault();
          var phone = parseNationalPhone(quickPhone.value);
          if (phone.issue) {
            quickPhone.setAttribute("aria-invalid", "true");
            quickPhone.setCustomValidity(X[phone.issue]); quickPhone.reportValidity();
            return;
          }
          clearQuickError();
          quickPhone.value = groupNationalPhone(phone.number);
          var scope = typeof dlg.showModal === "function" ? dlg : $("#pieteikties");
          var form = scope && $(".lead-form", scope), target = form && $("input[name=tel]", form);
          if (target && !target.disabled) {
            if (form.classList.contains("is-done")) restoreLeadForm(form);
            target.value = quickPhone.value;
            target.dispatchEvent(new Event("input", { bubbles: true }));
          }
          open(e);
        });
        armForm(quick);
      }
    }
    $$("[data-close-apply]").forEach(function (b) { b.addEventListener("click", close); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var items = $$("a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])", dlg).filter(function (el) { return el.tabIndex >= 0 && el.getClientRects().length && !el.closest("[hidden]"); });
      if (!items.length) return;
      if (e.shiftKey && (document.activeElement === items[0] || !dlg.contains(document.activeElement))) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === items[items.length - 1]) { e.preventDefault(); items[0].focus(); }
    });
    dlg.addEventListener("close", function () {
      document.documentElement.classList.remove("apply-open");
      var f = $(".lead-form", dlg);
      if (f && f.classList.contains("is-done")) resetForm(f);
      else if (f && !$("button[type=submit]", f).disabled) clearLeadResult(f);   // старое «не удалось» не показываем при следующем открытии
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    });
  });

  // ---------- 404: из-за <base href="/"> ссылка «#saturs» вела бы на главную — фокус на содержимое переводим сами ----------
  safe(function () {
    if (!document.querySelector("base[href]")) return;
    $$('a[href="#saturs"]').forEach(function (a) {
      a.addEventListener("click", function (e) { var m = document.getElementById("saturs"); if (m) { e.preventDefault(); m.focus(); m.scrollIntoView(); } });
    });
  });

  // ---------- тихий снег: бледно «падает» на первом экране (белый) и по боковым полям широких экранов (серебристый) ----------
  // 4.12 по просьбе заказчика вместо √ π log … (рябили при чтении). Снежинки — рисунок-трафарет в CSS (.sf1–.sf3), не символ ❄:
  // на телефонах ❄ превращается в цветной эмодзи.
  // Слой лежит ПОД всем содержимым (под текстом, кнопками, логотипом и шапкой), не ловит указатель и не двигает вёрстку.
  // Уровни: 1 — нет; 2 — вдвое меньше снежинок, без реакции на мышь; 3 — все снежинки, мышь их слегка отталкивает.
  // На телефоне боковых полей нет: остаются только несколько снежинок на первом экране.
  safe(function () {
    if (reduce || calm || weak || perf < 2 || !("IntersectionObserver" in window)) return;
    var flakes = ["sf1", "sf2", "sf3"];
    var root = document.documentElement, hero = $(".hero"), main = $("main"), edges = document.createElement("div"), heroLayer;
    var particles = [], heroVisible = !!hero, frame = 0, pointerX = -1000, pointerY = -1000, lastTime = 0, resizeTimer = 0;
    var width = 0, height = 0, heroHeight = 0, gutter = 0, narrow = false, edgesOn = false, K = 1;   // K — коэффициент rem (К20)
    var nEdges = perf >= 3 ? 20 : 8, nHero = perf >= 3 ? 16 : 8;
    edges.className = "study-drift study-drift--edges";
    edges.setAttribute("aria-hidden", "true");
    (main || body).insertBefore(edges, (main || body).firstChild);
    if (hero) {
      heroLayer = document.createElement("div");
      heroLayer.className = "study-drift study-drift--hero";
      heroLayer.setAttribute("aria-hidden", "true");
      hero.insertBefore(heroLayer, hero.firstChild);
    }
    function add(layer, i, isHero) {
      var el = document.createElement("span");
      layer.appendChild(el);
      particles.push({ el: el, i: i, hero: isHero });
    }
    for (var i = 0; i < nEdges; i++) add(edges, i, false);
    if (heroLayer) for (var j = 0; j < nHero; j++) add(heroLayer, j, true);
    function prepare(p) {
      var depth = Math.random(), min = p.hero ? (narrow ? 11 : 14) : 12, max = p.hero ? (narrow ? 19 : 28) : 24;
      p.depth = depth;
      p.size = (min + depth * (max - min)) * K;
      p.el.className = flakes[Math.floor(Math.random() * flakes.length)];
      p.el.style.fontSize = p.size.toFixed(1) + "px";
      p.el.style.opacity = (0.55 + depth * 0.45).toFixed(2);
    }
    function place(p, initial) {
      var available = p.hero ? width : gutter, space = Math.max(0, available - p.width);
      p.minX = p.hero || p.i % 2 === 0 ? 0 : width - gutter;
      p.maxX = p.minX + space;
      p.x = p.minX + Math.random() * space;
      p.y = initial ? Math.random() * (p.hero ? heroHeight : height) : -p.size * 2;
      p.speed = (15 + p.depth * 30) * K;
      p.amplitude = (10 + Math.random() * 15) * K;
      p.phase = Math.random() * Math.PI * 2;
      p.swaySpeed = 0.35 + Math.random() * 0.35;
      p.angle = Math.random() * 40 - 20;
      p.rotation = (Math.random() * 2 - 1) * 8;
      p.push = 0;
    }
    function reset(p, initial) {
      prepare(p);
      p.width = p.el.offsetWidth || p.size;
      place(p, initial);
    }
    function active(p) { return p.hero ? (!narrow || p.i < 6) : edgesOn; }   // на телефоне — 6 символов на первом экране, боковых полей нет
    function layout() {
      K = remK(); width = root.clientWidth; height = window.innerHeight; narrow = width <= 700;
      heroHeight = heroLayer ? heroLayer.clientHeight : 0;
      var content = 1200 * K;                                           // ширина содержимого (как .wrap, К20: колонка растёт вместе с rem): всё, что шире, — пустые боковые поля
      gutter = Math.max(0, Math.min(260 * K, (width - content) / 2 - 8 * K));
      edgesOn = gutter >= 56 * K;                                           // уже — места нет, боковые символы не показываем
      edges.classList.toggle("study-drift--off", !edgesOn);
      if (heroLayer) $$("span", heroLayer).forEach(function (el, k) { el.style.display = narrow && k >= 6 ? "none" : ""; });
      var activeParticles = particles.filter(active);
      activeParticles.forEach(prepare);
      activeParticles.forEach(function (p) { p.width = p.el.offsetWidth || p.size; });
      activeParticles.forEach(function (p) { place(p, true); });
      lastTime = 0;
      wake();                                                           // после смены размера окна символы могли появиться — запускаем движение
    }
    function tick(time) {
      frame = 0;
      if (document.hidden || (dlg && dlg.open)) { lastTime = 0; return; }
      var dt = lastTime ? Math.min(0.1, (time - lastTime) / 1000) : 0;
      lastTime = time;
      var heroTop = heroVisible && heroLayer ? heroLayer.getBoundingClientRect().top : 0, busy = false;
      particles.forEach(function (p) {
        if ((p.hero && !heroVisible) || !active(p)) return;               // боковые символы падают всегда: над первым экраном их закрывает его фиолетовый фон
        busy = true;
        p.y += p.speed * dt;
        var wrapped = p.y > (p.hero ? heroHeight : height) + p.size * 2;
        if (wrapped) reset(p, false);
        p.phase += p.swaySpeed * dt;
        p.angle += p.rotation * dt;
        var x = p.x + Math.sin(p.phase) * p.amplitude, target = 0;
        if (perf >= 3 && !p.hero && finePointer && !narrow) {
          var dx = x + p.width / 2 - pointerX, dy = p.y + p.size / 2 - pointerY, distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < 100 * K) target = (dx < 0 ? -1 : 1) * (1 - distance / (100 * K)) * 35 * K;
        }
        p.push += (target - p.push) * (1 - Math.exp(-4 * dt));
        x = Math.max(p.minX, Math.min(p.maxX, x + p.push));
        if (!wrapped && p.hero && (p.y + heroTop < -p.size * 2 || p.y + heroTop > height + p.size * 2)) return;   // символы за пределами окна не двигаем
        p.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + p.y.toFixed(1) + "px,0) rotate(" + p.angle.toFixed(1) + "deg)";
      });
      if (busy) frame = requestAnimationFrame(tick);                     // двигать нечего (телефон ниже первого экрана, узкое окно) — цикл спит до wake()
      else lastTime = 0;
    }
    function wake() { if (!frame && !document.hidden && !(dlg && dlg.open)) frame = requestAnimationFrame(tick); }
    if (hero) new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting;                          // слой боковых символов больше не прячем: виден на белой части, под фиолетовой — нет
      lastTime = 0;
      wake();
    }).observe(hero);
    if (perf >= 3 && finePointer) window.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch" && root.clientWidth > 700) { pointerX = e.clientX; pointerY = e.clientY; } }, { passive: true });
    document.addEventListener("pointerleave", function () { pointerX = pointerY = -1000; });
    window.addEventListener("resize", function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 150); }, { passive: true });
    document.addEventListener("visibilitychange", function () { lastTime = 0; wake(); });
    if (dlg) dlg.addEventListener("close", function () { lastTime = 0; wake(); });
    layout();
    wake();
  });

  // ---------- уровень анимаций и согласие на проверку устройства ----------
  // Cookie: consent — согласие (180 дней), perf_mode — ручной выбор (365 дней),
  // perf_auto — результат проверки с временем (30 дней). Запасной вариант — localStorage.
  safe(function () {
    var K = { mode: "brivskola_perf_mode", ok: "brivskola_consent", auto: "brivskola_perf_auto", seen: "brivskola-perf-seen" };
    var S = null;
    try { S = window.localStorage; ["brivskola-perf-mode", "brivskola-perf-ok", "brivskola-perf-auto", "brivskola-calm"].forEach(function (k) { S.removeItem(k); }); S.getItem(K.ok); } catch (e) { S = null; }
    if (!S && navigator.cookieEnabled === false) return;
    function cookie(k) { try { var m = document.cookie.match("(?:^|; )" + k + "=([^;]*)"); return m ? m[1] : null; } catch (e) { return null; } }
    function get(k) { var v = cookie(k); if (v !== null) return v; try { return S ? S.getItem(k) : null; } catch (e) { return null; } }
    function set(k, v, days) {
      try { document.cookie = k + "=" + v + "; max-age=" + (days * 86400) + "; path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : ""); } catch (e) {}
      if (cookie(k) === v) { try { if (S) S.removeItem(k); } catch (e) {} }
      else { try { if (S) S.setItem(k, v); } catch (e) {} }
    }
    function drop(k) { try { document.cookie = k + "=; max-age=0; path=/"; } catch (e) {} try { if (S) S.removeItem(k); } catch (e) {} }
    function savedMode() {
      var m = get(K.mode);
      return /^[123]$/.test(m || "") ? m : "auto";
    }
    var mode = savedMode(), P = X.perf;
    var footerConsent = $("[data-perf-consent]"), notice = $("[data-perf-notice]");
    var measureTimer = 0, measureGeneration = 0, panel = null;

    // «Мощность»: ядра и память + короткий замер кадров под нагрузкой (около секунды). В скрытой вкладке кадров нет — результат пустой.
    function measure(done, current) {
      if (!current()) return;
      var cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 0, saver = !!((navigator.connection || {}).saveData);
      var hw = (saver || cores <= 2 || (mem && mem <= 2)) ? 1 : (cores <= 4 || (mem && mem <= 4)) ? 2 : 3;
      if (window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(max-width: 900px)").matches) hw = Math.min(hw, 2);   // телефон и планшет: тяжёлое всё равно не включаем
      if (hw === 1) { done(1); return; }
      var gl, ext;
      try {
        var glCanvas = document.createElement("canvas");
        gl = glCanvas.getContext("webgl", { failIfMajorPerformanceCaveat: true }) || glCanvas.getContext("experimental-webgl", { failIfMajorPerformanceCaveat: true });
        if (!gl) hw = Math.min(hw, 2);
        else {
          ext = gl.getExtension("WEBGL_debug_renderer_info");
          var renderer = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || "";
          if (/swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic|mesa offscreen/i.test(renderer)) hw = Math.min(hw, 2);
        }
      } catch (e) { hw = Math.min(hw, 2); }
      finally { try { if (gl && (ext = gl.getExtension("WEBGL_lose_context"))) ext.loseContext(); } catch (e) {} }
      var cv = document.createElement("canvas"), g;
      cv.width = cv.height = 192;
      try { g = cv.getContext("2d"); } catch (e) { g = null; }
      if (!g) { done(hw); return; }
      var work = [], frames = 0, drops = 0, t0 = 0, last = 0, over = false;
      var stop = setTimeout(function () { over = true; if (current()) done(null); }, 5000);
      function frame(ts) {
        if (over) return;
        if (!current() || document.hidden) { over = true; clearTimeout(stop); return; }
        var w0 = performance.now();
        for (var i = 0; i < 90; i++) { g.fillStyle = "hsla(" + (i * 4) + ",80%,60%,.5)"; g.beginPath(); g.arc((i * 37 + ts / 7) % 192, (i * 53) % 192, 16 + i % 14, 0, 6.3); g.fill(); }
        try { g.getImageData(0, 0, 1, 1); } catch (e) {}
        var spent = performance.now() - w0;
        if (!t0) { t0 = last = ts; }
        else {
          frames++;
          if (frames > 2) { work.push(spent); if (ts - last > 42) drops++; }       // первые кадры — прогрев, не считаем
          last = ts;
        }
        if (ts - t0 < 900) { requestAnimationFrame(frame); return; }
        clearTimeout(stop); over = true;
        if (work.length < 8) { done(null); return; }
        work.sort(function (a, b) { return a - b; });
        var med = work[work.length >> 1], bad = drops / work.length;
        var grade = (med > 6 || bad > 0.2) ? 1 : (med > 2.5 || bad > 0.08) ? 2 : 3;
        done(Math.min(hw, grade));
      }
      requestAnimationFrame(frame);
    }
    function canMeasure() {
      return mode === "auto" && get(K.ok) === "all" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    function cancelMeasure() {
      clearTimeout(measureTimer); measureTimer = 0; measureGeneration++;
    }
    function scheduleMeasure(delay) {
      cancelMeasure();
      if (!canMeasure()) return;
      var cached = /^([123])-(\d+)$/.exec(get(K.auto) || "");
      if (cached && Date.now() - Number(cached[2]) < 2592e6) return;
      var generation = measureGeneration;
      function current() { return generation === measureGeneration; }
      measureTimer = setTimeout(function () {
        measureTimer = 0;
        if (document.hidden || !canMeasure()) return;
        measure(function (level) {
          if (level && current() && canMeasure()) set(K.auto, level + "-" + Date.now(), 30);
        }, current);
      }, delay);
    }
    function announce(text) {
      if (!notice) return;
      notice.hidden = false; notice.textContent = text;
    }

    // Не перезагружаем страницу: менять текущий уровень посреди ввода не нужно.
    var sw = $("[data-perf-switch]");
    if (sw && !reduce) {
      var options = $$("[data-perf-set]", sw);
      function markMode() {
        options.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-perf-set") === mode)); });
      }
      markMode();
      options.forEach(function (b) {
        b.addEventListener("click", function () {
          var v = b.getAttribute("data-perf-set");
          if (v === "auto") drop(K.mode); else set(K.mode, v, 365);
          mode = savedMode(); markMode();
          scheduleMeasure(3000);
          if (mode !== "auto" && panel) panel.dismissAutomatic();
          announce(mode === v ? P.next : P.notSaved);
        });
      });
      sw.hidden = false;
    }

    function openConsentPanel(manual) {
      if (panel) { if (manual) panel.focus(); return; }
      var box = document.createElement("div"), wrap = document.createElement("div"), title = document.createElement("p"), txt = document.createElement("p"), row = document.createElement("div"), yes = document.createElement("button"), no = document.createElement("button"), x = document.createElement("button");
      box.className = "perfask"; box.id = "perf-consent-panel"; box.hidden = true; box.tabIndex = -1;
      box.setAttribute("role", "region"); box.setAttribute("aria-label", P.label);
      if (footerConsent) footerConsent.setAttribute("aria-controls", box.id);
      wrap.className = "perfask__txt"; title.className = "perfask__h"; title.textContent = P.title;
      txt.className = "perfask__p"; txt.textContent = (window.matchMedia && matchMedia("(max-width: 600px)").matches && P.askShort) || P.ask;
      var policy = document.querySelector('a[href$="SIKDATNU_POLITIKA.pdf"]');
      if (policy) { var link = document.createElement("a"); link.className = "perfask__link"; link.setAttribute("href", policy.getAttribute("href")); link.target = "_blank"; link.rel = "noopener"; link.textContent = P.policy; txt.appendChild(document.createTextNode(" ")); txt.appendChild(link); }
      wrap.appendChild(title); wrap.appendChild(txt); row.className = "perfask__btns";
      yes.type = no.type = "button"; yes.className = "btn btn--primary btn--sm"; no.className = "btn btn--ghost btn--sm"; yes.textContent = P.yes; no.textContent = P.no;
      x.type = "button"; x.className = "perfask__x"; x.setAttribute("aria-label", P.close); x.title = P.close; x.textContent = "×";
      row.appendChild(yes); row.appendChild(no); box.appendChild(x); box.appendChild(wrap); box.appendChild(row); body.appendChild(box);
      // К22.2: keep both consent choices but avoid sitting on top of required controls.
      var coverControls = $$(".hero__cta a,.hero__cta button,.hero__terms,.quick-apply input,.quick-apply button,.offer a,.offer button,.blok6__apply,.signup .enrol-choice,.signup input,.signup select,.signup button,main .lead-form input:not([type=hidden]):not(.hp),main .lead-form select,main .lead-form button,main .lead-form a,.contact-list a");
      var coverFrame = 0, stopped = false, heroGuard = null, coverRO = null, lastInset = 0, revealFocused = false;
      var appearTimer = 0, openedManually = false;
      var scrollRoot = document.documentElement;
      function cookieInset(px) {
        if (lastInset === px) return;
        lastInset = px;
        scrollRoot.toggleAttribute("data-k223-cookie-space", px > 0);
        if (px) scrollRoot.style.setProperty("--k223-cookie-inset", px + "px");
        else scrollRoot.style.removeProperty("--k223-cookie-inset");
      }
      function coverCheck() {
        coverFrame = 0;
        if (box.hidden || stopped || !box.isConnected) { cookieInset(0); return; }
        var p = box.getBoundingClientRect(), active = document.activeElement;
        var mayReveal = revealFocused || !lastInset;
        revealFocused = false;
        cookieInset(Math.max(0, Math.ceil(innerHeight - p.top + 10)));
        if (openedManually) return; // сама открытая настройка не должна исчезать от прокрутки
        function covers(q) {
          return q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth &&
            p.left < q.right + 4 && p.right > q.left - 4 && p.top < q.bottom + 4 && p.bottom > q.top - 4;
        }
        var outside = active && !box.contains(active), focusCovered = false;
        if (outside && active.matches(":focus-visible") && active.getClientRects().length && !active.closest("dialog[open]")) {
          var q = active.getBoundingClientRect(), dy = Math.ceil(q.bottom + 10 - p.top);
          if (mayReveal && covers(q) && dy > 0 && q.top - dy >= 8 && !active.closest(".topbar,.dock,.wa,.blok6__apply")) {
            window.scrollBy({top:dy,behavior:"instant"});
            q = active.getBoundingClientRect();
          }
          focusCovered = covers(q);
        }
        var covered = outside && coverControls.some(function (el) {
          return el.getClientRects().length && !el.disabled && covers(el.getBoundingClientRect());
        });
        box.toggleAttribute("data-k222-overlap", !!(covered || focusCovered));
      }
      function coverSchedule() {
        if (!coverFrame && !stopped) coverFrame = requestAnimationFrame(coverCheck);
      }
      function coverFocus() { revealFocused = true; coverSchedule(); }
      function coverStop() {
        stopped = true;
        cookieInset(0);
        if (coverFrame) cancelAnimationFrame(coverFrame);
        if (heroGuard) heroGuard.disconnect();
        if (coverRO) coverRO.disconnect();
        window.removeEventListener("scroll", coverSchedule);
        window.removeEventListener("resize", coverSchedule);
        document.removeEventListener("focusin", coverFocus);
        document.removeEventListener("focusout", coverSchedule);
        if (window.visualViewport) {
          visualViewport.removeEventListener("resize", coverSchedule);
          visualViewport.removeEventListener("scroll", coverSchedule);
        }
      }
      window.addEventListener("scroll", coverSchedule, {passive:true});
      window.addEventListener("resize", coverSchedule, {passive:true});
      document.addEventListener("focusin", coverFocus);
      document.addEventListener("focusout", coverSchedule);
      if (window.visualViewport) {
        visualViewport.addEventListener("resize", coverSchedule, {passive:true});
        visualViewport.addEventListener("scroll", coverSchedule, {passive:true});
      }
      box.addEventListener("animationend", coverSchedule);
      if ("ResizeObserver" in window) {
        coverRO = new ResizeObserver(coverSchedule);
        coverRO.observe(box);
      }
      function setVisible(visible) {
        box.hidden = !visible;
        if (footerConsent) footerConsent.setAttribute("aria-expanded", String(visible));
        coverSchedule();
      }
      function closeBox() {
        clearTimeout(appearTimer); coverStop(); box.remove(); panel = null;
        if (footerConsent) {
          footerConsent.setAttribute("aria-expanded", "false");
          footerConsent.removeAttribute("aria-controls");
          if (openedManually) footerConsent.focus({ preventScroll: true });
        }
      }
      function showFromFooter() {
        openedManually = true;
        clearTimeout(appearTimer);
        if (heroGuard) { heroGuard.disconnect(); heroGuard = null; }
        box.removeAttribute("data-k222-overlap");
        setVisible(true); box.focus({ preventScroll: true });
      }
      panel = { focus: showFromFooter, dismissAutomatic: function () { if (!openedManually) closeBox(); } };
      if (manual) showFromFooter();
      else {
        // Не перекрываем первый экран на телефоне, если посетитель сам не открыл настройки.
        var heroTop = matchMedia("(max-width: 600px)").matches && $("section.hero");
        appearTimer = setTimeout(function () {
          if (stopped || openedManually) return;
          if (heroTop && "IntersectionObserver" in window) {
            heroGuard = new IntersectionObserver(function (entries) {
              if (!stopped && !openedManually) setVisible(!entries[0].isIntersecting);
            });
            heroGuard.observe(heroTop);
          } else setVisible(true);
        }, 1600);
      }
      box.addEventListener("keydown", function (e) {
        if (e.key !== "Escape") return;
        e.preventDefault();
        if (!openedManually) { try { sessionStorage.setItem(K.seen, "1"); } catch (err) {} }
        closeBox();
      });
      function necessary() {
        set(K.ok, "necessary", 180);
        cancelMeasure(); drop(K.auto);
        closeBox(); announce(get(K.ok) === "necessary" ? P.necessarySaved : P.notSaved);
      }
      no.addEventListener("click", necessary);
      x.addEventListener("click", necessary);
      yes.addEventListener("click", function () {
        set(K.ok, "all", 180);
        scheduleMeasure(0);
        closeBox(); announce(get(K.ok) === "all" ? (canMeasure() ? P.autoNext : P.saved) : P.notSaved);
      });
    }

    if (footerConsent) {
      footerConsent.hidden = false; footerConsent.setAttribute("aria-expanded", "false");
      footerConsent.addEventListener("click", function () { openConsentPanel(true); });
    }
    scheduleMeasure(3000);
    // Esc скрывает автоматическое приглашение до конца сеанса, но не закрывает доступ из подвала.
    if (get(K.ok) !== null || mode !== "auto" || reduce || calm) return;
    try { if (sessionStorage.getItem(K.seen)) return; } catch (e) {}
    openConsentPanel(false);
  });

  // ---------- формы заявок ----------
  function armForm(form) {
    $$("[data-await-js]", form).forEach(function (el) { el.disabled = false; });
    var fallback = $("[data-form-fallback]", form); if (fallback) fallback.hidden = true;
  }
  // Разбираем ровно один префикс. Не переписываем ввод во время набора:
  // неполная запись с повторным кодом не должна после добавления цифр стать валидной.
  function parseNationalPhone(raw) {
    var compact = (raw || "").replace(/[\s()-]/g, "");
    var prefix = /^(?:\+371|00371)|^371(?=\d{8}$)/.exec(compact);
    var n = prefix ? compact.slice(prefix[0].length) : compact;
    var issue = !/^\d+$/.test(n) || /^00/.test(n) ? "errTel"
      : n.length < 8 ? "errTelShort"
      : n.length > 8 ? "errTelLong"
      : /^(\d)\1+$/.test(n) ? "errTelRepeat" : "";
    return { number: n, issue: issue };
  }
  function groupNationalPhone(n) { return n.slice(0, 2) + " " + n.slice(2, 5) + " " + n.slice(5); }
  function groupNationalInput(input) {
    var phone = parseNationalPhone(input.value);
    if (!phone.issue) input.value = groupNationalPhone(phone.number);
  }
  function bindPhoneFormat(input) {
    // Autofill может вернуть весь номер, несмотря на tel-national. При обычном
    // наборе не трогаем курсор и не отбрасываем часть ещё не проверенной строки.
    function format() { groupNationalInput(input); }
    input.addEventListener("input", function (event) {
      if (!event.isComposing && (!event.inputType || event.inputType === "insertReplacementText" ||
          event.inputType === "insertFromPaste")) format();
    });
    input.addEventListener("change", format);
    input.addEventListener("blur", format);
  }
  function enrolNineMessage(group) {
    var notice = $("[data-enrol-nine-notice]", group);
    if (!notice) return;
    notice.textContent = document.documentElement.lang === "ru"
      ? "Нельзя пройти 9-й и 10-й классы за один год."
      : "9. un 10. klasi nevar apgūt vienā gadā.";
  }
  function enrolState(form, fromChange) {
    var group = $("[data-enrol-choice]", form);
    if (!group) return null;
    var active = $("input[name=temps]:checked", group), mode = active ? active.value : "regular";
    var paired = mode === "accelerated", radios = $$("input[name=classStart]", group);
    var current = $("input[name=classStart]:checked", group), start = current ? Number(current.value) : 0;
    var skip = $('input[name=classStart][value=""]', group);
    var resetAtLastGrade = paired && start === 12;
    var resetAtNinthGrade = paired && start === 9;
    if (resetAtLastGrade || resetAtNinthGrade) { skip.checked = true; start = 0; }
    var nine = $('input[name=classStart][value="9"]', group);
    var notice = $("[data-enrol-nine-notice]", group);
    if (paired) nine.setAttribute("aria-disabled", "true");
    else nine.removeAttribute("aria-disabled");
    if (notice && (fromChange || !paired)) notice.textContent = "";
    if (resetAtNinthGrade) enrolNineMessage(group);
    var ru = document.documentElement.lang === "ru";
    var twelve = $('input[name=classStart][value="12"]', group), hint = $(".enrol-hint", group);
    twelve.disabled = paired; hint.hidden = !paired;
    var gradeSet = $("[data-enrol-grade-set]", group);
    if (paired) gradeSet.setAttribute("aria-describedby", hint.id);
    else gradeSet.removeAttribute("aria-describedby");
    radios.forEach(function (radio) {
      var label = radio.closest(".enrol-grade");
      if (label) label.classList.toggle("enrol-grade--paired", paired && start > 0 && Number(radio.value) === start + 1);
    });
    var grade = start ? (paired ? start + "–" + (start + 1) : String(start)) : "";
    var target = $("input[name=klase]", group);
    target.value = start ? (paired ? grade + ". klase" : start + ". klase") : "";
    var modeText = paired ? (ru ? "Два класса за год" : "2 klases gadā") : (ru ? "Обычный темп" : "Parastā tempā");
    var gradeText = start ? (ru ? (paired ? "классы " : "класс ") + grade : (paired ? start + ". un " + (start + 1) + ". klase" : grade + ". klase")) : "";
    var live = $("[data-enrol-live]", group);
    var spoken = resetAtLastGrade
      ? (ru ? "Выбор сброшен. Выберите 7-й, 8-й, 10-й или 11-й класс." : "Izvēle ir notīrīta. Izvēlies 7., 8., 10. vai 11. klasi.")
      : start ? modeText + ", " + gradeText : "";
    if (live.textContent !== spoken) live.textContent = spoken;
    return { mode: mode, text: modeText + (gradeText ? ", " + gradeText : "") };
  }
  function setErr(input, msg) {
    var err = (input.closest(".field") || input.parentNode).querySelector(".field__err");
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (err) { err.textContent = msg || ""; err.hidden = !msg; }
    var prefix = input.parentNode.querySelector(".phone-entry__prefix");
    var description = (prefix ? prefix.id : "") + (msg && err ? " " + (err.id = err.id || "e" + Math.random().toString(36).slice(2, 7)) : "");
    if (description.trim()) input.setAttribute("aria-describedby", description.trim());
    else input.removeAttribute("aria-describedby");
  }
  function clearLeadResult(form) {
    var ok = $(".lead-form__ok", form);
    if (ok && !ok.hidden) { ok.hidden = true; ok.innerHTML = ""; }
  }
  function restoreLeadForm(form) {
    form.classList.remove("is-done");
    clearLeadResult(form);
    $$(".field, .btn, .lead-form__note", form).forEach(function (el) { el.hidden = false; });
    var submit = $("button[type=submit]", form); if (submit) submit.disabled = false;
  }
  function resetForm(form) {
    restoreLeadForm(form);
    form.reset(); enrolState(form);
  }
  function focusLeadArea(area, focusTarget) {
    if (!area.getClientRects().length) return;
    focusTarget.focus({ preventScroll: true });
    requestAnimationFrame(function () {
      if (!area.getClientRects().length || !area.contains(document.activeElement)) return;
      var dialog = area.closest("dialog[open]"), viewport = window.visualViewport;
      var top = viewport ? viewport.offsetTop : 0, bottom = top + (viewport ? viewport.height : window.innerHeight);
      if (dialog) {
        var frame = dialog.getBoundingClientRect();
        top = Math.max(top, frame.top); bottom = Math.min(bottom, frame.bottom);
      } else {
        var bar = $(".topbar");
        if (bar && /^(?:sticky|fixed)$/.test(getComputedStyle(bar).position))
          top = Math.max(top, bar.getBoundingClientRect().bottom);
        bottom -= parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) || 0;
      }
      var gap = 12 * remK(), rect = area.getBoundingClientRect();
      if (rect.top >= top + gap && rect.bottom <= bottom - gap) return;
      var delta = rect.top - top - gap;
      if (Math.abs(delta) < 1) return;
      var noMotion = document.documentElement.classList.contains("calm") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches;
      (dialog || window).scrollBy({ top: delta, behavior: noMotion ? "instant" : "smooth" });
    });
  }
  // Frame the card on a desktop or when choosing classes. With a soft keyboard
  // open, let the browser scroll first and reveal only a still-covered input.
  function frameCertificateForm(form) {
    var feature = form.closest(".blok6__feature");
    if (!feature) return;
    var viewport = window.visualViewport, bar = $(".topbar"), timer, expiry, target, typingSince;
    var touch = matchMedia("(pointer: coarse)");
    var text = "input[name=name], input[name=tel]";
    var control = text + ", input[name=temps], input[name=classStart]";
    function bounds() {
      if (!target || target.disabled || !target.getClientRects().length || (viewport && viewport.scale > 1.05)) return null;
      var top = viewport ? viewport.offsetTop : 0;
      var end = top + (viewport ? viewport.height : window.innerHeight);
      if (bar && /^(?:sticky|fixed)$/.test(getComputedStyle(bar).position))
        top = Math.max(top, bar.getBoundingClientRect().bottom);
      return end > top ? {top:top, end:end} : null;
    }
    function fitCard() {
      var visible = bounds();
      if (!visible) return;
      var gap = Math.min(12 * remK(), (visible.end - visible.top) / 12);
      var top = visible.top + gap, bottom = visible.end - gap;
      var card = form.getBoundingClientRect(), area = card;
      if (card.height > bottom - top) {
        area = target.closest(".field").getBoundingClientRect();
        if (area.height > bottom - top) area = (target.closest("label") || target).getBoundingClientRect();
      }
      var radius = parseFloat(getComputedStyle(feature).borderBottomLeftRadius) || 0;
      var limit = feature.getBoundingClientRect().bottom - radius - 2 - visible.end;
      var ideal = card.top + (card.height - (bottom - top)) / 2 - top;
      var delta = Math.max(area.bottom - bottom, Math.min(ideal, limit, area.top - top));
      if (Math.abs(delta) < 2) return;
      var instant = document.documentElement.classList.contains("calm") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollBy({top:delta, behavior:instant ? "instant" : "smooth"});
    }
    function cancel() {
      clearTimeout(timer);
      clearTimeout(expiry);
      target = null;
      typingSince = 0;
    }
    function fitTypingInput() {
      if (target !== document.activeElement) { cancel(); return; }
      var visible = bounds();
      if (!visible) return;
      var field = (target.closest(".phone-entry") || target).getBoundingClientRect();
      if (field.top >= visible.top - 1 && field.bottom <= visible.end + 1) return;
      var gap = Math.min(6 * remK(), Math.max(0, (visible.end - visible.top - field.height) / 2));
      var delta = field.top < visible.top || field.height > visible.end - visible.top
        ? field.top - visible.top - gap : field.bottom - visible.end + gap;
      if (Math.abs(delta) < 2) return;
      // Instant and one-shot: do not compete with the keyboard's animation or
      // let our own scroll/viewport events trigger another correction.
      cancel();
      window.scrollBy({top:delta, behavior:"instant"});
    }
    function settleTyping() {
      clearTimeout(timer);
      // Wait out the initial keyboard transition, then use the latest visual
      // viewport (including iOS's offset), after browser movement has settled.
      timer = setTimeout(fitTypingInput, Math.max(150, typingSince + 320 - performance.now()));
    }
    function schedule(e) {
      var next = e.target;
      if (!next.matches(control)) return;
      if (touch.matches && next.matches(text)) {
        if (next !== document.activeElement || (typingSince && target === next)) return;
        cancel();
        target = next;
        typingSince = performance.now();
        expiry = setTimeout(cancel, 1250);
        settleTyping();
        return;
      }
      cancel();
      target = next;
      timer = setTimeout(fitCard, 45);
    }
    function onTypingViewport() {
      if (typingSince) settleTyping();
    }
    form.addEventListener("focusin", schedule);
    form.addEventListener("click", schedule); // Safari may not focus a radio on tap.
    form.addEventListener("focusout", cancel);
    window.addEventListener("wheel", cancel, {passive:true});
    window.addEventListener("touchmove", cancel, {passive:true});
    window.addEventListener("scroll", onTypingViewport, {passive:true});
    if (viewport) viewport.addEventListener("scroll", onTypingViewport, {passive:true});
    (viewport || window).addEventListener("resize", function () {
      if (!target) return;
      if (typingSince) { settleTyping(); return; }
      clearTimeout(timer);
      timer = setTimeout(fitCard, 110);
    }, {passive:true});
  }
  function revealLeadResult(ok) {
    var title = $("b", ok);
    title.tabIndex = -1;
    focusLeadArea(ok, title);
  }
  function waLink(text) { return "https://wa.me/" + body.dataset.wa + "?text=" + encodeURIComponent(text); }
  function mailLink(subject, text) { return "mailto:" + body.dataset.email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function showDone(form, data, mode) {
    form.classList.add("is-done");
    $$(".field, .btn, .lead-form__note", form).forEach(function (el) { el.hidden = true; });
    var ok = $(".lead-form__ok", form);
    var msg = X.hello(data.name, data.klaseText, data.tel);
    if (mode === "sent") {
      ok.innerHTML = "<b>" + esc(X.sentHead(data.name)) + "</b><p>" + X.sentText + "</p>" +
        '<div class="btns"><a class="btn btn--cyan btn--sm" href="' + waLink(msg) + '" target="_blank" rel="noopener">' + X.wa + '</a></div>';
    } else {
      // заявка с формы пока некуда отправлять автоматически — предлагаем отправить её самому, ничего не теряется
      ok.innerHTML = "<b>" + esc(X.manualHead(data.name)) + "</b><p>" + X.manualText + "</p>" +
        '<div class="btns"><a class="btn btn--primary btn--sm" href="' + waLink(msg) + '" target="_blank" rel="noopener">' + X.sendWa + '</a>' +
        '<a class="btn btn--ghost btn--sm" href="' + mailLink(X.mailSubject, msg) + '">' + X.sendMail + '</a>' +
        '<a class="btn btn--ghost btn--sm" href="tel:' + (body.dataset.phone || "").replace(/\s/g, "") + '">' + X.call + '</a>' +
        '<button class="btn btn--ghost btn--sm lead-form__edit" type="button">' + X.edit + '</button></div>';
    }
    ok.hidden = false;
    revealLeadResult(ok);
  }

  safe(function () {
    var endpoint = (body.dataset.endpoint || "").trim();
    $$(".lead-form").forEach(function (form) {
      var nameI = $("input[name=name]", form), telI = $("input[name=tel]", form);
      if (!nameI || !telI) return;
      var busy = false;
      telI.addEventListener("input", function () { if (telI.getAttribute("aria-invalid") === "true") setErr(telI, ""); });
      bindPhoneFormat(telI);
      nameI.addEventListener("input", function () { if (nameI.getAttribute("aria-invalid") === "true") setErr(nameI, ""); });
      function clearAfterEdit() {
        if (!form.classList.contains("is-done")) clearLeadResult(form);
      }
      form.addEventListener("input", clearAfterEdit);
      form.addEventListener("change", clearAfterEdit);
      form.addEventListener("click", function (e) {
        if (!e.target.closest(".lead-form__edit")) return;
        restoreLeadForm(form);
        focusLeadArea(nameI.closest(".field"), nameI);
      });
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (busy || form.classList.contains("is-done")) return;
        clearLeadResult(form);
        var okAll = true, firstBad = null;
        var name = nameI.value.trim();
        var nameError = !name ? X.errName : !/\p{L}/u.test(name) ? X.errNameLetters : name.length < 2 ? X.errName : "";
        var phone = parseNationalPhone(telI.value), telError = phone.issue;
        if (nameError) { setErr(nameI, nameError); okAll = false; firstBad = firstBad || nameI; } else setErr(nameI, "");
        if (telError) { setErr(telI, X[telError]); okAll = false; firstBad = firstBad || telI; } else setErr(telI, "");
        if (!okAll) { firstBad.focus(); return; }
        var hp = $("input[name=website]", form), trap = !!(hp && hp.value);   // поле-ловушка заполнено: скорее всего бот — на сервер не шлём

        var grade = $("select[name=klase]", form);   // в сообщении — подпись на языке страницы («10 класс»), в данных формы значение прежнее
        var enrollment = enrolState(form);
        telI.value = groupNationalPhone(phone.number);
        var data = { name: name, tel: "+371 " + telI.value, klaseText: enrollment ? enrollment.text : grade && grade.value ? grade.options[grade.selectedIndex].text : "", avots: ($("input[name=avots]", form) || {}).value || "" };
        if (!endpoint || trap || typeof fetch !== "function") { showDone(form, data, "manual"); return; }
        var fd = new FormData(form); fd.set("name", data.name); fd.set("tel", data.tel); fd.set("page", location.pathname); fd.delete("classStart");
        // Пока отправляется снимок данных, не даём изменить поля и потерять правку при подтверждении.
        var locked = $$("input:not([type=hidden]):not(:disabled), select:not(:disabled)", form);
        locked.forEach(function (el) { el.disabled = true; });
        var btn = $("button[type=submit]", form), roll = $(".roll__in", btn);
        var labelNode = roll || btn, label = labelNode.textContent;
        function buttonLabel(text) { labelNode.textContent = text; if (roll) roll.setAttribute("data-t", text); }
        function unlock() {
          clearTimeout(timer);
          busy = false; btn.disabled = false; buttonLabel(label);
          locked.forEach(function (el) { el.disabled = false; });
        }
        busy = true; btn.disabled = true; buttonLabel(X.sending);
        // сервер молчит дольше 20 с — показываем ошибку с кнопками WhatsApp/звонок, а не вечное «Sūtām…»
        var ctl = window.AbortController ? new AbortController() : null, timer = 0;
        var late = new Promise(function (res, rej) { timer = setTimeout(function () { if (ctl) ctl.abort(); rej(new Error("timeout")); }, 20000); });   // тайм-аут и в старых браузерах без AbortController
        Promise.race([fetch(endpoint, { method: "POST", body: fd, headers: { Accept: "application/json" }, signal: ctl ? ctl.signal : undefined }), late])
          .then(function (r) { clearTimeout(timer); if (!r.ok) throw new Error("http " + r.status); })
          .then(function () { unlock(); showDone(form, data, "sent"); setTimeout(function () { location.href = "paldies.html"; }, 1800); })
          .catch(function () {
            unlock();
            // любая ошибка (ответ 4xx/5xx, тайм-аут, сеть, CORS): заявка могла дойти — повторно не зовём, просим проверить через WhatsApp или звонок
            var ok = $(".lead-form__ok", form);
            ok.innerHTML = "<b>" + X.failHead + "</b><p>" + X.failText + "</p>" +
              '<div class="btns"><a class="btn btn--primary btn--sm" href="' + waLink(X.checkMsg(data.name, data.klaseText, data.tel)) + '" target="_blank" rel="noopener">' + X.waShort + '</a>' +
              '<a class="btn btn--ghost btn--sm" href="tel:' + (body.dataset.phone || "").replace(/\s/g, "") + '">' + X.call + '</a></div>';
            ok.hidden = false;
            revealLeadResult(ok);
          });
      });
      armForm(form);
      frameCertificateForm(form);
      var group = $("[data-enrol-choice]", form);
      if (group) {
        group.hidden = false;
        var notice = document.createElement("p");
        notice.setAttribute("data-enrol-nine-notice", "");
        notice.setAttribute("role", "status");
        notice.setAttribute("aria-atomic", "true");
        notice.className = "enrol-nine-notice";
        $("[data-enrol-grade-set]", group).appendChild(notice);
        group.addEventListener("click", function (event) {
          var hit = event.target.closest(".enrol-grade");
          if (!hit || !$('input[value="9"][aria-disabled="true"]', hit)) return;
          event.preventDefault();
          enrolNineMessage(group);
        });
        group.addEventListener("change", function () { enrolState(form, true); });
        enrolState(form);
      }
    });
  });

  // ---------- акция закончилась: убираем всё, что обещает акцию (цену, розыгрыш, таймер) ----------
  // Это страховка на случай, если сайт не пересобрали вовремя. Правильно — вписать новые цены в CONFIG (build.py) и собрать заново.
  function endPromo() {
    $$("[data-promo-only]").forEach(function (el) { el.hidden = true; });           // обещания акции и розыгрыша
    $$("[data-promo-remove]").forEach(function (el) { el.remove(); });               // вопрос про розыгрыш
    var faqBtn = $("[data-faq-more]"), faqBox = $("[data-faq]");                    // и число на кнопке «ещё N вопросов»
    if (faqBtn && faqBox && faqBox.classList.contains("is-collapsed")) faqBtn.textContent = X.faqMore($$(".faq__more details", faqBox).length);
    $$("[data-promo-text]").forEach(function (el) { el.textContent = X.promoPrice; });
    $$("[data-promo-stat]").forEach(function (el) { el.innerHTML = X.promoStat; el.removeAttribute("aria-label"); });
    $$("[data-calc]").forEach(function (el) { el.hidden = true; });                  // калькулятор считал от акционной цены
    $$("[data-promo]").forEach(function (box) {
      box.classList.add("promo--over");
      var prize = $(".prize", box), cta = $(".promo__cta button", box);
      if (prize) prize.hidden = true;
      if (cta) cta.textContent = X.promoBtn;
      var tag = $(".promo__tag", box), h = $(".promo__h", box), lead = $(".promo__lead", box);
      if (tag) tag.textContent = X.promoEnded;
      if (h) h.textContent = X.promoHead;
      if (lead) lead.textContent = X.promoLead;
      var cd = $(".countdown", box), seats = $(".seats", box);
      if (cd) cd.hidden = true;
      if (seats) seats.hidden = true;
    });
    $$(".price-card").forEach(function (c) {
      var tag = $(".promo__tag", c), old = $(".price-card__old", c), nw = $(".price-card__new", c);
      if (tag) tag.textContent = X.promoEnded;
      if (old) old.hidden = true;
      if (nw) { nw.textContent = X.priceAsk; nw.style.fontSize = "1.625rem"; nw.style.lineHeight = "1.25"; }
    });
  }

  // К21: у трёх одинаковых карточек с привязкой к центру позиции — начало, середина и конец ряда.
  safe(function () {
    var row = $(".blok6__cards");
    if (!row) return;
    var cards = $$(".blok6__card", row), dots = document.createElement("div");
    dots.className = "blok6__dots";
    dots.setAttribute("role", "group");
    dots.setAttribute("aria-labelledby", "b6-h");
    var buttons = cards.map(function (card, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", $("h3", card).textContent);
      b.addEventListener("click", function () {
        row.scrollTo({ left: (row.scrollWidth - row.clientWidth) * i / (cards.length - 1), behavior: reduce || calm ? "auto" : "smooth" });
      });
      dots.appendChild(b);
      return b;
    });
    row.after(dots);
    var active = -1;
    function update() {
      var range = row.scrollWidth - row.clientWidth;
      var next = range ? Math.round((cards.length - 1) * Math.max(0, Math.min(1, row.scrollLeft / range))) : 0;
      if (next === active) return;
      if (active >= 0) buttons[active].removeAttribute("aria-current");
      buttons[next].setAttribute("aria-current", "true");
      active = next;
    }
    row.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  });

  // ---------- К18 (11.12, Денис): тихие световые эффекты у фото «руки с аттестатом» (блок «Iegūsti atestātu bez stresa») ----------
  // Слои лежат в рамке с теми же пропорциями, что и картинка (2268×788), поэтому ставятся по процентам картинки: аттестат — по центру.
  // Сияние (под картинкой), блик по обложке, искры на гербе и звёздочки (над ней).
  // Анимация идёт, только пока блок на экране; в «спокойном режиме», при «меньше движения» и на слабых устройствах — неподвижно.
  safe(function () {
    var hero = $(".blok6__hero");
    if (!hero || hero.closest(".blok6__feature")) return; // у нового блока своё статичное CSS-сияние
    var back = "", front = "", layers = [];
    // под картинкой (у неё прозрачный фон): сияние
    back += '<i class="fx-glow"><i class="fx-aura"></i></i>';
    // над картинкой: блик по обложке, искры на гербе, звёздочки
    front += '<i class="fx-cert"><i class="fx-shine"></i></i>';
    // искры на золоте герба: [x %, y %, размер % ширины рамки, задержка с]
    [[50, 30.2, .62, 0.35], [46.6, 36, .46, 1.5], [53.75, 35, .5, 2.4], [50, 43, .56, 3.1], [45.9, 47, .42, 4.2]].forEach(function (g) {
      front += '<i class="fx-glint" style="--x:' + g[0] + '%;--y:' + g[1] + '%;--s:' + g[2] + '%;--t:' + g[3] + 's;--d:4.6s"></i>';
    });
    // звёздочки вокруг: [x, y, размер, цвет, задержка, период]
    var C = { v: "#8733fb", m: "#ef0081", c: "#3fd9cf", g: "#ffc94a" };
    [[31, 14, .9, "v", 0, 6.2], [36, 31, .55, "c", 1.4, 5.4], [27, 49, .7, "m", 2.8, 6.8], [34, 67, .9, "g", .6, 5.8], [30, 85, .55, "c", 3.6, 6.4], [38, 8, .45, "g", 2.2, 5.0],
     [69, 12, .7, "c", 1.0, 6.0], [64, 27, .55, "g", 3.2, 5.6], [73, 45, .9, "v", .2, 6.6], [66, 63, .6, "m", 2.4, 5.2], [71, 81, .8, "g", 4.0, 6.4], [63, 91, .45, "v", 1.8, 5.8],
     [47, 4, .5, "c", 3.4, 5.4], [55, 95, .5, "m", .9, 6.0]].forEach(function (s) {
      front += '<i class="fx-star" style="--x:' + s[0] + '%;--y:' + s[1] + '%;--s:' + s[2] + '%;--c:' + C[s[3]] + ';--t:' + s[4] + 's;--d:' + s[5] + 's"></i>';
    });
    [["back", back], ["front", front]].forEach(function (l) {
      var el = document.createElement("div");
      el.className = "blok6__fx blok6__fx--" + l[0];
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = l[1];
      if (l[0] === "back") hero.insertBefore(el, hero.firstChild); else hero.appendChild(el);
      layers.push(el);
    });
    if (reduce || calm || perf < 2) { layers.forEach(function (el) { el.classList.add("is-static"); }); return; }
    if (!("IntersectionObserver" in window)) { layers.forEach(function (el) { el.classList.add("is-live"); }); return; }
    new IntersectionObserver(function (es) {
      var on = es[es.length - 1].isIntersecting;
      layers.forEach(function (el) { el.classList.toggle("is-live", on); });
    }, { rootMargin: "80px" }).observe(hero);
  });

  // ---------- таймер в блоке акции: те же отрезки, что и на первом экране ----------
  safe(function () {
    $$(".countdown").forEach(function (cd) {
      var until = new Date(cd.dataset.until).getTime();
      if (isNaN(until)) { cd.hidden = true; return; }
      var pad = function (n) { return String(n).padStart(2, "0"); };
      var timer;
      var tick = function () {
        var over = until - Date.now() <= 0;
        var m = over ? 0 : Math.max(1, Math.floor((timerEnd(cd) - Date.now()) / 60000));   // как в верхнем таймере: последняя минута — «1»
        var txt = $("[data-cd-text]", cd);
        if (txt) {   // плашка «N dienas līdz akcijas beigām»: полные дни (как на странице цен), со склонением; меньше суток — часы и минуты
          var dd = Math.floor(m / 1440);
          txt.innerHTML = dd >= 1 ? X.nextDays(dd) : X.nextHours(Math.floor(m / 60), m % 60);
        } else {
          $('[data-cd="d"]', cd).textContent = pad(Math.floor(m / 1440));
          $('[data-cd="h"]', cd).textContent = pad(Math.floor(m % 1440 / 60));
          $('[data-cd="m"]', cd).textContent = pad(m % 60);
          if (X.cdWords) $$("[data-cd] + span", cd).forEach(function (s, i) {   // латышские подписи склоняются: 1, 21, 31… — diena/stunda/minūte
            var n = [Math.floor(m / 1440), Math.floor(m % 1440 / 60), m % 60][i], one = n % 10 === 1 && n % 100 !== 11;
            if (X.cdWords[i]) s.textContent = X.cdWords[i][one ? 0 : 1];
          });
        }
        cd.classList.add("is-ready");
        if (over) { clearInterval(timer); cd.setAttribute("aria-label", X.promoEnded); endPromo(); }
      };
      tick();
      if (until - Date.now() > 0) timer = setInterval(tick, 5000);   // акция уже закончилась — повторять незачем
    });
  });

  // Narrow screens: use authored spacing for the original layout. A font
  // probe also detects spacing changes applied after load by browser styles.
  safe(function () {
    var mq = matchMedia("(max-width:375px)"), root = document.documentElement;
    var row = $(".topbar__in"), actions = $(".topbar__actions", row);
    var cta = $(".topbar__actions > [data-open-apply]"), logo = $(".logo", row);
    var h = $(".page-head h1"), sample = h || $("main h1");
    var docAction = $(".docs-entry .btn"), docRows = $$(".docs > li > a");
    var probe = document.createElement("span"), raf = 0;
    probe.setAttribute("aria-hidden", "true");
    probe.textContent = "MM MM";
    probe.style.cssText = "position:fixed;inset:0 auto auto 0;width:max-content;white-space:nowrap;visibility:hidden;pointer-events:none;font-size:16px;letter-spacing:0;word-spacing:0;line-height:1";
    body.appendChild(probe);
    function roomy(el) {
      if (!el) return false;
      var c = getComputedStyle(el), fs = parseFloat(c.fontSize) || 16;
      return parseFloat(c.letterSpacing) >= fs * .075 || parseFloat(c.wordSpacing) >= fs * .1;
    }
    function gap(a, key, v) {
      if (!a) return;
      var z = v === null ? "" : v.toFixed(2) + "px";
      if (a.style.getPropertyValue(key) === z) return;
      if (z) a.style.setProperty(key, z);
      else a.style.removeProperty(key);
    }
    function update() {
      raf = 0;
      var tiny = mq.matches, regular = tiny && ![cta, sample, docAction, probe].some(roomy);
      root.toggleAttribute("data-k223-regular", regular);
      var edge = root.clientWidth - 1;
      var initialGap = parseFloat(getComputedStyle(root).fontSize) * 1.25;
      gap(row, "--k223-nav-gap", regular && logo && actions ?
        Math.max(0, Math.min(initialGap, edge - logo.getBoundingClientRect().right - actions.getBoundingClientRect().width)) : null);
      if (docAction) {
        var old = parseFloat(docAction.style.getPropertyValue("--k223-doc-nudge")) || 0;
        var pastEdge = docAction.getBoundingClientRect().right - old - edge;
        gap(docAction, "--k223-doc-nudge", regular && pastEdge > 0 ? -Math.ceil(pastEdge) : null);
      }
      docRows.forEach(function (a) {
        var badge = $("small", a);
        var was = parseFloat(a.style.getPropertyValue("--k223-doc-gap"));
        var excess = badge ? badge.getBoundingClientRect().right + (Number.isFinite(was) ? initialGap - was : 0) - edge : 0;
        gap(a, "--k223-doc-gap", regular && excess > 0 ? Math.max(0, initialGap - Math.ceil(excess)) : null);
      });
      if (h) {
        h.removeAttribute("data-k223-fit");
        var words = $$(".w", h);
        var maxWord = words.reduce(function (a, el) { return Math.max(a, el.getBoundingClientRect().width); }, 0);
        if (tiny && !regular && maxWord > h.clientWidth && h.clientWidth > 0) {
          gap(h, "--k223-title-size", parseFloat(getComputedStyle(h).fontSize) * (h.clientWidth - 2) / maxWord);
          h.setAttribute("data-k223-fit", "");
        } else gap(h, "--k223-title-size", null);
      }
    }
    function schedule() { if (!raf) raf = requestAnimationFrame(update); }
    update();
    window.addEventListener("resize", schedule, {passive:true});
    if (document.fonts) document.fonts.ready.then(schedule);
    if ("ResizeObserver" in window) {
      var observer = new ResizeObserver(schedule);
      [probe, row, sample, cta, docAction].forEach(function (el) { if (el) observer.observe(el); });
    }
  });

  // ---------- вкладки программы (со стрелками на клавиатуре) ----------
  safe(function () {
    $$("[data-tabs]").forEach(function (box) {
      var btns = $$('[role="tab"]', box);
      if (box.hasAttribute("data-program-tabs")) {
        var tablist = $('[role="tablist"]', box);
        if (!tablist || !btns.length || !btns.every(function (b) { return document.getElementById(b.getAttribute("aria-controls")); })) return;
      }
      btns.forEach(function (b, i) {
        var panel = document.getElementById(b.getAttribute("aria-controls"));
        b.id = b.id || "tab-" + b.getAttribute("aria-controls");
        if (panel) panel.setAttribute("aria-labelledby", b.id);
        b.tabIndex = b.getAttribute("aria-selected") === "true" ? 0 : -1;
      });
      function select(btn, focus) {
        btns.forEach(function (b) {
          var on = b === btn;
          b.setAttribute("aria-selected", String(on));
          b.tabIndex = on ? 0 : -1;
          var p = document.getElementById(b.getAttribute("aria-controls"));
          if (p) p.hidden = !on;
        });
        if (focus) {
          var strip = btn.closest(".info-hub__tabs");
          if (strip && strip.scrollWidth > strip.clientWidth + 1) {
            btn.focus({preventScroll:true});
            var item = btn.getBoundingClientRect(), view = strip.getBoundingClientRect();
            if (item.left < view.left || item.right > view.right) {
              strip.scrollLeft += (item.left + item.right - view.left - view.right) / 2;
            }
          } else btn.focus();
        }
      }
      btns.forEach(function (btn, i) {
        btn.addEventListener("click", function () { select(btn, false); });
        btn.addEventListener("keydown", function (e) {
          var n = null;
          if (e.key === "ArrowRight") n = btns[(i + 1) % btns.length];
          else if (e.key === "ArrowLeft") n = btns[(i - 1 + btns.length) % btns.length];
          else if (e.key === "Home") n = btns[0];
          else if (e.key === "End") n = btns[btns.length - 1];
          if (n) { e.preventDefault(); select(n, true); }
        });
      });
      if (box.hasAttribute("data-program-tabs")) {
        select(btns.find(function (b) { return b.getAttribute("aria-selected") === "true"; }) || btns[0], false);
        $$("[data-program-heading]", box).forEach(function (h) { h.hidden = true; });
        tablist.hidden = false;
      }
    });
  });

  // ---------- «Всё главное об учёбе» на телефоне (9.12, Денис): видно только 2 вкладки из 5 — полоска сама медленно едет влево
  // бесконечной лентой: после «Стоимость» сразу снова «Kam der», всегда в одну сторону. Для этого за вкладками стоят их копии
  // (для экранного диктора скрыты, нажатие на копию = нажатие на настоящую). Человек коснулся / прокрутил / нажал — лента стоит. ----------
  safe(function () {
    var strip = $(".info-hub__tabs");
    if (!strip || calm || !window.requestAnimationFrame) return;
    var reducedTabs = matchMedia("(prefers-reduced-motion: reduce)"), cloneMonitor = null;
    var mq = matchMedia("(max-width: 600px)"), seen = false, stop = false, raf = 0, last = 0, wait = 1200, pos = 0, clones = null;
    var orig = $$('[role="tab"]', strip);
    if (!orig.length) return;
    function makeClones() {
      clones = orig.map(function (b) {
        var c = b.cloneNode(true);
        c.removeAttribute("id"); c.removeAttribute("aria-controls"); c.setAttribute("role", "presentation");
        c.setAttribute("aria-hidden", "true"); c.tabIndex = -1; c.setAttribute("data-clone", "");
        c.addEventListener("click", function () { b.click(); });
        strip.appendChild(c);
        return c;
      });
      function sync() { orig.forEach(function (b, k) { clones[k].setAttribute("aria-selected", b.getAttribute("aria-selected")); }); }
      if ("MutationObserver" in window) { cloneMonitor = new MutationObserver(sync); orig.forEach(function (b) { cloneMonitor.observe(b, { attributes: true, attributeFilter: ["aria-selected"] }); }); }
    }
    function loop() { return clones ? clones[0].offsetLeft - orig[0].offsetLeft : 0; }   // ширина одного круга вкладок
    function frame(t) {
      raf = 0;
      if (stop || !seen || !mq.matches || reducedTabs.matches || document.hidden) { strip.style.scrollSnapType = ""; return; }
      var dt = last ? Math.min(t - last, 100) : 16;
      last = t;
      if (!clones && strip.scrollWidth - strip.clientWidth <= 2) return;      // всё и так помещается
      if (!clones) makeClones();
      strip.style.scrollSnapType = "none";                                     // «прилипание» к вкладкам мешало бы плавному ходу
      if (wait > 0) wait -= dt;
      else {
        var w = loop();
        pos += dt * 0.035;                                                     // ≈35 px в секунду, всегда влево
        if (w > 0 && pos >= w) pos -= w;                                       // копии стоят там же, где настоящие, — скачка не видно
        strip.scrollLeft = pos;
      }
      raf = requestAnimationFrame(frame);
    }
    function go() { if (!raf && !stop && seen && !reducedTabs.matches) { last = 0; raf = requestAnimationFrame(frame); } }
    // К22.2: pause the ticker when reduced motion changes in the running browser.
    function motionChange() {
      if (!reducedTabs.matches) {pos = strip.scrollLeft; go(); return;}
      if (raf) cancelAnimationFrame(raf);
      raf = 0; strip.style.scrollSnapType = "";
      if (clones) {
        var width = loop(), current = strip.scrollLeft;
        if (cloneMonitor) cloneMonitor.disconnect();
        cloneMonitor = null;
        clones.forEach(function (clone) {clone.remove();}); clones = null;
        strip.scrollLeft = width > 0 ? current % width : current;
      }
    }
    if (reducedTabs.addEventListener) reducedTabs.addEventListener("change",motionChange);
    else if (reducedTabs.addListener) reducedTabs.addListener(motionChange);
    function halt() { stop = true; if (raf) cancelAnimationFrame(raf); raf = 0; strip.style.scrollSnapType = ""; }
    ["pointerdown", "touchstart", "wheel", "keydown", "focusin", "click"].forEach(function (ev) { strip.addEventListener(ev, halt, { passive: true }); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) { pos = strip.scrollLeft; go(); } }, { threshold: 0.6 }).observe(strip);
    document.addEventListener("visibilitychange", go);
    if (mq.addEventListener) mq.addEventListener("change", go); else if (mq.addListener) mq.addListener(go);
  });

  // ---------- фильтр учителей ----------
  safe(function () {
    var box = $("[data-filters]");
    if (!box) return;
    var cards = $$("[data-teachers] .teacher");
    $$("button", box).forEach(function (b) {
      b.addEventListener("click", function () {
        $$("button", box).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        var f = b.dataset.filter;
        cards.forEach(function (c) { c.classList.toggle("is-hidden", f !== "all" && c.dataset.group !== f); });
      });
    });
  });

  // ---------- FAQ: показать остальные вопросы ----------
  safe(function () {
    var faq = $("[data-faq]");
    var btn = $("[data-faq-more]");
    if (!faq || !btn) return;
    var count = function () { return $$(".faq__more details", faq).length; };   // после конца акции вопрос про розыгрыш убран
    faq.classList.add("is-collapsed");
    btn.textContent = X.faqMore(count());
    btn.parentNode.hidden = false;
    btn.addEventListener("click", function () {
      var open = faq.classList.toggle("is-collapsed") === false;
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? X.faqLess : X.faqMore(count());
    });
  });

  // ---------- калькулятор скидок ----------
  safe(function () {
    $$("[data-calc]").forEach(function (box) {
      var sel = $("[data-calc-select]", box), out = $("[data-calc-price]", box), off = $("[data-calc-off]", box), note = $("[data-calc-note]", box);
      var baseNote = note ? note.textContent : "";
      var base = parseFloat((body.dataset.price || "0").replace(",", "."));
      if (!sel || !out || !base) return;
      function upd() {
        var pct = parseInt(sel.value, 10) || 0;
        var price = Math.round(base * (100 - pct)) / 100;
        out.textContent = price % 1 === 0 ? String(price) : price.toFixed(2).replace(".", ",");
        off.textContent = pct ? X.discount(pct) : X.noDiscount;
        var opt = sel.options[sel.selectedIndex];
        if (note) note.textContent = pct && opt && opt.dataset.note ? opt.dataset.note + " " + baseNote : baseNote;
      }
      sel.addEventListener("change", upd);
      upd();
    });
  });

  // человечки-кубики (в шапках, бегают за мышкой, переходы между страницами) — в отдельном файле buddies.js
})();

// ---------- меню: вкладка-список («Mācību informācija ▾») ----------
// Мышью — раскрывается при наведении (CSS, и в широком меню, и в бургер-меню), нажимать не нужно.
// Пальцем (нет наведения) и с клавиатуры (Enter/пробел) — по нажатию, здесь. Изначально всегда закрыто.
(function () {
  var drops = document.querySelectorAll(".nav__drop");
  if (!drops.length) return;
  var hoverMQ = window.matchMedia("(hover: hover) and (pointer: fine)");
  function closeAll(except) { drops.forEach(function (d) { if (d !== except) d.setAttribute("aria-expanded", "false"); }); }
  drops.forEach(function (d) {
    d.addEventListener("click", function (e) {
      e.stopPropagation();
      if (e.detail > 0 && hoverMQ.matches) return;          // щелчок мышью: список и так открыт наведением — не «залипаем» открытым
      var open = d.getAttribute("aria-expanded") !== "true";
      closeAll(d); d.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  // мышь ушла с вкладки — закрыто
  document.querySelectorAll(".nav__group").forEach(function (g) {
    g.addEventListener("mouseenter", function () { if (hoverMQ.matches) { var d = g.querySelector(".nav__drop"); closeAll(d); d.setAttribute("aria-expanded", "true"); } });
    g.addEventListener("mouseleave", function () { if (hoverMQ.matches) g.querySelector(".nav__drop").setAttribute("aria-expanded", "false"); });
  });
  // бургер-меню открыли или закрыли — вкладка снова закрыта
  var burger = document.querySelector(".burger");
  if (burger) burger.addEventListener("click", function () { closeAll(); });
  var mob = window.matchMedia("(max-width: 1260px)");
  document.addEventListener("click", function (e) { if (!mob.matches && !e.target.closest(".nav__group")) closeAll(); });   // на телефоне группа живёт внутри бургер-меню
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var g = document.activeElement && document.activeElement.closest && document.activeElement.closest(".nav__group");
    closeAll();
    if (g) g.querySelector(".nav__drop").focus();          // фокус возвращаем на вкладку
  });
  // с клавиатуры: ушёл Tab-ом из группы — список закрывается
  document.querySelectorAll(".nav__group").forEach(function (g) {
    g.addEventListener("focusout", function (e) { if (!g.contains(e.relatedTarget)) g.querySelector(".nav__drop").setAttribute("aria-expanded", "false"); });
  });
})();

// ---------- прозрачная шапка берёт вид того, что под ней: над фиолетовым верхом — фиолетовое стекло, над акцией и подвалом — тёмное,
// в обоих случаях светлый текст и белый логотип; над белым — светлая шапка и обычный логотип ----------
(function () {
  var bar = document.querySelector(".topbar");
  var darks = document.querySelectorAll(".hero, .page-head, .promo, .footer");
  if (!bar) return;
  var ticking = false;
  function check() {
    ticking = false;
    var hero = document.querySelector(".hero");
    var desktopHero = !!hero && window.matchMedia("(min-width: 1261px)").matches;
    var top = window.scrollY < 8, stuck = false, on = false, grad = false;
    if (desktopHero) {
      stuck = hero.getBoundingClientRect().bottom <= bar.offsetHeight;
      on = grad = !stuck;
    } else {
      var y = bar.offsetHeight / 2;
      darks.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top <= y && r.bottom >= y) { on = true; if (el.matches(".hero, .page-head")) grad = true; }
      });
    }
    scrollWrites.push(function () {
      bar.classList.toggle("topbar--clear", desktopHero);
      bar.classList.toggle("is-top", top);
      bar.classList.toggle("is-stuck", stuck);
      bar.classList.toggle("topbar--dark", on);
      bar.classList.toggle("topbar--grad", grad);
    });
  }
  function schedule() { if (!ticking) { ticking = true; scrollSchedule(check); } }
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  schedule();
})();

// Слои необязательны: пока файлов нет, остаётся обычный цветной логотип.
(function () {
  var logo = document.querySelector(".topbar .logo");
  if (!logo) return;
  var names = ["p", "c", "t"], images = [], loaded = 0;
  names.forEach(function (name) {
    var img = new Image();
    img.className = "lg lg-" + name;
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    img.onload = function () {
      loaded++;
      if (loaded === names.length) {
        images.forEach(function (layer) { logo.appendChild(layer); });
        logo.classList.add("has-layers");
      }
    };
    images.push(img);
    img.src = logo.querySelector(".logo__color").src.replace(/logo\.webp(?:\?.*)?$/, "logo-" + name + ".webp");
  });
})();

(function () {
  var lang = document.querySelector(".topbar__lang-desktop");
  if (!lang) return;
  document.addEventListener("click", function (e) { if (!lang.contains(e.target)) lang.open = false; });
  lang.addEventListener("keydown", function (e) { if (e.key === "Escape" && lang.open) { lang.open = false; lang.querySelector("summary").focus(); } });
  // 7.12 Денис: мышью список открывается наведением, как «Об учёбе»; пальцем и с клавиатуры — по нажатию, как раньше
  var hoverMQ = window.matchMedia("(hover: hover) and (pointer: fine)"), shut = 0;
  lang.addEventListener("mouseenter", function () { if (hoverMQ.matches) { clearTimeout(shut); lang.open = true; } });
  lang.addEventListener("mouseleave", function () { if (hoverMQ.matches) { clearTimeout(shut); shut = setTimeout(function () { lang.open = false; }, 150); } });   // 150 мс — успеть перевести мышь через щель к списку
  lang.querySelector("summary").addEventListener("click", function (e) { if (e.detail > 0 && hoverMQ.matches && lang.open) e.preventDefault(); });   // щелчок мышью: список и так открыт наведением — не закрываем
})();

// 7.12 Денис выбрал стиль А: живые иконки. 9.12: грузим и на телефоне — там они оживают от касания.
(function () {
  if (!document.querySelector("img.stats__ico3d, .enroll--solo .steps img[data-icon]")) return;
  var script = document.createElement("script");
  script.src = new URL("ikonki.js", document.currentScript.src).href;
  script.defer = true;
  document.head.appendChild(script);
})();
