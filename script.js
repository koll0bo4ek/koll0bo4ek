/* ═══════════════════════════════════════════════
   koll0bo4ek.lol — скрипты
   Каждый блок ниже — отдельная фишка сайта.
   ═══════════════════════════════════════════════ */
'use strict';

/* ── НАСТРОЙКИ ── */
const DISCORD_NICK = 'koll0bo4ek';
// Твой Discord ID (длинное число). Пока пусто — статус не подключается.
// Как получить: Discord → Настройки → Расширенные → «Режим разработчика» ВКЛ,
// потом ПКМ по своей аватарке → «Копировать ID пользователя».
// И обязательно зайди на сервер Lanyard: https://discord.gg/lanyard
const DISCORD_ID = '466593470233182239';

const $ = id => document.getElementById(id);
const audio = $('audio');
const finePointer = matchMedia('(pointer: fine)').matches;   // мышь, а не палец


/* ═══════════════════════════════════════════════
   1. ФОН: пиксельная зимняя ночь + салют
   ═══════════════════════════════════════════════ */
const scene = (() => {
  const canvas = $('bg-canvas');
  const ctx = canvas.getContext('2d');
  const PAL = ['#ff4d5e', '#ffd25e', '#4ade80', '#6ab8ff', '#ff9de2'];
  const C = {
    pine: '#14432c', pineDark: '#0c2c1d', pineLit: '#1d5a3b',
    snowLit: '#e9f1ff', snowShade: '#b4c4e2', trunk: '#3b2618',
    groundTop: '#f3f8ff', ground1: '#d5e2f6', ground2: '#b3c5e4', ground3: '#8ea4cf',
    farHill: '#1c2a4a', farHillTop: '#3d5488', farTree: '#121d36', farTreeSnow: '#4d6494',
  };
  const FRAME = 1000 / 30;          // 30 кадров/с хватает для пиксель-арта

  let W, H, S, staticImg;
  let snow = [], stars = [], lights = [], tops = [], windows = [], chimneys = [];
  let smoke = [], rockets = [], sparks = [];
  let celebrating = false, nextAuto = 0, lastSmoke = 0;

  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  let seed = 1;
  const srand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // одинаковая сцена при ресайзе

  function build() {
    const vw = innerWidth, vh = innerHeight;
    const scale = Math.max(3, Math.round(Math.max(vw, vh) / 200));
    W = Math.ceil(vw / scale); H = Math.ceil(vh / scale);
    canvas.width = W; canvas.height = H;
    S = Math.sqrt((W * H) / (200 * 112));
    seed = 7;
    lights = []; tops = []; windows = []; chimneys = []; stars = [];

    const img = ctx.createImageData(W, H), d = img.data;
    const cache = {};
    const col = c => cache[c] || (cache[c] = hex(c));
    const px = (x, y, c, a = 1) => {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const i = (y * W + x) * 4, v = col(c);
      d[i]     += (v[0] - d[i])     * a;
      d[i + 1] += (v[1] - d[i + 1]) * a;
      d[i + 2] += (v[2] - d[i + 2]) * a;
      d[i + 3] = 255;
    };

    /* небо с дизерингом */
    const sky = ['#03050d', '#070c1f', '#0d1633', '#18234a', '#2a2d5a'];
    const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    for (let y = 0; y < H; y++) {
      const f = Math.min(1, y / (H * 0.8)) * (sky.length - 1);
      const k = Math.floor(f), fr = f - k;
      for (let x = 0; x < W; x++) {
        const next = k < sky.length - 1 && fr * 16 > bayer[y & 3][x & 3] + 0.5;
        px(x, y, next ? sky[k + 1] : sky[k]);
      }
    }

    /* северное сияние */
    for (let x = 0; x < W; x++) {
      const yc = H * 0.2 + Math.sin(x * 0.045) * H * 0.05 + Math.sin(x * 0.11 + 1) * 1.5 * S;
      const inten = 0.5 + 0.5 * Math.sin(x * 0.06 + 0.8);
      const span = Math.max(3, Math.round(7 * S));
      for (let dy = -span; dy <= span * 1.6; dy++) {
        const k = dy < 0 ? 1 + dy / span : 1 - dy / (span * 1.6);
        px(x, yc + dy, dy < span * 0.4 ? '#3ddc97' : '#5b6ee8', k * k * 0.13 * inten);
      }
    }
    const skySnap = d.slice();

    /* луна */
    const mx = Math.round(W * 0.76), my = Math.round(H * 0.17), R = Math.max(4, Math.round(6 * S));
    const G = R * 3.4;
    for (let y = -G; y <= G; y++) for (let x = -G; x <= G; x++) {
      const dist = Math.hypot(x, y);
      if (dist <= R) px(mx + x, my + y, (x + y > R * 0.6) ? '#d9d4bd' : '#f2eed8');
      else if (dist <= G) px(mx + x, my + y, '#a8c0ff', 0.22 * Math.pow(1 - (dist - R) / (G - R), 2));
    }
    [[-0.35, -0.25], [0.25, 0.2], [-0.1, 0.45]].forEach(([cx, cy]) => px(mx + cx * R, my + cy * R, '#cfc8aa'));

    /* дальние холмы и силуэты ёлок */
    const farHill = x => H * 0.74 + Math.sin(x * 0.03 + 0.5) * 3.5 * S + Math.sin(x * 0.09 + 2) * 1.6 * S;
    for (let x = 0; x < W; x++) {
      const top = Math.round(farHill(x));
      for (let y = top; y < H; y++) px(x, y, y === top ? C.farHillTop : C.farHill);
    }
    for (let x = 2; x < W; x += 3 + srand() * 5) {
      const h = (5 + srand() * 7) * S, base = farHill(x) + 1;
      for (let y = 0; y < h; y++) {
        const hw = (y / h) * h * 0.32;
        for (let dx = -Math.round(hw); dx <= Math.round(hw); dx++) px(x + dx, base - h + y, C.farTree);
      }
      px(x, base - h, C.farTreeSnow);
    }

    /* ближний снег */
    const groundY = x => H * 0.87 + Math.sin(x * 0.045 + 1) * 2.2 * S + Math.sin(x * 0.12) * 1.1 * S;
    for (let x = 0; x < W; x++) {
      const g = Math.round(groundY(x)), depth = H - g;
      for (let y = g; y < H; y++) {
        const dy = y - g;
        let c = dy === 0 ? C.groundTop : dy < 3 ? C.ground1 : dy < 3 + depth * 0.45 ? C.ground2 : C.ground3;
        if (dy > 0 && srand() < 0.015) c = '#ffffff';
        px(x, y, c);
      }
    }

    function shadow(cx, base, hw) {
      for (let dx = -hw; dx <= hw; dx++) px(cx + dx, base + 1, '#7d93c4', 0.45 * (1 - Math.abs(dx) / (hw + 1)));
    }

    function pine(cx, h, deco) {
      cx = Math.round(cx); h = Math.round(h);
      const base = Math.round(groundY(cx)) + 1;
      const hw = h * 0.32, tiers = deco ? 4 : 3, body = Math.round(h * 0.88), top = base - h;
      shadow(cx, base, Math.round(hw * 1.1));
      const tw = Math.max(1, Math.round(hw / 5));
      for (let y = top + body - 1; y <= base; y++)
        for (let i = 0; i < tw; i++) px(cx - Math.floor(tw / 2) + i, y, C.trunk);
      const widthAt = y => {
        const f = (y / body) * tiers, k = Math.min(tiers - 1, Math.floor(f)), t = f - k;
        return [hw * (0.35 + 0.65 * (k + 1) / tiers) * (0.2 + 0.8 * t), t];
      };
      for (let y = 0; y < body; y++) {
        const [w, t] = widthAt(y), R = Math.round(w);
        for (let dx = -R; dx <= R; dx++) {
          let c = dx < 0 ? C.pineDark : dx > R * 0.55 ? C.pineLit : C.pine;
          if (t > 0.72 && Math.abs(dx) >= R * 0.3 && srand() < 0.85) c = dx > 0 ? C.snowLit : C.snowShade;
          px(cx + dx, top + y, c);
        }
      }
      px(cx, top, C.snowLit);
      if (!deco) return;
      tops.push({ x: cx, y: top - 1 });
      const n = Math.round(body / 2.4);
      for (let i = 0; i < n; i++) {
        const y = 2 + Math.floor(srand() * (body - 3));
        const [w] = widthAt(y);
        lights.push({
          x: cx + Math.round((srand() * 2 - 1) * Math.max(0, w - 0.8)), y: top + y,
          c: PAL[Math.floor(srand() * PAL.length)], ph: srand() * 6.28, sp: 1.5 + srand() * 2,
        });
      }
    }

    function house(hx) {
      hx = Math.round(hx);
      const w = Math.round(16 * S), wh = Math.round(9 * S), rh = Math.round(7 * S);
      const base = Math.round(groundY(hx)) + 1, x0 = hx - Math.round(w / 2);
      shadow(hx, base, Math.round(w * 0.7));
      // труба (за крышей)
      const cx0 = x0 + Math.round(w * 0.7), cw = Math.max(2, Math.round(2.5 * S));
      const cTop = base - wh - rh - Math.round(S);
      for (let y = cTop; y < base - wh; y++) for (let x = cx0; x < cx0 + cw; x++) px(x, y, '#5a3524');
      for (let x = cx0; x < cx0 + cw; x++) px(x, cTop, C.snowLit);
      chimneys.push({ x: cx0 + cw / 2, y: cTop - 1 });
      // стены из брёвен
      for (let y = base - wh; y <= base; y++)
        for (let x = x0; x < x0 + w; x++) px(x, y, (base - y) % 3 === 0 ? '#3a2216' : '#5a3622');
      // заснеженная крыша
      for (let i = 0; i <= rh; i++) {
        const y = base - wh - i, half = (w / 2 + 2) * (1 - i / (rh + 1));
        for (let x = Math.round(hx - half); x <= Math.round(hx + half); x++)
          px(x, y, i === 0 ? C.snowShade : x < hx ? '#c9d6ee' : '#f1f6ff');
      }
      // окно и дверь
      const ww = Math.max(2, Math.round(3 * S));
      const wx = x0 + Math.round(w * 0.2), wy = base - wh + Math.round(wh * 0.3);
      windows.push({ x: wx, y: wy, w: ww, h: ww });
      for (let dx = -2; dx <= ww + 2; dx++) px(wx + dx, base + 1, '#ffcf6b', 0.18);
      const dw = Math.max(2, Math.round(3 * S)), dh = Math.round(wh * 0.62), dx0 = x0 + Math.round(w * 0.6);
      for (let y = base - dh; y <= base; y++) for (let x = dx0; x < dx0 + dw; x++) px(x, y, '#24140c');
    }

    // маленькие ёлки посередине (в основном за карточкой)
    for (let i = 0; i < 5; i++) pine(W * (0.36 + i * 0.07) + (srand() - 0.5) * 6, (16 + srand() * 10) * S, false);
    if (W >= 120) house(W * 0.71);
    pine(W * 0.06, 44 * S, false);
    pine(W * 0.17, 56 * S, true);
    pine(W * 0.29, 38 * S, false);
    pine(W * 0.84, 58 * S, true);
    pine(W * 0.95, 42 * S, false);

    /* звёзды — только там, где видно небо */
    const nStars = Math.round((W * H) / 110);
    for (let i = 0; i < nStars * 3 && stars.length < nStars; i++) {
      const x = Math.floor(srand() * W), y = Math.floor(srand() * H * 0.62), j = (y * W + x) * 4;
      if (d[j] !== skySnap[j] || d[j + 1] !== skySnap[j + 1] || d[j + 2] !== skySnap[j + 2]) continue;
      stars.push({ x, y, b: 0.4 + srand() * 0.6, ph: srand() * 6.28, sp: 0.8 + srand() * 2.5, big: srand() < 0.06 });
    }

    staticImg = img;

    snow = Array.from({ length: Math.round((W * H) / 70) }, () => {
      const near = Math.random() < 0.15;
      return { x: Math.random() * W, y: Math.random() * H, vy: near ? rnd(.4, .6) : rnd(.12, .32), ph: Math.random() * 6.28, a: near ? .95 : rnd(.35, .7) };
    });
    smoke = []; rockets = []; sparks = [];
  }

  /* салют */
  function launch(tx, ty) {
    const x = tx + rnd(-6, 6), vy = -rnd(2.0, 2.6) * Math.max(1, S);
    const frames = Math.max(1, (H - ty) / -vy);
    rockets.push({ x, y: H + 1, ty, vx: (tx - x) / frames, vy });
  }
  function burst(x, y) {
    const c1 = PAL[Math.floor(Math.random() * PAL.length)], c2 = Math.random() < .5 ? '#ffffff' : PAL[Math.floor(Math.random() * PAL.length)];
    const n = 36 + Math.floor(Math.random() * 20);
    for (let i = 0; i < n && sparks.length < 1500; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(-.1, .1), sp = rnd(.5, 1.5) * Math.max(.8, S);
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: rnd(.012, .022), c: i % 3 ? c1 : c2 });
    }
  }

  function render(t, dt) {
    ctx.putImageData(staticImg, 0, 0);

    // звёзды
    ctx.fillStyle = '#dfe8ff';
    for (const s of stars) {
      const a = s.b * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph)));
      ctx.globalAlpha = a; ctx.fillRect(s.x, s.y, 1, 1);
      if (s.big) { ctx.globalAlpha = a * .35; ctx.fillRect(s.x - 1, s.y, 3, 1); ctx.fillRect(s.x, s.y - 1, 1, 3); }
    }

    // огоньки на ёлках
    for (const l of lights) {
      const a = Math.sin(t * l.sp + l.ph) > -0.3 ? 1 : 0.25;
      ctx.fillStyle = l.c;
      ctx.globalAlpha = a * .22; ctx.fillRect(l.x - 1, l.y - 1, 3, 3);
      ctx.globalAlpha = a;       ctx.fillRect(l.x, l.y, 1, 1);
    }
    // звёзды на макушках
    ctx.fillStyle = '#ffd25e';
    for (const s of tops) {
      const a = .75 + .25 * Math.sin(t * 3 + s.x);
      ctx.globalAlpha = .25 * a; ctx.fillRect(s.x - 2, s.y - 2, 5, 5);
      ctx.globalAlpha = a;       ctx.fillRect(s.x - 1, s.y, 3, 1); ctx.fillRect(s.x, s.y - 1, 1, 3);
    }
    // тёплое окно
    const flick = .85 + .1 * Math.sin(t * 7) + .05 * Math.sin(t * 13);
    for (const w of windows) {
      ctx.fillStyle = '#ffc75a';
      ctx.globalAlpha = .18 * flick; ctx.fillRect(w.x - 2, w.y - 2, w.w + 4, w.h + 4);
      ctx.globalAlpha = flick;       ctx.fillRect(w.x, w.y, w.w, w.h);
      if (w.w >= 3) { ctx.globalAlpha = 1; ctx.fillStyle = '#3a2216'; ctx.fillRect(w.x + (w.w >> 1), w.y, 1, w.h); ctx.fillRect(w.x, w.y + (w.h >> 1), w.w, 1); }
    }
    // дым из трубы
    if (dt && t - lastSmoke > .45) {
      lastSmoke = t;
      for (const c of chimneys) if (smoke.length < 40) smoke.push({ x: c.x, y: c.y, life: 1 });
    }
    ctx.fillStyle = '#8a9bc0';
    for (let i = smoke.length - 1; i >= 0; i--) {
      const p = smoke[i];
      p.y -= .18 * dt; p.x += (.08 + Math.sin(t + p.y) * .05) * dt; p.life -= .008 * dt;
      if (p.life <= 0) { smoke.splice(i, 1); continue; }
      ctx.globalAlpha = p.life * .35; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.life > .5 ? 1 : 2, 1);
    }

    // снег
    const wind = Math.sin(t * .1) * .05;
    ctx.fillStyle = '#ffffff';
    for (const f of snow) {
      f.y += f.vy * dt;
      f.x += (Math.sin(t * .8 + f.ph) * .08 + wind) * dt;
      if (f.y >= H) { f.y = -1; f.x = Math.random() * W; }
      if (f.x < 0) f.x += W; else if (f.x >= W) f.x -= W;
      ctx.globalAlpha = f.a; ctx.fillRect(f.x | 0, f.y | 0, 1, 1);
    }

    // салют
    if (celebrating && dt && t > nextAuto) {
      launch(rnd(.1, .9) * W, rnd(.12, .45) * H);
      nextAuto = t + rnd(.5, 1.4);
    }
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.x += r.vx * dt; r.y += r.vy * dt;
      ctx.fillStyle = '#ffe9a8';
      ctx.globalAlpha = .35; ctx.fillRect(Math.round(r.x - r.vx), Math.round(r.y - r.vy), 1, 2);
      ctx.globalAlpha = 1;   ctx.fillRect(Math.round(r.x), Math.round(r.y), 1, 1);
      if (r.y <= r.ty) { burst(r.x, r.y); rockets.splice(i, 1); }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.vx *= Math.pow(.96, dt); p.vy = p.vy * Math.pow(.96, dt) + .03 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.decay * dt;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.fillStyle = p.c;
      ctx.globalAlpha = p.life > .3 || Math.random() < .5 ? p.life : 0;   // мерцание при затухании
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  let last = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    const el = ts - last;
    if (el < FRAME) return;
    last = ts;
    render(ts / 1000, Math.min(el / FRAME, 3));
  }

  build();
  requestAnimationFrame(loop);

  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(build, 150);
  });

  // клик по фону → ракета. getBoundingClientRect учитывает параллакс и масштаб
  canvas.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect();
    launch((e.clientX - r.left) / r.width * W, Math.min((e.clientY - r.top) / r.height * H, H * .7));
  });

  return { setCelebrate(on) { celebrating = on; } };
})();


