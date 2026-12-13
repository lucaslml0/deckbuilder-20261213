// EMBERFALL ARCHIVE — boot, input (mouse + keyboard), WebAudio bleeps and
// deterministic ?shot= states used for screenshots. No network, no assets.

import { G, newRun, enterNode, playCard, endTurn, takeReward, buyCard, buyRelic,
         shopHeal, leaveShop, openPick, resolvePick, restHeal, chooseEvent,
         leaveEvent, livingFoes, floater, say } from './engine.js';
import { draw, hits, mouse, W, H } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Math.abs(parseInt(params.get('seed') || '20261213', 10)) || 1;
G.seed = seed;

function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = Math.round(W * scale * devicePixelRatio);
  canvas.height = Math.round(H * scale * devicePixelRatio);
  canvas.style.width = Math.round(W * scale) + 'px';
  canvas.style.height = Math.round(H * scale) + 'px';
}
addEventListener('resize', resize);
resize();

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
canvas.addEventListener('mousemove', (e) => { const p = toGame(e); mouse.x = p.x; mouse.y = p.y; });
canvas.addEventListener('mouseleave', () => { mouse.x = -99; mouse.y = -99; });
canvas.addEventListener('click', (e) => {
  initAudio();
  const p = toGame(e);
  // Topmost (last drawn) hit wins.
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i];
    if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) { act(h.action, h.data); return; }
  }
});

function act(action, data) {
  switch (action) {
    case 'start': case 'restart': newRun(seed); blip('page'); break;
    case 'node': enterNode(data); blip('page'); break;
    case 'play': playCard(data); break;
    case 'target': if (G.combat) { G.combat.target = data; blip('tick'); } break;
    case 'endturn': endTurn(); break;
    case 'reward': takeReward(data); break;
    case 'buy': buyCard(data); break;
    case 'buyrelic': buyRelic(); break;
    case 'shopheal': shopHeal(); break;
    case 'leaveshop': leaveShop(); break;
    case 'removepick': openPick('remove'); break;
    case 'upgradepick': openPick('upgrade'); break;
    case 'pick': resolvePick(data); break;
    case 'pickcancel':
      G.pick = null;
      if (G.screen === 'rest') say('You keep the page as it is — for now. Rest, or annotate another.');
      break;
    case 'restheal': restHeal(); break;
    case 'event': chooseEvent(data); break;
    case 'leaveevent': leaveEvent(); break;
    case 'deck': G.overlay = G.overlay === 'deck' ? null : 'deck'; break;
    case 'deckclose': G.overlay = null; break;
    case 'pile': {
      const c = G.combat;
      if (c) say(data + ' pile: ' + (data === 'Draw' ? c.drawPile.length
        : data === 'Discard' ? c.discard.length : c.exhaust.length) + ' pages. Press D to view your whole deck.');
      break;
    }
  }
  drainSfx();
  if (status) status.textContent = G.message;
}

addEventListener('keydown', (e) => {
  initAudio();
  const k = e.key;
  if (k === 'Enter' && (G.screen === 'title' || G.screen === 'win' || G.screen === 'dead')) { act('start'); return; }
  if (k === 'Escape') { G.pick = null; G.overlay = null; return; }
  if (k === 'd' || k === 'D') { if (G.screen !== 'title') act('deck'); return; }
  if (G.pick || G.overlay) return;
  if (G.screen === 'combat') {
    if (k === ' ' || k === 'Enter') { e.preventDefault(); act('endturn'); }
    else if (k === 'Tab') {
      e.preventDefault();
      const foes = livingFoes();
      if (foes.length) {
        const idx = foes.findIndex((f) => f.slot === G.combat.target);
        G.combat.target = foes[(idx + 1) % foes.length].slot;
        blip('tick');
      }
    } else if (/^[1-9]$/.test(k)) {
      const i = parseInt(k, 10) - 1;
      if (G.combat.hand[i]) act('play', i);
    }
  } else if (G.screen === 'map' && /^[1-4]$/.test(k)) {
    // Number keys pick among glowing rooms, left to right.
    const nodes = hits.filter((h) => h.action === 'node').sort((a, b) => a.x - b.x);
    const i = parseInt(k, 10) - 1;
    if (nodes[i]) act('node', nodes[i].data);
  }
});

