// Ghost fleet AI: focus fire on the weakest crew, use cover, keep ranged
// units at firing distance, brutes charge, the Kraken hunts the captain.
import { dist, reachable, key } from './hex.js';
import { alive, forecast, moveCost, occupiedSet, terrainAt } from './units.js';

export function planGhostTurn(state, ghost) {
  const targets = state.units.filter(u => alive(u) && u.side === 'crew' && u.kind !== 'turret');
  const turrets = state.units.filter(u => alive(u) && u.kind === 'turret');
  const pool = targets.length ? targets : turrets;
  if (!pool.length) return null;
  const reach = reachable(ghost, ghost.move, (q, r) => moveCost(state, ghost, q, r), occupiedSet(state, ghost));
  let best = null;
  for (const k of reach.costs.keys()) {
    const [q, r] = k.split(',').map(Number);
    const cover = terrainAt(state, q, r).cover;
    for (const t of pool) {
      const d = dist({ q, r }, t);
      let score = cover * 2 - reach.costs.get(k) * 0.3;
      if (d >= ghost.minRange && d <= ghost.range) {
        const probe = { ...ghost, q, r };
        const f = forecast(state, probe, t);
        score += 40 + f.dmg * 3 + (f.lethal ? 120 : 0) + (t.maxHp - t.hp) * 0.8
               + (ghost.kind === 'kraken' && t.kind === 'captain' ? 25 : 0)
               + (t.kind === 'shipwright' ? 12 : 0) - f.counter * 2;
      } else {
        score += 18 - d * 4; // close the distance
        if (ghost.range > 1 && d < ghost.minRange) score -= 30; // gunners keep away
      }
      if (!best || score > best.score) best = { score, q, r, target: (d >= ghost.minRange && d <= ghost.range) ? t : null };
    }
  }
  return best;
}
// Crew auto-play (used by the headless playtest + demo mode): same brain, kinder.
export function planCrewTurn(state, unit) {
  const foes = state.units.filter(u => alive(u) && u.side === 'ghost');
  if (!foes.length) return null;
  if (unit.kind === 'shipwright') {
    const hurt = state.units.filter(u => alive(u) && u.side === 'crew' && u.hp < u.maxHp - 6)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (hurt && dist(unit, hurt) <= 2) return { q: unit.q, r: unit.r, heal: hurt };
  }
  const reach = reachable(unit, unit.move, (q, r) => moveCost(state, unit, q, r), occupiedSet(state, unit));
  let best = null;
  for (const k of reach.costs.keys()) {
    const [q, r] = k.split(',').map(Number);
    for (const t of foes) {
      const d = dist({ q, r }, t);
      let score = terrainAt(state, q, r).cover * 2 - reach.costs.get(k) * 0.3;
      const inRange = d >= unit.minRange && d <= unit.range;
      if (inRange) {
        const f = forecast(state, { ...unit, q, r }, t);
        score += 40 + f.dmg * 3 + (f.lethal ? 120 : 0) - f.counter * 2.5;
        if (unit.kind === 'cannoneer') score += foes.filter(o => dist(o, t) <= 1).length * 14;
        if (unit.kind === 'tidecaller' && terrainAt(state, t.q, t.r).water) score += 18;
      } else score += 16 - d * 4;
      if (!best || score > best.score) best = { score, q, r, target: inRange ? t : null };
    }
  }
  return best;
}
export { key };