/* ═══════════════════════════════════════════════
   2. ПАРАЛЛАКС: фон плавно сдвигается за мышкой
   ═══════════════════════════════════════════════ */
(() => {
  if (!finePointer) return;
  const cv = $('bg-canvas');
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  const step = () => {
    cx += (tx - cx) * .06;          // «догоняем» цель на 6% за кадр → плавность
    cy += (ty - cy) * .06;
    cv.style.translate = `${cx.toFixed(2)}px ${cy.toFixed(2)}px`;
    raf = Math.abs(tx - cx) > .05 || Math.abs(ty - cy) > .05 ? requestAnimationFrame(step) : 0;
  };
  addEventListener('pointermove', e => {
    tx = (e.clientX / innerWidth - .5) * -24;   // в противоположную сторону от мыши
    ty = (e.clientY / innerHeight - .5) * -14;
    if (!raf) raf = requestAnimationFrame(step);
  });
})();


/* ═══════════════════════════════════════════════
   3. ШЛЕЙФ ИСКР ЗА КУРСОРОМ
   ═══════════════════════════════════════════════ */
(() => {
  const c = $('fx-canvas');
  if (!finePointer) { c.remove(); return; }
  const x = c.getContext('2d');
  const COLORS = ['#ffffff', '#cfe3ff', '#ffd25e', '#9fc3ff'];
  let parts = [], running = false, lx = 0, ly = 0;

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  addEventListener('resize', resize);

  function tick() {
    x.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.x += p.vx; p.y += p.vy; p.vy += .04; p.life -= .03;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      x.globalAlpha = p.life;
      x.fillStyle = p.c;
      x.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);   // квадратики — в стиле пиксель-арта
    }
    if (parts.length) requestAnimationFrame(tick); else running = false;
  }

  addEventListener('pointermove', e => {
    if (Math.hypot(e.clientX - lx, e.clientY - ly) < 7) return;   // не спамим частицами
    lx = e.clientX; ly = e.clientY;
    if (parts.length < 120) parts.push({
      x: lx, y: ly,
      vx: (Math.random() - .5) * .8, vy: Math.random() * .4,
      s: Math.random() < .3 ? 3 : 2,
      c: COLORS[Math.floor(Math.random() * COLORS.length)],
      life: 1,
    });
    if (!running) { running = true; requestAnimationFrame(tick); }
  });
})();


