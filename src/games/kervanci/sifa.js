"use strict";

window.KervanciHealing = {
  create({ world, state, heal, save, notify }) {
    const duration = 30000, effectDuration = 3000;
    const sheet = window.Image ? new window.Image() : null;
    if (sheet) sheet.src = "../../../assets/efekt/healing-48.webp";
    world.healingMs = Math.max(0, Math.min(duration, Number(world.healingMs) || 0));
    let previous = null, effect = null;
    function update(now, paused) {
      const elapsed = previous === null ? 0 : Math.max(0, now - previous);
      previous = now;
      if (paused) return;
      world.healingMs = Math.max(0, world.healingMs - elapsed);
      if (effect && (effect.age += elapsed) >= effectDuration) effect = null;
    }
    function cast(now) {
      update(now, false);
      if (world.healingMs > 0) return "cooldown";
      const amount = heal(state.stats.health.max * .1);
      if (!amount) return "full";
      world.healingMs = duration;
      effect = { age: 0, amount };
      save();
      notify();
      return "ok";
    }
    function draw(ctx, player) {
      if (!effect) return;
      const age = effect.age;
      ctx.save();
      ctx.translate(player.x, player.y);
      if (sheet?.naturalWidth) {
        // Four GIF frames per 250 ms, lasting 60/70/60/60 ms.
        const ms = age % 250;
        const frame = Math.floor(age / 250) * 4 + (ms < 60 ? 0 : ms < 130 ? 1 : ms < 190 ? 2 : 3);
        ctx.save();
        // Screen leaves black transparent and keeps the glow over the player.
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = Math.min(1, (effectDuration - age) / 350);
        ctx.drawImage(sheet, frame % 8 * 240, Math.floor(frame / 8) * 135, 240, 135,
          -120, -105, 240, 135);
        ctx.restore();
      }
      const t = age / 1500;
      if (t < 1) {
        ctx.globalAlpha = Math.min(1, (1 - t) * 3);
        if (!sheet?.naturalWidth) drawFallback(ctx, t);
        ctx.fillStyle = "#bbffad";
        ctx.strokeStyle = "#294327";
        ctx.lineWidth = 3;
        ctx.font = "bold 16px system-ui";
        ctx.textAlign = "center";
        const label = "+" + effect.amount.toLocaleString("tr-TR") + " HP";
        ctx.strokeText(label, 0, -34 - t * 27);
        ctx.fillText(label, 0, -34 - t * 27);
      }
      ctx.restore();
    }
    function drawFallback(ctx, t) {
      ctx.strokeStyle = "#b5e77e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 15, 18 + t * 27, 7 + t * 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      const glow = ctx.createRadialGradient(0, -5, 1, 0, -5, 42);
      glow.addColorStop(0, "#b9ff9850");
      glow.addColorStop(1, "#b9ff9800");
      ctx.fillStyle = glow;
      ctx.fillRect(-45, -50, 90, 90);
      for (let i = 0; i < 12; i++) {
        const phase = (t + i / 12) % 1, angle = i * 2.4;
        const x = Math.sin(angle + t * 2) * (12 + i % 3 * 7);
        const y = 13 - phase * 55;
        ctx.fillStyle = i % 3 ? "#a9ed85" : "#ffe7a0";
        ctx.fillRect(x, y, 2.5, 2.5);
      }
    }
    return { cast, update, draw, clear() { effect = null; }, get remaining() { return world.healingMs; } };
  }
};
