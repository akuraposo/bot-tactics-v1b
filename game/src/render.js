// Canvas rendering: animated sea, hex islands, chibi pirates & ghosts, FX.
import { HEX, hexToPixel, key, dist } from './hex.js';
import { alive } from './units.js';

export function hexPath(ctx, x, y, size) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 180 * (60 * i - 30);
    const px = x + size * Math.cos(a), py = y + size * Math.sin(a);
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}
const TILE = {
  '.': ['#f7dc8f', '#eec96e'], 'g': ['#7ec850', '#5da83c'], 'p': ['#4e9e4e', '#3a7d3a'],
  'f': ['#c9b8a3', '#a68f74'], '~': ['#5ec8d8', '#3aa8c4'], 'D': ['#1479b8', '#0b5a8f'],
  'r': ['#e07a5f', '#c45a41'], '#': ['#8d99ae', '#6c7a8d'],
};
function seeded(q, r, n) { const x = Math.sin(q * 127.1 + r * 311.7 + n * 74.7) * 43758.5453; return x - Math.floor(x); }

export function drawSea(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#0a4d7a'); g.addColorStop(0.55, '#0e6ba8'); g.addColorStop(1, '#083a5e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = (seeded(i, 3, 1) * 1400 + t * (8 + i % 5 * 3)) % 1400 - 60;
    const y = 70 + seeded(i, 7, 2) * 630;
    const w = 16 + seeded(i, 1, 3) * 26;
    ctx.beginPath(); ctx.arc(x, y, w, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
  // sun + clouds
  ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(1215, 62, 30, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,10,0.25)'; ctx.beginPath(); ctx.arc(1215, 62, 46, 0, 7); ctx.fill();
  // decorative ghost galleon + compass rose fill the open sea
  ctx.save(); ctx.translate(150 + Math.sin(t * 0.7) * 6, 648 + Math.sin(t * 1.3) * 3);
  ctx.fillStyle = 'rgba(10,30,50,0.75)';
  ctx.beginPath(); ctx.moveTo(-62, 0); ctx.lineTo(62, 0); ctx.lineTo(44, 24); ctx.lineTo(-44, 24); ctx.closePath(); ctx.fill();
  ctx.fillRect(-3, -78, 5, 78); ctx.fillRect(-46, -58, 4, 58); ctx.fillRect(40, -58, 4, 58);
  ctx.fillStyle = 'rgba(200,240,255,0.5)';
  for (const [mx, my, w] of [[0, -74, 52], [-44, -54, 36], [42, -54, 36]]) {
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(mx + w, my + 16, mx, my + 34); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(2, -78); ctx.lineTo(26, -71); ctx.lineTo(2, -64); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(880, 650); ctx.strokeStyle = 'rgba(255,214,10,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(255,214,10,0.65)';
  for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2 + t * 0.05);
    ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(6, 0); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill(); ctx.restore(); }
  ctx.font = '900 14px system-ui'; ctx.textAlign = 'center'; ctx.fillText('N', 0, -40);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i++) {
    const x = ((seeded(i, 9, 4) * 1500 + t * 6) % 1500) - 100, y = 26 + seeded(i, 5, 5) * 46;
    ctx.beginPath(); ctx.ellipse(x, y, 42, 13, 0, 0, 7); ctx.ellipse(x + 30, y + 4, 30, 10, 0, 0, 7); ctx.fill();
  }
}
function drawTileDecor(ctx, ch, x, y, q, r, t) {
  if (ch === 'p') { // palm trees
    for (let i = 0; i < 2; i++) {
      const px = x - 14 + i * 26, py = y + 12;
      ctx.strokeStyle = '#7f4f24'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + 4, py - 18, px + 9, py - 30); ctx.stroke();
      ctx.fillStyle = '#2fbf71';
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI * 0.95 + k * 0.44 + Math.sin(t * 1.4 + q + k) * 0.05;
        ctx.save(); ctx.translate(px + 9, py - 30); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(13, 0, 14, 4.2, 0, 0, 7); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = '#6a4c13'; ctx.beginPath(); ctx.arc(px + 7, py - 27, 3.4, 0, 7); ctx.arc(px + 12, py - 26, 3.4, 0, 7); ctx.fill();
    }
  } else if (ch === 'f') { // fort walls + flag
    ctx.fillStyle = '#8a7358'; ctx.fillRect(x - 24, y - 6, 48, 20);
    ctx.fillStyle = '#6e5a44';
    for (let i = 0; i < 4; i++) ctx.fillRect(x - 24 + i * 13, y - 14, 8, 9);
    ctx.strokeStyle = '#4a3721'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x, y - 36); ctx.stroke();
    ctx.fillStyle = '#e63946'; ctx.beginPath();
    ctx.moveTo(x, y - 36); ctx.lineTo(x + 17 + Math.sin(t * 5 + q) * 2, y - 31); ctx.lineTo(x, y - 26); ctx.fill();
    ctx.fillStyle = '#3d2c1a'; ctx.fillRect(x - 6, y + 2, 12, 12);
  } else if (ch === 'r') { // coral reef
    ctx.fillStyle = '#ff8fa3';
    for (let i = 0; i < 4; i++) { const px = x - 18 + seeded(q, r, i) * 36, py = y - 6 + seeded(q, r, i + 9) * 20;
      ctx.beginPath(); ctx.arc(px, py, 4 + seeded(q, r, i + 3) * 4, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ffd6e0'; ctx.beginPath(); ctx.arc(x + 8, y + 8, 3, 0, 7); ctx.arc(x - 12, y + 2, 2.6, 0, 7); ctx.fill();
  } else if (ch === '#') { // rock
    ctx.fillStyle = '#77879b'; ctx.beginPath();
    ctx.moveTo(x - 22, y + 16); ctx.lineTo(x - 8, y - 20); ctx.lineTo(x + 8, y - 12); ctx.lineTo(x + 22, y + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9fb0c3'; ctx.beginPath();
    ctx.moveTo(x - 8, y - 20); ctx.lineTo(x + 8, y - 12); ctx.lineTo(x + 2, y + 8); ctx.lineTo(x - 10, y + 2); ctx.closePath(); ctx.fill();
  } else if (ch === 'g' || ch === '.') {
    ctx.fillStyle = ch === 'g' ? 'rgba(255,255,255,0.5)' : 'rgba(180,130,40,0.55)';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - 20 + seeded(q, r, i) * 40, y - 14 + seeded(q, r, i + 5) * 28, 2.2, 0, 7); ctx.fill(); }
  } else if (ch === '~' || ch === 'D') {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
    const off = Math.sin(t * 2 + q * 1.3 + r) * 4;
    ctx.beginPath(); ctx.arc(x - 10 + off, y + 4, 11, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 12 - off, y - 8, 8, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  }
}
export function drawBoard(ctx, state, t) {
  // island drop shadow
  ctx.save(); ctx.translate(0, 10); ctx.fillStyle = 'rgba(3,40,66,0.45)';
  for (let r = 0; r < 7; r++) for (let q = 0; q < 9; q++) {
    const p = hexToPixel(q, r); hexPath(ctx, p.x, p.y, HEX - 1); ctx.fill();
  }
  ctx.restore();
  const reach = state.reachCosts, sel = state.selected;
  for (let r = 0; r < 7; r++) for (let q = 0; q < 9; q++) {
    const ch = state.map[r][q], p = hexToPixel(q, r);
    const [c1, c2] = TILE[ch];
    const g = ctx.createLinearGradient(p.x, p.y - HEX, p.x, p.y + HEX);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    hexPath(ctx, p.x, p.y, HEX - 1.5); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
    drawTileDecor(ctx, ch, p.x, p.y, q, r, t);
    // movement highlight
    if (reach && reach.has(key(q, r)) && !(sel && sel.q === q && sel.r === r)) {
      hexPath(ctx, p.x, p.y, HEX - 4);
      ctx.fillStyle = 'rgba(255,214,10,0.26)'; ctx.fill();
      ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = '#7a5b00'; ctx.beginPath(); ctx.arc(p.x, p.y + 24, 3.4, 0, 7); ctx.fill();
    }
    // attack-range tint on enemy hexes
    if (sel && state.phase === 'player' && !sel.acted) {
      const foe = state.units.find(u => alive(u) && u.side === 'ghost' && u.q === q && u.r === r);
      const d = dist(sel, { q, r });
      if (foe && d >= sel.minRange && d <= sel.range) {
        hexPath(ctx, p.x, p.y, HEX - 4);
        ctx.fillStyle = 'rgba(230,57,70,0.4)'; ctx.fill();
        ctx.strokeStyle = '#e63946'; ctx.lineWidth = 3; ctx.stroke();
      }
    }
    if (state.hover && state.hover.q === q && state.hover.r === r) {
      hexPath(ctx, p.x, p.y, HEX - 2.5); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    }
  }
  // AoE splash preview
  if (state.splashPreview) for (const h of state.splashPreview) {
    const p = hexToPixel(h.q, h.r);
    hexPath(ctx, p.x, p.y, HEX - 3); ctx.fillStyle = 'rgba(244,132,31,0.5)'; ctx.fill();
    ctx.strokeStyle = '#f4841f'; ctx.lineWidth = 3; ctx.stroke();
  }
  // path preview dots
  if (state.pathPreview && state.pathPreview.length > 1) {
    ctx.fillStyle = '#fff';
    for (const h of state.pathPreview.slice(1)) { const p = hexToPixel(h.q, h.r);
      ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 7); ctx.fill();
      ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke(); }
  }
}
export function drawUnit(ctx, u, t, opts = {}) {
  const p = hexToPixel(u.q, u.r);
  const bob = Math.sin(t * 2.6 + u.bobSeed) * 2.2;
  const ghost = u.side === 'ghost';
  const big = u.kind === 'kraken' ? 1.55 : u.kind === 'brute' ? 1.22 : u.kind === 'tentacle' ? 1.3 : 1;
  const x = p.x, y = p.y + 16 + bob * 0.4;
  // base ring
  ctx.beginPath(); ctx.ellipse(x, p.y + 24, 24 * big, 8 * big, 0, 0, 7);
  ctx.fillStyle = ghost ? 'rgba(120,40,180,0.55)' : 'rgba(20,90,40,0.5)'; ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffd60a' : ghost ? '#c77dff' : '#7bf1a8';
  ctx.lineWidth = opts.selected ? 4 : 2.4; ctx.stroke();
  if (u.acted && u.side === 'crew') { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, p.y + 24, 24, 8, 0, 0, 7); ctx.fill(); }
  ctx.save(); ctx.translate(x, y); ctx.scale(big, big);
  if (ghost) ctx.globalAlpha = 0.92;
  const flash = u.flash > 0;
  if (u.kind === 'tentacle' || u.kind === 'kraken') {
    // writhing tentacles
    for (let i = -1; i <= 1; i++) {
      ctx.strokeStyle = flash ? '#fff' : u.color; ctx.lineWidth = 13 - Math.abs(i) * 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(i * 14, 8);
      ctx.quadraticCurveTo(i * 20 + Math.sin(t * 3 + i * 2 + u.bobSeed) * 8, -18, i * 12 + Math.sin(t * 4 + i) * 10, -38 - (i === 0 ? 12 : 0));
      ctx.stroke();
      ctx.fillStyle = '#e0aaff';
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(i * 15 + Math.sin(t * 3 + k) * 4, -8 - k * 12, 3, 0, 7); ctx.fill(); }
    }
    if (u.kind === 'kraken') { // angry eyes + beak
      ctx.fillStyle = '#240046'; ctx.beginPath(); ctx.ellipse(0, -26, 17, 14, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffea00';
      ctx.beginPath(); ctx.arc(-7, -29, 4.4, 0, 7); ctx.arc(7, -29, 4.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(-7, -29, 2, 0, 7); ctx.arc(7, -29, 2, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ffea00'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-12, -37); ctx.lineTo(-3, -33); ctx.moveTo(12, -37); ctx.lineTo(3, -33); ctx.stroke();
    }
  } else if (u.kind === 'turret') {
    ctx.fillStyle = flash ? '#fff' : '#8a6d3b'; ctx.fillRect(-13, -8, 26, 18);
    ctx.fillStyle = '#5e4a26'; ctx.fillRect(-16, 8, 32, 6);
    ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(0, -12, 10, 0, 7); ctx.fill();
    ctx.fillRect(4, -16, 20, 7);
    ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(0, -12, 4, 0, 7); ctx.fill();
  } else {
    // body coat
    ctx.fillStyle = flash ? '#ffffff' : u.color;
    ctx.beginPath(); ctx.moveTo(-13, 10); ctx.quadraticCurveTo(-14, -14, 0, -15);
    ctx.quadraticCurveTo(14, -14, 13, 10); ctx.closePath(); ctx.fill();
    // decorative ghost galleon + compass rose fill the open sea
  ctx.save(); ctx.translate(150 + Math.sin(t * 0.7) * 6, 648 + Math.sin(t * 1.3) * 3);
  ctx.fillStyle = 'rgba(10,30,50,0.75)';
  ctx.beginPath(); ctx.moveTo(-62, 0); ctx.lineTo(62, 0); ctx.lineTo(44, 24); ctx.lineTo(-44, 24); ctx.closePath(); ctx.fill();
  ctx.fillRect(-3, -78, 5, 78); ctx.fillRect(-46, -58, 4, 58); ctx.fillRect(40, -58, 4, 58);
  ctx.fillStyle = 'rgba(200,240,255,0.5)';
  for (const [mx, my, w] of [[0, -74, 52], [-44, -54, 36], [42, -54, 36]]) {
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(mx + w, my + 16, mx, my + 34); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(2, -78); ctx.lineTo(26, -71); ctx.lineTo(2, -64); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(880, 650); ctx.strokeStyle = 'rgba(255,214,10,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(255,214,10,0.65)';
  for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2 + t * 0.05);
    ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(6, 0); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill(); ctx.restore(); }
  ctx.font = '900 14px system-ui'; ctx.textAlign = 'center'; ctx.fillText('N', 0, -40);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-2.5, -13, 5, 20); // shirt stripe
    ctx.fillStyle = '#3d2c1a'; ctx.fillRect(-13, 3, 26, 5); // belt
    ctx.fillStyle = '#ffd60a'; ctx.fillRect(-3, 3, 6, 5); // buckle
    // head
    ctx.fillStyle = ghost ? '#e8fbff' : '#f2c29b';
    ctx.beginPath(); ctx.arc(0, -24, 11, 0, 7); ctx.fill();
    if (ghost) { ctx.fillStyle = 'rgba(120,220,255,0.35)'; ctx.beginPath(); ctx.arc(0, -24, 13, 0, 7); ctx.fill(); }
    // eyes
    ctx.fillStyle = ghost ? '#073b4c' : '#222';
    ctx.beginPath(); ctx.arc(-4, -24, 1.8, 0, 7); ctx.arc(4, -24, 1.8, 0, 7); ctx.fill();
    ctx.strokeStyle = ghost ? '#073b4c' : '#8a5a33'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, -20, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    if (u.kind === 'shipwright') { ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.ellipse(0, -16, 7, 5, 0, 0, 7); ctx.fill(); } // beard
    // hat
    ctx.fillStyle = u.hat;
    if (u.kind === 'captain' || u.kind === 'ghost' || u.kind === 'brute') { // tricorn
      ctx.beginPath(); ctx.ellipse(0, -33, 16, 5.5, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -34, 9, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(0, -38, 3, 0, 7); ctx.fill();
    } else if (u.kind === 'tidecaller') { // hood + shell
      ctx.beginPath(); ctx.arc(0, -26, 13.5, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(11, -18); ctx.lineTo(-11, -18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd6e0'; ctx.beginPath(); ctx.arc(10, -34, 4, 0, 7); ctx.fill();
    } else { // bandana
      ctx.beginPath(); ctx.arc(0, -27, 11.5, Math.PI, 0); ctx.fill();
      ctx.fillRect(-11.5, -29, 23, 4);
      ctx.beginPath(); ctx.moveTo(11, -27); ctx.lineTo(18, -18 + Math.sin(t * 4 + u.bobSeed) * 2); ctx.lineTo(12, -20); ctx.fill();
    }
    // weapon (right hand)
    ctx.save(); ctx.translate(14, -4); ctx.rotate(Math.sin(t * 2.2 + u.bobSeed) * 0.12 - 0.3);
    if (u.weapon === 'cutlass') {
      ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -12, 8, -24); ctx.stroke();
      ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 1, 5, 0, 7); ctx.stroke();
    } else if (u.weapon === 'cannon') {
      ctx.fillStyle = '#2b2d42'; ctx.fillRect(-2, -7, 22, 11);
      ctx.beginPath(); ctx.arc(20, -1.5, 6.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(20, -1.5, 3.6, 0, 7); ctx.fill();
    } else if (u.weapon === 'staff') {
      ctx.strokeStyle = '#7f4f24'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(3, -26); ctx.stroke();
      ctx.fillStyle = '#4cc9f0'; ctx.beginPath(); ctx.arc(3, -30, 6 + Math.sin(t * 4) * 1.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#caf0f8'; ctx.beginPath(); ctx.arc(3, -30, 2.6, 0, 7); ctx.fill();
    } else if (u.weapon === 'hammer') {
      ctx.strokeStyle = '#7f4f24'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(6, -14); ctx.stroke();
      ctx.fillStyle = '#8d99ae'; ctx.fillRect(0, -22, 14, 9);
    } else if (u.weapon === 'musket') {
      ctx.strokeStyle = '#5e4a26'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(16, -16); ctx.stroke();
      ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(12, -12); ctx.lineTo(22, -22); ctx.stroke();
    } else if (u.weapon === 'anchor') {
      ctx.strokeStyle = '#495867'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 8); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 2, 11, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
  // HP bar + level pips
  if (opts.noHp) return;
  const w = 46 * big, hx = x - w / 2, hy = p.y - 52 * big + bob * 0.4;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(hx - 1, hy - 1, w + 2, 9);
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#51cf66' : frac > 0.25 ? '#ffd43b' : '#ff6b6b';
  ctx.fillRect(hx, hy, w * frac, 7);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(u.hp + '/' + u.maxHp, x, hy + 7);
  if (u.side === 'crew' && u.kind !== 'turret') {
    ctx.fillStyle = '#ffd60a'; ctx.font = 'bold 11px system-ui';
    ctx.fillText('Lv' + u.level, x, hy - 4);
  }
  if (opts.selected) { // bouncing arrow
    ctx.fillStyle = '#ffd60a';
    const ay = hy - 22 + Math.sin(t * 6) * 4;
    ctx.beginPath(); ctx.moveTo(x - 9, ay); ctx.lineTo(x + 9, ay); ctx.lineTo(x, ay + 12); ctx.closePath(); ctx.fill();
  }
}
export function drawFx(ctx, state, dt) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.font = `900 ${f.size}px system-ui`;
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
