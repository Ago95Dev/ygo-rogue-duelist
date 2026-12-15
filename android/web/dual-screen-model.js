// Read-only projection. No save, engine, network, or storage access in this module.
export const asList = value => Array.isArray(value) ? value : [];
const faceUp = card => !!(Number(card?.position) & 5);
const number = x => typeof x === 'number' && Number.isFinite(x) ? x : null;

export function localArt(src) {
  // Deliberately excludes remote URLs, blob URLs (mod/localized art), and traversal.
  if (typeof src !== 'string') return '';
  const clean = src.replace(/^https:\/\/appassets\.androidplatform\.net\//, '').replace(/^\//, '');
  return /^(assets|textures)\/[\w./ -]+\.(png|jpe?g|webp|gif)$/i.test(clean) &&
    !clean.split('/').some(p => p === '..' || p === '.') ? '/' + clean : '';
}
export function archetypeNames(c, catalog) {
  const codes = asList(c?.data?.setcodes).map(Number);
  return [...new Set(asList(catalog).filter(([code]) => codes.some(x =>
    (x & 0xfff) === (code & 0xfff) && (x & code & 0xf000) === (code & 0xf000)
  )).map(([, name]) => name))];
}
export function cardRecord(c, {stats, art, names = [], limit = null, live} = {}) {
  if (!c?.data || !c.name || !Number.isFinite(Number(c.id))) return null;
  const type = Number(c.data.type), monster = !!(type & 1);
  return { id: Number(c.id), name: String(c.name), type: String(c.type || ''),
    text: String(c.desc || ''), art: localArt(art), archetypes: names,
    extra: !!(type & (0x40 | 0x2000 | 0x800000 | 0x4000000)),
    alias: Number(c.data.alias) || Number(c.id), copyLimit: limit,
    ...(monster ? {level: number(live?.level ?? c.level), race: String(c.race || ''),
      attribute: String(c.attribute || ''), atk: number(live?.attack ?? stats?.[0] ?? c.atk),
      def: number(live?.defense ?? stats?.[1] ?? c.defense)} : {}),
    ...(live ? {position: faceUp(live) ? 'face-up' : 'face-down'} : {}), count: 1 };
}
// Separate variants with different effective stats; identical cards aggregate by count.
export function groupCards(rows) {
  const grouped = new Map();
  for (const row of rows.filter(Boolean)) {
    const {count, ...spec} = row, key = JSON.stringify(spec);
    if (grouped.has(key)) grouped.get(key).count += count;
    else grouped.set(key, {...row});
  }
  return [...grouped.values()];
}

// Online/Tag/Hotseat: only mirror the already-rendered stock inspection. Do
// not touch the engine, inventory, actions, hidden zones, or export in this mode.
export function visibleInspection(root) {
  const pane=root?.querySelector('.duel > .inspection');
  if(!pane||pane.hidden||pane.getAttribute('aria-hidden')==='true'||pane.closest('[hidden]'))return null;
  const name=pane.querySelector('h3')?.textContent?.trim();
  if(!name)return null;
  return {name, type:pane.querySelector('.badges')?.textContent?.trim()||'',
    text:pane.querySelector('.card-text')?.textContent?.trim()||pane.textContent.trim(),
    art:localArt(pane.querySelector('img')?.getAttribute('src')||'')};
}
export function duelProjection(s, {describe, selected, logs, phase, identity}) {
  if (!s || s.tag || s.players?.length !== 2) return null;
  const [own, enemy] = s.players;
  const cards = entries => asList(entries).filter(Boolean);
  const show = entries => cards(entries).map(x => describe(x.code, x)).filter(Boolean);
  const field = p => [...cards(p.monsters), ...cards(p.spells)];
  const visibleEnemy = field(enemy).filter(faceUp);
  const effects = [];
  for (const [side, label] of [[own, 'You'], [enemy, 'Opponent']]) {
    for (const x of field(side).filter(faceUp)) {
      const raw = describe(x.code, x);
      if (raw && (/continuous|field spell|equip spell/i.test(raw.type) || x.is_disabled))
        effects.push({name: raw.name, owner: label, text: x.is_disabled ? 'Effect negated.' : raw.text});
    }
  }
  // Opponent hand/deck/extra and face-down cards are intentionally not serialized.
  return {screen: 'duel', duelIdentity: identity, turn: s.turn, player: s.player,
    lp: s.lp?.[0], enemyLp: s.lp?.[1], phase, selected,
    hand: show(own.hand), ownField: show(field(own)), enemyField: show(visibleEnemy),
    enemyFacedown: field(enemy).filter(x => !faceUp(x)).length,
    ownGrave: show(own.grave), enemyGrave: show(enemy.grave), activeEffects: effects,
    duelLog: asList(logs).filter(x => typeof x === 'string').slice(0, 60).map(text => ({text})).reverse() };
}
export function formatSnapshot(c) {
  const row = x => [x.name, x.id != null && '#' + x.id, x.count > 1 && '×' + x.count,
    x.type, x.extra === true && 'Extra Deck', x.level != null && 'Level ' + x.level,
    x.atk != null && 'ATK ' + x.atk, x.def != null && 'DEF ' + x.def,
    x.race, x.attribute, x.position, asList(x.archetypes).join('/'),
    x.copyLimit != null && 'Copy limit ' + x.copyLimit, x.alias && x.alias !== x.id && 'Alias #' + x.alias,
    x.price != null && 'Cost ' + x.price + ' ' + (x.currency || 'coins'),
    x.price != null && (x.affordable ? 'Affordable' : 'Not affordable'), x.text]
    .filter(x => x !== false && x != null && x !== '').map(x => String(x).replace(/\s+/g,' ')).join(' | ');
  const section = (name, values, fmt = row) => values?.length ? name + ':\n' + values.map(fmt).join('\n') : '';
  return ['Rogue Duelist — visible game snapshot (not Master Duel).',
    'Screen: ' + c.screen + (c.character ? ' | Duelist: ' + c.character : '') +
    (c.gold != null ? ' | Coins: ' + c.gold : '') + (c.lp != null ? ' | LP: ' + c.lp : '') +
    (c.enemyLp != null ? ' | Opponent LP: ' + c.enemyLp : '') +
    (c.phase ? ' | ' + c.phase + ' | Turn ' + c.turn : ''),
    c.minimum != null ? 'Main Deck: ' + c.minimum + '–' + c.maximum + ' | Extra limit: ' + c.extraLimit +
      ' | ' + (c.readOnlyDeck ? 'Fixed deck' : 'Editable deck') : '',
    c.copyRules, section('Relics', c.relics, x => x.name + (x.text ? ' | ' + x.text : '')),
    section('Current deck', c.deck), section('Owned card inventory (totals, not additions)', c.inventory),
    section('Visible shop offers', c.offers), section('Visible reward choices', c.rewards, String),
    section('Your hand', c.hand), section('Your field', c.ownField),
    section('Opponent face-up field', c.enemyField), section('Your graveyard', c.ownGrave),
    section('Opponent graveyard', c.enemyGrave),
    c.enemyFacedown != null ? 'Opponent face-down cards: ' + c.enemyFacedown : '',
    c.selected ? 'Highlighted card: ' + row(c.selected) : '',
    'Use only this snapshot; do not assume unlisted offers or owned cards. Card quantities are totals, and modified copies may appear separately.']
    .filter(Boolean).join('\n\n');
}
