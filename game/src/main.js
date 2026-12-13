// Tidewarden Squad — game state, input, turn flow, staged screenshots.
// A complete hex-grid tactics campaign: 4 pirates vs the ghost fleet,
// a tide that re-draws the map every 3 rounds, and a Kraken boss.
import { MISSIONS, TIDES, CREW_KEYS } from './data.js';
import { hexToPixel, pixelToHex, dist, reachable, pathTo, key, hexesInRange, inBoard } from './hex.js';
import { makeUnit, alive, forecast, gainXp, knockback, moveCost, occupiedSet, terrainAt } from './units.js';
import { planGhostTurn, planCrewTurn } from './ai.js';
import { drawSea, drawBoard, drawUnit, drawFx } from './render.js';
import { drawTopBar, drawSidePanel, drawBanner, drawTitle, drawEndScreen, BTN } from './hud.js';
import { initAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const FAST = params.has('fast');
const state = {
  screen: 'title', missionIdx: 0, map: MISSIONS[0].map, units: [], round: 1, tide: 1,
  phase: 'player', selected: null, hover: null, hoverUnit: null, reachCosts: null,
  reach: null, pathPreview: null, splashPreview: null, particles: [], floats: [],
  log: [], banner: null, levels: {}, enemyQueue: [], enemyTimer: 0, shake: 0,
};
const fx = {
  float(u, text, color = '#fff', size = 19) {
    const p = hexToPixel(u.q, u.r);
    state.floats.push({ x: p.x, y: p.y - 58, text, color, size, life: 1.5 });
  },
  burst(u, color, n = 16) {
    const p = hexToPixel(u.q, u.r);
    for (let i = 0; i < n; i++) state.particles.push({
      x: p.x, y: p.y - 14, vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 200 - 40,
      size: 2.5 + Math.random() * 4, color, life: 0.8, maxLife: 0.8 });
  },
  sfx(name) { sfx[name] && sfx[name](); },
};
function log(line) { state.log.push(line); }
function banner(text, sub, ms = 1600) { state.banner = { text, sub, until: performance.now() + ms }; }

function loadMission(idx, keepLevels = true) {
  const m = MISSIONS[idx];
  state.missionIdx = idx; state.map = m.map; state.round = 1; state.tide = 1;
  state.phase = 'player'; state.selected = null; state.reachCosts = null;
  state.particles = []; state.floats = []; state.log = [];
  state.units = [
    ...m.crew.map(([kind, q, r]) => makeUnit(kind, 'crew', q, r, keepLevels ? (state.levels[kind] || 1) : 1)),
    ...m.foes.map(([kind, q, r]) => makeUnit(kind, 'ghost', q, r)),
  ];
  log(m.title); log(m.intro);
  banner(m.title, m.goal, 2200);
}
function crew() { return state.units.filter(u => alive(u) && u.side === 'crew' && u.kind !== 'turret'); }
function foes() { return state.units.filter(u => alive(u) && u.side === 'ghost'); }
function unitAt(q, r) { return state.units.find(u => alive(u) && u.q === q && u.r === r); }

function select(u) {
  state.selected = u; state.pathPreview = null; state.splashPreview = null;
  if (u && u.side === 'crew' && !u.moved && !u.acted && state.phase === 'player') {
    state.reach = reachable(u, u.move, (q, r) => moveCost(state, u, q, r), occupiedSet(state, u));
    state.reachCosts = state.reach.costs;
  } else { state.reach = null; state.reachCosts = null; }
  if (u) sfx.select();
}
function checkEnd() {
  if (state.screen !== 'battle') return true;
  if (!foes().length) {
    for (const u of crew()) { state.levels[u.kind] = u.level; }
    state.screen = state.missionIdx >= MISSIONS.length - 1 ? 'campaign' : 'victory';
    sfx.win(); return true;
  }
  if (!crew().length) { state.screen = 'defeat'; sfx.lose(); return true; }
  return false;
}
function hurt(u, dmg, source) {
  u.hp -= dmg; u.flash = 0.35;
  fx.float(u, '-' + dmg, u.side === 'crew' ? '#ff8787' : '#ffe066', 21);
  fx.burst(u, u.side === 'crew' ? '#ff6b6b' : '#b8f1ff', 12);
  if (u.hp <= 0 && !u.dead) {
    u.dead = true; fx.float(u, u.side === 'ghost' ? 'BANISHED!' : 'DOWN!', '#fff', 22);
    fx.burst(u, '#ffffff', 30); sfx.die();
    log(u.name + (u.side === 'ghost' ? ' is banished to the deep!' : ' has fallen!'));
    if (source && source.side === 'crew') gainXp(state, source, 45, fx);
    if (state.selected === u) select(null);
  }
}
function attack(attacker, defender) {
  const f = forecast(state, attacker, defender);
  attacker.acted = true; attacker.moved = true;
  if (attacker.weapon === 'cannon') { sfx.cannon(); state.shake = 7; }
  else if (attacker.kind === 'tidecaller') sfx.splash();
  else sfx.sword();
  log(attacker.name + ' hits ' + defender.name + ' for ' + f.dmg + '!');
  hurt(defender, f.dmg, attacker);
  if (attacker.kind === 'cannoneer') { // Broadside splash
    for (const other of foes().filter(o => o !== defender && dist(o, defender) <= 1)) {
      log('💥 Splash catches ' + other.name + '!'); hurt(other, Math.ceil(f.dmg / 2), attacker);
    }
    fx.burst(defender, '#f4841f', 34);
  }
  if (attacker.kind === 'tidecaller' && alive(defender)) knockback(state, attacker, defender, 2, fx);
  gainXp(state, attacker, 22, fx);
  if (alive(defender) && f.counter > 0 && dist(attacker, defender) <= defender.range &&
      dist(attacker, defender) >= defender.minRange) {
    log(defender.name + ' counter-attacks for ' + f.counter + '!');
    hurt(attacker, f.counter, defender); sfx.hurt();
  }
  select(null);
  checkEnd();
}
function useAbility(u) {
  if (!u || u.acted || state.phase !== 'player') return;
  if (u.kind === 'captain') {
    let n = 0;
    for (const ally of crew()) if (dist(u, ally) <= 2) { ally.rally = 3; fx.float(ally, '+3 ATK!', '#ffd60a', 18); n++; }
    log('📣 Captain Mara rallies ' + n + ' pirates! (+3 ATK)');
    u.acted = true; u.moved = true; sfx.level(); select(null);
  } else if (u.kind === 'shipwright') {
    const hurtAlly = crew().filter(a => a.hp < a.maxHp && dist(u, a) <= 2)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (hurtAlly) {
      const healed = Math.min(12, hurtAlly.maxHp - hurtAlly.hp);
      hurtAlly.hp += healed; fx.float(hurtAlly, '+' + healed + ' HP', '#7bf1a8', 20);
      fx.burst(hurtAlly, '#7bf1a8', 18); sfx.heal();
      log('🩹 Tomas patches ' + hurtAlly.name + ' (+' + healed + ' HP)');
    } else {
      const spot = hexesInRange(u, 1).find(h => !unitAt(h.q, h.r) && moveCost(state, u, h.q, h.r) < 99);
      if (!spot) { log('No room for a turret here!'); return; }
      const turret = makeUnit('turret', 'crew', spot.q, spot.r);
      state.units.push(turret); fx.burst(turret, '#ffd60a', 20); sfx.heal();
      log('🔧 Tomas bolts down a deck turret!');
    }
    u.acted = true; u.moved = true; gainXp(state, u, 18, fx); select(null);
  }
}
function endPlayerTurn() {
  if (state.phase !== 'player' || state.screen !== 'battle') return;
  select(null);
  state.phase = 'enemy';
  state.enemyQueue = foes().sort((a, b) => b.speed - a.speed);
  state.enemyTimer = 0;
  banner('👻 GHOST TURN', 'The fleet strikes back…', 900);
}
function startPlayerTurn() {
  state.round++;
  const newTide = [1, 2, 0][Math.floor((state.round - 1) / 3) % 3];
  if (newTide !== state.tide) {
    state.tide = newTide; sfx.tide();
    banner('🌊 ' + TIDES[newTide].name + '!', TIDES[newTide].note, 2000);
    log('🌊 The tide shifts: ' + TIDES[newTide].name);
    // anyone stranded in flooded shallows takes a soaking
    for (const u of state.units.filter(alive)) {
      if (newTide === 2 && terrainAt(state, u.q, u.r).water && !terrainAt(state, u.q, u.r).deep &&
          u.side === 'crew' && u.kind !== 'tidecaller') {
        log(u.name + ' is caught by the flood!'); hurt(u, 3, null);
      }
    }
  }
  for (const u of state.units) { u.acted = false; u.moved = false; u.rally = 0; }
  // fort healing + turret auto-fire
  for (const u of crew()) {
    const heal = terrainAt(state, u.q, u.r).heal;
    if (heal && u.hp < u.maxHp) { u.hp = Math.min(u.maxHp, u.hp + heal); fx.float(u, '+' + heal + ' fort', '#7bf1a8', 16); }
  }
  for (const turret of state.units.filter(u => alive(u) && u.kind === 'turret')) {
    const target = foes().filter(f => dist(turret, f) <= turret.range).sort((a, b) => a.hp - b.hp)[0];
    if (target) { sfx.cannon(); log('🔫 Turret fires at ' + target.name + '!'); hurt(target, Math.max(1, turret.atk - target.def), turret); }
  }
  state.phase = 'player';
  if (!checkEnd()) banner('⚓ YOUR TURN', 'Round ' + state.round + ' · ' + TIDES[state.tide].name, 900);
}
function enemyStep() {
  const ghost = state.enemyQueue.shift();
  if (!ghost) { startPlayerTurn(); return; }
  if (!alive(ghost)) return;
  const plan = planGhostTurn(state, ghost);
  if (plan) {
    ghost.q = plan.q; ghost.r = plan.r; ghost.acted = true;
    if (plan.target && alive(plan.target)) attack(ghost, plan.target);
    else log(ghost.name + ' drifts closer…');
  }
  checkEnd();
}
// ---- input ----
function inBtn(b, x, y) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }
canvas.addEventListener('pointermove', e => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * 1280 / rect.width, y = (e.clientY - rect.top) * 720 / rect.height;
  const h = pixelToHex(x, y);
  state.hover = inBoard(h.q, h.r) ? h : null;
  state.hoverUnit = state.hover ? unitAt(h.q, h.r) : null;
  const sel = state.selected;
  state.pathPreview = (sel && state.reach && state.hover && state.reachCosts.has(key(h.q, h.r)))
    ? pathTo(state.reach, h) : null;
  state.splashPreview = (sel && sel.kind === 'cannoneer' && state.hoverUnit && state.hoverUnit.side === 'ghost' &&
    dist(sel, state.hoverUnit) >= sel.minRange && dist(sel, state.hoverUnit) <= sel.range)
    ? hexesInRange(state.hoverUnit, 1) : null;
});
canvas.addEventListener('pointerdown', e => {
  initAudio();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * 1280 / rect.width, y = (e.clientY - rect.top) * 720 / rect.height;
  if (state.screen === 'title') {
    if (inBtn(BTN.start, x, y)) { state.levels = {}; loadMission(0, false); state.screen = 'battle'; }
    return;
  }
  if (state.screen !== 'battle') {
    if (inBtn(BTN.next, x, y)) {
      if (state.screen === 'victory') loadMission(state.missionIdx + 1);
      else { state.levels = {}; loadMission(0, false); }
      state.screen = 'battle';
    }
    return;
  }
  if (state.phase !== 'player') return;
  if (inBtn(BTN.endTurn, x, y)) return endPlayerTurn();
  if (inBtn(BTN.wait, x, y) && state.selected) { state.selected.acted = true; state.selected.moved = true; return select(null); }
  if (inBtn(BTN.ability, x, y)) return useAbility(state.selected);
  const h = pixelToHex(x, y);
  if (!inBoard(h.q, h.r)) return;
  const clicked = unitAt(h.q, h.r), sel = state.selected;
  if (sel && clicked && clicked.side === 'ghost' && !sel.acted &&
      dist(sel, clicked) >= sel.minRange && dist(sel, clicked) <= sel.range) return attack(sel, clicked);
  if (sel && !sel.moved && !sel.acted && state.reachCosts && state.reachCosts.has(key(h.q, h.r)) && !clicked) {
    sel.q = h.q; sel.r = h.r; sel.moved = true; sfx.move();
    fx.burst(sel, '#ffffff', 6);
    log(sel.name + ' moves to ' + terrainAt(state, h.q, h.r).name + '.');
    const keep = sel; select(null); state.selected = keep; // stay selected to attack
    return;
  }
  if (clicked && clicked.side === 'crew' && clicked.kind !== 'turret' && !clicked.acted) return select(clicked);
  if (clicked) return select(clicked.side === 'crew' ? clicked : sel);
  select(null);
});
window.addEventListener('keydown', e => {
  initAudio();
  const k = e.key.toLowerCase();
  if (state.screen === 'title' && (k === ' ' || k === 'enter')) { state.levels = {}; loadMission(0, false); state.screen = 'battle'; return; }
  if (state.screen !== 'battle') {
    if (k === 'enter' || k === ' ') {
      if (state.screen === 'victory') loadMission(state.missionIdx + 1);
      else { state.levels = {}; loadMission(0, false); }
      state.screen = 'battle';
    }
    return;
  }
  if (k === 'e') endPlayerTurn();
  else if (k === 'q') useAbility(state.selected);
  else if (k === 'w' && state.selected) { state.selected.acted = true; state.selected.moved = true; select(null); }
  else if (k === 'escape') select(null);
  else if (k === 'tab') { e.preventDefault(); const next = crew().find(u => !u.acted); if (next) select(next); }
});
// ---- staged screenshots (?shot=cover|cannon|kraken|title) ----
function stageShot(name) {
  state.screen = 'battle';
  if (name === 'title') { loadMission(0, false); state.screen = 'title'; state.banner = null; return; }
  if (name === 'kraken') {
    loadMission(2, false);
    const by = k => state.units.find(u => u.kind === k);
    by('captain').q = 3; by('captain').r = 3; by('cannoneer').q = 3; by('cannoneer').r = 4;
    by('tidecaller').q = 4; by('tidecaller').r = 2; by('shipwright').q = 3; by('shipwright').r = 2;
    by('kraken').hp = 52; by('tentacle').hp = 13;
    state.round = 4; state.tide = 2;
    log('🌊 HIGH TIDE floods the galleon deck!'); log('Sela readies a Riptide…');
    select(by('tidecaller')); state.hoverUnit = by('kraken'); state.hover = { q: 6, r: 3 };
  } else if (name === 'cannon') {
    loadMission(1, false);
    const by = k => state.units.find(u => u.kind === k);
    by('cannoneer').q = 3; by('cannoneer').r = 3; by('captain').q = 3; by('captain').r = 2;
    by('tidecaller').q = 2; by('tidecaller').r = 4; by('shipwright').q = 2; by('shipwright').r = 3;
    state.round = 3;
    log('Boom Bram lines up the Broadside…'); log('💥 Splash will catch three ghosts!');
    select(by('cannoneer'));
    const brute = state.units.find(u => u.kind === 'brute');
    const displaced = unitAt(6, 2); if (displaced) { displaced.q = 5; displaced.r = 3; }
    brute.q = 6; brute.r = 2; brute.hp = 29;
    state.hoverUnit = brute; state.hover = { q: brute.q, r: brute.r };
    state.splashPreview = hexesInRange(brute, 1);
  } else { // cover: live mid-battle, captain about to board
    loadMission(0, false);
    const by = k => state.units.find(u => u.kind === k);
    by('captain').q = 4; by('captain').r = 3; by('cannoneer').q = 3; by('cannoneer').r = 4;
    by('tidecaller').q = 4; by('tidecaller').r = 5; by('shipwright').q = 3; by('shipwright').r = 2;
    const ghosts = state.units.filter(u => u.side === 'ghost');
    ghosts[0].q = 5; ghosts[0].r = 3; ghosts[0].hp = 9;
    ghosts[1].q = 6; ghosts[1].r = 2; ghosts[2].hp = 11;
    by('captain').hp = 27; by('tidecaller').hp = 19;
    state.round = 2;
    log('Captain Mara boards the ghost sailor!'); log('🌊 Tide shifts next round — plan ahead!');
    select(by('captain'));
    state.hoverUnit = ghosts[0]; state.hover = { q: 5, r: 3 };
    state.pathPreview = [{ q: 4, r: 3 }, { q: 5, r: 2 }, { q: 6, r: 2 }];
  }
  state.banner = null;
}
// ---- main loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (state.screen === 'battle' && state.phase === 'enemy') {
    state.enemyTimer += dt;
    if (state.enemyTimer > (FAST ? 0.07 : 0.62)) { state.enemyTimer = 0; enemyStep(); }
  }
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.life -= dt; }
  state.particles = state.particles.filter(p => p.life > 0);
  for (const f of state.floats) { f.y -= 42 * dt; f.life -= dt; }
  state.floats = state.floats.filter(f => f.life > 0);
  for (const u of state.units) if (u.flash > 0) u.flash -= dt;
  ctx.save();
  if (state.shake > 0) { ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake); state.shake *= 0.82; if (state.shake < 0.4) state.shake = 0; }
  drawSea(ctx, t);
  drawBoard(ctx, state, t);
  const sorted = state.units.filter(alive).sort((a, b) => a.r - b.r);
  for (const u of sorted) drawUnit(ctx, u, t, { selected: state.selected === u });
  drawFx(ctx, state, dt);
  drawTopBar(ctx, state, t);
  drawSidePanel(ctx, state, t);
  drawBanner(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state, t);
  if (['victory', 'defeat', 'campaign'].includes(state.screen)) drawEndScreen(ctx, state, t);
  ctx.restore();
  requestAnimationFrame(frame);
}
loadMission(0, false);
state.screen = 'title'; state.banner = null;
if (params.get('shot')) stageShot(params.get('shot'));
requestAnimationFrame(frame);
// headless playtest / demo hooks
window.__tide = {
  state: () => ({ screen: state.screen, phase: state.phase, round: state.round, tide: state.tide,
    mission: state.missionIdx, crew: crew().map(u => u.kind + ':' + u.hp), foes: foes().length,
    selected: state.selected ? state.selected.kind : null }),
  start() { state.levels = {}; loadMission(0, false); state.screen = 'battle'; state.banner = null; },
  crewScreenPos(kind) { const u = state.units.find(x => x.kind === kind); const p = hexToPixel(u.q, u.r); return { x: p.x, y: p.y }; },
  autoRound() {
    if (state.screen !== 'battle' || state.phase !== 'player') return 'not-player';
    for (const u of crew()) {
      if (!alive(u) || u.acted || state.screen !== 'battle') continue;
      if (u.kind === 'captain' && state.round === 1) { useAbility(u); continue; }
      const plan = planCrewTurn(state, u);
      if (!plan) continue;
      if (plan.heal) { select(u); useAbility(u); continue; }
      u.q = plan.q; u.r = plan.r; u.moved = true;
      if (plan.target && alive(plan.target)) attack(u, plan.target);
      else { u.acted = true; }
    }
    if (state.screen === 'battle') endPlayerTurn();
    return 'ok';
  },
};
