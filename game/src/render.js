// render.js — the whole polar night on one canvas: aurora ribbons over a
// fjord, a red ski-plane big in frame, ice rings ahead, and a lit instrument
// panel that reads like it was flown, not pasted on.

export const W = 1280, H = 800, HORIZON = 438, CX = 640;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const persp = z => 60 / (Math.max(0, z) + 60); // 1 at the nose, →0 far away

export function project(G, o) {
  const p = persp(o.z);
  return {
    p,
    x: CX + o.x * 580 * p - G.plane.x * 130 * p,
    y: 408 + ((478 - o.y * 218) - 408) * p,
  };
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

function sky(c, G) {
  const g = c.createLinearGradient(0, 0, 0, HORIZON + 60);
  g.addColorStop(0, '#020b1e'); g.addColorStop(0.45, '#062544');
  g.addColorStop(0.8, '#0a3d57'); g.addColorStop(1, '#12606e');
  c.fillStyle = g; c.fillRect(0, 0, W, HORIZON + 60);
  for (const s of G.scenery.stars) {
    c.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(G.t * 0.7 + s.tw));
    c.fillStyle = '#dff4ff';
    c.beginPath(); c.arc(s.x * W, s.y * H, s.r, 0, 6.29); c.fill();
  }
  c.globalAlpha = 1;
  // Moon with a cold halo, top right.
  const mg = c.createRadialGradient(1092, 96, 8, 1092, 96, 120);
  mg.addColorStop(0, 'rgba(220,240,255,0.55)'); mg.addColorStop(1, 'rgba(220,240,255,0)');
  c.fillStyle = mg; c.fillRect(950, 0, 300, 240);
  c.fillStyle = '#eef7ff'; c.beginPath(); c.arc(1092, 96, 34, 0, 6.29); c.fill();
  c.fillStyle = '#c9dcee';
  for (const [dx, dy, r] of [[-11, -6, 7], [9, 10, 5], [13, -13, 4], [-4, 15, 4]]) {
    c.beginPath(); c.arc(1092 + dx, 96 + dy, r, 0, 6.29); c.fill();
  }
  aurora(c, G);
}

function aurora(c, G) {
  const bands = [
    { base: 74, amp: 44, col: '64,255,170', a: 0.34, sp: 0.16, w: 74 },
    { base: 118, amp: 56, col: '46,220,255', a: 0.26, sp: 0.11, w: 96 },
    { base: 52, amp: 34, col: '255,110,200', a: 0.16, sp: 0.2, w: 44 },
  ];
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const b of bands) {
    for (let layer = 0; layer < 3; layer++) {
      c.beginPath();
      for (let x = -40; x <= W + 40; x += 32) {
        const y = b.base + Math.sin(x * 0.0042 + G.t * b.sp + layer * 0.7) * b.amp
          + Math.sin(x * 0.011 - G.t * b.sp * 1.7) * 13;
        x === -40 ? c.moveTo(x, y) : c.lineTo(x, y);
      }
      for (let x = W + 40; x >= -40; x -= 32) {
        const y = b.base + b.w * (0.55 + layer * 0.34)
          + Math.sin(x * 0.0042 + G.t * b.sp + layer * 0.7) * b.amp
          + Math.sin(x * 0.011 - G.t * b.sp * 1.7) * 13;
        c.lineTo(x, y);
      }
      c.closePath();
      const g = c.createLinearGradient(0, b.base - 30, 0, b.base + b.w + 40);
      g.addColorStop(0, `rgba(${b.col},${b.a})`); g.addColorStop(1, `rgba(${b.col},0)`);
      c.fillStyle = g; c.fill();
    }
    // Vertical rays shimmering down from the ribbon.
    c.strokeStyle = `rgba(${b.col},0.13)`; c.lineWidth = 5;
    for (let x = 30; x < W; x += 46) {
      const y = b.base + Math.sin(x * 0.0042 + G.t * b.sp) * b.amp;
      c.beginPath(); c.moveTo(x, y + 6); c.lineTo(x - 9, y + b.w * (0.9 + 0.3 * Math.sin(G.t + x))); c.stroke();
    }
  }
  c.restore();
}

