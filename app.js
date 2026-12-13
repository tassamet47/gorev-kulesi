(function () {
'use strict';
var D = window.DATA;
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var KEY = 'gorevkulesi.v1', RUNKEY = 'gorevkulesi.run';
var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var COLORS = {}; D.colors.forEach(function (c) { COLORS[c.id] = c; });

/* ---------- Durum ---------- */
function load() {
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.days) return s; } catch (e) {}
  return { name: '', seen: false, sound: true, days: {} };
}
var state = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
function loadRun() { try { return JSON.parse(localStorage.getItem(RUNKEY)); } catch (e) { return null; } }
function saveRun() { try { if (run) localStorage.setItem(RUNKEY, JSON.stringify(run)); else localStorage.removeItem(RUNKEY); } catch (e) {} }
var run = loadRun();
if (run && !(run.title !== undefined && COLORS[run.color])) run = null;

function pad(n) { return (n < 10 ? '0' : '') + n; }
function dkey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function parseKey(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function longDate(k) { var d = parseKey(k); return d.getDate() + ' ' + D.months[d.getMonth()]; }
function fmtDur(sec) {
  sec = Math.round(sec);
  if (sec < 60) return sec + ' sn';
  var m = Math.round(sec / 60);
  if (m < 60) return m + ' dk';
  var h = Math.floor(m / 60);
  return h + ' sa ' + pad(m % 60) + ' dk';
}
function fmtClock(sec) {
  sec = Math.floor(sec);
  var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
  return (h ? pad(h) + ':' : '') + pad(m) + ':' + pad(s);
}
function brickH(sec) { return 16 + Math.min(sec / 60, 60) / 60 * 16; }
function hash(str) { var h = 7; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; }
function mk(rec) {
  var h = hash(rec.id);
  return { id: rec.id, title: rec.title, hex: (COLORS[rec.color] || D.colors[0]).hex, sec: rec.sec, h: brickH(rec.sec), jx: ((h % 17) - 8), y: 0, vy: 0, fall: false, sq: 0, bounces: 0 };
}
function dayList(k) { return state.days[k] || []; }
function allBricks() { var n = 0; for (var k in state.days) n += state.days[k].length; return n; }
function rankFor(n) { var r = D.ranks[0]; D.ranks.forEach(function (x) { if (n >= x.min) r = x; }); return r; }
function counts(list) { var c = {}; list.forEach(function (r) { c[r.color] = (c[r.color] || 0) + 1; }); return c; }
function countText(list) {
  var c = counts(list), parts = [];
  D.colors.forEach(function (col) { if (c[col.id]) parts.push(c[col.id] + ' ' + col.renk); });
  return parts.join(', ');
}
function streak() {
  var d = new Date(), n = 0;
  if (!dayList(dkey(d)).length) d.setDate(d.getDate() - 1);
  while (dayList(dkey(d)).length) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function lum(hex) {
  var r = parseInt(hex.substr(1, 2), 16) / 255, g = parseInt(hex.substr(3, 2), 16) / 255, b = parseInt(hex.substr(5, 2), 16) / 255;
  function f(v) { return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function mix(hex, to, a) {
  var t = to === 'w' ? 255 : 0, o = '#';
  for (var i = 1; i < 7; i += 2) { var v = parseInt(hex.substr(i, 2), 16); v = Math.round(v + (t - v) * a); o += pad2(v); }
  return o;
}
function pad2(v) { var s = v.toString(16); return s.length < 2 ? '0' + s : s; }

/* ---------- Çizim ---------- */
var BW = 132, DEPTH = 24, ZOFF = 10, VX = 0.7, VY = -0.45, SW = 236, SD = 44;
var STARS = [], SKY = [];
(function () {
  var s = 12345;
  function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
  for (var i = 0; i < 70; i++) STARS.push([rnd(), rnd() * 0.6, rnd() * 1.4 + 0.4, rnd() * 6]);
  var x = 0;
  while (x < 1.05) { var w = 0.05 + rnd() * 0.07; SKY.push([x, w, 0.06 + rnd() * 0.2, rnd()]); x += w * 0.92; }
})();

function layout(W, H, Hs, o) {
  var k = o.k || Math.max(0.7, Math.min(1.25, W / 340));
  var groundY = o.groundY || (H - Math.max(40, H * 0.1));
  var top = o.top || 34;
  var s = Math.max(0.1, Math.min(k, (groundY - top) / (Hs + 40)));
  return { k: k, groundY: groundY, s: s };
}

function drawBrick(ctx, b, s, labels) {
  var x = -BW / 2 + b.jx + ZOFF * VX - 12, yb = -(b.y) - ZOFF * -VY * 1; // taban (ön yüz alt kenarı)
  yb = -b.y + ZOFF * VY;
  var h = b.h, dx = DEPTH * VX, dy = DEPTH * VY, yt = yb - h, hex = b.hex;
  ctx.save();
  if (b.sq > 0.002) { ctx.translate(0, yb); ctx.scale(1 + b.sq * 0.7, 1 - b.sq); ctx.translate(0, -yb); }
  // üst yüz
  ctx.beginPath(); ctx.moveTo(x, yt); ctx.lineTo(x + BW, yt); ctx.lineTo(x + BW + dx, yt + dy); ctx.lineTo(x + dx, yt + dy); ctx.closePath();
  ctx.fillStyle = mix(hex, 'w', 0.28); ctx.fill();
  // sağ yüz
  ctx.beginPath(); ctx.moveTo(x + BW, yt); ctx.lineTo(x + BW + dx, yt + dy); ctx.lineTo(x + BW + dx, yb + dy); ctx.lineTo(x + BW, yb); ctx.closePath();
  ctx.fillStyle = mix(hex, 'k', 0.32); ctx.fill();
  // ön yüz
  var g = ctx.createLinearGradient(0, yt, 0, yb);
  g.addColorStop(0, mix(hex, 'w', 0.08)); g.addColorStop(1, mix(hex, 'k', 0.14));
  ctx.fillStyle = g; ctx.fillRect(x, yt, BW, h);
  ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x, yt, BW, 1.6);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x, yb - 1.6, BW, 1.6);
  ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, yt + 0.5, BW - 1, h - 1);
  // düğmeler (LEGO stili)
  for (var i = 0; i < 4; i++) {
    var u = (i + 0.5) / 4, px = x + u * BW + dx * 0.5, py = yt + dy * 0.5;
    ctx.fillStyle = mix(hex, 'k', 0.12); ctx.fillRect(px - 8, py - 0.5, 16, 3.5);
    ctx.beginPath(); ctx.ellipse(px, py + 3, 8, 3.8, 0, 0, Math.PI * 2); ctx.fillStyle = mix(hex, 'k', 0.12); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px, py, 8, 3.8, 0, 0, Math.PI * 2); ctx.fillStyle = mix(hex, 'w', 0.4); ctx.fill();
  }
  if (labels && s > 0.42 && h > 15) {
    var dark = lum(hex) > 0.34;
    ctx.fillStyle = dark ? '#0b1a2e' : '#ffffff';
    ctx.font = '700 11px Manrope, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    var t = b.title || '';
    while (t.length > 1 && ctx.measureText(t).width > BW - 54) t = t.slice(0, -1);
    if (t !== b.title) t = t.replace(/\s+$/, '') + '…';
    ctx.fillText(t, x + 8, yt + h / 2 + 0.5);
    ctx.textAlign = 'right';
    ctx.fillText(b.sec < 60 ? Math.round(b.sec) + ' sn' : Math.round(b.sec / 60) + ' dk', x + BW - 7, yt + h / 2 + 0.5);
  }
  ctx.restore();
}

