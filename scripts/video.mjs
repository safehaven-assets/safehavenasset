// Video animasi (infografis 3D) untuk channel @safehaven.assets.
// Digambar frame demi frame dengan @napi-rs/canvas (mesin 3D kecil: batang emas & koin berputar,
// grafik batang 3D, partikel kilau), lalu di-encode ke MP4 H.264 tanpa suara dengan ffmpeg.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const W = 720, H = 900, FPS = 30;
const C = { bg: '#0d0c09', mar: '#5a0a0a', gold: '#d8b04c', cream: '#f3d98b', txt: '#f2ede2', mut: '#a39a86', dim: '#6b6455', grn: '#5fbf7a', red: '#e46b5d', card: 'rgba(31,28,21,.92)' };
let CV, LOGO, FONT = 'sans-serif';

/* ---------- util ---------- */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const prog = (t, s, d) => clamp((t - s) / d);
const eOut = p => 1 - Math.pow(1 - p, 3);
const eBack = p => { const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
const rpS = n => 'Rp ' + Math.round(n || 0).toLocaleString('id-ID');
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function ffmpegPath() {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  if (spawnSync('ffmpeg', ['-version']).status === 0) return 'ffmpeg';
  try { const p = path.resolve('node_modules/ffmpeg-static/ffmpeg'); if (fs.existsSync(p)) return p; } catch { }
  return null;
}
function T(x, t, X, Y, sz, col, al = 'left', w = '', a = 1) {
  if (a <= 0) return; x.save(); x.globalAlpha *= a; x.font = `${w} ${sz}px ${FONT}`; x.fillStyle = col; x.textAlign = al; x.fillText(t, X, Y); x.restore();
}
function wrap(x, t, maxW, sz, w = '') {
  x.font = `${w} ${sz}px ${FONT}`; const out = []; let line = '';
  for (const kata of String(t).split(/\s+/)) { const c = line ? line + ' ' + kata : kata; if (x.measureText(c).width > maxW && line) { out.push(line); line = kata; } else line = c; }
  if (line) out.push(line); return out;
}
function rrect(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function kartu(x, X, Y, w, h, a = 1, garis = 'rgba(216,176,76,.35)') { if (a <= 0) return; x.save(); x.globalAlpha *= a; rrect(x, X, Y, w, h, 18); x.fillStyle = C.card; x.fill(); x.strokeStyle = garis; x.lineWidth = 2; x.stroke(); x.restore(); }

/* ---------- latar ---------- */
function latar(x, t, mode = 'malam') {
  const g = x.createLinearGradient(0, 0, 0, H);
  if (mode === 'pagi') { g.addColorStop(0, '#120d08'); g.addColorStop(0.55, '#3a1d0c'); g.addColorStop(1, '#7a3a10'); }
  else { g.addColorStop(0, '#0d0c09'); g.addColorStop(0.6, '#1a0c08'); g.addColorStop(1, '#3d0909'); }
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (mode === 'pagi') {                                   // matahari terbit
    const sy = 560 - eOut(prog(t, 0, 2.5)) * 170, r = x.createRadialGradient(360, sy, 10, 360, sy, 330);
    r.addColorStop(0, 'rgba(255,214,120,.85)'); r.addColorStop(0.25, 'rgba(255,170,70,.35)'); r.addColorStop(1, 'rgba(255,140,40,0)');
    x.fillStyle = r; x.fillRect(0, 0, W, H);
  }
  const v = x.createRadialGradient(360, 330, 120, 360, 330, 560); v.addColorStop(0, 'rgba(216,176,76,.10)'); v.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = v; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 38; i++) {                            // debu emas melayang
    const px = rnd(i) * W, py = (rnd(i + 99) * H - t * (12 + rnd(i + 7) * 28)) % H, yy = py < 0 ? py + H : py, s = 1 + rnd(i + 3) * 2.4;
    x.fillStyle = `rgba(243,217,139,${0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2 + i))})`; x.beginPath(); x.arc(px, yy, s, 0, 7); x.fill();
  }
}
function kilau(x, X, Y, t, n = 7, R = 150) {
  for (let i = 0; i < n; i++) {
    const a = rnd(i + 40) * 6.28 + t * 0.4, rr = R * (0.55 + 0.45 * rnd(i + 50)), s = (0.5 + 0.5 * Math.sin(t * 3 + i * 1.7)) * (6 + 6 * rnd(i));
    const px = X + Math.cos(a) * rr, py = Y + Math.sin(a) * rr * 0.6;
    x.save(); x.translate(px, py); x.fillStyle = 'rgba(255,240,200,.9)';
    x.beginPath(); x.moveTo(0, -s); x.lineTo(s * 0.22, 0); x.lineTo(0, s); x.lineTo(-s * 0.22, 0); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(-s, 0); x.lineTo(0, s * 0.22); x.lineTo(s, 0); x.lineTo(0, -s * 0.22); x.closePath(); x.fill(); x.restore();
  }
}
function logo(x, X, Y, sz, a = 1) {
  if (!LOGO || a <= 0) return; x.save(); x.globalAlpha *= a; x.beginPath(); x.arc(X, Y, sz / 2 + 3, 0, 7); x.fillStyle = C.gold; x.fill();
  x.beginPath(); x.arc(X, Y, sz / 2, 0, 7); x.clip(); x.drawImage(LOGO, X - sz / 2, Y - sz / 2, sz, sz); x.restore();
}
function pita(x, d, a = 1) {
  if (a <= 0) return; x.save(); x.globalAlpha *= a;
  const g = x.createLinearGradient(0, H - 64, W, H); g.addColorStop(0, '#b8902f'); g.addColorStop(0.5, '#f3d98b'); g.addColorStop(1, '#b8902f');
  x.fillStyle = g; x.fillRect(0, H - 64, W, 64);
  T(x, (d.nama || '') + (d.wa ? '  ·  WA ' + d.wa : ''), W / 2, H - 22, 26, '#14120d', 'center', 'bold'); x.restore();
}

/* ---------- mesin 3D mini ---------- */
const rotY = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
const rotX = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const LUZ = nrm([-0.45, 0.75, -0.6]), CAM = 7;
function gambar3D(x, mesh, { X, Y, s, ry = 0, rx = 0.35, warna = [228, 178, 62], garis = 'rgba(90,60,10,.55)', glow = 0 }) {
  const V = mesh.v.map(p => rotX(rotY(p, ry), rx)), pr = p => { const f = CAM / (p[2] + CAM); return [X + p[0] * s * f, Y - p[1] * s * f]; };
  const ctr = V.reduce((a, p) => [a[0] + p[0] / V.length, a[1] + p[1] / V.length, a[2] + p[2] / V.length], [0, 0, 0]);
  const F = mesh.f.map(f => {
    const P = f.map(i => V[i]), c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length, a[2] + p[2] / P.length], [0, 0, 0]);
    let n = nrm(crs(sub(P[1], P[0]), sub(P[2], P[0]))); if (dot(n, sub(c, ctr)) < 0) n = n.map(v => -v);
    return { f, c, n, vis: dot(n, sub(c, [0, 0, -CAM])) < 0 };
  }).filter(o => o.vis).sort((a, b) => b.c[2] - a.c[2]);
  if (glow) { x.save(); x.shadowColor = 'rgba(243,217,139,.8)'; x.shadowBlur = glow; }
  for (const o of F) {
    const dif = Math.max(0, dot(o.n, LUZ)), h = nrm([LUZ[0], LUZ[1], LUZ[2] - 1]), sp = Math.pow(Math.max(0, dot(o.n, h)), 24) * 0.7, k = 0.32 + 0.68 * dif;
    const col = warna.map(v => Math.min(255, Math.round(v * k + 255 * sp)));
    x.beginPath(); o.f.forEach((i, j) => { const [px, py] = pr(V[i]); j ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath();
    x.fillStyle = `rgb(${col})`; x.fill(); x.strokeStyle = garis; x.lineWidth = 1.5; x.stroke();
  }
  if (glow) x.restore();
  return { pr, V, F };
}
const INGOT = (() => { const b = [[-1.25, -0.27, -0.62], [1.25, -0.27, -0.62], [1.25, -0.27, 0.62], [-1.25, -0.27, 0.62]], t = [[-1, 0.27, -0.44], [1, 0.27, -0.44], [1, 0.27, 0.44], [-1, 0.27, 0.44]];
  return { v: [...b, ...t], f: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] }; })();
const KOIN = (() => { const N = 44, v = [], f = [[], []];
  for (let i = 0; i < N; i++) { const a = i / N * 6.2832; v.push([Math.cos(a), Math.sin(a), -0.11], [Math.cos(a), Math.sin(a), 0.11]); f[0].push(i * 2); f[1].push(i * 2 + 1); }
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; f.push([i * 2, j * 2, j * 2 + 1, i * 2 + 1]); }
  return { v, f }; })();
const KOTAK = (x0, x1, y0, y1, z0, z1) => ({ v: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], f: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] });

