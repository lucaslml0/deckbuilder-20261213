// EMBERFALL ARCHIVE — canvas renderer. All art is procedural: gradients,
// silhouettes and glyphs drawn in code. No images, no fonts, no network.

import { CARDS, RELICS, NODE_META, cardDef } from './data.js';
import { G, reachable, nodeById, foePos, livingFoes } from './engine.js';

export const W = 1280, H = 720;
export let hits = [];       // clickable regions rebuilt every frame
export const mouse = { x: -99, y: -99 };

const INK = '#f3e5c8', DIM = '#b8a888', GOLD = '#ffd98a', RED = '#ff7a6b', BLUE = '#9fd8ff';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color || INK;
  ctx.font = (weight || '') + ' ' + size + 'px Georgia, "Times New Roman", serif';
  ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size, color, lh) {
  ctx.font = size + 'px Georgia, serif'; ctx.fillStyle = color; ctx.textAlign = 'center';
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}
function hit(x, y, w, h, action, data) { hits.push({ x, y, w, h, action, data }); }
const hovered = (x, y, w, h) => mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;

function button(ctx, x, y, w, h, label, action, data, opts) {
  const o = opts || {};
  const hov = hovered(x, y, w, h) && !o.disabled;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, o.disabled ? '#3a342c' : hov ? '#8a4a22' : '#5e3418');
  g.addColorStop(1, o.disabled ? '#2a2620' : hov ? '#6e3814' : '#45250f');
  rr(ctx, x, y, w, h, 10); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = o.disabled ? '#554c3e' : GOLD; ctx.lineWidth = hov ? 2.5 : 1.5; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, o.size || 19, o.disabled ? '#8a7f6a' : INK, 'center', 'bold');
  if (!o.disabled) hit(x, y, w, h, action, data);
}

// ------------------------------------------------------------- icon glyphs
export function icon(ctx, kind, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.09); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const u = s / 2;
  switch (kind) {
    case 'flame': case 'inferno': case 'pyre':
      ctx.beginPath(); ctx.moveTo(0, -u);
      ctx.bezierCurveTo(u * 0.8, -u * 0.2, u * 0.6, u * 0.7, 0, u);
      ctx.bezierCurveTo(-u * 0.6, u * 0.7, -u * 0.8, -u * 0.2, 0, -u); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,200,0.85)';
      ctx.beginPath(); ctx.ellipse(0, u * 0.35, u * 0.28, u * 0.42, 0, 0, 7); ctx.fill(); break;
    case 'shield':
      ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(u * 0.8, -u * 0.6); ctx.lineTo(u * 0.8, u * 0.2);
      ctx.quadraticCurveTo(u * 0.8, u * 0.8, 0, u); ctx.quadraticCurveTo(-u * 0.8, u * 0.8, -u * 0.8, u * 0.2);
      ctx.lineTo(-u * 0.8, -u * 0.6); ctx.closePath(); ctx.fill(); break;
    case 'candle':
      ctx.fillRect(-u * 0.32, -u * 0.1, u * 0.64, u * 1.05);
      ctx.beginPath(); ctx.ellipse(0, -u * 0.55, u * 0.22, u * 0.42, 0, 0, 7); ctx.fill(); break;
    case 'quill':
      ctx.beginPath(); ctx.moveTo(-u * 0.7, u); ctx.quadraticCurveTo(-u * 0.6, -u * 0.7, u * 0.8, -u);
      ctx.quadraticCurveTo(u * 0.5, u * 0.4, -u * 0.7, u); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.moveTo(-u * 0.7, u); ctx.lineTo(u * 0.7, -u * 0.9); ctx.stroke(); break;
    case 'blade': case 'poker':
      ctx.beginPath(); ctx.moveTo(u * 0.7, -u); ctx.lineTo(u * 0.15, u * 0.35); ctx.lineTo(-u * 0.1, u * 0.1);
      ctx.lineTo(u * 0.35, -u * 0.85); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-u * 0.55, u * 0.55); ctx.lineTo(u * 0.3, -u * 0.05); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 0.7, u); ctx.lineTo(-u * 0.3, u * 0.6); ctx.stroke(); break;
    case 'twin':
      icon(ctx, 'blade', -u * 0.35, 0, s * 0.8, color); icon(ctx, 'blade', u * 0.35, 0, s * 0.8, color); break;
    case 'book':
      rr(ctx, -u * 0.75, -u * 0.9, u * 1.5, u * 1.8, 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,245,220,0.92)'; ctx.fillRect(-u * 0.42, -u * 0.68, u * 0.95, u * 1.36);
      ctx.strokeStyle = 'rgba(90,55,20,0.65)'; ctx.lineWidth = Math.max(1.5, s * 0.045);
      for (let i = 0; i < 3; i++) { ctx.beginPath();
        ctx.moveTo(-u * 0.28, -u * 0.4 + i * u * 0.4); ctx.lineTo(u * 0.38, -u * 0.4 + i * u * 0.4); ctx.stroke(); }
      break;
    case 'lantern': case 'bell':
      ctx.beginPath(); ctx.moveTo(-u * 0.55, u * 0.7); ctx.quadraticCurveTo(-u * 0.55, -u * 0.6, 0, -u * 0.75);
      ctx.quadraticCurveTo(u * 0.55, -u * 0.6, u * 0.55, u * 0.7); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, u * 0.9, u * 0.18, 0, 7); ctx.fill(); break;
    case 'tear':
      ctx.beginPath(); ctx.moveTo(-u * 0.6, -u); ctx.lineTo(u * 0.6, -u); ctx.lineTo(u * 0.25, -u * 0.2);
      ctx.lineTo(u * 0.6, u * 0.3); ctx.lineTo(u * 0.2, u); ctx.lineTo(-u * 0.6, u); ctx.closePath(); ctx.fill(); break;
    case 'wave':
      for (let i = -1; i <= 1; i++) { ctx.beginPath();
        ctx.arc(-u * 0.45, i * u * 0.55, u * 0.45, Math.PI * 0.9, Math.PI * 1.9);
        ctx.arc(u * 0.45, i * u * 0.55, u * 0.45, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke(); } break;
    case 'shelf':
      for (let i = 0; i < 3; i++) { ctx.fillRect(-u * 0.85, -u * 0.75 + i * u * 0.62, u * 1.7, u * 0.14);
        for (let j = 0; j < 4; j++) ctx.fillRect(-u * 0.75 + j * u * 0.42, -u * 1.0 + i * u * 0.62, u * 0.26, u * 0.26); } break;
    case 'cards':
      ctx.save(); ctx.rotate(-0.25); rr(ctx, -u * 0.7, -u * 0.85, u * 1.1, u * 1.6, 5); ctx.fill(); ctx.restore();
      ctx.save(); ctx.rotate(0.25); rr(ctx, -u * 0.4, -u * 0.85, u * 1.1, u * 1.6, 5);
      ctx.globalAlpha = 0.75; ctx.fill(); ctx.restore(); break;
    case 'bird':
      ctx.beginPath(); ctx.moveTo(-u, u * 0.5); ctx.quadraticCurveTo(-u * 0.2, -u, u * 0.5, -u * 0.7);
      ctx.lineTo(u, -u * 0.35); ctx.lineTo(u * 0.55, -u * 0.2);
      ctx.quadraticCurveTo(u * 0.4, u * 0.6, -u * 0.3, u * 0.8); ctx.closePath(); ctx.fill(); break;
    case 'ink': case 'drop':
      ctx.beginPath(); ctx.moveTo(0, -u); ctx.bezierCurveTo(u * 0.75, 0, u * 0.6, u, 0, u);
      ctx.bezierCurveTo(-u * 0.6, u, -u * 0.75, 0, 0, -u); ctx.fill(); break;
    case 'heart':
      ctx.beginPath(); ctx.moveTo(0, u * 0.85);
      ctx.bezierCurveTo(-u * 1.1, 0, -u * 0.55, -u, 0, -u * 0.35);
      ctx.bezierCurveTo(u * 0.55, -u, u * 1.1, 0, 0, u * 0.85); ctx.fill(); break;
    case 'rune':
      ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(u * 0.7, 0); ctx.lineTo(0, u); ctx.lineTo(-u * 0.7, 0);
      ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, u * 0.22, 0, 7); ctx.fill(); break;
    case 'eye':
      ctx.beginPath(); ctx.moveTo(-u, 0); ctx.quadraticCurveTo(0, -u * 0.95, u, 0);
      ctx.quadraticCurveTo(0, u * 0.95, -u, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, u * 0.34, 0, 7); ctx.fill(); break;
    case 'skull':
      ctx.beginPath(); ctx.arc(0, -u * 0.15, u * 0.75, 0, 7); ctx.fill();
      ctx.fillRect(-u * 0.4, u * 0.35, u * 0.8, u * 0.5);
      ctx.fillStyle = 'rgba(20,12,8,0.9)';
      ctx.beginPath(); ctx.arc(-u * 0.3, -u * 0.1, u * 0.17, 0, 7); ctx.arc(u * 0.3, -u * 0.1, u * 0.17, 0, 7); ctx.fill(); break;
    case 'coin':
      ctx.beginPath(); ctx.arc(0, 0, u * 0.85, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(90,55,10,0.8)'; ctx.beginPath(); ctx.arc(0, 0, u * 0.55, 0, 7); ctx.stroke();
      text(ctx, 'B', 0, 1, s * 0.55, 'rgba(90,55,10,0.9)', 'center', 'bold'); break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, u * 0.7, 0, 7); ctx.fill();
  }
  ctx.restore();
}

