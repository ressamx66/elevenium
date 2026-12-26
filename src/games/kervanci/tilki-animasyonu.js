(() => {
  "use strict";
  const headings = [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
  // Torso centers in 128px cells, indexed by pose, direction and frame.
  const torso = {
    idle: [
      [[64,62]],
      [[60,60]],
      [[67,64]],
      [[70,59]],
      [[62,59]],
      [[63,59]],
      [[61,64]],
      [[66,62]]
    ],
    walk: [
      [[63,62],[64,62],[65,63],[65,62],[64,62],[63,62],[62,62],[62,62]],
      [[60,59],[61,60],[61,60],[61,60],[60,59],[60,60],[60,61],[60,60]],
      [[66,66],[65,66],[64,66],[64,66],[66,65],[65,66],[64,66],[65,66]],
      [[70,58],[70,59],[70,59],[70,59],[70,59],[70,58],[70,59],[69,58]],
      [[61,60],[62,60],[63,60],[63,59],[63,59],[61,60],[61,60],[60,59]],
      [[57,58],[57,59],[57,59],[57,59],[57,59],[57,58],[57,59],[58,58]],
      [[61,66],[62,66],[63,66],[63,66],[61,65],[62,66],[63,66],[62,66]],
      [[67,59],[66,60],[66,60],[66,60],[67,59],[67,60],[67,61],[67,60]]
    ],
    run: [
      [[63,58],[64,59],[65,58],[65,56],[64,58],[64,60],[62,60],[62,58]],
      [[60,58],[60,60],[60,58],[59,55],[61,57],[61,59],[61,59],[61,57]],
      [[65,63],[64,64],[65,62],[65,60],[66,63],[67,66],[66,66],[65,63]],
      [[70,57],[70,57],[71,56],[72,54],[72,57],[72,60],[71,60],[70,56]],
      [[61,57],[61,57],[62,56],[63,56],[63,60],[61,63],[61,61],[60,57]],
      [[57,57],[57,57],[56,56],[55,54],[55,57],[55,60],[56,60],[57,56]],
      [[62,63],[63,64],[62,62],[62,60],[61,63],[60,66],[61,66],[62,63]],
      [[67,58],[67,60],[67,58],[68,55],[66,57],[66,59],[66,59],[66,57]]
    ],
    fall: [
      [[64,62],[64,61],[64,60],[64,61],[64,62],[64,63],[64,63],[64,64],[64,66],[64,69],[64,73],[63,77],[62,78],[63,82],[64,83],[64,85],[64,85],[64,85]],
      [[59,61],[58,60],[58,58],[59,59],[60,60],[61,61],[61,62],[61,63],[61,65],[61,68],[62,71],[62,75],[62,76],[61,79],[62,81],[61,84],[61,84],[61,84]],
      [[64,66],[62,64],[61,62],[63,64],[65,66],[67,67],[66,67],[66,68],[66,70],[66,74],[67,78],[68,81],[68,82],[68,84],[67,86],[66,89],[67,88],[66,89]],
      [[67,58],[66,56],[65,54],[66,55],[68,59],[69,60],[69,61],[68,62],[68,64],[68,67],[69,71],[70,76],[69,78],[69,81],[68,83],[67,86],[67,86],[67,86]],
      [[60,60],[60,57],[60,55],[60,57],[59,61],[59,62],[59,63],[59,64],[59,66],[58,68],[58,72],[59,77],[59,80],[59,84],[58,87],[59,89],[58,88],[59,89]],
      [[60,58],[61,56],[62,54],[61,55],[59,59],[58,60],[58,61],[59,62],[59,64],[59,67],[58,71],[57,76],[58,78],[58,81],[59,83],[60,86],[60,86],[60,86]],
      [[63,66],[65,64],[66,62],[64,64],[62,66],[60,67],[61,67],[61,68],[61,70],[61,74],[60,78],[59,81],[59,82],[59,84],[60,86],[61,89],[60,88],[61,89]],
      [[68,61],[69,60],[69,58],[68,59],[67,60],[66,61],[66,62],[66,63],[66,65],[66,68],[65,71],[65,75],[65,76],[66,79],[65,81],[66,84],[66,84],[66,84]]
    ]
  };
  function createFox(home, canMove) {
    const fox = { ...home, row: 6, moving: false, fleeing: false, hp: 3, maxHp: 3, radius: 12, deadAt: null };
    let phase = 0, rest = 1, detour = null, desired = 6;
    fox.revive = () => {
      Object.assign(fox, home, { hp: fox.maxHp, deadAt: null, moving: false, fleeing: false });
      phase = 0; rest = 1; detour = null; desired = 6;
    };
    function stableHeading(dx, dy) {
      const angle = Math.atan2(dy, dx);
      const current = (desired - 2) * Math.PI / 4;
      const delta = Math.atan2(Math.sin(angle - current), Math.cos(angle - current));
      // Keep the current direction near a boundary between sprite rows.
      if (Math.abs(delta) > Math.PI / 8 + Math.PI / 18) {
        desired = (Math.round(angle / (Math.PI / 4)) + 10) % 8;
      }
      return desired;
    }
    fox.update = (dt, player) => {
      if (!fox.hp) return;
      const distance = player ? Math.hypot(fox.x - player.x, fox.y - player.y) : Infinity;
      if (distance < 145) fox.fleeing = true;
      if (distance > 250) fox.fleeing = false;
      if (!dt) return;
      let preferred = fox.row;
      if (fox.fleeing && player) {
        preferred = stableHeading(fox.x - player.x, fox.y - player.y);
      } else if (Math.hypot(fox.x - home.x, fox.y - home.y) > 110) {
        preferred = stableHeading(home.x - fox.x, home.y - fox.y);
      } else if (rest > 0) {
        rest -= dt;
        if (rest <= 0) {
          desired = (fox.row + 3) % 8;
          detour = null;
        }
        fox.moving = false;
        return;
      } else preferred = desired;
      const step = (fox.fleeing ? 205 : 48) * dt;
      fox.moving = false;
      const choices = detour !== null ? [detour, preferred, (preferred+1)%8, (preferred+7)%8, (preferred+2)%8, (preferred+6)%8] :
        [preferred, (preferred+1)%8, (preferred+7)%8, (preferred+2)%8, (preferred+6)%8];
      for (const row of choices) {
        const [dx, dy] = headings[row], length = Math.hypot(dx, dy);
        const x = fox.x + dx * step / length, y = fox.y + dy * step / length;
        if (!canMove(x, y)) continue;
        if (fox.fleeing && player && Math.hypot(x-player.x,y-player.y) < distance) continue;
        Object.assign(fox, { x, y, row, moving: true });
        detour = row === preferred ? null : row;
        phase = (phase + dt * (fox.fleeing ? 12 : 10)) % 8;
        break;
      }
      if (!fox.moving) { detour = null; rest = .6; }
    };
    fox.frame = (now, scale = .65) => {
      const pose = !fox.hp ? "fall" : fox.moving ? (fox.fleeing ? "run" : "walk") : "idle";
      const col = !fox.hp ? Math.min(17, Math.floor(Math.max(0, now - fox.deadAt) * 12 / 1000)) :
        fox.moving ? Math.floor(fox.animationPhase ?? phase) : 0;
      const [cx, cy] = torso[pose][fox.row][col];
      const size = 128 * scale, left = fox.x - size / 2, top = fox.y - 96 * scale;
      const contact = pose === "fall" ? Math.max(0, Math.min(1, (col - 8) / 6)) : 0;
      return { pose, col, left, top, size, contact, grounded: contact === 1,
        x: left + cx * scale, y: top + cy * scale };
    };
    fox.draw = (ctx, sprites, scale = .65, now = 0) => {
      const frame = fox.frame(now, scale);
      const sheet = sprites[frame.pose];
      if (!sheet.complete || !sheet.naturalWidth) return;
      ctx.save();
      ctx.fillStyle = "#392b1e40";
      ctx.beginPath();
      const depth = Math.abs(Math.cos(fox.row * Math.PI / 4));
      const width = 22 + frame.contact * (29 - 27 * depth);
      const height = 7 + frame.contact * (1 + 14 * depth);
      ctx.ellipse(fox.x, fox.y + frame.contact * 3 * scale, width * scale, height * scale,
        -Math.sin(fox.row * Math.PI / 2) * .28 * frame.contact, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(sheet, frame.col*128, fox.row*128, 128, 128, frame.left, frame.top, frame.size, frame.size);
      ctx.restore();
      return frame;
    };
    return fox;
  }
  window.KervanciFoxAnimation = { createFox };
})();
