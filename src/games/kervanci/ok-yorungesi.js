"use strict";

window.KervanciBowTrajectory = (() => {
  const MIN_ARC = 0;
  const MAX_ARC = 132;
  const ARC_STEP = 12;
  const DEFAULT_ARC = 24;
  const FULL_DAMAGE_RANGE_RATIO = 2 / 3;
  const MIN_DAMAGE_MULTIPLIER = .5;
  const CLEARANCE_MARGIN = 10;
  const OBSTACLE_HEIGHTS = Object.freeze({
    smallRock: 25,
    largeRock: 40,
    shrub: 55,
    youngTree: 55,
    palm: 70,
    mediumTree: 70,
    largeTree: 95,
    wall: 80,
    building: 90,
    well: 35,
    fence: 40
  });
  const TREE_TYPES = Object.freeze({
    1: "palm", 2: "youngTree", 3: "youngTree", 4: "mediumTree",
    5: "largeTree", 6: "largeTree", 7: "mediumTree", 8: "largeTree"
  });
  const LARGE_ROCK_KINDS = Object.freeze(["stone", "sandstone", "diamond"]);

  function setResourceHeight(node, treeTier) {
    let type;
    if (node.kind === "wood") type = TREE_TYPES[treeTier] ?? "mediumTree";
    else if (node.kind === "food") type = "shrub";
    else type = LARGE_ROCK_KINDS.includes(node.kind) ? "largeRock" : "smallRock";
    setObstacleHeight(node, type);
  }

  function setObstacleHeight(obstacle, type) {
    if (!Number.isFinite(obstacle.height) || obstacle.height < 0) {
      obstacle.height = OBSTACLE_HEIGHTS[type];
    }
  }

  function hitsObstacle(point, obstacle) {
    if (point.height > obstacle.height + CLEARANCE_MARGIN) return false;
    const dx = point.x - obstacle.x;
    const dy = point.groundY - obstacle.y;
    if (obstacle.radius !== undefined) return dx * dx + dy * dy <= obstacle.radius ** 2;
    return dx >= 0 && dx <= obstacle.w && dy >= 0 && dy <= obstacle.h;
  }

  function point(path, t) {
    const x = path.start.x + path.dx * t;
    const groundY = path.start.y + path.launchHeight + path.dy * t;
    const height = path.launchHeight * (1 - t) + 4 * path.arcHeight * t * (1 - t);
    return {
      x, y: groundY - height, groundY, height,
      angle: Math.atan2(path.dy + path.launchHeight - 4 * path.arcHeight * (1 - 2 * t), path.dx)
    };
  }

  function create(start, target, arcHeight, launchHeight, range, map, blocked) {
    const groundY = start.y + launchHeight;
    const dx = target.x - start.x;
    const dy = target.y - groundY;
    const reach = Math.min(1, range / (Math.hypot(dx, dy) || 1));
    const x = Math.max(0, Math.min(map.width, start.x + dx * reach));
    const y = Math.max(0, Math.min(map.height, groundY + dy * reach));
    const path = {
      start, dx: x - start.x, dy: y - groundY, arcHeight, launchHeight, range, stop: 1, blocked: false,
      distance: Math.max(1, Math.hypot(x - start.x, y - groundY))
    };
    // Start with 24 samples and tighten the spacing on long shots for thin tree trunks.
    const samples = Math.max(24, Math.ceil(path.distance / 6));
    for (let i = 1; i <= samples; i++) {
      const t = i / samples;
      if (!blocked(point(path, t))) continue;
      let before = (i - 1) / samples;
      let after = t;
      for (let j = 0; j < 8; j++) {
        const middle = (before + after) / 2;
        if (blocked(point(path, middle))) after = middle;
        else before = middle;
      }
      path.stop = after;
      path.blocked = true;
      break;
    }
    return path;
  }

  function damageMultiplier(path, progress) {
    const distance = Math.hypot(path.dx, path.dy) * progress;
    const fullDamageDistance = path.range * FULL_DAMAGE_RANGE_RATIO;
    const ratio = Math.min(1, Math.max(0, distance / fullDamageDistance));
    return MIN_DAMAGE_MULTIPLIER + (1 - MIN_DAMAGE_MULTIPLIER) * ratio;
  }

  function drawPreview(ctx, path) {
    const end = point(path, path.stop);
    const color = path.blocked ? "#ff9456" : "#fff3ac";
    ctx.save();
    ctx.lineCap = "round";
    ctx.setLineDash([4, 7]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#342211af";
    ctx.beginPath();
    ctx.moveTo(path.start.x, path.start.y + path.launchHeight);
    ctx.lineTo(end.x, end.groundY);
    ctx.stroke();

    // The midpoint gives the control point of the exact truncated quadratic.
    const mid = point(path, path.stop / 2);
    ctx.beginPath();
    ctx.moveTo(path.start.x, path.start.y);
    ctx.quadraticCurveTo(mid.x, 2 * mid.y - (path.start.y + end.y) / 2, end.x, end.y);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#352013b0";
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.ellipse(end.x, end.groundY, 8, 5, 0, 0, 2 * Math.PI);
    ctx.stroke();
    if (path.blocked) {
      ctx.beginPath();
      ctx.moveTo(end.x - 5, end.y - 5);
      ctx.lineTo(end.x + 5, end.y + 5);
      ctx.moveTo(end.x + 5, end.y - 5);
      ctx.lineTo(end.x - 5, end.y + 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    MIN_ARC, MAX_ARC, ARC_STEP, DEFAULT_ARC, CLEARANCE_MARGIN, OBSTACLE_HEIGHTS,
    setResourceHeight, setObstacleHeight, hitsObstacle, create, point, damageMultiplier, drawPreview
  };
})();