// --------------------------------------------------------------- backdrop
function backdrop(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#171021'); g.addColorStop(0.45, '#2b1626'); g.addColorStop(1, '#471f16');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Moonlit smoke bands.
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = 'rgba(255,170,90,' + (0.03 + i * 0.012) + ')';
    ctx.beginPath(); ctx.ellipse(W * (0.2 + i * 0.17), 90 + i * 46, 340, 42, 0, 0, 7); ctx.fill();
  }
  // The tower silhouette, right side, windows lit.
  ctx.fillStyle = '#120b18';
  ctx.beginPath(); ctx.moveTo(1050, H); ctx.lineTo(1085, 150); ctx.lineTo(1120, 90); ctx.lineTo(1160, 150);
  ctx.lineTo(1195, H); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(120, H); ctx.lineTo(150, 260); ctx.lineTo(180, 210); ctx.lineTo(210, 260);
  ctx.lineTo(235, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 26; i++) {
    const wx = 1092 + ((i * 53) % 84), wy = 180 + ((i * 97) % 480);
    const flick = 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7);
    ctx.fillStyle = 'rgba(255,' + Math.floor(150 + 60 * flick) + ',60,' + (0.5 * flick + 0.25) + ')';
    ctx.fillRect(wx, wy, 9, 13);
  }
  // Rising embers (deterministic paths, animated by time).
  for (let i = 0; i < 70; i++) {
    const speed = 14 + (i % 7) * 5;
    const ex = (i * 173.3 + Math.sin(t * 0.7 + i) * 22) % W;
    const ey = H - ((i * 61.7 + t * speed) % (H + 40));
    ctx.fillStyle = 'rgba(255,' + (140 + (i % 5) * 22) + ',70,' + (0.25 + (i % 4) * 0.16) + ')';
    ctx.beginPath(); ctx.arc(ex, ey, 1.4 + (i % 3), 0, 7); ctx.fill();
  }
  // Floor glow.
  const fg = ctx.createRadialGradient(W / 2, H + 60, 60, W / 2, H + 60, 780);
  fg.addColorStop(0, 'rgba(255,110,40,0.30)'); fg.addColorStop(1, 'rgba(255,110,40,0)');
  ctx.fillStyle = fg; ctx.fillRect(0, H - 260, W, 260);
}

function topBar(ctx) {
  if (G.screen === 'title') return;
  ctx.fillStyle = 'rgba(10,6,14,0.72)'; ctx.fillRect(0, 0, W, 52);
  ctx.strokeStyle = 'rgba(255,217,138,0.35)'; ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(W, 52); ctx.stroke();
  icon(ctx, 'heart', 34, 26, 26, RED);
  text(ctx, G.hp + ' / ' + G.maxHp, 56, 27, 20, INK, 'left', 'bold');
  // HP bar
  rr(ctx, 150, 18, 150, 15, 7); ctx.fillStyle = '#3a2028'; ctx.fill();
  rr(ctx, 150, 18, 150 * Math.max(0, G.hp / G.maxHp), 15, 7); ctx.fillStyle = '#c9403a'; ctx.fill();
  icon(ctx, 'coin', 345, 26, 26, GOLD);
  text(ctx, G.gold + ' Brass', 368, 27, 20, GOLD, 'left', 'bold');
  text(ctx, 'Floor ' + Math.max(1, G.floor) + ' of 9', 540, 27, 18, DIM, 'left');
  // Relics
  G.relics.forEach((r, i) => {
    const x = 800 + i * 42;
    ctx.beginPath(); ctx.arc(x, 26, 17, 0, 7);
    ctx.fillStyle = 'rgba(70,45,20,0.9)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.2; ctx.stroke();
    icon(ctx, RELICS[r].icon, x, 26, 22, GOLD);
    if (hovered(x - 17, 9, 34, 34)) {
      rr(ctx, x - 110, 56, 220, 58, 8); ctx.fillStyle = 'rgba(16,10,20,0.95)'; ctx.fill();
      ctx.strokeStyle = GOLD; ctx.stroke();
      text(ctx, RELICS[r].name, x, 72, 15, GOLD, 'center', 'bold');
      wrap(ctx, RELICS[r].text, x, 94, 205, 13, INK, 16);
    }
  });
  button(ctx, W - 168, 8, 150, 36, 'Deck (' + G.deck.length + ')  [D]', 'deck', null, { size: 16 });
}