/* ═══════════════════════════════════════════════
   4. ГИРЛЯНДА на карточке
   ═══════════════════════════════════════════════ */
(() => {
  const g = $('garland'), colors = ['#ff4d5e', '#ffd25e', '#4ade80', '#6ab8ff'];
  const N = 12;
  for (let i = 0; i < N; i++) {
    const p = (i + .5) / N, l = (p * 4) % 1;          // 4 провиса — как в SVG-пути
    const b = document.createElement('span');
    b.className = 'bulb';
    b.style.left = p * 100 + '%';
    b.style.top = 3 + 56 * l * (1 - l) + 'px';
    b.style.setProperty('--c', colors[i % colors.length]);
    b.style.animationDelay = (i % 2 ? .8 : 0) + (i % 4) * .1 + 's';
    g.appendChild(b);
  }
})();


/* ═══════════════════════════════════════════════
   5. ЦИТАТЫ: эффект печатной машинки
   ═══════════════════════════════════════════════ */
const typewriter = (() => {
  const el = $('random-quote');
  const now = new Date();
  const Y = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
  const quotes = [
    '"new year, new bugs"', '"ho-ho-hotfix in production"',
    '"santa.exe has stopped responding"', '"let it snow(); let it snow();"',
    '"wishlist: 0 errors, 0 warnings"', `"deploying happiness v${Y}.0"`,
    '"merry commit & happy push"', '"resolution: finally write the docs"',
  ];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let started = false;

  async function run() {
    let last = -1;
    for (;;) {
      let i;
      do i = Math.floor(Math.random() * quotes.length); while (i === last);
      last = i;
      const q = quotes[i];
      for (let k = 1; k <= q.length; k++) { el.textContent = q.slice(0, k); await sleep(40 + Math.random() * 70); }
      await sleep(3500);                                             // даём прочитать
      for (let k = q.length; k >= 0; k--) { el.textContent = q.slice(0, k); await sleep(20); }
      await sleep(450);
    }
  }
  return { start() { if (!started) { started = true; setTimeout(run, 1200); } } };
})();


