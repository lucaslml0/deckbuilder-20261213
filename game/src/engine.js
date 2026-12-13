// EMBERFALL ARCHIVE — run state, map generation and turn-based card combat.
// Pure logic: no DOM, no canvas. The renderer reads `G` and calls actions.

import { CARDS, STARTER_DECK, REWARD_POOL, FOES, ENCOUNTERS, RELICS, EVENTS, cardDef } from './data.js';

// Seeded RNG (mulberry32) so ?seed= runs and screenshots are reproducible.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const G = {
  screen: 'title', seed: 1, rng: makeRng(1), time: 0,
  hp: 80, maxHp: 80, gold: 99, floor: 0,
  deck: [], relics: [], map: [], current: null, visited: [],
  combat: null, reward: null, shop: null, event: null, eventResult: null,
  pick: null, overlay: null, message: '', log: [], floaters: [], shake: 0,
  stats: { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0 },
  sfx: [],
};

const ri = (lo, hi) => lo + Math.floor(G.rng() * (hi - lo + 1));
const pick = (arr) => arr[Math.floor(G.rng() * arr.length)];
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(G.rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
export function say(msg) { G.message = msg; G.log.unshift(msg); G.log = G.log.slice(0, 6); }
export function floater(x, y, text, color) {
  G.floaters.push({ x, y, text, color: color || '#ffd98a', born: G.time, life: 1.1 });
}
function sound(name) { G.sfx.push(name); }

// ---------------------------------------------------------------- run / map
export function newRun(seed) {
  G.seed = seed; G.rng = makeRng(seed);
  G.hp = 80; G.maxHp = 80; G.gold = 99; G.floor = 0;
  G.deck = STARTER_DECK.map((id) => ({ id, up: false }));
  G.relics = []; G.current = null; G.visited = [];
  G.combat = null; G.reward = null; G.shop = null; G.event = null;
  G.eventResult = null; G.pick = null; G.overlay = null; G.floaters = [];
  G.stats = { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0 };
  G.map = buildMap();
  G.screen = 'map';
  say('The tower is burning from the top down. Climb, Wren. Save what pages you can.');
}

// 8 floors of branching rooms, then the boss. Each node links to 1-3 nodes
// on the next floor; every node is reachable from the floor below.
function buildMap() {
  const rows = [];
  const counts = [3, 3, 4, 3, 4, 3, 3, 2];
  for (let r = 0; r < counts.length; r++) {
    const row = [];
    for (let i = 0; i < counts[r]; i++) {
      let type = 'battle';
      if (r === 0) type = 'battle';
      else if (r === counts.length - 1) type = i === 0 ? 'rest' : 'shop';
      else {
        const roll = G.rng();
        if (roll < 0.42) type = 'battle';
        else if (roll < 0.56) type = 'event';
        else if (roll < 0.68) type = 'elite';
        else if (roll < 0.82) type = 'rest';
        else type = 'shop';
      }
      row.push({ id: r + '-' + i, row: r, col: i, type, next: [], done: false });
    }
    rows.push(row);
  }
  // Guarantee at least one elite and one shop in the middle floors.
  rows[3][0].type = 'elite'; rows[4][rows[4].length - 1].type = 'shop';
  rows[5][0].type = 'event'; rows[6][rows[6].length - 1].type = 'rest';
  const boss = { id: 'boss', row: counts.length, col: 0, type: 'boss', next: [], done: false };
  rows.push([boss]);
  for (let r = 0; r < rows.length - 1; r++) {
    const cur = rows[r], nxt = rows[r + 1];
    for (const node of cur) {
      const frac = cur.length === 1 ? 0.5 : node.col / (cur.length - 1);
      const centre = Math.round(frac * (nxt.length - 1));
      const targets = new Set([centre]);
      if (G.rng() < 0.55 && centre > 0) targets.add(centre - 1);
      if (G.rng() < 0.55 && centre < nxt.length - 1) targets.add(centre + 1);
      node.next = [...targets].sort((a, b) => a - b).map((i) => nxt[i].id);
    }
    // Ensure every next node has at least one incoming edge.
    for (const node of nxt) {
      if (!cur.some((c) => c.next.includes(node.id))) {
        const nearest = cur[Math.min(cur.length - 1, Math.round((node.col / Math.max(1, nxt.length - 1)) * (cur.length - 1)))];
        nearest.next.push(node.id);
      }
    }
  }
  return rows;
}

export function nodeById(id) {
  for (const row of G.map) for (const n of row) if (n.id === id) return n;
  return null;
}
export function reachable() {
  if (!G.current) return G.map[0].map((n) => n.id);
  const cur = nodeById(G.current);
  return cur ? cur.next : [];
}

export function enterNode(id) {
  const node = nodeById(id);
  if (!node || !reachable().includes(id)) return;
  G.current = id; G.floor = node.row + 1; G.visited.push(id);
  node.done = true;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(node.type);
  else if (node.type === 'shop') openShop();
  else if (node.type === 'rest') { G.screen = 'rest'; say('A reading nook, untouched by flame. Rest, or annotate a page.'); }
  else if (node.type === 'event') {
    G.event = pick(EVENTS); G.eventResult = null; G.screen = 'event';
  }
}

function backToMap() {
  G.combat = null; G.reward = null; G.shop = null; G.event = null;
  G.eventResult = null; G.pick = null; G.screen = 'map';
  say('Choose your next room. The fire is patient, but not that patient.');
}

// ------------------------------------------------------------------- combat
function makeFoe(id, slot) {
  const def = FOES[id];
  const hp = ri(def.hp[0], def.hp[1]);
  return { id, slot, name: def.name, hue: def.hue, shape: def.shape, elite: !!def.elite,
           boss: !!def.boss, hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0, burn: 0,
           moveIdx: ri(0, def.moves.length - 1), intent: null, flash: 0, dead: false };
}

export function startCombat(kind) {
  const group = pick(ENCOUNTERS[kind]);
  const foes = group.map((id, i) => makeFoe(id, i));
  const drawPile = shuffle(G.deck.map((c) => ({ ...c })));
  G.combat = {
    kind, foes, turn: 0, energy: 0, maxEnergy: 3,
    hand: [], drawPile, discard: [], exhaust: [],
    block: 0, str: 0, vuln: 0, weak: 0, powers: {}, firstAttackUsed: false,
    target: 0, busy: false, over: false,
  };
  // Relic openers.
  if (G.relics.includes('glove')) G.combat.block += 6;
  if (G.relics.includes('quill')) G.combat.str += 1;
  if (G.relics.includes('bell')) for (const f of foes) f.weak += 1;
  G.screen = 'combat';
  for (const f of foes) rollIntent(f);
  beginTurn(true);
  say(kind === 'boss' ? 'The Pyre Archivist looks up from your burning biography.'
      : kind === 'elite' ? 'An elite guardian bars the stair!'
      : 'Pages flutter. Something with teeth reads over your shoulder.');
}

function rollIntent(foe) {
  const moves = FOES[foe.id].moves;
  foe.intent = moves[foe.moveIdx % moves.length];
  foe.moveIdx++;
}

function beginTurn(first) {
  const c = G.combat;
  c.turn++;
  c.block = first ? c.block : 0;
  c.maxEnergy = 3 + (c.powers.wick ? 1 : 0);
  c.energy = c.maxEnergy + (first && G.relics.includes('candle') ? 1 : 0);
  if (c.powers.ward) c.block += c.powers.ward;
  let draw = 5 + (c.powers.inkwell ? 1 : 0);
  if (first && G.relics.includes('spectacles')) draw += 1;
  drawCards(draw);
}

export function drawCards(n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = shuffle(c.discard); c.discard = [];
      say('You reshuffle the discard pile into a fresh deck.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

function damageFoe(foe, raw, x, y) {
  if (foe.dead) return 0;
  let dmg = Math.max(0, raw);
  if (foe.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked; dmg -= blocked;
  foe.hp -= dmg; foe.flash = G.time;
  G.stats.damageDealt += dmg;
  floater(x, y, blocked > 0 && dmg === 0 ? 'Blocked' : '-' + dmg, dmg > 0 ? '#ffb347' : '#9fd8ff');
  if (foe.hp <= 0) { foe.hp = 0; foe.dead = true; sound('kill'); floater(x, y - 34, foe.name + ' crumbles!', '#ffe9a8'); }
  return dmg;
}

function damagePlayer(raw) {
  const c = G.combat;
  let dmg = Math.max(0, raw);
  if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked; dmg -= blocked;
  G.hp -= dmg; G.shake = G.time;
  floater(250, 300, dmg > 0 ? '-' + dmg + ' HP' : 'Blocked!', dmg > 0 ? '#ff7a6b' : '#9fd8ff');
  sound(dmg > 0 ? 'hurt' : 'block');
  if (G.hp <= 0) { G.hp = 0; G.screen = 'dead'; sound('lose'); }
}

export function livingFoes() { return G.combat ? G.combat.foes.filter((f) => !f.dead) : []; }

export function playCard(handIdx, targetIdx) {
  const c = G.combat;
  if (!c || c.over || G.screen !== 'combat') return false;
  const inst = c.hand[handIdx];
  if (!inst) return false;
  const def = cardDef(inst);
  if (def.cost > c.energy) { say('Not enough Candlelight for ' + def.name + '.'); sound('deny'); return false; }
  const foes = livingFoes();
  let target = foes.find((f) => f.slot === (targetIdx ?? c.target)) || foes[0];
  c.energy -= def.cost;
  c.hand.splice(handIdx, 1);
  G.stats.cardsPlayed++;
  sound(def.type === 'attack' ? 'slash' : def.type === 'power' ? 'power' : 'page');
  const foeXY = (f) => [foePos(f).x, foePos(f).y - 70];
  for (const fx of def.fx) {
    if (fx.dmg) {
      const targets = fx.all ? livingFoes() : (target && !target.dead ? [target] : livingFoes().slice(0, 1));
      for (const t of targets) {
        for (let h = 0; h < (fx.hits || 1); h++) {
          let dmg = fx.dmg + c.str;
          if (c.weak > 0) dmg = Math.floor(dmg * 0.75);
          if (!c.firstAttackUsed && G.relics.includes('bookmark')) { dmg += 4; }
          damageFoe(t, dmg, ...foeXY(t));
        }
      }
      c.firstAttackUsed = true;
    }
    if (fx.block) { c.block += fx.block; floater(250, 330, '+' + fx.block + ' Block', '#9fd8ff'); }
    if (fx.draw) drawCards(fx.draw);
    if (fx.energy) c.energy += fx.energy;
    if (fx.heal) { G.hp = Math.min(G.maxHp, G.hp + fx.heal); floater(250, 270, '+' + fx.heal + ' HP', '#8fe388'); }
    if (fx.str) { c.str += fx.str; floater(250, 240, '+' + fx.str + ' Strength', '#ffd98a'); }
    if (fx.power) {
      c.powers[fx.power] = (c.powers[fx.power] || 0) + (fx.power === 'ward' ? (inst.up ? 5 : 3) : 1);
      say(def.name + ' takes hold for the rest of the fight.');
    }
    for (const key of ['burn', 'vuln', 'weak']) {
      if (fx[key]) {
        const targets = fx.all ? livingFoes() : (target && !target.dead ? [target] : []);
        for (const t of targets) { t[key] += fx[key]; floater(...foeXY(t), '+' + fx[key] + ' ' + key, '#c9a7ff'); }
      }
    }
    if (fx.detonate && target && !target.dead && target.burn > 0) {
      const boom = target.burn * fx.detonate; target.burn = 0;
      damageFoe(target, boom, ...foeXY(target));
      say('The Burn detonates for ' + boom + '!');
    }
  }
  if (def.exhaust || def.type === 'power') c.exhaust.push(inst); else c.discard.push(inst);
  if (livingFoes().length === 0) winCombat();
  return true;
}

// Screen position of a foe (shared with the renderer for floaters/targeting).
export function foePos(foe) {
  const n = G.combat ? G.combat.foes.length : 1;
  const spread = n === 1 ? [0] : n === 2 ? [-150, 150] : [-260, 0, 260];
  return { x: 880 + (spread[foe.slot] || 0), y: foe.boss ? 300 : 330 };
}

export function endTurn() {
  const c = G.combat;
  if (!c || c.over || G.screen !== 'combat') return;
  c.discard.push(...c.hand); c.hand = [];
  sound('turn');
  // Foes act on their shown intents, in order.
  for (const foe of livingFoes()) {
    // Burn ticks before the foe acts.
    if (foe.burn > 0) {
      foe.hp -= foe.burn; foe.flash = G.time;
      floater(foePos(foe).x, foePos(foe).y - 90, 'Burn -' + foe.burn, '#ff9a3d');
      foe.burn = Math.max(0, foe.burn - 1);
      if (foe.hp <= 0) { foe.hp = 0; foe.dead = true; sound('kill'); continue; }
    }
    const m = foe.intent;
    foe.block = 0;
    if (m.kind === 'attack' || m.kind === 'attackDebuff') {
      let dmg = m.dmg + foe.str;
      if (foe.weak > 0) dmg = Math.floor(dmg * 0.75);
      for (let h = 0; h < (m.hits || 1); h++) { damagePlayer(dmg); if (G.screen === 'dead') return; }
      if (m.heal) foe.hp = Math.min(foe.maxHp, foe.hp + m.heal);
      if (m.vuln) c.vuln += m.vuln;
      if (m.weak) c.weak += m.weak;
      say(foe.name + ' uses ' + m.label + '!');
    } else if (m.kind === 'defend') {
      foe.block += m.block; floater(foePos(foe).x, foePos(foe).y - 80, '+' + m.block + ' Block', '#9fd8ff');
      say(foe.name + ' braces: ' + m.label + '.');
    } else if (m.kind === 'buff') {
      foe.str += m.str; floater(foePos(foe).x, foePos(foe).y - 80, '+' + m.str + ' Strength', '#ffd98a');
      say(foe.name + ': ' + m.label + '. It grows stronger.');
    } else if (m.kind === 'debuff') {
      if (m.weak) c.weak += m.weak;
      if (m.vuln) c.vuln += m.vuln;
      floater(250, 250, m.label + '!', '#c9a7ff');
      say(foe.name + ' afflicts you: ' + m.label + '.');
    }
    if (foe.vuln > 0) foe.vuln--;
    if (foe.weak > 0) foe.weak--;
    rollIntent(foe);
  }
  if (livingFoes().length === 0) { winCombat(); return; }
  if (c.vuln > 0) c.vuln--;
  if (c.weak > 0) c.weak--;
  beginTurn(false);
}

function winCombat() {
  const c = G.combat;
  if (!c || c.over) return;
  c.over = true;
  G.stats.battles++;
  if (c.kind === 'elite') G.stats.elites++;
  G.hp = Math.min(G.maxHp, G.hp + 2 + (G.relics.includes('kettle') ? 4 : 0));
  if (c.kind === 'boss') { G.screen = 'win'; sound('win'); return; }
  let gold = c.kind === 'elite' ? ri(35, 55) : ri(14, 26);
  if (G.relics.includes('purse')) gold += 12;
  G.gold += gold;
  const choices = [];
  while (choices.length < 3) {
    const id = pick(REWARD_POOL);
    if (!choices.includes(id)) choices.push(id);
  }
  let relic = null;
  if (c.kind === 'elite') {
    const unowned = Object.keys(RELICS).filter((r) => !G.relics.includes(r));
    if (unowned.length) { relic = pick(unowned); G.relics.push(relic); }
  }
  G.reward = { gold, choices, relic, kind: c.kind };
  G.screen = 'reward';
  sound('reward');
  say('Victory! +' + gold + ' Brass' + (relic ? ' and the ' + RELICS[relic].name + '.' : '.'));
}

export function takeReward(id) {
  if (id) { G.deck.push({ id, up: false }); say(CARDS[id].name + ' joins your deck.'); sound('page'); }
  else say('You leave the pages to the fire.');
  backToMap();
}

// ------------------------------------------------------------- shop / rest
function openShop() {
  const cards = [];
  while (cards.length < 4) {
    const id = pick(REWARD_POOL);
    if (!cards.some((c) => c.id === id)) {
      const base = CARDS[id].rarity === 'rare' ? ri(85, 115) : ri(40, 65);
      cards.push({ id, price: base, sold: false });
    }
  }
  const unowned = Object.keys(RELICS).filter((r) => !G.relics.includes(r));
  G.shop = { cards, relic: unowned.length ? { id: pick(unowned), price: ri(130, 170), sold: false } : null,
             removePrice: 75, healPrice: 45, removed: false, healed: false };
  G.screen = 'shop';
  say('A peddler with a cart of singed curios. "Brass talks, darling."');
}
export function buyCard(i) {
  const item = G.shop.cards[i];
  if (!item || item.sold || G.gold < item.price) { sound('deny'); return; }
  G.gold -= item.price; item.sold = true;
  G.deck.push({ id: item.id, up: false });
  say('Bought ' + CARDS[item.id].name + '.'); sound('coin');
}
export function buyRelic() {
  const r = G.shop.relic;
  if (!r || r.sold || G.gold < r.price) { sound('deny'); return; }
  G.gold -= r.price; r.sold = true; G.relics.push(r.id);
  say('The ' + RELICS[r.id].name + ' is yours.'); sound('power');
}
export function shopHeal() {
  if (G.shop.healed || G.gold < G.shop.healPrice) { sound('deny'); return; }
  G.gold -= G.shop.healPrice; G.shop.healed = true;
  G.hp = Math.min(G.maxHp, G.hp + 20); say('Warm broth. +20 HP.'); sound('heal');
}
export function leaveShop() { backToMap(); }

// Card-pick overlays (upgrade at rest, remove at shop).
export function openPick(mode) { G.pick = { mode }; }
export function resolvePick(deckIdx) {
  const mode = G.pick.mode;
  if (mode === 'upgrade') {
    if (G.deck[deckIdx].up) { sound('deny'); return; }
    G.deck[deckIdx].up = true;
    say('You annotate ' + CARDS[G.deck[deckIdx].id].name + ' in gold ink. It is stronger now.');
    sound('power'); G.pick = null; backToMap();
  } else if (mode === 'remove') {
    if (G.gold < G.shop.removePrice) { sound('deny'); return; }
    G.gold -= G.shop.removePrice; G.shop.removed = true;
    const [gone] = G.deck.splice(deckIdx, 1);
    say('The peddler burns your ' + CARDS[gone.id].name + ' for warmth. Deck thinned.');
    sound('coin'); G.pick = null; // stay in shop
  }
}
export function restHeal() {
  const amt = Math.floor(G.maxHp * 0.3);
  G.hp = Math.min(G.maxHp, G.hp + amt);
  say('You doze between the stacks. +' + amt + ' HP.'); sound('heal');
  backToMap();
}

// ------------------------------------------------------------------- events
export function chooseEvent(i) {
  const choice = G.event.choices[i];
  const fx = choice.fx;
  if (fx.gold && fx.gold < 0 && G.gold < -fx.gold) { say('You do not have ' + (-fx.gold) + ' Brass.'); sound('deny'); return; }
  if (fx.gold) G.gold += fx.gold;
  if (fx.heal) G.hp = Math.min(G.maxHp, G.hp + fx.heal);
  if (fx.hurt) { G.hp -= fx.hurt; if (G.hp <= 0) { G.hp = 0; G.screen = 'dead'; return; } }
  if (fx.relic) {
    const unowned = Object.keys(RELICS).filter((r) => !G.relics.includes(r));
    if (unowned.length) G.relics.push(pick(unowned)); else G.gold += 50;
  }
  if (fx.upgradeRandom) {
    const plain = G.deck.filter((c) => !c.up);
    if (plain.length) pick(plain).up = true;
  }
  if (fx.card === 'rare') {
    const rares = REWARD_POOL.filter((id) => CARDS[id].rarity === 'rare');
    G.deck.push({ id: pick(rares), up: false });
  }
  if (fx.removeStarter) {
    const idx = G.deck.findIndex((c) => CARDS[c.id].rarity === 'starter');
    if (idx >= 0) G.deck.splice(idx, 1);
  }
  G.eventResult = choice.result;
  sound('page');
}
export function leaveEvent() { backToMap(); }
