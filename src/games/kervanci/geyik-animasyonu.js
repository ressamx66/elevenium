(() => {
  "use strict";

  const cell = 128;
  const columns = 6;
  const walkColumns = 16;
  const runColumns = 8;
  const rows = 8;
  const frameMs = 125;
  const fallFps = 12;
  const fallClips = {
    arrow: { frames: 18, contacts: [[10, 16, 10], [13, -8, 18]] },
    sword: { frames: 12, contacts: [[7, 8, 18], [8, -11, 12]] },
    spear: { frames: 15, contacts: [[7, -13, 14], [11, 10, 16]] }
  };
  const directions = ["Kuzey", "Kuzeydoğu", "Doğu", "Güneydoğu", "Güney", "Güneybatı", "Batı", "Kuzeybatı"];
  const eastRow = 2;
  const westRow = 6;
  // Horizontal torso centers measured in the opaque body band of each side view.
  const eastCenters = [61, 63, 61, 61, 61, 63];
  const westCenters = [74, 72, 72, 73, 73, 71];

  function rowForMovement(x, y) {
    if (!x && !y) return null;
    // Kervancı's facing starts at east. The sheet starts at north.
    return (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 10) % rows;
  }

  function createWalker({ useNewWalk = false } = {}) {
    let row = 4;
    let startedAt = null;
    let running = false;
    return {
      update(x, y, now, run = false) {
        const nextRow = rowForMovement(x, y);
        if (nextRow === null) {
          startedAt = null;
          running = false;
          return;
        }
        row = nextRow;
        if (running !== run) startedAt = now;
        running = run;
        startedAt ??= now;
      },
      frame(now) {
        const frameRate = running ? 12 : useNewWalk ? 16 : 1000 / frameMs;
        const frameCount = running ? runColumns : useNewWalk ? walkColumns : columns;
        const column = startedAt === null ? 0 : Math.floor((now - startedAt) * frameRate / 1000) % frameCount;
        const frame = { row, column, sx: column * cell, sy: row * cell };
        if (running) frame.running = true;
        else if (useNewWalk) frame.pose = startedAt === null ? "idle" : "walk";
        return frame;
      }
    };
  }

  function createPatrol(home, canMove) {
    const walker = createWalker({ useNewWalk: true });
    const deer = { ...home, walker, radius: 12, fall: null };
    const headings = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
    const detours = [0, 1, -1, 2, -2, 3, -3, 4];
    const patrolRadius = 125;
    const alertDistance = 120;
    const safeDistance = 220;
    const fleeSpeed = 180;
    let heading = 6;
    let guidedHeading = null;
    let fleeing = false;
    let walkingFor = 1.8;
    let restingFor = 0;
    const respawnDelay = 30;
    let arrowHealth = 1;

    deer.hit = (weapon, now, damage = 1) => {
      if (deer.fall || !Object.hasOwn(fallClips, weapon)) return false;
      if (weapon === "arrow") {
        arrowHealth -= damage;
        if (arrowHealth > 0) return true;
      }
      const pose = walker.frame(now);
      const [dx, dy] = headings[pose.row];
      const length = Math.hypot(dx, dy);
      deer.fall = { weapon, row: pose.row, elapsed: 0, dx: dx / length, dy: dy / length,
        momentum: pose.running ? 44 : pose.pose === "walk" ? 25 : 0 };
      return true;
    };

    deer.frame = now => {
      if (!deer.fall) return walker.frame(now);
      const { weapon, row, elapsed } = deer.fall;
      const column = Math.min(fallClips[weapon].frames - 1, Math.floor(elapsed * fallFps));
      return { pose: weapon, row, column, sx: column * cell, sy: row * cell };
    };

    function fallOffset(fall, elapsed) {
      const ease = duration => 1 - (1 - Math.min(1, elapsed / duration)) ** 2;
      const { weapon, dx, dy, momentum } = fall;
      let forward = momentum * ease(.98);
      let lateral = 0;
      if (weapon === "sword") {
        forward = momentum * .36 * ease(.5);
        lateral = (dx < -.1 ? -1 : 1) * 12 * ease(7 / fallFps);
      } else if (weapon === "spear") {
        forward = momentum * .26 * ease(2 / fallFps) - 19 * ease(8 / fallFps);
      }
      return { x: forward * dx - lateral * dy, y: forward * dy + lateral * dx };
    }

    function updateFall(dt, now, player) {
      const fall = deer.fall;
      const before = fallOffset(fall, fall.elapsed);
      fall.elapsed += dt;
      const after = fallOffset(fall, fall.elapsed);
      const x = deer.x + after.x - before.x, y = deer.y + after.y - before.y;
      if (canMove(x, y)) Object.assign(deer, { x, y });
      const duration = fallClips[fall.weapon].frames / fallFps;
      if (fall.elapsed < duration + respawnDelay || !canMove(home.x, home.y) ||
          (player && Math.hypot(player.x - home.x, player.y - home.y) < alertDistance)) return;
      Object.assign(deer, home, { fall: null });
      arrowHealth = 1;
      heading = 6;
      guidedHeading = null;
      fleeing = false;
      walkingFor = 1.8;
      restingFor = .65;
      walker.update(0, 0, now);
    }
    function move(row, step, now, running, allowsPosition) {
      const [dx, dy] = headings[row];
      const distance = step / Math.hypot(dx, dy);
      const x = deer.x + dx * distance;
      const y = deer.y + dy * distance;
      if (!allowsPosition(x, y) || !canMove(x, y)) return false;
      Object.assign(deer, { x, y });
      walker.update(dx, dy, now, running);
      return true;
    }

    function steer(preferred, step, now, running, allowsPosition) {
      // Keep a valid detour as long as it stays within 45° of the goal.
      // Retrying the direct path every frame can alternate rows along an edge.
      if (guidedHeading !== null) {
        const difference = Math.abs(guidedHeading - preferred);
        if (Math.min(difference, rows - difference) <= 1 &&
            move(guidedHeading, step, now, running, allowsPosition)) return true;
      }
      for (const turn of detours) {
        const row = (preferred + turn + rows) % rows;
        if (move(row, step, now, running, allowsPosition)) {
          guidedHeading = row;
          return true;
        }
      }
      guidedHeading = null;
      return false;
    }
    deer.update = (dt, now, player) => {
      if (deer.fall) {
        if (dt > 0) updateFall(dt, now, player);
        return;
      }
      if (dt <= 0) {
        walker.update(0, 0, now);
        return;
      }
      const playerDistance = player ? Math.hypot(deer.x - player.x, deer.y - player.y) : Infinity;
      fleeing = playerDistance < (fleeing ? safeDistance : alertDistance);
      if (fleeing) {
        restingFor = 0;
        const away = rowForMovement(deer.x - player.x, deer.y - player.y) ?? heading;
        const fartherFromPlayer = (x, y) => Math.hypot(x - player.x, y - player.y) > playerDistance;
        if (!steer(away, fleeSpeed * dt, now, true, fartherFromPlayer)) {
          walker.update(0, 0, now);
        }
        return;
      }
      if (restingFor > 0) {
        restingFor = Math.max(0, restingFor - dt);
        walker.update(0, 0, now);
        return;
      }
      const homeDistance = Math.hypot(deer.x - home.x, deer.y - home.y);
      if (homeDistance > patrolRadius) {
        const toward = rowForMovement(home.x - deer.x, home.y - deer.y);
        const closerToHome = (x, y) => Math.hypot(x - home.x, y - home.y) < homeDistance &&
          (!player || Math.hypot(x - player.x, y - player.y) >= alertDistance);
        if (steer(toward, 42 * dt, now, false, closerToHome)) {
          heading = guidedHeading;
        } else {
          walker.update(0, 0, now);
        }
        return;
      }
      guidedHeading = null;
      const withinPatrol = (x, y) => Math.hypot(x - home.x, y - home.y) <= patrolRadius;
      for (let i = 0; i < headings.length; i++) {
        if (move(heading, 42 * dt, now, false, withinPatrol)) {
          if ((walkingFor -= dt) <= 0) {
            restingFor = 0.65;
            walkingFor = 1.8;
            heading = (heading + 1) % headings.length;
          }
          return;
        }
        heading = (heading + 1) % headings.length;
      }
      walker.update(0, 0, now);
    };
    return deer;
  }

  function frameCenter(frame) {
    if (frame.running || frame.pose) return 64;
    const isEast = frame.row === eastRow;
    const centers = isEast ? eastCenters : frame.row === westRow ? westCenters : null;
    const northOffset = frame.row === 0 && frame.column === columns - 1 ? 17 : 0;
    return (centers?.[frame.column] ?? 64) - northOffset;
  }

  // The new atlases share a ground plane, with room for foreshortened hoof contacts.
  const groundAnchor = frame => frame.running || frame.pose ? 114 : 124;

  function sourceFor(sprites, frame) {
    if (frame.running) return sprites.run;
    if (frame.pose) return sprites[frame.pose];
    return frame.row === eastRow ? sprites.east : sprites.atlas;
  }

  const shadows = new WeakMap();
  function drawShadow(ctx, sprites, frame, x, groundY, scale = 1) {
    const image = sourceFor(sprites, frame);
    let frames = shadows.get(image);
    if (!frames) {
      frames = new Map();
      shadows.set(image, frames);
    }
    const key = frame.sx + ":" + frame.sy;
    let silhouette = frames.get(key);
    if (!silhouette) {
      silhouette = document.createElement("canvas");
      silhouette.width = silhouette.height = cell;
      const brush = silhouette.getContext("2d");
      brush.drawImage(image, frame.sx, image === sprites.east ? 0 : frame.sy, cell, cell, 0, 0, cell, cell);
      brush.globalCompositeOperation = "source-in";
      brush.fillStyle = "#392b1e";
      brush.fillRect(0, 0, cell, cell);
      frames.set(key, silhouette);
    }
    ctx.save();
    ctx.translate(x, groundY);
    ctx.transform(scale, 0, -scale * .5, scale * .22, 0, 0);
    ctx.globalAlpha *= .25;
    ctx.filter = "blur(1.2px)";
    ctx.drawImage(silhouette, -frameCenter(frame), -groundAnchor(frame));
    ctx.restore();
  }

  function draw(ctx, sprites, frame, x, groundY, scale = 1) {
    const image = sourceFor(sprites, frame);
    const center = frameCenter(frame);
    ctx.drawImage(image, frame.sx, image === sprites.east ? 0 : frame.sy,
      cell, cell, x - center * scale, groundY - groundAnchor(frame) * scale, cell * scale, cell * scale);
  }

  const api = { cell, columns, walkColumns, runColumns, rows, directions, fallFps, fallClips,
    createWalker, createPatrol, draw, drawShadow, rowForMovement };
  if (typeof module === "object") module.exports = api;
  else window.KervanciDeerAnimation = api;
})();
