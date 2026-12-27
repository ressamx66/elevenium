"use strict";

window.KervanciRoads = (() => {
  const { roads } = window.KervanciRegionConfig.terrain;
  const terrain = window.KervanciTerrain;

  // A* open set. Ties follow the fixed neighbour order so replays are stable.
  function push(heap, item) {
    let i = heap.length;
    heap.push(item);
    while (i) {
      const parent = (i - 1) >> 1;
      if (heap[parent].score <= item.score) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = item;
  }
  function pop(heap) {
    const first = heap[0], last = heap.pop();
    if (heap.length) {
      let i = 0;
      while (2 * i + 1 < heap.length) {
        let child = 2 * i + 1;
        if (child + 1 < heap.length && heap[child + 1].score < heap[child].score) child++;
        if (last.score <= heap[child].score) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
    }
    return first.id;
  }

  function search(field, costs, start, goal) {
    const { cols, rows } = field;
    const distance = new Float64Array(costs.length).fill(Infinity);
    const previous = new Int32Array(costs.length).fill(-1);
    const closed = new Uint8Array(costs.length);
    const gx = goal % cols, gy = Math.floor(goal / cols);
    const queue = [{ id: start, score: 0 }];
    distance[start] = 0;
    while (queue.length) {
      const k = pop(queue);
      if (closed[k]) continue;
      if (k === goal) {
        const route = [];
        for (let id = goal; id >= 0; id = previous[id]) route.push(id);
        return route.reverse();
      }
      closed[k] = 1;
      const x = k % cols, y = Math.floor(k / cols);
      for (let j = Math.max(0, y - 1); j <= Math.min(rows - 1, y + 1); j++) {
        for (let i = Math.max(0, x - 1); i <= Math.min(cols - 1, x + 1); i++) {
          const id = j * cols + i;
          if (closed[id] || !costs[id]) continue;
          const diagonal = i !== x && j !== y;
          const step = (costs[k] + costs[id]) * .5 * (diagonal ? Math.SQRT2 : 1);
          const next = distance[k] + step + Math.abs(field.height[id] - field.height[k]) * 4;
          if (next >= distance[id]) continue;
          distance[id] = next;
          previous[id] = k;
          push(queue, { id, score: next + Math.hypot(gx - i, gy - j) });
        }
      }
    }
    throw new Error("Yol için geçiş bulunamadı.");
  }

  // Keep endpoints exact and guard both replacement segments while rounding bends.
  function smooth(points, shapes, width, pins, noise, seed) {
    const clear = (a, b) => shapes.every(s =>
      terrain.segmentDistance2(s.x, s.y, a, b) > (Math.max(45, s.radius + 2) + width / 2) ** 2);
    // Lateral variation breaks long grid-aligned runs on open flats.
    for (let i = 1; i + 1 < points.length; i++) {
      if (pins.has(i)) continue;
      const a = points[i - 1], b = points[i], c = points[i + 1];
      const dx = c[0] - a[0], dy = c[1] - a[1];
      const offset = (noise(seed, b[0], b[1], 172) - .5) * 45 / (Math.hypot(dx, dy) || 1);
      const p = [b[0] + dy * offset, b[1] - dx * offset];
      if (clear(a, p) && clear(p, c)) points[i] = p;
    }
    for (let pass = 0; pass < 11; pass++) {
      for (let i = 1; i + 1 < points.length; i++) {
        const a = points[i - 1], b = points[i], c = points[i + 1];
        const p = [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4];
        const pin = pins.get(i);
        if (pin && Math.hypot(pin[0] - p[0], pin[1] - p[1]) > width * .39) continue;
        if (clear(a, p) && clear(p, c)) points[i] = p;
      }
    }
    // Ease sharp joins near constrained waypoints without moving the road
    // farther than a fraction of its width from the requested crossing.
    const curve = [points[0]];
    for (let i = 1; i + 1 < points.length; i++) {
      const a = points[i - 1], b = points[i], c = points[i + 1];
      const bend = Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1]);
      if (bend < 5) { curve.push(b); continue; }
      const t = Math.min(.47, width * .16 / bend);
      const toward = p => [b[0] + t * (p[0] - b[0]), b[1] + t * (p[1] - b[1])];
      const left = toward(a), right = toward(c);
      const middle = [(left[0] + 2 * b[0] + right[0]) / 4, (left[1] + 2 * b[1] + right[1]) / 4];
      if (clear(left, middle) && clear(middle, right)) curve.push(left, middle, right);
      else curve.push(b);
    }
    curve.push(points.at(-1));
    return curve.map(p => p.map(x => Math.round(x * 10) / 10));
  }

  function generate(map, field, noise) {
    if (!map.roads) return [];
    const { cols, rows, dx, dy } = field;
    const mid = (cols * rows - 1) / 2;
    const west = mid - (cols - 1) / 2, east = mid + (cols - 1) / 2;
    const north = (cols - 1) / 2, south = cols * rows - north - 1;
    const shapes = [...map.terrain.water, ...map.terrain.relief];
    const paths = [];
    const extra = map.density.relief >= 65 ? "pass" : map.biome === "wadi" ? "abandoned" : "trail";
    const types = [map.roadType, "trade", "dirt", extra];
    const position = id => [id % cols * dx, Math.floor(id / cols) * dy];
    const used = new Uint8Array(cols * rows);
    for (let i = 0; i < map.roads; i++) {
      const type = types[i], width = roads[type].width;
      const costs = new Float32Array(cols * rows);
      for (let k = 0; k < costs.length; k++) {
        const [x, y] = position(k);
        const bend = noise(map.seed + i * 29 + 924, x, y, 210);
        costs[k] = 1 + 1.8 * bend + 2.6 * field.stone[k] ** 2 + field.plants[k] ** 2 +
          4 * (field.slope[k] / 40) ** 2 + used[k] * 2;
      }
      // Keep a margin for diagonal segments and the full carriageway.
      for (const s of shapes) {
        const r = Math.max(s.radius + 10, 53) + width / 2;
        for (let y = Math.max(0, Math.floor((s.y - r) / dy)); y < rows && y * dy <= s.y + r; y++) {
          for (let x = Math.max(0, Math.floor((s.x - r) / dx)); x < cols && x * dx <= s.x + r; x++) {
            if ((x * dx - s.x) ** 2 + (y * dy - s.y) ** 2 < r * r) costs[y * cols + x] = 0;
          }
        }
      }
      // The first two routes join the village crossroads. Branches serve springs
      // and oases, with a perimeter destination when the region has no water.
      const approach = Math.round(92 / dx);
      const stops = i === 0 ? [west + approach, mid, east - approach] : [north, mid, south];
      // Keep both ends of a regional crossing on the exact gate axis.
      if (i === 1 && (map.neighbors.north || map.neighbors.south)) {
        const inset = Math.round(92 / dy) * cols;
        stops.splice(1, 1, north + inset, mid, south - inset);
      }
      let destination = i === 0 ? "Batı – merkez – doğu" : "Kuzey – merkez – güney";
      if (i >= 2) {
        const spring = map.terrain.water[i - 2];
        let goal = i === 2 ? Math.round(rows * .25) * cols : Math.round(rows * .75) * cols + cols - 1;
        destination = "Bölge sınırı";
        if (spring) {
          let best = Infinity;
          for (let k = 0; k < costs.length; k++) {
            if (!costs[k] || k === mid) continue;
            const [x, y] = position(k);
            const d = Math.hypot(x - spring.x, y - spring.y) + Math.hypot(x - map.spawn.x, y - map.spawn.y) * .22;
            if (d < best) { best = d; goal = k; }
          }
          destination = map.biome === "oasis" ? "Vaha" : "Su kaynağı " + (i - 1);
        }
        stops.splice(0, stops.length, mid, goal);
      }
      const contacts = new Map();
      if (i === 0) {
        for (const { x, y } of map.landmarks) {
          const id = Math.round(y / dy) * cols + Math.round(x / dx);
          if (!contacts.has(id)) contacts.set(id, []);
          contacts.get(id).push([x, y]);
          if (!stops.includes(id)) stops.splice(stops.length - 1, 0, id);
        }
        stops.sort((a, b) => a % cols - b % cols);
      }
      const points = i === 0 ? [[0, map.spawn.y], [38, map.spawn.y]] : [];
      const pins = new Map();
      if (i === 0) pins.set(1, points[1]);
      function addContacts(id) {
        for (const point of contacts.get(id) || []) {
          pins.set(points.length, point);
          points.push(point);
        }
      }
      for (let j = 1; j < stops.length; j++) {
        const ids = search(field, costs, stops[j - 1], stops[j]);
        for (const id of ids) used[id] = 1;
        const section = ids.map(position);
        if (j > 1) section.shift();
        else {
          addContacts(stops[0]);
          pins.set(points.length, section[0]);
        }
        points.push(...section);
        pins.set(points.length - 1, points.at(-1));
        addContacts(stops[j]);
      }
      if (i === 0) {
        points.push([map.width - 38, map.spawn.y], [map.width, map.spawn.y]);
        pins.set(points.length - 2, points.at(-2));
      }
      // Align the two approaches at the crossroads before smoothing. The
      // reserved central clearing leaves room for the tangent on both sides.
      if (i < 2 && !map.landmarks.length) {
        const center = points.findIndex(([x, y]) => Math.abs(x - map.spawn.x) <= 1 && Math.abs(y - map.spawn.y) <= 1);
        for (const dir of [-1, 1]) {
          const a = points[center - 2], b = points[center + 2];
          points[center + dir] = [map.spawn.x + dir * (b[0] - a[0]) / 4,
            map.spawn.y + dir * (b[1] - a[1]) / 4];
          pins.set(center + dir, points[center + dir]);
        }
      }
      const curve = smooth(points, shapes, width, pins, noise, map.seed + 532 + i);
      for (const p of curve) {
        p[0] = Math.max(0, Math.min(map.width, p[0]));
        p[1] = Math.max(0, Math.min(map.height, p[1]));
      }
      paths.push({ type, width, points: curve, destination });
    }
    return paths;
  }
  return { generate };
})();