function messageBar(ctx) {
  if (!G.message || G.screen === 'title') return;
  if (G.screen === 'combat') { // above the fray, clear of the hand
    rr(ctx, 290, 56, 700, 30, 8);
    ctx.fillStyle = 'rgba(10,6,14,0.66)'; ctx.fill();
    text(ctx, G.message, W / 2, 72, 15.5, '#e8d9b8', 'center', 'italic');
    return;
  }
  rr(ctx, 190, H - 40, W - 380, 32, 8);
  ctx.fillStyle = 'rgba(10,6,14,0.66)'; ctx.fill();
  text(ctx, G.message, W / 2, H - 23, 16, '#e8d9b8', 'center', 'italic');
}

// -------------------------------------------------------------------- cards
export function drawCard(ctx, inst, x, y, w, opts) {
  const o = opts || {};
  const def = cardDef(inst);
  const h = w * 1.42;
  const playable = o.playable !== false;
  ctx.save();
  if (o.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(o.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = o.lift ? 22 : 10; ctx.shadowOffsetY = o.lift ? 12 : 5;
  const hue = def.hue;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'hsl(' + hue + ',42%,' + (playable ? 30 : 20) + '%)');
  g.addColorStop(0.55, 'hsl(' + hue + ',38%,' + (playable ? 19 : 13) + '%)');
  g.addColorStop(1, 'hsl(' + hue + ',45%,' + (playable ? 13 : 9) + '%)');
  rr(ctx, x, y, w, h, 12); ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = def.up ? '#ffe9a8' : def.rarity === 'rare' ? GOLD : 'rgba(243,229,200,0.65)';
  ctx.lineWidth = o.lift ? 3 : 2; ctx.stroke();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 9);
  ctx.strokeStyle = 'rgba(255,240,210,0.22)'; ctx.lineWidth = 1; ctx.stroke();
  // Name banner
  text(ctx, def.name, x + w / 2, y + h * 0.085, Math.max(13, w * 0.105), INK, 'center', 'bold');
  // Art window
  const ax = x + w * 0.09, ay = y + h * 0.15, aw = w * 0.82, ah = h * 0.36;
  const ag = ctx.createRadialGradient(ax + aw / 2, ay + ah / 2, 6, ax + aw / 2, ay + ah / 2, aw * 0.75);
  ag.addColorStop(0, 'hsl(' + hue + ',75%,52%)'); ag.addColorStop(1, 'hsl(' + hue + ',60%,16%)');
  rr(ctx, ax, ay, aw, ah, 8); ctx.fillStyle = ag; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke();
  // rays behind glyph
  ctx.save(); rr(ctx, ax, ay, aw, ah, 8); ctx.clip();
  ctx.strokeStyle = 'rgba(255,245,215,0.18)'; ctx.lineWidth = 5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    ctx.beginPath(); ctx.moveTo(ax + aw / 2, ay + ah / 2);
    ctx.lineTo(ax + aw / 2 + Math.cos(a) * aw, ay + ah / 2 + Math.sin(a) * aw); ctx.stroke();
  }
  ctx.restore();
  icon(ctx, def.art, ax + aw / 2, ay + ah / 2, ah * 0.78, 'rgba(255,246,222,0.96)');
  // Type ribbon
  const typeLabel = def.type.toUpperCase() + (def.exhaust ? ' · EXHAUST' : '');
  rr(ctx, x + w * 0.18, y + h * 0.525, w * 0.64, h * 0.075, 6);
  ctx.fillStyle = def.type === 'attack' ? '#7c2a20' : def.type === 'power' ? '#4a2a72' : '#1f4a5e'; ctx.fill();
  text(ctx, typeLabel, x + w / 2, y + h * 0.565, Math.max(10, w * 0.072), '#ffeecf', 'center', 'bold');
  // Rules text
  wrap(ctx, def.text, x + w / 2, y + h * 0.68, w * 0.84, Math.max(12, w * 0.092), playable ? INK : '#9a8d76', w * 0.115);
  // Cost orb (candlelight)
  const cx = x + 4, cy = y + 4, cr = w * 0.135;
  const cg = ctx.createRadialGradient(cx - cr * 0.3, cy - cr * 0.3, 2, cx, cy, cr);
  cg.addColorStop(0, '#fff3c4'); cg.addColorStop(0.6, '#ffb347'); cg.addColorStop(1, '#c25e14');
  ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 7); ctx.fillStyle = cg; ctx.fill();
  ctx.strokeStyle = '#5e3418'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(def.cost), cx, cy + 1, cr * 1.15, '#40200a', 'center', 'bold');
  if (o.keyHint) text(ctx, o.keyHint, x + w - 12, y + 14, 13, 'rgba(255,240,210,0.75)', 'center', 'bold');
  if (o.price !== undefined) {
    rr(ctx, x + w * 0.22, y + h + 8, w * 0.56, 30, 8);
    ctx.fillStyle = o.affordable ? 'rgba(70,45,20,0.95)' : 'rgba(50,30,30,0.95)'; ctx.fill();
    ctx.strokeStyle = o.affordable ? GOLD : RED; ctx.stroke();
    icon(ctx, 'coin', x + w * 0.36, y + h + 23, 20, GOLD);
    text(ctx, String(o.price), x + w * 0.58, y + h + 24, 17, o.affordable ? GOLD : RED, 'center', 'bold');
  }
  ctx.restore();
  return h;
}