/* ═══════════════════════════════════════════════
   6. ОТСЧЁТ до Нового года (1–7 января — поздравление и салют)
   ═══════════════════════════════════════════════ */
(() => {
  const pad = n => String(n).padStart(2, '0');
  const el = { d: $('cd-d'), h: $('cd-h'), m: $('cd-m'), s: $('cd-s') };
  let mode = '';
  function tick() {
    const now = new Date(), y = now.getFullYear();
    if (now.getMonth() === 0 && now.getDate() <= 7) {
      if (mode !== 'greet') {
        mode = 'greet';
        $('cd-timer').hidden = true;
        const g = $('cd-greet');
        g.innerHTML = `🎉 С Новым ${y} годом! 🎉<small>пусть всё компилируется с первого раза</small>`;
        g.hidden = false;
        scene.setCelebrate(true);
      }
      return;
    }
    if (mode !== 'timer') {
      mode = 'timer';
      $('cd-year').textContent = (y + 1) + ' года';
      $('cd-timer').hidden = false; $('cd-greet').hidden = true;
      scene.setCelebrate(false);
    }
    const diff = Math.max(0, new Date(y + 1, 0, 1) - now);
    el.d.textContent = pad(Math.floor(diff / 864e5));
    el.h.textContent = pad(Math.floor(diff / 36e5) % 24);
    el.m.textContent = pad(Math.floor(diff / 6e4) % 60);
    el.s.textContent = pad(Math.floor(diff / 1e3) % 60);
  }
  tick();
  setInterval(tick, 1000);
})();