function batangEmas(x, X, Y, s, t, masuk = 1) {
  const sc = s * eBack(clamp(masuk)), bob = Math.sin(t * 2) * 6;
  x.save(); const sh = x.createRadialGradient(X, Y + s * 0.62, 5, X, Y + s * 0.62, s * 1.4); sh.addColorStop(0, 'rgba(0,0,0,.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = sh; x.scale(1, 0.25); x.fillRect(X - s * 1.6, (Y + s * 0.62) * 4 - s * 1.4, s * 3.2, s * 2.8); x.restore();
  if (sc > 1) { const r = gambar3D(x, INGOT, { X, Y: Y + bob, s: sc, ry: t * 0.9, rx: 0.42 });
    const top = INGOT.f[1].map(i => r.pr(r.V[i])), vis = r.F.some(o => o.f === INGOT.f[1]);
    if (vis) { const cx = top.reduce((a, p) => a + p[0] / 4, 0), cy = top.reduce((a, p) => a + p[1] / 4, 0);
      x.save(); x.globalAlpha = 0.55; T(x, '999,9', cx, cy + sc * 0.07, Math.max(10, sc * 0.2), '#7a5410', 'center', 'bold'); x.restore(); } }
}
function koinEmas(x, X, Y, s, t, masuk = 1) {
  const sc = s * eBack(clamp(masuk)); if (sc <= 1) return;
  const r = gambar3D(x, KOIN, { X, Y: Y + Math.sin(t * 2) * 6, s: sc, ry: t * 1.6, rx: 0.12, warna: [232, 184, 70], garis: 'rgba(120,80,15,.25)' });
  const depan = r.F.find(o => o.f === KOIN.f[0] || o.f === KOIN.f[1]);
  if (depan) { const z = depan.f === KOIN.f[0] ? -0.111 : 0.111;
    x.save(); x.strokeStyle = 'rgba(122,84,16,.6)'; x.lineWidth = 3; x.beginPath();
    for (let i = 0; i <= 44; i++) { const a = i / 44 * 6.2832, p = rotX(rotY([Math.cos(a) * 0.78, Math.sin(a) * 0.78, z], t * 1.6), 0.12), [px, py] = r.pr(p); i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.stroke(); const c = r.pr(rotX(rotY([0, 0, z], t * 1.6), 0.12)), lebar = Math.abs(Math.cos(t * 1.6));
    x.translate(c[0], c[1]); x.scale(Math.max(0.05, lebar), 1); T(x, 'Au', 0, sc * 0.18, sc * 0.5, 'rgba(122,84,16,.75)', 'center', 'bold'); x.restore(); }
}
function batang3D(x, nilai, { X0, X1, Ybase, Hmax, t0, t, warna, sorot = -1, label = [], teks = [] }) {   // grafik batang 3D
  const n = nilai.length, mn = Math.min(...nilai), mx = Math.max(...nilai), rg = mx - mn || 1, lebar = (X1 - X0) / n;
  for (let i = 0; i < n; i++) {
    const p = eOut(prog(t, t0 + i * 0.07, 0.6)), hh = (0.25 + 0.75 * (nilai[i] - mn) / rg) * Hmax * p;
    if (hh < 1) continue;
    const cx = X0 + lebar * (i + 0.5), w = lebar * 0.36, d = w * 0.6, top = Ybase - hh, on = i === sorot;
    const base = on ? [243, 217, 139] : warna || [200, 150, 50];
    const f = (pts, k) => { x.beginPath(); pts.forEach(([a, b], j) => j ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = `rgb(${base.map(v => Math.round(v * k))})`; x.fill(); };
    if (on) { x.save(); x.shadowColor = 'rgba(243,217,139,.9)'; x.shadowBlur = 25; }
    f([[cx - w, Ybase], [cx + w, Ybase], [cx + w, top], [cx - w, top]], 0.85);
    f([[cx + w, Ybase], [cx + w + d, Ybase - d * 0.6], [cx + w + d, top - d * 0.6], [cx + w, top]], 0.55);
    f([[cx - w, top], [cx + w, top], [cx + w + d, top - d * 0.6], [cx - w + d, top - d * 0.6]], 1.08);
    if (on) x.restore();
    if (label[i]) T(x, label[i], cx + d / 2, Ybase + 24, 16, C.mut, 'center', '', p);
    if (teks[i]) T(x, teks[i], cx + d / 2, top - d * 0.6 - 10, 15, on ? C.cream : C.txt, 'center', 'bold', prog(t, t0 + i * 0.07 + 0.5, 0.3));
  }
}
function konfeti(x, t, mulai, n = 70) {
  const p = t - mulai; if (p < 0) return;
  for (let i = 0; i < n; i++) {
    const a = rnd(i) * 6.28, v = 260 + rnd(i + 3) * 420, px = 360 + Math.cos(a) * v * p, py = 380 + Math.sin(a) * v * p * 0.7 + 420 * p * p;
    if (py > H) continue; x.save(); x.translate(px, py); x.rotate(p * 6 + i); x.globalAlpha = clamp(1.6 - p * 0.5);
    x.fillStyle = [C.gold, C.cream, C.grn, '#fff', '#e8a33d'][i % 5]; x.fillRect(-5, -3, 10, 6); x.restore();
  }
}
function angka(x, dari, ke, t, s, d, bulat = 1000) { const p = eOut(prog(t, s, d)); return p >= 1 ? ke : Math.round((dari + (ke - dari) * p) / bulat) * bulat; }
function judul(x, t, a, b, y = 78) {
  const p = eOut(prog(t, 0.15, 0.6)); let sz = 40; x.font = `bold ${sz}px ${FONT}`; while (x.measureText(a).width > 540 && sz > 24) { sz--; x.font = `bold ${sz}px ${FONT}`; }
  T(x, a, W / 2, y + (1 - p) * 30, sz, C.cream, 'center', 'bold', p); if (b) T(x, b, W / 2, y + 38 + (1 - p) * 30, 22, C.mut, 'center', '', p);
}
function grafikGaris(x, seri, X0, X1, Y0, Y1, p, t) {
  if (seri.length < 2) return; const mn = Math.min(...seri), mx = Math.max(...seri), rg = mx - mn || 1;
  const P = seri.map((v, i) => [X0 + i / (seri.length - 1) * (X1 - X0), Y1 - (v - mn) / rg * (Y1 - Y0)]), k = Math.max(1, Math.floor(p * (P.length - 1) + 1));
  const part = P.slice(0, k + 1); const frac = p * (P.length - 1) - (k - 1);
  if (k < P.length) part[part.length - 1] = [P[k - 1][0] + (P[k][0] - P[k - 1][0]) * clamp(frac), P[k - 1][1] + (P[k][1] - P[k - 1][1]) * clamp(frac)];
  const g = x.createLinearGradient(0, Y0, 0, Y1); g.addColorStop(0, 'rgba(216,176,76,.35)'); g.addColorStop(1, 'rgba(216,176,76,0)');
  x.beginPath(); part.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.lineTo(part.at(-1)[0], Y1); x.lineTo(X0, Y1); x.closePath(); x.fillStyle = g; x.fill();
  x.beginPath(); part.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.strokeStyle = C.gold; x.lineWidth = 4; x.stroke();
  const [ex, ey] = part.at(-1), pul = 8 + 5 * Math.sin(t * 6);
  x.beginPath(); x.arc(ex, ey, pul + 6, 0, 7); x.fillStyle = 'rgba(243,217,139,.25)'; x.fill(); x.beginPath(); x.arc(ex, ey, 7, 0, 7); x.fillStyle = C.cream; x.fill();
}
function panah(x, X, Y, naik, t, a = 1) {
  if (a <= 0) return; const b = Math.sin(t * 5) * 5 * (naik ? -1 : 1); x.save(); x.globalAlpha *= a; x.translate(X, Y + b); x.fillStyle = naik ? C.grn : C.red;
  x.beginPath(); if (naik) { x.moveTo(0, -16); x.lineTo(14, 4); x.lineTo(-14, 4); } else { x.moveTo(0, 16); x.lineTo(14, -4); x.lineTo(-14, -4); } x.closePath(); x.fill(); x.restore();
}

/* ---------- template ---------- */
const TPL = {
  antam(x, t, d) {
    latar(x, t); kilau(x, 360, 250, t, 8, 170); batangEmas(x, 360, 250, 115, t, prog(t, 0, 0.9));
    judul(x, t, 'HARGA EMAS ANTAM', d.tgl + ' · ' + d.jam + ' WIB');
    const kartuH = (X, lab, now, prev, s) => {
      const a = eOut(prog(t, s, 0.5)); kartu(x, X, 420 + (1 - a) * 40, 300, 150, a);
      T(x, lab, X + 22, 460 + (1 - a) * 40, 22, C.mut, 'left', '', a);
      T(x, rpS(angka(x, prev || now * 0.98, now, t, s + 0.2, 1.4)), X + 22, 510 + (1 - a) * 40, 36, C.txt, 'left', 'bold', a);
      if (prev) { const ch = now - prev, on = prog(t, s + 1.5, 0.4); panah(x, X + 36, 543, ch >= 0, t, ch ? on : 0);
        T(x, (ch ? (ch > 0 ? '+' : '-') + rpS(Math.abs(ch)).slice(3) : 'tetap'), X + 58, 551, 24, ch > 0 ? C.grn : ch < 0 ? C.red : C.mut, 'left', 'bold', on); }
    };
    kartuH(45, 'Harga beli / gram', d.beli, d.prevBeli, 1.0); kartuH(375, 'Buyback / gram', d.bb, d.prevBb, 1.25);
    const sa = prog(t, 2.8, 0.5); T(x, `Selisih beli–buyback ${rpS(d.beli - d.bb)} (${((d.beli - d.bb) / d.beli * 100).toFixed(1).replace('.', ',')}%)`, W / 2, 612, 21, C.mut, 'center', '', sa);
    if (d.seri?.length > 2) { const ca = prog(t, 3.2, 0.4); kartu(x, 45, 635, 630, 175, ca);
      T(x, `Tren harga beli ${d.seri.length} hari terakhir`, 70, 668, 20, C.mut, 'left', '', ca); if (ca > 0) grafikGaris(x, d.seri, 75, 645, 685, 790, eOut(prog(t, 3.5, 2.2)), t); }
    pita(x, d, prog(t, 0.3, 0.6)); logo(x, 662, 50, 64, prog(t, 0.1, 0.5));
  },
  pagi(x, t, d) {
    latar(x, t, 'pagi'); kilau(x, 360, 250, t, 6, 160); koinEmas(x, 360, 255, 120, t, prog(t, 0, 0.9));
    judul(x, t, 'KABAR PAGI EMAS', d.tgl);
    const a = eOut(prog(t, 1.0, 0.5)); kartu(x, 45, 420 + (1 - a) * 40, 630, 170, a);
    T(x, 'XAUUSD (per troy ounce)', 70, 460, 22, C.mut, 'left', '', a);
    T(x, '$' + angka(x, d.xau * 0.99, d.xau, t, 1.2, 1.4, 0.01).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 70, 515, 46, C.txt, 'left', 'bold', a);
    if (d.dx !== null && d.dx !== undefined) { const on = prog(t, 2.6, 0.4); panah(x, 88, 556, d.dx >= 0, t, on); T(x, `${(Math.abs(d.dx) * 100).toFixed(2).replace('.', ',')}% dari kemarin`, 110, 564, 24, d.dx >= 0 ? C.grn : C.red, 'left', 'bold', on); }
    T(x, 'Kurs ' + rpS(d.kurs), 650, 564, 24, C.cream, 'right', 'bold', prog(t, 2.6, 0.4));
    if (d.pBeli) { const b = eOut(prog(t, 3.0, 0.5)); kartu(x, 45, 610 + (1 - b) * 40, 630, 165, b, d.pBeli >= d.ref ? 'rgba(95,191,122,.6)' : 'rgba(228,107,93,.6)');
      T(x, 'Perkiraan harga beli Antam pagi ini', 70, 650, 22, C.mut, 'left', '', b);
      T(x, '± ' + rpS(angka(x, d.ref, d.pBeli, t, 3.3, 1.3)), 70, 705, 44, C.cream, 'left', 'bold', b);
      const ch = d.pBeli - d.ref; T(x, (Math.abs(ch) < 1000 ? 'cenderung tetap' : (ch > 0 ? 'cenderung naik ' : 'cenderung turun ') + rpS(Math.abs(ch))) + ' dari ' + rpS(d.ref), 70, 748, 22, ch > 0 ? C.grn : ch < 0 ? C.red : C.mut, 'left', 'bold', prog(t, 4.4, 0.4)); }
    T(x, 'Harga resmi Antam segera kami posting', W / 2, 808, 22, C.txt, 'center', '', prog(t, 5, 0.5));
    pita(x, d, prog(t, 0.3, 0.6)); logo(x, 662, 50, 64, prog(t, 0.1, 0.5));
  },
  edukasi(x, t, d) {
    latar(x, t); kilau(x, 360, 200, t, 6, 130); batangEmas(x, 360, 200, 78, t, prog(t, 0, 0.9));
    const p = eOut(prog(t, 0.15, 0.6)); T(x, 'EDUKASI EMAS #' + d.no, W / 2, 70 + (1 - p) * 20, 30, C.gold, 'center', 'bold', p);
    const J = wrap(x, d.judul, 610, 36, 'bold'), B = wrap(x, d.isi, 600, 27);
    const a = eOut(prog(t, 0.9, 0.5)), hK = 60 + J.length * 46 + B.length * 40 + 30; kartu(x, 40, 330, 640, Math.min(hK, 470), a);
    J.forEach((l, i) => T(x, l, 70, 385 + i * 46, 36, C.cream, 'left', 'bold', prog(t, 1.0 + i * 0.2, 0.4)));
    const y0 = 385 + J.length * 46 + 20; B.forEach((l, i) => T(x, l, 70, y0 + i * 40, 27, C.txt, 'left', '', prog(t, 1.8 + i * 0.28, 0.4)));
    T(x, '#TipsEmas  ·  Info edukasi, bukan saran investasi', W / 2, 818, 18, C.mut, 'center', '', prog(t, 2.5, 0.5));
    pita(x, d, prog(t, 0.3, 0.6)); logo(x, 662, 50, 64, prog(t, 0.1, 0.5));
  },
  rekor(x, t, d) {
    latar(x, t); const n = d.seri.length;
    batang3D(x, d.seri, { X0: 60, X1: 640, Ybase: 640, Hmax: 300, t0: 0.4, t, sorot: n - 1, warna: [160, 120, 45] });
    if (t > 2.3) konfeti(x, t, 2.3);
    const p = eBack(prog(t, 2.2, 0.6)); x.save(); x.translate(W / 2, 150); x.scale(Math.max(0.01, p), Math.max(0.01, p));
    T(x, d.tinggi ? 'REKOR BARU!' : 'TERMURAH!', 0, 0, 64, d.tinggi ? C.cream : C.grn, 'center', 'bold'); x.restore();
    T(x, `${d.tinggi ? 'Tertinggi' : 'Terendah'} dalam ${d.hari} hari terakhir`, W / 2, 200, 26, C.txt, 'center', '', prog(t, 2.6, 0.5));
    const a = eOut(prog(t, 3.0, 0.5)); kartu(x, 110, 680, 500, 130, a);
    T(x, 'Harga beli Antam', W / 2, 718, 22, C.mut, 'center', '', a); T(x, rpS(d.beli) + ' /gr', W / 2, 770, 44, C.cream, 'center', 'bold', a);
    T(x, 'Sebelumnya ' + rpS(d.sebelum), W / 2, 800, 18, C.mut, 'center', '', a);
    pita(x, d, prog(t, 0.3, 0.6)); logo(x, 662, 50, 64, prog(t, 0.1, 0.5));
  },
  andai(x, t, d) {
    latar(x, t); judul(x, t, 'ANDAI DULU BELI 10 GRAM', 'dijual hari ini dengan harga buyback');
    d.baris.forEach((r, i) => {
      const s = 0.8 + i * 1.2, a = eOut(prog(t, s, 0.5)), Y = 175 + i * 205; kartu(x, 40, Y + (1 - a) * 30, 640, 185, a);
      T(x, r.label, 66, Y + 40, 26, C.cream, 'left', 'bold', a); T(x, r.tgl, 654, Y + 40, 20, C.mut, 'right', '', a);
      const mx = Math.max(r.beli, r.bb), bar = (v, yy, col, lab) => { const w = 380 * (v / mx) * eOut(prog(t, s + 0.3, 0.9));
        x.save(); x.globalAlpha *= a; x.fillStyle = col; rrect(x, 200, yy, Math.max(4, w), 26, 6); x.fill(); x.restore(); T(x, lab, 66, yy + 20, 20, C.mut, 'left', '', a); T(x, rpS(v), 196 + Math.max(4, w), yy + 20, 18, C.txt, 'right', 'bold', prog(t, s + 1.1, 0.3)); };
      bar(r.beli, Y + 60, '#b8902f', 'Beli dulu'); bar(r.bb, Y + 98, '#8a7a55', 'Buyback kini');
      const ok = r.sel >= 0; T(x, (ok ? 'Untung ' : 'Selisih ') + (ok ? '+' : '-') + rpS(Math.abs(r.sel)), 66, Y + 160, 26, ok ? C.grn : C.red, 'left', 'bold', prog(t, s + 1.0, 0.4));
    });
    T(x, 'Emas cocok untuk tabungan jangka panjang', W / 2, 820, 20, C.mut, 'center', '', prog(t, 4.6, 0.5));
    pita(x, d, prog(t, 0.3, 0.6)); logo(x, 662, 50, 64, prog(t, 0.1, 0.5));
  },
  rekap(x, t, d) {
    latar(x, t); judul(x, t, 'REKAP MINGGUAN', d.periode);
    const a = eOut(prog(t, 0.6, 0.5)); kartu(x, 45, 160 + (1 - a) * 30, 630, 170, a);
    T(x, 'Harga beli Antam seminggu', 70, 200, 22, C.mut, 'left', '', a);
    const v = angka(x, 0, d.d, t, 0.9, 1.6); T(x, (d.d >= 0 ? '+' : '-') + rpS(Math.abs(v)) + ' /gr', 70, 262, 52, d.d > 0 ? C.grn : d.d < 0 ? C.red : C.mut, 'left', 'bold', a);
    T(x, rpS(d.awal) + '  →  ' + rpS(d.akhir), 70, 305, 22, C.txt, 'left', '', a);
    batang3D(x, d.seri, { X0: 60, X1: 640, Ybase: 690, Hmax: 260, t0: 1.6, t, sorot: d.seri.length - 1, label: d.label, teks: d.seri.map(v => Math.round(v / 1000).toLocaleString('id-ID') + 'rb') });
    if (d.xau) T(x, `XAUUSD seminggu ${d.xau >= 0 ? '+' : '-'}${(Math.abs(d.xau) * 100).toFixed(2).replace('.', ',')}%`, W / 2, 770, 24, d.xau >= 0 ? C.grn : C.red, 'center', 'bold', prog(t, 3.8, 0.4));
    if (d.ak) T(x, `Prediksi arah tepat ${d.ak}`, W / 2, 806, 20, C.mut, 'center', '', prog(t, 4.2, 0.4));
    pita(x, d, prog(t, 0.3, 0.6)); logo(x, 662, 50, 64, prog(t, 0.1, 0.5));
  },
  toko(x, t, d) {
    latar(x, t); kilau(x, 360, 165, t, 6, 120); batangEmas(x, 360, 165, 70, t, prog(t, 0, 0.8));
    const p = eOut(prog(t, 0.2, 0.6)); T(x, 'HARGA TOKO HARI INI', W / 2, 60 + (1 - p) * 20, 30, C.cream, 'center', 'bold', p);
    T(x, (d.tgl ? d.tgl + ' · ' : '') + 'Emas ' + (d.merek || '') + ' · per keping', W / 2, 262, 21, C.gold, 'center', 'bold', prog(t, 0.6, 0.5));
    const R = d.rows.slice(0, 9), J = d.kolom !== 'b', B = d.kolom !== 'j', rh = Math.min(58, Math.floor(430 / Math.max(R.length, 1))), y0 = 300;
    T(x, 'Berat', 70, y0, 18, C.mut, 'left', '', prog(t, 0.8, 0.4)); if (J) T(x, 'Harga jual', B ? 470 : 650, y0, 18, C.mut, 'right', '', prog(t, 0.8, 0.4)); if (B) T(x, 'Buyback', 650, y0, 18, C.mut, 'right', '', prog(t, 0.8, 0.4));
    R.forEach((r, i) => { const a = eOut(prog(t, 1.0 + i * 0.22, 0.45)), y = y0 + 14 + i * rh, dx = (1 - a) * 80;
      x.save(); x.globalAlpha = a; rrect(x, 45 + dx, y, 630, rh - 8, 12); x.fillStyle = i % 2 ? 'rgba(216,176,76,.07)' : 'rgba(216,176,76,.16)'; x.fill(); x.restore();
      const ty = y + rh / 2 + 4; T(x, (r.g >= 1000 ? r.g / 1000 + ' kg' : String(r.g).replace('.', ',') + ' gr'), 70 + dx, ty, 26, C.txt, 'left', 'bold', a);
      if (J) T(x, r.j ? rpS(r.j) : '–', (B ? 470 : 650) + dx, ty, 25, C.cream, 'right', 'bold', a); if (B) T(x, r.b ? rpS(r.b) : '–', 650 + dx, ty, 22, J ? C.txt : C.cream, 'right', J ? '' : 'bold', a); });
    const yc = y0 + 14 + R.length * rh + 30; if (d.catatan) T(x, d.catatan.slice(0, 48), W / 2, yc, 22, C.cream, 'center', 'bold', prog(t, 1.2 + R.length * 0.22, 0.5));
    T(x, 'Pesan sekarang via WhatsApp', W / 2, 808, 24, C.txt, 'center', 'bold', prog(t, 2 + R.length * 0.22, 0.5) * (0.75 + 0.25 * Math.sin(t * 4)));
    pita(x, d, prog(t, 0.3, 0.6)); logo(x, 662, 50, 64, prog(t, 0.1, 0.5));
  },
  testi(x, t, d) {
    latar(x, t); kilau(x, 360, 170, t, 6, 120); koinEmas(x, 360, 175, 72, t, prog(t, 0, 0.8));
    T(x, 'KATA PELANGGAN KAMI', W / 2, 62, 28, C.cream, 'center', 'bold', eOut(prog(t, 0.2, 0.6)));
    const a = eOut(prog(t, 0.7, 0.5)), L = wrap(x, '"' + d.isi + '"', 560, 30), hK = 150 + L.length * 44; kartu(x, 40, 290, 640, hK, a);
    T(x, '\u201C', 70, 380, 120, 'rgba(216,176,76,.25)', 'left', 'bold', a);
    for (let i = 0; i < 5; i++) { const sp = eBack(prog(t, 1.0 + i * 0.15, 0.4)); x.save(); x.translate(260 + i * 50, 340); x.scale(Math.max(0.01, sp), Math.max(0.01, sp));
      T(x, i < (d.bintang || 5) ? '\u2605' : '\u2606', 0, 14, 40, C.gold, 'center', 'bold'); x.restore(); }
    L.forEach((l, i) => T(x, l, 80, 410 + i * 44, 30, C.txt, 'left', '', prog(t, 1.8 + i * 0.3, 0.4)));
    const ya = 410 + L.length * 44 + 20; T(x, '— ' + d.pengirim + (d.kota ? ', ' + d.kota : ''), 640, ya, 24, C.cream, 'right', 'bold', prog(t, 2 + L.length * 0.3, 0.5));
    T(x, 'Terima kasih atas kepercayaannya', W / 2, 808, 22, C.mut, 'center', '', prog(t, 2.6 + L.length * 0.3, 0.5));
    pita(x, d, prog(t, 0.3, 0.6)); logo(x, 662, 50, 64, prog(t, 0.1, 0.5));
  },
  agenda(x, t, d) {
    latar(x, t); const cx = 360, cy = 300, R = 150;
    x.save(); x.lineWidth = 14; x.strokeStyle = 'rgba(216,176,76,.15)'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
    const pr = eOut(prog(t, 0.3, 2.2)) * (d.frac ?? 0.75); x.strokeStyle = C.gold; x.lineCap = 'round'; x.shadowColor = 'rgba(243,217,139,.7)'; x.shadowBlur = 18;
    x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + pr * 6.283); x.stroke(); x.restore();
    for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283 + t * 0.3, r1 = R + 22, r2 = R + (i % 5 ? 28 : 36); x.strokeStyle = `rgba(243,217,139,${i % 5 ? 0.25 : 0.6})`; x.lineWidth = 2;
      x.beginPath(); x.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); x.stroke(); }
    koinEmas(x, cx, cy, 78, t, prog(t, 0, 0.8));
    const pp = eBack(prog(t, 0.8, 0.6)), puls = 1 + 0.04 * Math.sin(t * 6); x.save(); x.translate(W / 2, 535); x.scale(Math.max(0.01, pp * puls), Math.max(0.01, pp * puls));
    T(x, d.sisa, 0, 0, 58, C.cream, 'center', 'bold'); x.restore();
    const L = wrap(x, d.acara, 600, 32, 'bold'); L.forEach((l, i) => T(x, l, W / 2, 600 + i * 40, 32, C.txt, 'center', 'bold', prog(t, 1.4 + i * 0.2, 0.5)));
    const yb = 600 + L.length * 40; T(x, d.waktu, W / 2, yb + 10, 26, C.gold, 'center', 'bold', prog(t, 1.9, 0.5));
    wrap(x, d.ket || '', 600, 21).slice(0, 3).forEach((l, i) => T(x, l, W / 2, yb + 56 + i * 30, 21, C.mut, 'center', '', prog(t, 2.4 + i * 0.2, 0.5)));
    T(x, 'AGENDA EKONOMI', W / 2, 62, 28, C.cream, 'center', 'bold', eOut(prog(t, 0.2, 0.6)));
    pita(x, d, prog(t, 0.3, 0.6)); logo(x, 662, 50, 64, prog(t, 0.1, 0.5));
  },
};
const DURASI = { antam: 8, pagi: 7.5, edukasi: 9, rekor: 6.5, andai: 7.5, rekap: 7.5, toko: 8, testi: 9, agenda: 7.5 };