function mountains(c, G) {
  // Far snow range, then a nearer dark ridge — recognisable terrain, not fog.
  for (const [lift, col, snow] of [[0, '#173d5e', '#cfe8f7'], [46, '#0b2742', '#9fc6de']]) {
    c.beginPath(); c.moveTo(-20, HORIZON + 8);
    G.scenery.peaks.forEach((pk, i) => {
      const x = pk.x * W + (lift ? 34 : 0), top = HORIZON - pk.h * (lift ? 128 : 196) + lift;
      c.lineTo(x - pk.w * W, HORIZON + 8); c.lineTo(x, top); c.lineTo(x + pk.w * W, HORIZON + 8);
      if (i === G.scenery.peaks.length - 1) c.lineTo(W + 20, HORIZON + 8);
    });
    c.closePath(); c.fillStyle = col; c.fill();
    c.fillStyle = snow;
    for (const pk of G.scenery.peaks) {
      const x = pk.x * W + (lift ? 34 : 0), top = HORIZON - pk.h * (lift ? 128 : 196) + lift;
      const capW = pk.w * W * 0.34, capH = (HORIZON + 8 - top) * 0.3;
      c.beginPath(); c.moveTo(x, top); c.lineTo(x + capW, top + capH);
      c.lineTo(x + capW * 0.3, top + capH * 0.72); c.lineTo(x - capW * 0.25, top + capH * 0.9);
      c.lineTo(x - capW, top + capH); c.closePath(); c.fill();
    }
  }
}

function ground(c, G) {
  // Frozen fjord: dark water centre with aurora reflections, snow banks and
  // pine silhouettes rushing past at the edges for speed.
  const g = c.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, '#0d3a52'); g.addColorStop(0.4, '#082a42'); g.addColorStop(1, '#04182c');
  c.fillStyle = g; c.fillRect(0, HORIZON, W, H - HORIZON);
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const y = HORIZON + 12 + ((i * 53 + (G.dist * 2.2) % 53) % 300);
    const wdt = 60 + i * 17, x = CX - wdt / 2 + Math.sin(i * 2.7 + G.t) * 26 - G.plane.x * 60;
    c.fillStyle = i % 3 ? 'rgba(64,255,170,0.10)' : 'rgba(255,110,200,0.08)';
    c.fillRect(x, y, wdt, 3.2);
  }
  c.restore();
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(side < 0 ? 0 : W, HORIZON + 4);
    c.lineTo(CX + side * 210 - G.plane.x * 90, HORIZON + 4);
    c.lineTo(CX + side * 760 - G.plane.x * 190, H);
    c.lineTo(side < 0 ? 0 : W, H);
    c.closePath();
    const sg = c.createLinearGradient(0, HORIZON, 0, H);
    sg.addColorStop(0, '#b9d6e8'); sg.addColorStop(0.35, '#7fa8c4'); sg.addColorStop(1, '#33566f');
    c.fillStyle = sg; c.fill();
  }
  for (const pine of G.scenery.pines) {
    const d = (pine.d + G.dist * 0.0016) % 1;
    const p = 0.12 + d * d * 1.5;
    const x = CX + pine.side * (215 + d * 560) - G.plane.x * 130 * p;
    const y = HORIZON + 14 + d * d * 330;
    const hgt = 66 * p * pine.s;
    c.fillStyle = '#06222e';
    for (let tier = 0; tier < 3; tier++) {
      const wdt = hgt * (0.52 - tier * 0.13), ty = y - hgt * tier * 0.3;
      c.beginPath(); c.moveTo(x - wdt / 2, ty); c.lineTo(x, ty - hgt * 0.52); c.lineTo(x + wdt / 2, ty);
      c.closePath(); c.fill();
    }
    c.fillStyle = 'rgba(220,240,255,0.75)';
    c.beginPath(); c.moveTo(x - hgt * 0.09, y - hgt * 0.86); c.lineTo(x, y - hgt * 1.12);
    c.lineTo(x + hgt * 0.09, y - hgt * 0.86); c.closePath(); c.fill();
  }
  if (G.landing || G.mode === 'win') runway(c, G);
}

