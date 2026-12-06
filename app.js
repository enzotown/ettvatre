/* Ett, två, tre – rött ljus!
 *
 * Håll fingret på skärmen och smyg framåt. När rösten säger "Rött ljus!" ska
 * allt stå stilla. Den som rör sig efter signalen studsar bara tillbaka ett
 * steg — inget går förlorat, målet är kvar. Lyssnandet är uppgiften.
 *
 * Rösten är färdiga mp3:or via ljud/rosten.js (aldrig webbläsarens talsyntes).
 * Testkrok: window.__rt
 */
(function () {
  'use strict';

  var c = document.getElementById('c');
  var ctx = c.getContext('2d');
  var W = 0, H = 0, DPR = 1, L = {};
  window.__errs = [];

  /* ---------- färger ---------- */
  var K = {
    himmel1: '#c9ecfb', himmel2: '#f0fae6', sol: '#ffe9a3', solK: '#ffd35e',
    moln: '#ffffff', kulle: '#a9da8b', kulle2: '#8ecb70',
    gras: '#8fd06e', grasM: '#74b856', grasL: '#a8de86',
    stig: '#efdcb2', stigK: '#d9bf90', stigL: '#f9edd4',
    hud: '#3f4348', hudMjuk: '#fbf7ee',
    guld: '#ffcf4a', guldK: '#dfa62a',
    rod: '#e0534d', gron: '#4fae94',
    hare: '#f8f4ec', hareK: '#e6dfd2', oroL: '#f2b8b3',
    igel: '#8a5a3b', igelM: '#6f452c', igelL: '#a8764f'
  };

  /* ---------- ljud (WebAudio, först vid första tryck) ---------- */
  var AC = null;
  function ac() {
    if (!AC) {
      var T = window.AudioContext || window.webkitAudioContext;
      if (!T) return null;
      try { AC = new T(); } catch (e) { return null; }
    }
    if (AC.state === 'suspended') AC.resume().catch(function () {});
    return AC;
  }
  function tone(frek, dur, vol, typ, glidTill) {
    var a = ac(); if (!a) return;
    try {
      var o = a.createOscillator(), g = a.createGain();
      o.type = typ || 'sine';
      o.frequency.setValueAtTime(frek, a.currentTime);
      if (glidTill) o.frequency.exponentialRampToValueAtTime(glidTill, a.currentTime + dur);
      g.gain.setValueAtTime(0.0001, a.currentTime);
      g.gain.exponentialRampToValueAtTime(vol, a.currentTime + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
      o.connect(g); g.connect(a.destination);
      o.start(); o.stop(a.currentTime + dur + 0.03);
    } catch (e) {}
  }
  function pling() { tone(1046, 0.12, 0.10, 'sine'); setTimeout(function () { tone(1568, 0.20, 0.085, 'sine'); }, 95); }
  function frysLjud() { tone(784, 0.09, 0.06, 'sine'); setTimeout(function () { tone(1046, 0.14, 0.05, 'sine'); }, 70); }
  function bomLjud() { tone(240, 0.28, 0.10, 'triangle', 150); }
  function stegLjud() { tone(130 + Math.random() * 40, 0.03, 0.030, 'square'); }
  function festLjud() {
    var n = [523, 659, 784, 1046, 1318];
    for (var i = 0; i < n.length; i++) {
      (function (f, d) { setTimeout(function () { tone(f, 0.22, 0.085, 'sine'); }, d); })(n[i], i * 115);
    }
  }

  /* ---------- röst ---------- */
  var texten = '', textTid = 99;
  function say(t) {
    texten = t; textTid = 0;
    if (window.__rost && window.__rost(t)) return true;
    return false;                      /* aldrig talsyntes */
  }
  function stoppRost() { if (window.__rostStopp) window.__rostStopp(); }

  /* ---------- spel ---------- */
  var STEG = 1 / 12, MAL = [0.28, 0.52, 0.76, 1.0];
  var G = {
    fas: 'intro', fasT: 0, p: 0.03, stjarnor: 0, tagna: [false, false, false, false],
    haller: false, rort: false, klocka: false, tid: 0, senastRord: -9,
    fart: 0.052, ter: [], hint: false, hintSagd: false,
    partiklar: [], kottVand: 0, festT: 0, kapA: 0, skak: 0
  };
  var igenRuta = null, startRuta = null;

  function sen(t, fn) { G.ter.push({ t: performance.now() / 1000 + t, fn: fn }); }
  function torka() {
    var n = performance.now() / 1000;
    for (var i = G.ter.length - 1; i >= 0; i--) {
      if (G.ter[i].t <= n) { var f = G.ter[i].fn; G.ter.splice(i, 1); try { f(); } catch (e) { window.__errs.push('timer: ' + e.message); } }
    }
  }

  function layout() {
    var land = W > H * 1.02;
    L.land = land;
    if (land) {
      L.a = { x: W * 0.11, y: H * 0.85 };
      L.b = { x: W * 0.50, y: H * 1.08 };
      L.e = { x: W * 0.87, y: H * 0.32 };
      L.kott = { x: W * 0.72, y: H * 0.76 };
      L.fs = Math.max(34, Math.min(H * 0.135, 68));
    } else {
      L.a = { x: W * 0.20, y: H * 0.90 };
      L.b = { x: W * 0.76, y: H * 0.66 };
      L.e = { x: W * 0.40, y: H * 0.22 };
      L.kott = { x: W * 0.74, y: H * 0.34 };
      L.fs = Math.max(30, Math.min(W * 0.17, 60));
    }
    L.ks = Math.min(W, H) * 0.26;
    L.stjR = Math.max(11, Math.min(W, H) * 0.028);
    L.mid = { x: W / 2, y: H * 0.52 };
    L.spel = { x: W / 2, y: H * 0.56, r: Math.max(46, Math.min(W, H) * 0.075) };
    L.hint = { x: W / 2, y: H - Math.max(72, H * 0.11) };
  }

  function storlek() {
    var w = window.innerWidth, h = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    var bw = Math.round(w * DPR), bh = Math.round(h * DPR);
    if (c.width !== bw || c.height !== bh) {
      c.width = bw; c.height = bh;
      c.style.width = w + 'px'; c.style.height = h + 'px';
    }
    if (w !== W || h !== H) { W = w; H = h; layout(); }
  }

  /* ---------- bana ---------- */
  function bp(t) {
    var u = 1 - t, A = L.a, B = L.b, E = L.e;
    return {
      x: u * u * A.x + 2 * u * t * B.x + t * t * E.x,
      y: u * u * A.y + 2 * u * t * B.y + t * t * E.y,
      dx: 2 * u * (B.x - A.x) + 2 * t * (E.x - B.x),
      dy: 2 * u * (B.y - A.y) + 2 * t * (E.y - B.y)
    };
  }
  function normal(p) {
    var l = Math.hypot(p.dx, p.dy) || 1;
    return { x: -p.dy / l, y: p.dx / l };
  }

  /* ---------- små ritverktyg ---------- */
  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function ell(x, y, rx, ry, f) { ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.2832); ctx.fill(); }
  function star(x, y, r, f, kant) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.46 : r;
      var px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = f; ctx.fill();
    if (kant) { ctx.lineWidth = Math.max(1.5, r * 0.16); ctx.strokeStyle = kant; ctx.stroke(); }
  }
  function txt(s, x, y, stor, f, just) {
    ctx.font = '800 ' + Math.round(stor) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = just || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = f;
    ctx.fillText(s, x, y);
    ctx.textAlign = 'start';
  }
  function kapell(s, x, y, stor, f) {
    ctx.font = '800 ' + Math.round(stor) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var b = ctx.measureText(s).width + stor * 1.1;
    ctx.fillStyle = 'rgba(255,252,244,.94)';
    rr(x - b / 2, y - stor * 1.05, b, stor * 2.1, stor * 0.9); ctx.fill();
    ctx.fillStyle = f || K.hud;
    ctx.fillText(s, x, y);
    ctx.textAlign = 'start';
  }
  /* stor rund "vidare"-knapp (canvas2d-varianten av templates/vidare-knapp.js) */
  function vidareKnapp(cx, cy, tid, typ, tint, r) {
    var k = 1 + 0.035 * Math.sin(tid * 6.2), R = r * k;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.10)';
    ctx.beginPath(); ctx.ellipse(cx, cy + R * 0.14, R * 2.08, R * 2.0, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx, cy, R * 2.2, 0, 6.3); ctx.fill();
    ctx.fillStyle = tint || '#63bda8';
    ctx.beginPath(); ctx.arc(cx, cy, R * 2.0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#fff';
    if (typ === 'play') {
      ctx.beginPath();
      ctx.moveTo(cx - R * 0.28, cy - R * 0.40);
      ctx.lineTo(cx - R * 0.28, cy + R * 0.40);
      ctx.lineTo(cx + R * 0.50, cy);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = R * 0.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.66, -2.9, 2.0); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(cx + R * 0.22, cy - R * 0.86);
      ctx.lineTo(cx + R * 1.0, cy - R * 0.6);
      ctx.lineTo(cx + R * 0.42, cy - R * 0.16);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    return { x: cx - R - 10, y: cy - R - 10, w: (R + 10) * 2, h: (R + 10) * 2 };
  }

  /* ---------- bakgrund ---------- */
  var flackar = null;
  function gorFlackar() {
    flackar = [];
    var n = 26;
    for (var i = 0; i < n; i++) {
      var x = ((i * 137.5) % 100) / 100, y = ((i * 61.7) % 100) / 100;
      flackar.push({ x: x, y: y, s: 0.5 + ((i * 7) % 10) / 10 });
    }
  }
  function bakgrund() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, K.himmel1); g.addColorStop(0.55, K.himmel2); g.addColorStop(1, K.gras);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    /* sol */
    var sx = W * 0.16, sy = H * 0.13, sr = Math.min(W, H) * 0.075;
    ctx.fillStyle = 'rgba(255,236,160,.35)';
    ctx.beginPath(); ctx.arc(sx, sy, sr * 1.9, 0, 6.3); ctx.fill();
    ell(sx, sy, sr, sr, K.sol);
    ell(sx - sr * 0.15, sy - sr * 0.15, sr * 0.62, sr * 0.62, K.solK);

    /* moln */
    moln(W * 0.62, H * 0.11, Math.min(W, H) * 0.055, 1);
    moln(W * 0.86, H * 0.20, Math.min(W, H) * 0.042, 0.85);

    /* kullar */
    ctx.fillStyle = K.kulle;
    ctx.beginPath();
    ctx.moveTo(-10, H * 0.52);
    ctx.quadraticCurveTo(W * 0.28, H * 0.30, W * 0.62, H * 0.50);
    ctx.quadraticCurveTo(W * 0.82, H * 0.60, W + 10, H * 0.46);
    ctx.lineTo(W + 10, H + 10); ctx.lineTo(-10, H + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = K.kulle2;
    ctx.beginPath();
    ctx.moveTo(-10, H * 0.62);
    ctx.quadraticCurveTo(W * 0.36, H * 0.44, W * 0.72, H * 0.64);
    ctx.quadraticCurveTo(W * 0.9, H * 0.72, W + 10, H * 0.60);
    ctx.lineTo(W + 10, H + 10); ctx.lineTo(-10, H + 10); ctx.closePath(); ctx.fill();

    /* grässtrån */
    if (!flackar) gorFlackar();
    for (var i = 0; i < flackar.length; i++) {
      var f = flackar[i], x = f.x * W, y = H * (0.56 + f.y * 0.44);
      ctx.strokeStyle = (i % 3 === 0) ? K.grasL : K.grasM;
      ctx.lineWidth = Math.max(2, f.s * 2.4);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 4 * f.s, y - 10 * f.s, x + 9 * f.s, y - 15 * f.s);
      ctx.stroke();
    }
  }
  function moln(x, y, r, al) {
    ctx.save(); ctx.globalAlpha = 0.85 * al;
    ell(x, y, r * 1.5, r * 0.82, K.moln);
    ell(x - r * 0.9, y + r * 0.16, r * 0.78, r * 0.58, K.moln);
    ell(x + r * 0.95, y + r * 0.20, r * 0.7, r * 0.5, K.moln);
    ctx.restore();
  }

  /* ---------- stigen ---------- */
  function stig() {
    var pts = [], i, p;
    for (i = 0; i <= 48; i++) { p = bp(i / 48); pts.push(p); }
    var w = Math.max(30, L.fs * 1.25);

    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = K.stigK; ctx.lineWidth = w + 8;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    ctx.strokeStyle = K.stig; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(3, w * 0.16);
    ctx.beginPath();
    for (i = 0; i < pts.length; i++) {
      var n = normal(pts[i]);
      var x = pts[i].x - n.x * w * 0.24, y = pts[i].y - n.y * w * 0.24;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    /* kritad startlinje */
    var s0 = bp(0.045), n0 = normal(s0);
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(4, w * 0.14);
    ctx.setLineDash([Math.max(6, w * 0.22), Math.max(6, w * 0.2)]);
    ctx.beginPath();
    ctx.moveTo(s0.x - n0.x * w * 0.62, s0.y - n0.y * w * 0.62);
    ctx.lineTo(s0.x + n0.x * w * 0.62, s0.y + n0.y * w * 0.62);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /* ---------- blomman (målet) ---------- */
  function blomma(x, y, s, tid) {
    var svaj = Math.sin(tid * 1.4) * 0.06;
    ctx.save(); ctx.translate(x, y); ctx.rotate(svaj);
    ctx.strokeStyle = '#5aa84a'; ctx.lineWidth = Math.max(5, s * 0.13); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-s * 0.10, -s * 0.5, 0, -s * 0.92); ctx.stroke();
    ell(-s * 0.30, -s * 0.42, s * 0.24, s * 0.11, '#6cbb55');
    ctx.save(); ctx.rotate(-0.5); ell(-s * 0.30, -s * 0.42, s * 0.24, s * 0.11, '#6cbb55'); ctx.restore();
    var cy = -s * 1.05;
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4 + Math.sin(tid * 1.1 + i) * 0.02;
      ell(Math.cos(a) * s * 0.30, cy + Math.sin(a) * s * 0.30, s * 0.24, s * 0.15, i % 2 ? '#ffd75e' : '#ffe89a');
    }
    ell(0, cy, s * 0.26, s * 0.26, '#c98a3c');
    ell(-s * 0.08, cy - s * 0.03, s * 0.045, s * 0.055, '#3f2a12');
    ell(s * 0.08, cy - s * 0.03, s * 0.045, s * 0.055, '#3f2a12');
    ctx.strokeStyle = '#3f2a12'; ctx.lineWidth = Math.max(2, s * 0.035); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, cy + s * 0.03, s * 0.09, 0.25, Math.PI - 0.25); ctx.stroke();
    ctx.restore();
  }

  /* ---------- Kotten ---------- */
  function arAnsikte(o) {
    return (o.t === 'e' && (Math.abs(o.cy - 71) < 7 || Math.abs(o.cy - 86) < 4)) ||
           (o.t === 'c' && o.f === '#fff' && o.cy > 55 && o.cy < 90) ||
           (o.t === 'p' && (o.f === '#e6bb85' || o.f === '#d9657a' || o.s === '#1c1408'));
  }
  function kotten(x, y, w, bak, spegel) {
    if (!window.KOTTEN) return;
    ctx.save();
    ctx.translate(x, y);
    if (spegel !== undefined && Math.abs(spegel) > 0.02) ctx.scale(spegel, 1);
    if (bak) {
      var ops = KOTTEN.ops, orig = ops.slice(), i;
      ops.length = 0;
      for (i = 0; i < orig.length; i++) if (!arAnsikte(orig[i])) ops.push(orig[i]);
      KOTTEN.drawAtFeet(ctx, 0, 0, w);
      ops.length = 0;
      for (i = 0; i < orig.length; i++) ops.push(orig[i]);
    } else {
      KOTTEN.drawAtFeet(ctx, 0, 0, w);
    }
    ctx.restore();
  }

  /* ---------- vännerna ---------- */
  function hare(x, y, s, steg, stilla, vand) {
    ctx.save();
    ctx.fillStyle = 'rgba(60,80,40,.16)';
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.03, s * 0.36, s * 0.10, 0, 0, 6.3); ctx.fill();
    ctx.translate(x, y - Math.abs(Math.sin(steg * 3)) * s * 0.10 * (stilla ? 0 : 1));
    ctx.rotate(vand * 0.16);
    /* bakben + framben */
    ell(-s * 0.18, -s * 0.12, s * 0.15, s * 0.10, K.hareK);
    ell(s * 0.16, -s * 0.12, s * 0.14, s * 0.09, K.hareK);
    /* kropp */
    ell(0, -s * 0.44, s * 0.34, s * 0.38, K.hare);
    ell(-s * 0.24, -s * 0.34, s * 0.13, s * 0.13, K.hare);       /* svans */
    /* huvud */
    var hx = s * 0.13, hy = -s * 0.86;
    /* öron */
    ctx.save(); ctx.translate(hx, hy);
    ctx.rotate(-0.22); rr(-s * 0.07, -s * 0.52, s * 0.14, s * 0.52, s * 0.07); ctx.fillStyle = K.hare; ctx.fill();
    rr(-s * 0.028, -s * 0.46, s * 0.055, s * 0.40, s * 0.03); ctx.fillStyle = K.oroL; ctx.fill();
    ctx.rotate(0.40); rr(-s * 0.07, -s * 0.50, s * 0.14, s * 0.50, s * 0.07); ctx.fillStyle = K.hare; ctx.fill();
    rr(-s * 0.028, -s * 0.44, s * 0.055, s * 0.38, s * 0.03); ctx.fillStyle = K.oroL; ctx.fill();
    ctx.restore();
    ell(hx, hy, s * 0.24, s * 0.22, K.hare);
    ell(hx + s * 0.09, hy - s * 0.02, s * 0.038, s * 0.048, '#3a2f26');
    ell(hx + s * 0.10, hy - s * 0.05, s * 0.014, s * 0.017, '#fff');
    ell(hx + s * 0.20, hy + s * 0.07, s * 0.035, s * 0.028, K.oroL);
    ctx.restore();
  }
  function igelkott(x, y, s, steg, stilla, vand) {
    ctx.save();
    ctx.fillStyle = 'rgba(60,80,40,.16)';
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.03, s * 0.34, s * 0.09, 0, 0, 6.3); ctx.fill();
    ctx.translate(x, y - Math.abs(Math.sin(steg * 3 + 1.2)) * s * 0.06 * (stilla ? 0 : 1));
    ctx.rotate(vand * 0.14);
    ell(0, -s * 0.34, s * 0.32, s * 0.28, K.igel);
    /* taggar */
    ctx.fillStyle = K.igelM;
    for (var i = 0; i < 7; i++) {
      var a = -Math.PI * 0.92 + i * (Math.PI * 0.84 / 6);
      var bx = Math.cos(a) * s * 0.28, by = -s * 0.34 + Math.sin(a) * s * 0.24;
      ctx.beginPath();
      ctx.moveTo(bx - s * 0.05, by + s * 0.05);
      ctx.lineTo(bx + Math.cos(a) * s * 0.16, by + Math.sin(a) * s * 0.16);
      ctx.lineTo(bx + s * 0.05, by + s * 0.05);
      ctx.closePath(); ctx.fill();
    }
    ell(0, -s * 0.26, s * 0.20, s * 0.14, K.igelL);
    ell(-s * 0.12, -s * 0.08, s * 0.10, s * 0.07, K.igelM);
    ell(s * 0.12, -s * 0.08, s * 0.10, s * 0.07, K.igelM);
    /* nos */
    var nx = s * 0.26, ny = -s * 0.38;
    ell(nx, ny, s * 0.16, s * 0.13, K.igelL);
    ell(nx + s * 0.12, ny + s * 0.02, s * 0.045, s * 0.04, '#3a2a1c');
    ell(nx + s * 0.03, ny - s * 0.04, s * 0.035, s * 0.042, '#3a2a1c');
    ctx.restore();
  }
  function stillaGnist(x, y, s, tid) {
    for (var i = 0; i < 3; i++) {
      var a = tid * 1.6 + i * 2.1;
      var px = x + Math.cos(a) * s * 0.42, py = y - s * 0.55 + Math.sin(a * 1.3) * s * 0.12;
      ctx.save(); ctx.globalAlpha = 0.55 + 0.35 * Math.sin(a * 2);
      star(px, py, s * 0.075, '#fffbe8');
      ctx.restore();
    }
  }

  /* ---------- HUD ---------- */
  function hud(tid) {
    var r = L.stjR, gap = r * 2.5, y = r + 16;
    for (var i = 0; i < 4; i++) {
      var x = W - 16 - r - (3 - i) * gap;
      if (G.tagna[i]) star(x, y, r, K.guld, K.guldK);
      else star(x, y, r, 'rgba(255,255,255,.45)', 'rgba(63,67,72,.22)');
    }
  }

  /* ---------- partiklar ---------- */
  function gnistor(x, y, n, farg) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.28, v = 40 + Math.random() * 130;
      G.partiklar.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
        liv: 0.7 + Math.random() * 0.6, max: 1.3, r: 2 + Math.random() * 3, f: farg || K.guld, typ: 'stjarna' });
    }
  }
  function konfetti() {
    var f = ['#ffcf4a', '#e0534d', '#4fae94', '#6fa8e8', '#f2a0c0', '#a8de86'];
    for (var i = 0; i < 90; i++) {
      G.partiklar.push({ x: Math.random() * W, y: -20 - Math.random() * H * 0.5,
        vx: (Math.random() - 0.5) * 70, vy: 70 + Math.random() * 130,
        liv: 4.2 + Math.random() * 2.5, max: 6.7, r: 3 + Math.random() * 5,
        f: f[(Math.random() * f.length) | 0], typ: 'konfetti', rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 8 });
    }
  }
  function partiklarFysik(dt) {
    for (var i = G.partiklar.length - 1; i >= 0; i--) {
      var p = G.partiklar[i];
      p.liv -= dt;
      p.vy += (p.typ === 'konfetti' ? 210 : 60) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.typ === 'konfetti') p.rot += p.vr * dt;
      if (p.liv <= 0 || p.y > H + 40) G.partiklar.splice(i, 1);
    }
  }
  function partiklarRita() {
    for (var i = G.partiklar.length - 1; i >= 0; i--) {
      var p = G.partiklar[i];
      if (p.liv <= 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.liv / 0.5);
      if (p.typ === 'stjarna') star(p.x, p.y, p.r, p.f);
      else {
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.f; ctx.fillRect(-p.r, -p.r * 0.55, p.r * 2, p.r * 1.1);
      }
      ctx.restore();
    }
  }

  /* ---------- spelhändelser ---------- */
  function borja() {
    if (G.fas !== 'intro') return;
    G.fas = 'go'; G.fasT = 0;
    say('Hej! Vi leker ett, två, tre, rött ljus!');
    /* förklaringen får tiden för sig: ramsan väntar tills hälsningen är klar */
    G.klocka = true;
    sen(3.8, function () { G.klocka = false; if (G.fas === 'go' && G.haller) klocka(); });
  }

  function klocka() {
    if (G.klocka || G.fas !== 'go') return;
    G.klocka = true;
    G.pVidRop = G.p;                                  /* rundans startläge */
    var n = 2 + ((Math.random() * 3) | 0);           /* 2–4 ord */
    var ord = ['ett', 'två', 'tre'];
    var t = 0.6;
    for (var i = 0; i < n; i++) {
      (function (v, tt) {
        sen(tt, function () { if (G.fas === 'go' && G.klocka) say(v); });
      })(ord[i], t);
      t += 0.72 + Math.random() * 0.55;
      if (Math.random() < 0.22) t += 0.55;            /* en paus — lite svårare */
    }
    sen(t, function () {
      if (G.fas !== 'go') { G.klocka = false; return; }
      ropRott();
    });
  }

  function ropRott() {
    G.fas = 'signal'; G.fasT = 0; G.klocka = false;
    say('Rött ljus!');
    tone(660, 0.10, 0.06, 'sine');
  }

  function fryst() {
    G.fas = 'fryst'; G.fasT = 0;
    if (G.rort) { say(Math.random() < 0.5 ? 'Bra fryst!' : 'Stilla som en staty!'); frysLjud(); stjarnaKoll(); }
    G.rort = false;
    sen(1.0, function () { if (G.fas === 'fryst') { G.fas = 'go'; G.fasT = 0; say('Grönt ljus!'); } });
  }

  function fangad() {
    G.fas = 'fangad'; G.fasT = 0; G.skak = 0.45;
    /* tillbaka till där man stod när det blev rött – minus ett steg.
       Den som smyger vidare efter signalen vinner alltså ingenting. */
    G.p = Math.max(0.03, Math.min(G.p, G.pVidRop == null ? G.p : G.pVidRop) - STEG);
    bomLjud();
    say('Oj! Jag såg dig röra på dig!');
    G.rort = false;
    sen(1.5, function () { if (G.fas === 'fangad') { G.fas = 'go'; G.fasT = 0; say('Grönt ljus!'); } });
  }

  function fest() {
    if (G.fas === 'fest') return;
    G.fas = 'fest'; G.fasT = 0; G.festT = 0;
    G.p = 1;
    G.stjarnor = 4; G.tagna = [true, true, true, true];
    say('Du kom fram till blomman!');
    sen(2.0, function () { say('Vad du är duktig!'); });
    festLjud();
    konfetti();
    for (var i = 0; i < 3; i++) (function (d) { setTimeout(function () { festLjud(); }, 900 + d); })(i * 1100);
  }

  function omstart() {
    G.p = 0.03; G.stjarnor = 0; G.tagna = [false, false, false, false];
    G.fas = 'go'; G.fasT = 0; G.klocka = false; G.rort = false;
    G.partiklar.length = 0; G.skak = 0;
    say('En gång till?');
    sen(1.7, function () { if (G.fas === 'go') say('Grönt ljus!'); });
  }

  function stjarnaKoll() {
    /* stjärna bara för en fryst som barnet klarade – den som bara håller
       fingret nere blir tagen varje gång och får ingen stjärna */
    if (G.stjarnor < 4) {
      G.tagna[G.stjarnor] = true;
      G.stjarnor++;
      var p = bp(G.p);
      gnistor(p.x, p.y, 12);
      pling();
    }
  }

  /* ---------- inmatning ---------- */
  function tryck(x, y) {
    ac();
    if (G.fas === 'intro') { borja(); G.haller = true; G.rort = false; return; }
    if (G.fas === 'fest') {
      if (igenRuta && x >= igenRuta.x && x <= igenRuta.x + igenRuta.w &&
          y >= igenRuta.y && y <= igenRuta.y + igenRuta.h) omstart();
      return;
    }
    G.haller = true;
    G.hint = false;
    G.senastRord = G.tid;
    if (G.fas === 'go') klocka();
  }
  function slapp() { G.haller = false; G.senastRord = G.tid; }

  window.addEventListener('pointerdown', function (e) { tryck(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener('pointerup', slapp);
  window.addEventListener('pointercancel', slapp);
  window.addEventListener('blur', slapp);
  window.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---------- uppdatering ---------- */
  function uppdatera(dt) {
    G.tid += dt;
    if (G.skak > 0) G.skak = Math.max(0, G.skak - dt);
    if (textTid < 90) textTid += dt;
    torka();

    if (G.fas === 'go' && G.haller) {
      /* barnet går bara medan ramsan pågår – efter en fångst väntar man på nästa ramsa */
      if (!G.klocka) klocka();
      if (G.klocka) {
        G.p += G.fart * dt;
        G.rort = true;
        G.senastRord = G.tid;
        if (G.tid - (G.senasteSteg || 0) > 0.22) { G.senasteSteg = G.tid; stegLjud(); }
        if (G.p > 1) { G.p = 1; if (G.fas !== 'fest') fest(); }
      }
    }
    if (G.fas === 'signal') {
      G.fasT += dt;
      G.kottVand = Math.min(1, G.fasT / 0.55);
      if (G.fasT >= 1.0) { if (G.haller) fangad(); else fryst(); }
    } else if (G.fas === 'fryst' || G.fas === 'fangad') {
      G.fasT += dt;
      G.kottVand = 1;
    } else if (G.fas === 'go') {
      G.kottVand = Math.max(0, G.kottVand - dt * 3.5);
      /* hjälp om barnet inte rör sig */
      if (!G.haller && G.tid - G.senastRord > 4.2) {
        if (!G.hint) { G.hint = true; if (!G.hintSagd) { G.hintSagd = true; say('Håll fingret på skärmen, så går vi!'); } }
      } else G.hint = false;
    }
    if (G.fas === 'fest') G.festT += dt;
    partiklarFysik(dt);
  }

  /* ---------- rita ---------- */
  function rita() {
    var tid = G.tid;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (G.skak > 0) {
      var a = G.skak * 14;
      ctx.translate(Math.sin(tid * 60) * a, Math.cos(tid * 47) * a * 0.6);
    }

    bakgrund();
    stig();
    blomma(L.e.x, L.e.y, L.fs * 1.25, tid);

    /* vännerna på stigen */
    var ph = bp(Math.max(0.015, G.p - 0.045));
    var ph2 = bp(G.p);
    var nh = normal(ph), nh2 = normal(ph2);
    var stilla = G.fas === 'signal' || G.fas === 'fryst' || G.fas === 'fangad';
    var steg = tid * 9;

    igelkott(ph.x - nh.x * L.fs * 0.62, ph.y - nh.y * L.fs * 0.62, L.fs * 0.92, steg, stilla, -1);
    hare(ph2.x + nh2.x * L.fs * 0.58, ph2.y + nh2.y * L.fs * 0.58, L.fs, steg, stilla, 1);
    if (stilla && G.fas !== 'fangad') {
      stillaGnist(ph.x, ph.y, L.fs, tid);
      stillaGnist(ph2.x, ph2.y, L.fs, tid);
    }

    /* Kotten vid blomman */
    var kv = G.kottVand;
    var bak = kv > 0.5;
    var sx = 1 - 2 * kv;
    if (Math.abs(sx) < 0.04) sx = 0.04;
    ctx.fillStyle = 'rgba(60,80,40,.16)';
    ctx.beginPath(); ctx.ellipse(L.kott.x, L.kott.y + 3, L.ks * 0.30, L.ks * 0.075, 0, 0, 6.3); ctx.fill();
    kotten(L.kott.x, L.kott.y, L.ks, bak, sx);
    if (G.fas === 'fest') {
      kotten(L.kott.x + L.ks * 0.95, L.kott.y + 2, L.ks * 0.85, false, undefined);
    }

    hud(tid);
    partiklarRita();

    /* festknapp */
    if (G.fas === 'fest') {
      igenRuta = vidareKnapp(W / 2, H * 0.70, tid, 'again', K.gron, Math.max(40, Math.min(W, H) * 0.062));
      kapell('Lek igen!', W / 2, H * 0.70 + Math.max(40, Math.min(W, H) * 0.062) * 2.9, Math.min(W, H) * 0.045, K.hud);
    }

    /* startknapp */
    if (G.fas === 'intro') {
      ctx.fillStyle = 'rgba(255,252,244,.72)';
      rr(W * 0.06, H * 0.30, W * 0.88, H * 0.30, 26); ctx.fill();
      txt('Ett, två, tre –', W / 2, H * 0.375, Math.min(W * 0.085, H * 0.055), '#5a4a35');
      txt('rött ljus!', W / 2, H * 0.375 + Math.min(W * 0.10, H * 0.065), Math.min(W * 0.095, H * 0.062), K.rod);
      startRuta = vidareKnapp(L.spel.x, L.spel.y + H * 0.06, tid, 'play', K.gron, L.spel.r);
      kapell('Tryck för att leka', W / 2, L.spel.y + H * 0.06 + L.spel.r * 3.1, Math.min(W, H) * 0.042, K.hud);
    }

    /* hjälpande ring */
    if (G.hint && (G.fas === 'go' || G.fas === 'intro')) {
      var pul = 1 + 0.09 * Math.sin(tid * 5);
      ctx.save();
      ctx.strokeStyle = 'rgba(79,174,148,' + (0.5 + 0.25 * Math.sin(tid * 5)) + ')';
      ctx.lineWidth = Math.max(4, Math.min(W, H) * 0.012);
      ctx.beginPath(); ctx.arc(L.hint.x, L.hint.y, Math.min(W, H) * 0.075 * pul, 0, 6.3); ctx.stroke();
      ctx.fillStyle = 'rgba(79,174,148,.28)';
      ctx.beginPath(); ctx.arc(L.hint.x, L.hint.y, Math.min(W, H) * 0.075 * pul, 0, 6.3); ctx.fill();
      /* finger */
      ctx.fillStyle = '#fffdf7';
      rr(L.hint.x - 9, L.hint.y - 22, 18, 34, 9); ctx.fill();
      ctx.fillStyle = '#f2e7d6';
      rr(L.hint.x - 9, L.hint.y - 22, 18, 12, 8); ctx.fill();
      ctx.restore();
    }

    /* pratbubbla */
    if (texten && textTid < 4.6) {
      var al = textTid > 3.6 ? Math.max(0, 1 - (textTid - 3.6)) : 1;
      ctx.save(); ctx.globalAlpha = al;
      var st = Math.max(14, Math.min(W * 0.045, H * 0.038, 26));
      kapell(texten, W / 2, Math.max(46, H * 0.085), st, K.hud);
      ctx.restore();
    }
  }
  /* ---------- loop ---------- */
  var forra = 0;
  function loop(ms) {
    var dt = forra ? Math.min(0.1, (ms - forra) / 1000) : 0.016;
    forra = ms;
    try {
      storlek();
      uppdatera(dt);
      rita();
    } catch (e) {
      window.__errs.push((e && e.message) || String(e));
      if (window.__errs.length > 12) window.__errs.shift();
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- testkrok ---------- */
  window.__rt = {
    state: function () {
      return { fas: G.fas, p: +G.p.toFixed(3), stjarnor: G.stjarnor, haller: G.haller,
        klocka: G.klocka, hint: G.hint, tid: +G.tid.toFixed(1), text: texten, kv: +G.kottVand.toFixed(2),
        ter: G.ter.length, fel: window.__errs.slice(-3) };
    },
    press: function () { tryck(W / 2, H * 0.5); },
    pressAt: function (x, y) { tryck(x, y); },
    release: function () { slapp(); },
    snabb: function (x) { G.fart = 0.135 * (x || 1); },
    auto: function () {
      var f = G.fas;
      if (f === 'intro') this.press();
      else if (f === 'go' && !G.haller) this.press();
      else if (f === 'signal' && G.haller) this.release();
      else if (f === 'fest') return 'fest';
      return G.fas;
    },
    layout: function () { return { W: W, H: H, L: L, igen: igenRuta }; }
  };
})();
