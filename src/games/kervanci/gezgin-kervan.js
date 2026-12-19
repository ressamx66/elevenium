"use strict";

window.KervanciTraveler = {
  create(points) {
    const segments = [];
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [endX, endY] = points[i];
      const length = Math.hypot(endX - x, endY - y);
      if (!length) continue;
      segments.push({ x, y, dx: (endX - x) / length, dy: (endY - y) / length, start: total, length });
      total += length;
    }
    const speed = 32, spacing = 76, waitMs = 60000, fadeDistance = 100;
    let distance = 0, wait = 0;
    function sample(at) {
      const d = Math.max(0, Math.min(total, at));
      const segment = segments.find(s => d <= s.start + s.length) || segments.at(-1);
      const offset = d - segment.start;
      return { x: segment.x + segment.dx * offset, y: segment.y + segment.dy * offset,
        heading: Math.atan2(segment.dy, segment.dx), stride: d / 7 };
    }
    function update(seconds) {
      if (!segments.length || !Number.isFinite(seconds) || seconds <= 0) return;
      let ms = seconds * 1000;
      if (wait > 0) {
        const used = Math.min(wait, ms);
        wait -= used;
        ms -= used;
        if (wait > 0) return;
      }
      const end = total + spacing * 3;
      distance = Math.min(end, distance + speed * ms / 1000);
      if (distance >= end) { distance = 0; wait = waitMs; return true; }
    }
    function members() {
      if (wait > 0 || !segments.length || distance <= 0) return [];
      return Array.from({ length: 4 }, (_, i) => {
        const at = distance - i * spacing;
        if (at <= 0 || at >= total) return null;
        return { ...sample(at), leader: i === 0, opacity: Math.min(1, at / fadeDistance, (total - at) / fadeDistance) };
      }).filter(Boolean);
    }
    return { update, members };
  }
};