function runway(c, G) {
  const p = G.mode === 'win' ? 1 : persp(Math.max(0, G.runwayZ));
  const cx = CX - G.plane.x * 130 * p, topY = HORIZON + 16, botY = HORIZON + 16 + 320 * p;
  const topW = 26 + 60 * p, botW = 90 + 430 * p;
  c.beginPath();
  c.moveTo(cx - topW, topY); c.lineTo(cx + topW, topY);
  c.lineTo(cx + botW, botY); c.lineTo(cx - botW, botY); c.closePath();
  c.fillStyle = '#d7ecf7'; c.fill();
  c.strokeStyle = '#7fb2cf'; c.lineWidth = 2; c.stroke();
  // Centreline dashes + threshold stripes, converging with perspective.
  c.fillStyle = '#e8483f';
  for (let i = 0; i < 7; i++) {
    const f = i / 7, y = topY + (botY - topY) * f, wdt = 3 + 13 * f * p;
    c.fillRect(cx - wdt / 2, y, wdt, 5 + 20 * f * p);
  }
  for (let i = -2; i <= 2; i++) {
    c.fillRect(cx + i * botW * 0.34 - 9 * p, botY - 26 * p, 18 * p, 20 * p);
  }
  // Flare pots: amber dots guiding her in.
  for (let i = 0; i < 8; i++) {
    const f = i / 7, y = topY + (botY - topY) * f, off = topW + (botW - topW) * f + 14;
    for (const s of [-1, 1]) {
      const flick = 0.75 + 0.25 * Math.sin(G.t * 9 + i * 2 + s);
      c.fillStyle = `rgba(255,176,66,${flick})`;
      c.beginPath(); c.arc(cx + s * off, y, 2.5 + 5 * f * p, 0, 6.29); c.fill();
    }
  }
  if (G.mode === 'play') {
    c.font = '700 21px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillStyle = '#ffe9b0';
    c.fillText('❄ FROZEN LAKE STRIP — CENTRE · SLOW · LOW ❄', cx, topY - 16);
  }
}

function spire(c, G, o, s) {
  const gy = HORIZON + 330 * Math.pow(s.p, 1.4);
  const hgt = 300 * o.h * s.p + 26 * s.p, wdt = 86 * s.p + 5;
  const tipX = s.x + 9 * s.p;
  const g = c.createLinearGradient(s.x - wdt, 0, s.x + wdt, 0);
  g.addColorStop(0, '#5d93b5'); g.addColorStop(0.45, '#cfeeff'); g.addColorStop(1, '#3c6d8f');
  c.beginPath();
  c.moveTo(s.x - wdt, gy); c.lineTo(tipX, gy - hgt); c.lineTo(s.x + wdt * 0.82, gy);
  c.lineTo(s.x + wdt * 0.3, gy - hgt * 0.34); c.lineTo(s.x - wdt * 0.18, gy - hgt * 0.2);
  c.closePath(); c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(230,250,255,0.85)'; c.lineWidth = Math.max(1, 2.4 * s.p); c.stroke();
  c.beginPath(); c.moveTo(tipX, gy - hgt); c.lineTo(s.x + wdt * 0.1, gy - hgt * 0.42);
  c.lineTo(s.x - wdt * 0.3, gy); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.stroke();
  if (o.z < 130 && G.mode === 'play') {
    c.fillStyle = '#ff5a4e'; c.font = `800 ${Math.round(15 + 13 * s.p)}px system-ui`;
    c.textAlign = 'center'; c.fillText('▲ ICE', s.x, gy - hgt - 12);
  }
}