/* ---------- musik latar buatan sendiri (sintesis, bebas royalti) ---------- */
const PROG = [[[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], [[48, 52, 55], [55, 59, 62], [57, 60, 64], [53, 57, 60]], [[50, 53, 57], [55, 59, 62], [48, 52, 55], [57, 60, 64]]];
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function musik(dur, seed) {
  const SR = 44100, n = Math.floor(dur * SR), L = new Float32Array(n), Rr = new Float32Array(n), prg = PROG[seed % PROG.length], cl = dur / prg.length;
  prg.forEach((ch, ci) => {                                   // pad akor lembut
    const s0 = Math.floor(ci * cl * SR), s1 = Math.min(n, Math.floor((ci + 1) * cl * SR + 0.8 * SR));
    const notes = [ch[0] - 12, ...ch];
    for (let i = s0; i < s1; i++) {
      const tt = (i - s0) / SR, env = Math.min(1, tt / 0.5) * Math.min(1, Math.max(0, (s1 - i) / SR / 0.8));
      let l = 0, r = 0;
      for (const m of notes) { const f = hz(m), ph = 2 * Math.PI * f * i / SR; const v = Math.sin(ph) + 0.25 * Math.sin(2 * ph) + 0.08 * Math.sin(3 * ph);
        l += v * (1 + 0.15 * Math.sin(2 * Math.PI * 0.21 * i / SR)); r += Math.sin(2 * Math.PI * f * 1.003 * i / SR) + 0.25 * Math.sin(4 * Math.PI * f * 1.003 * i / SR); }
      L[i] += l * env * 0.045; Rr[i] += r * env * 0.045;
    }
  });
  const step = 60 / 96 / 2;                                    // arpeggio lonceng (tempo 96, seperdelapan)
  for (let k = 0; k * step < dur - 0.4; k++) {
    const t0 = k * step, ch = prg[Math.min(prg.length - 1, Math.floor(t0 / cl))], m = ch[[0, 1, 2, 1, 2, 0, 2, 1][k % 8]] + 12 + (k % 16 >= 8 && k % 4 === 3 ? 12 : 0);
    const f = hz(m), s0 = Math.floor(t0 * SR), len = Math.floor(1.4 * SR), pan = 0.5 + 0.35 * Math.sin(k * 0.9), amp = 0.075 * (k % 2 ? 0.7 : 1);
    for (let j = 0; j < len && s0 + j < n; j++) { const tt = j / SR, e = Math.exp(-tt * 3.2) * Math.min(1, tt / 0.004), v = (Math.sin(2 * Math.PI * f * tt) + 0.3 * Math.sin(2 * Math.PI * f * 2.01 * tt) * Math.exp(-tt * 6)) * e * amp;
      L[s0 + j] += v * (1 - pan) * 1.4; Rr[s0 + j] += v * pan * 1.4; }
  }
  for (const [t0, m] of [[0.12, 84], [0.24, 88], [0.36, 91]]) {   // denting pembuka
    const f = hz(m), s0 = Math.floor(t0 * SR);
    for (let j = 0; j < 2.0 * SR && s0 + j < n; j++) { const tt = j / SR, v = Math.sin(2 * Math.PI * f * tt) * Math.exp(-tt * 2.5) * 0.06; L[s0 + j] += v; Rr[s0 + j] += v; }
  }
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { const g = Math.min(1, i / SR / 0.3) * Math.min(1, (n - i) / SR / 0.8);
    buf.writeInt16LE(Math.round(Math.tanh(L[i] * g) * 32000), 44 + i * 4); buf.writeInt16LE(Math.round(Math.tanh(Rr[i] * g) * 32000), 46 + i * 4); }
  return buf;
}

export async function buatVideo(jenis, data, ctx) {
  CV = ctx.CV; LOGO = ctx.LOGO; FONT = ctx.FONT || FONT;
  const ff = ffmpegPath(); if (!CV || !ff || !TPL[jenis]) { console.log('Video dilewati:', !ff ? 'ffmpeg tidak ada' : jenis); return null; }
  const dur = jenis === 'edukasi' ? Math.min(11, 7 + String(data.isi || '').length / 60) : jenis === 'toko' ? 6 + Math.min(9, data.rows?.length || 0) * 0.35 : jenis === 'testi' ? Math.min(12, 7 + String(data.isi || '').length / 50) : DURASI[jenis], n = Math.round(dur * FPS);
  const out = path.join(os.tmpdir(), `vid-${jenis}-${process.pid}.mp4`), c = CV.createCanvas(W, H), x = c.getContext('2d');
  const pakaiMusik = ctx.musik !== false, wav = path.join(os.tmpdir(), `aud-${jenis}-${process.pid}.wav`);
  if (pakaiMusik) fs.writeFileSync(wav, musik(dur, [...jenis].reduce((a, ch) => a + ch.charCodeAt(0), 0) + new Date().getUTCDate()));
  const p = spawn(ff, ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    ...(pakaiMusik ? ['-i', wav, '-c:a', 'aac', '-b:a', '96k', '-shortest'] : []),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'ignore', 'pipe'] });
  let err = ''; p.stderr.on('data', b => err += b);
  const selesai = new Promise(r => p.on('close', r));
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    const t = i / FPS; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
    TPL[jenis](x, t, data);
    const akhir = clamp((dur - t) / 0.35); if (akhir < 1) { x.fillStyle = `rgba(13,12,9,${1 - akhir})`; x.fillRect(0, 0, W, H); }   // fade out
    const buf = Buffer.from(x.getImageData(0, 0, W, H).data.buffer);
    if (!p.stdin.write(buf)) await new Promise(r => p.stdin.once('drain', r));
  }
  p.stdin.end(); const code = await selesai;
  if (code !== 0 || !fs.existsSync(out)) { console.log('ffmpeg gagal:', err.slice(0, 300)); return null; }
  const b = fs.readFileSync(out); fs.unlinkSync(out); if (pakaiMusik) { try { fs.unlinkSync(wav); } catch { } b.musik = true; }
  console.log(`Video ${jenis}: ${n} frame, ${Math.round(b.length / 1024)} KB, ${((Date.now() - t0) / 1000).toFixed(1)} dtk`);
  return b;
}

/* =====================================================================
   VIDEO EDUKASI 3D (format Reels 9:16, 720×1280, 1–10 menit)
   Panggung 3D: lantai mengilap + pantulan, cahaya sorot, bokeh, maskot 3D "Si Emas",
   ilustrasi 3D per adegan, judul beranimasi, subtitle, musik + suara narator (opsional)
   ===================================================================== */
