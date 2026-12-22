"use strict";

window.KervanciTreeEffects = (() => {
  const settings = {
    leafCount: [320, 480],
    leafSize: [2.5, 6.5],
    leafLifeMs: [3000, 4800],
    groundLeafLifeMs: [5400, 7800],
    groundLeafChance: .12,
    canopySpread: [9, 45],
    forwardChance: .78,
    driftSpeed: [9, 55],
    liftSpeed: [14, 42],
    gravity: 105,
    canopyFadeDelayMs: 120,
    canopyFadeMs: 1050,
    woodRevealMs: 1600,
    woodBounceMs: 350,
    woodBounceHeight: 10,
    chipCount: 7,
    dustCount: 8,
    maxBursts: 10,
    viewMargin: 120
  };
  const leafColors = ["#48531e", "#59692a", "#6d7c32", "#84923a", "#a1a74d"];
  const sakuraColors = ["#ad4777", "#d36b9a", "#eb8eb5", "#f5abc9", "#ffd5e4"];
  const baobapLeafSpread = 1.5;
  const chipColors = ["#815b31", "#a47848", "#bd945b"];
  const randomBetween = ([min, max]) => min + Math.random() * (max - min);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const unit = value => Math.max(0, Math.min(1, value));

  function canopyOpacity(age) {
    const t = unit((age - settings.canopyFadeDelayMs) / settings.canopyFadeMs);
    return 1 - t * t * (3 - 2 * t);
  }

  function woodPose(age) {
    const t = unit(age / settings.woodBounceMs);
    const bounce = t < .68 ? Math.sin(Math.PI * t / .68) : .22 * Math.sin(Math.PI * (t - .68) / .32);
    return { alpha: 1 - (1 - unit(age / settings.woodRevealMs)) ** 2, lift: bounce * settings.woodBounceHeight };
  }

  function makeBurst(rootX, rootY, direction, landedAt, family) {
    const particles = [];
    const colors = family === "sakura" ? sakuraColors : leafColors;
    const palm = family === "akasya";
    const pine = family === "cam";
    const leafSpread = family === "baobap" ? baobapLeafSpread : 1;
    const addParticle = (x, y, size, lifespan, color, chip = false) => {
      const lift = randomBetween(settings.liftSpeed);
      const height = 2 + Math.random() * 8;
      const drift = randomBetween(settings.driftSpeed);
      const side = Math.random() < settings.forwardChance ? direction : -direction;
      const airtime = (lift + Math.sqrt(lift ** 2 + 2 * settings.gravity * height)) / settings.gravity;
      const spread = chip ? 1 : leafSpread;
      particles.push({ x, y, size, lifespan, color, chip, palm, pine, height, lift, airtime, spread,
        vx: side * drift * spread, vy: (Math.random() - .5) * 37 * spread,
        angle: Math.random() * Math.PI * 2, spin: (Math.random() - .5) * 14 });
    };
    const count = Math.round(randomBetween(settings.leafCount));
    for (let i = 0; i < count; i++) {
      const lifespan = Math.random() < settings.groundLeafChance ? settings.groundLeafLifeMs : settings.leafLifeMs;
      addParticle(rootX + randomBetween(settings.canopySpread) * direction * leafSpread,
        rootY - (3 + Math.random() * 16) * leafSpread,
        randomBetween(settings.leafSize), randomBetween(lifespan), pick(colors));
    }
    for (let i = 0; i < settings.chipCount; i++) {
      addParticle(rootX + direction * (4 + Math.random() * 30), rootY - Math.random() * 8,
        2 + Math.random() * 3, 680 + Math.random() * 560, pick(chipColors), true);
    }
    const dust = Array.from({ length: settings.dustCount }, () => ({
      x: rootX + direction * (Math.random() * 38), y: rootY - 7 + Math.random() * 10,
      vx: direction * (5 + Math.random() * 23), size: 4 + Math.random() * 7, lifespan: 470 + Math.random() * 430
    }));
    return { landedAt, particles, dust };
  }

  function drawDust(ctx, dust, age, sprite) {
    const t = age / dust.lifespan;
    const radius = dust.size * (1 + t * .9);
    ctx.globalAlpha = .19 * (1 - t);
    ctx.drawImage(sprite, dust.x + dust.vx * age / 1000 - radius, dust.y - radius - 5 * t, radius * 2, radius * 2);
  }

  function drawParticle(ctx, particle, age, sprite) {
    const { x, y, size, lifespan, height, lift, airtime, vx, vy, angle, spin, color, chip } = particle;
    const t = Math.min(age / 1000, airtime);
    const z = Math.max(0, height + lift * t - settings.gravity * t ** 2 / 2);
    const flutter = Math.sin(t * 12 + angle);
    const fade = 1 - unit((age / lifespan - .48) / .52);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(x + vx * t + flutter * 1.6 * particle.spread, y + vy * t - z);
    ctx.rotate(angle + spin * t);
    if (chip) {
      ctx.fillStyle = color;
      ctx.fillRect(-size / 2, -.6, size, 1.2);
    } else {
      const width = size * (.72 + .28 * Math.abs(flutter));
      const height = particle.pine ? size * .24 : particle.palm ? size * .34 : size * 2 / 3;
      const length = particle.pine ? width * 1.8 : particle.palm ? width * 2.2 : width;
      ctx.drawImage(sprite, -length / 2, -height / 2, length, height);
    }
    ctx.restore();
  }

  function makeSprite(size, paint) {
    const image = document.createElement("canvas");
    image.width = image.height = size;
    paint(image.getContext("2d"));
    return image;
  }

  function create() {
    const bursts = new Map();
    const leafSprites = new Map();
    let dustSprite;
    const maxAge = Math.max(settings.leafLifeMs[1], settings.groundLeafLifeMs[1]);

    function draw(ctx, node, rootY, landedAt, wallNow, camera, family) {
      const age = wallNow - landedAt;
      const margin = family === "baobap" ? settings.viewMargin * baobapLeafSpread : settings.viewMargin;
      if (age < 0 || age >= maxAge ||
          node.x < camera.x - margin || node.x > camera.x + ctx.canvas.width + margin ||
          node.y < camera.y - margin || node.y > camera.y + ctx.canvas.height + margin) return;
      if (!bursts.has(node)) {
        if (bursts.size >= settings.maxBursts) return;
        bursts.set(node, makeBurst(node.x, rootY, node.tree.direction < 0 ? -1 : 1, landedAt, family));
      }
      const burst = bursts.get(node);
      dustSprite ||= makeSprite(24, surface => {
        const color = surface.createRadialGradient(12, 12, 0, 12, 12, 12);
        color.addColorStop(0, "#cdb28b");
        color.addColorStop(1, "#cdb28b00");
        surface.fillStyle = color;
        surface.fillRect(0, 0, 24, 24);
      });
      ctx.save();
      for (const puff of burst.dust) if (age < puff.lifespan) drawDust(ctx, puff, age, dustSprite);
      ctx.restore();
      let live = 0;
      for (const particle of burst.particles) {
        if (age >= particle.lifespan) continue;
        burst.particles[live++] = particle;
        const spriteKey = (particle.pine ? "pine:" : particle.palm ? "palm:" : "leaf:") + particle.color;
        if (!particle.chip && !leafSprites.has(spriteKey)) {
          leafSprites.set(spriteKey, makeSprite(32, surface => {
            if (particle.pine) {
              surface.strokeStyle = particle.color;
              surface.lineWidth = 2;
              surface.beginPath();
              for (let i = 0; i < 5; i++) {
                surface.moveTo(3 + i * 2, 23);
                surface.quadraticCurveTo(14, 16 + i, 29 - i * 2, 5 + i * 4);
              }
              surface.stroke();
              return;
            }
            if (particle.palm) {
              surface.strokeStyle = particle.color;
              surface.lineWidth = 1.5;
              surface.beginPath();
              surface.moveTo(2, 22);
              surface.quadraticCurveTo(16, 12, 30, 10);
              surface.stroke();
              for (let i = 0; i < 7; i++) {
                const x = 6 + i * 3.2;
                const y = 20 - i * 1.5;
                surface.beginPath();
                surface.moveTo(x, y);
                surface.lineTo(x + 3, y - 9 + i * .6);
                surface.moveTo(x, y);
                surface.lineTo(x + 6, y + 6 - i * .4);
                surface.stroke();
              }
              return;
            }
            surface.scale(2, 2);
            surface.fillStyle = particle.color;
            surface.beginPath();
            surface.moveTo(1, 10);
            surface.quadraticCurveTo(6, 2, 15, 5);
            surface.quadraticCurveTo(12, 13, 1, 10);
            surface.fill();
            surface.strokeStyle = "#d8db8d80";
            surface.beginPath();
            surface.moveTo(2, 10);
            surface.lineTo(12, 6);
            surface.stroke();
          }));
        }
        drawParticle(ctx, particle, age, leafSprites.get(spriteKey));
      }
      burst.particles.length = live;
    }

    function prune(wallNow) {
      for (const [node, burst] of bursts) {
        const { state } = node.tree;
        if ((state !== "FALLING" && state !== "STUMP") || wallNow - burst.landedAt >= maxAge) bursts.delete(node);
      }
    }

    return { draw, prune };
  }

  return { create, canopyOpacity, woodPose };
})();
