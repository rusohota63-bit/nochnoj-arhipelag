(() => {
  'use strict';
  const root = document.querySelector('.nz-map');
  const $ = selector => root.querySelector(selector);
  const { modules, routes, islands, startLit } = window.NZ_MAP;
  const { остров: homes, архипелаг: places, дорожка: path, домики_на_архипелаге: cottages } = window.NZ_COORDS;
  const sea = $('.nz-sea'), land = $('.nz-land'), stage = $('.nz-stage');
  const panel = $('.nz-panel'), scroll = $('.nz-scroll'), grip = $('.nz-grip');
  const goals = $('.nz-goals'), directory = $('.nz-index'), resume = $('.nz-continue');
  const mobile = matchMedia('(max-width: 760px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'nz-map:vaib:lit-v1';
  const count = modules.length;
  const getIsland = id => islands.find(i => i.id === id);
  const getPlace = id => places.find(p => p.ключ === id);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const percent = n => (100 * n) + '%';
  const xy = (el, p) => {
    el.style.left = percent(p.x);
    el.style.top = percent(p.y);
  };
  function create(parent, name, tag = 'div') {
    const el = document.createElement(tag);
    el.className = 'nz-' + name;
    parent.append(el);
    return el;
  }
  const shapes = {
    back: 'M20 12H4m7-7-7 7 7 7',
    prev: 'm15 6-6 6 6 6', next: 'm9 6 6 6-6 6', down: 'm6 9 6 6 6-6',
    close: 'M6 6l12 12M6 18 18 6', check: 'm4 12 5 5L20 6',
    compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16.8 7.2l-2.9 6.7-6.7 2.9 2.9-6.7zM10.1 10.1l3.8 3.8M12 2v2m0 16v2M2 12h2m16 0h2',
    reset: 'M3 4v6h6M3 10a9 9 0 1 1 1 7',
    text: 'm15 5 4 4M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1z',
    pic: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l6-6 4 4 3-3 5 5M16 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
    video: 'M4 5h10q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2Zm12 5 6-4v12l-6-4',
    site: 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM2 9h20M6 6.5h.1M9 6.5h.1',
    money: 'M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12q0 2 2 2h15V8m1 5h-5v3h5z',
    docs: 'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h6',
    content: 'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4m-8 8 3 3 5-5',
    sell: 'M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2ZM8 7V3h8v4M2 12q10 5 20 0m-10 1v3',
    flag: 'M6 21V4h12l-3 4.5 3 4.5H6',
    external: 'M6 18 18 6M7 6h11v11'
  };
  const icon = name => `<svg class="nz-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${shapes[name]}"/></svg>`;
  const plural = (n, one, few, many) => n % 100 >= 11 && n % 100 <= 14 ? many :
    n % 10 === 1 ? one : [2,3,4].includes(n % 10) ? few : many;
  const lessons = n => n + ' ' + plural(n,'урок','урока','уроков');
  const next = () => modules.find(m => !lit.has(m.id));
  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(saved) && saved.every(i => modules.some(m => m.id === i))) return new Set(saved);
    } catch {}
    return new Set(startLit);
  }
  function saveProgress() {
    try { localStorage.setItem(key, JSON.stringify([...lit])); } catch {}
  }
  let lit = loadProgress();
  let world = sea, route = null, selected = null, restoreFocus = null;
  let width, height, x, y, zooming = false, walk, pan, gripDrag;
  const onLand = () => world === land;
  const ratio = () => onLand() ? 1600 / 2400 : 1351 / 2400;
  const activePoint = () => selected ?? (onLand() ? homes[next()?.id ?? 4] : getPlace('vaib'));

  // Тёплые фрагменты вырезаны из того же рисунка в его собственных координатах.
  function lights(parent, file, points, radius, aspect) {
    const src = 'img/' + file + '.webp';
    const full = create(parent,'full','img');
    full.alt = '';
    full.src = src;
    const size = 2 * radius;
    return points.map(p => {
      const spot = create(parent,'warm');
      xy(spot, p);
      spot.style.width = percent(size);
      spot.style.height = percent(size / aspect);
      const img = create(spot,'patch','img');
      img.src = src;
      img.alt = '';
      img.style.width = percent(1 / size);
      xy(img, {x: .5 - p.x / size, y: .5 - p.y * aspect / size});
      return spot;
    });
  }
  const smallLights = lights(sea, 'arhipelag', cottages, .0235, 1351 / 2400);
  const bigLights = lights(land, 'ostrov-svet', homes, .081, 2 / 3);
  const windows = homes.map(() => create($('.nz-windows'),'window','i'));

  const svg = parent => {
    const el = document.createElementNS('http://www.w3.org/2000/svg','svg');
    el.setAttribute('viewBox', '0 0 2400 ' + (parent === sea ? 1351 : 1600));
    el.setAttribute('class','nz-lines');
    el.setAttribute('aria-hidden','true');
    parent.append(el);
    return el;
  };
  const seaLines = svg(sea), landLines = svg(land);
  const pts = (arr, h) => arr.map(p => (2400*p.x) + ',' + (h*p.y)).join(' ');
  const poly = (arr, cls, h = 1600) => `<polyline points="${pts(arr,h)}" class="nz-${cls}" ${cls === 'course' ? 'pathLength="1"' : ''}/>`;
  const channels = {
    west: [[.215,.626],[.196,.497],[.238,.368]],
    south: [[.342,.717],[.426,.766],[.535,.745]],
    middle: [[.322,.632],[.357,.584],[.379,.548]],
    northWest: [[.35,.336],[.391,.379],[.413,.411]],
    northEast: [[.531,.418],[.566,.365],[.602,.33]],
    east: [[.725,.375],[.771,.423],[.783,.526]],
    southEast: [[.518,.569],[.54,.59],[.567,.606]]
  };
  const links = Object.fromEntries(Object.entries(channels).map(([name,arr]) => [name,arr.map(([x,y]) => ({x,y}))]));
  const net = Object.values(links).map(arr => `<g class="nz-links"><polyline points="${pts(arr,1351)}"/>` +
    arr.map(({x,y},i) => `<circle cx="${x*2400}" cy="${y*1351}" r="${i===1?7:4}" class="${i===1?'':'nz-dot'}"/>`).join('') + '</g>').join('');
  function shimmer() {
    const glints = [[.263,.603],[.251,.263],[.282,.321],[.456,.447],[.398,.489],[.515,.489],[.638,.291],[.69,.278],[.754,.292]];
    const waves = [[.153,.072],[.152,.112],[.281,.798],[.265,.827],[.46,.627],[.641,.37],[.586,.842],[.301,.394]];
    for (const [name, points] of [['twinkle',glints],['ripple',waves]]) {
      points.forEach(([x,y],i) => {
        const el = create(sea,name);
        xy(el,{x:x-(name === 'twinkle' ? .013 : .02), y:y-(name === 'twinkle' ? .023 : 0)});
        el.style.animationDelay = -i * 1.43 + 's';
      });
    }
  }
  shimmer();
  const shade = create(sea, 'shade');
  sea.append(seaLines);
  const doors = homes.map(h => path.findIndex(p => p.x === h.дверь.x && p.y === h.дверь.y));
  const feet = homes.map((h,i) => {
    const target = h.x + (i < 2 ? .108 : [5,6,7].includes(i) ? .074 : -.084);
    return path.reduce((best,p,j) => {
      const distance = q => Math.hypot(q.x-target,q.y-h.дверь.y);
      return distance(p)<distance(path[best]) ? j : best;
    },doors[i]);
  });
  const traveler = create(land,'natela');
  traveler.innerHTML = '<img src="img/mini-natela.webp" alt="Натэла с фонарём" draggable="false">';
  let follow, voyage;
  function guide(from, to) {
    follow?.cancel();
    walk?.cancel();
    walk = null;
    traveler.hidden = to == null;
    if (to == null) return;
    xy(traveler,path[feet[to]]);
    if (from == null || from === to || reduced.matches || !onLand()) return;
    const a = feet[from], b = feet[to];
    const steps = path.slice(Math.min(a,b),Math.max(a,b)+1);
    if (a>b) steps.reverse();
    const timing = {duration:clamp(steps.length*100,1200,5200),delay:650,easing:'ease-in-out'};
    walk = traveler.animate(steps.map((p,i) => ({
      transform: `translate(${(p.x-path[b].x)*width}px,${(p.y-path[b].y)*height}px) translate(-39%,${i%2 ? -99 : -97}%)`
    })), {...timing,fill:'backwards'});
    if (mobile.matches) {
      // Панорама повторяет изгибы дороги. На концах маршрута в центре кадра стоит дом.
      const frames = steps.map((p,i) => {
        const part = i/(steps.length-1);
        const center = p.x + (1-part)*(homes[from].x-path[a].x) + part*(homes[to].x-path[b].x);
        const dx = clamp(root.clientWidth/2-width*center,root.clientWidth-width,0);
        return {transform: `translate3d(${dx}px,${y}px,0)`};
      });
      follow = land.animate(frames,timing);
      follow.onfinish = () => {
        if (panel.hidden && onLand()) position(homes[to],true);
      };
    }
  }
  function lines() {
    const seaRoute = route && {lnf:links.west,vaib:links.south,video:[...links.middle,{x:.45,y:.498},...links.northEast]}[route.island];
    seaLines.innerHTML = net + (seaRoute ? poly(seaRoute,'course',1351) : '');
    const p = selected?.ключ ? selected : route ? getPlace(route.island) : null;
    shade.style.opacity = p ? '1' : '0';
    seaLines.style.opacity = p && !seaRoute ? '.45' : '1';
    if (p) {
      const mask = `radial-gradient(circle at ${percent(p.x)} ${percent(p.y)},transparent ${p.радиус*106}%,#000 ${p.радиус*145}%)`;
      shade.style.webkitMaskImage = shade.style.maskImage = mask;
    }
    const n = next()?.id ?? count;
    const end = route?.modules?.at(-1);
    landLines.innerHTML = (n>1 ? poly(path.slice(0,doors[n-1]+1),'road') : '') +
      (n>0 && n<count ? poly(path.slice(doors[n-1],doors[n]+1),'dash') : '') +
      (end ? poly(path.slice(doors[0],doors[end]+1),'course') : '');
  }
  function pin(parent,p,w,h,open) {
    const btn = create(parent,'place','button');
    btn.classList.add(parent === sea ? 'nz-isle' : 'nz-home');
    btn.type = 'button';
    btn.style.width = percent(w);
    btn.style.height = percent(h);
    xy(btn,p);
    btn.setAttribute('aria-haspopup','dialog');
    btn.addEventListener('click',open);
    btn.addEventListener('focus',() => {
      if (btn.matches(':focus-visible') && panel.hidden) position(p);
    });
    return btn;
  }
  const islandPins = islands.map(i => {
    const p = getPlace(i.id);
    const top = {prichal:.579,lnf:.199,klub:.373,video:.179,vaib:.514}[i.id];
    return pin(sea,p,2*p.радиус,2*(p.y-top),()=>showIsland(i));
  });
  const homePins = homes.map((p,i) => pin(land,p,.106,p.высота+.01,()=>showHome(i)));
  function markers() {
    const focus = selected?.ключ || route?.island;
    islands.forEach((i,j) => {
      const btn = islandPins[j];
      const status = i.open ? `<span class="nz-count">горит ${lit.size} из ${count}</span>` : '';
      btn.innerHTML = `<span class="nz-tag">${i.name}<span class="nz-sub">${i.sub}${status}</span></span>`;
      btn.classList.toggle('nz-current',focus === i.id);
      btn.classList.toggle('nz-muted',!!focus && focus !== i.id);
    });
    modules.forEach((m,i) => {
      const btn = homePins[i], done = lit.has(i), up = next() === m;
      const stop = (route?.modules?.indexOf(i) ?? -1)+1;
      const state = done ? 'пройден' : up ? 'следующий' : 'впереди';
      btn.classList.toggle('nz-passed',done);
      btn.classList.toggle('nz-up',up);
      btn.classList.toggle('nz-on-route',!!stop);
      btn.classList.toggle('nz-current',selected === homes[i]);
      btn.setAttribute('aria-label',`Модуль ${i}. ${m.label}, ${state}` + (stop ? ', остановка ' + stop : ''));
      btn.innerHTML = `<span class="nz-tag"><span class="nz-number">${i}</span>${m.label}${done ? icon('check') : ''}</span>` +
        (stop ? `<span class="nz-stop ${path[feet[i]].x > homes[i].x ? 'nz-west' : ''}">${icon('flag')}</span>` : '');
    });
    goals.querySelectorAll('button').forEach(btn => btn.setAttribute('aria-pressed',btn.dataset.id === route?.id));
  }
  function status() {
    const done = !next();
    $('.nz-status strong').textContent = done ? 'Весь остров горит. Девять модулей пройдены' : `Горит ${lit.size} из ${count} домов`;
    resume.hidden = done;
    if (!done) resume.textContent = 'Продолжить: ' + next().label;
  }
  function update(from) {
    const done = !next();
    root.classList.toggle('nz-done',done);
    status();
    modules.forEach((_,i) => {
      [bigLights[i],smallLights[i],windows[i]].forEach(el => el.classList.toggle('nz-lit',lit.has(i)));
    });
    const lanterns = $('.nz-lanterns');
    lanterns.replaceChildren();
    if (done && onLand()) {
      [4,93,11,85,7,97,16,89,2,95,10,87].forEach((left,i) => {
        const light = create(lanterns,'sky','i');
        light.style.left = left + '%';
        light.style.animationDelay = -1.3*i + 's';
        if (reduced.matches) light.style.top = (20 + i*23%66) + '%';
      });
    }
    guide(from,next()?.id);
    markers();
    lines();
  }
  function ignite(i) {
    if (reduced.matches) return;
    for (let j=0;j<12;j++) {
      const el = create(land,j ? 'spark' : 'burst');
      xy(el,homes[i]);
      if (j) {
        el.style.setProperty('--dx',(Math.random()-.5)*width*.15+'px');
        el.style.setProperty('--dy',-(.06+Math.random()*.12)*height+'px');
        el.style.animationDelay = Math.random()*.6+'s';
      }
      el.addEventListener('animationend',()=>el.remove(),{once:true});
    }
  }

  let toastTimer;
  function toast(text) {
    const el = $('.nz-toast');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=>{
      el.textContent = text;
      el.hidden = false;
      toastTimer = setTimeout(()=>{ el.hidden = true; },4500);
    },reduced.matches ? 0 : 1300);
  }

  // Положение карты и меток всегда считается в системе координат рисунка.
  function move(left,top,instant = false) {
    x = left;
    y = top;
    world.style.transitionDuration = instant ? '0s' : '';
    world.style.transform = `translate3d(${x}px,${y}px,0)`;
  }
  function position(point = activePoint(), instant = false) {
    follow?.cancel();
    voyage?.cancel();
    const w = root.clientWidth, h = root.clientHeight;
    const isPanel = !panel.hidden, phone = mobile.matches;
    width = Math.max(w,h/ratio(),onLand() ? 1060 : 1140);
    // На широком и невысоком экране карта вписывается целиком между шапкой и целями.
    const fit = onLand() ? {top:.174,bottom:.766,head:62,foot:110,min:900} : {top:.199,bottom:.85,head:180,foot:105,min:960};
    if (!phone) width = Math.max(fit.min,Math.min(width,(h-fit.head-fit.foot)/(fit.bottom-fit.top)/ratio()));
    height = width * ratio();
    world.style.width = width+'px';
    world.style.height = height+'px';
    let left = (w-width)/2, top = (h-height)/2;
    if (phone) {
      left = clamp(w/2-width*point.x,w-width,0);
      const available = h - (isPanel ? panel.offsetHeight : 0);
      const target = isPanel ? available*.52 : h*(onLand() ? .46 : .62);
      top = clamp(target-height*point.y,available-height,0);
      if (!isPanel) {
        const header = onLand() ? $('.nz-progress').offsetTop + $('.nz-progress').offsetHeight + 6 : 92;
        const safeY = onLand() ? point.y - (point.высота || .1)/2 : .179;
        const offset = Math.max(0,header + (onLand()?42:56) - height*safeY);
        top = clamp(target-height*point.y,h-height,offset);
        if (!onLand()) top = offset;
        if (onLand() && h < 715 && point.y > .6) top = Math.min(top,h-.773*height-144);
      }
    } else {
      const available = w - (isPanel ? panel.offsetWidth : 0);
      const margin = onLand() ? Math.max(115,width*.085) : Math.max(142,width*(point.радиус || .1));
      left = clamp(left,margin-width*point.x,available-margin-width*point.x);
      if (isPanel && left === (w-width)/2) left -= Math.min(66,Math.max(0,left+width*point.x-margin));
      const maxY = h-(onLand()?175:110);
      const minY = onLand()?116:160;
      top = clamp(top,fit.head-fit.top*height,h-fit.foot-fit.bottom*height);
      top = clamp(top,minY-height*point.y,maxY-height*point.y);
    }
    move(left,top,instant);
  }
  function drawGoals() {
    goals.replaceChildren();
    routes.filter(r=>!onLand() || r.modules).forEach(r => {
      const btn = create(goals,'goal','button');
      btn.type = 'button';
      btn.dataset.id = r.id;
      btn.innerHTML = icon(r.id)+r.label;
      btn.onclick = () => {
        if (route === r) {
          route = null;
          markers();
          lines();
        } else showRoute(r);
      };
    });
    goals.scrollLeft = 0;
    requestAnimationFrame(rail);
  }
  function rail() {
    if (goals.clientWidth === 0) return;
    const overflow = goals.scrollWidth > $('.nz-rail').clientWidth - $('.nz-rail strong').offsetWidth - 22;
    $('.nz-prev').hidden = !overflow || goals.scrollLeft < 2;
    $('.nz-next').hidden = !overflow || goals.scrollLeft + goals.clientWidth >= goals.scrollWidth - 2;
  }
  function changeScene(to) {
    world.hidden = true;
    world = to;
    world.hidden = false;
    const inside = onLand();
    root.classList.toggle('nz-island',inside);
    $('.nz-intro').hidden = inside;
    $('.nz-progress').hidden = $('.nz-reset').hidden = !inside;
    directory.innerHTML = icon('compass') + (inside ? 'Дома' : 'Острова') + icon('down');
    selected = null;
    if (!inside) route = null;
    drawGoals();
    update();
    position(activePoint(),true);
  }
  async function arrive() {
    if (zooming) return;
    closePanel(false);
    zooming = true;
    root.inert = true;
    const p = getPlace('vaib');
    if (!reduced.matches) {
      const zoom = sea.animate([
        {transform:sea.style.transform,opacity:1},
        {transform:`translate(${root.clientWidth/2-2.8*width*p.x}px,${root.clientHeight/2-2.8*height*p.y}px) scale(2.8)`,opacity:0}
      ],{duration:760,easing:'cubic-bezier(.55,0,.42,1)',fill:'forwards'});
      await zoom.finished;
      zoom.cancel();
    }
    changeScene(land);
    if (!reduced.matches) land.animate([{opacity:0},{opacity:1}],{duration:420});
    zooming = false;
    root.inert = false;
    (next() ? resume : $('.nz-back')).focus({preventScroll:true});
  }
  function openPanel(p,html) {
    if (panel.hidden) restoreFocus = document.activeElement;
    selected = p;
    root.classList.add('nz-open');
    panel.hidden = false;
    panel.style.height = '';
    grip.setAttribute('aria-label','Развернуть карточку');
    scroll.innerHTML = html;
    scroll.scrollTop = 0;
    markers();
    lines();
    if (p) position(p);
    $('.nz-close').focus({preventScroll:true});
  }
  function closePanel(focus = true) {
    voyage?.cancel();
    const point = selected;
    selected = null;
    panel.hidden = true;
    root.classList.remove('nz-open');
    if (focus && restoreFocus?.isConnected) restoreFocus.focus({preventScroll:true});
    restoreFocus = null;
    markers();
    lines();
    if (focus) position(mobile.matches && point ? point : activePoint());
    rail();
  }
  const heading = (kicker,title) => `<div class="nz-kicker">${kicker}</div><h2 id="nz-title">${title}</h2>`;
  const action = item => item.open ?
    '<button class="nz-primary" type="button" data-arrive>Причалить</button>' :
    `<a class="nz-primary" href="${item.link}" target="_blank" rel="noopener noreferrer">${item.linkText}${icon('external')}</a>`;
  function showIsland(item) {
    route = null;
    openPanel(getPlace(item.id),heading('Ночной архипелаг · '+item.sub,item.title)+
      `<p>${item.text}</p>`+(item.parts.length ?
        `<ul class="nz-list">${item.parts.map(([part,info])=>`<li class="nz-row">${part}<span>${info}</span></li>`).join('')}</ul>` :
        `<p class="nz-metrics">Горит ${lit.size} из ${count} домов</p>`)+action(item));
    if (item.open) $('[data-arrive]').onclick = arrive;
  }
  function showRoute(r) {
    route = r;
    const item = getIsland(r.island);
    const list = r.modules?.map(i=>modules[i]);
    const target = list?.find(m=>!lit.has(m.id)) ?? list?.[0];
    let body = '';
    if (list) {
      const sum = list.reduce((s,m)=>s+m.lessonsCount,0);
      body = `<p class="nz-metrics">${list.length} ${plural(list.length,'остановка','остановки','остановок')}, ${lessons(sum)}</p>
        <ol class="nz-list">${list.map((m,j)=>`<li><${onLand()?'button type="button"':'div'} class="nz-row" data-stop="${m.id}">${j+1}. ${m.label}<span>Модуль ${m.id}</span></${onLand()?'button':'div'}></li>`).join('')}</ol>`;
    } else body = `<p>${r.text}</p>`;
    openPanel(onLand()?homes[target.id]:getPlace(item.id),
      heading('Хочу '+r.label,item.name)+body+(list?.every(m=>lit.has(m.id)) ? '<p class="nz-note">Маршрут пройден, свет горит на всех остановках</p>' : '')+(onLand() ?
        `<button type="button" class="nz-primary" data-stop="${target.id}">К дому «${target.label}»</button>` : action(item)));
    if (onLand()) scroll.querySelectorAll('[data-stop]').forEach(btn=>btn.onclick=()=>showHome(+btn.dataset.stop));
    else {
      if (item.open) $('[data-arrive]').onclick = arrive;
      if (mobile.matches && !reduced.matches && seaLines.querySelector('.nz-course')) {
        const port = getPlace('prichal');
        const dx = root.clientWidth/2 - width*port.x;
        const dy = (root.clientHeight-panel.offsetHeight)/2 - height*port.y;
        const course = seaLines.querySelector('.nz-course');
        course.style.animationDelay = '450ms';
        voyage = sea.animate([
          {transform: getComputedStyle(sea).transform,offset:0},
          {transform: `translate3d(${dx}px,${dy}px,0)`,offset:.24},
          {transform: sea.style.transform,offset:1}
        ],{duration:1900,easing:'linear'});
      }
    }
  }
  function showHome(i) {
    const m = modules[i];
    openPanel(homes[i],heading(`${m.house} · Модуль ${m.id}`,m.title)+
      `<p>${m.text}</p>
      <div class="nz-work"><strong>${m.work.name}</strong><span>${m.work.who}</span><p>${m.work.what}</p></div>
      <h3>${lessons(m.lessonsCount)}</h3>
      <ol class="nz-lessons">${m.lessons.map((s,k)=>`<li ${k>=3?'hidden':''}>${s}</li>`).join('')}</ol>
      <button type="button" class="nz-more" aria-expanded="false">Показать все уроки</button>
      ${m.note?`<p class="nz-note">${m.note}</p>`:''}
      <button class="nz-primary" type="button">Открыть первый урок</button>
      <p class="nz-notice" role="status" hidden>В кабинете здесь откроется урок</p>
      <button class="nz-secondary" type="button">${lit.has(i)?'Погасить свет':'Модуль пройден, зажечь свет'}</button>`);
    const more = $('.nz-more');
    more.onclick = () => {
      const expanded = more.getAttribute('aria-expanded') === 'true';
      more.setAttribute('aria-expanded',!expanded);
      more.textContent = expanded ? 'Показать все уроки' : 'Свернуть список';
      scroll.querySelectorAll('li:nth-child(n+4)').forEach(el=>el.hidden=expanded);
      if (expanded) $('.nz-lessons').scrollIntoView({block:'nearest'});
    };
    $('.nz-scroll .nz-primary').onclick = () => {
      $('.nz-notice').hidden = false;
      scroll.scrollTop = scroll.scrollHeight;
    };
    $('.nz-secondary').onclick = () => {
      const from = next()?.id, turnOn = !lit.has(i);
      if (turnOn) lit.add(i); else lit.delete(i);
      saveProgress();
      status();
      closePanel(false);
      homePins[i].focus({preventScroll:true});
      position(homes[i]);
      update(from);
      if (turnOn) {
        ignite(i);
        if (next() && route?.modules?.includes(i) && route.modules.every(n=>lit.has(n))) toast(`Маршрут «${route.label}» пройден`);
      }
      if (mobile.matches && !walk && from !== next()?.id && next()) position();
    };
  }
  function showDirectory() {
    const entries = onLand()?modules:islands;
    openPanel(null,heading('Ночной архипелаг',onLand()?getIsland('vaib').name:'Острова')+
      `<ul class="nz-list">${entries.map(m=>`<li><button type="button" class="nz-row">${onLand()?m.id+'. '+m.label:m.name}
      <span>${onLand()?(lit.has(m.id)?icon('check'):m===next()?'Дальше':lessons(m.lessonsCount)):m.sub}</span></button></li>`).join('')}</ul>`);
    scroll.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>onLand()?showHome(i):showIsland(islands[i]));
  }
  directory.onclick = showDirectory;
  resume.onclick = () => { if (next()) showHome(next().id); };
  $('.nz-close').innerHTML = icon('close');
  $('.nz-close').onclick = () => closePanel();
  $('.nz-back').insertAdjacentHTML('afterbegin',icon('back'));
  $('.nz-back').onclick = () => {
    if (!panel.hidden) closePanel(false);
    changeScene(sea);
    directory.focus({preventScroll:true});
  };
  $('.nz-reset').insertAdjacentHTML('afterbegin',icon('reset'));
  $('.nz-reset').onclick = () => {
    lit = new Set(startLit);
    saveProgress();
    route = null;
    update();
    position();
    $('.nz-sr').textContent = 'Восстановлен начальный прогресс';
  };
  for (const direction of ['prev','next']) {
    const button = $('.nz-'+direction);
    button.innerHTML = icon(direction);
    button.onclick = () => goals.scrollBy({left:goals.clientWidth*.72*(direction==='prev'?-1:1),behavior:reduced.matches?'instant':'smooth'});
  }
  goals.onscroll = rail;

  stage.onpointerdown = e => {
    if (e.button !== 0 || !e.isPrimary || zooming) return;
    if (voyage?.playState === 'running' || follow?.playState === 'running') {
      const current = new DOMMatrix(getComputedStyle(world).transform);
      follow?.cancel();
      voyage?.cancel();
      move(current.m41,current.m42,true);
    }
    pan = {x:e.clientX,y:e.clientY,left:x,top:y,moved:false};
  };
  stage.onpointermove = e => {
    if (!pan || !e.isPrimary) return;
    const dx=e.clientX-pan.x, dy=e.clientY-pan.y;
    if (!pan.moved && Math.hypot(dx,dy)<6) return;
    pan.moved = true;
    stage.setPointerCapture(e.pointerId);
    const w = root.clientWidth - (!mobile.matches && !panel.hidden ? panel.offsetWidth : 0);
    const h = root.clientHeight - (mobile.matches && !panel.hidden ? panel.offsetHeight : 0);
    const within = (value,room,start) => clamp(value,Math.min(0,room,start),Math.max(0,room,start));
    move(within(pan.left+dx,w-width,pan.left),within(pan.top+dy,h-height,pan.top),true);
  };
  stage.onpointerup = stage.onpointercancel = () => {
    if (pan?.moved) stage.addEventListener('click',suppress,{once:true,capture:true});
    setTimeout(()=>stage.removeEventListener('click',suppress,true),0);
    pan = null;
  };
  function suppress(e) { e.stopImmediatePropagation(); e.preventDefault(); }
  stage.onclick = e => {
    if (e.composedPath().some(el => el.tagName === 'BUTTON')) return;
    if (!panel.hidden) closePanel();
    else if (route) { route = null; markers(); lines(); }
  };
  function sheet(fraction) {
    panel.style.height = percent(fraction);
    grip.setAttribute('aria-label',fraction>=.6?'Свернуть карточку':'Развернуть карточку');
    if (selected) position(selected,true);
  }
  grip.onpointerdown = e => {
    grip.setPointerCapture(e.pointerId);
    gripDrag = {y:e.clientY,height:panel.offsetHeight};
  };
  grip.onpointermove = e => {
    if (!gripDrag) return;
    const dy = gripDrag.y - e.clientY;
    if (Math.abs(dy)>4) {
      gripDrag.moved = true;
      sheet(clamp((gripDrag.height+dy)/root.clientHeight,.2,.6));
    }
  };
  grip.onpointerup = grip.onpointercancel = () => {
    if (gripDrag?.moved) {
      grip.addEventListener('click',suppress,{capture:true,once:true});
      setTimeout(()=>grip.removeEventListener('click',suppress,true),0);
      if (panel.offsetHeight < root.clientHeight*.32) closePanel();
    }
    gripDrag = null;
  };
  grip.onclick = () => sheet(panel.offsetHeight>=root.clientHeight*.59 ? .42 : .6);
  root.addEventListener('keydown',e => {
    if (panel.hidden) return;
    if (e.key==='Escape') {
      e.preventDefault();
      closePanel();
    }
    if (e.key==='Tab') {
      const items = [...panel.querySelectorAll('button,a')].filter(el=>el.offsetWidth);
      const first = items[0], last = items.at(-1);
      if ((e.shiftKey && document.activeElement===first) || (!e.shiftKey && document.activeElement===last)) {
        e.preventDefault();
        (e.shiftKey?last:first).focus();
      }
    }
  });
  new ResizeObserver(()=>{
    if (!mobile.matches) panel.style.height = '';
    position(activePoint(),true);
    rail();
  }).observe(root);
  reduced.addEventListener('change',()=>{ if (reduced.matches) { walk?.cancel(); position(); } });
  document.fonts.ready.then(rail);
  changeScene(sea);
  requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add('nz-ready')));
})();
