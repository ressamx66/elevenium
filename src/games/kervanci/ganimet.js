"use strict";

window.KervanciLoot = {
  lifetimeMs: 30000,
  mark(drop, now, landingDelay = 0) {
    drop.availableAt = now + Math.max(0, landingDelay);
    drop.expiresAt = drop.availableAt + this.lifetimeMs;
    return drop;
  },
  prune(drops, now) {
    let changed = false;
    for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i];
      // Give older saved drops a full lifetime on first load.
      if (!Number.isFinite(drop.expiresAt)) {
        this.mark(drop, now);
        changed = true;
      }
      if (now >= drop.expiresAt) {
        drops.splice(i, 1);
        changed = true;
      }
    }
    return changed;
  },
  available(drop, now) { return now >= drop.availableAt && now < drop.expiresAt; }
};