// --------------------------------------------------------------------- foes
function drawFoe(ctx, foe, t) {
  const { x, y } = foePos(foe);
  const s = foe.boss ? 150 : foe.elite ? 118 : 96;
  const bob = Math.sin(t * 2 + foe.slot * 1.6) * 5;
  const flash = t - foe.flash < 0.16;
  const body = flash ? '#ffffff' : 'hsl(' + foe.hue + ',45%,' + (foe.dead ? 12 : 30) + '%)';
  const dark = flash ? '#ffd9d0' : 'hsl(' + foe.hue + ',50%,17%)';
  ctx.save(); ctx.translate(x, y + bob);
  if (foe.dead) ctx.globalAlpha = 0.28;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.78 - bob, s * 0.62, 14, 0, 0, 7); ctx.fill();
  const sh = foe.shape;
  ctx.fillStyle = body; ctx.strokeStyle = dark; ctx.lineWidth = 3;
  if (sh === 'hound' || sh === 'serpent' || sh === 'leech') {
    ctx.beginPath(); ctx.ellipse(0, s * 0.25, s * 0.72, s * 0.42, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-s * 0.62, -s * 0.12, s * 0.34, 0, 7); ctx.fill(); ctx.stroke();
    // ears / fins
    ctx.beginPath(); ctx.moveTo(-s * 0.8, -s * 0.4); ctx.lineTo(-s * 0.95, -s * 0.85); ctx.lineTo(-s * 0.5, -s * 0.45); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.45, -s * 0.42); ctx.lineTo(-s * 0.4, -s * 0.88); ctx.lineTo(-s * 0.18, -s * 0.45); ctx.closePath(); ctx.fill();
    // legs / coils
    for (let i = 0; i < 3; i++) { ctx.fillRect(-s * 0.5 + i * s * 0.42, s * 0.55, s * 0.16, s * 0.3); }
    // tail flame
    icon(ctx, 'flame', s * 0.78, -s * 0.15 + Math.sin(t * 6) * 4, s * 0.42, '#ff9a3d');
  } else if (sh === 'moth' || sh === 'wraith') {
    const flap = Math.sin(t * 7 + foe.slot) * 0.35;
    for (const dir of [-1, 1]) {
      ctx.save(); ctx.rotate(dir * (0.5 + flap * 0.4));
      ctx.beginPath(); ctx.ellipse(dir * s * 0.55, -s * 0.25, s * 0.55, s * 0.26, dir * -0.5, 0, 7);
      ctx.fillStyle = 'hsla(' + foe.hue + ',60%,55%,0.55)'; ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.72);
    ctx.bezierCurveTo(s * 0.5, -s * 0.4, s * 0.42, s * 0.5, s * 0.2, s * 0.75);
    ctx.lineTo(0, s * 0.5); ctx.lineTo(-s * 0.2, s * 0.75);
    ctx.bezierCurveTo(-s * 0.42, s * 0.5, -s * 0.5, -s * 0.4, 0, -s * 0.72); ctx.fill(); ctx.stroke();
  } else {
    // Humanoid-ish: imp, golem, ringer, knight, archivist.
    ctx.beginPath(); ctx.moveTo(-s * 0.45, s * 0.78);
    ctx.quadraticCurveTo(-s * 0.55, -s * 0.1, -s * 0.3, -s * 0.42);
    ctx.lineTo(s * 0.3, -s * 0.42);
    ctx.quadraticCurveTo(s * 0.55, -s * 0.1, s * 0.45, s * 0.78);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -s * 0.62, s * 0.3, 0, 7); ctx.fill(); ctx.stroke();
    // horns / crown / helm crest
    ctx.fillStyle = dark;
    if (sh === 'imp' || sh === 'archivist') {
      for (const dir of [-1, 1]) { ctx.beginPath();
        ctx.moveTo(dir * s * 0.2, -s * 0.82); ctx.quadraticCurveTo(dir * s * 0.55, -s * 1.05, dir * s * 0.5, -s * 0.62);
        ctx.quadraticCurveTo(dir * s * 0.32, -s * 0.78, dir * s * 0.2, -s * 0.82); ctx.fill(); }
    } else if (sh === 'knight') {
      ctx.fillRect(-s * 0.06, -s * 1.12, s * 0.12, s * 0.35);
      icon(ctx, 'flame', 0, -s * 1.18, s * 0.4, '#ff9a3d');
    } else if (sh === 'ringer') {
      icon(ctx, 'bell', s * 0.62, -s * 0.15, s * 0.55, GOLD);
    } else if (sh === 'golem') {
      ctx.strokeStyle = 'rgba(255,240,210,0.5)'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) { ctx.beginPath();
        ctx.moveTo(-s * 0.4, -s * 0.25 + i * s * 0.26); ctx.lineTo(s * 0.4, -s * 0.25 + i * s * 0.26); ctx.stroke(); }
    }
    // arms
    ctx.strokeStyle = body; ctx.lineWidth = s * 0.16; ctx.lineCap = 'round';
    const swing = Math.sin(t * 2.4 + foe.slot) * s * 0.08;
    ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.25); ctx.lineTo(-s * 0.72, s * 0.28 + swing); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.4, -s * 0.25); ctx.lineTo(s * 0.72, s * 0.28 - swing); ctx.stroke();
    if (sh === 'archivist') icon(ctx, 'book', s * 0.72, s * 0.34, s * 0.36, '#b34e0e');
    if (sh === 'knight') icon(ctx, 'blade', s * 0.8, s * 0.1, s * 0.62, '#e8ecf4');
  }
  // Eyes
  if (!foe.dead) {
    const ey = (sh === 'hound' || sh === 'serpent' || sh === 'leech') ? -s * 0.18 : -s * 0.62;
    const ex = (sh === 'hound' || sh === 'serpent' || sh === 'leech') ? -s * 0.62 : 0;
    ctx.fillStyle = '#ffd23d';
    ctx.shadowColor = '#ff9a3d'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(ex - s * 0.12, ey, s * 0.045 + 1.5, 0, 7); ctx.arc(ex + s * 0.12, ey, s * 0.045 + 1.5, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    // grin
    ctx.strokeStyle = 'rgba(255,210,120,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ex, ey + s * 0.1, s * 0.13, 0.25, Math.PI - 0.25); ctx.stroke();
  }
  ctx.restore();

  // Name, HP bar, block, statuses, intent — below/above the sprite.
  const bw = foe.boss ? 230 : 168;
  text(ctx, foe.name, x, y + s * 0.95, foe.boss ? 20 : 16, foe.dead ? DIM : INK, 'center', 'bold');
  rr(ctx, x - bw / 2, y + s * 0.95 + 14, bw, 16, 7); ctx.fillStyle = '#33161c'; ctx.fill();
  rr(ctx, x - bw / 2, y + s * 0.95 + 14, bw * Math.max(0, foe.hp / foe.maxHp), 16, 7);
  ctx.fillStyle = foe.hp / foe.maxHp > 0.35 ? '#c9403a' : '#ff5a3d'; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; rr(ctx, x - bw / 2, y + s * 0.95 + 14, bw, 16, 7); ctx.stroke();
  text(ctx, foe.hp + ' / ' + foe.maxHp, x, y + s * 0.95 + 23, 13, '#fff', 'center', 'bold');
  if (foe.block > 0) { icon(ctx, 'shield', x - bw / 2 - 4, y + s * 0.95 + 22, 30, BLUE);
    text(ctx, String(foe.block), x - bw / 2 - 4, y + s * 0.95 + 23, 14, '#10304a', 'center', 'bold'); }
  const st = [];
  if (foe.str) st.push(['STR ' + foe.str, GOLD]);
  if (foe.burn) st.push(['Burn ' + foe.burn, '#ff9a3d']);
  if (foe.vuln) st.push(['Vuln ' + foe.vuln, '#c9a7ff']);
  if (foe.weak) st.push(['Weak ' + foe.weak, '#8fe3c8']);
  st.forEach(([label, color], i) => {
    const sx = x - (st.length - 1) * 38 + i * 76;
    rr(ctx, sx - 35, y + s * 0.95 + 38, 70, 20, 9); ctx.fillStyle = 'rgba(12,8,16,0.8)'; ctx.fill();
    text(ctx, label, sx, y + s * 0.95 + 49, 12.5, color, 'center', 'bold');
  });
  if (!foe.dead && foe.intent) drawIntent(ctx, foe, x, y - s * 1.32 + bob);
  if (!foe.dead) hit(x - s * 0.8, y - s, s * 1.6, s * 1.9, 'target', foe.slot);
}