/* ═══════════════════════════════════════════════
   7. УВЕДОМЛЕНИЯ + DISCORD (копирование ника)
   ═══════════════════════════════════════════════ */
let nT;
function notify(msg) {
  const el = $('notif');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(nT); nT = setTimeout(() => el.classList.remove('show'), 2500);
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  return new Promise((ok, fail) => {          // запасной вариант для http:// и file://
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy') ? ok() : fail(); } catch (e) { fail(e); }
    ta.remove();
  });
}
$('discord-btn').addEventListener('click', () =>
  copyText(DISCORD_NICK).then(() => notify(`Ник в Discord скопирован: ${DISCORD_NICK}`), () => notify('Не удалось скопировать')));

document.querySelectorAll('a.social-btn').forEach(a => {
  if (a.getAttribute('href')) return;
  a.addEventListener('click', e => { e.preventDefault(); notify('Ссылка скоро появится'); });
});


/* ═══════════════════════════════════════════════
   8. СТАТУС DISCORD через Lanyard (WebSocket)
   ═══════════════════════════════════════════════ */
(() => {
  if (!DISCORD_ID) return;
  const dot = $('status-dot'), act = $('activity');
  const LABELS = { online: 'в сети', idle: 'отошёл', dnd: 'не беспокоить', offline: 'не в сети' };
  let ws, heartbeat, retry = 1000;

  function show(p) {
    const s = p.discord_status || 'offline';
    dot.className = 'status-dot ' + s;
    dot.title = LABELS[s] || s;

    const acts = p.activities || [];
    let text = '';
    if (p.listening_to_spotify && p.spotify) text = `🎧 ${p.spotify.song} — ${p.spotify.artist}`;
    else {
      const game = acts.find(a => a.type === 0);                 // 0 = «Играет в …»
      const custom = acts.find(a => a.type === 4 && a.state);   // 4 = свой статус
      if (game) text = `🎮 ${game.name}`;
      else if (custom) text = `💬 ${custom.state}`;
    }
    act.textContent = text;          // textContent, а не innerHTML — безопасно
    act.hidden = !text;
  }

  function connect() {
    ws = new WebSocket('wss://api.lanyard.rest/socket');
    ws.onmessage = e => {
      const msg = JSON.parse(e.data);
      if (msg.op === 1) {                                         // Hello → подписываемся
        clearInterval(heartbeat);
        heartbeat = setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify({ op: 3 })), msg.d.heartbeat_interval);
        ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: DISCORD_ID } }));
        retry = 1000;
      } else if (msg.op === 0 && (msg.t === 'INIT_STATE' || msg.t === 'PRESENCE_UPDATE')) {
        show(msg.d);
      }
    };
    ws.onclose = () => {                                          // переподключение с паузой
      clearInterval(heartbeat);
      setTimeout(connect, retry);
      retry = Math.min(retry * 2, 30000);
    };
  }
  connect();
})();