const RW = 720, RH = 1280, RFPS = 24, KUNING = '#ffd34d', LANTAI = 905, EMAS = [236, 182, 58];
const TEMA = [
  { l: ['#07061a', '#24124a', '#5a2a78'], c: [255, 196, 120], f: '#120a22' },
  { l: ['#040d1f', '#0d2c55', '#1c6396'], c: [140, 205, 255], f: '#06111f' },
  { l: ['#140505', '#43100e', '#8a3a1a'], c: [255, 170, 90], f: '#1a0807' },
  { l: ['#03110c', '#0b3426', '#1b6a4a'], c: [150, 255, 200], f: '#05140e' },
  { l: ['#0d0d10', '#2b2418', '#6b5426'], c: [255, 220, 140], f: '#100d08' },
];
const rotZ = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; };
const rgb = (c, k = 1, a = 1) => `rgba(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')},${a})`;
const LATAR = new Map();
function lapisLatar(i) {
  const k = i % TEMA.length; if (LATAR.has(k)) return LATAR.get(k);
  const M = TEMA[k], c = CV.createCanvas(RW, RH), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, LANTAI); g.addColorStop(0, M.l[0]); g.addColorStop(0.6, M.l[1]); g.addColorStop(1, M.l[2]); x.fillStyle = g; x.fillRect(0, 0, RW, LANTAI);
  const b = CV.createCanvas(RW, RH), y = b.getContext('2d');                          // kota jauh (buram)
  for (let j = 0; j < 14; j++) { const bw = 50 + rnd(j + k * 31) * 70, bx = j * 55 - 30, bh = 150 + rnd(j * 3 + k) * 380, by = LANTAI - bh;
    y.fillStyle = 'rgba(0,0,0,.35)'; y.fillRect(bx, by, bw, bh); y.fillStyle = rgb(M.c, 1, .35);
    for (let r = by + 14; r < LANTAI - 10; r += 24) for (let q = bx + 7; q < bx + bw - 9; q += 15) if (rnd(r * 7 + q + j) > 0.6) y.fillRect(q, r, 7, 10); }
  x.filter = 'blur(4px)'; x.drawImage(b, 0, 0); x.filter = 'none';
  y.clearRect(0, 0, RW, RH);                                                         // bokeh
  for (let j = 0; j < 46; j++) { const r = 8 + rnd(j + 7) * 34; y.fillStyle = rgb(M.c, 0.8 + rnd(j) * 0.4, 0.10 + rnd(j + 2) * 0.22); y.beginPath(); y.arc(rnd(j * 5) * RW, rnd(j * 9) * LANTAI * 0.95, r, 0, 7); y.fill(); }
  x.filter = 'blur(10px)'; x.drawImage(b, 0, 0); x.filter = 'none';
  const fl = x.createLinearGradient(0, LANTAI, 0, RH); fl.addColorStop(0, rgb(M.c, 0.25, 1)); fl.addColorStop(0.04, M.f); fl.addColorStop(1, '#000'); x.fillStyle = fl; x.fillRect(0, LANTAI, RW, RH - LANTAI);
  const h = x.createRadialGradient(RW / 2, LANTAI, 10, RW / 2, LANTAI, 420); h.addColorStop(0, rgb(M.c, 1, .35)); h.addColorStop(1, rgb(M.c, 1, 0)); x.fillStyle = h; x.fillRect(0, LANTAI - 420, RW, 840);
  LATAR.set(k, c); return c;
}
function latar3D(x, t, i) {
  const M = TEMA[i % TEMA.length], z = 1.05 + 0.02 * Math.sin(t * 0.3);
  x.drawImage(lapisLatar(i), RW / 2 - RW * z / 2 + Math.sin(t * 0.25) * 10, RH / 2 - RH * z / 2, RW * z, RH * z);
  x.save(); x.globalCompositeOperation = 'lighter';                                  // cahaya sorot
  for (let k = 0; k < 4; k++) { const sx = RW * (0.2 + k * 0.2) + Math.sin(t * 0.4 + k) * 40, g = x.createLinearGradient(0, 0, 0, LANTAI);
    g.addColorStop(0, rgb(M.c, 1, 0.10)); g.addColorStop(1, rgb(M.c, 1, 0)); x.fillStyle = g; x.beginPath(); x.moveTo(sx - 20, -10); x.lineTo(sx + 20, -10); x.lineTo(sx + 160 + k * 20, LANTAI); x.lineTo(sx - 120 - k * 20, LANTAI); x.closePath(); x.fill(); }
  x.restore();
}
function gridLantai(x, t, i) {
  const M = TEMA[i % TEMA.length], vx = RW / 2; x.save(); x.strokeStyle = rgb(M.c, 1, 0.10); x.lineWidth = 1.2;
  for (let k = -12; k <= 12; k++) { x.beginPath(); x.moveTo(vx + k * 26, LANTAI); x.lineTo(vx + k * 230, RH); x.stroke(); }
  for (let k = 0; k < 10; k++) { const u = ((k + (t * 0.35) % 1) / 10) ** 2, y = LANTAI + u * (RH - LANTAI); x.globalAlpha = 0.4 + u; x.beginPath(); x.moveTo(0, y); x.lineTo(RW, y); x.stroke(); }
  x.restore();
}
function bayang(x, X, w, a = 0.55) { x.save(); x.translate(X, LANTAI); x.scale(1, 0.18); const g = x.createRadialGradient(0, 0, 2, 0, 0, w); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, w, 0, 7); x.fill(); x.restore(); }
function bola(x, X, Y, r, c, a = 1) {
  x.save(); x.globalAlpha *= a; const g = x.createRadialGradient(X - r * 0.35, Y - r * 0.4, r * 0.05, X, Y, r); g.addColorStop(0, rgb(c, 1.5)); g.addColorStop(0.45, rgb(c, 1)); g.addColorStop(1, rgb(c, 0.35));
  x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); x.restore();
}
// render mesh dengan bayangan halus + kilap logam
function r3d(x, mesh, { X, Y, s, ry = 0, rx = 0.3, rz = 0, warna = EMAS, logam = 1, alpha = 1 }) {
  const V = mesh.v.map(p => rotX(rotY(rotZ(p, rz), ry), rx)), pr = p => { const f = CAM / (p[2] + CAM); return [X + p[0] * s * f, Y - p[1] * s * f]; };
  const ctr = V.reduce((a, p) => [a[0] + p[0] / V.length, a[1] + p[1] / V.length, a[2] + p[2] / V.length], [0, 0, 0]);
  const F = mesh.f.map(f => { const P = f.map(i => V[i]), c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length, a[2] + p[2] / P.length], [0, 0, 0]);
    let n = nrm(crs(sub(P[1], P[0]), sub(P[2], P[0]))); if (dot(n, sub(c, ctr)) < 0) n = n.map(v => -v); return { f, c, n, vis: dot(n, sub(c, [0, 0, -CAM])) < 0 }; })
    .filter(o => o.vis).sort((a, b) => b.c[2] - a.c[2]);
  x.save(); x.globalAlpha *= alpha; x.lineJoin = 'round';
  for (const o of F) {
    const pts = o.f.map(i => pr(V[i])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1])) + 0.01;
    const dif = Math.max(0, dot(o.n, LUZ)), env = 0.5 + 0.5 * o.n[1], h = nrm([LUZ[0], LUZ[1], LUZ[2] - 1]), sp = Math.pow(Math.max(0, dot(o.n, h)), 30);
    const k = 0.22 + 0.55 * dif + 0.3 * env * logam, g = x.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, rgb(warna, k * 1.25 + sp * 1.2)); g.addColorStop(0.32, rgb(warna, k * (1 + 0.5 * logam) + sp)); g.addColorStop(0.55, rgb(warna, k * 0.85)); g.addColorStop(1, rgb(warna, k * 0.6));
    x.beginPath(); pts.forEach(([a, b], j) => j ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = g; x.fill();
    x.strokeStyle = `rgba(255,240,205,${0.12 + 0.35 * dif})`; x.lineWidth = 1.3; x.stroke();
  }
  x.restore(); return { pr, V, F, vis: f => F.some(o => o.f === f) };
}
// peta muka datar → koordinat lokal (u,v ∈ [-100,100]) agar teks/wajah bisa digambar "menempel" di permukaan 3D
function tempel(x, r, a, b, c, d) { const [A, B, Cc, Dd] = [a, b, c, d].map(i => r.pr(r.V[i])), cx = (A[0] + B[0] + Cc[0] + Dd[0]) / 4, cy = (A[1] + B[1] + Cc[1] + Dd[1]) / 4;
  const ux = ((B[0] + Cc[0]) - (A[0] + Dd[0])) / 4, uy = ((B[1] + Cc[1]) - (A[1] + Dd[1])) / 4, vx = ((Cc[0] + Dd[0]) - (A[0] + B[0])) / 4, vy = ((Cc[1] + Dd[1]) - (A[1] + B[1])) / 4;
  x.save(); x.transform(ux / 100, uy / 100, vx / 100, vy / 100, cx, cy); }
const prisma = (poly, d) => { const n = poly.length, v = [...poly.map(([a, b]) => [a, b, -d]), ...poly.map(([a, b]) => [a, b, d])], f = [[...Array(n).keys()], [...Array(n).keys()].map(i => i + n)];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([i, j, j + n, i + n]); } return { v, f }; };
const BADAN = (() => { const b = [[-1.1, -1, -0.62], [1.1, -1, -0.62], [1.1, -1, 0.62], [-1.1, -1, 0.62]], t = [[-0.84, 1, -0.44], [0.84, 1, -0.44], [0.84, 1, 0.44], [-0.84, 1, 0.44]];
  return { v: [...b, ...t], f: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] }; })();
const SAFE = KOTAK(-1.05, 1.05, -1.05, 1.05, -0.9, 0.9);
const SEGITIGA = prisma([[0, 1.15], [1.15, -0.85], [-1.15, -0.85]], 0.16);
function tabung(x, A, B, w, c) { for (const [ww, k] of [[w + 5, 0.35], [w, 0.95], [w * 0.35, 1.5]]) { x.strokeStyle = rgb(c, k); x.lineWidth = ww; x.lineCap = 'round'; x.beginPath(); x.moveTo(...A); x.quadraticCurveTo(...B[0], ...B[1]); x.stroke(); } }
// ---------- gerak & efek ----------
const eBounce = p => { const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75; if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375; return n * (p -= 2.625 / d) * p + 0.984375; };
let GOYANG = 0;                                                       // guncangan kamera saat benda mendarat
const guncang = v => { GOYANG = Math.max(GOYANG, v); };
function debu(x, X, lt, a = 1) { if (lt < 0 || lt > 0.6) return; const p = lt / 0.6;
  for (let i = 0; i < 9; i++) { const ang = Math.PI + (i / 8) * Math.PI, r = 20 + p * 90; x.fillStyle = `rgba(255,235,190,${0.35 * (1 - p) * a})`; x.beginPath(); x.ellipse(X + Math.cos(ang) * r * 1.4, LANTAI - 6 + Math.sin(ang) * r * 0.25, 14 + p * 16, 8 + p * 8, 0, 0, 7); x.fill(); } }
function ledak(x, X, Y, lt, n = 18, R = 220) { if (lt < 0 || lt > 0.9) return; const p = lt / 0.9; x.save(); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(i) * 0.4, d = eOut(p) * R * (0.6 + rnd(i + 3) * 0.6), px = X + Math.cos(a) * d, py = Y + Math.sin(a) * d * 0.85 + p * p * 60;
    x.fillStyle = `rgba(255,${200 + rnd(i) * 55 | 0},120,${(1 - p) * 0.9})`; x.beginPath(); x.arc(px, py, 3 + (1 - p) * 6, 0, 7); x.fill(); } x.restore(); }
function hujanKoin(x, t, mulai, n = 9) {
  for (let i = 0; i < n; i++) { const t0 = mulai + rnd(i * 3) * 1.4, lt = t - t0; if (lt < 0 || lt > 3.2) continue;
    const X = 70 + rnd(i * 7) * 580, g = 1400, vy0 = -150 - rnd(i) * 200, jatuhY = LANTAI - 30 - rnd(i + 9) * 20;
    let Y = -80 + vy0 * lt + 0.5 * g * lt * lt, mantul = Y > jatuhY; if (mantul) { const tl = Math.sqrt(2 * (jatuhY + 80) / g), l2 = lt - tl; Y = jatuhY - Math.max(0, 260 * l2 - 0.5 * g * l2 * l2); }
    koin3D(x, X + Math.sin(lt * 2 + i) * 20, Y, 26 + rnd(i + 4) * 14, lt * (5 + rnd(i) * 5), 0.4 + rnd(i) * 0.8, clamp(3.2 - lt)); } }
function kilapSapu(x, lt, mulai = 0.8) { const p = prog(lt, mulai, 1.1); if (p <= 0 || p >= 1) return; const X = -300 + p * (RW + 600);
  x.save(); x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(X - 120, 0, X + 120, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,250,225,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.translate(X, 640); x.rotate(0.35); x.translate(-X, -640); x.fillStyle = g; x.fillRect(X - 120, -200, 240, 1700); x.restore(); }
function bokehDepan(x, t, i) { const M = TEMA[i % TEMA.length]; x.save(); x.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 5; k++) { const X = ((rnd(k + i) * RW + t * (18 + k * 9)) % (RW + 300)) - 150, Y = 150 + rnd(k * 5 + i) * 950, r = 60 + rnd(k + 2) * 90, g = x.createRadialGradient(X, Y, 0, X, Y, r);
    g.addColorStop(0, rgb(M.c, 1, 0.10)); g.addColorStop(1, rgb(M.c, 1, 0)); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); } x.restore(); }
