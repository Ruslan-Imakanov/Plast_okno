/* =========================================================
   ЯСНО — интерактив сайта
   ========================================================= */
(() => {
  'use strict';
  const CFG = window.SITE_CONFIG || {};
  const P = CFG.prices;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const store = {
    get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- 1. Конфиг → страница ---------- */
  const waLink = (text = '') => `https://wa.me/${CFG.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}`;
  function applyConfig() {
    $$('[data-cfg]').forEach(el => {
      const v = CFG[el.dataset.cfg];
      if (v !== undefined && v !== '') el.textContent = v;
    });
    $$('[data-cfg-tel]').forEach(a => a.href = 'tel:' + CFG.phoneRaw);
    $$('[data-cfg-mail]').forEach(a => a.href = 'mailto:' + CFG.email);
    $$('[data-wa]').forEach(a => {
      a.href = waLink(`Здравствуйте! Пишу с сайта ${CFG.brand}. Хочу узнать цену на окна.`);
      a.target = '_blank'; a.rel = 'noopener';
    });
    if (CFG.telegram) $$('[data-tg]').forEach(a => { a.hidden = false; a.href = 'https://t.me/' + CFG.telegram; a.target = '_blank'; });
    if (CFG.instagram) $$('[data-ig]').forEach(a => { a.hidden = false; a.href = 'https://instagram.com/' + CFG.instagram; a.target = '_blank'; });
    $('#year').textContent = new Date().getFullYear();
  }

  /* ---------- 2. Интро: окно открывается ---------- */
  let started = false;
  function startPage() {
    if (started) return;
    started = true;
    document.body.classList.remove('intro-on');
    initReveal();
  }
  function intro() {
    const el = $('#intro');
    if (!el) return startPage();
    let fin = false;
    const finish = () => {
      if (fin) return; fin = true;
      el.classList.add('open');
      startPage();
      setTimeout(() => el.classList.add('done'), 1100);
      setTimeout(() => el.remove(), 1700);
      store.set('introSeen', '1');
    };
    if (reduced || store.get('introSeen')) { el.remove(); return startPage(); }
    const t1 = setTimeout(() => el.classList.add('turn'), 1500);
    const t2 = setTimeout(finish, 2050);
    const skip = () => { clearTimeout(t1); clearTimeout(t2); el.classList.add('turn'); finish(); };
    $('.intro__skip', el).addEventListener('click', skip, { once: true });
    el.addEventListener('click', skip, { once: true });
    addEventListener('keydown', skip, { once: true });
  }

  /* ---------- 3. Появление при прокрутке + счётчики ---------- */
  function countUp(el) {
    const end = +el.dataset.count, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    if (reduced) { el.textContent = pre + fmt(end) + suf; return; }
    const dur = 1600, t0 = performance.now();
    const tick = t => {
      const p = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = pre + fmt(end * e) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function initReveal() {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        $$('[data-count]', en.target).forEach(c => { if (!c.dataset.done) { c.dataset.done = 1; countUp(c); } });
        io.unobserve(en.target);
      });
    }, { threshold: .14, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach((el, i) => {
      if (!el.style.getPropertyValue('--d')) {
        const sib = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
        el.style.setProperty('--d', Math.min(sib.indexOf(el), 6));
      }
      io.observe(el);
    });
  }

  /* ---------- 4. Шапка, прогресс, навигация ---------- */
  function header() {
    const h = $('#header'), bar = $('#progress');
    let last = scrollY;
    const onScroll = () => {
      const y = scrollY;
      h.classList.toggle('is-scrolled', y > 40);
      h.classList.toggle('is-hidden', y > 700 && y > last && !document.body.classList.contains('nav-open'));
      last = y;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    $('#burger').addEventListener('click', () => document.body.classList.toggle('nav-open'));
    $$('#nav a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('nav-open')));

    const links = $$('#nav a');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) links.forEach(l => l.classList.toggle('is-active', l.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(l => { const s = $(l.getAttribute('href')); if (s) io.observe(s); });
  }

  /* ---------- 5. Параллакс + линия этапов ---------- */
  function scrollFx() {
    const par = $$('[data-parallax]');
    const line = $('#stepsLine'), steps = line ? $$('.step', line) : [], fill = line ? $('.steps__line i', line) : null;
    let ticking = false;
    const run = () => {
      ticking = false;
      if (!reduced) par.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        el.style.transform = `translate3d(0,${(-r.top * +el.dataset.parallax).toFixed(1)}px,0)`;
      });
      if (line) {
        const r = line.getBoundingClientRect();
        const p = clamp((innerHeight * .75 - r.top) / (r.height + innerHeight * .2), 0, 1);
        fill.style.width = p * 100 + '%';
        line.style.setProperty('--h', p * 100 + '%');
        steps.forEach((s, i) => s.classList.toggle('lit', p >= i / (steps.length - .5)));
      }
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  /* ---------- 6. Снег в первом экране ---------- */
  function snow() {
    const c = $('#snow');
    if (!c || reduced) return;
    const ctx = c.getContext('2d');
    let w, h, flakes = [], on = true, dpr = Math.min(devicePixelRatio || 1, 2);
    const resize = () => {
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(140, Math.round(w / 10));
      flakes = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: Math.random() * 2.2 + .5,
        s: Math.random() * .6 + .25, a: Math.random() * Math.PI * 2, o: Math.random() * .5 + .3
      }));
    };
    const draw = () => {
      if (on) {
        ctx.clearRect(0, 0, w, h);
        for (const f of flakes) {
          f.y += f.s * (1 + f.r * .35); f.a += .01; f.x += Math.sin(f.a) * .4;
          if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7);
          ctx.fillStyle = `rgba(255,255,255,${f.o})`; ctx.fill();
        }
      }
      requestAnimationFrame(draw);
    };
    new IntersectionObserver(([e]) => on = e.isIntersecting).observe(c);
    addEventListener('resize', resize);
    resize(); draw();
  }

  /* ---------- 7. 3D-наклон карточек и «магнитные» кнопки ---------- */
  function tilt() {
    if (!finePointer || reduced) return;
    $$('[data-tilt]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transition = 'transform .15s ease-out';
        el.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg) translateY(-4px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transition = 'transform .6s cubic-bezier(.2,.8,.2,1)'; el.style.transform = ''; });
    });
    $$('.magnet').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .15}px,${(e.clientY - r.top - r.height / 2) * .25}px)`;
      });
      b.addEventListener('pointerleave', () => b.style.transform = '');
    });
  }

  /* ---------- 8. Слайдер до/после ---------- */
  function compare() {
    const box = $('#compare'); if (!box) return;
    const range = $('.compare__range', box);
    const set = v => box.style.setProperty('--pos', v + '%');
    range.addEventListener('input', () => set(range.value));
    // лёгкая подсказка-анимация при первом показе
    if (!reduced) new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return; o.disconnect();
      let t0 = null;
      const anim = t => {
        if (!t0) t0 = t;
        const p = (t - t0) / 1800;
        if (p > 1 || range.dataset.touched) return;
        const v = 50 + Math.sin(p * Math.PI * 2) * 18;
        set(v); range.value = v;
        requestAnimationFrame(anim);
      };
      setTimeout(() => requestAnimationFrame(anim), 500);
    }, { threshold: .6 }).observe(box);
    range.addEventListener('pointerdown', () => range.dataset.touched = 1);
  }

  /* ---------- 9. Калькулятор ---------- */
  const TYPES = {
    single:  { name: 'Одностворчатое окно', W: [500, 1100, 700],  H: [600, 1800, 1300] },
    double:  { name: 'Двустворчатое окно',  W: [900, 1900, 1300], H: [900, 1900, 1400] },
    triple:  { name: 'Трёхстворчатое окно', W: [1500, 2700, 2050], H: [900, 1900, 1400] },
    balcony: { name: 'Балконный блок',      W: [1300, 2400, 1900], H: [2000, 2300, 2150] },
    loggia:  { name: 'Остекление лоджии',   W: [2400, 6200, 3000], H: [1200, 1700, 1450] }
  };
  const PROFILE_NAMES = { eco: 'Эконом 58 мм, 3 камеры', std: 'Стандарт 70 мм, 5 камер', prem: 'Премиум 82 мм, 6 камер' };
  const GLASS_NAMES = { one: 'однокамерный', two: 'двухкамерный', energy: 'энергосберегающий + аргон' };
  const HOUSE_NAMES = { panel: 'панельный дом', brick: 'кирпичный дом', private: 'частный дом' };
  const EXTRA_NAMES = { montage: 'монтаж', removal: 'демонтаж и вывоз', sill: 'подоконник', drip: 'отлив', slopes: 'откосы', net: 'москитная сетка' };
  const MODE_NAMES = ['глухая', 'поворотная', 'поворотно-откидная'];
  const DOOR_W = 760, BAL_WIN_H = 1420;

  const calc = {
    type: 'double', W: 1300, H: 1400, profile: 'std', glass: 'two', house: 'panel',
    extras: new Set(['montage', 'removal', 'sill', 'drip']), qty: 1, modes: [0, 2], shown: 0, last: null
  };

  function layout() {
    const { type, W, H } = calc;
    if (type === 'balcony') {
      const ww = W - DOOR_W, wn = ww > 1150 ? 2 : 1;
      return [
        { x: 0, y: 0, w: DOOR_W, h: H, n: 1, door: true },
        { x: DOOR_W, y: 0, w: ww, h: BAL_WIN_H, n: wn }
      ];
    }
    const n = type === 'single' ? 1 : type === 'double' ? 2 : type === 'triple' ? 3 : Math.max(3, Math.round(W / 760));
    return [{ x: 0, y: 0, w: W, h: H, n }];
  }
  function defaultModes(type, count) {
    const d = { single: [2], double: [0, 2], triple: [1, 0, 2], balcony: [2, 0, 1] }[type];
    if (d) return d.slice(0, count).concat(Array(Math.max(0, count - d.length)).fill(0));
    return Array.from({ length: count }, (_, i) => (i % 2 ? 1 : 0)); // лоджия: через одну
  }
  function syncModes(blocks) {
    const count = blocks.reduce((s, b) => s + b.n, 0);
    if (calc.modes.length !== count) {
      const fresh = defaultModes(calc.type, count);
      calc.modes = fresh.map((m, i) => (calc.modes[i] !== undefined && calc.keepModes ? calc.modes[i] : m));
    }
    calc.keepModes = true;
    if (blocks[0].door && calc.modes[0] === 0) calc.modes[0] = 2;
  }

  function renderScheme(blocks) {
    const svg = $('#scheme');
    const Wt = calc.W, Ht = Math.max(...blocks.map(b => b.y + b.h));
    const sc = Math.min(340 / Wt, 245 / Ht);
    const ox = 55 + (340 - Wt * sc) / 2, oy = 18 + (245 - Ht * sc) / 2;
    const X = v => ox + v * sc, Y = v => oy + v * sc, S = v => v * sc;
    const F = 62, IMP = 72, SASH = 52;
    let g = `<defs>
      <linearGradient id="pvcG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e3eaf1"/></linearGradient>
      <linearGradient id="glsG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d6f0ff"/><stop offset=".55" stop-color="#a7dcff"/><stop offset="1" stop-color="#7cc6f5"/></linearGradient>
      <filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#0b1622" flood-opacity=".22"/></filter>
    </defs><g class="pop">`;
    let idx = 0;
    blocks.forEach(b => {
      g += `<rect x="${X(b.x)}" y="${Y(b.y)}" width="${S(b.w)}" height="${S(b.h)}" rx="2" fill="url(#pvcG)" stroke="#a9b8c7" stroke-width="1.2" filter="url(#sh)"/>`;
      const ix = b.x + F, iy = b.y + F, iw = b.w - 2 * F, ih = b.h - 2 * F;
      const cw = (iw - (b.n - 1) * IMP) / b.n;
      for (let k = 0; k < b.n; k++) {
        const cx = ix + k * (cw + IMP), mode = calc.modes[idx];
        const hingeLeft = b.door ? true : (b.n === 1 ? true : k < b.n / 2);
        if (k > 0) g += `<rect x="${X(cx - IMP)}" y="${Y(iy)}" width="${S(IMP)}" height="${S(ih)}" fill="url(#pvcG)" stroke="#b9c6d3" stroke-width=".8"/>`;
        let gx = cx + 8, gy = iy + 8, gw = cw - 16, gh = ih - 16;
        if (mode > 0) {
          g += `<rect x="${X(cx)}" y="${Y(iy)}" width="${S(cw)}" height="${S(ih)}" fill="url(#pvcG)" stroke="#9fb0c2" stroke-width="1"/>`;
          gx = cx + SASH; gy = iy + SASH; gw = cw - 2 * SASH; gh = ih - 2 * SASH;
        }
        let panelH = 0;
        if (b.door) { panelH = gh * .36; }
        g += `<rect x="${X(gx)}" y="${Y(gy)}" width="${S(gw)}" height="${S(gh - panelH)}" fill="url(#glsG)" stroke="#8fb3cf" stroke-width=".8"/>`;
        // блик
        g += `<path d="M${X(gx + gw * .12)} ${Y(gy + (gh - panelH) * .78)} L${X(gx + gw * .42)} ${Y(gy + (gh - panelH) * .12)} L${X(gx + gw * .52)} ${Y(gy + (gh - panelH) * .12)} L${X(gx + gw * .22)} ${Y(gy + (gh - panelH) * .78)}Z" fill="#fff" opacity=".35"/>`;
        if (panelH) g += `<rect x="${X(gx)}" y="${Y(gy + gh - panelH)}" width="${S(gw)}" height="${S(panelH)}" fill="#f4f7fa" stroke="#b9c6d3"/><rect x="${X(gx + gw * .15)}" y="${Y(gy + gh - panelH * .82)}" width="${S(gw * .7)}" height="${S(panelH * .64)}" fill="none" stroke="#c9d4de"/>`;
        // линии открывания (вершина треугольника — сторона петель)
        const L = X(cx + 20), R = X(cx + cw - 20), T = Y(iy + 20), B = Y(iy + ih - 20), MY = (T + B) / 2, MX = (L + R) / 2;
        if (mode >= 1) g += hingeLeft
          ? `<path class="op" d="M${R} ${T} L${L} ${MY} L${R} ${B}"/>`
          : `<path class="op" d="M${L} ${T} L${R} ${MY} L${L} ${B}"/>`;
        if (mode === 2) g += `<path class="op" d="M${L} ${T} L${MX} ${B} L${R} ${T}"/>`;
        // ручка
        if (mode >= 1) {
          const hx = hingeLeft ? X(cx + cw - SASH / 2) : X(cx + SASH / 2);
          const hy = b.door ? Y(iy + Math.min(1000, ih * .5)) : Y(iy + ih / 2);
          g += `<rect x="${hx - 3.5}" y="${hy - 4}" width="7" height="8" rx="2" fill="#fff" stroke="#7d8fa1"/><rect x="${hx - 2}" y="${hy}" width="4" height="${Math.max(12, S(150))}" rx="2" fill="#fff" stroke="#7d8fa1"/>`;
        }
        g += `<rect class="sash-hit" data-i="${idx}" x="${X(cx)}" y="${Y(iy)}" width="${S(cw)}" height="${S(ih)}"><title>${MODE_NAMES[mode]} — нажмите, чтобы изменить</title></rect>`;
        idx++;
      }
    });
    // размеры
    const by = Y(Ht) + 16, lx = ox - 16;
    g += `<path class="dim" d="M${X(0)} ${by - 5}v10M${X(Wt)} ${by - 5}v10M${X(0)} ${by}H${X(Wt)}"/>
      <rect x="${X(Wt / 2) - 30}" y="${by - 9}" width="60" height="18" rx="9" fill="#fff"/>
      <text class="dim-t" x="${X(Wt / 2)}" y="${by + 4}" text-anchor="middle">${calc.W}</text>
      <path class="dim" d="M${lx - 5} ${Y(0)}h10M${lx - 5} ${Y(Ht)}h10M${lx} ${Y(0)}V${Y(Ht)}"/>
      <rect x="${lx - 9}" y="${Y(Ht / 2) - 24}" width="18" height="48" rx="9" fill="#fff"/>
      <text class="dim-t" x="${lx}" y="${Y(Ht / 2)}" text-anchor="middle" transform="rotate(-90 ${lx} ${Y(Ht / 2)})" dy="4">${calc.H}</text>`;
    g += '</g>';
    svg.innerHTML = g;

    const cnt = [0, 0, 0]; calc.modes.forEach(m => cnt[m]++);
    $('#legend').textContent = `Глухих: ${cnt[0]} · Поворотных: ${cnt[1]} · Поворотно-откидных: ${cnt[2]}`;
  }

  function computePrice(blocks) {
    const area = blocks.reduce((s, b) => s + b.w * b.h / 1e6, 0);
    const winW = (calc.type === 'balcony' ? blocks[1].w : calc.W) / 1000;
    const rows = [];
    const product = area * P.profile[calc.profile] * P.glass[calc.glass];
    rows.push(['Конструкция ' + area.toFixed(2).replace('.', ',') + ' м²', product]);
    let sashes = 0, nets = 0;
    let idx = 0;
    blocks.forEach(b => { for (let k = 0; k < b.n; k++) {
      const m = calc.modes[idx++];
      sashes += m === 1 ? P.sashTurn : m === 2 ? P.sashTilt : 0;
      if (b.door) sashes += P.doorSash; else if (m > 0) nets++;
    } });
    if (sashes) rows.push(['Открывающиеся створки и фурнитура', sashes]);
    const ex = calc.extras;
    if (ex.has('montage')) rows.push(['Монтаж (' + HOUSE_NAMES[calc.house] + ')', area * P.montage * P.house[calc.house]]);
    if (ex.has('removal')) rows.push(['Демонтаж и вывоз мусора', P.removal]);
    if (ex.has('sill')) rows.push(['Подоконник', winW * P.sill]);
    if (ex.has('drip')) rows.push(['Отлив', winW * P.drip]);
    if (ex.has('slopes')) rows.push(['Откосы', P.slopes * Math.max(1, area / 2)]);
    if (ex.has('net') && nets) rows.push(['Москитные сетки × ' + nets, nets * P.net]);
    const one = rows.reduce((s, r) => s + r[1], 0);
    const old = one * calc.qty;
    const total = Math.round(old * (1 - CFG.discount / 100) / 100) * 100;
    return { rows, total, old: Math.round(old / 100) * 100, area };
  }

  function animatePrice(to) {
    const el = $('#price'), from = calc.shown;
    calc.shown = to;
    if (reduced) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const step = t => {
      const p = clamp((t - t0) / 550, 0, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    el.parentElement.classList.remove('bump'); void el.offsetWidth; el.parentElement.classList.add('bump');
  }

  function updateMeters(blocks, area) {
    const heat = { eco: 45, std: 70, prem: 86 }[calc.profile] + { one: -14, two: 0, energy: 12 }[calc.glass];
    const noise = { one: 42, two: 72, energy: 76 }[calc.glass] + { eco: -6, std: 0, prem: 8 }[calc.profile];
    const fixedShare = calc.modes.filter(m => m === 0).length / calc.modes.length;
    const light = clamp(62 + fixedShare * 22 + Math.min(area, 4) * 3, 40, 98);
    $('#mHeat').style.width = clamp(heat, 10, 98) + '%';
    $('#mNoise').style.width = clamp(noise, 10, 98) + '%';
    $('#mLight').style.width = light + '%';
  }

  function setRange(input, out, val, [min, max]) {
    input.min = min; input.max = max; input.value = val;
    out.textContent = val;
    input.style.setProperty('--fill', ((val - min) / (max - min) * 100) + '%');
  }

  function updateCalc() {
    const blocks = layout();
    syncModes(blocks);
    renderScheme(blocks);
    const { rows, total, old, area } = computePrice(blocks);
    animatePrice(total);
    $('#oldPrice').textContent = fmt(old) + ' ₸';
    $('#monthly').textContent = fmt(Math.ceil(total / 12 / 100) * 100);
    $('#breakdown').innerHTML = rows.map(r => `<li><span>${r[0]}</span><b>${fmt(r[1])} ₸</b></li>`).join('')
      + (calc.qty > 1 ? `<li><span>Количество</span><b>× ${calc.qty}</b></li>` : '')
      + `<li><span>Скидка по акции</span><b>−${CFG.discount}%</b></li>`;
    updateMeters(blocks, area);
    calc.last = { total, area };
  }

  function setType(type, keep) {
    calc.type = type;
    const t = TYPES[type];
    calc.W = t.W[2]; calc.H = t.H[2];
    calc.keepModes = false; calc.modes = [];
    setRange($('#wIn'), $('#wOut'), calc.W, t.W);
    setRange($('#hIn'), $('#hOut'), calc.H, t.H);
    $$('#calcTypes button').forEach(b => b.classList.toggle('is-on', b.dataset.type === type));
    if (!keep) updateCalc();
  }

  function calcSummary() {
    const modes = calc.modes.map(m => MODE_NAMES[m]).join(', ');
    const ex = [...calc.extras].map(e => EXTRA_NAMES[e]).join(', ') || 'без доп. работ';
    return {
      html: `<b>${TYPES[calc.type].name}</b> ${calc.W}×${calc.H} мм${calc.qty > 1 ? ' × ' + calc.qty + ' шт.' : ''}<br>
        ${PROFILE_NAMES[calc.profile]}, стеклопакет ${GLASS_NAMES[calc.glass]}<br>
        Створки: ${modes}<br>Комплектация: ${ex}<br>
        Предварительно: <b>${fmt(calc.last.total)} ₸</b>`,
      text: `${TYPES[calc.type].name} ${calc.W}×${calc.H} мм${calc.qty > 1 ? ' × ' + calc.qty + ' шт.' : ''}; ${PROFILE_NAMES[calc.profile]}; стеклопакет ${GLASS_NAMES[calc.glass]}; ${HOUSE_NAMES[calc.house]}; створки: ${modes}; комплектация: ${ex}. Цена по калькулятору: ${fmt(calc.last.total)} ₸`
    };
  }

  function calculator() {
    if (!$('#calc')) return;
    $$('#calcTypes button').forEach(b => b.addEventListener('click', () => setType(b.dataset.type)));
    const w = $('#wIn'), h = $('#hIn');
    w.addEventListener('input', () => { calc.W = +w.value; setRange(w, $('#wOut'), calc.W, [+w.min, +w.max]); updateCalc(); });
    h.addEventListener('input', () => { calc.H = +h.value; setRange(h, $('#hOut'), calc.H, [+h.min, +h.max]); updateCalc(); });
    $$('input[name=profile]').forEach(i => i.addEventListener('change', () => { calc.profile = i.value; updateCalc(); }));
    $$('input[name=glass]').forEach(i => i.addEventListener('change', () => { calc.glass = i.value; updateCalc(); }));
    $$('input[name=house]').forEach(i => i.addEventListener('change', () => { calc.house = i.value; updateCalc(); }));
    $$('input[name=extra]').forEach(i => i.addEventListener('change', () => { i.checked ? calc.extras.add(i.value) : calc.extras.delete(i.value); updateCalc(); }));
    $('#qMinus').addEventListener('click', () => { calc.qty = Math.max(1, calc.qty - 1); $('#qOut').textContent = calc.qty; updateCalc(); });
    $('#qPlus').addEventListener('click', () => { calc.qty = Math.min(30, calc.qty + 1); $('#qOut').textContent = calc.qty; updateCalc(); });
    $('#scheme').addEventListener('click', e => {
      const hit = e.target.closest('.sash-hit'); if (!hit) return;
      const i = +hit.dataset.i;
      const isDoor = calc.type === 'balcony' && i === 0;
      calc.modes[i] = isDoor ? (calc.modes[i] === 2 ? 1 : 2) : (calc.modes[i] + 1) % 3;
      updateCalc();
    });
    $('#calcSend').addEventListener('click', () => {
      const s = calcSummary();
      openLead('Зафиксировать цену', 'Замерщик приедет бесплатно, проверит размеры и закрепит эту цену в договоре.', s.html, 'Калькулятор: ' + s.text);
    });
    // Карточки каталога и тарифы → калькулятор
    $$('[data-calc-type]').forEach(a => a.addEventListener('click', () => setType(a.dataset.calcType)));
    $$('[data-plan]').forEach(a => a.addEventListener('click', () => {
      const r = $(`input[name=profile][value=${a.dataset.plan}]`); r.checked = true; calc.profile = r.value;
      if (a.dataset.plan === 'prem') { const g = $('input[name=glass][value=energy]'); g.checked = true; calc.glass = 'energy'; }
      updateCalc();
    }));
    setType('double', true);
    calc.modes = [0, 2]; calc.keepModes = true;
    updateCalc();
  }

  /* ---------- 10. Анатомия окна ---------- */
  const ANATOMY = [
    { t: 'Профиль 70 мм, 5 камер', p: 'Каждая воздушная камера — как слой в термосе. 5 камер держат тепло в 1,5 раза лучше, чем привычные 3.', f: 'Сопротивление теплопередаче — 0,8 м²·°C/Вт', hl: '.an-frame' },
    { t: 'Стеклопакет 40 мм', p: 'Три стекла и две камеры между ними. Двухкамерный стеклопакет гасит уличный шум до 32 дБ — как в тихой библиотеке.', f: 'Формула 4-14-4-14-4 мм', hl: '.an-glass' },
    { t: 'Стальное армирование', p: 'Внутри профиля — стальной П-образный вкладыш 1,5 мм. Окно не «поведёт» от жары и мороза, створки не провиснут.', f: 'Срок службы окна — 40+ лет', hl: '.steel' },
    { t: 'Два контура уплотнения', p: 'Уплотнители из EPDM-резины не дубеют даже при −40°C и не пропускают сквозняк, пыль и влагу.', f: 'Ресурс — 15 лет без замены', hl: '.an-seal' },
    { t: 'Энергосберегающее стекло', p: 'На внутреннее стекло нанесено невидимое напыление. Оно отражает тепло обратно в комнату, а свет пропускает.', f: 'До −35% к счетам за отопление', hl: '.lowe' },
    { t: 'Фурнитура ROTO / MACO', p: 'Немецкая фурнитура: микропроветривание, защита от неправильного открывания и противовзломные цапфы.', f: '20 000+ циклов открывания · регулировка в 1-й год бесплатно', hl: '.an-sash' }
  ];
  function anatomy() {
    const svg = $('#anatomySvg'); if (!svg) return;
    const card = $('#anCard');
    const show = i => {
      const a = ANATOMY[i];
      card.innerHTML = `<h3>${a.t}</h3><p>${a.p}</p><div class="an-card__fact">${a.f}</div>`;
      card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
      $$('.hs', svg).forEach(h => h.classList.toggle('is-on', +h.dataset.hs === i));
      $$('#anList button').forEach(b => b.classList.toggle('is-on', +b.dataset.hs === i));
      $$('.an-hl', svg).forEach(e => e.classList.remove('an-hl'));
      $$(a.hl, svg).forEach(e => e.classList.add('an-hl'));
    };
    $$('.hs', svg).forEach(h => h.addEventListener('click', () => show(+h.dataset.hs)));
    $$('#anList button').forEach(b => b.addEventListener('click', () => show(+b.dataset.hs)));
    show(0);
  }

  /* ---------- 11. Квиз ---------- */
  function quiz() {
    const box = $('#quizBox'); if (!box) return;
    const steps = $$('.q-step', box), bar = $('#quizBar'), back = $('#quizBack'), count = $('#quizCount');
    const total = steps.length - 1;
    let cur = 0;
    const go = i => {
      cur = i;
      steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
      bar.style.width = ((i + 1) / steps.length * 100) + '%';
      back.disabled = i === 0;
      count.textContent = i < total ? `Вопрос ${i + 1} из ${total}` : 'Последний шаг 🎉';
    };
    steps.forEach((s, i) => $$('input[type=radio]', s).forEach(r => r.addEventListener('change', () => setTimeout(() => go(Math.min(i + 1, total)), 280))));
    back.addEventListener('click', () => go(Math.max(0, cur - 1)));
    $('#quizForm').addEventListener('lead:before', e => {
      const ans = steps.slice(0, total).map((s, i) => {
        const c = $('input:checked', s);
        return `${$('h3', s).textContent} — ${c ? c.value : 'не указано'}`;
      });
      e.detail.extra = ans.join('; ');
    });
    go(0);
  }

  /* ---------- 12. Работы: лайтбокс ---------- */
  function lightbox() {
    const lb = $('#lightbox'), img = $('img', lb);
    $$('.work').forEach(w => w.addEventListener('click', () => {
      img.src = w.dataset.img; img.alt = $('img', w).alt;
      lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); document.body.classList.add('lock');
    }));
    const close = () => { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); document.body.classList.remove('lock'); };
    lb.addEventListener('click', close);
    addEventListener('keydown', e => { if (e.key === 'Escape' && lb.classList.contains('is-open')) close(); });
  }

  /* ---------- 13. Слайдер отзывов ---------- */
  function slider() {
    const root = $('#reviewsSlider'); if (!root) return;
    const track = $('.slider__track', root), slides = $$('.review', track), dotsBox = $('.slider__dots', root);
    let i = 0, timer;
    const per = () => innerWidth <= 640 ? 1 : innerWidth <= 1024 ? 2 : 3;
    const maxI = () => Math.max(0, slides.length - per());
    const renderDots = () => {
      dotsBox.innerHTML = '';
      for (let k = 0; k <= maxI(); k++) {
        const d = document.createElement('button'); d.setAttribute('aria-label', 'Слайд ' + (k + 1));
        d.addEventListener('click', () => { go(k); restart(); });
        dotsBox.appendChild(d);
      }
    };
    const go = k => {
      i = (k + maxI() + 1) % (maxI() + 1);
      const step = slides[0].getBoundingClientRect().width + 20;
      track.style.transform = `translateX(${-i * step}px)`;
      $$('button', dotsBox).forEach((d, n) => d.classList.toggle('is-on', n === i));
    };
    const restart = () => { clearInterval(timer); if (!reduced) timer = setInterval(() => go(i + 1), 6000); };
    $$('.slider__btn', root).forEach(b => b.addEventListener('click', () => { go(i + +b.dataset.dir); restart(); }));
    root.addEventListener('mouseenter', () => clearInterval(timer));
    root.addEventListener('mouseleave', restart);
    let sx = null;
    track.addEventListener('pointerdown', e => sx = e.clientX);
    track.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; if (Math.abs(dx) > 40) { go(i + (dx < 0 ? 1 : -1)); restart(); } sx = null; });
    addEventListener('resize', () => { renderDots(); go(Math.min(i, maxI())); });
    renderDots(); go(0); restart();
  }

  /* ---------- 14. Таймер акции (до конца месяца) ---------- */
  function countdown() {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0);
    const els = { d: $('[data-cd=d]'), h: $('[data-cd=h]'), m: $('[data-cd=m]'), s: $('[data-cd=s]') };
    const short = $$('[data-countdown-short]');
    const pad = n => String(n).padStart(2, '0');
    const tick = () => {
      let t = Math.max(0, end - new Date()) / 1000;
      const d = Math.floor(t / 86400); t -= d * 86400;
      const h = Math.floor(t / 3600); t -= h * 3600;
      const m = Math.floor(t / 60), s = Math.floor(t - m * 60);
      if (els.d) { els.d.textContent = pad(d); els.h.textContent = pad(h); els.m.textContent = pad(m); els.s.textContent = pad(s); }
      short.forEach(el => el.textContent = `${d} дн. ${pad(h)}:${pad(m)}:${pad(s)}`);
    };
    tick(); setInterval(tick, 1000);
  }

  /* ---------- 15. Телефонная маска ---------- */
  function phoneMask() {
    const format = v => {
      let d = v.replace(/\D/g, '');
      if (d.startsWith('8')) d = '7' + d.slice(1);
      if (!d.startsWith('7')) d = '7' + d;
      d = d.slice(0, 11);
      let r = '+7';
      if (d.length > 1) r += ' (' + d.slice(1, 4);
      if (d.length >= 4) r += ')';
      if (d.length > 4) r += ' ' + d.slice(4, 7);
      if (d.length > 7) r += '-' + d.slice(7, 9);
      if (d.length > 9) r += '-' + d.slice(9, 11);
      return r;
    };
    document.addEventListener('input', e => {
      if (!e.target.matches('[data-phone]')) return;
      e.target.value = format(e.target.value);
      e.target.closest('.field').classList.remove('err');
    });
    document.addEventListener('focusin', e => { if (e.target.matches('[data-phone]') && !e.target.value) e.target.value = '+7 ('; });
    document.addEventListener('focusout', e => { if (e.target.matches('[data-phone]') && e.target.value.replace(/\D/g, '').length <= 1) e.target.value = ''; });
  }

  /* ---------- 16. Модалки и заявки ---------- */
  let lastFocus = null, leadSent = false;
  function openModal(id) {
    const m = $('#' + id); lastFocus = document.activeElement;
    $$('.modal.is-open').forEach(x => x.id !== id && closeModal(x));
    m.classList.add('is-open'); m.setAttribute('aria-hidden', 'false'); document.body.classList.add('lock');
    setTimeout(() => { const f = $('input:not([type=hidden]):not([type=radio])', m) || $('.modal__x', m); f && f.focus({ preventScroll: true }); }, 250);
  }
  function closeModal(m) {
    m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true');
    if (!$('.modal.is-open')) document.body.classList.remove('lock');
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }
  function openLead(title, sub, summaryHtml, context) {
    $('#modalTitle').textContent = title || 'Бесплатный замер';
    $('#modalSub').textContent = sub || 'Оставьте номер — перезвоним за 5 минут и согласуем удобное время.';
    const s = $('#modalSummary');
    if (summaryHtml) { s.innerHTML = summaryHtml; s.hidden = false; } else { s.hidden = true; s.innerHTML = ''; }
    $('#modalForm').dataset.context = context || title || 'Модальное окно';
    openModal('modal');
  }

  function buildMessage(ctx, data, extra) {
    const lines = [`Заявка с сайта ${CFG.brand}`, `Источник: ${ctx}`];
    if (data.name) lines.push(`Имя: ${data.name}`);
    lines.push(`Телефон: ${data.phone}`);
    if (data.what) lines.push(`Интересует: ${data.what}`);
    if (data.time) lines.push(`Когда удобно: ${data.time}`);
    if (extra) lines.push(extra);
    return lines.join('\n');
  }

  function forms() {
    $$('[data-lead]').forEach(b => b.addEventListener('click', e => {
      e.preventDefault();
      const t = b.dataset.lead;
      openLead(t, t.includes('расчёт') || t.includes('Москит') || t.includes('Подокон') || t.includes('Откос') || t.includes('Отлив') || t.includes('Ремонт') || t.includes('Замена') || t.includes('замки')
        ? 'Перезвоним за 5 минут, уточним размеры и назовём точную цену.' : null, null, t);
    }));
    $$('.modal').forEach(m => $$('[data-close]', m).forEach(c => c.addEventListener('click', () => closeModal(m))));
    addEventListener('keydown', e => { if (e.key === 'Escape') { const m = $('.modal.is-open'); m && closeModal(m); } });

    $$('form.lead-form').forEach(f => f.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(f), data = Object.fromEntries(fd.entries());
      const ph = $('[data-phone]', f);
      if ((data.phone || '').replace(/\D/g, '').length !== 11) {
        ph.closest('.field').classList.remove('err'); void ph.offsetWidth; ph.closest('.field').classList.add('err'); ph.focus(); return;
      }
      const ev = new CustomEvent('lead:before', { detail: { extra: '' } });
      f.dispatchEvent(ev);
      let extra = ev.detail.extra;
      const ctx = f.dataset.context || 'Сайт';
      const isCalc = ctx.startsWith('Калькулятор: ');
      if (isCalc) extra = ctx.replace('Калькулятор: ', 'Расчёт: ');
      const msg = buildMessage(isCalc ? 'Калькулятор' : ctx, data, extra);
      const btn = $('button[type=submit]', f), label = btn.textContent;
      btn.disabled = true; btn.textContent = 'Отправляем…';

      const done = () => {
        btn.disabled = false; btn.textContent = label; f.reset(); leadSent = true; store.set('leadSent', '1');
        $('#thanksWa').href = waLink(msg);
        openModal('thanks');
      };
      if (CFG.formEndpoint) {
        fetch(CFG.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...data, context: ctx, message: msg, page: location.href }) })
          .catch(() => {}).finally(done);
      } else {
        // Без сервера: заявка уходит в WhatsApp менеджеру с готовым текстом
        window.open(waLink(msg), '_blank', 'noopener');
        done();
      }
    }));
  }

  /* ---------- 17. Exit-intent и подсказка WhatsApp ---------- */
  function nudges() {
    const t0 = Date.now();
    if (finePointer) document.addEventListener('mouseout', e => {
      if (e.relatedTarget || e.clientY > 0) return;
      if (Date.now() - t0 < 15000 || store.get('exitShown') || store.get('leadSent') || leadSent || $('.modal.is-open') || !started) return;
      store.set('exitShown', '1'); openModal('exit');
    });
    const fab = $('.fab-wa');
    if (fab) setTimeout(() => { fab.classList.add('say'); setTimeout(() => fab.classList.remove('say'), 5000); }, 9000);
  }

  /* ---------- старт ---------- */
  applyConfig();
  intro();
  header();
  scrollFx();
  snow();
  tilt();
  compare();
  calculator();
  anatomy();
  quiz();
  lightbox();
  slider();
  countdown();
  phoneMask();
  forms();
  nudges();
})();