function drawScene(ctx, W, H, bricks, L, o) {
  o = o || {};
  var t = o.time || 0;
  var g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#061224'); g.addColorStop(0.55, '#0d2a48'); g.addColorStop(1, '#17486f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // yıldızlar
  STARS.forEach(function (s) {
    var a = 0.35 + 0.5 * Math.abs(Math.sin(t * 0.0012 + s[3]));
    ctx.fillStyle = 'rgba(255,255,255,' + (reduce ? 0.6 : a).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(s[0] * W, s[1] * (L.groundY), s[2] * (W > 700 ? 1.8 : 1), 0, 7); ctx.fill();
  });
  // ay
  var mr = Math.min(W, H) * 0.045, mx = W * 0.82, my = L.groundY * 0.2;
  var mg = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 4);
  mg.addColorStop(0, 'rgba(190,220,255,.25)'); mg.addColorStop(1, 'rgba(190,220,255,0)');
  ctx.fillStyle = mg; ctx.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
  ctx.fillStyle = '#e8f1ff'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill();
  // uzak siluet
  SKY.forEach(function (b) {
    var bh = b[2] * L.groundY * 0.55, bx = b[0] * W, bw = b[1] * W;
    ctx.fillStyle = '#0a2036'; ctx.fillRect(bx, L.groundY - bh, bw, bh + 2);
    ctx.fillStyle = 'rgba(255,214,120,.35)';
    for (var wy = L.groundY - bh + 8; wy < L.groundY - 8; wy += 14) for (var wx = bx + 5; wx < bx + bw - 5; wx += 10) {
      if (((wx * 7 + wy * 13) | 0) % 5 === 0) ctx.fillRect(wx, wy, 3, 4);
    }
  });
  // zemin
  var gg = ctx.createLinearGradient(0, L.groundY, 0, H);
  gg.addColorStop(0, '#0b2338'); gg.addColorStop(1, '#06121f');
  ctx.fillStyle = gg; ctx.fillRect(0, L.groundY, W, H - L.groundY);
  ctx.fillStyle = 'rgba(120,180,240,.14)'; ctx.fillRect(0, L.groundY, W, 1.5);

  ctx.save();
  ctx.translate(W / 2 + (o.shakeX || 0), L.groundY + (o.shakeY || 0));
  ctx.scale(L.s, L.s);
  ctx.translate(-12, 0);
  // platform
  var sdx = SD * VX, sdy = SD * VY;
  ctx.fillStyle = '#10304f';
  ctx.beginPath(); ctx.moveTo(-SW / 2, 0); ctx.lineTo(SW / 2, 0); ctx.lineTo(SW / 2 + sdx, sdy); ctx.lineTo(-SW / 2 + sdx, sdy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0a2038'; ctx.fillRect(-SW / 2, 0, SW, 14);
  ctx.fillStyle = '#071729';
  ctx.beginPath(); ctx.moveTo(SW / 2, 0); ctx.lineTo(SW / 2 + sdx, sdy); ctx.lineTo(SW / 2 + sdx, sdy + 14); ctx.lineTo(SW / 2, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,180,240,.35)'; ctx.fillRect(-SW / 2, 0, SW, 1.4);
  // tuğlalar
  bricks.forEach(function (b) { drawBrick(ctx, b, L.s, o.labels !== false); });
  // toz
  (o.dust || []).forEach(function (p) {
    var a = Math.max(0, p.life / p.max);
    ctx.fillStyle = 'rgba(214,200,176,' + (a * 0.5).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(p.x, -p.y + ZOFF * VY, p.r * (1.3 - a * 0.5), 0, 7); ctx.fill();
  });
  ctx.restore();
}

