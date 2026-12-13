// Tidewarden Squad — campaign data: crew classes, ghost fleet, terrain, missions.
// Terrain legend: . sand  g grass  p palm grove (cover)  f fort (cover+heal)
//                 ~ shallow water  D deep sea  r reef  # rock (blocked)
export const CLASSES = {
  captain:    { name:'Captain Mara', role:'Captain · Boarding', hp:34, atk:11, def:3, move:4, range:1, speed:9,
                color:'#e63946', hat:'#1d3557', weapon:'cutlass',
                ability:'Rallying Shout: +3 ATK to allies within 2 hexes', desc:'Boards ghost ships up close. Her rally turns the whole crew deadly.' },
  cannoneer:  { name:'Boom Bram', role:'Cannoneer · AoE', hp:26, atk:10, def:2, move:3, range:3, minRange:2, speed:6,
                color:'#f4841f', hat:'#5a189a', weapon:'cannon',
                ability:'Broadside: splash damage to target + neighbours', desc:'Lobs cannonballs 2–3 hexes. Splashes everyone standing nearby.' },
  tidecaller: { name:'Sela of the Deep', role:'Tidecaller · Knockback', hp:24, atk:9, def:1, move:4, range:2, speed:8,
                color:'#00a6c8', hat:'#073b4c', weapon:'staff',
                ability:'Riptide: knock enemy back 2 hexes (drowning hurts!)', desc:'Commands the sea itself. Shoves ghosts into deep water to drown.' },
  shipwright: { name:'Old Tomas', role:'Shipwright · Healer', hp:28, atk:7, def:3, move:3, range:1, speed:5,
                color:'#2a9d4a', hat:'#7f4f24', weapon:'hammer',
                ability:'Patch & Turret: heal ally 12, or drop a deck turret', desc:'Keeps the crew alive and bolts a turret to any hex he touches.' },
  ghost:      { name:'Ghost Sailor', role:'Ghost · Melee', hp:20, atk:7, def:1, move:4, range:1, speed:7,
                color:'#b8f1ff', hat:'#33566b', weapon:'cutlass', desc:'A drowned sailor who never got the message.' },
  gunner:     { name:'Ghost Gunner', role:'Ghost · Ranged', hp:16, atk:7, def:0, move:3, range:3, minRange:2, speed:6,
                color:'#d0bfff', hat:'#3a2a5e', weapon:'musket', desc:'Fires spectral shot from the rigging.' },
  brute:      { name:'Drowned Brute', role:'Ghost · Brute', hp:38, atk:11, def:3, move:3, range:1, speed:4,
                color:'#8ecae6', hat:'#173f5f', weapon:'anchor', desc:'Slow, barnacled, and hits like a falling mast.' },
  tentacle:   { name:'Kraken Tentacle', role:'Kraken · Slam', hp:22, atk:10, def:1, move:0, range:2, speed:5,
                color:'#c77dff', hat:'#3c096c', weapon:'tentacle', desc:'It rises where the tide lets it. Cut it down fast.' },
  kraken:     { name:'THE KRAKEN', role:'Boss · Devourer', hp:85, atk:14, def:3, move:2, range:2, speed:3,
                color:'#9d4edd', hat:'#240046', weapon:'tentacle', desc:'The heart of the ghost fleet. Sink it and the sea is free.' },
  turret:     { name:'Deck Turret', role:'Turret · Auto-fire', hp:16, atk:8, def:2, move:0, range:3, minRange:1, speed:0,
                color:'#e9c46a', hat:'#6a4c13', weapon:'turret', desc:'Fires at the nearest ghost each round. Tomas built it with love.' },
};
export const TERRAIN = {
  '.': { name:'Sand', cost:1, cover:0 },
  'g': { name:'Grass', cost:1, cover:0 },
  'p': { name:'Palm Grove', cost:2, cover:3 },
  'f': { name:'Fort', cost:1, cover:4, heal:4 },
  '~': { name:'Shallows', cost:2, cover:0, water:true },
  'D': { name:'Deep Sea', cost:99, cover:0, water:true, deep:true },
  'r': { name:'Reef', cost:2, cover:2, water:true },
  '#': { name:'Rock', cost:99, cover:0, blocked:true },
};
// Tide cycle: every 3 rounds the sea rises or falls and re-draws the map.
export const TIDES = [
  { name:'LOW TIDE', note:'Shallows are easy walking. Deep sea is still death.' },
  { name:'MID TIDE', note:'Normal seas. Shallows slow you down.' },
  { name:'HIGH TIDE', note:'Shallows flood — only Tidecallers & ghosts swim freely!' },
];
export const MISSIONS = [
  { title:'Mission 1 · Ghosts in the Bay', goal:'Sink every ghost sailor haunting the bay.',
    intro:'The ghost fleet stole the harbour bell. Take it back, hex by hex!',
    map:[ 'DD~..gg~D','D~..ppg~D','~..pffg.~','..gg..~~D','~.p..rr~D','D~..g..~D','DD~~..gDD' ],
    crew:[['captain',1,3],['cannoneer',1,4],['tidecaller',2,5],['shipwright',0,4]],
    foes:[['ghost',7,1],['ghost',6,3],['gunner',7,4],['ghost',5,2],['gunner',6,5]] },
  { title:'Mission 2 · The Reef Fortress', goal:'Storm the reef fort and break its ghost garrison.',
    intro:'A fortress of coral and spite. Watch the tide — the causeway floods!',
    map:[ 'DD~#gg#~D','D~.gppg~D','~.pgffgp~','..gffffg.','~.pgffgp~','D~.gppg~D','DD~#gg#~D' ],
    crew:[['captain',0,3],['cannoneer',1,4],['tidecaller',1,2],['shipwright',0,4]],
    foes:[['ghost',6,2],['brute',5,3],['gunner',7,3],['ghost',6,4],['gunner',5,1],['ghost',7,5],['brute',6,3]] },
  { title:'Mission 3 · The Ghost Galleon', goal:'Board the galleon. Kill THE KRAKEN.',
    intro:'Tentacles in the rigging, a monster at the helm. This ends tonight.',
    map:[ 'DDD~~gDDD','DD~.ggg~D','D~.gppg~D','~..gffg.~','D~.gppg~D','DD~.ggg~D','DDD~~gDDD' ],
    crew:[['captain',1,3],['cannoneer',1,4],['tidecaller',2,5],['shipwright',1,2]],
    foes:[['kraken',6,3],['tentacle',5,1],['tentacle',5,5],['gunner',7,2],['ghost',6,5],['gunner',7,4]] },
];
export const CREW_KEYS = ['captain','cannoneer','tidecaller','shipwright'];