// gerak kamera per adegan (zoom, geser, goyang tangan) — berporos di lantai agar objek tetap berdiri
function kamera(si, lt, dur, t) {
  const p = clamp(lt / Math.max(1, dur)), e = p * p * (3 - 2 * p), k = (si * 7) % 5;
  let z = 1, dx = 0, rot = 0;
  if (k === 0) z = 1 + 0.10 * e; else if (k === 1) z = 1.12 - 0.12 * e; else if (k === 2) { dx = 45 - 90 * e; z = 1.05; } else if (k === 3) { dx = -45 + 90 * e; z = 1.05; } else { z = 1.02 + 0.08 * e; rot = (0.5 - e) * 0.03; }
  dx += Math.sin(t * 1.7) * 4; const dy = Math.cos(t * 1.3) * 2;
  return { z, dx: dx + (rnd(Math.floor(t * 60)) - 0.5) * GOYANG, dy: dy + (rnd(Math.floor(t * 60) + 5) - 0.5) * GOYANG, rot };
}
// Maskot 3D "Si Emas" — bisa berjalan, melompat, berputar, gepeng-melar
function maskot3D(x, X, Y, s, t, mood = 'senang', o = {}) {
  const jl = o.jalan || 0, ph = t * 10, lompat = o.lompat || 0, ry = (o.putar || 0) + (o.arah ? o.arah * 0.6 * Math.min(1, jl * 2 + 0.3) : Math.sin(t * 1.1) * 0.3);
  const bob = (jl ? -Math.abs(Math.sin(ph)) * s * 0.07 * jl : Math.abs(Math.sin(t * 2.6)) * -10 * s / 150) - lompat, sx = o.sx || 1, sy = o.sy || 1;
  bayang(x, X, s * 1.25 * (1 - Math.min(0.6, lompat / 300)), 0.55 * (1 - Math.min(0.7, lompat / 250)));
  x.save(); x.translate(X, LANTAI); x.scale(sx, sy); x.translate(-X, -LANTAI);
  const kaki = Y + s * 1.0, kakiY = LANTAI - 6 - lompat * 0.8;
  for (const d of [-1, 1]) { const sw = jl * Math.sin(ph + (d > 0 ? Math.PI : 0)), fx = X + d * s * 0.5 + sw * s * 0.28, fy = kakiY - 12 - Math.max(0, Math.cos(ph + (d > 0 ? Math.PI : 0))) * s * 0.12 * jl;
    tabung(x, [X + d * s * 0.42, kaki - 6 + bob], [[X + d * s * 0.46 + sw * s * 0.1, (kaki + bob + fy) / 2], [fx, fy]], s * 0.13, [200, 140, 40]); bola(x, fx + d * 3, fy + 2, s * 0.13, [170, 110, 30]); }
  const r = r3d(x, BADAN, { X, Y: Y + bob, s: s * 0.95, ry, rx: 0.16, rz: o.rz || 0 });
  const P = i => r.pr(r.V[i]), L = [(P(0)[0] + P(4)[0]) / 2, (P(0)[1] + P(4)[1]) / 2], R = [(P(1)[0] + P(5)[0]) / 2, (P(1)[1] + P(5)[1]) / 2];
  const naik = jl > 0.3 ? [0, 0] : ({ senang: [1, 0], bangga: [1, 1], kaget: [1, 1], bingung: [0, 1], sedih: [0, 0] }[mood] || [0, 0]);
  [[L, -1, naik[0]], [R, 1, naik[1]]].forEach(([p, d, up]) => { const w = Math.sin(t * 7 + d) * 12, ayun = jl * Math.sin(ph + (d < 0 ? Math.PI : 0)) * s * 0.3, hx = p[0] + d * s * 0.62 + ayun * 0.4, hy = up ? p[1] - s * 0.55 + w : p[1] + s * 0.45 - Math.abs(ayun) * 0.2;
    tabung(x, p, [[p[0] + d * s * 0.45, p[1] + (up ? -s * 0.05 : s * 0.1)], [hx, hy]], s * 0.12, [210, 150, 45]); bola(x, hx, hy, s * 0.12, [245, 200, 90]); });
  if (r.vis(BADAN.f[2])) { tempel(x, r, 4, 5, 1, 0);
    const kedip = (t % 3.4) > 3.25 ? 0.12 : 1, kg = mood === 'kaget' ? 1.15 : 1;
    const g = x.createLinearGradient(-100, -100, 100, 100); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.42, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.28)'); g.addColorStop(0.58, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-100, -100, 200, 200);
    const lirik = o.arah ? o.arah * 6 : Math.sin(t) * 2;
    for (const d of [-1, 1]) { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(d * 36, -18, 21, 26 * kg * kedip, 0, 0, 7); x.fill();
      x.fillStyle = '#26170a'; x.beginPath(); x.arc(d * 36 + (mood === 'bingung' ? 6 : 2) + lirik, -14 * kedip, 11.5 * (mood === 'kaget' ? 0.8 : 1), 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(d * 36 + 6 + lirik, -21, 4, 0, 7); x.fill(); }
    x.strokeStyle = '#5a3a10'; x.lineWidth = 6; x.lineCap = 'round';
    if (mood === 'bingung') { x.beginPath(); x.moveTo(-58, -58); x.lineTo(-18, -50); x.moveTo(18, -58); x.lineTo(58, -70); x.stroke(); }
    if (mood === 'sedih') { x.beginPath(); x.moveTo(-58, -50); x.lineTo(-20, -60); x.moveTo(20, -60); x.lineTo(58, -50); x.stroke(); }
    x.beginPath();
    if (mood === 'kaget') { x.fillStyle = '#5a2a10'; x.ellipse(0, 38, 15, 20, 0, 0, 7); x.fill(); }
    else if (mood === 'sedih') { x.arc(0, 62, 24, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); }
    else if (mood === 'bingung') { x.moveTo(-20, 42); x.quadraticCurveTo(0, 32, 22, 46); x.stroke(); }
    else { const m = mood === 'bangga' ? 1.15 : 1 + 0.1 * Math.sin(t * 5); x.fillStyle = '#6e2412'; x.moveTo(-30 * m, 26); x.quadraticCurveTo(0, 26 + 50 * m, 30 * m, 26); x.closePath(); x.fill(); x.fillStyle = '#ff8f8f'; x.beginPath(); x.ellipse(0, 48, 12, 7, 0, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(255,110,90,.35)'; x.beginPath(); x.ellipse(-66, 14, 14, 9, 0, 0, 7); x.ellipse(66, 14, 14, 9, 0, 0, 7); x.fill();
    x.restore(); }
  x.restore();
  if (jl < 0.3) { if (mood === 'bingung') T(x, '?', X + s * 1.05, Y - s * 0.9 + Math.sin(t * 4) * 8 - lompat, s * 0.6, KUNING, 'center', 'bold');
    if (mood === 'kaget') T(x, '!', X + s * 1.05, Y - s * 0.9 + Math.sin(t * 9) * 6 - lompat, s * 0.65, '#ff6b5a', 'center', 'bold');
    if (mood === 'sedih') bola(x, X - s * 0.4, Y - s * 0.05 + (t * 50 % 50), s * 0.06, [120, 200, 255]); }
}
// akting maskot: masuk berjalan dari samping, lalu beraksi sesuai suasana
function aksiMaskot(x, lt, X0, Y0, s, t, mood, dari = -1, telat = 0) {
  const l = lt - telat; if (l < 0) return;
  const jalanDur = 1.1, pj = clamp(l / jalanDur), X = X0 + dari * (1 - eOut(pj)) * (RW * 0.75), o = {};
  if (pj < 1) { o.jalan = 1 - pj * 0.6; o.arah = -dari; return maskot3D(x, X, Y0, s, t, mood, o); }
  const a = l - jalanDur;
  if (mood === 'senang') { const h = a < 1.6 ? Math.abs(Math.sin(a * Math.PI * 1.6)) : 0; o.lompat = h * s * 0.35; o.sy = h < 0.12 && a < 1.7 ? 0.9 : 1; o.sx = o.sy < 1 ? 1.06 : 1; }
  else if (mood === 'bangga') { o.putar = eOut(prog(a, 0.1, 0.9)) * Math.PI * 2; const h = prog(a, 1, 0.5); o.lompat = Math.sin(h * Math.PI) * s * 0.4; if (a > 1.5 && a < 1.6) guncang(4); ledak(x, X, Y0 - s * 0.3, a - 1.5); }
  else if (mood === 'kaget') { const h = prog(a, 0, 0.45); o.lompat = Math.sin(h * Math.PI) * s * 0.5; o.rz = Math.sin(a * 40) * 0.09 * Math.exp(-a * 2); }
  else if (mood === 'bingung') { const g = Math.sin(a * 1.6); o.rz = Math.sin(a * 2) * 0.12; o.jalan = Math.abs(Math.cos(a * 1.6)) * 0.6; o.arah = Math.cos(a * 1.6) > 0 ? 1 : -1; return maskot3D(x, X + g * s * 0.45, Y0, s, t, mood, o); }
  else if (mood === 'sedih') { o.sy = 0.94; o.rz = -0.06 + Math.sin(a) * 0.03; }
  maskot3D(x, X, Y0, s, t, mood, o);
}
function suasana(vis) { const [j, a] = String(vis).split(':'); return j === 'peringatan' ? 'kaget' : j === 'grafik' ? ({ naik: 'bangga', turun: 'sedih', zigzag: 'bingung' }[a] || 'senang') : 'senang'; }
function koin3D(x, X, Y, s, ry, rx = 0.1, a = 1) {
  const r = r3d(x, KOIN, { X, Y, s, ry, rx, warna: [240, 188, 66], alpha: a }), m = KOIN.f[0], b = KOIN.f[1];
  for (const [f, z] of [[m, -0.111], [b, 0.111]]) if (r.vis(f)) {
    const c = r.pr(rotX(rotY([0, 0, z], ry), rx)), e = r.pr(rotX(rotY([1, 0, z], ry), rx)), u = r.pr(rotX(rotY([0, 1, z], ry), rx));
    x.save(); x.globalAlpha *= a; x.transform((e[0] - c[0]) / 100, (e[1] - c[1]) / 100, (c[0] - u[0]) / 100, (c[1] - u[1]) / 100, c[0], c[1]);
    x.strokeStyle = 'rgba(130,85,15,.55)'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 80, 0, 7); x.stroke();
    x.scale(z < 0 ? 1 : -1, 1); T(x, 'Au', 0, 20, 58, 'rgba(130,85,15,.8)', 'center', 'bold'); T(x, '999,9', 0, 56, 18, 'rgba(130,85,15,.7)', 'center', 'bold'); x.restore(); }
}
function ingot3D(x, X, Y, s, ry, rx = 0.45, a = 1) {
  const r = r3d(x, INGOT, { X, Y, s, ry, rx, alpha: a });
  if (r.vis(INGOT.f[1])) { tempel(x, r, 7, 6, 5, 4); x.globalAlpha *= 0.6 * a; T(x, 'FINE GOLD', 0, -18, 26, '#7a5410', 'center', 'bold'); T(x, '999,9', 0, 26, 34, '#7a5410', 'center', 'bold'); x.restore(); }
}
// ---------- ilustrasi 3D per adegan (bergerak bebas; digambar di lapisan sendiri, lantai memantulkannya) ----------
const ILUS = {
  maskot: (x, t, a, T0, seed) => aksiMaskot(x, t, RW / 2, 700, 150, T0, a || 'senang', seed % 2 ? 1 : -1),
  tumpuk: (x, t, a) => { const n = Math.max(1, Math.min(10, +a || 3)), rows = []; let sisa = n, w = Math.min(4, Math.ceil(Math.sqrt(n * 2)));
    while (sisa > 0) { const k = Math.min(w, sisa); rows.push(k); sisa -= k; w = Math.max(1, w - 1); }
    const s = n > 6 ? 50 : n > 3 ? 62 : 76; bayang(x, RW / 2, s * rows[0] * 1.4); let idx = 0;
    rows.forEach((k, r) => { for (let j = 0; j < k; j++) { const t0 = 0.15 + idx * 0.22, d = prog(t, t0, 0.7); idx++; if (d <= 0) continue;
      const X = RW / 2 + (j - (k - 1) / 2) * s * 2.35, Y = LANTAI - s * 0.42 - r * s * 0.62 - (1 - eBounce(d)) * 560;
      const land = t - (t0 + 0.7 * 0.36); if (r === 0) debu(x, X, land, 0.9); if (land > 0 && land < 0.08) guncang(7 - r);
      ingot3D(x, X, Y, s, 0.25 + Math.sin(t * 0.6 + idx) * 0.08 + (1 - eOut(d)) * 3, 0.5); } });
    const selesai = 0.15 + idx * 0.22 + 0.7; ledak(x, RW / 2, LANTAI - rows.length * s * 0.6, t - selesai, 22, 260); if (t > selesai) kilau(x, RW / 2, LANTAI - rows.length * s * 0.6, t, 8, s * 3); },
  grafik: (x, t, a) => { const tipe = a || 'naik', cx = RW / 2 + 15, by = LANTAI - 60, s = 100 * (0.7 + 0.3 * eBack(prog(t, 0, 0.6))), ry = -0.85 + eOut(prog(t, 0, 3.2)) * 0.55 + Math.sin(t * 0.35) * 0.05, rx = 0.32 - eOut(prog(t, 0, 3)) * 0.08;
    const pr = p => { const q = rotX(rotY(p, ry), rx), f = CAM / (q[2] + CAM); return [cx + q[0] * s * f, by - q[1] * s * f, q[2]]; };
    r3d(x, KOTAK(-2.9, 2.9, -0.12, 0, -0.9, 0.9), { X: cx, Y: by, s, ry, rx, warna: [85, 92, 120], logam: 0.6 });
    const n = 26, col = tipe === 'turun' ? [255, 95, 80] : tipe === 'naik' ? [80, 230, 140] : [255, 205, 80];
    const val = i => { const u = i / (n - 1); return 0.25 + 2.0 * (tipe === 'naik' ? u * 0.85 + 0.15 * Math.sin(u * 14) * 0.5 : tipe === 'turun' ? (1 - u) * 0.85 + 0.15 * Math.sin(u * 13) * 0.5 : 0.5 + 0.35 * Math.sin(u * 10)) + rnd(i) * 0.12; };
    const pk = eOut(prog(t, 0.3, 2.4)) * (n - 1), k = Math.floor(pk) + 1, X = i => -2.6 + 5.2 * i / (n - 1), d = 0.14;
    x.save(); x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 1; for (let g = 0.5; g < 2.6; g += 0.5) { const A = pr([-2.7, g, 0.2]), B = pr([2.7, g, 0.2]); x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(B[0], B[1]); x.stroke(); } x.restore();
    const ujung = i => i < k - 1 ? [X(i + 1), val(i + 1)] : [X(i) + (X(i + 1) - X(i)) * (pk - Math.floor(pk)), val(i) + (val(i + 1) - val(i)) * (pk - Math.floor(pk))];
    for (let i = 0; i < Math.min(k, n - 1); i++) { const a0 = [X(i), val(i)], a1 = ujung(i);
      const dpn = [pr([a0[0], a0[1], -d]), pr([a1[0], a1[1], -d]), pr([a1[0], 0, -d]), pr([a0[0], 0, -d])], atas = [pr([a0[0], a0[1], -d]), pr([a1[0], a1[1], -d]), pr([a1[0], a1[1], d]), pr([a0[0], a0[1], d])];
      const g = x.createLinearGradient(0, Math.min(dpn[0][1], dpn[1][1]), 0, dpn[2][1]); g.addColorStop(0, rgb(col, 0.9, 0.75)); g.addColorStop(1, rgb(col, 0.4, 0.08));
      x.beginPath(); dpn.forEach((p, j) => j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fillStyle = g; x.fill();
      x.beginPath(); atas.forEach((p, j) => j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fillStyle = rgb(col, 1.25); x.fill(); }
    const u = ujung(Math.min(k, n - 1) - 1), e = pr([u[0], u[1], 0]); x.save(); x.shadowColor = rgb(col); x.shadowBlur = 30; bola(x, e[0], e[1], 12, col); x.restore();
    koin3D(x, e[0], e[1] - 62 - Math.abs(Math.sin(t * 6)) * 14, 34, t * 6, 0.15);                  // koin "menunggangi" ujung grafik
    const tA = 2.75; if (tipe !== 'zigzag' && t > tA) { const q = eBack(prog(t, tA, 0.5)); ledak(x, e[0], e[1] - 90, t - tA, 16, 160); x.save(); x.translate(e[0], e[1] - 130); x.scale(q || 0.01, q || 0.01); x.fillStyle = rgb(col, 1.1); x.beginPath();
      if (tipe === 'naik') { x.moveTo(0, -34); x.lineTo(30, 14); x.lineTo(-30, 14); } else { x.moveTo(0, 34); x.lineTo(30, -14); x.lineTo(-30, -14); } x.closePath(); x.fill(); x.restore(); } },
  vs: (x, t, a) => { const [A, B] = String(a || 'A|B').split('|');
    [[A, 190, -1], [B, 530, 1]].forEach(([lab, X, d], i) => { const t0 = 0.1 + i * 0.3, naik = eOut(prog(t, t0, 0.6)), py = (1 - naik) * 180;
      bayang(x, X, 150 * naik); r3d(x, KOTAK(-1.2, 1.2, -0.5, 0.5, -0.8, 0.8), { X, Y: LANTAI - 55 + py, s: 100, ry: d * -0.35 + Math.sin(t * 0.8 + i) * 0.08, rx: 0.3, warna: i ? [60, 70, 110] : [110, 60, 70], logam: 0.5, alpha: naik });
      const jt = t0 + 0.5, dj = prog(t, jt, 0.8), hy = (1 - eBounce(dj)) * 520, h = Math.sin(t * 2 + i) * 10 * dj; if (dj > 0) { if (t - jt - 0.29 > 0 && t - jt - 0.29 < 0.07) guncang(5);
        if (i) koin3D(x, X, LANTAI - 230 + h - hy, 72, t * 1.5 + (1 - dj) * 10, 0.1); else ingot3D(x, X, LANTAI - 215 + h - hy, 58, t * 0.9 + (1 - dj) * 6, 0.45); }
      const L = wrap(x, lab, 230, 30, 'bold'), q = prog(t, t0 + 0.4, 0.4); L.forEach((l, j) => { x.save(); x.shadowColor = '#000'; x.shadowBlur = 8; T(x, l, X, LANTAI - 330 - (L.length - 1 - j) * 36 + (1 - eOut(q)) * 30, 30, '#fff', 'center', 'bold', q); x.restore(); }); });
    const tv = 1.3, s = eBack(prog(t, tv, 0.45)); ledak(x, RW / 2, LANTAI - 240, t - tv - 0.2, 18, 150); if (t > tv + 0.2 && t < tv + 0.27) guncang(8);
    if (s > 0.01) { const w = 1 + 0.06 * Math.sin(t * 6); x.save(); x.translate(RW / 2, LANTAI - 240); x.rotate(Math.sin(t * 3) * 0.08); x.scale(s * w, s * w); x.shadowColor = 'rgba(255,60,60,.8)'; x.shadowBlur = 30; bola(x, 0, 0, 46, [235, 50, 50]); x.shadowColor = 'transparent'; T(x, 'VS', 0, 12, 34, '#fff', 'center', 'bold'); x.restore(); } },
  daftar: (x, t, a) => { const it = String(a || '').split(';').filter(Boolean).slice(0, 5), y0 = LANTAI - 40 - it.length * 100;
    it.forEach((s, i) => { const t0 = 0.25 + i * 0.5, q = prog(t, t0, 0.55), y = y0 + i * 100 + Math.sin(t * 1.6 + i) * 4; if (q <= 0) return; const fl = eBack(q), d = i % 2 ? 1 : -1;
      x.save(); x.translate(RW / 2 + d * (1 - eOut(q)) * 400, y + 40); x.rotate(d * (1 - eOut(q)) * 0.35); x.scale(Math.max(0.02, fl), 1); x.translate(-RW / 2, -(y + 40));
      x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 20; x.shadowOffsetY = 10; rrect(x, 60, y, 600, 80, 22);
      const g = x.createLinearGradient(0, y, 0, y + 80); g.addColorStop(0, 'rgba(255,255,255,.24)'); g.addColorStop(1, 'rgba(255,255,255,.07)'); x.fillStyle = g; x.fill(); x.shadowColor = 'transparent';
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; x.stroke(); const cq = eBack(prog(t, t0 + 0.35, 0.35)); if (cq > 0.01) { x.save(); x.translate(112, y + 40); x.scale(cq, cq); x.rotate((1 - cq) * -1.5); bola(x, 0, 0, 26, [60, 200, 110]);
        x.strokeStyle = '#fff'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(-13, 0); x.lineTo(-3, 11); x.lineTo(14, -11); x.stroke(); x.restore(); }
      const L = wrap(x, s, 470, 30, 'bold'); L.slice(0, 2).forEach((l, j) => T(x, l, 158, y + 50 - (Math.min(2, L.length) - 1) * 17 + j * 34, L.length > 1 ? 26 : 30, '#fff', 'left', 'bold')); x.restore(); }); },
  brankas: (x, t, a) => { const q = eBack(prog(t, 0.05, 0.6)), s = 140 * (q || 0.01), X = RW / 2 - 40, Y = LANTAI - 145; bayang(x, X, 230);
    const ry = -0.42 + eOut(prog(t, 0, 2)) * 0.2 + Math.sin(t * 0.5) * 0.06, r = r3d(x, SAFE, { X, Y, s, ry, rx: 0.18, warna: [120, 132, 150], logam: 0.8 }), buka = eOut(prog(t, 1.4, 0.9));
    if (r.vis(SAFE.f[2])) { tempel(x, r, 4, 5, 1, 0);
      if (buka > 0) { const g = x.createRadialGradient(0, 0, 5, 0, 0, 110); g.addColorStop(0, `rgba(255,220,120,${buka})`); g.addColorStop(1, 'rgba(60,40,10,1)'); x.fillStyle = g; x.fillRect(-82, -82, 164, 164);
        for (let i = 0; i < 3; i++) { x.fillStyle = `rgba(250,200,80,${buka})`; rrect(x, -60 + i * 42, 30, 36, 18, 4); x.fill(); rrect(x, -40 + i * 42 - 21 * (i > 1), 10, 36, 18, 4); if (i < 2) x.fill(); } }
      x.save(); x.translate(-82, 0); x.scale(1 - buka * 0.88, 1); x.translate(82, 0);
      rrect(x, -82, -82, 164, 164, 12); x.fillStyle = `rgba(95,105,120,${0.25 + buka * 0.7})`; x.fill(); x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 6; x.stroke();
      x.save(); x.rotate(t * 1.4 + (t < 1.4 ? t * 4 : 0)); bola(x, 0, 0, 42, [205, 165, 80]); for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.fillStyle = 'rgba(80,55,10,.8)'; x.fillRect(-2, -40, 4, 10); } x.restore();
      bola(x, 0, 0, 12, [90, 70, 30]); x.fillStyle = '#d8dde6'; x.fillRect(52, -10, 30, 20); x.restore(); x.restore(); }
    for (let i = 0; i < 5; i++) { const t0 = 1.8 + i * 0.25, l = t - t0; if (l < 0) continue; const tx = X + 170 + i * 28, ty = LANTAI - 22 - (i % 2) * 36, f = clamp(l / 0.7), px = X + (tx - X) * f, py = Y + (ty - Y) * f - Math.sin(f * Math.PI) * 220;
      koin3D(x, px, py, 30, l * 9, 0.4); if (l > 0.7 && l < 0.75) guncang(3); }
    ledak(x, X, Y - 40, t - 1.5, 20, 200); },
  kalender: (x, t, a) => { const X = RW / 2 - 90, Y = LANTAI - 200, q = eBack(prog(t, 0.05, 0.6)), s = 130 * (q || 0.01); bayang(x, X, 180);
    const r = r3d(x, KOTAK(-1.1, 1.1, -1.25, 1.25, -0.12, 0.12), { X, Y: Y + Math.sin(t * 1.4) * 8, s, ry: 0.35 + (1 - eOut(prog(t, 0, 1))) * 3 + Math.sin(t * 0.5) * 0.08, rx: 0.12, warna: [235, 235, 240], logam: 0.2 });
    { tempel(x, r, 4, 5, 1, 0); x.fillStyle = '#d93a3a'; x.fillRect(-100, -100, 200, 36); T(x, 'TIAP BULAN', 0, -76, 16, '#fff', 'center', 'bold');
      const on = Math.floor(prog(t, 0.8, 3) * 24); for (let i = 0; i < 24; i++) { const c = i % 6, rr = Math.floor(i / 6), pop = i === on - 1 ? 1.25 : 1; x.fillStyle = i < on ? '#efb93a' : '#dfe2ea'; x.save(); x.translate(-79 + c * 31, -37 + rr * 37); x.scale(pop, pop); rrect(x, -13, -15, 26, 30, 5); x.fill(); x.restore(); } x.restore(); }
    bayang(x, X + 280, 70); const nk = 8; for (let i = 0; i < nk; i++) { const t0 = 0.9 + i * 0.36, d = prog(t, t0, 0.55); if (d <= 0) continue; const yy = LANTAI - 14 - i * 15 - (1 - eBounce(d)) * 600;
      koin3D(x, X + 280, yy, 48, (1 - d) * 12, 1.35 - (1 - d) * 1.2); if (t - t0 - 0.2 > 0 && t - t0 - 0.2 < 0.05) guncang(2); } },
  peringatan: (x, t, a) => { const d = prog(t, 0.05, 0.8), X = RW / 2, Y = LANTAI - 230 - (1 - eBounce(d)) * 700, wob = Math.sin(t * 9) * 0.3 * Math.exp(-Math.max(0, t - 0.35) * 2.2) * (d > 0.36 ? 1 : 0), p = 1 + 0.04 * Math.sin(t * 8);
    if (t > 0.34 && t < 0.4) guncang(10); bayang(x, X, 220 * d); debu(x, X, t - 0.34);
    x.save(); x.globalCompositeOperation = 'lighter'; const sw = t * 3; for (const k of [0, Math.PI]) { const g = x.createRadialGradient(X, Y, 10, X, Y, 600); g.addColorStop(0, 'rgba(255,60,40,.35)'); g.addColorStop(1, 'rgba(255,60,40,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(X, Y); x.arc(X, Y, 600, sw + k - 0.25, sw + k + 0.25); x.closePath(); x.fill(); } x.restore();
    const ryy = Math.sin(t * 1.2) * 0.45, r = r3d(x, SEGITIGA, { X, Y, s: 150 * p, ry: ryy, rx: 0.1, rz: wob, warna: [255, 214, 70], logam: 0.9 });
    for (const [f, sg] of [[SEGITIGA.f[0], 1], [SEGITIGA.f[1], -1]]) if (r.vis(f)) { const z = -0.16 * sg, P = v => r.pr(rotX(rotY(rotZ(v, wob), ryy), 0.1)), c = P([0, -0.1, z]), e = P([1, -0.1, z]), u = P([0, 0.9, z]);
      x.save(); x.transform((e[0] - c[0]) / 100, (e[1] - c[1]) / 100, (c[0] - u[0]) / 100, (c[1] - u[1]) / 100, c[0], c[1]); x.scale(sg, 1); T(x, '!', 0, 62, 170, '#2a1a0a', 'center', 'bold'); x.restore(); } },
  dunia: (x, t, a) => { const X = RW / 2, Y = LANTAI - 270 + Math.sin(t * 1.2) * 12, z = 0.3 + 0.7 * eBack(prog(t, 0.05, 0.8)), R = 185 * z, q = clamp(z * 1.2); bayang(x, X, 220 * z, 0.4);
    const orb = (ph, belakang) => { const ang = t * 1.3 + ph, ox = Math.cos(ang) * 290 * z, oz = Math.sin(ang), oy = Math.sin(ang) * 50 + Math.sin(ang * 2) * 20; if ((oz > 0) !== belakang) return;
      const sc = (1 - oz * 0.3) * z; ph % 2 ? koin3D(x, X + ox, Y + oy - 40, 40 * sc, t * 2, 0.1, q) : ingot3D(x, X + ox, Y + oy + 60, 30 * sc, t, 0.4, q); };
    orb(0, true); orb(Math.PI, true); orb(Math.PI / 2 + 0.5, true);
    x.save(); x.globalAlpha = q; x.save(); x.shadowColor = 'rgba(110,190,255,.8)'; x.shadowBlur = 50; bola(x, X, Y, R, [40, 120, 210]); x.restore();
    x.save(); x.beginPath(); x.arc(X, Y, R, 0, 7); x.clip(); x.fillStyle = 'rgba(90,200,120,.85)';
    for (let i = 0; i < 9; i++) { const lon = rnd(i * 3) * 6.28 + t * 0.6, lat = (rnd(i * 7) - 0.5) * 2.2, cz = Math.cos(lon) * Math.cos(lat); if (cz < -0.1) continue;
      const px = X + Math.sin(lon) * Math.cos(lat) * R, py = Y - Math.sin(lat) * R * 0.95, w = (30 + rnd(i) * 50) * z * Math.max(0.15, cz); x.beginPath(); x.ellipse(px, py, w, (22 + rnd(i + 2) * 30) * z, rnd(i) * 2, 0, 7); x.fill(); }
    const sh = x.createRadialGradient(X - R * 0.4, Y - R * 0.4, R * 0.2, X, Y, R * 1.05); sh.addColorStop(0, 'rgba(255,255,255,.25)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,20,.65)'); x.fillStyle = sh; x.fillRect(X - R, Y - R, 2 * R, 2 * R); x.restore(); x.restore();
    orb(0, false); orb(Math.PI, false); orb(Math.PI / 2 + 0.5, false); },
  timbangan: (x, t, a) => { const X = RW / 2, Y = LANTAI - 330, st = [190, 160, 90], tJ = 0.9, dj = prog(t, tJ, 0.6), l = t - tJ - 0.6;
    const tilt = l < 0 ? 0.16 + Math.sin(t * 2) * 0.02 : 0.16 * Math.cos(l * 6) * Math.exp(-l * 1.6); if (l > 0 && l < 0.06) guncang(6); bayang(x, X, 170);
    r3d(x, KOTAK(-0.9, 0.9, -0.12, 0.12, -0.6, 0.6), { X, Y: LANTAI - 14, s: 110, rx: 0.3, warna: st });
    const tiang = x.createLinearGradient(X - 12, 0, X + 12, 0); tiang.addColorStop(0, rgb(st, 0.6)); tiang.addColorStop(0.5, rgb(st, 1.4)); tiang.addColorStop(1, rgb(st, 0.6)); x.fillStyle = tiang; x.fillRect(X - 12, Y, 24, LANTAI - 28 - Y);
    bola(x, X, Y, 20, st); x.save(); x.translate(X, Y); x.rotate(tilt); const bm = x.createLinearGradient(0, -8, 0, 8); bm.addColorStop(0, rgb(st, 1.4)); bm.addColorStop(1, rgb(st, 0.6)); x.fillStyle = bm; x.fillRect(-240, -8, 480, 16);
    for (const d of [-1, 1]) { x.save(); x.translate(d * 230, 0); x.rotate(-tilt); x.strokeStyle = rgb(st, 1.1); x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(-80, 170); x.moveTo(0, 0); x.lineTo(80, 170); x.stroke();
      x.save(); x.translate(0, 172); x.scale(1, 0.22); bola(x, 0, 0, 95, st); x.restore();
      if (d < 0) { if (dj > 0) ingot3D(x, 0, 140 - (1 - eBounce(dj)) * 500, 38, 0.4 + t * 0.3 + (1 - dj) * 6, 0.5); ledak(x, 0, 120, l, 14, 120); }
      else { r3d(x, KOTAK(-0.7, 0.7, -0.5, 0.5, -0.5, 0.5), { X: 0, Y: 138, s: 42, ry: 0.4, rx: 0.3, warna: [80, 85, 100], logam: 0.7 }); T(x, '31,1 g', 0, 98, 26, '#fff', 'center', 'bold'); }
      x.restore(); } x.restore(); },
  angka: (x, t, a) => { const X = RW / 2, d = prog(t, 0, 0.9), Y = LANTAI - 240 - (1 - eBounce(d)) * 700 + (d >= 1 ? Math.sin(t * 2) * 10 : 0); bayang(x, X, 200 * d);
    if (t > 0.33 && t < 0.38) guncang(9); x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(X, Y, 20, X, Y, 300); g.addColorStop(0, `rgba(255,210,100,${0.35 * d})`); g.addColorStop(1, 'rgba(255,210,100,0)'); x.fillStyle = g; x.fillRect(X - 300, Y - 300, 600, 600); x.restore();
    koin3D(x, X, Y, 165, (1 - eOut(prog(t, 0, 1.6))) * 25 + t * 1.2, 0.1); ledak(x, X, Y, t - 0.33, 24, 280); kilau(x, X, Y, t, 8, 240); },
};
// judul: kata per kata "meletup" masuk, kata kunci berkilau
function judulAnim(x, teks, cx, y, sz, maxW, lt, t, mulai = 0.05) {
  const kata = []; String(teks).split(/(\*[^*]+\*)/).filter(Boolean).forEach(s => { const on = s.startsWith('*'); s.replace(/\*/g, '').split(/\s+/).filter(Boolean).forEach(w => kata.push({ w, on })); });
  x.font = `bold ${sz}px ${FONT}`; const sp = x.measureText(' ').width, baris = [[]]; let lw = 0;
  for (const k of kata) { const ww = x.measureText(k.w).width; if (lw + ww > maxW && baris.at(-1).length) { baris.push([]); lw = 0; } baris.at(-1).push({ ...k, ww }); lw += ww + sp; }
  let n = 0; y += Math.sin(t * 1.5) * 4;
  baris.forEach((b, bi) => { const tot = b.reduce((a, k) => a + k.ww + sp, -sp); let X = cx - tot / 2; const Y = y + (bi - (baris.length - 1) / 2) * sz * 1.12 + sz * 0.35;
    for (const k of b) { const i = n++, wp = prog(lt, mulai + i * 0.07, 0.4), s = eBack(wp); if (wp > 0) {
        const mx = X + k.ww / 2, puls = k.on ? 1 + 0.045 * Math.sin(t * 4 + i) : 1; x.save(); x.translate(mx, Y - sz * 0.35 - (1 - eOut(wp)) * 40); x.rotate((1 - wp) * (rnd(i + 3) - 0.5) * 0.9); x.scale(s * puls, s * puls);
        x.font = `bold ${sz}px ${FONT}`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = sz * 0.16; x.strokeStyle = 'rgba(15,6,25,.9)'; x.strokeText(k.w, 0, sz * 0.35 + 4); x.strokeText(k.w, 0, sz * 0.35);
        if (k.on) { const pos = ((t * 0.5 + i * 0.13) % 1.8) - 0.4, g = x.createLinearGradient(-k.ww / 2, 0, k.ww / 2, 0); g.addColorStop(0, KUNING);
          if (pos > 0.05 && pos < 0.95) { g.addColorStop(pos - 0.05, KUNING); g.addColorStop(pos, '#fffbe0'); g.addColorStop(pos + 0.05, KUNING); } g.addColorStop(1, '#f0a820'); x.fillStyle = g; } else x.fillStyle = '#fff';
        x.fillText(k.w, 0, sz * 0.35); x.restore(); }
      X += k.ww + sp; } });
}
// ---------- teks ----------
function potong(teks) { const k = String(teks).split(/\s+/).filter(Boolean), out = []; let cur = [];       // subtitle per potongan ±10 kata
  for (const w of k) { cur.push(w); if (cur.length >= 10 || (/[.!?]$/.test(w) && cur.length >= 4)) { out.push(cur); cur = []; } } if (cur.length) out.push(cur); return out; }
function subtitle(x, teks, p) {
  const P = potong(teks), tot = P.reduce((a, c) => a + c.length, 0), maju = clamp(p) * tot; let acc = 0, idx = 0;
  for (; idx < P.length - 1; idx++) { if (maju < acc + P[idx].length) break; acc += P[idx].length; }
  const kata = P[idx], tampil = Math.max(1, Math.min(kata.length, Math.ceil(maju - acc + 0.5))), L = wrap(x, kata.join(' '), 600, 34, 'bold'), y0 = 1075 - (L.length - 1) * 22;
  x.save(); rrect(x, 40, y0 - 44, 640, L.length * 46 + 26, 20); x.fillStyle = 'rgba(0,0,0,.55)'; x.fill(); x.restore(); let n = 0;
  L.forEach((l, i) => { const w = l.split(' '); x.font = `bold 34px ${FONT}`; let X = RW / 2 - x.measureText(l).width / 2;
    w.forEach(k => { n++; const on = n === tampil, ada = n <= tampil; x.textAlign = 'left'; x.fillStyle = on ? KUNING : ada ? '#fff' : 'rgba(255,255,255,.35)'; x.fillText(k, X, y0 + i * 46); X += x.measureText(k + ' ').width; }); });
}
function pitaReels(x, d, prog0, bab) {
  x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, RH - 86, RW, 86); logo(x, 58, RH - 43, 54);
  T(x, d.nama || '@safehaven.assets', 100, RH - 36, 27, '#fff', 'left', 'bold'); T(x, '#EdukasiEmas', 680, RH - 36, 23, KUNING, 'right', 'bold');
  x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(30, 40, 660, 6); x.fillStyle = KUNING; x.fillRect(30, 40, 660 * prog0, 6);
  if (bab) T(x, bab, 30, 76, 20, 'rgba(255,255,255,.75)', 'left', 'bold');
}
// ---------- urutan video ----------
function ucapan(t) { return String(t).replace(/\*/g, '').replace(/XAUUSD/g, 'harga emas dunia').replace(/\$\s?([\d.,]+)/g, '$1 dolar').replace(/\/oz\b/g, ' per ounce').replace(/\boz\b/g, 'ounce')
  .replace(/\/gr\b|\/gram/g, ' per gram').replace(/\bgr\b/g, 'gram').replace(/\bvs\b|\bVS\b/g, 'versus').replace(/&/g, 'dan').replace(/=/g, 'sama dengan').replace(/\s+/g, ' ').trim(); }
// waktu minimum agar animasi tiap ilustrasi selesai diputar
function minVisual(vis) { const [j, a] = String(vis).split(':'), n = j === 'daftar' ? String(a || '').split(';').filter(Boolean).length : +a || 3;
  return { kalender: 4.8, grafik: 3.8, brankas: 3.6, tumpuk: 1.4 + Math.min(10, n) * 0.22, daftar: 1.6 + n * 0.5, timbangan: 3, vs: 2.8, maskot: 3.2, peringatan: 3, angka: 3, dunia: 3 }[j] || 3.2; }
function susun(ep) {
  const topik = ep.topik || [ep], S = [], n = topik.length;
  const pembuka = n > 1 ? `Halo! Di video kali ini kita bahas ${n} hal penting seputar emas. Simak sampai habis, ya.` : `Halo! Kali ini kita bahas: ${ep.judul.replace(/\*/g, '')}. Simak sampai habis, ya.`;
  S.push({ jenis: 'intro', suara: pembuka, min: 3.6 });
  topik.forEach((tp, b) => { if (n > 1) S.push({ jenis: 'bab', b, judul: tp.judul, suara: `Bagian ${b + 1}. ${tp.judul}`, min: 3 });
    tp.adegan.forEach(([vis, judul, narasi], i) => S.push({ jenis: 'adegan', b, i, nAd: tp.adegan.length, vis, judul, narasi, suara: narasi, min: minVisual(vis) })); });
  S.push({ jenis: 'outro', suara: `Semoga bermanfaat! Jangan lupa ikuti ${(ep.nama || 'safehaven assets').replace('@', '').replace('.', ' ')} untuk update harga emas setiap hari.`, min: 4.2 });
  return S;
}
const TRANS = 0.42;
function gambarReels(x, c, lay, prev, st, t, ep, S, total) {
  const seg = S.find(s => t >= s.mulai && t < s.mulai + s.dur) || S.at(-1), lt = t - seg.mulai, si = S.indexOf(seg), tema = seg.jenis === 'adegan' ? seg.b * 3 + seg.i : seg.jenis === 'bab' ? seg.b * 3 + 4 : 0;
  if (si !== st.si) { if (st.si >= 0) { const p = prev.getContext('2d'); p.setTransform(1, 0, 0, 1, 0, 0); p.globalAlpha = 1; p.drawImage(c, 0, 0); } st.si = si; }
  GOYANG *= 0.82; const K = kamera(si, lt, seg.dur, t);
  x.save(); x.translate(K.dx * 0.25, 0); latar3D(x, t, tema); x.restore();
  const ly = lay.getContext('2d'); ly.setTransform(1, 0, 0, 1, 0, 0); ly.globalAlpha = 1; ly.globalCompositeOperation = 'source-over'; ly.clearRect(0, 0, RW, RH);
  ly.save(); ly.translate(RW / 2, LANTAI); ly.scale(K.z, K.z); ly.rotate(K.rot); ly.translate(-RW / 2 + K.dx, -LANTAI + K.dy);
  if (seg.jenis === 'intro') { aksiMaskot(ly, lt, RW / 2, 700, 150, t, 'senang', -1); hujanKoin(ly, lt, 1.2, 10); ingot3D(ly, 600 + Math.sin(t * 1.3) * 30, 520 + Math.sin(t * 2 + 1) * 25, 42, t * 1.5, 0.5, prog(lt, 0.4, 0.5)); }
  else if (seg.jenis === 'bab') { const d = prog(lt, 0, 0.7); koin3D(ly, RW / 2, LANTAI - 260 - (1 - eBounce(d)) * 600, 150, (1 - eOut(prog(lt, 0, 1.4))) * 22 + t * 1.5, 0.12); if (lt > 0.26 && lt < 0.31) guncang(8);
    ledak(ly, RW / 2, LANTAI - 260, lt - 0.26, 22, 260); kilau(ly, RW / 2, LANTAI - 260, t, 8, 230); bayang(ly, RW / 2, 200 * d);
    for (let i = 0; i < 3; i++) { const f = ((lt * 0.9 + i * 0.33) % 1), X = -100 + f * (RW + 200), Y = 380 + i * 150 + Math.sin(f * 6) * 30; ingot3D(ly, X, Y, 26, t * 3 + i, 0.5, 0.8); } }
  else if (seg.jenis === 'adegan') { const [j, arg] = String(seg.vis).split(':'); (ILUS[j] || ILUS.maskot)(ly, lt, arg, t, si);
    if (!['maskot', 'vs', 'tumpuk', 'dunia', 'timbangan', 'daftar'].includes(j)) { const kiri = j === 'brankas' || j === 'kalender' || (j !== 'grafik' && si % 2); aksiMaskot(ly, lt, kiri ? 95 : 625, LANTAI - 112, 56, t, suasana(seg.vis), kiri ? -1 : 1, 0.5); } }
  else { logo(ly, RW / 2, 470, 190 * eBack(prog(lt, 0, 0.6) || 0.01)); aksiMaskot(ly, lt, RW / 2 + 190, 770, 80, t, 'bangga', 1, 0.2); koin3D(ly, 170, 790 + Math.sin(t * 2) * 10, 60, t * 1.6); hujanKoin(ly, lt, 0.4, 12); }
  kilapSapu(ly, lt, seg.jenis === 'adegan' ? 1.2 : 0.7);
  ly.restore();
  x.save(); x.beginPath(); x.rect(0, LANTAI, RW, RH - LANTAI); x.clip(); x.globalAlpha = 0.32; x.translate(0, 2 * LANTAI); x.scale(1, -1); x.drawImage(lay, 0, 0); x.restore();   // pantulan
  const M = TEMA[tema % TEMA.length], fd = x.createLinearGradient(0, LANTAI, 0, LANTAI + 260); fd.addColorStop(0, M.f + '00'); fd.addColorStop(1, M.f); x.fillStyle = fd; x.fillRect(0, LANTAI, RW, 260); x.fillStyle = M.f; x.fillRect(0, LANTAI + 259, RW, RH);
  gridLantai(x, t, tema); x.drawImage(lay, 0, 0); bokehDepan(x, t, tema);
  const pb = clamp(lt / Math.max(0.5, seg.dur - 0.6)), nb = (ep.topik || [ep]).length;
  if (seg.jenis === 'intro') {
    const q = eBack(prog(lt, 0.1, 0.5)); if (q > 0.01) { x.save(); x.translate(RW / 2, 170); x.rotate((1 - q) * -0.3); x.scale(q, q); rrect(x, -175, -34, 350, 62, 31); x.fillStyle = '#e23b3b'; x.fill(); T(x, nb > 1 ? `KELAS EMAS · ${nb} TOPIK` : 'EDUKASI EMAS', 0, 11, 28, '#fff', 'center', 'bold'); x.restore(); }
    judulAnim(x, ep.judul, RW / 2, 320, 58, 630, lt, t, 0.35); subtitle(x, seg.suara, pb);
  } else if (seg.jenis === 'bab') {
    const q = eBack(prog(lt, 0, 0.45)); if (q > 0.01) { x.save(); x.translate(RW / 2 + (1 - eOut(prog(lt, 0, 0.45))) * -300, 230); x.scale(q, q); rrect(x, -120, -34, 240, 62, 31); x.fillStyle = KUNING; x.fill(); T(x, `BAGIAN ${seg.b + 1}/${nb}`, 0, 11, 28, '#2a1a05', 'center', 'bold'); x.restore(); }
    judulAnim(x, '*' + seg.judul.replace(/\*/g, '') + '*', RW / 2, 380, 54, 630, lt, t, 0.25);
  } else if (seg.jenis === 'adegan') {
    judulAnim(x, seg.judul, RW / 2, 240, 54, 640, lt, t, 0.1); subtitle(x, seg.narasi, pb);
  } else {
    judulAnim(x, 'Ikuti *' + (ep.nama || '@safehaven.assets') + '*', RW / 2, 650, 46, 640, lt, t, 0.3);
    ['Update harga emas tiap 10 menit', 'Harga Antam & harga toko setiap hari', ep.wa ? 'Beli & jual emas: WA ' + ep.wa : ''].filter(Boolean).forEach((l, i) => T(x, l, RW / 2 + (1 - eOut(prog(lt, 0.6 + i * 0.2, 0.4))) * 200, 950 + i * 50, 30, '#fff', 'center', 'bold', prog(lt, 0.6 + i * 0.2, 0.4)));
  }
  if (si > 0 && lt < TRANS) {                                         // transisi: geser, zoom tembus, lingkaran, putar
    const p = lt / TRANS, e = p * p * (3 - 2 * p), k = si % 4; x.save();
    if (k === 0) { x.drawImage(prev, -RW * e, 0); const g = x.createLinearGradient(RW * (1 - e) - 60, 0, RW * (1 - e) + 20, 0); g.addColorStop(0, 'rgba(255,211,77,0)'); g.addColorStop(1, 'rgba(255,230,150,.9)'); x.fillStyle = g; x.fillRect(RW * (1 - e) - 60, 0, 80, RH); }
    else if (k === 1) { x.globalAlpha = 1 - e; const z = 1 + e * 0.8; x.translate(RW / 2, 640); x.scale(z, z); x.drawImage(prev, -RW / 2, -640); }
    else if (k === 2) { x.beginPath(); x.rect(0, 0, RW, RH); x.arc(RW / 2, 640, e * 900, 0, 7, true); x.clip('evenodd'); x.drawImage(prev, 0, 0); x.restore(); x.save(); x.strokeStyle = `rgba(255,211,77,${1 - e})`; x.lineWidth = 10; x.beginPath(); x.arc(RW / 2, 640, e * 900, 0, 7); x.stroke(); }
    else { x.globalAlpha = 1 - e; x.translate(RW / 2, 640); x.rotate(e * 0.6); x.scale(1 - e * 0.7, 1 - e * 0.7); x.drawImage(prev, -RW / 2, -640); }
    x.restore(); }
  const bab = seg.b !== undefined && nb > 1 ? `Bagian ${seg.b + 1}: ${(ep.topik[seg.b].judul || '').replace(/\*/g, '')}` : '';
  pitaReels(x, ep, t / total, bab.length > 52 ? bab.slice(0, 50) + '…' : bab);
  const sisa = total - t; if (sisa < 0.5) { x.fillStyle = `rgba(0,0,0,${1 - sisa / 0.5})`; x.fillRect(0, 0, RW, RH); }
}
// ---------- suara (Google Cloud Text-to-Speech; Chirp 3 HD = intonasi alami) ----------
async function suaraTTS(teks, key, nama, tempo = 1) {
  const coba = async (voice, rate) => { const body = { input: { text: teks }, voice: { languageCode: 'id-ID', name: voice }, audioConfig: { audioEncoding: 'LINEAR16', sampleRateHertz: 44100, ...(rate ? { speakingRate: rate } : {}) } };
    const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize?key=' + encodeURIComponent(key), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json(); if (!j.audioContent) throw new Error(j.error?.message || 'TTS gagal'); return j.audioContent; };
  let b64; try { b64 = await coba(nama, Math.max(0.8, Math.min(1.25, tempo))); } catch (e) { try { b64 = await coba(nama, 0); } catch (e2) { if (/Wavenet/.test(nama)) throw e2; console.log('Suara', nama, 'gagal (' + e2.message + '), pakai Wavenet'); b64 = await coba('id-ID-Wavenet-A', Math.max(0.8, Math.min(1.25, tempo))); } }
  const buf = Buffer.from(b64, 'base64'); let off = 12, data = buf.subarray(44);            // ambil potongan "data" dari WAV
  while (off < buf.length - 8) { const id = buf.toString('ascii', off, off + 4), sz = buf.readUInt32LE(off + 4); if (id === 'data') { data = buf.subarray(off + 8, off + 8 + sz); break; } off += 8 + sz; }
  return new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + (data.length & ~1)));
}
// ---------- penyedia suara lain: Gemini (gratis, paling mudah) & ElevenLabs (berbayar) ----------
const tidur = ms => new Promise(r => setTimeout(r, ms));
function pcmDariWav(buf) { let off = 12, data = buf.subarray(44), sr = 24000;
  while (off < buf.length - 8) { const id = buf.toString('ascii', off, off + 4), sz = buf.readUInt32LE(off + 4); if (id === 'fmt ') sr = buf.readUInt32LE(off + 12); if (id === 'data') { data = buf.subarray(off + 8, off + 8 + Math.min(sz, buf.length - off - 8)); break; } off += 8 + sz; }
  return { pcm: new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + (data.length & ~1))), sr }; }
