// HUD: top bar with turn order, side panel (unit card, forecast, log, buttons),
// title / intro / victory screens.
import { MISSIONS, TIDES } from './data.js';
import { alive, forecast, terrainAt } from './units.js';
import { drawUnit } from './render.js';

export const BTN = {
  endTurn: { x: 978, y: 636, w: 128, h: 52, label: 'END TURN  [E]' },
  ability: { x: 1118, y: 636, w: 140, h: 52, label: 'ABILITY  [Q]' },
  wait:    { x: 978, y: 576, w: 128, h: 46, label: 'Wait  [W]' },
  start:   { x: 490, y: 560, w: 300, h: 62, label: '⚓  SET SAIL!' },
  next:    { x: 490, y: 520, w: 300, h: 62, label: 'NEXT MISSION ▶' },
};
function panel(ctx, x, y, w, h, fill = 'rgba(6,32,52,0.88)') {
  ctx.fillStyle = fill; ctx.strokeStyle = 'rgba(255,214,10,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
}
export function drawButton(ctx, b, enabled, t, primary = false) {
  const pulse = enabled && primary ? Math.sin(t * 4) * 0.08 + 1 : 1;
  ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(pulse, pulse);
  ctx.fillStyle = !enabled ? '#3a4a5a' : primary ? '#e63946' : '#14638f';
  ctx.strokeStyle = enabled ? '#ffd60a' : '#5a6a7a'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = enabled ? '#fff' : '#8a9aaa'; ctx.font = '900 17px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(b.label, 0, 6); ctx.restore();
}
export function drawTopBar(ctx, state, t) {
  panel(ctx, 12, 10, 1256, 66, 'rgba(6,32,52,0.92)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd60a'; ctx.font = '900 31px system-ui';
  ctx.fillText('🏴‍☠️ TIDEWARDEN SQUAD', 26, 50);
  const m = MISSIONS[state.missionIdx];
  ctx.fillStyle = '#caf0f8'; ctx.font = 'bold 16px system-ui';
  ctx.fillText(m.title + '   ·   Round ' + state.round, 470, 36);
  const tide = TIDES[state.tide];
  ctx.fillStyle = state.tide === 2 ? '#ff9e6b' : '#7bf1a8'; ctx.font = '900 16px system-ui';
  ctx.fillText('🌊 ' + tide.name + (state.round % 3 === 0 ? ' — tide shifts next round!' : ''), 470, 60);
  // turn order strip (by speed)
  const order = state.units.filter(alive).sort((a, b) => b.speed - a.speed);
  ctx.font = 'bold 11px system-ui'; ctx.fillStyle = '#9fd8ef';
  ctx.fillText('TURN ORDER', 952, 28);
  order.slice(0, 9).forEach((u, i) => {
    const x = 952 + i * 34, y = 52;
    ctx.beginPath(); ctx.arc(x, y, 14, 0, 7);
    ctx.fillStyle = u.side === 'crew' ? u.color : '#3c096c'; ctx.fill();
    ctx.strokeStyle = state.selected === u ? '#ffd60a' : u.acted ? '#556' : '#fff';
    ctx.lineWidth = state.selected === u ? 3.4 : 1.8; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(u.name[0], x, y + 5); ctx.textAlign = 'left';
    if (u.acted) { ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(x - 9, y - 9); ctx.lineTo(x + 9, y + 9); ctx.stroke(); }
  });
  ctx.fillStyle = state.phase === 'player' ? '#7bf1a8' : '#ff9e6b';
  ctx.font = '900 15px system-ui';
  ctx.fillText(state.phase === 'player' ? '▶ YOUR TURN' : '👻 GHOST TURN…', 26, 70 - 2);
}
export function drawSidePanel(ctx, state, t) {
  panel(ctx, 962, 88, 306, 472);
  const sel = state.selected, hov = state.hoverUnit;
  const focus = hov || sel;
  ctx.textAlign = 'left';
  if (focus) {
    ctx.fillStyle = focus.side === 'crew' ? '#7bf1a8' : '#e0aaff';
    ctx.font = '900 21px system-ui';
    ctx.fillText(focus.name, 978, 120);
    ctx.fillStyle = '#caf0f8'; ctx.font = 'bold 13.5px system-ui';
    ctx.fillText(focus.role + (focus.side === 'crew' && focus.kind !== 'turret' ? '  ·  Lv' + focus.level + '  XP ' + focus.xp + '/100' : ''), 978, 141);
    const stats = [['❤ HP', focus.hp + '/' + focus.maxHp], ['⚔ ATK', focus.atk + (focus.rally ? ' (+' + focus.rally + ')' : '')],
      ['🛡 DEF', focus.def], ['👢 MOVE', focus.move], ['🎯 RANGE', focus.minRange > 1 ? focus.minRange + '–' + focus.range : focus.range],
      ['🌴 TILE', terrainAt(state, focus.q, focus.r).name.split(' ')[0] + (terrainAt(state, focus.q, focus.r).cover ? ' +' + terrainAt(state, focus.q, focus.r).cover : '')]];
    stats.forEach(([k, v], i) => {
      const x = 978 + (i % 2) * 148, y = 168 + Math.floor(i / 2) * 26;
      ctx.fillStyle = '#9fd8ef'; ctx.font = 'bold 13px system-ui'; ctx.fillText(k, x, y);
      ctx.fillStyle = '#fff'; ctx.font = '900 15px system-ui'; ctx.fillText(String(v), x + (i === 5 ? 70 : 76), y);
    });
    ctx.fillStyle = '#d7eef7'; ctx.font = '13.5px system-ui';
    wrap(ctx, focus.desc, 978, 256, 276, 18);
    if (focus.ability) { ctx.fillStyle = '#ffd60a'; ctx.font = 'bold 13px system-ui';
      wrap(ctx, '★ ' + focus.ability, 978, 300, 276, 17); }
  } else {
    ctx.fillStyle = '#ffd60a'; ctx.font = '900 19px system-ui'; ctx.fillText('Select a pirate!', 978, 122);
    ctx.fillStyle = '#d7eef7'; ctx.font = '14px system-ui';
    wrap(ctx, 'Click a crew member: yellow hexes = move, red hexes = attack. Hover a ghost for the damage forecast.', 978, 148, 276, 19);
  }
  // damage forecast box
  if (sel && hov && hov.side === 'ghost' && state.phase === 'player') {
    const f = forecast(state, sel, hov);
    panel(ctx, 974, 330, 282, 104, 'rgba(90,10,20,0.9)');
    ctx.fillStyle = '#ffd60a'; ctx.font = '900 16px system-ui'; ctx.fillText('⚔ DAMAGE FORECAST', 988, 356);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui';
    ctx.fillText(sel.name.split(' ')[0] + ' → ' + hov.name + ': ' + f.dmg + ' dmg' + (f.lethal ? ' 💀 KILL!' : ''), 988, 382);
    ctx.fillStyle = f.counter ? '#ff9e6b' : '#7bf1a8';
    ctx.fillText(f.counter ? 'Counter-attack: ' + f.counter + ' back' + (f.counterLethal ? '  💀 DEADLY!' : '') : 'No counter-attack. Safe!', 988, 406);
    if (sel.kind === 'cannoneer') { ctx.fillStyle = '#f4a261'; ctx.fillText('💥 Broadside splashes neighbours!', 988, 428); }
    if (sel.kind === 'tidecaller') { ctx.fillStyle = '#4cc9f0'; ctx.fillText('🌊 Riptide knocks it back 2 hexes!', 988, 428); }
  } else {
    // mission goal + tide note
    panel(ctx, 974, 330, 282, 104, 'rgba(10,60,40,0.85)');
    ctx.fillStyle = '#7bf1a8'; ctx.font = '900 14.5px system-ui';
    wrap(ctx, '🎯 ' + MISSIONS[state.missionIdx].goal, 988, 354, 256, 18);
    ctx.fillStyle = '#d7eef7'; ctx.font = '13px system-ui';
    wrap(ctx, TIDES[state.tide].note, 988, 396, 256, 17);
    const foes = state.units.filter(u => alive(u) && u.side === 'ghost').length;
    ctx.fillStyle = '#ffd60a'; ctx.font = '900 15px system-ui';
    ctx.fillText('👻 Ghosts remaining: ' + foes, 988, 428);
  }
  // battle log
  ctx.fillStyle = '#9fd8ef'; ctx.font = '900 13px system-ui'; ctx.fillText('📜 BATTLE LOG', 978, 462);
  ctx.font = '13px system-ui';
  state.log.slice(-5).forEach((line, i) => {
    ctx.fillStyle = i === Math.min(4, state.log.length - 1) ? '#fff' : '#a8c8d8';
    ctx.fillText(line.slice(0, 40), 978, 484 + i * 19);
  });
  const canAct = state.phase === 'player' && sel && !sel.acted;
  drawButton(ctx, BTN.wait, !!canAct, t);
  ctx.fillStyle = '#9fd8ef'; ctx.font = '12.5px system-ui';
  ctx.fillText('Click unit → move → attack.', 978, 572 - 6);
  drawButton(ctx, BTN.endTurn, state.phase === 'player', t, state.phase === 'player');
  const abilityLabel = sel ? { captain: 'RALLY [Q]', shipwright: 'HEAL/TURRET [Q]' }[sel.kind] : null;
  drawButton(ctx, { ...BTN.ability, label: abilityLabel || 'ABILITY [Q]' }, !!(canAct && abilityLabel), t);
}
function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { ctx.fillText(line, x, yy); line = ''; yy += lh; }
    line += w + ' ';
  }
  ctx.fillText(line, x, yy); return yy;
}
export function drawBanner(ctx, state) {
  if (!state.banner || performance.now() > state.banner.until) return;
  const left = state.banner.until - performance.now();
  ctx.globalAlpha = Math.min(1, left / 350);
  panel(ctx, 250, 300, 480, 96, 'rgba(6,32,52,0.94)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd60a'; ctx.font = '900 38px system-ui';
  ctx.fillText(state.banner.text, 490, 348);
  ctx.fillStyle = '#caf0f8'; ctx.font = 'bold 16px system-ui';
  ctx.fillText(state.banner.sub || '', 490, 376);
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
}
export function drawTitle(ctx, state, t) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4,26,44,0.55)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.font = '900 84px system-ui';
  ctx.lineWidth = 10; ctx.strokeStyle = '#06283d';
  ctx.strokeText('TIDEWARDEN', 640, 168); ctx.fillStyle = '#ffd60a'; ctx.fillText('TIDEWARDEN', 640, 168);
  ctx.strokeText('S Q U A D', 640, 252); ctx.fillStyle = '#fff'; ctx.fillText('S Q U A D', 640, 252);
  ctx.fillStyle = '#caf0f8'; ctx.font = 'bold 21px system-ui';
  ctx.fillText('Hex-grid pirate tactics · 4 heroes · ghost fleet · a living tide · THE KRAKEN', 640, 296);
  // crew showcase
  const crew = state.units.filter(u => u.side === 'crew');
  crew.forEach((u, i) => {
    const fake = { ...u, q: 0, r: 0 };
    ctx.save(); ctx.translate(400 + i * 160 - 86, 392 - 150); ctx.scale(1.7, 1.7);
    drawUnit(ctx, fake, t + i, { noHp: true }); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '900 16px system-ui';
    ctx.fillText(u.name, 400 + i * 160, 500);
    ctx.fillStyle = '#9fd8ef'; ctx.font = '13px system-ui';
    ctx.fillText(u.role, 400 + i * 160, 520);
  });
  drawButton(ctx, BTN.start, true, t, true);
  ctx.fillStyle = '#d7eef7'; ctx.font = '15px system-ui';
  ctx.fillText('Mouse: select → move → attack   ·   E end turn   ·   Q ability   ·   Esc cancel', 640, 662);
  ctx.textAlign = 'left';
}
export function drawEndScreen(ctx, state, t) {
  ctx.fillStyle = 'rgba(4,26,44,0.72)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  const win = state.screen !== 'defeat';
  ctx.font = '900 72px system-ui'; ctx.lineWidth = 9; ctx.strokeStyle = '#06283d';
  const title = state.screen === 'campaign' ? '🏆 SEA SET FREE!' : win ? '⚓ VICTORY!' : '💀 THE GHOSTS WIN…';
  ctx.strokeText(title, 640, 240); ctx.fillStyle = win ? '#ffd60a' : '#ff6b6b'; ctx.fillText(title, 640, 240);
  ctx.fillStyle = '#caf0f8'; ctx.font = 'bold 20px system-ui';
  ctx.fillText(state.screen === 'campaign' ? 'The Kraken sinks. The harbour bell rings again. You are legends!'
    : win ? MISSIONS[state.missionIdx].title + ' cleared in ' + state.round + ' rounds!'
    : 'Your crew joins the ghost fleet. The tide will bring another chance…', 640, 292);
  state.units.filter(u => u.side === 'crew' && u.kind !== 'turret').forEach((u, i) => {
    ctx.fillStyle = alive(u) ? '#7bf1a8' : '#ff6b6b'; ctx.font = 'bold 18px system-ui';
    ctx.fillText((alive(u) ? '✔ ' : '✘ ') + u.name + '  Lv' + u.level + '  HP ' + Math.max(0, u.hp) + '/' + u.maxHp, 640, 348 + i * 32);
  });
  drawButton(ctx, { ...BTN.next, label: state.screen === 'defeat' ? 'TRY AGAIN ↻' : state.screen === 'campaign' ? 'PLAY AGAIN ↻' : 'NEXT MISSION ▶' }, true, t, true);
  ctx.textAlign = 'left';
}