/* ---------- Ses ---------- */
var ac = null;
function audio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
  if (ac && ac.state === 'suspended') ac.resume();
  return ac;
}
function thud(v) {
  if (!state.sound) return;
  var a = audio(); if (!a || a.state !== 'running') return;
  var t = a.currentTime;
  var o = a.createOscillator(), g = a.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.2);
  g.gain.setValueAtTime(0.9 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.3);
  var len = Math.floor(a.sampleRate * 0.14), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  var n = a.createBufferSource(), f = a.createBiquadFilter(), g2 = a.createGain();
  n.buffer = buf; f.type = 'lowpass'; f.frequency.value = 700; g2.gain.value = 0.5 * v;
  n.connect(f); f.connect(g2); g2.connect(a.destination); n.start(t);
}

/* ---------- Kule (fizik + çizim) ---------- */
function Tower(canvas, opt) {
  this.c = canvas; this.ctx = canvas.getContext('2d'); this.opt = opt || {};
  this.bricks = []; this.dust = []; this.W = 0; this.H = 0; this.s = 1; this.shake = 0; this.last = performance.now(); this.alive = true;
  var self = this;
  this.resize();
  if (window.ResizeObserver) new ResizeObserver(function () { self.resize(); }).observe(canvas); else window.addEventListener('resize', function () { self.resize(); });
  function loop(now) {
    if (!self.alive) return;
    var dt = Math.min(0.04, (now - self.last) / 1000); self.last = now;
    if (!document.hidden && self.c.offsetParent !== null) { if (!self.W) self.resize(); self.step(dt); self.render(now); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
Tower.prototype.resize = function () {
  var r = this.c.getBoundingClientRect();
  if (!r.width || !r.height) return;
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  this.W = r.width; this.H = r.height;
  this.c.width = Math.round(r.width * dpr); this.c.height = Math.round(r.height * dpr);
  this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  this.s = this.lay().s;
};
Tower.prototype.stackH = function () { var h = 0; this.bricks.forEach(function (b) { h += b.h; }); return h; };
Tower.prototype.lay = function () { return layout(this.W, this.H, this.stackH(), {}); };
Tower.prototype.targets = function () { var acc = 0; this.bricks.forEach(function (b) { b.target = acc; acc += b.h; }); };
Tower.prototype.set = function (list) {
  this.bricks = list.map(mk); this.dust = []; this.targets();
  this.bricks.forEach(function (b) { b.y = b.target; });
  if (this.W) this.s = this.lay().s;
};
Tower.prototype.add = function (rec, quiet) {
  var b = mk(rec); this.bricks.push(b); this.targets();
  if (reduce || !this.W) { b.y = b.target; if (!quiet) thud(0.6); return; }
  var L = this.lay();
  b.fall = true; b.y = b.target + L.groundY / this.s + 120; b.vy = 0; b.quiet = !!quiet;
};
Tower.prototype.clear = function () { this.bricks = []; this.dust = []; };
Tower.prototype.spawnDust = function (b, power) {
  var n = Math.round(8 + power * 14);
  for (var i = 0; i < n; i++) {
    var side = i % 2 ? 1 : -1;
    this.dust.push({ x: b.jx - 12 + side * (BW / 2 - 4 * Math.random()) + 6, y: b.target + 2, vx: side * (30 + Math.random() * 90 * power), vy: 12 + Math.random() * 60 * power, r: 3 + Math.random() * 5, life: 0.7 + Math.random() * 0.5, max: 1.2 });
  }
};
Tower.prototype.step = function (dt) {
  var self = this;
  this.targets();
  this.bricks.forEach(function (b) {
    if (b.sq > 0) b.sq = Math.max(0, b.sq - dt * 0.7);
    if (!b.fall) { b.y = b.target; return; }
    b.vy -= 2700 * dt; b.y += b.vy * dt;
    if (b.y <= b.target) {
      var v = -b.vy; b.y = b.target;
      if (v > 140) {
        var p = Math.min(1, v / 1400);
        if (!b.quiet) thud(0.25 + p * 0.75);
        self.spawnDust(b, p); self.shake = Math.max(self.shake, p * 5); b.sq = Math.min(0.13, p * 0.14);
        b.vy = v * 0.28; b.bounces++;
        if (b.bounces === 1 && navigator.vibrate && !b.quiet) { try { navigator.vibrate(18); } catch (e) {} }
      } else { b.vy = 0; b.fall = false; }
    }
  });
  this.dust = this.dust.filter(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.97; return p.life > 0; });
  this.shake *= Math.pow(0.0008, dt);
  var tgt = this.lay().s;
  this.s += (tgt - this.s) * Math.min(1, dt * 3.2);
};
Tower.prototype.render = function (now) {
  if (!this.W) return;
  var L = this.lay(); L.s = this.s;
  var sh = this.shake > 0.1 && !reduce ? this.shake : 0;
  drawScene(this.ctx, this.W, this.H, this.bricks, L, { time: now, dust: this.dust, shakeX: sh ? (Math.random() - 0.5) * sh : 0, shakeY: sh ? (Math.random() - 0.5) * sh : 0 });
};

/* ---------- Karşılama ---------- */
var hero = null, heroTimer = null;
function startHero() {
  hero = new Tower($('#heroCanvas'));
  var i = 0;
  function tick() {
    if (!hero || !hero.alive) return;
    if (i >= D.demo.length) { i = 0; hero.clear(); heroTimer = setTimeout(tick, 900); return; }
    var d = D.demo[i++];
    hero.add({ id: 'demo' + i + Date.now(), title: d.t, color: d.c, sec: d.s }, true);
    heroTimer = setTimeout(tick, i === D.demo.length ? 2600 : 720);
  }
  heroTimer = setTimeout(tick, 350);
}
function endHero() { if (hero) { hero.alive = false; hero = null; } clearTimeout(heroTimer); }

function enterApp() {
  $('#welcome').hidden = true; $('#app').hidden = false; document.body.classList.add('in-app');
  endHero();
  if (!tower) initTower();
  renderAll();
}

/* ---------- Uygulama ---------- */
var tower = null, viewKey = dkey(), calMonth = new Date(), selDay = dkey(), chosen = D.colors[0].id, tipI = 0;
calMonth.setDate(1);

function initTower() {
  tower = new Tower($('#towerCanvas'));
  tower.set(dayList(viewKey));
}
function toast(msg) {
  var t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 2600);
}

function renderAll() { renderTop(); renderCounts(); renderComposer(); renderCalendar(); renderSettings(); }

function renderTop() {
  var isToday = viewKey === dkey();
  $('#dayTitle').textContent = isToday ? 'Bugün · ' + longDate(viewKey) : longDate(viewKey) + ' kulesi';
  $('#daySub').textContent = state.name ? (isToday ? 'Merhaba ' + state.name + ', bugün neyi inşa ediyoruz?' : state.name + ' için geçmiş kule') : (isToday ? 'Bugün hangi renkleri yığacaksın?' : 'Geçmiş kule');
  $('#btnToday').hidden = isToday;
  $('#btnShare').textContent = isToday ? '📤 Bugünkü Kulemi Paylaş' : '📤 Bu Kuleyi Paylaş';
  var tot = allBricks(), r = rankFor(tot);
  $('#rank').textContent = '🏗️ ' + r.ad;
  $('#rank').title = 'Toplam ' + tot + ' tuğla';
}
function renderCounts() {
  var list = dayList(viewKey), c = counts(list), box = $('#counts'), html = '';
  D.colors.forEach(function (col) {
    if (c[col.id]) html += '<span class="chip"><i style="background:' + col.hex + '"></i>' + col.renk + ' <b>' + c[col.id] + '</b></span>';
  });
  box.innerHTML = html || '<span class="muted">Henüz tuğla yok.</span>';
  var sec = 0; list.forEach(function (r) { sec += r.sec; });
  var st = streak();
  $('#statLine').textContent = list.length ? list.length + ' tuğla · ' + fmtDur(sec) + (st > 1 ? ' · 🔥 ' + st + ' günlük seri' : '') : (st > 0 ? '🔥 ' + st + ' günlük serin var, bugün de ekle.' : 'İlk tuğlanı koyduğunda kule yükselmeye başlar.');
  $('#emptyHint').hidden = list.length > 0;
  $('#shareRow').hidden = list.length === 0;
  $('#towerCanvas').setAttribute('aria-label', list.length ? 'Kule: ' + countText(list) + ' tuğla' : 'Boş arsa');
  $('#tip').textContent = '💡 ' + D.tips[tipI % D.tips.length];
}
function renderComposer() {
  var isToday = viewKey === dkey();
  $('#composer').hidden = !isToday;
  if (!isToday) return;
  $('#idleView').hidden = !!run; $('#runView').hidden = !run;
  var sw = $('#swatches');
  sw.innerHTML = '';
  D.colors.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'swatch' + (c.id === chosen ? ' on' : ''); b.setAttribute('aria-pressed', c.id === chosen);
    b.dataset.c = c.id; b.title = c.ipucu;
    b.innerHTML = '<i style="background:' + c.hex + '"></i><span><b>' + c.ad + '</b><small>' + c.renk + '</small></span>';
    sw.appendChild(b);
  });
  // son görevler
  var seen = {}, rec = [];
  Object.keys(state.days).sort().reverse().forEach(function (k) {
    state.days[k].slice().reverse().forEach(function (r) { if (r.title && !seen[r.title.toLowerCase()] && rec.length < 4) { seen[r.title.toLowerCase()] = 1; rec.push(r); } });
  });
  var rc = $('#recent'); rc.innerHTML = '';
  rec.forEach(function (r) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'rchip'; b.dataset.t = r.title; b.dataset.c = r.color;
    b.innerHTML = '<i style="background:' + COLORS[r.color].hex + '"></i>' + esc(r.title);
    rc.appendChild(b);
  });
  if (run) {
    $('#runTitle').textContent = run.title || (COLORS[run.color].ad + ' görevi');
    $('#runDot').style.background = COLORS[run.color].hex;
    updateTimer();
  }
}
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

