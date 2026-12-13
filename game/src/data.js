// EMBERFALL ARCHIVE — card, foe, relic and event definitions.
// Every name, creature and page below is original to this game.
// Card effects are data: the engine interprets the `fx` list, so a card is
// fully described here. `up` is the upgraded version's overrides.

export const CARDS = {
  jab:      { name: 'Ember Jab',       cost: 1, type: 'attack', rarity: 'starter', art: 'flame',  hue: 18,
              text: 'Deal 7 damage.', fx: [{ dmg: 7 }], up: { text: 'Deal 9 damage.', fx: [{ dmg: 9 }] } },
  aegis:    { name: 'Paper Aegis',     cost: 1, type: 'skill',  rarity: 'starter', art: 'shield', hue: 210,
              text: 'Gain 6 Block.', fx: [{ block: 6 }], up: { text: 'Gain 8 Block.', fx: [{ block: 8 }] } },
  kindle:   { name: 'Kindle',          cost: 0, type: 'skill',  rarity: 'starter', art: 'candle', hue: 42,
              text: 'Gain 1 Candlelight. Exhaust.', fx: [{ energy: 1 }], exhaust: true,
              up: { text: 'Gain 2 Candlelight. Exhaust.', fx: [{ energy: 2 }] } },
  margin:   { name: 'Margin Note',     cost: 1, type: 'skill',  rarity: 'starter', art: 'quill',  hue: 150,
              text: 'Draw 2 cards.', fx: [{ draw: 2 }], up: { cost: 0, text: 'Draw 2 cards.', fx: [{ draw: 2 }] } },

  slash:    { name: 'Binding Slash',   cost: 1, type: 'attack', rarity: 'common', art: 'blade', hue: 350,
              text: 'Deal 8 damage.', fx: [{ dmg: 8 }], up: { text: 'Deal 11 damage.', fx: [{ dmg: 11 }] } },
  twin:     { name: 'Twin Bookmarks',  cost: 1, type: 'attack', rarity: 'common', art: 'twin', hue: 280,
              text: 'Deal 4 damage twice.', fx: [{ dmg: 4, hits: 2 }], up: { text: 'Deal 6 damage twice.', fx: [{ dmg: 6, hits: 2 }] } },
  guard:    { name: 'Dust Jacket',     cost: 1, type: 'skill',  rarity: 'common', art: 'book', hue: 200,
              text: 'Gain 7 Block.', fx: [{ block: 7 }], up: { text: 'Gain 10 Block.', fx: [{ block: 10 }] } },
  singe:    { name: 'Singe',           cost: 1, type: 'attack', rarity: 'common', art: 'flame', hue: 28,
              text: 'Deal 5 damage. Apply 3 Burn.', fx: [{ dmg: 5 }, { burn: 3 }],
              up: { text: 'Deal 7 damage. Apply 4 Burn.', fx: [{ dmg: 7 }, { burn: 4 }] } },
  glare:    { name: 'Lantern Glare',   cost: 1, type: 'skill',  rarity: 'common', art: 'lantern', hue: 48,
              text: 'Apply 2 Weak.', fx: [{ weak: 2 }], up: { text: 'Apply 3 Weak.', fx: [{ weak: 3 }] } },
  expose:   { name: 'Torn Cover',      cost: 1, type: 'skill',  rarity: 'common', art: 'tear', hue: 320,
              text: 'Apply 2 Vulnerable.', fx: [{ vuln: 2 }], up: { text: 'Apply 3 Vulnerable.', fx: [{ vuln: 3 }] } },
  sweep:    { name: 'Ash Sweep',       cost: 1, type: 'attack', rarity: 'common', art: 'wave', hue: 0,
              text: 'Deal 5 damage to ALL foes.', fx: [{ dmg: 5, all: true }],
              up: { text: 'Deal 8 damage to ALL foes.', fx: [{ dmg: 8, all: true }] } },
  brace:    { name: 'Shelf Brace',     cost: 2, type: 'skill',  rarity: 'common', art: 'shelf', hue: 190,
              text: 'Gain 12 Block.', fx: [{ block: 12 }], up: { text: 'Gain 16 Block.', fx: [{ block: 16 }] } },
  footnote: { name: 'Footnote',        cost: 0, type: 'skill',  rarity: 'common', art: 'quill', hue: 160,
              text: 'Draw 1 card. Gain 3 Block.', fx: [{ draw: 1 }, { block: 3 }],
              up: { text: 'Draw 2 cards. Gain 3 Block.', fx: [{ draw: 2 }, { block: 3 }] } },
  poker:    { name: 'Fire Poker',      cost: 2, type: 'attack', rarity: 'common', art: 'poker', hue: 12,
              text: 'Deal 13 damage.', fx: [{ dmg: 13 }], up: { text: 'Deal 17 damage.', fx: [{ dmg: 17 }] } },

  inferno:  { name: 'Reading Inferno', cost: 2, type: 'attack', rarity: 'rare', art: 'inferno', hue: 8,
              text: 'Deal 9 damage to ALL foes. Apply 2 Burn to ALL.', fx: [{ dmg: 9, all: true }, { burn: 2, all: true }],
              up: { text: 'Deal 12 damage to ALL foes. Apply 3 Burn to ALL.', fx: [{ dmg: 12, all: true }, { burn: 3, all: true }] } },
  tome:     { name: 'Iron Tome',       cost: 2, type: 'attack', rarity: 'rare', art: 'book', hue: 260,
              text: 'Deal 16 damage. Gain 6 Block.', fx: [{ dmg: 16 }, { block: 6 }],
              up: { text: 'Deal 20 damage. Gain 9 Block.', fx: [{ dmg: 20 }, { block: 9 }] } },
  catalogue:{ name: 'Catalogue',       cost: 1, type: 'skill',  rarity: 'rare', art: 'cards', hue: 170,
              text: 'Draw 3 cards. Exhaust.', fx: [{ draw: 3 }], exhaust: true,
              up: { cost: 0, text: 'Draw 3 cards. Exhaust.', fx: [{ draw: 3 }] } },
  phoenix:  { name: 'Phoenix Folio',   cost: 2, type: 'skill',  rarity: 'rare', art: 'bird', hue: 36,
              text: 'Heal 8 HP. Exhaust.', fx: [{ heal: 8 }], exhaust: true,
              up: { text: 'Heal 12 HP. Exhaust.', fx: [{ heal: 12 }] } },
  pyre:     { name: 'Funeral Pyre',    cost: 2, type: 'attack', rarity: 'rare', art: 'pyre', hue: 4,
              text: 'Deal 7 damage. Burn on the foe detonates for triple.', fx: [{ dmg: 7 }, { detonate: 3 }],
              up: { text: 'Deal 10 damage. Burn on the foe detonates for triple.', fx: [{ dmg: 10 }, { detonate: 3 }] } },
  whirl:    { name: 'Page Whirlwind',  cost: 2, type: 'attack', rarity: 'rare', art: 'wave', hue: 300,
              text: 'Deal 4 damage to ALL foes 3 times.', fx: [{ dmg: 4, hits: 3, all: true }],
              up: { text: 'Deal 5 damage to ALL foes 3 times.', fx: [{ dmg: 5, hits: 3, all: true }] } },

  inkwell:  { name: 'Bottomless Inkwell', cost: 1, type: 'power', rarity: 'rare', art: 'ink', hue: 240,
              text: 'Power: at the start of your turn, draw 1 extra card.', fx: [{ power: 'inkwell' }],
              up: { cost: 0, text: 'Power: at the start of your turn, draw 1 extra card.', fx: [{ power: 'inkwell' }] } },
  bellows:  { name: 'Bellows Heart',   cost: 1, type: 'power', rarity: 'rare', art: 'heart', hue: 355,
              text: 'Power: gain 2 Strength.', fx: [{ power: 'bellows' }, { str: 2 }],
              up: { text: 'Power: gain 3 Strength.', fx: [{ power: 'bellows' }, { str: 3 }] } },
  wick:     { name: 'Endless Wick',    cost: 2, type: 'power', rarity: 'rare', art: 'candle', hue: 44,
              text: 'Power: gain 1 extra Candlelight each turn.', fx: [{ power: 'wick' }],
              up: { cost: 1, text: 'Power: gain 1 extra Candlelight each turn.', fx: [{ power: 'wick' }] } },
  ward:     { name: 'Cinder Ward',     cost: 1, type: 'power', rarity: 'common', art: 'shield', hue: 185,
              text: 'Power: gain 3 Block at the start of your turn.', fx: [{ power: 'ward' }],
              up: { text: 'Power: gain 5 Block at the start of your turn.', fx: [{ power: 'ward' }] } },
  rite:     { name: 'Ashen Rite',      cost: 1, type: 'skill',  rarity: 'common', art: 'rune', hue: 275,
              text: 'Gain 2 Strength. Exhaust.', fx: [{ str: 2 }], exhaust: true,
              up: { text: 'Gain 3 Strength. Exhaust.', fx: [{ str: 3 }] } },
  riposte:  { name: 'Quill Riposte',   cost: 1, type: 'attack', rarity: 'common', art: 'quill', hue: 330,
              text: 'Deal 5 damage. Gain 5 Block.', fx: [{ dmg: 5 }, { block: 5 }],
              up: { text: 'Deal 7 damage. Gain 7 Block.', fx: [{ dmg: 7 }, { block: 7 }] } },
  oil:      { name: 'Lamp Oil',        cost: 0, type: 'skill',  rarity: 'common', art: 'drop', hue: 52,
              text: 'Apply 4 Burn. Exhaust.', fx: [{ burn: 4 }], exhaust: true,
              up: { text: 'Apply 6 Burn. Exhaust.', fx: [{ burn: 6 }] } },
  avalanche:{ name: 'Falling Stacks',  cost: 3, type: 'attack', rarity: 'rare', art: 'shelf', hue: 215,
              text: 'Deal 24 damage.', fx: [{ dmg: 24 }], up: { text: 'Deal 30 damage.', fx: [{ dmg: 30 }] } },
};

