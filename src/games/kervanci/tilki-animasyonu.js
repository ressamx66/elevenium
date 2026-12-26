(() => {
  "use strict";
  const headings = [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
  function createFox(home, canMove) {
    const fox = { ...home, row: 6, moving: false, fleeing: false };
    let phase = 0, rest = 1, detour = null, desired = 6;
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
    fox.draw = (ctx, sprites, scale = .65) => {
      const sheet = fox.moving ? (fox.fleeing ? sprites.run : sprites.walk) : sprites.idle;
      if (!sheet.complete || !sheet.naturalWidth) return;
      const col = fox.moving ? Math.floor(phase) : 0;
      const w = 128 * scale;
      ctx.save();
      ctx.fillStyle = "#392b1e40";
      ctx.beginPath();
      ctx.ellipse(fox.x, fox.y, 22*scale, 7*scale, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.drawImage(sheet, col*128, fox.row*128, 128, 128, fox.x-w/2, fox.y-96*scale, w, w);
      ctx.restore();
    };
    return fox;
  }
  window.KervanciFoxAnimation = { createFox };
})();