function drawIntent(ctx, foe, x, y) {
  const m = foe.intent;
  let glyph = 'blade', label = '', color = RED;
  if (m.kind === 'attack' || m.kind === 'attackDebuff') {
    let dmg = m.dmg + foe.str;
    if (foe.weak > 0) dmg = Math.floor(dmg * 0.75);
    label = dmg + (m.hits ? ' x' + m.hits : '');
    if (m.vuln || m.weak) { glyph = 'rune'; color = '#c9a7ff'; }
  } else if (m.kind === 'defend') { glyph = 'shield'; label = '+' + m.block; color = BLUE; }
  else if (m.kind === 'buff') { glyph = 'flame'; label = 'STR +' + m.str; color = GOLD; }
  else { glyph = 'eye'; label = m.weak ? 'Weak ' + m.weak : 'Vuln ' + m.vuln; color = '#c9a7ff'; }
  const w = 104;
  rr(ctx, x - w / 2, y - 19, w, 38, 19);
  ctx.fillStyle = 'rgba(14,8,18,0.88)'; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
  icon(ctx, glyph, x - w / 2 + 24, y, 26, color);
  text(ctx, label, x + 14, y + 1, 17, color, 'center', 'bold');
  if (hovered(x - w / 2, y - 19, w, 38)) {
    rr(ctx, x - 130, y - 78, 260, 50, 8); ctx.fillStyle = 'rgba(16,10,20,0.96)'; ctx.fill();
    ctx.strokeStyle = color; ctx.stroke();
    text(ctx, foe.name + ' intends: ' + m.label, x, y - 62, 15, INK, 'center', 'bold');
    text(ctx, intentWords(m), x, y - 42, 13.5, DIM, 'center');
  }
}
function intentWords(m) {
  if (m.kind === 'attack') return 'Attack for ' + m.dmg + (m.hits ? ' x' + m.hits : '') + (m.heal ? ', heal ' + m.heal : '');
  if (m.kind === 'attackDebuff') return 'Attack ' + m.dmg + ' and afflict you';
  if (m.kind === 'defend') return 'Gain ' + m.block + ' Block';
  if (m.kind === 'buff') return 'Gain ' + m.str + ' Strength';
  return 'Afflict you: ' + [m.weak ? 'Weak ' + m.weak : '', m.vuln ? 'Vulnerable ' + m.vuln : ''].filter(Boolean).join(', ');
}

// ------------------------------------------------------------------- player
function drawPlayer(ctx, t) {
  const c = G.combat;
  const shakeX = t - G.shake < 0.25 ? Math.sin(t * 90) * 6 : 0;
  const x = 250 + shakeX, y = 345;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(x, y + 108, 74, 15, 0, 0, 7); ctx.fill();
  // Lantern glow
  const lg = ctx.createRadialGradient(x + 78, y - 30, 4, x + 78, y - 30, 150);
  lg.addColorStop(0, 'rgba(255,190,90,0.5)'); lg.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x + 78, y - 30, 150, 0, 7); ctx.fill();
  // Cloak
  const cg = ctx.createLinearGradient(x, y - 110, x, y + 110);
  cg.addColorStop(0, '#2e5e6e'); cg.addColorStop(1, '#16303e');
  ctx.fillStyle = cg; ctx.strokeStyle = '#0d1f28'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 58, y + 108);
  ctx.quadraticCurveTo(x - 66, y - 30, x - 26, y - 78);
  ctx.lineTo(x + 26, y - 78);
  ctx.quadraticCurveTo(x + 66, y - 30, x + 58, y + 108);
  ctx.quadraticCurveTo(x, y + 88, x - 58, y + 108); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Scarf + satchel of pages
  ctx.fillStyle = '#c25e14'; rr(ctx, x - 30, y - 72, 60, 18, 8); ctx.fill();
  ctx.fillStyle = '#6e4a22'; rr(ctx, x - 62, y + 18, 44, 52, 7); ctx.fill();
  ctx.fillStyle = '#f3e5c8'; rr(ctx, x - 56, y + 8, 32, 26, 3); ctx.fill();
  icon(ctx, 'flame', x - 40, y + 21, 18, '#c25e14');
  // Head + hood + hair
  ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(x, y - 98, 27, 0, 7); ctx.fill();
  ctx.fillStyle = '#234a5a';
  ctx.beginPath(); ctx.arc(x, y - 104, 33, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 33, y - 104); ctx.lineTo(x - 40, y - 52); ctx.lineTo(x - 18, y - 66); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 33, y - 104); ctx.lineTo(x + 40, y - 52); ctx.lineTo(x + 18, y - 66); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2415';
  ctx.beginPath(); ctx.arc(x - 10, y - 98, 3.2, 0, 7); ctx.arc(x + 10, y - 98, 3.2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y - 88, 8, 0.3, Math.PI - 0.3); ctx.stroke();
  // Arm + lantern
  ctx.strokeStyle = '#2e5e6e'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 42, y - 40); ctx.lineTo(x + 76, y - 18); ctx.stroke();
  const sway = Math.sin(t * 2.2) * 4;
  icon(ctx, 'lantern', x + 82 + sway, y + 8, 52, GOLD);
  ctx.fillStyle = 'rgba(255,220,150,0.9)';
  ctx.beginPath(); ctx.arc(x + 82 + sway, y + 6, 7 + Math.sin(t * 9) * 1.5, 0, 7); ctx.fill();
  // Name + HP + block + statuses
  text(ctx, 'Wren, Last Librarian', x, y + 132, 17, INK, 'center', 'bold');
  rr(ctx, x - 85, y + 146, 170, 17, 8); ctx.fillStyle = '#17301e'; ctx.fill();
  rr(ctx, x - 85, y + 146, 170 * Math.max(0, G.hp / G.maxHp), 17, 8); ctx.fillStyle = '#4fae4a'; ctx.fill();
  text(ctx, G.hp + ' / ' + G.maxHp, x, y + 155, 13.5, '#fff', 'center', 'bold');
  if (c && c.block > 0) { icon(ctx, 'shield', x - 102, y + 154, 34, BLUE);
    text(ctx, String(c.block), x - 102, y + 155, 15, '#10304a', 'center', 'bold'); }
  if (c) {
    const st = [];
    if (c.str) st.push(['STR ' + c.str, GOLD]);
    if (c.vuln) st.push(['Vuln ' + c.vuln, '#c9a7ff']);
    if (c.weak) st.push(['Weak ' + c.weak, '#8fe3c8']);
    for (const p of Object.keys(c.powers)) st.push([p.toUpperCase(), '#ffd98a']);
    st.forEach(([label, color], i) => {
      const sx = x - (st.length - 1) * 42 + i * 84;
      rr(ctx, sx - 40, y + 170, 80, 20, 9); ctx.fillStyle = 'rgba(12,8,16,0.8)'; ctx.fill();
      text(ctx, label, sx, y + 181, 12, color, 'center', 'bold');
    });
  }
}

