// The between-level upgrade picks.
'use strict';

function upLevel(p, k) { return UPG[k].team ? teamUp[k] : p.up[k]; }
// frozen players can't buy their way back in, and nobody stores more than LIVES_CAP tanks
function canSpare(p) { return !p.frozen && p.lives < LIVES_CAP; }
function eligible(p, k) {
  const u = UPG[k];
  if (u.filler) return false;
  if (k === 'spare') return canSpare(p);
  if (upLevel(p, k) >= u.max) return false;
  if (u.from && wave < u.from) return false;
  if (u.duo && !(players[0] && players[1])) return false;
  if (u.needs && !p.up[u.needs]) return false;
  return true;
}
function rollChoices(p) {
  const pool = Object.keys(UPG).filter(k => eligible(p, k)), out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  if (out.length < 3) out.push('supply');      // the pool is running dry: Supply Drop is always available
  return out;
}
function applyUpgrade(p, k) {
  // a shared upgrade the partner has just maxed, or a tank this player can't take, falls back to something valid
  if (UPG[k].team && teamUp[k] >= UPG[k].max) k = canSpare(p) ? 'spare' : 'supply';
  if (k === 'spare' && !canSpare(p)) k = 'supply';
  if (k === 'core') { teamUp.core++; core.max++; core.hp = Math.min(core.max, core.hp + 1); }
  else if (UPG[k].team) teamUp[k]++;
  else if (k === 'spare') { p.lives++; p.up.spare++; }
  else if (k === 'supply') { p.up.supply++; supplyQ.push(p.idx); }
  else p.up[k]++;
}
function openUpgrades() {
  state = 'upgrade'; upT = 25; upLock = 0.8; upDone = 0; banner = null; bullets = []; powerups = [];
  for (const p of players) if (p) {
    p.choices = rollChoices(p); p.sel = 0; p.picked = false; p.menuPrev = srcInput(slots[p.idx]).dir;
  }
}
function updateUpgrades(dt) {
  upT -= dt; upLock -= dt;
  let all = true;
  for (const p of players) {
    if (!p) continue;
    if (!p.choices) { p.choices = rollChoices(p); p.sel = 0; p.picked = false; p.menuPrev = -1; }
    if (!p.picked) {
      const src = slots[p.idx], inp = srcInput(src);
      if (inp.dir !== p.menuPrev) {
        const n = p.choices.length;
        if (inp.dir === 0) { p.sel = (p.sel + n - 1) % n; sfx.tick(); }
        if (inp.dir === 2) { p.sel = (p.sel + 1) % n; sfx.tick(); }
        p.menuPrev = inp.dir;
      }
      if ((upLock <= 0 && inp.firePressed && !consumed.has(src)) || upT <= 0) { applyUpgrade(p, p.choices[p.sel]); p.picked = true; sfx.power(); }
    }
    if (!p.picked) all = false;
  }
  if (all) { upDone += dt; if (upDone > 0.7) { for (const p of players) if (p) p.choices = null; startWave(wave + 1); } }
}
