(() => {
  "use strict";
  const shadowMasks = new WeakMap();
  const cell = 128;

  function shadowMask(image, row, column) {
    let frames = shadowMasks.get(image);
    if (!frames) {
      frames = new Map();
      shadowMasks.set(image, frames);
    }
    const key = row + ":" + column;
    if (frames.has(key)) return frames.get(key);
    const mask = document.createElement("canvas");
    mask.width = mask.height = cell;
    const brush = mask.getContext("2d");
    brush.drawImage(image, column * cell, row * cell, cell, cell, 0, 0, cell, cell);
    brush.globalCompositeOperation = "source-in";
    brush.fillStyle = "#3c2a1b";
    brush.fillRect(0, 0, cell, cell);
    frames.set(key, mask);
    return mask;
  }

  function drawGroundShadow(ctx, image, frame, pars) {
    const scale = frame.size / cell;
    const mask = shadowMask(image, pars.row, frame.col);
    const lift = Math.min(1, frame.lift / 55);
    ctx.save();
    ctx.translate(pars.x + frame.lift * .2, pars.y + frame.lift * .09);
    ctx.globalAlpha *= .26 - lift * .12;
    ctx.filter = "blur(" + (1.15 + lift * 2.3) + "px)";
    // Project the current silhouette onto the ground, with the paws as pivot.
    ctx.transform(scale, 0, -.28 * scale, .3 * scale, 0, 0);
    ctx.drawImage(mask, -cell / 2, -96);
    ctx.restore();
  }
  // Torso centers in 128px cells, indexed by pose, direction and frame.
  const torso = {
    idle: [
      [[64,51]],
      [[70,49]],
      [[71,61]],
      [[68,52]],
      [[64,53]],
      [[59,51]],
      [[57,62]],
      [[57,48]]
    ],
    walk: [
      [[63,61],[64,59],[65,60],[66,61],[65,60],[64,60],[63,60],[63,61]],
      [[72,57],[72,57],[71,57],[70,57],[70,57],[70,58],[71,57],[71,57]],
      [[75,60],[73,60],[68,59],[72,60],[72,59],[73,60],[69,59],[72,60]],
      [[69,57],[70,57],[70,56],[68,58],[68,58],[67,57],[69,56],[69,56]],
      [[63,59],[64,60],[65,60],[65,59],[65,59],[64,60],[63,60],[63,59]],
      [[59,56],[57,57],[57,56],[60,56],[60,57],[60,56],[60,57],[59,55]],
      [[52,60],[54,60],[59,59],[55,60],[55,59],[54,60],[58,59],[55,60]],
      [[52,56],[52,55],[55,54],[56,54],[56,53],[56,54],[56,54],[53,52]]
    ],
    run: [
      [[63,59],[64,60],[64,57],[65,55],[64,56],[64,59],[63,59],[63,57]],
      [[71,56],[70,59],[69,56],[69,52],[70,54],[70,57],[70,57],[70,55]],
      [[70,64],[65,62],[69,58],[71,56],[71,59],[74,62],[72,60],[70,63]],
      [[66,56],[67,57],[67,55],[69,52],[69,54],[69,57],[67,58],[66,55]],
      [[64,56],[64,58],[65,55],[65,55],[65,60],[64,62],[63,60],[63,56]],
      [[60,55],[60,56],[60,54],[59,51],[58,54],[58,57],[60,58],[61,54]],
      [[57,64],[62,62],[58,58],[56,56],[56,59],[53,62],[55,60],[57,63]],
      [[54,55],[54,54],[57,53],[56,50],[55,52],[55,56],[54,56],[54,55]]
    ],
    attack: [
      [[63,66],[64,69],[64,59],[65,53],[64,50],[64,54],[64,65],[63,66]],
      [[71,64],[70,68],[70,58],[70,52],[71,50],[71,53],[70,64],[70,64]],
      [[66,67],[69,63],[71,68],[65,53],[62,52],[67,57],[69,57],[70,61]],
      [[65,63],[69,59],[70,64],[65,53],[63,54],[67,58],[69,55],[70,60]],
      [[63,64],[64,59],[66,55],[65,50],[59,44],[61,58],[62,58],[66,62]],
      [[62,63],[58,59],[57,64],[62,53],[64,54],[60,58],[58,55],[57,60]],
      [[61,67],[58,63],[56,68],[62,53],[65,52],[60,57],[58,57],[57,61]],
      [[53,63],[54,64],[57,55],[55,50],[53,48],[54,51],[54,62],[54,64]]
    ],
    fall: [
      [[63,59],[63,59],[64,60],[64,62],[64,65],[65,68],[65,71],[65,72]],
      [[70,55],[70,57],[71,59],[71,63],[70,66],[70,72],[65,80],[65,83]],
      [[64,61],[69,63],[70,62],[65,70],[69,67],[68,71],[61,81],[63,83]],
      [[68,54],[70,56],[73,58],[66,62],[70,59],[70,64],[63,72],[63,74]],
      [[65,62],[67,65],[64,63],[66,66],[63,69],[66,74],[64,81],[65,82]],
      [[59,54],[57,56],[54,58],[61,62],[57,59],[57,64],[64,72],[64,74]],
      [[63,61],[58,63],[57,62],[62,70],[58,67],[59,71],[66,81],[64,83]],
      [[57,55],[57,57],[56,59],[56,63],[57,66],[57,72],[62,80],[62,83]]
    ]
  };
  function createPars(home, canMove, obstaclesAlong = () => []) {
    const pars = { ...home, row: 6, pose: "idle", hp: 8, maxHp: 8, radius: 17, deadAt: null };
    let phase = 0, strikeAt = 0, readyAt = 0, hit = false;
    const points = [[-90,-45],[35,-100],[105,20],[10,95],[-100,50],[0,0]];
    let waypoint = 0, detour = 0, roaming = false;
    let jump = null, jumpHeight = 0, avoidSide = 1, avoidUntil = 0;
    pars.revive = () => {
      Object.assign(pars, home, { hp: pars.maxHp, deadAt: null, pose: "idle", row: 6 });
      phase = 0; strikeAt = 0; readyAt = 0; hit = false;
      jump = null; jumpHeight = 0; waypoint = 0; detour = 0; roaming = false;
    };
    const direction = (x, y) => (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 10) % 8;
    pars.update = (dt, now, player, damage) => {
      if (!dt || !player || !pars.hp) return;
      if (jump) {
        jump.elapsed = Math.min(jump.duration, jump.elapsed + dt);
        const t = jump.elapsed / jump.duration;
        pars.x = jump.x + (jump.endX - jump.x) * t;
        pars.y = jump.y + (jump.endY - jump.y) * t;
        jumpHeight = 4 * 55 * t * (1 - t);
        pars.pose = "run";
        phase = (phase + dt * 12) % 8;
        if (t >= 1) { jump = null; jumpHeight = 0; }
        return;
      }
      const dx = player.x - pars.x, dy = player.y - pars.y, distance = Math.hypot(dx, dy);
      if (strikeAt) {
        pars.pose = "attack";
        if (!hit && now >= strikeAt + 350) {
          hit = true;
          if (distance <= 42) damage();
        }
        if (now < strikeAt + 670) return;
        strikeAt = 0;
        readyAt = now + 900;
      }
      if (distance > 200) {
        if (!roaming) { roaming = true; phase = 0; }
        let target = points[waypoint];
        let tx = home.x + target[0] - pars.x, ty = home.y + target[1] - pars.y;
        if (Math.hypot(tx, ty) < 12 || detour > 90) {
          waypoint = (waypoint + 1) % points.length;
          target = points[waypoint];
          tx = home.x + target[0] - pars.x;
          ty = home.y + target[1] - pars.y;
          detour = 0;
        }
        const angle = Math.atan2(ty, tx), step = Math.min(48 * dt, Math.hypot(tx, ty));
        for (const offset of [0, .7, -.7, 1.4, -1.4, 2.1, -2.1]) {
          const vx = Math.cos(angle + offset) * step, vy = Math.sin(angle + offset) * step;
          if (!canMove(pars.x + vx, pars.y + vy)) continue;
          pars.x += vx;
          pars.y += vy;
          pars.row = direction(vx, vy);
          pars.pose = "walk";
          phase = (phase + dt * 10) % 8;
          detour = offset ? detour + 1 : 0;
          return;
        }
        detour++;
        pars.pose = "idle";
        return;
      }
      if (roaming) { roaming = false; phase = 0; detour = 0; }
      pars.row = direction(dx, dy);
      if (distance <= 35) {
        pars.pose = "idle";
        if (now >= readyAt) { strikeAt = now; hit = false; pars.pose = "attack"; }
        return;
      }
      const step = Math.min(145 * dt, distance - 34);
      const heading = Math.atan2(dy, dx);
      const obstacles = obstaclesAlong(pars.x, pars.y, player.x, player.y);
      const small = obstacles[0];
      if (small && small.height <= 40 && Math.hypot(small.x - pars.x, small.y - pars.y) < small.radius + 32) {
        const reach = Math.min(distance - 34, small.radius * 2 + 48);
        const endX = pars.x + Math.cos(heading) * reach, endY = pars.y + Math.sin(heading) * reach;
        const crossed = obstaclesAlong(pars.x, pars.y, endX, endY);
        if (reach > 0 && canMove(endX, endY) && crossed.every(o => o.height <= 40)) {
          jump = { x: pars.x, y: pars.y, endX, endY, elapsed: 0, duration: reach / 190 };
          pars.row = direction(dx, dy);
          pars.pose = "run";
          return;
        }
      }
      if (now >= avoidUntil) {
        avoidSide = avoidSide || 1;
        avoidUntil = now + 900;
      }
      for (const offset of [0, .65 * avoidSide, 1.3 * avoidSide, 1.9 * avoidSide,
        -.65 * avoidSide, -1.3 * avoidSide, -1.9 * avoidSide]) {
        const angle = Math.atan2(dy, dx) + offset;
        const x = pars.x + Math.cos(angle) * step, y = pars.y + Math.sin(angle) * step;
        if (!canMove(x, y)) continue;
        Object.assign(pars, { x, y, row: direction(x - pars.x, y - pars.y), pose: "run" });
        phase = (phase + dt * 12) % 8;
        return;
      }
      avoidSide *= -1;
      pars.pose = "idle";
    };
    pars.frame = now => {
      const pose = pars.hp ? pars.pose : "fall";
      const col = !pars.hp ? Math.min(7, Math.floor((now - pars.deadAt) * 10 / 1000)) :
        pars.pose === "attack" ? Math.min(7, Math.floor((now - strikeAt) * 12 / 1000)) :
        pars.pose === "run" || pars.pose === "walk" ? Math.floor(phase) : 0;
      const [cx, cy] = torso[pose][pars.row][col];
      const scale = .85, size = 128 * scale;
      const lift = pars.hp ? jumpHeight : jumpHeight * Math.max(0, 1 - (now - pars.deadAt) / 300);
      const left = pars.x - size / 2, top = pars.y - 96 * scale - lift;
      return { pose, col, left, top, size, lift, grounded: pose === "fall" && col === 7,
        x: left + cx * scale, y: top + cy * scale };
    };
    pars.draw = (ctx, sprites, now) => {
      const frame = pars.frame(now);
      const image = sprites[frame.pose];
      if (!image.complete || !image.naturalWidth) return;
      drawGroundShadow(ctx, image, frame, pars);
      ctx.drawImage(image, frame.col * 128, pars.row * 128, 128, 128, frame.left, frame.top, frame.size, frame.size);
      return frame;
    };
    return pars;
  }
  window.KervanciParsAnimation = { createPars };
})();