/* ═══════════════════════════════════════════════
   9. ВИЗУАЛИЗАТОР МУЗЫКИ (Web Audio API)
   ═══════════════════════════════════════════════ */
const visualizer = (() => {
  const cv = $('viz'), vctx = cv.getContext('2d');
  const N = 21, BAR = 2, GAP = 1, VH = 7;
  cv.width = N * (BAR + GAP) - GAP; cv.height = VH;

  // Web Audio не работает с файлами, открытыми двойным кликом (file://) —
  // музыка там стала бы беззвучной. На GitHub Pages всё ок.
  const supported = /^https?:$/.test(location.protocol) && (window.AudioContext || window.webkitAudioContext);
  if (!supported) { cv.hidden = true; return { init() {} }; }

  let actx, analyser, bins, raf = 0;
  const levels = new Float32Array(N);

  function init() {
    if (actx) { actx.resume(); return; }
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const src = actx.createMediaElementSource(audio);   // audio → анализатор → колонки
      analyser = actx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = .78;
      src.connect(analyser);
      analyser.connect(actx.destination);
      bins = new Uint8Array(analyser.frequencyBinCount);
    } catch (e) { analyser = null; }
  }

  function draw() {
    raf = requestAnimationFrame(draw);
    const playing = analyser && !audio.paused;
    if (playing) analyser.getByteFrequencyData(bins);
    vctx.clearRect(0, 0, cv.width, VH);
    let alive = false;
    for (let i = 0; i < N; i++) {
      let target = 0;
      if (playing) {
        // низкие частоты занимают больше столбиков (как слышит ухо)
        const a = Math.floor(Math.pow(i / N, 1.6) * 70) + 1, b = Math.floor(Math.pow((i + 1) / N, 1.6) * 70) + 1;
        for (let k = a; k <= b; k++) target = Math.max(target, bins[k]);
        target /= 255;
      }
      levels[i] += (target - levels[i]) * (target > levels[i] ? .6 : .15);   // быстро вверх, медленно вниз
      if (levels[i] > .01) alive = true;
      const x = i * (BAR + GAP), h = Math.round(levels[i] * VH);
      vctx.fillStyle = 'rgba(255,255,255,.08)';
      vctx.fillRect(x, VH - 1, BAR, 1);
      for (let y = 0; y < h; y++) {
        vctx.fillStyle = y >= VH * .72 ? '#ffd25e' : y >= VH * .4 ? '#f2994a' : '#e63946';
        vctx.fillRect(x, VH - 1 - y, BAR, 1);
      }
    }
    if (!playing && !alive) { cancelAnimationFrame(raf); raf = 0; }   // музыка стоит — не тратим ресурсы
  }

  audio.addEventListener('play', () => { if (!raf) raf = requestAnimationFrame(draw); });
  draw();
  return { init };
})();


