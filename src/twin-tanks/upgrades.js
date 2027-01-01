// The workshop between levels. Research points unlock a technology for good; cash buys each rank of it.
// Both players shop at the same time from one shared pot, each with their own cursor.
'use strict';

function upLevel(p, k) { return UPG[k].team ? teamUp[k] : p.up[k]; }
// frozen players can't buy their way back in, and nobody stores more than LIVES_CAP tanks
function canSpare(p) { return !p.frozen && p.lives < LIVES_CAP; }
function priceOf(p, k) { const u = UPG[k]; return u.price ? u.price(wave) : u.cost[upLevel(p, k)]; }
// What a player can do with a technology right now.
// st: 'off' (two-player only), 'locked', 'open' or 'max'. ok: fire would work. why: what's stopping them.
function techState(p, k) {
  const u = UPG[k], lvl = upLevel(p, k);
  if (u.duo && !(players[0] && players[1])) return { st: 'off', ok: false, why: 'Two-player games only' };
  if (u.sell) return { st: 'sell', rp: u.sell, cost: u.pays(wave), ok: bank.rp >= u.sell, why: bank.rp < u.sell ? 'Needs ' + (u.sell - bank.rp) + ' more research' : '' };
  if (!isOpen(k)) return { st: 'locked', rp: u.rp, ok: bank.rp >= u.rp, why: bank.rp < u.rp ? 'Needs ' + (u.rp - bank.rp) + ' more research' : '' };
  if (lvl >= u.max) return { st: 'max', ok: false, why: 'Fully upgraded' };
  if (k === 'spare' && !canSpare(p)) return { st: 'max', ok: false, why: p.frozen ? 'Your partner has to rescue you' : 'Reserve is full' };
  const cost = priceOf(p, k), need = NEEDS[k] && NEEDS[k][lvl] > p.up.chassis ? NEEDS[k][lvl] : 0;
  if (need) return { st: 'open', cost, need, ok: false, why: 'Needs Chassis ' + need + ' first' };
  return { st: 'open', cost, ok: bank.cash >= cost, why: bank.cash < cost ? 'Needs ' + money(cost - bank.cash) + ' more cash' : '' };
}
function isOpen(k) { return UPG[k].rp === 0 || unlocked.has(k); }
function buyTech(p, k) {
  const s = techState(p, k);
  if (!s.ok) return false;
  if (s.st === 'sell') { bank.rp -= s.rp; bank.cash += s.cost; return 'sold'; }
  if (s.st === 'locked') { bank.rp -= s.rp; unlocked.add(k); return 'unlocked'; }
  bank.cash -= s.cost;
  if (k === 'spare') { p.lives++; p.up.spare++; }
  else if (UPG[k].team) { teamUp[k]++; if (k === 'core') { core.max++; core.hp = Math.min(core.max, core.hp + 1); } }
  else { p.up[k]++; if (UPG[k].kit && !p.kitSel) p.kitSel = k; }
  return 'bought';
}

const READY_ROW = SHOP.length;
function newShop(p) { return { r: 0, c: 0, moved: false, ready: false, dir: srcInput(slots[p.idx]).dir, hold: 0, msg: '', good: true, msgT: 0, pop: 0 }; }
function openUpgrades() {
  foeShops(wave + 1);
  state = 'upgrade'; shopLock = 0.6; shopT = null; shopDone = 0; banner = null; bullets = []; powerups = []; bolts = []; strikes = [];
  for (const p of players) if (p) p.shop = newShop(p);
  saveGame();
}
function moveCursor(s, dir) {
  const wide = r => r === READY_ROW ? 1 : SHOP[r].keys.length;
  if (!s.moved) { s.moved = true; sfx.tick(); return; }      // the first press only wakes the cursor, so a held stick or a mashed button can't buy anything
  if (dir === 0) s.r = (s.r + READY_ROW) % (READY_ROW + 1);
  else if (dir === 2) s.r = (s.r + 1) % (READY_ROW + 1);
  else if (s.r !== READY_ROW) s.c = (Math.min(s.c, wide(s.r) - 1) + (dir === 1 ? 1 : wide(s.r) - 1)) % wide(s.r);
  sfx.tick();
}
function shopKey(s) { return s.r === READY_ROW ? null : SHOP[s.r].keys[Math.min(s.c, SHOP[s.r].keys.length - 1)]; }
function updateUpgrades(dt) {
  shopLock -= dt;
  const list = players.filter(Boolean);
  for (const p of list) {
    if (!p.shop) p.shop = newShop(p);
    const s = p.shop, src = slots[p.idx], inp = srcInput(src);
    s.msgT = Math.max(0, s.msgT - dt); s.pop = Math.max(0, s.pop - dt);
    // hold a direction to keep moving
    let step = -1;
    if (inp.dir !== s.dir) { s.dir = inp.dir; s.hold = 0.36; step = inp.dir; }
    else if (inp.dir >= 0 && s.moved && (s.hold -= dt) <= 0) { s.hold = 0.12; step = inp.dir; }
    if (step >= 0 && shopLock <= 0) { if (s.ready) { s.ready = false; sfx.tick(); } else moveCursor(s, step); }
    if (shopLock > 0 || !inp.firePressed || consumed.has(src) || !s.moved) continue;
    const k = shopKey(s);
    if (!k) { s.ready = !s.ready; if (s.ready) sfx.join(); else sfx.tick(); continue; }
    const why = techState(p, k).why, did = buyTech(p, k);
    s.msgT = 1.4; s.good = !!did;
    if (did) saveGame();
    if (did) { s.pop = 0.35; s.msg = did === 'bought' && k === 'thaw' ? 'YOURS! If they freeze, press ' + kitButton(src) : did === 'unlocked' ? (techState(p, k).need ? 'UNLOCKED! It needs Chassis ' + techState(p, k).need : 'UNLOCKED! Now buy it with cash') : did === 'sold' ? 'SOLD' : UPG[k].kit ? 'YOURS! Use it with ' + kitButton(src) : 'BOUGHT'; if (did === 'unlocked') sfx.unlock(); else sfx.power(); }
    else { s.msg = why; sfx.nope(); }
  }
  // once one player is ready, the other gets a countdown
  const ready = list.filter(p => p.shop.ready).length;
  if (!ready || ready === list.length) shopT = null;
  else { shopT = (shopT === null ? SHOP_WAIT : shopT) - dt; if (shopT <= 0) for (const p of list) p.shop.ready = true; }
  if (list.length && ready === list.length) { shopDone += dt; if (shopDone > 0.6) { for (const p of list) p.shop = null; startWave(wave + 1); } }
  else shopDone = 0;
}
