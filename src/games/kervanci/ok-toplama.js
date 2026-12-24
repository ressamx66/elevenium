"use strict";

window.KervanciArrowDrops = {
  // Distance along a unit ray to a screen-space ellipse, or Infinity on a miss.
  contact(ray, x, y, rx, ry) {
    if (!(rx > 0 && ry > 0)) return Infinity;
    const ox = (ray.x - x) / rx, oy = (ray.y - y) / ry;
    const dx = ray.dx / rx, dy = ray.dy / ry;
    const a = dx * dx + dy * dy;
    if (!a) return Infinity;
    const b = ox * dx + oy * dy;
    const c = ox * ox + oy * oy - 1;
    if (c <= 0) return 0;
    const discriminant = b * b - a * c;
    if (discriminant < 0) return Infinity;
    const distance = (-b - Math.sqrt(discriminant)) / a;
    return distance >= 0 ? distance : Infinity;
  },
  create() {
    const drops = [];
    const lifetime = 30000;
    function drop(x, y, angle, now, drawY = y) {
      if (![x, y, angle, now, drawY].every(Number.isFinite)) return;
      drops.push({ x, y, angle, drawY, expires: now + lifetime });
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
