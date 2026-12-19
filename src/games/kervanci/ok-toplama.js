"use strict";

window.KervanciArrowDrops = {
  create() {
    const drops = [];
    const lifetime = 30000;
    function drop(x, y, angle, now) {
      if (![x, y, angle, now].every(Number.isFinite)) return;
      drops.push({ x, y, angle, expires: now + lifetime });
    }
    function update(now, player, addArrow) {
      for (let i = drops.length - 1; i >= 0; i--) {
        const entry = drops[i];
        if (now >= entry.expires) {
          drops.splice(i, 1);
        } else if (player && Math.hypot(entry.x - player.x, entry.y - player.y) <= player.radius + 5) {
          if (addArrow() > 0) drops.splice(i, 1);
        }
      }
    }
    return { drop, update, clear() { drops.length = 0; }, get entries() { return drops; } };
  }
};
