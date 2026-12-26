(() => {
  "use strict";
  function createPars(home, canMove) {
    const pars = { ...home, row: 6, pose: "idle" };
    let phase = 0, strikeAt = 0, readyAt = 0, hit = false;
    const direction = (x, y) => (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 10) % 8;
    pars.update = (dt, now, player, damage) => {
      if (!dt || !player) return;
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
      if (distance > 200) { pars.pose = "idle"; phase = 0; return; }
      pars.row = direction(dx, dy);
      if (distance <= 35) {
        pars.pose = "idle";
        if (now >= readyAt) { strikeAt = now; hit = false; pars.pose = "attack"; }
        return;
      }
      const step = Math.min(145 * dt, distance - 34);
      for (const offset of [0, .65, -.65, 1.3, -1.3]) {
        const angle = Math.atan2(dy, dx) + offset;
        const x = pars.x + Math.cos(angle) * step, y = pars.y + Math.sin(angle) * step;
        if (!canMove(x, y)) continue;
        Object.assign(pars, { x, y, row: direction(x - pars.x, y - pars.y), pose: "run" });
        phase = (phase + dt * 12) % 8;
        return;
      }
      pars.pose = "idle";
    };
    pars.draw = (ctx, sprites, now) => {
      const image = sprites[pars.pose];
      if (!image.complete || !image.naturalWidth) return;
      const col = pars.pose === "attack" ? Math.min(7, Math.floor((now - strikeAt) * 12 / 1000)) :
        pars.pose === "run" ? Math.floor(phase) : 0;
      const scale = .85, size = 128 * scale;
      ctx.save();
      ctx.fillStyle = "#392b1e40";
      ctx.beginPath();
      ctx.ellipse(pars.x, pars.y, 25, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(image, col * 128, pars.row * 128, 128, 128, pars.x - size / 2, pars.y - 96 * scale, size, size);
      ctx.restore();
    };
    return pars;
  }
  window.KervanciParsAnimation = { createPars };
})();
