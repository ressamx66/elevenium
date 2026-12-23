(() => {
  "use strict";

  const cell = 128;
  const columns = 6;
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

  function createWalker() {
    let row = 4;
    let startedAt = null;
    return {
      update(x, y, now) {
        const nextRow = rowForMovement(x, y);
        if (nextRow === null) {
          startedAt = null;
          return;
        }
        row = nextRow;
        startedAt ??= now;
      },
      frame(now) {
        const column = startedAt === null ? 0 : Math.floor((now - startedAt) / frameMs) % columns;
        return { row, column, sx: column * cell, sy: row * cell };
      }
    };
  }

  function createPatrol(home, canMove) {
    const walker = createWalker();
    const deer = { ...home, walker };
    const headings = [[-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1]];
    let heading = 0;
    let walkingFor = 1.8;
    let restingFor = 0;
    deer.update = (dt, now) => {
      if (dt <= 0 || restingFor > 0) {
        restingFor = Math.max(0, restingFor - dt);
        walker.update(0, 0, now);
        return;
      }
      for (let i = 0; i < headings.length; i++) {
        const [dx, dy] = headings[heading];
        const step = 64 * dt / Math.hypot(dx, dy);
        const x = deer.x + dx * step;
        const y = deer.y + dy * step;
        if (Math.hypot(x - home.x, y - home.y) <= 125 && canMove(x, y)) {
          Object.assign(deer, { x, y });
          walker.update(dx, dy, now);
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

  function draw(ctx, { atlas, east }, frame, x, groundY, scale = 1) {
    const isEast = frame.row === eastRow;
    const centers = isEast ? eastCenters : frame.row === westRow ? westCenters : null;
    // The last north-facing frame was drawn 17 px left of the usual anchor.
    const northOffset = frame.row === 0 && frame.column === columns - 1 ? 17 : 0;
    const center = (centers?.[frame.column] ?? 64) - northOffset;
    ctx.drawImage(isEast ? east : atlas, frame.sx, isEast ? 0 : frame.sy,
      cell, cell, x - center * scale, groundY - 124 * scale, cell * scale, cell * scale);
  }

  const api = { cell, columns, rows, directions, createWalker, createPatrol, draw, rowForMovement };
  if (typeof module === "object") module.exports = api;
  else window.KervanciDeerAnimation = api;
})();