/* kronometre */
function elapsed() { if (!run) return 0; return run.accum + (run.running ? (Date.now() - run.startedAt) / 1000 : 0); }
function updateTimer() {
  if (!run) return;
  var e = elapsed();
  $('#timer').textContent = fmtClock(e);
  $('#runState').textContent = run.running ? 'Kronometre çalışıyor' : 'Duraklatıldı';
  $('#btnPause').textContent = run.running ? '⏸ Duraklat' : '▶ Devam';
  document.title = (run.running ? fmtClock(e) + ' · ' : '') + 'Görev Kulesi';
}
setInterval(function () { if (run && run.running) updateTimer(); }, 250);

function startTask() {
  audio();
  var title = $('#taskName').value.trim();
  run = { title: title, color: chosen, accum: 0, startedAt: Date.now(), running: true };
  saveRun(); $('#taskName').value = ''; $('#result').hidden = true;
  renderComposer();
  $('#composer').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
}
function pauseTask() {
  if (!run) return;
  if (run.running) { run.accum += (Date.now() - run.startedAt) / 1000; run.running = false; }
  else { run.startedAt = Date.now(); run.running = true; }
  saveRun(); updateTimer();
}
function finishTask() {
  if (!run) return;
  audio();
  var sec = Math.max(1, Math.round(elapsed()));
  var col = COLORS[run.color];
  var rec = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), title: run.title || (col.ad + ' görevi'), color: run.color, sec: sec, t: Date.now() };
  var k = dkey();
  (state.days[k] = state.days[k] || []).push(rec); save();
  run = null; saveRun(); document.title = 'Görev Kulesi';
  viewKey = k; selDay = k;
  tower.set(dayList(k).slice(0, -1)); tower.add(rec);
  var msgs = D.messages[rec.color], msg = msgs[Math.floor(Math.random() * msgs.length)];
  var n = dayList(k).length;
  var res = $('#result');
  res.innerHTML = '<div class="res-top"><i style="background:' + col.hex + '"></i><div><b>' + n + '. tuğla yerine oturdu</b><span>' + col.renk + ' · ' + esc(rec.title) + ' · ' + fmtDur(sec) + '</span></div></div><p>' + msg + '</p><a class="donate small" href="https://www.shopier.com/TheGELISIM/54128400" target="_blank" rel="noopener">☕ Destek ol</a>';
  res.hidden = false;
  tipI++; renderAll();
  if (state.sound === false) toast('Tuğla eklendi');
}
var cancelT = 0;
function cancelTask() {
  var b = $('#btnCancel');
  if (!cancelT) { b.textContent = 'Emin misin? Süre silinecek'; cancelT = setTimeout(function () { cancelT = 0; b.textContent = 'Vazgeç'; }, 3000); return; }
  clearTimeout(cancelT); cancelT = 0; b.textContent = 'Vazgeç';
  run = null; saveRun(); document.title = 'Görev Kulesi'; renderComposer(); toast('Görev iptal edildi');
}