/* ═══════════════════════════════════════════════
   10. ПЛЕЕР (+ громкость запоминается в localStorage)
   ═══════════════════════════════════════════════ */
const vol = $('vol');
(() => {
  const fill = $('progress-fill'), cur = $('cur-time'), tot = $('tot-time');
  const playI = $('play-icon'), pauseI = $('pause-icon'), btn = $('play-btn');
  const bar = $('progress-bar');
  const fmt = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

  try { const saved = localStorage.getItem('volume'); if (saved !== null) vol.value = saved; } catch (e) {}
  audio.volume = vol.value / 100;
  vol.addEventListener('input', () => {
    audio.volume = vol.value / 100;
    try { localStorage.setItem('volume', vol.value); } catch (e) {}
  });

  const setPlaying = p => {
    playI.style.display = p ? 'none' : 'block';
    pauseI.style.display = p ? 'block' : 'none';
    btn.setAttribute('aria-label', p ? 'Пауза' : 'Воспроизвести');
  };
  audio.addEventListener('play', () => setPlaying(true));
  audio.addEventListener('pause', () => setPlaying(false));
  audio.addEventListener('error', () => notify('Не удалось загрузить трек'));

  btn.addEventListener('click', () => {
    visualizer.init();
    if (audio.paused) audio.play().catch(() => notify('Не удалось воспроизвести трек'));
    else audio.pause();
  });

  audio.addEventListener('loadedmetadata', () => { tot.textContent = fmt(audio.duration); });
  audio.addEventListener('timeupdate', () => {
    if (!isFinite(audio.duration) || !audio.duration) return;
    const p = audio.currentTime / audio.duration * 100;
    cur.textContent = fmt(audio.currentTime);
    fill.style.width = p + '%';
    bar.setAttribute('aria-valuenow', Math.round(p));
  });
  audio.addEventListener('ended', () => { fill.style.width = '0%'; cur.textContent = '00:00'; });

  bar.addEventListener('click', e => {
    if (!audio.duration) return;
    const r = bar.getBoundingClientRect();
    audio.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * audio.duration;
  });
  bar.addEventListener('keydown', e => {
    if (!audio.duration) return;
    if (e.key === 'ArrowRight') audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
    else if (e.key === 'ArrowLeft') audio.currentTime = Math.max(0, audio.currentTime - 5);
    else return;
    e.preventDefault();
  });
})();