// ------------------------------------------------------------------- combat
function drawCombat(ctx, t) {
  const c = G.combat;
  drawPlayer(ctx, t);
  for (const foe of c.foes) drawFoe(ctx, foe, t);
  // Target marker
  const foes = livingFoes();
  const target = foes.find((f) => f.slot === c.target) || foes[0];
  if (target && foes.length > 1) {
    const p = foePos(target);
    const pulse = 1 + Math.sin(t * 5) * 0.08;
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 6, 94 * pulse, 108 * pulse, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, 'TARGET — click a foe or press Tab', p.x, p.y - 164, 13, GOLD, 'center', 'bold');
  }
  text(ctx, 'Turn ' + c.turn + (c.kind === 'elite' ? ' · ELITE' : c.kind === 'boss' ? ' · FINAL BOSS' : ''),
       165, 84, 18, DIM, 'center', 'bold');
  // Piles
  pile(ctx, 66, 556, c.drawPile.length, 'Draw', '#2e5e6e');
  pile(ctx, 66, 640, c.discard.length, 'Discard', '#5e4a2e');
  pile(ctx, 1214, 640, c.exhaust.length, 'Exhaust', '#4a2a4e');
  // Energy orb
  const ex = 168, ey = 616;
  const eg = ctx.createRadialGradient(ex - 12, ey - 14, 6, ex, ey, 52);
  eg.addColorStop(0, '#fff3c4'); eg.addColorStop(0.55, '#ffb347'); eg.addColorStop(1, '#b34e0e');
  ctx.beginPath(); ctx.arc(ex, ey, 50, 0, 7); ctx.fillStyle = eg; ctx.fill();
  ctx.strokeStyle = '#5e3418'; ctx.lineWidth = 3; ctx.stroke();
  icon(ctx, 'candle', ex, ey - 16, 34, 'rgba(90,45,10,0.85)');
  text(ctx, c.energy + ' / ' + c.maxEnergy, ex, ey + 22, 24, '#40200a', 'center', 'bold');
  text(ctx, 'CANDLELIGHT', ex, ey + 62, 12.5, GOLD, 'center', 'bold');
  // Hand of cards, fanned
  const n = c.hand.length;
  const cw = 148, gap = Math.min(158, n > 1 ? 760 / n : 158);
  const totalW = gap * (n - 1) + cw;
  const startX = W / 2 - totalW / 2 + 40;
  let liftIdx = -1;
  for (let i = n - 1; i >= 0; i--) {
    const cx = startX + i * gap;
    if (hovered(cx, 486, cw, 210)) { liftIdx = i; break; }
  }
  c.hand.forEach((inst, i) => {
    const def = cardDef(inst);
    const cx = startX + i * gap;
    const lift = i === liftIdx;
    const cy = lift ? 440 : 492 + Math.abs(i - (n - 1) / 2) * 6;
    const angle = lift ? 0 : (i - (n - 1) / 2) * 0.045;
    drawCard(ctx, inst, cx, cy, cw, { playable: def.cost <= c.energy, lift, angle, keyHint: String(i + 1) });
    hit(cx, lift ? 440 : 492, cw, 210, 'play', i);
  });
  button(ctx, W - 212, 500, 168, 58, 'End Turn  [Space]', 'endturn', null, { size: 18 });
  text(ctx, 'Keys 1-' + Math.max(1, n) + ' also play', W - 128, 582, 13.5, DIM, 'center');
}
function pile(ctx, x, y, count, label, color) {
  rr(ctx, x - 34, y - 30, 68, 60, 8); ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = 'rgba(243,229,200,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  icon(ctx, 'book', x, y - 6, 34, 'rgba(255,246,222,0.9)');
  text(ctx, String(count), x, y + 20, 16, INK, 'center', 'bold');
  text(ctx, label, x, y + 44, 12.5, DIM, 'center');
  hit(x - 34, y - 30, 68, 60, 'pile', label);
}

// -------------------------------------------------------------------- title
function drawTitle(ctx, t) {
  text(ctx, 'EMBERFALL', W / 2, 128, 92, '#ffe9a8', 'center', 'bold');
  text(ctx, 'A R C H I V E', W / 2, 192, 44, GOLD, 'center', 'bold');
  icon(ctx, 'flame', W / 2 - 330, 128, 64, '#ff9a3d');
  icon(ctx, 'flame', W / 2 + 330, 128, 64, '#ff9a3d');
  wrap(ctx, 'The great tower-library is burning from the top down. You are Wren, its last librarian. ' +
            'Climb nine floors with a deck of living pages, spend candlelight wisely, and face the ' +
            'Pyre Archivist before the last story turns to ash.',
       W / 2, 252, 820, 19, '#e8d9b8', 27);
  // How to play panel
  rr(ctx, W / 2 - 430, 318, 860, 196, 14);
  ctx.fillStyle = 'rgba(14,9,20,0.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, 'HOW TO PLAY', W / 2, 346, 20, GOLD, 'center', 'bold');
  const lines = [
    'MAP — click a glowing room: battle, elite, peddler, reading nook or mystery. Reach the boss on floor 9.',
    'COMBAT — you draw 5 pages a turn and have 3 Candlelight. Click a card (or press 1-5) to play it;',
    'click a foe to target it, Tab to switch, Space to end your turn. Enemy intents are shown above them:',
    'sword = incoming damage, shield = they will block, flame = they grow stronger, eye = a curse for you.',
    'After battles, draft 1 of 3 new pages. Rest to heal or upgrade. Spend Brass at the peddler. D = deck.',
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2, 380 + i * 27, 16.5, INK, 'center'));
  button(ctx, W / 2 - 170, 548, 340, 64, 'Begin the Climb  [Enter]', 'start', null, { size: 23 });
  text(ctx, 'Seed ' + G.seed + '  ·  add ?seed=123 to the address for a different tower', W / 2, 648, 14.5, DIM, 'center');
}