export const STARTER_DECK = ['jab', 'jab', 'jab', 'jab', 'aegis', 'aegis', 'aegis', 'aegis', 'kindle', 'margin'];
export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

// Foes of the tower. `moves` is the intent cycle the engine picks from;
// kind: attack | defend | buff | debuff | attackDebuff | summon-free specials.
export const FOES = {
  imp:     { name: 'Soot Imp',        hp: [22, 28], hue: 20,  shape: 'imp',     moves: [
             { kind: 'attack', dmg: 6, label: 'Poke' }, { kind: 'attack', dmg: 8, label: 'Jab' },
             { kind: 'debuff', weak: 1, label: 'Ash in Eyes' }] },
  hound:   { name: 'Ash Hound',       hp: [30, 37], hue: 32,  shape: 'hound',   moves: [
             { kind: 'attack', dmg: 6, hits: 2, label: 'Double Snap' }, { kind: 'attack', dmg: 10, label: 'Lunge' },
             { kind: 'buff', str: 1, label: 'Growl' }] },
  wraith:  { name: 'Cinder Wraith',   hp: [26, 33], hue: 265, shape: 'wraith',  moves: [
             { kind: 'attack', dmg: 9, label: 'Chill Touch' }, { kind: 'debuff', vuln: 2, label: 'Unbind' },
             { kind: 'defend', block: 9, label: 'Smoke Veil' }] },
  golem:   { name: 'Paper Golem',     hp: [42, 50], hue: 45,  shape: 'golem',   moves: [
             { kind: 'attack', dmg: 10, label: 'Slam' }, { kind: 'defend', block: 14, label: 'Refold' },
             { kind: 'attack', dmg: 8, label: 'Swat' }] },
  leech:   { name: 'Ink Leech',       hp: [24, 31], hue: 230, shape: 'leech',   moves: [
             { kind: 'attack', dmg: 6, label: 'Drain', heal: 4 }, { kind: 'debuff', weak: 2, label: 'Blur' },
             { kind: 'attack', dmg: 10, label: 'Latch' }] },
  ringer:  { name: 'Bell Ringer',     hp: [33, 40], hue: 190, shape: 'ringer',  moves: [
             { kind: 'attack', dmg: 8, label: 'Toll' }, { kind: 'buff', str: 1, label: 'Resonance' },
             { kind: 'attackDebuff', dmg: 6, vuln: 1, label: 'Deafening Peal' }] },
  moth:    { name: 'Lantern Moth',    hp: [19, 25], hue: 55,  shape: 'moth',    moves: [
             { kind: 'attack', dmg: 4, hits: 3, label: 'Flutter' }, { kind: 'debuff', weak: 1, label: 'Dust' }] },
  knight:  { name: 'Furnace Knight',  hp: [68, 78], hue: 10, shape: 'knight',  elite: true, moves: [
             { kind: 'attack', dmg: 12, label: 'Brand' }, { kind: 'defend', block: 16, label: 'Slag Plate' },
             { kind: 'attack', dmg: 8, hits: 2, label: 'Twin Brands' }, { kind: 'buff', str: 2, label: 'Stoke' }] },
  serpent: { name: 'Glass Serpent',   hp: [62, 72], hue: 160, shape: 'serpent', elite: true, moves: [
             { kind: 'attack', dmg: 10, label: 'Shard Bite' }, { kind: 'debuff', vuln: 2, weak: 1, label: 'Glare' },
             { kind: 'attack', dmg: 6, hits: 3, label: 'Coil Crush' }] },
  archivist: { name: 'The Pyre Archivist', hp: [118, 128], hue: 0, shape: 'archivist', boss: true, moves: [
             { kind: 'attack', dmg: 14, label: 'Final Edit' }, { kind: 'defend', block: 20, label: 'Vault Door' },
             { kind: 'attackDebuff', dmg: 10, weak: 2, label: 'Redaction' },
             { kind: 'attack', dmg: 7, hits: 3, label: 'Burning Index' }, { kind: 'buff', str: 2, label: 'Feed the Fire' }] },
};