/* takvim */
function renderCalendar() {
  var y = calMonth.getFullYear(), m = calMonth.getMonth();
  $('#monthTitle').textContent = D.months[m] + ' ' + y;
  var wk = $('.cal-week'); if (!wk.children.length) wk.innerHTML = D.weekdays.map(function (d) { return '<span>' + d + '</span>'; }).join('');
  var first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  var html = '', today = dkey();
  for (var i = 0; i < lead; i++) html += '<span class="cell empty"></span>';
  var mTot = 0, mSec = 0, mAct = 0, best = 0;
  for (var d = 1; d <= days; d++) {
    var k = y + '-' + pad(m + 1) + '-' + pad(d), list = dayList(k);
    var bars = '';
    var shown = list.slice(-9);
    shown.forEach(function (r) { bars += '<i style="background:' + COLORS[r.color].hex + '"></i>'; });
    mTot += list.length; if (list.length) { mAct++; best = Math.max(best, list.length); }
    list.forEach(function (r) { mSec += r.sec; });
    html += '<button type="button" class="cell' + (k === today ? ' today' : '') + (k === selDay ? ' sel' : '') + '" data-k="' + k + '" aria-label="' + d + ' ' + D.months[m] + ', ' + list.length + ' tuğla"><em>' + d + '</em><span class="mini">' + bars + '</span></button>';
  }
  $('#calGrid').innerHTML = html;
  $('#monthStats').innerHTML = '<div><b>' + mTot + '</b><span>tuğla</span></div><div><b>' + mAct + '</b><span>aktif gün</span></div><div><b>' + (mSec ? fmtDur(mSec) : '—') + '</b><span>toplam süre</span></div><div><b>' + best + '</b><span>en yüksek kule</span></div>';
  renderDayDetail();
}
function renderDayDetail() {
  var list = dayList(selDay), box = $('#dayDetail');
  var html = '<h3>' + longDate(selDay) + (selDay === dkey() ? ' · Bugün' : '') + '</h3>';
  if (!list.length) html += '<p class="muted">Bu günde tuğla yok.</p>';
  else {
    html += '<ul class="tasks">';
    list.forEach(function (r) {
      var tm = new Date(r.t || 0);
      html += '<li><i style="background:' + COLORS[r.color].hex + '"></i><span class="tt"><b>' + esc(r.title) + '</b><small>' + COLORS[r.color].renk + ' · ' + fmtDur(r.sec) + (r.t ? ' · ' + pad(tm.getHours()) + ':' + pad(tm.getMinutes()) : '') + '</small></span><button type="button" class="x" data-id="' + r.id + '" aria-label="' + esc(r.title) + ' tuğlasını sil">✕</button></li>';
    });
    html += '</ul><button id="btnOpenDay" class="btn accent small" type="button">🧱 Bu kuleyi aç</button>';
  }
  box.innerHTML = html;
}
function openDay(k) { viewKey = k; tower.set(dayList(k)); $('#result').hidden = true; showTab('kule'); renderAll(); window.scrollTo(0, 0); }

