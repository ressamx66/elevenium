"use strict";

window.KervanciOturma = (() => {
  const assetPath = "../../../assets/image/kahraman/kah-x2/mustafa_krk_oturus/";
  const sitDuration = 560;
  const shoreReach = 34;
  const image = file => {
    const sheet = new Image();
    sheet.src = assetPath + file;
    return sheet;
  };
  // Source rectangles use the transparent gaps between the hand-drawn frames.
  const poses = {
    east: ["dogu", [[10,2,49,189],[95,15,147,189],[172,37,252,188],[279,48,350,187],[385,58,458,187],[489,65,563,187]], 1],
    southeast: ["guneydogu", [[12,2,69,193],[100,19,161,193],[186,40,269,192],[292,49,363,192],[395,62,469,192],[497,69,570,193]], 4],
    south: ["guney", [[9,1,70,189],[106,15,171,189],[201,37,270,189],[303,46,369,189],[404,57,468,189],[505,64,567,189]], 0],
    north: ["kuzey", [[8,4,68,186],[100,17,165,186],[194,35,265,189],[296,46,361,189],[393,57,458,189],[493,64,554,188]], 2],
    northeast: ["kuzeydogu", [[13,1,66,191],[103,15,159,191],[189,36,268,190],[297,48,361,191],[398,59,468,191],[500,65,570,192]], 3]
  };
  const sipFrames = [
    [[12,8,85,145],[124,8,196,145]],
    [[11,164,95,300],[125,164,208,300]],
    [[16,309,87,444],[130,309,202,444]],
    [[15,452,92,590],[129,452,206,590]],
    [[12,596,95,734],[125,596,209,734]]
  ];
  for (const pose of Object.values(poses)) pose[0] = image("krk_otur_" + pose[0] + ".png");
  const facings = [poses.east, poses.southeast, poses.south, poses.southeast,
    poses.east, poses.northeast, poses.north, poses.northeast];
  const sipSheet = image("krk_besin_al.png");

  function draw(ctx, facing, sitProgress, sipProgress, groundY) {
    const [sheet, frames, row] = facings[facing];
    const index = Math.max(0, Math.min(frames.length - 1, Math.floor(sitProgress * frames.length)));
    const sipping = sipProgress !== null && sipSheet.naturalWidth > 0;
    const sipIndex = sipProgress < .24 || sipProgress > .78 ? 0 : 1;
    const sprite = sipping ? sipSheet : sheet;
    if (!sprite.naturalWidth) return false;
    const [x, y, right, bottom] = sipping ? sipFrames[row][sipIndex] : frames[index];
    const scale = sipping ? (frames.at(-1)[3] - frames.at(-1)[1]) * .48 / (bottom - y) : .48;
    const w = (right - x) * scale, h = (bottom - y) * scale;
    ctx.save();
    if (facing >= 3 && facing <= 5) ctx.scale(-1, 1);
    ctx.drawImage(sprite, x, y, right - x, bottom - y, -w / 2, groundY - h, w, h);
    ctx.restore();
    return true;
  }

  function clearLine(from, to, blocked) {
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 5);
    for (let i = 1; i <= steps; i++) {
      if (blocked(from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps)) return false;
    }
    return true;
  }

  function routeToShore(start, pool, blocked, intersects) {
    const nearShore = point => intersects(pool, point.x, point.y, shoreReach) && !blocked(point.x, point.y);
    const remaining = point => Math.max(0, Math.hypot(point.x - pool.x, point.y - pool.y) - pool.radius - shoreReach);
    return findRoute(start, blocked, nearShore, remaining);
  }

  function routeToPoint(start, target, blocked) {
    if (blocked(target.x, target.y)) return null;
    const distance = point => Math.hypot(point.x - target.x, point.y - target.y);
    if (distance(start) < .01) return [];
    if (clearLine(start, target, blocked)) return [target];
    const route = findRoute(start, blocked, point => distance(point) <= 24 && clearLine(point, target, blocked), distance);
    if (route && distance(route[route.length - 1]) >= .01) route.push(target);
    return route;
  }

  function findRoute(start, blocked, reached, remaining) {
    if (reached(start)) return [];
    const cell = 16;
    const first = { x: start.x, y: start.y, col: 0, row: 0, cost: 0, rank: remaining(start) };
    const key = (col, row) => col + "," + row;
    const frontier = new Map([[key(0, 0), first]]);
    const visited = new Set();
    while (frontier.size && visited.size < 10000) {
      let current;
      for (const candidate of frontier.values()) if (!current || candidate.rank < current.rank) current = candidate;
      const id = key(current.col, current.row);
      frontier.delete(id);
      visited.add(id);
      if (reached(current)) {
        const path = [];
        for (let point = current; point !== first; point = point.previous) path.push(point);
        path.reverse();
        // Join grid steps wherever the actual collision checks allow a straight line.
        const route = [];
        let anchor = first;
        for (let i = 1; i <= path.length; i++) {
          if (i < path.length && clearLine(anchor, path[i], blocked)) continue;
          anchor = path[i - 1];
          route.push({ x: anchor.x, y: anchor.y });
        }
        return route;
      }
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const col = current.col + dx, row = current.row + dy;
          const nextId = key(col, row);
          if (visited.has(nextId)) continue;
          const cost = current.cost + cell * Math.hypot(dx, dy);
          if (frontier.has(nextId) && frontier.get(nextId).cost <= cost) continue;
          const next = { col, row, x: start.x + col * cell, y: start.y + row * cell, cost, previous: current };
          if (!clearLine(current, next, blocked)) continue;
          next.rank = cost + remaining(next);
          frontier.set(nextId, next);
        }
      }
    }
    return null;
  }

  return { draw, sitDuration, shoreReach, routeToShore, routeToPoint };
})();
