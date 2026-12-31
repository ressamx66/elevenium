"use strict";

window.KervanciDefense = {
  create({ world, save }) {
    const cooldown = 30000, duration = 3000, dispersal = 450;
    const sheet = typeof window.Image === "function" ? new window.Image() : null;
    if (sheet) sheet.src = "../../../assets/efekt/armor-islami-48.webp";
    world.defenseMs = Math.max(0, Math.min(cooldown, Number(world.defenseMs) || 0));
    let previous = null, remaining = 0, fade = 0, elapsed = 0;
    function update(now, paused) {
      const delta = previous === null ? 0 : Math.max(0, now - previous);
      previous = now;
      if (paused) return;
      world.defenseMs = Math.max(0, world.defenseMs - delta);
      if (remaining > 0) {
        const used = Math.min(remaining, delta);
        elapsed += used;
        remaining -= used;
        if (!remaining) fade = dispersal;
        fade = Math.max(0, fade - (delta - used));
      } else fade = Math.max(0, fade - delta);
    }
    function cast(now) {
      update(now, false);
      if (world.defenseMs > 0 || remaining > 0) return false;
      world.defenseMs = cooldown;
      remaining = duration;
      fade = 0;
      elapsed = 0;
      save();
      return true;
    }
    function damage(amount, source) {
      if (!Number.isFinite(amount) || amount <= 0) return 0;
      return source === "enemy" && remaining > 0 ? 0 : amount;
    }
    function clear() { remaining = fade = 0; }
    function draw(ctx, player, mounted) {
      if (!remaining && !fade) return;
      const opacity = remaining ? Math.min(1, elapsed / 180) : fade / dispersal;
      const expansion = remaining ? 1 : 1 + (1 - fade / dispersal) * .25;
      const w = (mounted ? 42 : 29) * expansion;
      const h = (mounted ? 52 : 38) * expansion;
      const centerY = mounted ? -12 : -5;
      ctx.save();
      ctx.translate(player.x, player.y + centerY);
      ctx.globalAlpha = opacity;
      if (sheet?.naturalWidth) {
        const ms = Math.min(2999, elapsed);
        const t = ms % 250;
        const frame = Math.min(47, Math.floor(ms / 250) * 4 + (t < 60 ? 0 : t < 130 ? 1 : t < 190 ? 2 : 3));
        const scale = mounted ? 1.45 : 1;
        ctx.globalCompositeOperation = "screen";
        ctx.drawImage(sheet, frame % 8 * 240, Math.floor(frame / 8) * 135, 240, 135,
          -85 * scale, -48 * scale, 170 * scale, 96 * scale);
        ctx.restore();
        return;
      }
      const glow = ctx.createRadialGradient(-w * .3, -h * .4, 1, 0, 0, h * 1.15);
      glow.addColorStop(0, "#e5fbff66");
      glow.addColorStop(.6, "#58b9f333");
      glow.addColorStop(1, "#88baff00");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#c6f7ff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.strokeStyle = "#68aefb99";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, w - 3, h - 3, 0, elapsed / 600, elapsed / 600 + Math.PI * 1.3);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4 + elapsed / 550;
        const x = Math.cos(angle) * w, y = Math.sin(angle) * h;
        const size = i % 2 ? 2 : 3;
        ctx.fillStyle = i % 2 ? "#9fdcff" : "#f3ffff";
        ctx.beginPath();
        ctx.moveTo(x, y - size * 1.5);
        ctx.lineTo(x + size, y);
        ctx.lineTo(x, y + size * 1.5);
        ctx.lineTo(x - size, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    return { cast, update, damage, clear, draw,
      get activeMs() { return remaining; }, get remaining() { return world.defenseMs; } };
  }
};