/* ═══════════════════════════════════════════════
   11. СТАРТ: плавный переход + нарастание музыки
   ═══════════════════════════════════════════════ */
(() => {
  const overlay = $('overlay');
  document.querySelectorAll('.card > *').forEach((el, i) => el.style.setProperty('--i', i));

  let fadeRaf = 0;
  function fadeInAudio(ms) {
    const target = vol.value / 100, t0 = performance.now();
    audio.volume = 0;
    cancelAnimationFrame(fadeRaf);
    const step = now => {
      const k = Math.min(1, (now - t0) / ms);
      audio.volume = target * k * k;               // тихо → громче
      if (k < 1) fadeRaf = requestAnimationFrame(step);
    };
    fadeRaf = requestAnimationFrame(step);
  }
  vol.addEventListener('input', () => cancelAnimationFrame(fadeRaf));

  $('start-btn').addEventListener('click', () => {
    overlay.classList.add('fade-out');
    document.body.classList.add('started');
    overlay.addEventListener('transitionend', e => { if (e.target === overlay) overlay.remove(); });
    setTimeout(() => overlay.remove(), 2500);
    typewriter.start();
    visualizer.init();
    audio.volume = 0;
    audio.play().then(() => fadeInAudio(3000)).catch(() => { audio.volume = vol.value / 100; });
  });
})();
