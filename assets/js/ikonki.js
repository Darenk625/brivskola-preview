(() => {
  'use strict';
  // 7.12 Денис выбрал стиль А; адреса не зависят от языка страницы.
  const assets = new URL('../img/ikony/zhivye/', document.currentScript.src);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => reduced.matches || document.documentElement.classList.contains('calm');
  const svg = (body, size = 80) => `<svg class="zi-layer" aria-hidden="true" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const layer = name => `<span class="zi-layer zi-${name}" aria-hidden="true"></span>`;
  const image = (name, cls) => `<img class="zi-layer zi-${cls}" src="${new URL(name, assets).href}" alt="" aria-hidden="true">`;
  const drawings = {
    atestats: () => layer('paper') + layer('badge') + svg(`
      <g class="zi-ink" fill="none" stroke="#2457D6" stroke-width="6" stroke-linecap="round">
        <path class="zi-line zi-line1" pathLength="1" d="M88.2 73.5 L193.4 87.7"/>
        <path class="zi-line zi-line2" pathLength="1" d="M88 108.7 L193.2 118.3"/>
        <path class="zi-line zi-line3" pathLength="1" d="M87.1 142.2 L168.1 147"/>
      </g><path class="zi-check" pathLength="1" d="M179 208 L195 224.5 L226.5 190.5" fill="none" stroke="white" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`, 288),
    '2klases': () => layer('two') + layer('shine'),
    vieta: () => `<span class="zi-layer zi-earth" aria-hidden="true">${svg('<circle cx="142.4" cy="142.5" r="121" fill="#2F7FE0"/><path class="zi-land" fill="#46A35A"/>', 288)}</span>` +
      layer('highlight') + `<span class="zi-layer zi-clouds" aria-hidden="true">${svg('<g class="zi-cloud-motion" fill="white"><ellipse cx="25" cy="87" rx="25" ry="8"/><ellipse cx="84" cy="145" rx="32" ry="9"/><ellipse cx="145" cy="68" rx="26" ry="7"/></g>', 288)}</span>` + layer('pin'),
    grafiks: () => image('grafiks-bez-strelok.webp', 'clock-base') + layer('face') + layer('rim') +
      svg(`<g transform="translate(158.7 141.7) scale(.92 1)" fill="none" stroke-linecap="round">
        <g class="zi-spin zi-hour"><path d="M0 0 L0 -50" transform="rotate(304.5)" stroke="#1F2A55" stroke-width="9"/></g>
        <g class="zi-spin zi-minute"><path d="M0 0 L0 -80" transform="rotate(54)" stroke="#1F2A55" stroke-width="7"/></g>
        <g class="zi-spin zi-second"><path d="M0 20 L0 -87" stroke="#E5483B" stroke-width="2.5"/></g>
      </g>`, 288).replace('zi-layer"', 'zi-layer zi-hands"') + image('grafiks-centr.png', 'cap'),
    'solis-1': id => svg(`<defs><linearGradient id="${id}-p" x2="1" y2="1"><stop stop-color="#FFD45C"/><stop offset="1" stop-color="#F5A623"/></linearGradient></defs>
      <g class="zi-step-lines" fill="none" stroke="#2457D6" stroke-width="3" stroke-linecap="round">
        <path class="zi-step-line zi-sline1" pathLength="1" d="M27 27h20"/><path class="zi-step-line zi-sline2" pathLength="1" d="M27 35h18"/><path class="zi-step-line zi-sline3" pathLength="1" d="M27 43h12"/>
      </g><g class="zi-pencil"><path d="M35 58l3-10 19-19a4 4 0 0 1 6 6L44 54z" fill="url(#${id}-p)"/><path d="m35 58 9-4-6-6z" fill="#F6D2A2"/><circle cx="35.8" cy="57.2" r="1.2" fill="#303038"/><path d="m56 31 4 4" stroke="#fff" stroke-width="2" opacity=".7"/></g>`),
    'solis-2': id => svg(`<defs><linearGradient id="${id}-g" x2="1" y2="1"><stop stop-color="#3DDC84"/><stop offset="1" stop-color="#12965A"/></linearGradient><clipPath id="${id}-clip"><circle cx="55" cy="52" r="13"/></clipPath></defs>
      <path d="M25 27h21M25 35h17M25 43h12" fill="none" stroke="#2457D6" stroke-width="3" stroke-linecap="round"/>
      <circle cx="55" cy="52" r="13" fill="url(#${id}-g)"/><g clip-path="url(#${id}-clip)" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><g class="zi-arrow"><path d="M48 52h13m-5-5 5 5-5 5"/><path d="M22 52h13m-5-5 5 5-5 5"/></g></g>`),
    'solis-3': id => svg(`<defs><linearGradient id="${id}-card" x2="1" y2="1"><stop stop-color="#3B82F6"/><stop offset="1" stop-color="#1E3A8A"/></linearGradient></defs>
      <path class="zi-signature" pathLength="1" d="M23 56c3-1 4-7 6-5s-1 5 2 5 3-3 6-2" fill="none" stroke="#2457D6" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="42" y="44" width="28" height="20" rx="4" fill="url(#${id}-card)"/><path d="M44 50h24" stroke="white" stroke-width="3" opacity=".45"/>
      <path class="zi-pop" d="m50 57 3 3 6-7" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`),
    'solis-4': id => svg(`<defs><linearGradient id="${id}-screen" x2="1" y2="1"><stop stop-color="#5BB8FF"/><stop offset="1" stop-color="#2F6BFF"/></linearGradient></defs>
      <rect x="18" y="18" width="44" height="31" rx="3" fill="url(#${id}-screen)"/>
      <g class="zi-key" fill="none" stroke="#F5B82E" stroke-linecap="round" stroke-linejoin="round"><circle cx="38" cy="34" r="6" stroke-width="4"/><path d="m43 38 9 8m-4-4 3-3m0 6 3-3" stroke-width="3.5"/></g>
      <g fill="white"><circle class="zi-spark zi-spark1" cx="25" cy="26" r="1.2"/><circle class="zi-spark zi-spark2" cx="53" cy="25" r="1.3"/><circle class="zi-spark zi-spark3" cx="57" cy="39" r="1"/></g>`)
  };

  const globes = [];
  document.querySelectorAll('img.stats__ico3d[data-icon], .enroll--solo .steps li > img[data-icon]').forEach((img, index) => {
    const name = img.dataset.icon;
    if (!drawings[name]) return;
    const wrap = document.createElement('span');
    wrap.className = 'zi zi--' + name;
    wrap.setAttribute('aria-hidden', 'true');
    img.before(wrap);
    wrap.appendChild(img);
    wrap.insertAdjacentHTML('beforeend', drawings[name]('zi-' + index));
    if (name === 'vieta') globes.push({ card: wrap.closest('li'), land: wrap.querySelector('.zi-land'), longitude: 10, live: false, last: 0, raf: 0 });
  });

  // 7.12 Денис выбрал стиль А: очертания суши взяты из образца.
  const land = [
  // Северная Америка
  [[-168,66],[-162,70],[-156,71.5],[-141,69.7],[-128,70],[-115,68],[-100,68],[-95,72],[-85,70],[-80,66],[-82,62],[-93,58],[-90,57],[-80,55],[-78,60],[-72,62],[-64,60],[-56,53],[-60,48],[-66,45],[-70,43],[-74,40],[-76,37],[-80,32],[-81,28],[-80,25.5],[-82,27],[-84,30],[-89,30],[-94,29.5],[-97,27],[-98,22],[-96,19],[-91,19],[-87,21],[-87,16],[-84,15],[-83,10],[-80,8],[-78,8],[-80,9.5],[-83,8.5],[-86,11],[-88,13.5],[-92,15],[-96,16],[-101,17.5],[-105,20],[-109,23],[-112,26.5],[-115,30],[-117,32.5],[-120,34.5],[-122.5,37.5],[-124,40],[-124,46],[-123,49],[-127,51],[-131,55],[-136,58],[-140,60],[-146,61],[-152,59],[-158,57],[-163,55],[-158,58],[-162,60],[-165,62],[-165,64],[-168,66]],
  // Гренландия
  [[-73,78],[-60,82],[-35,83.5],[-20,82],[-18,77],[-22,72],[-24,69],[-32,68],[-40,65],[-43,60],[-48,61],[-52,65],[-54,69],[-58,75],[-66,77],[-73,78]],
  // Баффинова земля и острова Канады
  [[-90,72],[-80,73.5],[-68,70],[-62,66.5],[-66,62],[-72,63.5],[-78,64.5],[-80,69],[-90,72]],
  [[-120,72],[-100,76],[-85,77],[-95,73],[-110,71],[-120,72]],
  // Куба
  [[-85,22],[-82,23.2],[-77,22],[-74,20],[-78,20.7],[-85,22]],
  // Южная Америка
  [[-80,9],[-77,8],[-72,12],[-63,10.5],[-60,8],[-52,5],[-50,0],[-44,-2.5],[-35,-5],[-35,-9],[-39,-14],[-39,-18],[-41,-22],[-48,-26],[-53,-34],[-58,-38],[-62,-39],[-65,-42],[-67,-46],[-69,-51],[-68,-55],[-71,-54],[-74,-50],[-75,-44],[-73.5,-37],[-71.5,-30],[-70.5,-20],[-75,-15],[-77,-12],[-80,-6],[-81,-3],[-80,1],[-78,3],[-77,7],[-80,9]],
  // Африка
  [[-17,21],[-16,28],[-10,30],[-9,33],[-6,35.8],[0,35.5],[10,37],[11,33.5],[20,32],[25,32],[32,31.5],[34,28],[38,22],[43,12.5],[51,11.5],[51,10],[48,5],[44,1],[40,-3],[39,-8],[40,-15],[35,-20],[35,-24],[33,-27],[30,-31],[27,-34],[20,-35],[18,-33],[18,-30],[15,-26],[13,-20],[12,-13],[13,-6],[9,-1],[9,4],[5,6],[-2,5],[-8,4.5],[-12,7.5],[-15,11],[-17,14.5],[-17,21]],
  // Мадагаскар
  [[44,-25],[47,-25],[50,-15],[49,-12],[44,-17],[44,-25]],
  // Евразия
  [[-9,37],[-9,43],[-2,43.5],[-1.5,46.5],[-4.5,48.5],[2,51],[5,53.5],[8.5,54],[8,57],[10.5,57.5],[12,55.5],[14,54],[20,54.5],[22,58],[24,60],[28,60],[22.5,61],[21,63],[25,65.5],[21,65],[17,62.5],[18.5,60],[16,56],[12,56.2],[11,59],[5.5,58.5],[5,62],[14,67],[19,70],[26,71],[30,70],[41,67.5],[44,68.5],[53,68],[60,69],[68,72.5],[73,72],[80,73],[87,75],[97,76],[105,78],[112,76],[120,73],[130,71],[140,72.5],[150,71],[160,70],[170,70],[180,68.5],[180,65],[178,62.5],[172,61],[164,60],[163,57.5],[162,55],[157,51],[156,57],[160,61],[155,59.5],[143,59.5],[137,54],[141,52],[140,47.5],[135,43],[130,42],[129,38],[126.5,34.5],[126,37.5],[124.5,40],[121.5,39],[119,37.5],[121,36.5],[122.5,37],[120.5,34],[122,31],[121.5,28],[119,25],[115,22.5],[110.5,21],[108,21.5],[106.5,19],[109,15],[109,11.5],[105,8.6],[103,10.5],[101,13],[100,10],[103,5],[104,1.4],[101,3],[98.5,8],[98,12],[97.5,16.5],[94.5,16],[94,19],[91.5,22.5],[90,22],[87,21.5],[86,20],[84,18],[80.3,15.5],[80,10.5],[77.5,8],[76.3,9.5],[73,17],[72.8,21],[70,22.5],[68,23.5],[66.5,25.4],[61.5,25.2],[57,26],[56.5,27],[54,27],[51,28.5],[50,30],[48.5,29.7],[50,26.5],[51.5,25],[56,26.5],[58.5,23.5],[59.8,22.3],[57,18.5],[55,17],[52,16],[49,14],[44,12.7],[43,14],[42.5,16],[39,21.5],[36.5,26],[34.7,28],[33.5,28],[32.5,30],[34,31.3],[35.5,33.5],[36,36],[32,36.5],[28,36.7],[26.5,38.5],[26,40],[23,40.5],[23,38],[21.5,37],[19.5,40],[19,42],[16,43.5],[13.5,45.5],[12.3,44.5],[16,41.5],[18.5,40.2],[17,39],[16,38],[15.7,40],[12,41.8],[10.5,43],[8.5,44.3],[4,43.4],[3,42],[0.5,40.5],[-0.5,38],[-2,36.7],[-5.5,36],[-6.5,36.8],[-9,37]],
  // Британия, Ирландия, Исландия
  [[-5.5,50],[1.5,51],[1.7,52.8],[-0.5,54.5],[-2,55.8],[-1.8,57.6],[-3.3,58.6],[-5,58.5],[-6.2,57],[-5,55],[-3,54],[-4.5,53.3],[-3,51.5],[-5.5,50]],
  [[-10,51.6],[-6,52],[-6,54],[-8,55.3],[-10,54],[-10,51.6]],
  [[-24,65.5],[-22,66.4],[-15,66.5],[-13.5,65],[-18,63.4],[-22,63.8],[-24,65.5]],
  // Япония, Филиппины
  [[130,31],[132,34],[135,34],[140,35],[141,38],[142,41],[141,45.5],[145,44],[143,42],[141.5,40],[140,36],[137,34.5],[133,33],[130,31]],
  [[120,18.5],[122,18.5],[122.2,14],[124,12.5],[126,7],[122,7],[121,10],[120,14],[120,18.5]],
  // Суматра, Ява, Борнео, Новая Гвинея
  [[95,5.5],[98,4],[104,-2],[106,-6],[102,-4],[97,1],[95,5.5]],
  [[105,-6],[108,-6.5],[114.5,-7.7],[114,-8.7],[106,-7.5],[105,-6]],
  [[109,1.5],[110.5,-3],[116,-4],[117.5,0.5],[119,5],[117,7],[115,5],[111,3],[109,1.5]],
  [[131,-1],[135,-3.5],[141,-2.6],[147,-6],[150,-10.5],[144,-8],[141,-9],[138,-8],[135,-4.5],[132,-3.5],[131,-1]],
  // Австралия, Тасмания, Новая Зеландия
  [[113.5,-22],[114,-26],[115,-34],[118,-35],[123,-34],[129,-31.5],[135,-34.5],[138,-35.5],[140,-38],[146,-39],[150,-37.5],[153,-31],[153.5,-25],[150.5,-22],[146,-19],[145.5,-14.5],[143.5,-11],[142,-13],[141.5,-17],[139,-17.5],[136.5,-15],[137,-12],[132,-11.5],[130,-13],[127,-14],[125,-16],[122,-18],[120,-20],[116,-21],[113.5,-22]],
  [[145,-41],[148,-41],[148,-43],[146,-43.5],[145,-41]],
  [[172.5,-34.5],[174.5,-36],[178.5,-37.5],[176.5,-40],[175,-41.5],[174,-41],[172,-43],[170.5,-45.5],[167,-46.3],[168.5,-44],[171.5,-41.5],[173,-40.5],[174.5,-39],[173,-35],[172.5,-34.5]]
  // Антарктиду убрал Claude 7.12: при наклоне взгляда сверху она почти не видна, а её кольцо вокруг полюса заливало весь шар
];
  const dense = land.map(points => {
    const result = [];
    points.forEach(([lon, lat], i) => {
      const [nextLon, nextLat] = points[(i + 1) % points.length];
      const dx = ((nextLon - lon + 540) % 360) - 180, dy = nextLat - lat;
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 3));
      for (let j = 0; j < n; j++) result.push([lon + dx * j / n, lat + dy * j / n]);
    });
    return result;
  });
  const rad = Math.PI / 180, sinTilt = Math.sin(18 * rad), cosTilt = Math.cos(18 * rad);
  function project(lon, lat, center) {
    const phi = lat * rad, delta = (lon - center) * rad, cp = Math.cos(phi), sp = Math.sin(phi);
    let x = 121 * cp * Math.sin(delta), y = 121 * (cosTilt * sp - sinTilt * cp * Math.cos(delta));
    const visible = sinTilt * sp + cosTilt * cp * Math.cos(delta) > 0;
    if (!visible) { const length = Math.hypot(x, y); if (length > 1e-8) { x *= 121 / length; y *= 121 / length; } }
    return [142.4 + x, 142.5 - y, visible];
  }
  function draw(item) {
    item.land.setAttribute('d', dense.map(points => {
      const p = points.map(([lon, lat]) => project(lon, lat, item.longitude));
      return p.some(point => point[2]) ? p.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + ' Z' : '';
    }).join(' '));
  }
  function start(item) {
    if (item.raf) return;
    item.last = 0;
    const frame = time => {
      if (item.card.classList.contains('zi-tap')) item.until = time + 500;
      if ((item.live || item.card.classList.contains('zi-tap')) && !calm() && item.last) {
        item.longitude = (item.longitude - 36 * (time - item.last) / 1000 + 360) % 360;
        draw(item);
      }
      item.last = time;
      if (item.live || time < item.until) item.raf = requestAnimationFrame(frame);
      else { item.raf = 0; item.last = 0; }
    };
    item.raf = requestAnimationFrame(frame);
  }
  // 9.12: на телефоне нет наведения — иконка оживает от касания (класс zi-tap) на 4 с; касание другой гасит прежнюю.
  const tapCards = [...document.querySelectorAll('.zi')].map(icon => icon.closest('li')).filter(Boolean);
  let tapTimer = 0;
  const untap = () => tapCards.forEach(card => card.classList.remove('zi-tap'));
  tapCards.forEach(card => card.addEventListener('click', event => {
    if (event.pointerType === 'mouse' || matchMedia('(hover: hover)').matches) return;
    untap();
    card.classList.add('zi-tap');
    globes.forEach(item => { if (item.card === card) start(item); });
    clearTimeout(tapTimer);
    tapTimer = setTimeout(untap, 4000);
  }));
  globes.forEach(item => {
    draw(item);
    item.card.addEventListener('pointerenter', () => { item.live = true; start(item); });
    item.card.addEventListener('pointerleave', () => { item.live = false; item.until = performance.now() + 500; start(item); });
    if (item.card.matches(':hover')) { item.live = true; start(item); }
  });
  function resetCalm() {
    if (calm()) globes.forEach(item => { item.longitude = 10; draw(item); });
  }
  reduced.addEventListener('change', resetCalm);
  new MutationObserver(resetCalm).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
})();

