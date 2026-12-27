"use strict";

// Tracks are independent of the seeded roads. Only visited ground needs a record.
window.KervanciTrails = (() => {
  const size = 24, rest = 2 * 1440, halfLife = 2 * 1440;
  const stages = [
    { min: 0, name: "Doğal zemin" },
    { min: 50, name: "Ezilmiş ot", width: 12, color: "#aa8650", speed: .95, energy: 1.05 },
    { min: 200, name: "İnce patika", width: 17, color: "#c19562", speed: 1, energy: 1 },
    { min: 500, name: "Toprak yol", width: 28, color: "#daae76", speed: 1.1, energy: .9 },
    { min: 1000, name: "Kervan yolu", width: 43, color: "#ecc38a", speed: 1.2, energy: .8 }
  ];
  const level = n => stages.findLastIndex(stage => n >= stage.min);
  const strength = (cell, minute) => cell.count * 2 ** (-Math.max(0, minute - cell.at - rest) / halfLife);

  function create(map, saved = []) {
    const cols = Math.ceil(map.width / size), rows = Math.ceil(map.height / size);
    const cells = new Map(), recent = new Map();
    const key = (x, y) => Math.floor(x / size) + Math.floor(y / size) * cols;
    const valid = (x, y) => x >= 0 && y >= 0 && x < map.width && y < map.height;
    const terrain = window.KervanciTerrain;
    for (const row of saved) {
      if (!Array.isArray(row) || row.length !== 5 || !row.every(Number.isFinite)) continue;
      const [x, y, angle, count, at] = row;
      if (valid(x, y) && count > 0) cells.set(key(x, y), { x, y, angle, count, at });
    }
    let anchor = null, enabled = true, weight = 1;
    function configure(on, multiplier = 1) {
      enabled = Boolean(on);
      weight = [1, 50, 200, 500, 1000].includes(multiplier) ? multiplier : 1;
      anchor = null;
    }
    function step(x, y, minute) {
      if (!enabled || !valid(x, y)) return;
      if (!anchor) {
        anchor = { x, y };
        return;
      }
      const dx = x - anchor.x, dy = y - anchor.y, length = Math.hypot(dx, dy);
      // Ignore jitter and interrupted travel (respawns, region switches, teleports).
      if (length < 12) return;
      const from = anchor;
      anchor = { x, y };
      if (length > 96) return;
      for (const [id, p] of recent) {
        if (Math.hypot(x - p.x, y - p.y) > size * 3) recent.delete(id);
      }
      const steps = Math.ceil(length / 8);
      for (let i = 1; i <= steps; i++) {
        const px = from.x + dx * i / steps, py = from.y + dy * i / steps;
        const id = key(px, py);
        if (recent.has(id)) continue;
        recent.set(id, { x: px, y: py });
        if (terrain.roadAt(map, px, py) || terrain.obstacleAt(map, px, py, 8)) continue;
        const cell = cells.get(id);
        const angle = Math.atan2(dy, dx);
        const along = ((Math.floor(px / size) + .5) * size - px) * dx / length +
          ((Math.floor(py / size) + .5) * size - py) * dy / length;
        const cx = Math.floor(px / size) * size, cy = Math.floor(py / size) * size;
        const nextX = Math.max(cx + .5, Math.min(map.width - .5, cx + size - .5, px + dx / length * along));
        const nextY = Math.max(cy + .5, Math.min(map.height - .5, cy + size - .5, py + dy / length * along));
        cells.set(id, { x: cell ? .75 * cell.x + .25 * nextX : nextX,
          y: cell ? .75 * cell.y + .25 * nextY : nextY, angle,
          count: Math.min(2000, (cell ? strength(cell, minute) : 0) + weight), at: minute });
      }
    }
    function at(x, y, minute) {
      let best = 0, count = 0;
      if (enabled && cells.size) {
        const id = key(x, y);
        for (let r = -1; r <= 1; r++) for (let c = -1; c <= 1; c++) {
          const cell = cells.get(id + c + r * cols);
          if (!cell) continue;
          const value = strength(cell, minute), rank = level(value);
          if (cell === cells.get(id)) count = Math.max(count, Math.floor(value));
          if (rank <= best) continue;
          const dx = x - cell.x, dy = y - cell.y;
          const along = Math.abs(dx * Math.cos(cell.angle) + dy * Math.sin(cell.angle));
          const cross = Math.abs(dy * Math.cos(cell.angle) - dx * Math.sin(cell.angle));
          if (Math.hypot(Math.max(0, along - 16), cross) <= stages[rank].width / 2) {
            best = rank;
            count = Math.max(count, Math.floor(value));
          }
        }
      }
      return { count, rank: best, stage: stages[best] };
    }
    function visible(camera, minute, visit) {
      if (!enabled || !cells.size) return;
      const left = Math.max(0, Math.floor((camera.x - 48) / size));
      const top = Math.max(0, Math.floor((camera.y - 48) / size));
      const right = Math.min(cols, Math.ceil((camera.x + camera.width + 48) / size));
      const bottom = Math.min(rows, Math.ceil((camera.y + camera.height + 48) / size));
      function check(cell) {
        if (!cell || cell.count < 50) return;
        const rank = level(strength(cell, minute));
        if (rank > 0) visit(cell, stages[rank], rank);
      }
      if (cells.size < (right - left) * (bottom - top)) {
        for (const [id, cell] of cells) {
          const x = id % cols, y = Math.floor(id / cols);
          if (x >= left && y >= top && x < right && y < bottom) check(cell);
        }
      } else for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) check(cells.get(y * cols + x));
      }
    }
    function snapshot(minute) {
      const list = [];
      for (const [id, cell] of cells) {
        if (strength(cell, minute) < .5) { cells.delete(id); continue; }
        list.push([cell.x, cell.y, cell.angle, cell.count, cell.at].map(n => Math.round(n * 1000) / 1000));
      }
      return list;
    }
    return { step, configure, at, visible, snapshot, resetAnchor() { anchor = null; },
      get enabled() { return enabled; }, get weight() { return weight; } };
  }
  return { create, stages, size, rest, halfLife };
})();
