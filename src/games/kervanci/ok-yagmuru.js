"use strict";

// All positions are in world pixels. The effect and its damage share the
// first landing of each wave, independent of the number of rendered frames.
window.KervanciArrowRain = (() => {
  const radius = 3 * 32;
  const cooldown = 30000;
  const firstHit = 460, interval = 600, waves = 5, perWave = 14;
  const linger = 740;
  const turn = 2 * Math.PI;
  const clamp = n => Math.max(0, Math.min(1, n));

  function create({ world, ctx, drawArrow, arrowLength, onWave, onFall = () => {}, onImpact = () => {}, hud }) {
    const shafts = Array.from({ length: waves * perWave }, () => ({}));
    const counter = hud.querySelector("span");
    let aim = null, launch = null, age = 0, nextWave = 0, lastHit = 0;
    let previous = null, lastState, lastSecond, lastPercent;
    let nextSoundWave = 0;
    world.arrowRainMs = Math.min(cooldown, Math.max(0, Number(world.arrowRainMs) || 0));

    function prepare(player, point, range, map) {
      const angle = player.facing * Math.PI / 4;
      const dx = point ? point.x - player.x : 160 * Math.cos(angle);
      const dy = point ? point.y - player.y : 160 * Math.sin(angle);
      const scale = Math.min(1, range / (Math.hypot(dx, dy) || 1));
      aim = {
        x: Math.max(0, Math.min(map.width, player.x + dx * scale)),
        y: Math.max(0, Math.min(map.height, player.y + dy * scale))
      };
      age = 0;
      // Reuse all shafts and derive the dust from their angles. Reflect
      // landings at map edges so the circle can still be aimed at a gate.
      const rotation = Math.random() * turn;
      for (let i = 0; i < shafts.length; i++) {
        const shaft = shafts[i];
        const wave = Math.floor(i / perWave), index = i % perWave;
        const a = rotation + i * 2.39996 + Math.random() * .25;
        const r = radius * Math.sqrt((index + Math.random()) / perWave);
        const x = r * Math.cos(a), y = r * Math.sin(a);
        shaft.x = aim.x + (aim.x + x < 0 || aim.x + x > map.width ? -x : x);
        shaft.y = aim.y + (aim.y + y < 0 || aim.y + y > map.height ? -y : y);
        shaft.slope = -.22 + Math.random() * .36;
        shaft.angle = Math.atan2(1, shaft.slope);
        shaft.flight = 330 + Math.random() * 100;
        const offset = index ? (index + Math.random() * .8) * interval / (perWave + 1) : 0;
        shaft.hit = firstHit + wave * interval + offset;
      }
      lastHit = shafts[shafts.length - 1].hit;
      return aim;
    }

    function release(now, origin, damage) {
      launch = { ...origin, damage };
      previous = now;
      nextWave = nextSoundWave = age = 0;
      world.arrowRainMs = cooldown;
    }

    function clear() {
      launch = aim = null;
    }

    function update(now, paused) {
      const elapsed = previous === null ? 0 : Math.max(0, now - previous);
      previous = now;
      if (paused) return;
      world.arrowRainMs = Math.max(0, world.arrowRainMs - elapsed);
      if (!aim) return;
      age += elapsed;
      if (!launch) return;
      // One flight and one landing sound per wave keep overlapping shafts
      // audible without playing dozens of simultaneous copies.
      if (nextSoundWave < waves) {
        const shaft = shafts[nextSoundWave * perWave];
        if (age >= shaft.hit - shaft.flight) {
          if (age < shaft.hit) onFall();
          nextSoundWave++;
        }
      }
      while (nextWave < waves && age >= shafts[nextWave * perWave].hit) {
        nextWave++;
        onImpact();
        onWave(aim, radius, launch.damage, now);
      }
      if (age >= lastHit + linger) clear();
    }

    function updateHud(armed) {
      const seconds = Math.ceil(world.arrowRainMs / 1000);
      const status = seconds ? "wait" : aim ? "draw" : armed ? "ready" : "off";
      const percent = Math.floor(100 * (1 - world.arrowRainMs / cooldown));
      if (percent !== lastPercent) {
        hud.style.setProperty("--ready", percent + "%");
        lastPercent = percent;
      }
      if (status === lastState && seconds === lastSecond) return;
      lastState = status;
      lastSecond = seconds;
      hud.dataset.state = status;
      counter.textContent = seconds || "";
      const label = seconds ? seconds + " sn" : armed ? "Hazır" : "Yay ve ok gerekli";
      hud.setAttribute("aria-label", "X · Ok yağmuru · " + label);
    }

    function drawGround() {
      if (!aim) return;
      ctx.save();
      ctx.translate(aim.x, aim.y);
      const warning = !launch || age < firstHit;
      const fade = launch ? clamp((lastHit - age) / 240) : 1;
      ctx.globalAlpha = fade;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, turn);
      ctx.fillStyle = warning ? "#d670273a" : "#8d40131a";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#6e32158f";
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "#ffe4a2";
      ctx.stroke();
      const beat = warning ? 0 : ((age - firstHit) % interval) / interval;
      ctx.beginPath();
      ctx.arc(0, 0, warning ? radius - 6 : radius * (.28 + beat * .69), 0, turn);
      ctx.strokeStyle = warning ? "#fff0c09c" : "#fff0c044";
      ctx.stroke();
      ctx.rotate((age % 24000) * turn / 24000);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(turn / 8);
        ctx.beginPath();
        ctx.moveTo(radius - 10, 0);
        ctx.lineTo(radius + 1, -4);
        ctx.lineTo(radius + 5, 0);
        ctx.lineTo(radius + 1, 4);
        ctx.closePath();
        ctx.fillStyle = "#ffdf8e";
        ctx.fill();
        ctx.strokeStyle = "#894820";
        ctx.stroke();
      }
      ctx.restore();
      if (!launch) return;
      for (const shaft of shafts) {
        const t = age - shaft.hit;
        if (t < -140 || t >= linger) continue;
        ctx.save();
        ctx.translate(shaft.x, shaft.y);
        ctx.globalAlpha = clamp(1 - t / linger) * clamp(1 + t / 140);
        ctx.fillStyle = "#45281366";
        ctx.beginPath();
        ctx.ellipse(3, 1, 6, 2, .2, 0, turn);
        ctx.fill();
        if (t >= 0) {
          // A short recoil leaves the steel tip buried at the landing point.
          ctx.scale(.86, .86);
          ctx.save();
          ctx.rotate(shaft.angle + .1 * Math.sin(t / 22) * clamp(1 - t / 150));
          ctx.translate(3, 0);
          featheredArrow();
          ctx.restore();
          if (t < 255) dust(t / 255, shaft.slope);
        }
        ctx.restore();
      }
    }

    function dust(t, slope) {
      ctx.globalAlpha *= 1 - t;
      ctx.fillStyle = "#ffda93a8";
      ctx.beginPath();
      ctx.ellipse(0, 0, 3 + 15 * t, 2 + 8 * t, 0, 0, turn);
      ctx.fill();
      for (let j = 0; j < 6; j++) {
        const a = j * turn / 6 + slope * 5;
        const d = (12 + (j % 3) * 4) * t;
        ctx.fillStyle = j % 2 ? "#975633" : "#ffe196";
        ctx.fillRect(d * Math.cos(a), d * Math.sin(a) * .6 - 42 * t * (1 - t), 2.5, 2.5);
      }
    }

    function streak(x, y, angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = "#ffefbf8c";
      ctx.beginPath();
      ctx.moveTo(-6, -2);
      ctx.lineTo(-arrowLength - 48, 0);
      ctx.lineTo(-6, 2);
      ctx.fill();
      featheredArrow();
      ctx.restore();
    }

    function featheredArrow() {
      drawArrow(0, 0, 0);
      ctx.fillStyle = "#903e23";
      ctx.beginPath();
      ctx.moveTo(-arrowLength + 6, 0);
      ctx.lineTo(-arrowLength - 2, -3);
      ctx.lineTo(-arrowLength, 0);
      ctx.lineTo(-arrowLength - 2, 3);
      ctx.fill();
    }

    function drawAir() {
      if (!launch) return;
      if (age < 340) {
        const t = age / 340;
        const dx = Math.cos(launch.angle) * 70;
        const dy = Math.sin(launch.angle) * 70;
        streak(launch.x + dx * t, launch.y + dy * t - 660 * t * t, Math.atan2(dy - 1320 * t, dx));
      }
      for (const shaft of shafts) {
        const left = shaft.hit - age;
        if (left <= 0 || left > shaft.flight) continue;
        const t = left / shaft.flight;
        const h = 620 * t * (1.18 - .18 * t);
        streak(shaft.x - shaft.slope * h, shaft.y - h, shaft.angle);
      }
    }

    return {
      prepare, release, clear, update, updateHud, drawGround, drawAir,
      get pending() { return Boolean(aim && !launch); },
      get remaining() { return Math.ceil(world.arrowRainMs / 1000); }
    };
  }
  return { create };
})();
