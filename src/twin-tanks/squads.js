// Squads: raids that fight as a team. A squad forms up outside its base, then marches on your core behind its
// toughest tank, with Siege Tanks and a Repair Tank further back. If you get close, the rest turn on you while those
// three carry on. Near the core they all attack. Later on, two squads come at once from different sides.
// When raids come and how big they are is RAID and SQUAD in config.js. foeai.js sets them off.
'use strict';

const WINDS = ['EAST', 'SOUTH-EAST', 'SOUTH', 'SOUTH-WEST', 'WEST', 'NORTH-WEST', 'NORTH', 'NORTH-EAST'];
const bearing = o => Math.atan2(o.y - corePos().y, o.x - corePos().x);
const windOf = o => WINDS[(Math.round(bearing(o) / (Math.PI / 4)) + 8) % 8];
const sideOf = o => { const x = o.x - corePos().x, y = o.y - corePos().y; return Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0; };
// every squad on the same side follows the same route in
const marchField = side => fieldTo('core' + side, CORE.c, CORE.r, 1, SIDES[side], 3);
const toGo = (e, f) => f[clampR(cell(e.y)) * COLS + clampC(cell(e.x))];

// where a squad forms up: a few tiles along the way from the gate that's nearest your core, toughest tank in front
function formUp(b, side) {
  const f = marchField(side), at = (c, r) => (inWorld(c, r) ? f[r * COLS + c] : 1e6);
  const g = b.gates.slice().sort((p, q) => at(p.c + DX[p.d] * 2, p.r + DY[p.d] * 2) - at(q.c + DX[q.d] * 2, q.r + DY[q.d] * 2))[0];
  let c = g.c + DX[g.d] * 2, r = g.r + DY[g.d] * 2; const way = [[c, r]];
  for (let i = 0; i < 7; i++) {
    let best = null, bk = at(c, r);
    for (let d = 0; d < 4; d++) { const k = at(c + DX[d], r + DY[d]); if (k < bk) { bk = k; best = [c + DX[d], r + DY[d]]; } }
    if (!best) break;
    way.push([c, r] = best);
  }
  const spot = i => { const [x, y] = way[Math.min(i, way.length - 1)]; return { x: mid(x), y: mid(y) }; };
  return { lead: spot(7), line: spot(5), mend: spot(3), back: spot(1) };
}
function joinSquad(q, e, slot) {
  Object.assign(e, { squad: q, slot, raiding: true, role: 'raid', route: q.side, prize: null, think: 0 });
  e.react *= SQUAD.react(wave); e.fireDelay *= SQUAD.fire(wave);
  if (slot === 'lead') { const k = SQUAD.tough(wave); e.maxHp = Math.round(e.maxHp * k); e.hp = Math.round(e.hp * k); if (wave >= SQUAD.shield && !hasBoon(e, 'shield')) giveBoon(e, 'shield'); }
  q.tanks.push(e);
}
function formSquad(b, size, free) {
  const side = sideOf(b), q = { id: ++squadId, base: b, side, wind: windOf(b), st: 'form', t: 0, waited: 0, hold: false, lead: null, foe: null, tanks: [], spots: formUp(b, side) };
  let n = 0;
  const near = (ok, far) => enemies.filter(e => !e.dead && !e.squad && ok(e) && tileGap(e, b) < far && (free.includes(e) || e.type === 'repair')).sort((p, r) => tileGap(p, b) - tileGap(r, b))[0];
  const add = (slot, ok, type) => {
    const e = near(ok, 15);
    if (e) { const i = free.indexOf(e); if (i >= 0) free.splice(i, 1); joinSquad(q, e, slot); n++; }
    else if (b.stock > 0) { buildTank(b, 0.5 + n * 0.25, { type, squad: q, slot }); n++; }
  };
  add('lead', e => e.type === 'heavy' || e.type === 'guardian', wave >= SQUAD.guardian && Math.random() < 0.5 ? 'guardian' : 'heavy');
  if (wave >= SQUAD.repair && size > 2) add('mend', e => e.type === 'repair', 'repair');
  for (let i = 0; i < SQUAD.sieges(wave) && n < size - 1; i++) add('back', e => e.type === 'siege', 'siege');
  while (n < size) { const was = n; add('line', e => e.type !== 'repair' && e.type !== 'siege'); if (n === was) break; }
  if (n < 2) { for (const e of q.tanks) leaveSquad(e); return null; }
  squads.push(q); q.size = n;
  return q;
}
function leaveSquad(e) { e.squad = null; e.raiding = false; e.role = 'patrol'; e.think = 0; }
// A raid is due. False if there aren't the tanks for a squad; then whoever is free goes, as on the first levels
function sendSquads(free, duo) {
  const calm = liveBases().filter(b => b.alarmT <= 0), from = calm.length ? calm : liveBases();
  if (!from.length || squads.length > 3) return false;
  const a = from.sort((p, q) => (q.stock > 0) - (p.stock > 0) || (p === raidFrom) - (q === raidFrom) || Math.random() - 0.5)[0], size = Math.round(RAID.size(wave, duo + 1) * mercy());
  const two = ++raidNo % 2 === 0 && from.length > 1 && wave >= (duo ? SQUAD.twoDuo : SQUAD.twoSolo);
  const apart = b => Math.abs(Math.atan2(Math.sin(bearing(a) - bearing(b)), Math.cos(bearing(a) - bearing(b))));
  const b = two ? from.filter(o => o !== a).sort((p, q) => apart(q) - apart(p))[0] : null, each = b ? Math.max(3, Math.ceil(size * SQUAD.share)) : Math.max(2, size);
  const made = [formSquad(a, each, free), b && formSquad(b, each, free)].filter(Boolean);
  if (!made.length) return false;
  raidFrom = a;
  const [q, o] = made, has = t => q.tanks.some(e => e.slot === t) || pending.some(s => s.squad === q && s.slot === t);
  if (o && o.wind !== q.wind) banner = { text: 'RAIDS FROM THE ' + q.wind + ' AND THE ' + o.wind, sub: duo ? 'Split up! One holds them off while the other attacks' : 'They flash on the map. Your AI tanks can guard one side', t: 3.4, small: true, keep: true, col: '#ff8a7a' };
  else banner = { text: 'RAID FROM THE ' + q.wind, sub: made.reduce((s, k) => s + k.size, 0) + ' tanks' + (has('back') ? ', with a Siege Tank' + (has('mend') ? ' and a Repair Tank' : '') + ' behind the front line' : has('mend') ? '. Get the Repair Tank first' : '. They flash on the map'), t: 3, small: true, keep: true, col: '#ff8a7a' };
  sfx.alarm();
  return true;
}
// what each squad is up to, a few times a second
function updateSquads(dt) {
  if ((squadT += dt) < 0.25) return;
  const step = squadT; squadT = 0;
  for (const q of squads) {
    q.t += step; q.tanks = q.tanks.filter(e => !e.dead);
    const coming = pending.some(s => s.squad === q), fit = q.tanks.filter(e => e.slot !== 'mend');
    if (!coming && !fit.length) { for (const e of q.tanks) leaveSquad(e); q.over = true; continue; }      // nobody left to lead
    if ((!q.lead || q.lead.dead || q.lead.slot !== 'lead') && fit.length) { q.lead = fit.sort((a, b) => (b.slot === 'lead') - (a.slot === 'lead') || (b.slot === 'line') - (a.slot === 'line') || b.hp - a.hp)[0]; if (!coming || q.st !== 'form') q.lead.slot = 'lead'; }
    if (!q.lead) continue;
    let bd = SQUAD.fight; q.foe = null;
    for (const p of friends()) { const d = tileGap(p, q.lead); if (d < bd) { bd = d; q.foe = p; } }
    if (q.st === 'form') {
      if (q.base.dead || q.t > SQUAD.formFor || (!coming && q.tanks.every(e => tileGap(e, q.spots[e.slot]) < 4))) {
        q.st = 'march'; q.t = 0; for (const e of q.tanks) e.think = 0;
        // whichever tough tank is furthest along goes in front
        const f = marchField(q.side), tough = fit.filter(e => e.type === 'heavy' || e.type === 'guardian').sort((a, b) => toGo(a, f) - toGo(b, f))[0];
        if (tough && tough !== q.lead) { q.lead.slot = q.lead.type === 'siege' ? 'back' : 'line'; q.lead = tough; tough.slot = 'lead'; }
      }
      continue;
    }
    if (q.st === 'march') {
      const f = marchField(q.side), d = toGo(q.lead, f), behind = Math.max(0, ...q.tanks.map(e => toGo(e, f) - d).filter(k => k < 15));
      // the leader lets the others catch up, but never waits for long
      q.hold = behind > 6 && q.waited < 5; q.waited = Math.max(0, q.waited + (q.hold ? step : -step * 0.4));
      if (d < SQUAD.storm || q.t > 80) { q.st = 'storm'; q.hold = false; let i = 0; for (const e of q.tanks) { e.think = 0; if (e.slot === 'line') e.route = (q.side + [0, 1, 3][i++ % 3]) % 4; } }
    }
  }
  squads = squads.filter(q => !q.over);
}
// the next move for a tank in a squad. False: nothing in particular, so it heads for your core
function squadStep(e) {
  const q = e.squad, lead = q.lead, fights = e.slot === 'line' || (q.st === 'form' && e.slot === 'lead');
  if (q.foe && !q.foe.dead && fights) { e.step = go(e, friendKey(q.foe), q.foe); if (e.step) return true; }
  if (q.st === 'form') {
    const s = q.spots[e.slot];
    if (tileGap(e, s) < 1.3) { e.look = e.dir; return true; }
    e.step = go(e, 'form' + q.id + e.slot, s, 8);
    if (!e.step) e.look = e.dir;
    return true;
  }
  if (e === lead) { if (q.hold) e.look = e.dir; return q.hold; }
  if (q.st === 'march') {
    // keep your place behind the leader. Anyone in front lets it past, or moves on if the leader is stuck behind them
    const gap = toGo(e, marchField(q.side)) - toGo(lead, marchField(q.side));
    const stuck = !q.hold && levelT - (lead.movedAt || 0) > 0.8 && gap < 0.5 && tileGap(e, lead) < 2.6;
    if (gap < SQUAD.place[e.slot] && !stuck) { e.look = e.dir; return true; }
    return false;
  }
  if (e.slot === 'mend') {      // stays with whoever is worst hurt
    let who = lead, k = 0.95;
    for (const o of q.tanks) if (o !== e && o.hp / o.maxHp < k) { k = o.hp / o.maxHp; who = o; }
    if (tileGap(e, who) < 1.7) { e.look = who.dir; return true; }
    e.step = go(e, 'tank' + who.uid, who, 0.8);
    return !!e.step;
  }
  return false;
}
// on the march everyone goes at the leader's pace, a bit quicker than usual; whoever has dropped back hurries
function squadPace(e) {
  const q = e.squad;
  if (!q || q.st !== 'march' || !q.lead) return 1;
  if (e === q.lead) return SQUAD.hurry;
  const gap = toGo(e, marchField(q.side)) - toGo(q.lead, marchField(q.side));
  return gap > SQUAD.place[e.slot] + 1.5 ? 1.3 : Math.min(1.3, q.lead.speed * SQUAD.hurry * 1.1 / e.speed);
}
