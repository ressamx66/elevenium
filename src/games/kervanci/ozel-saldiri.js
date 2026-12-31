"use strict";

window.KervanciSpecial = (() => {
  const shared = 1000, turn = Math.PI * 2;
  const abilities = {
    sword: { name: "Kasırga Darbesi", cooldown: 15000, windup: 145, strike: 390, recovery: 105, radius: 80 },
    spear: { name: "Delici Hücum", cooldown: 12000, windup: 140, strike: 220, recovery: 110, distance: 128, tip: 42 },
    bow: { name: "Ok Yağmuru", cooldown: window.KervanciArrowRain.cooldown }
  };
  const ease = t => t * t * (3 - 2 * t);
  const unit = n => Math.max(0, Math.min(1, n));

  function create({ world, player, enemies, visible, blocked, hit, sound, hud }) {
    const timers = world.specialMs ||= {};
    for (const kind of ["sword", "spear", "global"]) {
      timers[kind] = Math.max(0, Math.min(abilities[kind]?.cooldown ?? shared, Number(timers[kind]) || 0));
    }
    const counter = hud.querySelector("span");
    const label = hud.querySelector("small");
    let active = null, previous = null, lastKind, lastState, lastPercent, lastSecond;
    const own = kind => kind === "bow" ? world.arrowRainMs || 0 : timers[kind];
    const remaining = kind => Math.max(timers.global, own(kind));

    // The bow commits on release. Its existing timer stays in arrowRainMs.
    function start(kind, now, damage) {
      if (!abilities[kind] || active) return false;
      update(now, false);
      if (remaining(kind)) return false;
      timers.global = shared;
      if (kind === "bow") return true;
      const spec = abilities[kind];
      timers[kind] = spec.cooldown;
      const angle = player.facing * turn / 8;
      active = {
        kind, spec, damage, angle, direction: angle, facing: player.facing,
        x: player.x, y: player.y, dx: Math.cos(angle), dy: Math.sin(angle),
        age: 0, phase: 0, progress: 0, recovery: 0, started: false,
        travel: 0, hit: new Set()
      };
      return true;
    }

    function strike(a, target, now) {
      a.hit.add(target);
      hit(a.kind, target, a.damage, now);
    }

    function spin(a, now) {
      a.direction = a.angle + turn * a.progress - .55 * (1 - a.recovery);
      a.facing = (Math.round(a.direction * 8 / turn) + 8) % 8;
      if (a.finished) return;
      for (const target of enemies) {
        if (!visible(target) || a.hit.has(target)) continue;
        const x = target.x - a.x, y = target.y - a.y;
        if (x * x + y * y > a.spec.radius ** 2) continue;
        const bearing = (Math.atan2(y, x) - a.angle + .55 + 2 * turn) % turn;
        if (bearing <= turn * a.progress) strike(a, target, now);
      }
    }

    // Sample the whole route, including on dropped frames. Only enemies can
    // be pierced. Terrain uses the same body radius as ordinary movement.
    function charge(a, now) {
      const { distance, tip } = a.spec;
      if (a.destination === undefined) {
        // Don't pass a group if there is no space to land on the far side.
        a.destination = 0;
        for (let d = 2; d <= distance; d += 2) {
          if (blocked(a.x + a.dx * d, a.y + a.dy * d, true)) break;
          a.destination = d;
        }
        while (a.destination > 0 && blocked(a.x + a.dx * a.destination, a.y + a.dy * a.destination)) {
          a.destination--;
        }
      }
      const from = a.travel;
      const desired = a.destination * a.progress;
      const reach = desired + tip * unit((a.phase - .24) / .28);
      let end = reach;
      for (let d = from; d < reach; d += 2) {
        const step = Math.min(d + 2, reach);
        if (blocked(a.x + a.dx * step, a.y + a.dy * step, true)) {
          end = d;
          break;
        }
      }
      a.travel = Math.min(end, desired);
      for (const target of enemies) {
        if (!visible(target) || a.hit.has(target)) continue;
        const x = target.x - a.x, y = target.y - a.y;
        const along = x * a.dx + y * a.dy;
        if (along >= from && along <= end && Math.abs(x * a.dy - y * a.dx) <= target.radius + 6) {
          strike(a, target, now);
        }
      }
      // Finish on the last free point if a surviving enemy blocks the end.
      if (a.progress === 1) {
        while (a.travel > 0 && blocked(a.x + a.dx * a.travel, a.y + a.dy * a.travel)) {
          a.travel = Math.max(0, a.travel - 1);
        }
      }
      player.x = a.x + a.dx * a.travel;
      player.y = a.y + a.dy * a.travel;
    }

    function update(now, paused) {
      const elapsed = previous === null ? 0 : Math.max(0, now - previous);
      previous = now;
      if (paused) return;
      timers.global = Math.max(0, timers.global - elapsed);
      timers.sword = Math.max(0, timers.sword - elapsed);
      timers.spear = Math.max(0, timers.spear - elapsed);
      const a = active;
      if (!a) return;
      const { windup, strike, recovery } = a.spec;
      a.age += elapsed;
      if (a.age < windup) {
        a.phase = .24 * ease(a.age / windup);
        if (a.kind === "sword") a.direction = a.angle - .55 * ease(a.age / windup);
        return;
      }
      if (!a.started) {
        a.started = true;
        sound(a.kind);
      }
      const t = (a.age - windup) / strike;
      a.progress = ease(unit(t));
      a.recovery = unit((a.age - windup - strike) / recovery);
      a.phase = .24 + .28 * unit(t * 5) + .48 * a.recovery;
      if (a.kind === "sword") spin(a, now);
      else if (!a.finished) charge(a, now);
      a.finished = t >= 1;
      if (a.recovery === 1) active = null;
    }

    function updateHud(kind, armed, drawing) {
      const spec = abilities[kind];
      const wait = spec ? remaining(kind) : 0;
      const duration = spec && own(kind) >= timers.global ? spec.cooldown : shared;
      const seconds = Math.ceil(wait / 1000);
      const percent = Math.floor(100 * (1 - wait / duration));
      const status = seconds ? "wait" : drawing ? "draw" : spec && armed ? "ready" : "off";
      if (percent !== lastPercent) {
        hud.style.setProperty("--ready", percent + "%");
        lastPercent = percent;
      }
      if (lastKind === kind && lastSecond === seconds && lastState === status) return;
      lastKind = kind;
      lastSecond = seconds;
      lastState = status;
      hud.dataset.weapon = spec ? kind : "none";
      hud.dataset.state = status;
      counter.textContent = seconds || "";
      label.textContent = spec?.name || "Silah kuşan";
      hud.setAttribute("aria-label", "X · " + label.textContent + (seconds ? " · " + seconds + " sn" : ""));
    }

    return { start, update, updateHud, remaining, clear() { active = null; }, get active() { return active; } };
  }

  const trailSheets = {};
  function drawAnimatedTrail(ctx, a) {
    if (!window.Image) return false;
    let sheet = trailSheets[a.kind];
    if (!sheet) {
      sheet = trailSheets[a.kind] = new window.Image();
      sheet.src = "../../../assets/efekt/" + a.kind + "-special-48.webp";
    }
    if (!sheet.naturalWidth) return false;
    const frame = Math.min(47, Math.floor(a.phase * 48));
    ctx.save();
    ctx.rotate(a.direction + Math.PI / 4);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 1 - a.recovery;
    ctx.drawImage(sheet, frame % 8 * 240, Math.floor(frame / 8) * 135, 240, 135,
      -85, -48, 170, 96);
    ctx.restore();
    return true;
  }

  function drawTrail(ctx, a) {
    if (drawAnimatedTrail(ctx, a)) return;
    ctx.save();
    ctx.globalAlpha = 1 - a.recovery;
    ctx.rotate(a.direction);
    if (a.kind === "sword") {
      const charge = a.started ? 1 : unit(a.age / a.spec.windup);
      const sweep = a.started ? Math.min(3.4, .35 + a.progress * turn) : .35 * charge;
      const glow = ctx.createRadialGradient(0, 0, 28, 0, 0, 92);
      glow.addColorStop(0, "rgba(255, 191, 83, 0)");
      glow.addColorStop(.48, "rgba(255, 163, 49, .26)");
      glow.addColorStop(.75, "rgba(255, 106, 87, .35)");
      glow.addColorStop(1, "rgba(157, 94, 255, 0)");
      ctx.globalAlpha *= charge;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 92, -sweep, .18);
      ctx.lineTo(0, 0);
      ctx.fill();
      // Layer translucent crescents so the bright edge follows the sword.
      const colors = ["#ff725b", "#ffae4b", "#ffe889", "#b7f4ff", "#be9cff"];
      for (let i = 0; i < colors.length; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, 54 + i * 5.8, -sweep * (1 - i * .09), .05);
        ctx.strokeStyle = colors[i];
        ctx.globalAlpha = charge * (1 - a.recovery) * (.38 + i * .045);
        ctx.lineWidth = i === 2 ? 9 : 5;
        ctx.lineCap = "round";
        ctx.stroke();
      }
      ctx.globalAlpha = charge * (1 - a.recovery);
      ctx.beginPath();
      ctx.arc(0, 0, 72, -sweep * .62, .08);
      ctx.strokeStyle = "#fffbe5";
      ctx.lineWidth = 2.3;
      ctx.stroke();
      // Fixed offsets give each swing a lively trail without random flicker.
      if (a.started) {
        for (let i = 0; i < 13; i++) {
          const offset = (i + 1) / 14 * sweep;
          const angle = -offset;
          const r = 58 + (i % 4) * 8 + 10 * a.progress;
          const x = Math.cos(angle) * r, y = Math.sin(angle) * r;
          const size = 1.5 + (i % 3);
          ctx.globalAlpha = (1 - a.recovery) * (.3 + .65 * (1 - offset / (sweep + .01)));
          ctx.fillStyle = colors[i % colors.length];
          ctx.beginPath();
          ctx.moveTo(x, y - size * 1.7);
          ctx.lineTo(x + size, y);
          ctx.lineTo(x, y + size * 1.7);
          ctx.lineTo(x - size, y);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else {
      const charge = a.started ? 1 : unit(a.age / a.spec.windup);
      const length = Math.min(95, a.travel);
      const motion = a.started ? unit(length / 24) : 0;
      const fade = 1 - a.recovery;
      const glow = ctx.createRadialGradient(20, 0, 2, 20, 0, 60);
      glow.addColorStop(0, "rgba(222, 255, 255, .5)");
      glow.addColorStop(.35, "rgba(67, 218, 255, .3)");
      glow.addColorStop(.7, "rgba(126, 104, 255, .18)");
      glow.addColorStop(1, "rgba(126, 104, 255, 0)");
      ctx.globalAlpha = charge * fade;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(20, 0, 60, 40, 0, 0, turn);
      ctx.fill();
      // A brief ring marks the direction before the thrust begins.
      if (!a.started) {
        ctx.strokeStyle = "#d6faff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(32, 0, 12 + 8 * (1 - charge), 0, turn);
        ctx.stroke();
      }
      const colors = ["#b8faff", "#54dfff", "#8a9bff", "#e9b7ff"];
      for (const side of [-1, 1]) {
        for (let layer = 0; layer < colors.length; layer++) {
          const width = 8 + layer * 5;
          ctx.globalAlpha = fade * motion * (.65 - layer * .1);
          ctx.fillStyle = colors[layer];
          ctx.beginPath();
          ctx.moveTo(44, 0);
          ctx.quadraticCurveTo(5, side * width, -length * (1 + layer * .12), side * (width + 3));
          ctx.quadraticCurveTo(-length * .34, side * (width - 5), 44, 0);
          ctx.fill();
        }
        ctx.globalAlpha = fade * motion * .9;
        ctx.strokeStyle = "#f4ffff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(35, 0);
        ctx.quadraticCurveTo(0, side * 12, -length, side * 18);
        ctx.stroke();
      }
      if (a.started) {
        for (let i = 0; i < 12; i++) {
          const x = 35 - (i + 1) * length / 13;
          const y = (i % 2 ? 1 : -1) * (8 + i % 4 * 5);
          const size = 1.5 + i % 3;
          ctx.globalAlpha = fade * motion * (.4 + (i % 3) * .2);
          ctx.fillStyle = colors[i % colors.length];
          ctx.beginPath();
          ctx.moveTo(x + size * 2, y);
          ctx.lineTo(x, y - size);
          ctx.lineTo(x - size * 2, y);
          ctx.lineTo(x, y + size);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }
  return { create, abilities, drawTrail };
})();