function renderSettings() {
  $('#setName').value = state.name || ''; $('#setSound').checked = state.sound !== false;
}

function showTab(id) {
  $$('.tab').forEach(function (t) { t.hidden = t.id !== 'tab-' + id; });
  $$('.tabbtn').forEach(function (b) { var on = b.dataset.tab === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  if (id === 'takvim') renderCalendar();
  if (id === 'kule' && tower) setTimeout(function () { tower.resize(); }, 0);
}

/* ---------- Paylaşım ---------- */
function shareText() {
  var list = dayList(viewKey), ct = countText(list);
  var who = viewKey === dkey() ? 'Bugün' : longDate(viewKey);
  return who + ' ' + (ct || 'henüz') + ' tuğla koydum 🧱 Senin kulen ne renk? ' + siteUrl();
}
function siteUrl() { return /^https?:/.test(location.href) ? location.href.split('#')[0].split('?')[0] : D.siteUrl; }
function makeImage() {
  var fontP = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('800 80px Sora'), document.fonts.load('700 40px Manrope')]).catch(function () {}) : Promise.resolve();
  return fontP.then(function () {
    var W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d'), list = dayList(viewKey), bricks = list.map(mk), acc = 0;
    bricks.forEach(function (b) { b.y = acc; acc += b.h; });
    var L = layout(W, H, acc, { k: 3.0, groundY: H - 470, top: 420 });
    drawScene(ctx, W, H, bricks, L, { time: 0, labels: true });
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#9fc4e8'; ctx.font = '700 34px Manrope, sans-serif';
    ctx.fillText((state.name ? state.name.toUpperCase() + ' · ' : '') + longDate(viewKey).toUpperCase(), W / 2, 150);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 108px Sora, sans-serif'; ctx.fillText('Görev Kulesi', W / 2, 270);
    ctx.fillStyle = '#cfe3f7'; ctx.font = '600 40px Manrope, sans-serif';
    var sec = 0; list.forEach(function (r) { sec += r.sec; });
    ctx.fillText(list.length + ' tuğla · ' + fmtDur(sec), W / 2, 340);
    // alt: renk sayıları
    var c = counts(list), items = D.colors.filter(function (x) { return c[x.id]; });
    var y0 = H - 360;
    ctx.font = '800 44px Sora, sans-serif';
    var widths = items.map(function (x) { return ctx.measureText(c[x.id] + ' ' + x.renk).width + 70; });
    var total = widths.reduce(function (a, b) { return a + b; }, 0), x = (W - total) / 2;
    items.forEach(function (it, i) {
      ctx.fillStyle = it.hex; ctx.beginPath(); ctx.arc(x + 20, y0 - 14, 20, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(c[it.id] + ' ' + it.renk, x + 52, y0);
      x += widths[i];
    });
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = '800 62px Sora, sans-serif';
    ctx.fillText('Senin kulen ne renk?', W / 2, H - 230);
    ctx.fillStyle = '#9fc4e8'; ctx.font = '700 34px Manrope, sans-serif';
    ctx.fillText('@1hergunproje · Görev Kulesi', W / 2, H - 150);
    return new Promise(function (res) { cv.toBlob(function (b) { res(b); }, 'image/png'); });
  });
}
function download(blob) {
  var url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = 'gorev-kulesi-' + viewKey + '.png'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  return url;
}
function doShare() {
  if (!dayList(viewKey).length) { toast('Önce bir tuğla ekle'); return; }
  var text = shareText();
  makeImage().then(function (blob) {
    var file = null;
    try { file = new File([blob], 'gorev-kulesi.png', { type: 'image/png' }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      return navigator.share({ files: [file], title: 'Görev Kulesi', text: text });
    }
    if (navigator.share) return navigator.share({ title: 'Görev Kulesi', text: text, url: siteUrl() });
    // yedek: panoya kopyala + WhatsApp
    var fb = $('#shareFallback');
    function copied(ok) {
      $('#waLink').href = 'https://wa.me/?text=' + encodeURIComponent(text);
      var dl = $('#dlLink'); if (dl.dataset.u) URL.revokeObjectURL(dl.dataset.u);
      dl.href = URL.createObjectURL(blob); dl.dataset.u = dl.href;
      fb.querySelector('p').textContent = ok ? 'Paylaşım metni panoya kopyalandı. Görseli indirip story\'ne ekleyebilirsin.' : 'Görseli indirip WhatsApp\'tan veya story\'den paylaşabilirsin.';
      fb.hidden = false; toast(ok ? 'Metin panoya kopyalandı' : 'Paylaşım seçenekleri hazır');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { copied(true); }, function () { copied(false); });
    copied(false);
  }).catch(function (e) { if (e && e.name !== 'AbortError') toast('Paylaşım açılamadı'); });
}
function doPng() {
  if (!dayList(viewKey).length) { toast('Önce bir tuğla ekle'); return; }
  makeImage().then(function (b) { download(b); toast('Görsel indirildi'); });
}

/* ---------- Olaylar ---------- */
$('#wGo').addEventListener('click', function () {
  audio();
  state.name = $('#wName').value.trim(); state.seen = true; save(); enterApp();
});
$('#wName').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#wGo').click(); });
$$('.tabbtn').forEach(function (b) { b.addEventListener('click', function () { showTab(b.dataset.tab); window.scrollTo(0, 0); }); });
$('#btnStart').addEventListener('click', startTask);
$('#taskName').addEventListener('keydown', function (e) { if (e.key === 'Enter') startTask(); });
$('#btnPause').addEventListener('click', pauseTask);
$('#btnFinish').addEventListener('click', finishTask);
$('#btnCancel').addEventListener('click', cancelTask);
$('#btnToday').addEventListener('click', function () { openDay(dkey()); });
$('#btnShare').addEventListener('click', doShare);
$('#btnPng').addEventListener('click', doPng);
$('#swatches').addEventListener('click', function (e) {
  var b = e.target.closest('.swatch'); if (!b) return; chosen = b.dataset.c;
  $$('.swatch').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
});
$('#recent').addEventListener('click', function (e) {
  var b = e.target.closest('.rchip'); if (!b) return;
  $('#taskName').value = b.dataset.t; chosen = b.dataset.c; renderComposer(); $('#taskName').focus();
});
$('#prevM').addEventListener('click', function () { calMonth.setMonth(calMonth.getMonth() - 1); renderCalendar(); });
$('#nextM').addEventListener('click', function () { calMonth.setMonth(calMonth.getMonth() + 1); renderCalendar(); });
$('#calGrid').addEventListener('click', function (e) {
  var b = e.target.closest('.cell[data-k]'); if (!b) return; selDay = b.dataset.k; renderCalendar();
});
var delId = null, delT = 0;
$('#dayDetail').addEventListener('click', function (e) {
  if (e.target.id === 'btnOpenDay') { openDay(selDay); return; }
  var x = e.target.closest('.x'); if (!x) return;
  if (delId !== x.dataset.id) { delId = x.dataset.id; x.textContent = 'Sil?'; x.classList.add('arm'); clearTimeout(delT); delT = setTimeout(function () { delId = null; renderDayDetail(); }, 2500); return; }
  state.days[selDay] = dayList(selDay).filter(function (r) { return r.id !== delId; });
  if (!state.days[selDay].length) delete state.days[selDay];
  delId = null; save();
  if (viewKey === selDay) tower.set(dayList(viewKey));
  renderAll(); toast('Tuğla silindi');
});
$('#setName').addEventListener('input', function (e) { state.name = e.target.value.trim(); save(); renderTop(); });
$('#setSound').addEventListener('change', function (e) { state.sound = e.target.checked; save(); if (state.sound) { audio(); thud(0.5); } });
var resetT = 0;
$('#btnReset').addEventListener('click', function () {
  var b = $('#btnReset');
  if (!resetT) { b.textContent = 'Emin misin? Tekrar dokun'; resetT = setTimeout(function () { resetT = 0; b.textContent = 'Tüm kuleleri sil'; }, 3500); return; }
  clearTimeout(resetT); resetT = 0; b.textContent = 'Tüm kuleleri sil';
  state.days = {}; save(); run = null; saveRun(); viewKey = dkey(); selDay = viewKey; tower.set([]); $('#result').hidden = true; renderAll(); toast('Tüm kuleler silindi');
});
document.addEventListener('visibilitychange', function () {
  if (!document.hidden && tower && viewKey !== dkey() && !$('#btnToday').hidden === false) { /* geçmiş görünümde kal */ }
  if (!document.hidden && run) updateTimer();
});

/* ---------- Başlangıç ---------- */
if (state.seen) enterApp();
else { startHero(); setTimeout(function () { var n = $('#wName'); if (n && !n.value) n.placeholder = 'Kulenin sahibi kim?'; }, 0); }
})();
