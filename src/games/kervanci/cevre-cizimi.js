"use strict";

window.KervanciEnvironmentArt = (() => {
  const tau = Math.PI * 2;
  let lastWeather = "", weatherTimer;
  function weatherNotice(f) {
    const id = f.kind + ":" + f.event;
    if (id === lastWeather) return;
    lastWeather = id;
    const names = { rain: "Yağmur", sand: "Kum fırtınası", heat: "Aşırı sıcak", drought: "Kuraklık", clear: "Açık hava" };
    const events = { swarm: "Çekirge sürüsü", rocks: "Kaya düşmesi", flood: "Ani sel", migration: "Hayvan göçü" };
    const name = events[f.event] || names[f.kind];
    if (!name) return;
    let el = document.getElementById("weather-text");
    if (!el) {
      el = document.createElement("div");
      el.id = "weather-text";
      el.setAttribute("role", "status");
      el.style.cssText = "position:fixed;top:15%;left:50%;transform:translateX(-50%);z-index:6;background:#302218eb;color:#ffe7b8;padding:8px 14px;border-radius:6px;pointer-events:none;font:14px system-ui";
      document.body.append(el);
    }
    el.textContent = name + (f.kind === "clear" && !events[f.event] ? " hâkim" : " başladı");
    el.hidden = false;
    clearTimeout(weatherTimer);
    weatherTimer = setTimeout(() => { el.hidden = true; }, 3500);
  }
  const wrap = (n, total) => ((n % total) + total) % total;
  const inView = (p, c, r) => p.x >= c.x - r && p.x <= c.x + c.width + r &&
    p.y >= c.y - r && p.y <= c.y + c.height + r;
  function line(ctx, x, y, u, v) {
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
  }
  function create(env, lights = env.map.camps) {
    const { map } = env;
    let seed = map.seed;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const particles = Array.from({ length: 400 }, () => ({
      x: random(), y: random(), size: .4 + .6 * random(), phase: tau * random()
    }));
    const grass = [];
    const field = env.paths && window.KervanciTerrain.fieldFor(map);
    for (let i = 0; field && i < Math.min(1400, map.width * map.height / 2400); i++) {
      const x = random() * map.width, y = random() * map.height;
      if (field.value(field.plants, x, y) > .37 && !window.KervanciTerrain.roadAt(map, x, y) &&
          !window.KervanciTerrain.obstacleAt(map, x, y, 12)) grass.push({ x, y, size: random() });
    }
    function vegetation(ctx, c) {
      const { season } = env.conditions;
      const moisture = env.ecology.forage / 100;
      const lush = season.growth * moisture > .64;
      ctx.fillStyle = lush ? "#faf5b7c4" : "#e7b969a3";
      ctx.strokeStyle = lush ? "#5a783e8c" : "#9160398a";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (const p of grass) {
        if (!inView(p, c, 10) || p.size > moisture * season.growth) continue;
        const { x, y } = p, h = 2 + 8 * p.size;
        line(ctx, x - 2, y, x - 6, y - h * .63);
        line(ctx, x, y, x + 1, y - h);
        line(ctx, x + 1, y, x + 5, y - h * .75);
        if (p.size > .38) ctx.fillRect(x, y - h, 2.5, 2);
      }
      ctx.stroke();
    }
    const byRank = window.KervanciTrails.stages.map(() => []);
    function drawTrails(ctx, camera) {
      for (const cells of byRank) cells.length = 0;
      env.paths.visible(camera, env.minute, (cell, stage, rank) => byRank[rank].push(cell));
      ctx.lineCap = "round";
      // One stroke per rank keeps overlapping cells from leaving dark round seams.
      for (let rank = 1; rank < byRank.length; rank++) {
        const cells = byRank[rank];
        if (!cells.length) continue;
        const stage = window.KervanciTrails.stages[rank];
        ctx.beginPath();
        for (const { x, y, angle } of cells) {
          const dx = Math.cos(angle) * 15, dy = Math.sin(angle) * 15;
          line(ctx, x - dx, y - dy, x + dx, y + dy);
        }
        ctx.lineWidth = stage.width + 6;
        ctx.strokeStyle = "#825b32";
        ctx.globalAlpha = rank === 1 ? .12 : .22;
        ctx.stroke();
        ctx.lineWidth = stage.width;
        ctx.strokeStyle = stage.color;
        ctx.globalAlpha = rank === 1 ? .42 : .8;
        ctx.stroke();
        ctx.globalAlpha = .26;
        for (const cell of cells) trackDetails(ctx, cell, stage);
      }
      ctx.globalAlpha = 1;
    }
    function trackDetails(ctx, { x, y, angle }, stage) {
      const dx = Math.cos(angle), dy = Math.sin(angle);
      ctx.strokeStyle = "#855732";
      ctx.lineWidth = 1.4;
      const w = stage.width * .28;
      ctx.beginPath();
      for (const dir of [-1, 1]) {
        const u = x + dy * w * dir, v = y - dx * w * dir;
        line(ctx, u - dx * 9, v - dy * 9, u + dx * 9, v + dy * 9);
      }
      ctx.stroke();
      for (let i = 1; i <= 13; i++) {
        const v = Math.sin(x * 1.27 + y * 4.73 + i * 13) * stage.width * .49;
        const u = Math.sin(x + y * 3.7 + i * 4.4) * 15;
        ctx.fillStyle = i % 3 ? "#8c633d" : "#fff1b2";
        ctx.fillRect(x + u * dx + v * dy, y + u * dy - v * dx, 1 + i % 4, 1 + i % 2);
      }
    }
    function waters(ctx, c) {
      const t = env.elapsed, flood = env.conditions.event === "flood";
      if (flood && (map.biome === "wadi" || !map.terrain.water.length)) {
        ctx.beginPath();
        for (let x = c.x - 12; x < c.x + c.width + 20; x += 12) ctx.lineTo(x, env.streamY(x));
        ctx.strokeStyle = "#73918878"; ctx.lineWidth = 150; ctx.stroke();
        ctx.strokeStyle = "#607d7988"; ctx.lineWidth = 82; ctx.stroke();
        ctx.setLineDash([22, 18, 4, 36]); ctx.lineDashOffset = -t * 48;
        ctx.strokeStyle = "#ecf0ca77"; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
      }
      for (const pool of map.terrain.water) {
        if (!inView(pool, c, 170)) continue;
        if (flood) {
          const r = pool.radius + 100;
          const g = ctx.createRadialGradient(pool.x, pool.y, pool.radius, pool.x, pool.y, r);
          g.addColorStop(0, "#486e73bc"); g.addColorStop(.75, "#91afa08c"); g.addColorStop(1, "#a7c6a500");
          ctx.fillStyle = g; ctx.fillRect(pool.x - r, pool.y - r, r * 2, r * 2);
          ctx.strokeStyle = "#e9fdedd4"; ctx.lineWidth = 1.5;
          for (let i = 0; i < 3; i++) {
            const p = (i / 3 + t * .22) % 1;
            ctx.globalAlpha = .75 * (1 - p); ctx.beginPath();
            ctx.arc(pool.x, pool.y, pool.radius + p * 90, t * .24 + i, t * .24 + i + 3);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        if (env.ecology.water < 75) {
          ctx.beginPath();
          for (const [x, y] of pool.points) ctx.lineTo(x, y);
          ctx.closePath();
          const f = Math.sqrt(env.ecology.water / 80);
          if (env.ecology.water >= 5) {
            ctx.moveTo(pool.x + f * (pool.points[0][0] - pool.x), pool.y + f * (pool.points[0][1] - pool.y));
            for (const [x, y] of pool.points) ctx.lineTo(pool.x + (x - pool.x) * f, pool.y + (y - pool.y) * f);
            ctx.closePath();
          }
          ctx.fillStyle = env.ecology.water < 5 ? "#a57850" : "#a18057ee";
          ctx.fill("evenodd");
        }
      }
    }
    function ground(ctx, camera) {
      if (window.KervanciGrafik?.current.off) return;
      ctx.save();
      const { season } = env.conditions;
      ctx.fillStyle = season.tint + "15";
      ctx.fillRect(camera.x, camera.y, camera.width, camera.height);
      vegetation(ctx, camera);
      drawTrails(ctx, camera);
      waters(ctx, camera);
      ctx.restore();
    }
    function rain(ctx, c, t) {
      ctx.strokeStyle = "#d8f0ff99"; ctx.lineWidth = 1.2;
      ctx.beginPath();
      const quality = window.KervanciGrafik.current;
      for (let i = 0; i < quality.particles; i++) {
        const p = particles[i];
        const x = c.x + wrap(p.x * c.width - t * 117 * p.size, c.width + 30) - 12;
        const y = c.y + wrap(p.y * c.height + t * 665 * p.size, c.height + 38) - 19;
        line(ctx, x, y, x - p.size * 4, y + p.size * 21);
      }
      ctx.stroke();
      ctx.beginPath(); ctx.lineWidth = .85;
      for (let i = 0; i < quality.rings; i++) {
        const p = particles[i], f = (p.phase + t * 1.7) % 1;
        if (f > .55) continue;
        const x = c.x + p.x * c.width, y = c.y + p.y * c.height;
        ctx.moveTo(x + f * 10, y); ctx.ellipse(x, y, f * 10, f * 4, 0, 0, tau);
      }
      ctx.stroke();
    }
    function wind(ctx, c, t, storm) {
      ctx.lineCap = "round";
      ctx.strokeStyle = storm ? "#ffe6af6e" : "#ffedd876";
      ctx.lineWidth = storm ? 1.7 : 1.1;
      ctx.beginPath();
      const count = Math.min(storm ? 330 : 60, window.KervanciGrafik.current.wind);
      for (let i = 0; i < count; i++) {
        const p = particles[i];
        const x = c.x + wrap(p.x * c.width + t * (storm ? 840 : 100) * p.size, c.width + 50) - 28;
        const y = c.y + p.y * c.height + 14 * Math.sin(p.phase + t * 2);
        line(ctx, x, y, x + (storm ? 34 : 3) * p.size, y - p.size * 3);
      }
      ctx.stroke();
      if (storm) for (let i = 0; i < Math.round(count / 33); i++) {
        const p = particles[i];
        const x = c.x - 430 + wrap(p.x * c.width + 315 * p.size * t, c.width + 860);
        const y = c.y + p.y * c.height;
        ctx.save(); ctx.translate(x, y); ctx.rotate(-.1); ctx.scale(3.2, 1);
        const fog = ctx.createRadialGradient(0, 0, 0, 0, 0, 145);
          fog.addColorStop(0, "#edc18458"); fog.addColorStop(1, "#d8a76900");
        ctx.fillStyle = fog; ctx.fillRect(-145, -145, 290, 290); ctx.restore();
      }
    }
    function swarm(ctx, c, t) {
      if (!inView(env.swath, c, 230)) return;
      for (let i = 0; i < 104; i++) {
        const p = particles[i];
        const x = env.swath.x + (p.x - .5) * 310 + Math.sin(t * 3 + p.phase) * 30;
        const y = env.swath.y + (p.y - .5) * 145 + Math.cos(t * 4 + p.phase) * 17;
        const lift = 3 + Math.sin(t * 33 + p.phase) * 4;
        ctx.fillStyle = "#563c2666"; ctx.fillRect(x, y + 20 * p.size, 6, 2);
        ctx.strokeStyle = "#5a4124"; ctx.lineWidth = 1.5; ctx.beginPath();
        line(ctx, x - 3, y + 1, x + 3, y);
        line(ctx, x, y, x - 5, y - lift);
        line(ctx, x, y, x + 3, y - lift);
        ctx.stroke();
      }
    }
    function rocks(ctx, t) {
      for (const r of env.hazards) {
        const remaining = r.at - t;
        if (remaining > 0) {
          ctx.beginPath(); ctx.ellipse(r.x, r.y, 43, 37, 0, 0, tau);
          ctx.fillStyle = "#ff5e143d"; ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = "#ff9c35"; ctx.stroke();
          ctx.beginPath(); ctx.arc(r.x, r.y, 42, -Math.PI / 2, -Math.PI / 2 + tau * (1 - remaining / 2));
          ctx.strokeStyle = "#fff1aa"; ctx.stroke();
        }
        const f = clamp01(1 - remaining / .85);
        const x = r.ledge.x + (r.x - r.ledge.x) * f;
        const y = r.ledge.y + (r.y - r.ledge.y) * f - (1 - f) * 38 - 220 * f * (1 - f);
        ctx.save(); ctx.translate(x, y); ctx.rotate(6 * f);
        ctx.globalAlpha = Math.min(1, 1.4 + remaining);
        ctx.fillStyle = "#634737"; ctx.beginPath();
        ctx.moveTo(-13, 4); ctx.lineTo(-6, -15); ctx.lineTo(11, -9); ctx.lineTo(14, 5); ctx.lineTo(1, 13); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#c3a07e"; ctx.beginPath();
        ctx.moveTo(-13, 4); ctx.lineTo(-6, -15); ctx.lineTo(11, -9); ctx.lineTo(-1, 1); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
    const clamp01 = n => Math.min(1, Math.max(0, n));
    // Soft gradients need far fewer pixels than silhouettes and labels.
    let sky, skyKey;
    function paintSky(ctx, c, player, f, t, night, quality) {
      const coat = color => { ctx.fillStyle = color; ctx.fillRect(c.x, c.y, c.width, c.height); };
      ctx.save();
      const golden = 4 * night * (1 - night);
      if (golden > 0) {
        const east = (env.minute % 1440) < 720;
        const glow = ctx.createLinearGradient(c.x, c.y, c.x + c.width, c.y);
        glow.addColorStop(east ? 1 : 0, "#ff994a94"); glow.addColorStop(east ? 0 : 1, "#963f7d45");
        ctx.globalAlpha = golden; coat(glow); ctx.globalAlpha = 1;
      }
      if (f.kind === "rain") coat("#29496159");
      if (f.kind === "sand") coat("#d18b3b30");
      if (f.kind === "drought") coat("#aa692d35");
      if (f.kind === "heat") {
        const sun = ctx.createLinearGradient(c.x, c.y, c.x, c.y + c.height);
        sun.addColorStop(0, "#fff4a270"); sun.addColorStop(1, "#ff9e1926"); coat(sun);
      }
      const radius = Math.max(190, Math.min(610, c.height * .74) * f.sight);
      if (night > 0) {
        const shade = ctx.createRadialGradient(player.x, player.y, 8, player.x, player.y, radius);
        shade.addColorStop(0, "#ffca7930"); shade.addColorStop(.18, "#442d4a48");
        shade.addColorStop(.42, "#17265094"); shade.addColorStop(1, "#060e2cd6");
        ctx.globalAlpha = night; coat(shade);
        let remaining = quality.lights;
        for (const fire of lights) {
          if (!remaining) break;
          if (!inView(fire, c, 120)) continue;
          remaining--;
          const light = ctx.createRadialGradient(fire.x, fire.y, 0, fire.x, fire.y, 94 + 4 * Math.sin(t * 7));
          light.addColorStop(0, "#ffab5299"); light.addColorStop(1, "#ff873600");
          ctx.fillStyle = light; ctx.fillRect(fire.x - 100, fire.y - 100, 200, 200);
        }
        ctx.globalAlpha = 1;
      }
      if (f.kind === "sand" || f.kind === "rain") {
        const fog = ctx.createRadialGradient(player.x, player.y, radius * .38, player.x, player.y, radius * 1.56);
        fog.addColorStop(0, "#e9d6b200");
        fog.addColorStop(1, f.kind === "sand" ? "#d9a35acb" : "#98a9b03f"); coat(fog);
      }
      ctx.restore();
    }

    function air(ctx, c, player) {
      const f = env.conditions, quality = window.KervanciGrafik.current;
      if (quality.off) {
        weatherNotice(f);
        return;
      }
      if (lastWeather) {
        lastWeather = "";
        const notice = document.getElementById("weather-text");
        if (notice) notice.hidden = true;
      }
      const t = env.elapsed, night = 1 - env.daylight;
      ctx.save();
      if (quality.simple) {
        if (night > 0 || f.kind !== "clear") {
          ctx.globalAlpha = Math.min(.58, night * .44 + (f.kind === "clear" ? 0 : .14));
          ctx.fillStyle = night > .35 ? "#060e2c" : f.kind === "rain" ? "#294961" : "#d18b3b";
          ctx.fillRect(c.x, c.y, c.width, c.height);
          ctx.globalAlpha = 1;
        }
      } else if (night > 0 || f.kind !== "clear") {
        const flicker = night && quality.lights && lights.length ? Math.floor(t * 10) : 0;
        const key = [c.width, c.height, Math.round(c.x), Math.round(c.y), Math.round(player.x),
          Math.round(player.y), f.kind, env.minute < 720, Math.round(night * 255), quality.lights, flicker].join("/");
        if (key !== skyKey) {
          sky ??= document.createElement("canvas");
          const ratio = Math.min(.25, 512 / c.width, 320 / c.height);
          const w = Math.ceil(c.width * ratio), h = Math.ceil(c.height * ratio);
          if (sky.width !== w) sky.width = w;
          if (sky.height !== h) sky.height = h;
          const layer = sky.getContext("2d");
          layer.resetTransform();
          layer.clearRect(0, 0, w, h);
          layer.scale(w / c.width, h / c.height);
          layer.translate(-c.x, -c.y);
          paintSky(layer, c, player, f, t, night, quality);
          skyKey = key;
        }
        ctx.drawImage(sky, c.x, c.y, c.width, c.height);
      }
      if (f.kind === "rain") rain(ctx, c, t);
      if (f.kind === "sand" || f.kind === "heat" || f.kind === "drought") wind(ctx, c, t, f.kind === "sand");
      if (f.event === "swarm") swarm(ctx, c, t);
      if (f.event === "rocks") rocks(ctx, t);
      ctx.restore();
    }
    return { ground, air };
  }
  return { create };
})();