function ring(c, G, o, s) {
  const r = 104 * s.p + 7;
  const next = G.nextRingId === o.id;
  const pulse = 1 + 0.035 * Math.sin(G.t * 4 + o.id);
  c.save();
  c.shadowColor = next ? '#ffd24d' : '#37e0c8'; c.shadowBlur = next ? 34 : 16;
  c.lineWidth = Math.max(2.5, 13 * s.p);
  c.strokeStyle = next ? '#ffd24d' : '#2fd8c4';
  c.beginPath(); c.arc(s.x, s.y, r * pulse, 0, 6.29); c.stroke();
  c.lineWidth = Math.max(1.2, 4.5 * s.p); c.strokeStyle = '#fff6d8';
  c.beginPath(); c.arc(s.x, s.y, r * pulse, 0, 6.29); c.stroke();
  c.restore();
  // Guide chevrons + number so the target reads at a glance.
  c.fillStyle = next ? '#ffd24d' : '#2fd8c4';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + G.t * 0.9;
    const x = s.x + Math.cos(a) * r * 1.16, y = s.y + Math.sin(a) * r * 1.16;
    c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2);
    const k = Math.max(4, 13 * s.p);
    c.beginPath(); c.moveTo(-k, k * 0.6); c.lineTo(0, -k * 0.7); c.lineTo(k, k * 0.6);
    c.lineTo(0, k * 0.1); c.closePath(); c.fill(); c.restore();
  }
  c.font = `900 ${Math.round(Math.max(12, 34 * s.p))}px system-ui, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = 'rgba(3,20,36,0.55)';
  c.beginPath(); c.arc(s.x, s.y, Math.max(10, 25 * s.p), 0, 6.29); c.fill();
  c.fillStyle = '#fff6d8'; c.fillText(String(o.n), s.x, s.y + 1);
  c.textBaseline = 'alphabetic';
}

function parcel(c, G, o, s) {
  const k = Math.max(5, 30 * s.p), bob = Math.sin(G.t * 3 + o.id) * 4 * s.p;
  c.save(); c.translate(s.x, s.y + bob); c.rotate(Math.sin(G.t * 2 + o.id) * 0.14);
  c.shadowColor = '#ffb042'; c.shadowBlur = 18;
  c.fillStyle = '#c98a4b'; rr(c, -k, -k * 0.72, k * 2, k * 1.44, k * 0.16); c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = '#7c4f22'; c.lineWidth = Math.max(1.5, k * 0.12);
  c.beginPath(); c.moveTo(-k, 0); c.lineTo(k, 0); c.moveTo(0, -k * 0.72); c.lineTo(0, k * 0.72); c.stroke();
  c.fillStyle = '#fff3d6'; rr(c, -k * 0.42, -k * 0.3, k * 0.84, k * 0.6, 3); c.fill();
  c.fillStyle = '#b33a30'; c.font = `900 ${Math.round(k * 0.62)}px system-ui`;
  c.textAlign = 'center'; c.fillText('✉', 0, k * 0.24);
  c.restore();
}

function plane(c, G) {
  const px = CX + G.plane.x * 335;
  const py = (G.mode === 'win' ? 566 : 486 - G.plane.y * 215) + Math.sin(G.t * 2.2) * 4;
  const bank = G.plane.bank, scale = G.mode === 'win' ? 1.12 : 1;
  // Exhaust puffs + wingtip vapour.
  c.fillStyle = 'rgba(220,240,255,0.35)';
  for (let i = 0; i < 7; i++) {
    const f = ((G.t * 1.6 + i / 7) % 1);
    c.globalAlpha = 0.32 * (1 - f);
    c.beginPath(); c.arc(px + Math.sin(i * 9 + G.t * 3) * 12 - bank * 90 * f, py + 34 + f * 86, 5 + f * 17, 0, 6.29); c.fill();
  }
  c.globalAlpha = 1;
  c.save(); c.translate(px, py); c.rotate(bank); c.scale(scale, scale);
  // Wings: broad, red top, cream underside stripe, roundels.
  for (const s of [-1, 1]) {
    const wg = c.createLinearGradient(0, -16, 0, 30);
    wg.addColorStop(0, '#e8483f'); wg.addColorStop(1, '#a8231c');
    c.beginPath();
    c.moveTo(s * 26, -8); c.lineTo(s * 252, 16 + Math.abs(bank) * -s * 26);
    c.lineTo(s * 258, 34 + Math.abs(bank) * -s * 26); c.lineTo(s * 30, 34);
    c.closePath(); c.fillStyle = wg; c.fill();
    c.strokeStyle = '#6e130e'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#ffe9c9';
    c.beginPath(); c.moveTo(s * 120, 8); c.lineTo(s * 246, 22); c.lineTo(s * 248, 31); c.lineTo(s * 122, 20);
    c.closePath(); c.fill();
    c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(s * 196, 17, 17, 0, 6.29); c.fill();
    c.fillStyle = '#12606e'; c.beginPath(); c.arc(s * 196, 17, 11, 0, 6.29); c.fill();
    c.fillStyle = '#ffd24d'; c.font = '900 15px system-ui'; c.textAlign = 'center';
    c.fillText('✉', s * 196, 22);
    // Struts down to the skis.
    c.strokeStyle = '#3a2c22'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(s * 96, 30); c.lineTo(s * 74, 88); c.stroke();
    c.beginPath(); c.moveTo(s * 40, 34); c.lineTo(s * 74, 88); c.stroke();
    // Ski.
    c.strokeStyle = '#26313c'; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(s * 74 - 58, 96); c.quadraticCurveTo(s * 74 + 52, 98, s * 74 + 72, 80); c.stroke();
    // Nav light.
    c.fillStyle = s < 0 ? '#ff4040' : '#37ff8b';
    c.shadowColor = c.fillStyle; c.shadowBlur = 16;
    c.beginPath(); c.arc(s * 256, 24, 6, 0, 6.29); c.fill(); c.shadowBlur = 0;
  }
  // Fuselage, seen from behind-above: tapered body, cream cheatline.
  const fg = c.createLinearGradient(-44, 0, 44, 0);
  fg.addColorStop(0, '#9c1f18'); fg.addColorStop(0.5, '#f0564a'); fg.addColorStop(1, '#9c1f18');
  c.beginPath();
  c.moveTo(0, -74); c.bezierCurveTo(40, -66, 47, -6, 38, 52);
  c.bezierCurveTo(30, 92, 14, 104, 0, 104);
  c.bezierCurveTo(-14, 104, -30, 92, -38, 52);
  c.bezierCurveTo(-47, -6, -40, -66, 0, -74);
  c.closePath(); c.fillStyle = fg; c.fill();
  c.strokeStyle = '#6e130e'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#ffe9c9'; rr(c, -39, 34, 78, 15, 7); c.fill();
  // Tailplane + fin with a gold aurora swirl.
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(s * 14, 78); c.lineTo(s * 104, 96); c.lineTo(s * 106, 110); c.lineTo(s * 16, 100);
    c.closePath(); c.fillStyle = '#c93329'; c.fill(); c.strokeStyle = '#6e130e'; c.lineWidth = 2.5; c.stroke();
  }
  c.beginPath(); c.moveTo(-7, 58); c.quadraticCurveTo(0, 6, 10, 52); c.lineTo(12, 96); c.lineTo(-10, 96);
  c.closePath(); c.fillStyle = '#e8483f'; c.fill(); c.stroke();
  c.strokeStyle = '#ffd24d'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-4, 84); c.quadraticCurveTo(9, 66, -3, 52); c.quadraticCurveTo(-9, 42, 3, 34); c.stroke();
  // Canopy glass with aurora reflected in it, pilot silhouette, scarf.
  const cg = c.createLinearGradient(0, -64, 0, 6);
  cg.addColorStop(0, '#bdf3ff'); cg.addColorStop(0.55, '#2b7ea6'); cg.addColorStop(1, '#0d3a52');
  c.beginPath(); c.ellipse(0, -30, 27, 38, 0, 0, 6.29); c.fillStyle = cg; c.fill();
  c.strokeStyle = '#5e130e'; c.lineWidth = 3.5; c.stroke();
  c.fillStyle = 'rgba(64,255,170,0.5)';
  c.beginPath(); c.ellipse(-8, -48, 15, 8, -0.5, 0, 6.29); c.fill();
  c.fillStyle = '#14242f';
  c.beginPath(); c.arc(0, -22, 13, 0, 6.29); c.fill();           // helmet
  rr(c, -15, -12, 30, 22, 9); c.fill();                          // shoulders
  c.fillStyle = '#ffd24d'; rr(c, -13, -27, 26, 7, 3.5); c.fill(); // goggle strap
  c.strokeStyle = '#ffd24d'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(8, -6);
  c.quadraticCurveTo(34 + Math.sin(G.t * 7) * 7, 6, 30 + Math.sin(G.t * 7 + 1.4) * 11, 30);
  c.stroke();
  // Mail sacks lashed behind the seat.
  for (const s of [-1, 1]) {
    c.fillStyle = '#c98a4b';
    c.beginPath(); c.ellipse(s * 27, 44, 17, 21, s * 0.25, 0, 6.29); c.fill();
    c.strokeStyle = '#7c4f22'; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#fff3d6'; c.font = '900 14px system-ui'; c.textAlign = 'center';
    c.fillText('✉', s * 27, 49);
  }
  c.fillStyle = '#fff6d8'; c.font = '900 19px system-ui'; c.textAlign = 'center';
  c.fillText('AP-9', 0, 76);
  c.restore();
  return { px, py };
}

function dial(c, x, y, r, frac, label, value, unit, col) {
  c.fillStyle = '#0a1c2c'; c.beginPath(); c.arc(x, y, r, 0, 6.29); c.fill();
  c.strokeStyle = '#8fb8cf'; c.lineWidth = 2.5; c.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    c.strokeStyle = i % 5 === 0 ? '#eaf6ff' : '#5d7d92'; c.lineWidth = i % 5 === 0 ? 2.6 : 1.4;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    c.lineTo(x + Math.cos(a) * (r - (i % 5 === 0 ? 15 : 11)), y + Math.sin(a) * (r - (i % 5 === 0 ? 15 : 11)));
    c.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  c.strokeStyle = col; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13)); c.stroke();
  c.fillStyle = '#eaf6ff'; c.beginPath(); c.arc(x, y, 4.5, 0, 6.29); c.fill();
  c.textAlign = 'center';
  c.fillStyle = '#9fc6de'; c.font = '700 10.5px system-ui'; c.fillText(label, x, y + 21);
  c.fillStyle = '#ffffff'; c.font = '900 19px system-ui'; c.fillText(value, x, y + 41);
  c.fillStyle = '#9fc6de'; c.font = '700 9.5px system-ui'; c.fillText(unit, x, y + r + 15);
}

function hud(c, G) {
  // Top strip: score, rings, leg.
  c.fillStyle = 'rgba(3,18,32,0.72)'; rr(c, 18, 16, 560, 58, 14); c.fill();
  c.strokeStyle = 'rgba(127,216,255,0.5)'; c.lineWidth = 1.6; c.stroke();
  c.textAlign = 'left'; c.fillStyle = '#ffd24d'; c.font = '900 27px system-ui';
  c.fillText(`✉ ${G.score.toLocaleString('en-US')}`, 38, 55);
  c.fillStyle = '#eaf6ff'; c.font = '800 19px system-ui';
  c.fillText(`◎ RINGS ${G.ringsGot}/${G.ringsNeed}`, 232, 54);
  if (G.combo > 1) { c.fillStyle = '#37ff8b'; c.fillText(`COMBO ×${G.combo}`, 404, 54); }
  c.fillStyle = 'rgba(3,18,32,0.72)'; rr(c, 742, 16, 520, 58, 14); c.fill();
  c.strokeStyle = 'rgba(127,216,255,0.5)'; c.stroke();
  c.textAlign = 'right'; c.fillStyle = '#eaf6ff'; c.font = '900 20px system-ui';
  c.fillText(G.legName, 1242, 42);
  c.fillStyle = '#9fc6de'; c.font = '700 15px system-ui';
  const mm = String(Math.floor(G.time / 60)), ss = String(Math.floor(G.time % 60)).padStart(2, '0');
  c.fillText(`⏱ ${mm}:${ss}   ·   WIND ${G.wind >= 0 ? '→' : '←'} ${Math.abs(Math.round(G.wind * 40))} KT`, 1242, 64);
  // Centre message.
  if (G.msg && G.msgT > 0) {
    c.globalAlpha = clamp(G.msgT, 0, 1);
    c.textAlign = 'center'; c.font = '900 34px system-ui';
    c.fillStyle = 'rgba(3,18,32,0.65)';
    const wdt = c.measureText(G.msg).width + 44;
    rr(c, CX - wdt / 2, 96, wdt, 52, 14); c.fill();
    c.fillStyle = G.msgCol || '#ffe9b0'; c.fillText(G.msg, CX, 133);
    c.globalAlpha = 1;
  }
  // Instrument panel.
  const py = 646;
  const pg = c.createLinearGradient(0, py, 0, H);
  pg.addColorStop(0, 'rgba(10,32,50,0.94)'); pg.addColorStop(1, 'rgba(4,16,28,0.97)');
  c.fillStyle = pg; rr(c, 0, py, W, H - py + 20, 22); c.fill();
  c.strokeStyle = 'rgba(127,216,255,0.55)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, py + 2); c.lineTo(W, py + 2); c.stroke();
  dial(c, 118, py + 66, 47, G.speed / 220, 'AIRSPEED', String(Math.round(G.speed)), 'KNOTS', '#ffd24d');
  dial(c, 278, py + 66, 47, G.alt / 4000, 'ALTITUDE', String(Math.round(G.alt / 10) * 10), 'FEET', '#37e0c8');
  // Heading tape.
  c.fillStyle = '#0a1c2c'; rr(c, 392, py + 24, 496, 62, 12); c.fill();
  c.strokeStyle = '#8fb8cf'; c.lineWidth = 2; c.stroke();
  c.save(); rr(c, 392, py + 24, 496, 62, 12); c.clip();
  c.textAlign = 'center';
  const base = Math.round(G.heading / 10) * 10;
  for (let d = -60; d <= 60; d += 10) {
    const hdg = ((base + d) % 360 + 360) % 360;
    const x = CX + (base + d - G.heading) * 4.1;
    const label = hdg === 0 ? 'N' : hdg === 90 ? 'E' : hdg === 180 ? 'S' : hdg === 270 ? 'W' : String(hdg / 10).padStart(2, '0');
    c.fillStyle = 'NSEW'.includes(label) ? '#ffd24d' : '#cfe8f7';
    c.font = `900 ${'NSEW'.includes(label) ? 24 : 17}px system-ui`;
    c.fillText(label, x, py + 58);
    c.fillRect(x - 1, py + 66, 2, 10);
  }
  c.restore();
  c.fillStyle = '#ff5a4e';
  c.beginPath(); c.moveTo(CX - 9, py + 24); c.lineTo(CX + 9, py + 24); c.lineTo(CX, py + 40); c.closePath(); c.fill();
  c.fillStyle = '#9fc6de'; c.font = '700 11px system-ui'; c.textAlign = 'center';
  c.fillText(`HEADING ${String(Math.round(G.heading)).padStart(3, '0')}°`, CX, py + 104);
  // Hull + fuel bars.
  const bar = (x, y, frac, label, col) => {
    c.textAlign = 'left'; c.fillStyle = '#9fc6de'; c.font = '800 12.5px system-ui';
    c.fillText(label, x, y - 6);
    c.fillStyle = '#0a1c2c'; rr(c, x, y, 238, 19, 9); c.fill();
    c.strokeStyle = '#8fb8cf'; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = col; if (frac > 0.01) { rr(c, x + 2.5, y + 2.5, 233 * clamp(frac, 0, 1), 14, 7); c.fill(); }
    c.fillStyle = '#fff'; c.font = '900 13px system-ui'; c.textAlign = 'right';
    c.fillText(`${Math.round(clamp(frac, 0, 1) * 100)}%`, x + 232, y + 15);
  };
  bar(958, py + 40, G.hull / 100, '❤ HULL', G.hull > 45 ? '#37ff8b' : G.hull > 22 ? '#ffb042' : '#ff5a4e');
  bar(958, py + 92, G.fuel / 100, '⛽ FUEL', G.fuel > 30 ? '#37e0c8' : '#ff5a4e');
  // Controls reminder, small but legible.
  c.textAlign = 'left'; c.fillStyle = '#7fa8c4'; c.font = '700 13.5px system-ui';
  c.fillText('←→↑↓ / WASD fly · mouse steer · SPACE boost · SHIFT throttle', 392, py + 138);
  c.textAlign = 'right'; c.fillText('P pause · M mute · H help', 1246, py + 138);
  if (G.hull <= 25 && G.mode === 'play' && Math.sin(G.t * 6) > 0) {
    c.textAlign = 'center'; c.fillStyle = '#ff5a4e'; c.font = '900 24px system-ui';
    c.fillText('⚠ HULL CRITICAL — FIND A PARCEL OR LAND SOFT ⚠', CX, 176);
  }
}

function panel(c, x, y, w, h) {
  c.fillStyle = 'rgba(3,18,32,0.82)'; rr(c, x, y, w, h, 20); c.fill();
  c.strokeStyle = 'rgba(127,216,255,0.65)'; c.lineWidth = 2.2; c.stroke();
}

function titleScreen(c, G) {
  panel(c, 56, 120, 600, 452);
  c.textAlign = 'left';
  c.fillStyle = '#37ff8b'; c.font = '900 21px system-ui';
  c.fillText('✉ POLAR NIGHT MAIL SERVICE ✉', 92, 172);
  c.fillStyle = '#ffffff'; c.font = '900 74px system-ui';
  c.fillText('AURORA', 88, 244);
  c.fillStyle = '#ffd24d'; c.fillText('POSTAL', 88, 318);
  c.fillStyle = '#cfe8f7'; c.font = '600 20px system-ui';
  c.fillText('Fly the red ski-plane AP-9 through the ice rings,', 92, 360);
  c.fillText('dodge the ridge spires, and land the mail on the', 92, 388);
  c.fillText('frozen lake — all under a dancing aurora.', 92, 416);
  c.font = '800 18px system-ui'; c.fillStyle = '#eaf6ff';
  c.fillText('◎ 3 legs · 18 rings · 1 frozen-lake landing', 92, 458);
  c.fillStyle = '#ffb042';
  c.fillText('✉ Parcels refuel you · combos multiply ring points', 92, 488);
  c.fillStyle = '#0a2c1e'; rr(c, 92, 508, 396, 46, 12); c.fill();
  c.strokeStyle = '#37ff8b'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#37ff8b'; c.font = '900 21px system-ui';
  c.fillText('▶  PRESS ENTER / CLICK TO FLY', 110, 538);
  c.fillStyle = '#7fa8c4'; c.font = '700 15px system-ui';
  c.fillText('←→↑↓ or WASD · mouse steer · SPACE boost · SHIFT throttle', 92, 640);
}

function endScreen(c, G, won) {
  panel(c, 330, 104, 620, 448);
  c.textAlign = 'center';
  c.fillStyle = won ? '#37ff8b' : '#ff5a4e'; c.font = '900 25px system-ui';
  c.fillText(won ? '✉ MAIL DELIVERED ✉' : '✉ MAIL DOWN IN THE SNOW ✉', CX, 162);
  c.fillStyle = '#ffffff'; c.font = '900 58px system-ui';
  c.fillText(won ? 'PERFECT LANDING!' : 'FORCED LANDING', CX, 226);
  c.fillStyle = '#cfe8f7'; c.font = '600 20px system-ui';
  c.fillText(won
    ? 'The skis kiss the ice, the village lights come on,'
    : 'The aurora watches over a very bent ski-plane.', CX, 266);
  c.fillText(won ? 'and every letter is home before dawn.' : 'The letters will thaw out by spring. Probably.', CX, 294);
  const rows = [
    ['FINAL SCORE', G.score.toLocaleString('en-US')],
    ['RINGS THREADED', `${G.ringsTotal} / 18`],
    ['BEST COMBO', `×${G.bestCombo}`],
    ['FLIGHT TIME', `${Math.floor(G.time / 60)}:${String(Math.floor(G.time % 60)).padStart(2, '0')}`],
    ['HULL REMAINING', `${Math.max(0, Math.round(G.hull))}%`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 340 + i * 33;
    c.textAlign = 'left'; c.fillStyle = '#9fc6de'; c.font = '800 17px system-ui'; c.fillText(k, 440, y);
    c.textAlign = 'right'; c.fillStyle = '#ffd24d'; c.font = '900 21px system-ui'; c.fillText(v, 840, y);
  });
  c.textAlign = 'center'; c.fillStyle = '#37ff8b'; c.font = '900 21px system-ui';
  c.fillText('▶ PRESS ENTER TO FLY AGAIN', CX, 528);
}

export function draw(c, G) {
  c.save();
  if (G.shake > 0) c.translate((Math.sin(G.t * 61) * G.shake), Math.cos(G.t * 53) * G.shake * 0.7);
  sky(c, G);
  mountains(c, G);
  ground(c, G);
  // Far objects first so near rings overlap the spires behind them.
  const visible = G.objects.filter(o => !o.done && o.z > -30 && o.z < 430)
    .sort((a, b) => b.z - a.z);
  for (const o of visible) {
    const s = project(G, o);
    if (o.kind === 'spire') spire(c, G, o, s);
    else if (o.kind === 'ring') ring(c, G, o, s);
    else parcel(c, G, o, s);
  }
  // Snow streaks at speed.
  if (G.mode === 'play' && G.speed > 120) {
    c.strokeStyle = 'rgba(230,248,255,0.5)'; c.lineWidth = 2.4;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.29, r0 = 190 + ((G.dist * 3 + i * 97) % 330);
      const x = CX + Math.cos(a) * r0 * 1.5, y = 372 + Math.sin(a) * r0 * 0.72;
      c.beginPath(); c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 15); c.stroke();
    }
  }
  plane(c, G);
  c.restore();
  if (G.mode === 'title') titleScreen(c, G);
  else if (G.mode === 'win') endScreen(c, G, true);
  else if (G.mode === 'loss') endScreen(c, G, false);
  else {
    hud(c, G);
    if (G.mode === 'pause' || G.help) {
      panel(c, 390, 210, 500, 300);
      c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '900 40px system-ui';
      c.fillText(G.help ? 'HOW TO FLY' : '⏸ PAUSED', CX, 272);
      c.fillStyle = '#cfe8f7'; c.font = '600 19px system-ui';
      const lines = G.help
        ? ['←→ / A D — bank across the fjord', '↑↓ / W S — climb and dive',
           'Mouse — steer toward the pointer', 'SPACE — boost (burns fuel)',
           'SHIFT / CTRL — throttle up / down', 'Thread gold rings, dodge ▲ ICE spires,',
           'grab ✉ parcels, land centred, slow and low.']
        : ['The mail can wait a moment.', 'Press P or ENTER to keep flying.'];
      lines.forEach((l, i) => c.fillText(l, CX, 320 + i * 30));
    }
  }
  if (G.flash > 0) {
    c.fillStyle = `rgba(255,70,50,${G.flash * 0.32})`; c.fillRect(0, 0, W, H);
  }
}