function resample(a, dari, ke = 44100) { if (dari === ke) return a; const n = Math.floor(a.length * ke / dari), o = new Int16Array(n);
  for (let i = 0; i < n; i++) { const x = i * dari / ke, j = Math.floor(x), f = x - j; o[i] = (a[j] || 0) * (1 - f) + (a[j + 1] || 0) * f; } return o; }
function rapikan(a, sr) { const th = 500, w = Math.floor(sr * 0.01), pk = (i, j) => { let m = 0; for (let k = i; k < j; k++) { const v = a[k] < 0 ? -a[k] : a[k]; if (v > m) m = v; } return m; }; let s0 = 0, s1 = a.length;   // buang hening di awal/akhir
  while (s0 < a.length - w && pk(s0, s0 + w) < th) s0 += w; while (s1 > s0 + w && pk(s1 - w, s1) < th) s1 -= w;
  return a.slice(Math.max(0, s0 - w * 4), Math.min(a.length, s1 + w * 6)); }
function cariJeda(a, sr) { const w = Math.floor(sr * 0.02), e = []; for (let i = 0; i + w <= a.length; i += w) { let q = 0; for (let k = i; k < i + w; k++) q += a[k] * a[k]; e.push(Math.sqrt(q / w)); }
  const th = Math.max(250, [...e].sort((x, y) => x - y)[Math.floor(e.length * 0.2)] * 2.2), J = []; let mulai = -1;
  e.forEach((v, i) => { if (v < th) { if (mulai < 0) mulai = i; } else { if (mulai >= 0 && i - mulai >= 15) J.push({ a: mulai * w, b: i * w, len: i - mulai }); mulai = -1; } });
  return J; }