// ------------------------------------------------------------- WebAudio
let audio = null;
function initAudio() {
  if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
  try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio = null; }
}
const NOTES = { tick: [880, 0.04, 'square'], page: [520, 0.07, 'triangle'], slash: [220, 0.12, 'sawtooth'],
  block: [340, 0.09, 'square'], hurt: [140, 0.18, 'sawtooth'], kill: [90, 0.3, 'triangle'],
  power: [660, 0.22, 'sine'], coin: [1180, 0.09, 'square'], heal: [740, 0.2, 'sine'],
  deny: [160, 0.12, 'square'], turn: [440, 0.08, 'triangle'], reward: [880, 0.28, 'sine'],
  win: [1046, 0.5, 'sine'], lose: [110, 0.6, 'triangle'] };
function blip(name) {
  if (!audio) return;
  const [freq, dur, type] = NOTES[name] || NOTES.tick;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, audio.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.72), audio.currentTime + dur);
  gain.gain.setValueAtTime(0.06, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
  osc.connect(gain).connect(audio.destination);
  osc.start(); osc.stop(audio.currentTime + dur);
  if (name === 'reward' || name === 'win') setTimeout(() => blip('coin'), 130);
}
function drainSfx() { while (G.sfx.length) blip(G.sfx.shift()); }

// ------------------------------------------- deterministic screenshot states
// ?shot=play|map|reward|boss|title with ?seed= sets up a fixed, lively scene.
function setupShot(name) {
  G.time = 2.4; // match the frozen clock used for shots
  if (name === 'title') { G.screen = 'title'; return; }
  newRun(seed);
  if (name === 'map') {
    // Pretend two floors are cleared so the path reads clearly.
    G.current = G.map[1][1].id; G.floor = 2;
    G.map[0][1].done = true; G.map[1][1].done = true;
    G.visited = [G.map[0][1].id, G.map[1][1].id];
    G.hp = 58; G.gold = 137; G.relics = ['candle', 'bookmark'];
    G.deck.push({ id: 'singe', up: false }, { id: 'twin', up: true });
    say('Two floors saved. The fire above is getting ideas.');
    return;
  }
  if (name === 'play' || name === 'boss' || name === 'reward') {
    // Walk into the first battle (or fake the boss floor).
    if (name === 'boss') {
      G.floor = 9; G.hp = 47; G.gold = 203;
      G.relics = ['candle', 'bookmark', 'glove', 'quill'];
      G.deck.push({ id: 'inferno', up: true }, { id: 'tome', up: false },
                  { id: 'bellows', up: false }, { id: 'singe', up: true });
      G.current = 'boss';
      enterNodeBoss();
    } else {
      enterNode(G.map[0][1].id);
    }
    const c = G.combat;
    if (c) {
      // Mid-fight flavour: some damage, block, statuses and a played power.
      c.turn = name === 'boss' ? 4 : 2;
      c.block = 8; c.str = 2;
      c.foes[0].hp = Math.max(6, c.foes[0].maxHp - 17);
      c.foes[0].burn = 3; c.foes[0].vuln = 1;
      if (c.foes[1]) { c.foes[1].block = 6; c.foes[1].weak = 1; }
      c.hand = [{ id: 'slash', up: true }, { id: 'singe', up: false }, { id: 'guard', up: false },
                { id: 'twin', up: false }, { id: 'kindle', up: false }];
      c.energy = 3;
      floater(name === 'boss' ? 726 : 880, 196, '-14', '#ffb347');
      say(name === 'boss' ? 'The Pyre Archivist is editing your ending. Object — with pages.'
                          : 'Intent shown: they strike next. Spend your candlelight well.');
    }
    if (name === 'reward') {
      G.floaters = [];
      G.screen = 'reward';
      G.reward = { gold: 24, choices: ['inferno', 'catalogue', 'riposte'], relic: null, kind: 'battle' };
      say('Victory! +24 Brass.');
    }
  }
}
function enterNodeBoss() {
  // Boss node is only reachable from floor 8 in a real run; for the shot we
  // route through the normal combat starter via a temporary current node.
  const prev = G.current;
  G.current = G.map[7][0].id;
  G.map[7][0].next = ['boss'];
  enterNode('boss');
  G.current = 'boss';
  void prev;
}

const shot = params.get('shot');
if (shot) setupShot(shot);

let start = performance.now();
function frame(now) {
  G.time = (now - start) / 1000 + (shot ? 2.4 : 0);
  drainSfx();
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  draw(ctx, G.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
