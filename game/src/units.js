// Unit factory + combat rules: damage forecast, knockback, drowning, XP.
import { CLASSES, TERRAIN } from './data.js';
import { dist, key, inBoard } from './hex.js';

let nextId = 1;
export function makeUnit(kind, side, q, r, level = 1) {
  const c = CLASSES[kind];
  const bonus = side === 'crew' ? (level - 1) : 0;
  return { id: nextId++, kind, side, q, r, name: c.name, role: c.role,
    hp: c.hp + bonus * 4, maxHp: c.hp + bonus * 4, atk: c.atk + bonus, def: c.def,
    move: c.move, range: c.range, minRange: c.minRange || 1, speed: c.speed,
    color: c.color, hat: c.hat, weapon: c.weapon, desc: c.desc, ability: c.ability || '',
    level, xp: 0, acted: false, moved: false, rally: 0, flash: 0, dead: false, bobSeed: Math.random() * 9 };
}
export const alive = u => u && !u.dead && u.hp > 0;
export function terrainAt(state, q, r) { return TERRAIN[state.map[r][q]]; }
// Movement cost with the tide: high tide floods shallows for landlubbers.
export function moveCost(state, unit, q, r) {
  const t = terrainAt(state, q, r);
  if (t.blocked) return 99;
  const swimmer = unit.kind === 'tidecaller' || unit.side === 'ghost' || unit.kind === 'kraken' || unit.kind === 'tentacle';
  if (t.deep) return swimmer && unit.side === 'ghost' ? 2 : 99;
  if (t.water) {
    if (swimmer) return 1;
    if (state.tide === 0) return 1;          // low tide: walk the shallows
    if (state.tide === 2) return 99;         // high tide: flooded!
    return t.cost;
  }
  return t.cost;
}
export function forecast(state, attacker, defender) {
  const cover = terrainAt(state, defender.q, defender.r).cover;
  const dmg = Math.max(1, attacker.atk + attacker.rally - defender.def - cover);
  const d = dist(attacker, defender);
  const canCounter = alive(defender) && d >= defender.minRange && d <= defender.range && defender.kind !== 'turret';
  const counter = canCounter ? Math.max(1, Math.floor((defender.atk - attacker.def -
    terrainAt(state, attacker.q, attacker.r).cover) / 2)) : 0;
  return { dmg, counter, cover, lethal: dmg >= defender.hp, counterLethal: counter >= attacker.hp };
}
export function gainXp(state, unit, amount, fx) {
  if (unit.side !== 'crew' || unit.kind === 'turret') return;
  unit.xp += amount;
  while (unit.xp >= 100) {
    unit.xp -= 100; unit.level++; unit.maxHp += 4; unit.hp = Math.min(unit.maxHp, unit.hp + 8); unit.atk += 1;
    fx.float(unit, 'LEVEL UP! Lv' + unit.level, '#ffd60a', 22); fx.sfx('level'); fx.burst(unit, '#ffd60a', 22);
  }
}
// Riptide knockback: shove away from the tidecaller; deep sea = drowning damage.
export function knockback(state, attacker, defender, steps, fx) {
  const dq = Math.sign(defender.q - attacker.q), dr = Math.sign(defender.r - attacker.r);
  let moved = 0;
  for (let i = 0; i < steps; i++) {
    const nq = defender.q + (dq || (i % 2 ? 1 : 0)), nr = defender.r + dr;
    if (!inBoard(nq, nr)) { defender.hp -= 4; fx.float(defender, 'SLAM! -4', '#fff', 18); break; }
    if (state.units.some(u => alive(u) && u.q === nq && u.r === nr)) { defender.hp -= 3; fx.float(defender, 'CRASH! -3', '#fff', 18); break; }
    if (terrainAt(state, nq, nr).blocked) { defender.hp -= 4; fx.float(defender, 'SLAM! -4', '#fff', 18); break; }
    defender.q = nq; defender.r = nr; moved++;
  }
  if (moved) fx.sfx('splash');
  const t = terrainAt(state, defender.q, defender.r);
  if (t.deep && defender.side === 'crew') { defender.hp -= 8; fx.float(defender, 'DROWNING! -8', '#4cc9f0', 19); }
  if (t.deep && defender.kind !== 'kraken' && defender.kind !== 'tentacle' && defender.side === 'ghost') {
    defender.hp -= 5; fx.float(defender, 'BANISHED DEEP! -5', '#4cc9f0', 18);
  }
  return moved;
}
export function occupiedSet(state, except) {
  const s = new Set();
  for (const u of state.units) if (alive(u) && u !== except) s.add(key(u.q, u.r));
  return s;
}