function potongAudio(a, sr, teks) {                                    // bagi audio satu potong per adegan, di jeda terpanjang
  const n = teks.length; if (n === 1) return [a];
  let J = cariJeda(a, sr).filter(j => j.a > sr * 0.3 && j.b < a.length - sr * 0.3);
  let titik;
  if (J.length >= n - 1) titik = J.sort((x, y) => y.len - x.len).slice(0, n - 1).sort((x, y) => x.a - y.a).map(j => Math.floor((j.a + j.b) / 2));
  else { console.log(`Jeda suara hanya ${J.length}/${n - 1}, dipotong sebanding panjang teks`); const tot = teks.reduce((q, t) => q + t.length, 0); let c = 0; titik = teks.slice(0, -1).map(t => { c += t.length; return Math.floor(a.length * c / tot); }); }   // cadangan: sebanding panjang teks
  const out = []; let p0 = 0; for (const t of [...titik, a.length]) { out.push(a.subarray(p0, t)); p0 = t; } return out;
}
async function suaraGemini(S, key, nama, tempo) {
  const gaya = 'Narator video edukasi keuangan di media sosial: hangat, antusias, jelas, intonasi naik turun alami seperti orang bercerita' + (tempo < 0.95 ? ', berbicara agak pelan' : tempo > 1.05 ? ', berbicara agak cepat' : ', tempo sedang');
  const teks = S.map(s => ucapan(s.suara)), hasil = new Array(S.length), grup = []; let g = [], len = 0;
  teks.forEach((t, i) => { if (len + t.length > 2200 && g.length) { grup.push(g); g = []; len = 0; } g.push(i); len += t.length; }); if (g.length) grup.push(g);
  for (const [gi, G] of grup.entries()) {
    const isi = G.map(i => teks[i]).join(' <long pause> '), model = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts';
    let b64 = null, err = '';
    for (let coba = 0; coba < 3 && !b64; coba++) {
      if (coba || gi) await tidur(coba ? 25000 : 21000);                 // kuota gratis: 3 permintaan/menit
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', { method: 'POST', headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
        body: JSON.stringify({ model, input: [{ type: 'user_input', content: [{ type: 'text', text: isi, annotations: [{ type: 'speech_metadata', style: gaya }] }] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: nama }] } }) });
      const j = await r.json().catch(() => ({}));
      const cari = o => { if (!o || typeof o !== 'object') return null; if (o.type === 'audio' && o.data) return o.data; if (o.inlineData?.data) return o.inlineData.data; for (const v of Object.values(o)) { const f = cari(v); if (f) return f; } return null; };
      b64 = cari(j); if (!b64) { err = r.status + ' ' + (j.error?.message || JSON.stringify(j).slice(0, 160)); if (r.status !== 429 && r.status < 500) break; }
    }
    if (!b64) throw new Error('Gemini: ' + err);
    const buf = Buffer.from(b64, 'base64'); let { pcm, sr } = buf.toString('ascii', 0, 4) === 'RIFF' ? pcmDariWav(buf) : { pcm: new Int16Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + (buf.length & ~1))), sr: 24000 };
    potongAudio(pcm, sr, G.map(i => teks[i])).forEach((pt, k) => { hasil[G[k]] = resample(rapikan(pt, sr), sr); });
    if (process.env.DEBUG_SUARA) console.log('durasi potongan:', G.map(i => (hasil[i].length / 44100).toFixed(2) + '/' + (teks[i].length * 0.065).toFixed(2)).join(' '));
  }
  return hasil;
}
async function suaraEleven(teks, key, voice, tempo) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, { method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({ text: teks, model_id: process.env.ELEVEN_MODEL || 'eleven_multilingual_v2', voice_settings: { stability: 0.4, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true, speed: Math.max(0.8, Math.min(1.2, tempo)) } }) });
  if (!r.ok) throw new Error('ElevenLabs ' + r.status + ' ' + (await r.text()).slice(0, 160));
  const mp3 = path.join(os.tmpdir(), `el-${process.pid}-${Math.random().toString(36).slice(2)}.mp3`); fs.writeFileSync(mp3, Buffer.from(await r.arrayBuffer()));
  const out = spawnSync(ffmpegPath(), ['-loglevel', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', '44100', '-'], { maxBuffer: 1 << 28 }); fs.unlinkSync(mp3);
  const b = out.stdout; return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~1)));
}
// urutan: ElevenLabs → Gemini → Google Cloud TTS → tanpa suara
async function ambilSuara(S, ctx, tempo) {
  const paralel = async f => { const h = new Array(S.length); let i = 0; await Promise.all([0, 1, 2].map(async () => { while (i < S.length) { const k = i++; h[k] = await f(ucapan(S[k].suara)); } })); return h; };
  const jalur = [];
  if (ctx.elevenKey) jalur.push(['ElevenLabs', () => paralel(t => suaraEleven(t, ctx.elevenKey, ctx.elevenSuara || 'JBFqnCBsd6RMkjVDRZzb', tempo))]);
  if (ctx.geminiKey) jalur.push(['Gemini', () => suaraGemini(S, ctx.geminiKey, ctx.geminiSuara || 'Charon', tempo)]);
  if (ctx.ttsKey) jalur.push(['Google Cloud', () => paralel(t => suaraTTS(t, ctx.ttsKey, ctx.ttsSuara || 'id-ID-Chirp3-HD-Charon', tempo))]);
  for (const [nama, f] of jalur) { try { const h = await f(); if (h.every(a => a && a.length)) { console.log('Suara narator:', nama); return h; } throw new Error('ada potongan suara kosong'); }
    catch (e) { console.log(`Suara ${nama} gagal: ${e.message}`); } }
  if (jalur.length) console.log('Suara gagal, video tanpa suara'); return null;
}
function wavStereo(L, R) {
  const n = L.length, buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(44100, 24); buf.writeUInt32LE(44100 * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i]))), 44 + i * 4); buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i]))), 46 + i * 4); }
  return buf;
}
export async function buatReels(ep, ctx) {
  CV = ctx.CV; LOGO = ctx.LOGO; FONT = ctx.FONT || FONT;
  const ff = ffmpegPath(); if (!CV || !ff) { console.log('Video edukasi dilewati: ffmpeg/canvas tidak ada'); return null; }
  const S = susun(ep), t0 = Date.now(), tempo = Math.max(0.7, Math.min(1.4, +ctx.tempo || 1)); let suara = null;
  suara = await ambilSuara(S, ctx, tempo);
  let t = 0; S.forEach((s, i) => { const kata = String(s.suara).split(/\s+/).length;
    // dengan suara: durasi = panjang suara + jeda napas 1 dtk; tanpa suara: ±2,2 kata/detik (nyaman dibaca di HP) + waktu baca judul
    s.dur = suara ? Math.max(s.min, suara[i].length / 44100 + 0.3 + 1.0 / tempo) : s.jenis === 'adegan' ? Math.max(s.min, Math.min(13, (kata * 0.45 + 1.6) / tempo)) : s.min / Math.min(1, tempo); s.mulai = t; t += s.dur; });
  const total = t, n = Math.round(total * RFPS);
  const SR = 44100, N = Math.floor(total * SR), mus = musik(total, [...ep.id || 'x'].reduce((a, c) => a + c.charCodeAt(0), 0)), L = new Float32Array(N), R = new Float32Array(N);
  const vol = suara ? 0.2 : 0.75; for (let i = 0; i < N && 46 + i * 4 < mus.length; i++) { L[i] = mus.readInt16LE(44 + i * 4) * vol; R[i] = mus.readInt16LE(46 + i * 4) * vol; }
  if (suara) S.forEach((s, k) => { const v = suara[k], o = Math.floor((s.mulai + 0.3) * SR); for (let j = 0; j < v.length && o + j < N; j++) { L[o + j] += v[j]; R[o + j] += v[j]; } });
  const id = process.pid + '-' + Math.random().toString(36).slice(2, 7), wav = path.join(os.tmpdir(), `edu-${id}.wav`), out = path.join(os.tmpdir(), `edu-${id}.mp4`); fs.writeFileSync(wav, wavStereo(L, R));
  const br = Math.max(450, Math.min(1600, Math.floor(44e6 * 8 / total / 1000) - 110));        // jaga < 50 MB (batas bot Telegram)
  const c = CV.createCanvas(RW, RH), x = c.getContext('2d'), lay = CV.createCanvas(RW, RH), prev = CV.createCanvas(RW, RH), st = { si: -1 }; GOYANG = 0;
  const p = spawn(ff, ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${RW}x${RH}`, '-r', String(RFPS), '-i', '-', '-i', wav, '-c:a', 'aac', '-b:a', '96k', '-shortest',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-maxrate', br + 'k', '-bufsize', br * 2 + 'k', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'ignore', 'pipe'] });
  let err = ''; p.stderr.on('data', b => err += b); const selesai = new Promise(r => p.on('close', r));
  for (let i = 0; i < n; i++) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; gambarReels(x, c, lay, prev, st, i / RFPS, ep, S, total);
    if (!p.stdin.write(Buffer.from(x.getImageData(0, 0, RW, RH).data.buffer))) await new Promise(r => p.stdin.once('drain', r)); }
  p.stdin.end(); const code = await selesai;
  if (code !== 0 || !fs.existsSync(out)) { try { fs.unlinkSync(wav); } catch { } console.log('ffmpeg edukasi gagal:', err.slice(0, 300)); return null; }
  const b = fs.readFileSync(out); b.musik = true; b.reels = true; b.durasi = Math.round(total);
  if (b.length > 15.5e6) {                                                                    // salinan kecil untuk WhatsApp (batas ±16 MB)
    const kb = Math.max(150, Math.floor(15e6 * 8 / total / 1000) - 72), o2 = out.replace('.mp4', '-wa.mp4');
    spawnSync(ff, ['-y', '-loglevel', 'error', '-i', out, '-vf', 'scale=540:960', '-c:v', 'libx264', '-preset', 'veryfast', '-b:v', kb + 'k', '-maxrate', kb + 'k', '-bufsize', kb * 2 + 'k', '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', o2]);
    if (fs.existsSync(o2)) { b.wa = fs.readFileSync(o2); fs.unlinkSync(o2); } }
  fs.unlinkSync(out); try { fs.unlinkSync(wav); } catch { }
  console.log(`Video edukasi "${ep.id}": ${(total / 60).toFixed(1)} menit, ${(ep.topik || [ep]).length} topik, ${(b.length / 1e6).toFixed(1)} MB${b.wa ? ` (WA ${(b.wa.length / 1e6).toFixed(1)} MB)` : ''}, render ${((Date.now() - t0) / 1000).toFixed(0)} dtk${suara ? ', dengan suara' : ''}`);
  return b;
}