// ---------------------------------------------------------------------- map
function nodeXY(node) {
  const row = G.map[node.row];
  const frac = row.length === 1 ? 0.5 : node.col / (row.length - 1);
  return { x: 330 + frac * 620, y: 622 - node.row * 56 };
}
function drawMap(ctx, t) {
  text(ctx, 'THE BURNING TOWER — choose a glowing room', W / 2, 82, 27, '#ffe9a8', 'center', 'bold');
  const reach = reachable();
  // Edges
  for (const row of G.map) for (const node of row) {
    const a = nodeXY(node);
    for (const nid of node.next) {
      const b = nodeXY(nodeById(nid));
      const hot = reach.includes(nid) && (G.current === node.id || !G.current);
      ctx.strokeStyle = hot ? 'rgba(255,217,138,0.85)' : 'rgba(200,180,150,0.28)';
      ctx.lineWidth = hot ? 3 : 2; ctx.setLineDash(hot ? [] : [5, 6]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  const mapLabels = [];
  for (const row of G.map) for (const node of row) {
    const { x, y } = nodeXY(node);
    const meta = NODE_META[node.type];
    const isReach = reach.includes(node.id);
    const isCurrent = G.current === node.id;
    const r = node.type === 'boss' ? 40 : 27;
    if (isReach) {
      const pulse = 1 + Math.sin(t * 4.5) * 0.1;
      ctx.beginPath(); ctx.arc(x, y, (r + 9) * pulse, 0, 7);
      ctx.strokeStyle = 'rgba(255,217,138,0.8)'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    const g = ctx.createRadialGradient(x - 8, y - 10, 4, x, y, r);
    g.addColorStop(0, 'hsl(' + meta.hue + ',55%,' + (node.done && !isCurrent ? 18 : 38) + '%)');
    g.addColorStop(1, 'hsl(' + meta.hue + ',55%,' + (node.done && !isCurrent ? 10 : 20) + '%)');
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = isCurrent ? '#fff' : isReach ? GOLD : 'rgba(243,229,200,0.4)';
    ctx.lineWidth = isCurrent || isReach ? 3 : 1.5; ctx.stroke();
    icon(ctx, meta.icon, x, y, r * 1.15, node.done && !isCurrent ? 'rgba(243,229,200,0.4)' : '#fff6de');
    if (node.type === 'boss') text(ctx, 'THE PYRE ARCHIVIST', x, y - 58, 17, RED, 'center', 'bold');
    if (isReach) {
      mapLabels.push([meta.label, x, y + r + 15]);
      hit(x - r - 6, y - r - 6, (r + 6) * 2, (r + 6) * 2, 'node', node.id);
    }
  }
  for (const [label, x, y] of mapLabels) {
    rr(ctx, x - 52, y - 11, 104, 22, 10); ctx.fillStyle = 'rgba(12,8,16,0.88)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.6)'; ctx.lineWidth = 1; ctx.stroke();
    text(ctx, label, x, y + 1, 13.5, GOLD, 'center', 'bold');
  }
  // Legend
  const items = [['battle', 'Battle'], ['elite', 'Elite = relic'], ['shop', 'Peddler'],
                 ['rest', 'Reading Nook'], ['event', 'Mystery'], ['boss', 'Boss']];
  items.forEach(([type, label], i) => {
    const y = 170 + i * 44;
    icon(ctx, NODE_META[type].icon, 92, y, 30, 'hsl(' + NODE_META[type].hue + ',70%,65%)');
    text(ctx, label, 118, y + 1, 15.5, DIM, 'left');
  });
  text(ctx, 'Deck: ' + G.deck.length + ' pages · Relics: ' + G.relics.length, 92, 470, 15.5, DIM, 'left');
}

// ------------------------------------------------------- reward/shop/rest…
function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 16); ctx.fillStyle = 'rgba(16,10,22,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 1.8; ctx.stroke();
}
function drawReward(ctx, t) {
  const r = G.reward;
  text(ctx, r.kind === 'elite' ? 'ELITE VANQUISHED!' : 'VICTORY!', W / 2, 104, 44, '#ffe9a8', 'center', 'bold');
  icon(ctx, 'coin', W / 2 - 196, 152, 30, GOLD);
  text(ctx, '+' + r.gold + ' Brass looted from the ashes', W / 2 + 16, 153, 20, GOLD, 'center', 'bold');
  if (r.relic) {
    panel(ctx, W / 2 - 300, 182, 600, 64);
    icon(ctx, RELICS[r.relic].icon, W / 2 - 258, 214, 42, GOLD);
    text(ctx, 'Relic claimed: ' + RELICS[r.relic].name, W / 2 + 24, 202, 19, GOLD, 'center', 'bold');
    text(ctx, RELICS[r.relic].text, W / 2 + 24, 228, 15, DIM, 'center');
  }
  text(ctx, 'Choose a page for your deck — or leave them all to burn.', W / 2, r.relic ? 282 : 216, 19, INK, 'center');
  const cw = 196, y = r.relic ? 312 : 248;
  r.choices.forEach((id, i) => {
    const x = W / 2 - (cw * 3 + 72) / 2 + i * (cw + 36);
    const hov = hovered(x, y, cw, cw * 1.42);
    drawCard(ctx, { id, up: false }, x, hov ? y - 12 : y, cw, { lift: hov });
    hit(x, y - 12, cw, cw * 1.42 + 12, 'reward', id);
  });
  button(ctx, W / 2 - 130, 640, 260, 48, 'Skip — take none', 'reward', null, { size: 17 });
}
function drawShop(ctx, t) {
  const s = G.shop;
  text(ctx, 'THE PEDDLER OF SINGED CURIOS', W / 2, 92, 34, '#ffe9a8', 'center', 'bold');
  text(ctx, '"Brass talks, darling. Pages walk."   You have ' + G.gold + ' Brass.', W / 2, 128, 17.5, DIM, 'center', 'italic');
  const cw = 172, y = 158;
  s.cards.forEach((item, i) => {
    const x = 150 + i * (cw + 34);
    if (item.sold) {
      rr(ctx, x, y, cw, cw * 1.42, 12); ctx.fillStyle = 'rgba(30,24,20,0.7)'; ctx.fill();
      ctx.strokeStyle = 'rgba(200,180,150,0.35)'; ctx.stroke();
      text(ctx, 'SOLD', x + cw / 2, y + cw * 0.71, 26, DIM, 'center', 'bold');
    } else {
      const hov = hovered(x, y, cw, cw * 1.42);
      drawCard(ctx, { id: item.id, up: false }, x, hov ? y - 10 : y, cw,
               { lift: hov, price: item.price, affordable: G.gold >= item.price });
      hit(x, y - 10, cw, cw * 1.42 + 50, 'buy', i);
    }
  });
  // Services row
  const sy = 478;
  if (s.relic && !s.relic.sold) {
    panel(ctx, 150, sy, 430, 92);
    icon(ctx, RELICS[s.relic.id].icon, 196, sy + 46, 52, GOLD);
    text(ctx, RELICS[s.relic.id].name, 240, sy + 28, 18, GOLD, 'left', 'bold');
    wrap(ctx, RELICS[s.relic.id].text, 400, sy + 56, 300, 14, DIM, 18);
    button(ctx, 452, sy + 24, 112, 44, s.relic.price + ' Brass', 'buyrelic', null,
           { size: 16, disabled: G.gold < s.relic.price });
  } else {
    panel(ctx, 150, sy, 430, 92);
    text(ctx, s.relic ? 'Relic sold. The cart feels lighter.' : 'No relics today, darling.', 365, sy + 46, 16, DIM, 'center', 'italic');
  }
  button(ctx, 620, sy, 240, 44, 'Burn a page from deck — ' + s.removePrice, 'removepick', null,
         { size: 15.5, disabled: s.removed || G.gold < s.removePrice });
  button(ctx, 620, sy + 52, 240, 44, 'Warm broth: heal 20 — ' + s.healPrice, 'shopheal', null,
         { size: 15.5, disabled: s.healed || G.gold < s.healPrice || G.hp >= G.maxHp });
  button(ctx, 900, sy, 230, 96, 'Leave the cart  →', 'leaveshop', null, { size: 20 });
}
function drawRest(ctx, t) {
  text(ctx, 'A READING NOOK', W / 2, 120, 40, '#ffe9a8', 'center', 'bold');
  icon(ctx, 'candle', W / 2, 196, 74, GOLD);
  wrap(ctx, 'An armchair, a kettle, and one shelf the fire has politely skipped. ' +
            'Rest your eyes — or spend the quiet annotating a page in gold ink.',
       W / 2, 268, 760, 19, INK, 28);
  const heal = Math.floor(G.maxHp * 0.3);
  panel(ctx, W / 2 - 440, 340, 400, 210);
  icon(ctx, 'heart', W / 2 - 240, 398, 52, RED);
  text(ctx, 'Rest', W / 2 - 240, 448, 26, INK, 'center', 'bold');
  text(ctx, 'Heal ' + heal + ' HP  (' + G.hp + ' → ' + Math.min(G.maxHp, G.hp + heal) + ')', W / 2 - 240, 484, 17, DIM, 'center');
  button(ctx, W / 2 - 380, 504, 280, 36, 'Doze by the kettle', 'restheal', null, { size: 16 });
  panel(ctx, W / 2 + 40, 340, 400, 210);
  icon(ctx, 'quill', W / 2 + 240, 398, 52, GOLD);
  text(ctx, 'Annotate', W / 2 + 240, 448, 26, INK, 'center', 'bold');
  text(ctx, 'Upgrade a page in your deck', W / 2 + 240, 484, 17, DIM, 'center');
  button(ctx, W / 2 + 100, 504, 280, 36, 'Choose a page to upgrade', 'upgradepick', null, { size: 16 });
}
function drawEvent(ctx, t) {
  const e = G.event;
  panel(ctx, W / 2 - 460, 96, 920, 500);
  icon(ctx, e.art, W / 2, 168, 66, GOLD);
  text(ctx, e.title, W / 2, 232, 34, '#ffe9a8', 'center', 'bold');
  e.body.split('\n').forEach((line, i) => text(ctx, line, W / 2, 282 + i * 28, 18.5, INK, 'center'));
  if (G.eventResult) {
    wrap(ctx, G.eventResult, W / 2, 392, 780, 19, GOLD, 27);
    button(ctx, W / 2 - 140, 478, 280, 54, 'Climb on  →', 'leaveevent', null, { size: 19 });
  } else {
    e.choices.forEach((choice, i) => {
      button(ctx, W / 2 - 380, 368 + i * 70, 760, 56, choice.label, 'event', i, { size: 18 });
    });
  }
}
function drawEnd(ctx, t, won) {
  icon(ctx, won ? 'bird' : 'skull', W / 2, 168, 110, won ? GOLD : '#c9b8a8');
  text(ctx, won ? 'THE ARCHIVE ENDURES' : 'THE LAST PAGE BURNS', W / 2, 268, 52,
       won ? '#ffe9a8' : RED, 'center', 'bold');
  wrap(ctx, won
    ? 'The Pyre Archivist folds like a closing book. Dawn comes through the broken roof, ' +
      'and every page you saved flutters down like slow, literate snow. The tower will be rebuilt — ' +
      'this time with a sprinkler system.'
    : 'Your story ends mid-sentence, somewhere on floor ' + Math.max(1, G.floor) + '. ' +
      'The tower keeps your deck as a bookmark. Somewhere, a new librarian is already climbing.',
    W / 2, 330, 820, 19, INK, 28);
  const s = G.stats;
  panel(ctx, W / 2 - 320, 420, 640, 104);
  text(ctx, 'Battles won: ' + s.battles + '    Elites felled: ' + s.elites +
            '    Pages played: ' + s.cardsPlayed, W / 2, 452, 18, INK, 'center');
  text(ctx, 'Damage dealt: ' + s.damageDealt + '    Deck: ' + G.deck.length +
            ' pages    Relics: ' + G.relics.length + '    Brass: ' + G.gold, W / 2, 486, 18, INK, 'center');
  button(ctx, W / 2 - 190, 562, 380, 60, 'Climb Again  [Enter]', 'restart', null, { size: 22 });
}

// ------------------------------------------------------------- overlays
function drawPick(ctx) {
  ctx.fillStyle = 'rgba(6,4,10,0.82)'; ctx.fillRect(0, 0, W, H);
  const mode = G.pick.mode;
  text(ctx, mode === 'upgrade' ? 'Choose a page to upgrade (gold ink, permanent)'
                               : 'Choose a page to burn out of your deck',
       W / 2, 92, 26, '#ffe9a8', 'center', 'bold');
  const cols = 6, cw = 168;
  G.deck.forEach((inst, i) => {
    const x = 84 + (i % cols) * (cw + 22);
    const y = 130 + Math.floor(i / cols) * 252;
    const disabled = mode === 'upgrade' && inst.up;
    const hov = !disabled && hovered(x, y, cw, cw * 1.42);
    drawCard(ctx, inst, x, hov ? y - 8 : y, cw, { lift: hov, playable: !disabled });
    if (disabled) text(ctx, 'ALREADY +', x + cw / 2, y + cw * 0.71, 18, GOLD, 'center', 'bold');
    else hit(x, y - 8, cw, cw * 1.42 + 8, 'pick', i);
  });
  button(ctx, W / 2 - 110, H - 64, 220, 44, 'Cancel  [Esc]', 'pickcancel', null, { size: 16 });
}
function drawDeck(ctx) {
  ctx.fillStyle = 'rgba(6,4,10,0.86)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'YOUR DECK — ' + G.deck.length + ' pages', W / 2, 84, 28, '#ffe9a8', 'center', 'bold');
  const counts = {};
  for (const inst of G.deck) {
    const key = inst.id + (inst.up ? '+' : '');
    counts[key] = (counts[key] || 0) + 1;
  }
  const entries = Object.entries(counts).sort((a, b) =>
    CARDS[a[0].replace('+', '')].name.localeCompare(CARDS[b[0].replace('+', '')].name));
  const cols = 5, cw = 196;
  entries.slice(0, 10).forEach(([key, n], i) => {
    const up = key.endsWith('+');
    const id = up ? key.slice(0, -1) : key;
    const x = 110 + (i % cols) * (cw + 24);
    const y = 116 + Math.floor(i / cols) * 296;
    drawCard(ctx, { id, up }, x, y, cw, {});
    if (n > 1) {
      ctx.beginPath(); ctx.arc(x + cw - 6, y + 6, 19, 0, 7);
      ctx.fillStyle = GOLD; ctx.fill(); ctx.strokeStyle = '#5e3418'; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, 'x' + n, x + cw - 6, y + 7, 16, '#40200a', 'center', 'bold');
    }
  });
  if (entries.length > 10) text(ctx, '…and ' + (entries.length - 10) + ' more kinds of page', W / 2, 668, 15, DIM, 'center');
  button(ctx, W / 2 - 110, H - 58, 220, 42, 'Close  [D / Esc]', 'deckclose', null, { size: 15 });
}

// --------------------------------------------------------------------- main
export function draw(ctx, t) {
  hits = [];
  backdrop(ctx, t);
  if (G.screen === 'title') drawTitle(ctx, t);
  else if (G.screen === 'map') drawMap(ctx, t);
  else if (G.screen === 'combat') drawCombat(ctx, t);
  else if (G.screen === 'reward') drawReward(ctx, t);
  else if (G.screen === 'shop') drawShop(ctx, t);
  else if (G.screen === 'rest') drawRest(ctx, t);
  else if (G.screen === 'event') drawEvent(ctx, t);
  else if (G.screen === 'win') drawEnd(ctx, t, true);
  else if (G.screen === 'dead') drawEnd(ctx, t, false);
  topBar(ctx);
  if (G.pick) drawPick(ctx);
  else if (G.overlay === 'deck') drawDeck(ctx);
  else messageBar(ctx);
  // Floating combat text
  G.floaters = G.floaters.filter((f) => t - f.born < f.life);
  for (const f of G.floaters) {
    const age = (t - f.born) / f.life;
    ctx.globalAlpha = 1 - age * age;
    text(ctx, f.text, f.x, f.y - age * 56, 25, f.color, 'center', 'bold');
    ctx.globalAlpha = 1;
  }
}
