(() => {
  "use strict";

  const cell = 128;
  const columns = 6;
  const walkColumns = 16;
  const runColumns = 8;
  const rows = 8;
  const frameMs = 125;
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
    const deer = { ...home, walker };
    const headings = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
    const detours = [0, 1, -1, 2, -2, 3, -3, 4];
    const patrolRadius = 125;
    const alertDistance = 120;
    const safeDistance = 220;
    let heading = 6;
    let fleeing = false;
    let walkingFor = 1.8;
    let restingFor = 0;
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
    deer.update = (dt, now, player) => {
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
        if (!detours.some(turn => move((away + turn + rows) % rows, 200 * dt, now, true, fartherFromPlayer))) {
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
        if (!detours.some(turn => move((toward + turn + rows) % rows, 42 * dt, now, false, closerToHome))) {
          walker.update(0, 0, now);
        }
        return;
      }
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

  const api = { cell, columns, walkColumns, runColumns, rows, directions, createWalker, createPatrol, draw, drawShadow, rowForMovement };
  if (typeof module === "object") module.exports = api;
  else window.KervanciDeerAnimation = api;
})();