export const ENCOUNTERS = {
  battle: [['imp', 'imp'], ['hound'], ['wraith', 'moth'], ['golem'], ['leech', 'imp'],
           ['ringer'], ['hound', 'moth'], ['wraith'], ['leech', 'leech'], ['golem', 'moth']],
  elite: [['knight'], ['serpent']],
  boss: [['archivist']],
};

export const RELICS = {
  candle:  { name: 'Brass Candleholder', icon: 'candle', text: 'Start each combat with 1 extra Candlelight.' },
  bookmark:{ name: 'Iron Bookmark',      icon: 'blade',  text: 'Your first attack each combat deals +4 damage.' },
  spectacles:{ name: 'Reading Spectacles', icon: 'eye', text: 'Draw 1 extra card on turn 1 of each combat.' },
  kettle:  { name: 'Soot Kettle',        icon: 'drop',   text: 'Heal 4 HP after each battle.' },
  glove:   { name: 'Asbestos Glove',     icon: 'shield', text: 'Gain 6 Block at the start of each combat.' },
  quill:   { name: 'Self-Writing Quill', icon: 'quill',  text: 'Gain 1 Strength at the start of each combat.' },
  purse:   { name: 'Charred Purse',      icon: 'coin',   text: 'Battles pay 12 extra Brass.' },
  bell:    { name: 'Hand Bell',          icon: 'bell',   text: 'Foes start each combat with 1 Weak.' },
};

export const EVENTS = [
  { id: 'fountain', title: 'The Ink Fountain', art: 'drop',
    body: 'A fountain bubbles with midnight ink. Something glints at the bottom —\na brass key, or a tooth. Drinking might sharpen your mind. Or stain it.',
    choices: [
      { label: 'Drink deep  (heal 12 HP)', fx: { heal: 12 }, result: 'The ink tastes of pepper and old poems. Your wounds close.' },
      { label: 'Fish for the glint  (gain 45 Brass, lose 6 HP)', fx: { gold: 45, hurt: 6 }, result: 'A brass key! The fountain bites your wrist for it.' },
      { label: 'Walk away', fx: {}, result: 'Some pages are better left unread.' },
    ] },
  { id: 'shrine', title: 'Shrine of the First Librarian', art: 'candle',
    body: 'Candles burn in a spiral around a portrait with the face scratched out.\nAn offering bowl waits, patient as dust.',
    choices: [
      { label: 'Offer 40 Brass  (gain a relic)', fx: { gold: -40, relic: true }, result: 'The candles bow. Something heavy settles into your satchel.' },
      { label: 'Pray quietly  (upgrade a random card)', fx: { upgradeRandom: true }, result: 'A page in your deck rewrites itself in gold ink.' },
      { label: 'Snuff a candle  (lose 8 HP, gain 60 Brass)', fx: { hurt: 8, gold: 60 }, result: 'The dark pays better than the light. It also stings.' },
    ] },
  { id: 'stair', title: 'The Collapsing Stair', art: 'shelf',
    body: 'The stair ahead sags over a drop full of drifting embers.\nA rope of braided bookmarks dangles beside it.',
    choices: [
      { label: 'Leap it  (lose 7 HP, gain a rare card)', fx: { hurt: 7, card: 'rare' }, result: 'You land hard — on a rare page, which is now yours.' },
      { label: 'Climb the bookmarks  (nothing happens)', fx: {}, result: 'Slow, undignified, safe. The tower respects it.' },
      { label: 'Rest on the landing  (heal 8 HP)', fx: { heal: 8 }, result: 'You watch embers fall like slow snow.' },
    ] },
  { id: 'cat', title: 'The Archive Cat', art: 'eye',
    body: 'A cat made of smoke and marginalia sits on a warm book.\nIt looks at your deck the way editors look at first drafts.',
    choices: [
      { label: 'Let it edit  (remove a random starter card)', fx: { removeStarter: true }, result: 'It eats a page. Honestly, the deck reads better.' },
      { label: 'Scratch its ears  (heal 6 HP, gain 20 Brass)', fx: { heal: 6, gold: 20 }, result: 'It purrs like a turning page and coughs up coins.' },
      { label: 'Shoo it  (it leaves a relic behind)', fx: { relic: true }, result: 'It vanishes, leaving a small brass bell behind.' },
    ] },
];

export const NODE_META = {
  battle: { label: 'Battle', icon: 'blade',  hue: 12 },
  elite:  { label: 'Elite',  icon: 'skull',  hue: 280 },
  rest:   { label: 'Reading Nook', icon: 'candle', hue: 140 },
  shop:   { label: 'Peddler', icon: 'coin', hue: 48 },
  event:  { label: 'Mystery', icon: 'eye',  hue: 200 },
  boss:   { label: 'THE PYRE ARCHIVIST', icon: 'pyre', hue: 0 },
};

export function cardDef(inst) {
  const base = CARDS[inst.id];
  if (!inst.up) return { ...base, id: inst.id, up: false };
  return { ...base, ...base.up, id: inst.id, up: true, name: base.name + '+' };
}
