"use strict";

window.KervanciEnvironment = (() => {
  const terrain = window.KervanciTerrain;
  const clamp = (n, low = 0, high = 1) => Math.min(high, Math.max(low, n));
  const seasonLength = 7 * 1440;
  const seasons = [
    { name: "İlkbahar", growth: 1.22, heat: -3, rain: 1.25, tint: "#75a84c" },
    { name: "Yaz", growth: .78, heat: 10, rain: .28, tint: "#e8b650" },
    { name: "Sonbahar", growth: .97, heat: -1, rain: .92, tint: "#c0803e" },
    { name: "Kış", growth: 1.07, heat: -10, rain: 1.6, tint: "#8db8bd" }
  ];
  const weather = {
    clear: { name: "Açık", speed: 1, sight: 1, thirst: 1, growth: 1, water: .1 },
    sand: { name: "Kum fırtınası", speed: .72, sight: .48, thirst: 1.55, growth: .8, water: -1.3 },
    heat: { name: "Aşırı sıcak", speed: .89, sight: .92, thirst: 2.15, growth: .73, water: -2.6 },
    rain: { name: "Yağmur", speed: .94, sight: .81, thirst: .72, growth: 1.4, water: 7 },
    drought: { name: "Kuraklık", speed: .96, sight: .96, thirst: 1.7, growth: .52, water: -4.5 }
  };
  const events = {
    none: { name: "Sakin", tip: "Suya yaklaşınca E ile su içebilir ve kervanını sulayabilirsin." },
    flood: { name: "Ani sel", tip: "Su kenarındaki taşkınlar ve dere yatağı hareketi yavaşlatır." },
    rocks: { name: "Kaya düşmesi", tip: "Uçurum yakınındaki turuncu halkadan çık. Darbe enerji kaybettirir." },
    swarm: { name: "Çekirge sürüsü", tip: "Sürü otları ve meyve çalılarını tüketir. Çalılar zamanla yenilenir." },
    migration: { name: "Hayvan göçü", tip: "Otçul sürüler su ve ot bulabilecekleri yeni otlaklara yönelir." }
  };
  function roll(seed, slot, stream) {
    let n = seed ^ Math.imul(slot + 1, 1664525) ^ Math.imul(stream, 1013904223);
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  const absolute = state => (state.day - 1) * 1440 + state.minute;
  const seasonAt = minute => Math.floor(minute / seasonLength) % seasons.length;
  function daylight(minute) {
    const m = minute % 1440;
    const t = clamp(Math.min((m - 290) / 135, (1180 - m) / 135));
    return t * t * (3 - 2 * t);
  }
  // One forecast per game hour. Re-entering a region cannot reroll that hour.
  function forecast(map, minute, prefs = {}) {
    const hour = Math.floor(minute / 60);
    const season = seasons[prefs.season] || seasons[seasonAt(minute)];
    const heat = clamp((map.climate.heat + season.heat) / 100);
    const wet = map.climate.moisture / 100;
    const relief = map.density.relief / 100;
    const rollAt = stream => roll(map.seed, hour, stream);
    const noon = hour % 24 >= 10 && hour % 24 < 17;
    let kind = "clear", event = "none";
    if (rollAt(1) < (.025 + .3 * wet) * season.rain) kind = "rain";
    else if (noon && rollAt(2) < heat ** 2 * .53) kind = "heat";
    else if (rollAt(3) < (1 - wet) ** 2 * .32) kind = "sand";
    else if (roll(map.seed, Math.floor(hour / 8), 4) < heat * (1 - wet) * .31) kind = "drought";
    if (Object.hasOwn(weather, prefs.weather)) kind = prefs.weather;
    if (kind === "rain" && (map.terrain.water.length || map.biome === "wadi") &&
        rollAt(5) < (map.biome === "wadi" ? .75 : .24)) event = "flood";
    else if (map.terrain.relief.length && rollAt(6) < .22 * relief ** 2) event = "rocks";
    else if (kind !== "sand" && rollAt(7) < .1 * map.density.shrubs / 100) event = "swarm";
    else if ((kind === "drought" || [5, 16].includes(hour % 24)) && rollAt(8) < .42) event = "migration";
    if (Object.hasOwn(events, prefs.event)) event = prefs.event;
    return { kind, event, season, ...weather[kind] };
  }

  // Share the approach road's hourly sky without running wild events inside the walls.
  function townSky(settings, state) {
    const map = { ...settings, climate: window.KervanciRegionConfig.biomes[settings.biome].climate,
      terrain: { water: [], relief: [] } };
    let hour, sky;
    return {
      map,
      get minute() { return absolute(state); },
      get daylight() { return daylight(this.minute); },
      get elapsed() { return performance.now() / 1000; },
      get conditions() {
        const current = Math.floor(this.minute / 60);
        if (current !== hour) {
          hour = current;
          sky = forecast(map, this.minute, { event: "none" });
        }
        return sky;
      }
    };
  }

  function create(map, state, prefs = {}, saved = {}) {
    let minute = absolute(state);
    const paths = window.KervanciTrails.create(map, Array.isArray(saved.paths) ? saved.paths : []);
    const source = { id: "well", name: "Doğal su kaynağı" };
    const empty = { id: "dry", name: "Kaynak kurudu" };
    const ecology = {
      water: Number.isFinite(saved.water) ? clamp(saved.water, 0, 100) : 85,
      forage: Number.isFinite(saved.forage) ? clamp(saved.forage, 0, 100) : 78,
      pressure: Number.isFinite(saved.pressure) ? clamp(saved.pressure, 0, 100) : 0
    };
    const springs = map.terrain.water;
    const swath = { x: 0, y: 0 };
    const hazards = [];
    let conditions, elapsed = 0, last = Number.isFinite(saved.minute) ? Math.min(minute, saved.minute) : minute;
    let rockAt = 0, swarmAt = 0, staggerUntil = 0, lastEvent = "", controlsChanged = true;
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    function evolve(hours, f) {
      const supply = clamp((map.climate.moisture - 42) / 38, -.6, 1);
      const water = f.water + supply + (f.event === "flood" ? 6 : 0);
      ecology.water = clamp(ecology.water + water * hours, 0, 100);
      const growth = f.growth * f.season.growth * (.48 + ecology.water / 150);
      const grazing = f.event === "swarm" ? 13 : .72;
      ecology.forage = clamp(ecology.forage + hours * (growth * 1.5 - grazing), 0, 100);
      ecology.pressure = Math.max(0, ecology.pressure - 2.4 * hours);
    }
    function refresh() {
      const target = absolute(state);
      // Passive maps catch up only on entry. Older events beyond a full year are immaterial.
      last = Math.max(last, target - 4 * seasonLength);
      while (last < target) {
        const end = Math.min(target, (Math.floor(last / 60) + 1) * 60);
        evolve((end - last) / 60, forecast(map, last, controlsChanged ? {} : prefs));
        last = end;
      }
      minute = target;
      conditions = forecast(map, minute, prefs);
      if (conditions.event !== lastEvent) {
        hazards.length = 0;
        rockAt = elapsed + 1.2;
        swarmAt = elapsed;
        lastEvent = conditions.event;
      }
      controlsChanged = false;
    }
    function configure() {
      paths.configure(prefs.trails !== false, prefs.weight);
      refresh();
    }
    configure();

    function floodDepth(x, y) {
      if (conditions.event !== "flood") return 0;
      let depth = 0;
      for (const pool of springs) {
        depth = Math.max(depth, clamp(1 - (Math.hypot(x - pool.x, y - pool.y) - pool.radius) / 100));
      }
      if (map.biome === "wadi" || !springs.length) {
        depth = Math.max(depth, clamp(1 - Math.abs(y - streamY(x)) / 78));
      }
      return depth;
    }
    const streamY = x => map.height * .55 + Math.sin(x / 180 + map.seed) * 105;
    function surface(x, y, mount) {
      const s = terrain.at(map, x, y, mount);
      const track = s.road ? { count: 0, rank: 0 } : paths.at(x, y, minute);
      s.passes = track.count;
      if (!s.speed) return s;
      if (!s.road && track.rank) {
        const trail = track.stage;
        s.name = trail.name;
        s.speed = Math.max(s.speed, trail.speed);
        s.energy = Math.min(s.energy, trail.energy);
        s.track = track.rank;
      }
      // Mounted travel uses the species terrain table. Keep weather, hazards and thirst separate.
      if (mount) s.speed = 1;
      const flood = floodDepth(x, y);
      if (flood > .1) s.name = "Taşkın · " + s.name;
      s.speed *= conditions.speed * (1 - flood * .53) * (elapsed < staggerUntil ? .68 : 1);
      s.energy *= (1 + flood * .5) * (conditions.kind === "heat" ? 1.22 : 1);
      if (state.stats.thirst.current <= 0) s.speed *= .8;
      return s;
    }
    function nearWater(x, y) {
      if (!springs.some(pool => terrain.intersects(pool, x, y, 48))) return null;
      return ecology.water >= 5 ? source : empty;
    }
    function drink() {
      if (ecology.water < 5) return false;
      ecology.water = Math.max(0, ecology.water - 5);
      return true;
    }
    function regrowth(kind) {
      if (kind !== "wood" && kind !== "food") return 1;
      const fertility = .55 + ecology.forage / 180;
      return clamp(1 / (conditions.growth * conditions.season.growth * fertility), .55, 3.5);
    }
    function recovery(animal, hunted) {
      if (hunted) ecology.pressure = Math.min(100, ecology.pressure + 8);
      const scarcity = animal.group === "herbivores" ? (100 - ecology.forage) / 120 : 0;
      return 1 + scarcity + ecology.pressure / 42 + (100 - ecology.water) / 190;
    }
    function migrate(animal) {
      if (animal.group !== "herbivores" || (conditions.event !== "migration" &&
          ecology.forage > 24 && ecology.water > 18)) return null;
      const day = Math.floor(minute / 1440);
      const pool = springs.length && ecology.water > 5 && springs[(map.seed + day) % springs.length];
      if (pool) return pool;
      return { x: map.width * (.2 + .6 * roll(map.seed, day, 50)),
        y: map.height * (.2 + .6 * roll(map.seed, day, 51)) };
    }
    function advance(dt, player, nodes, warn) {
      if (absolute(state) !== minute) refresh();
      if (!(dt > 0)) return;
      elapsed += dt;
      const { event } = conditions;
      if (event === "rocks") {
        if (elapsed >= rockAt) {
          rockAt = elapsed + 1;
          const ledge = map.terrain.relief.find(r => distance(r, player) <= r.radius + 155);
          if (ledge) {
            hazards.push({ x: player.x, y: player.y, ledge, at: elapsed + 2, hit: false });
            rockAt = elapsed + 7;
            warn("Kaya düşüyor! Turuncu halkanın dışına çık.");
          }
        }
        for (const rock of hazards) {
          if (rock.hit || elapsed < rock.at) continue;
          rock.hit = true;
          if (distance(player, rock) <= 43) {
            const energy = state.stats.energy;
            energy.current = Math.max(0, energy.current - 4);
            staggerUntil = elapsed + 2;
            warn("Kaya çarptı · −4 enerji");
          }
        }
        while (hazards.length && elapsed > hazards[0].at + 1.4) hazards.shift();
      }
      if (event === "swarm") {
        swath.x = (elapsed * 58 + map.width / 2) % (map.width + 300) - 150;
        swath.y = map.height * .5 + Math.sin(elapsed / 5) * map.height * .29;
        if (elapsed >= swarmAt) {
          swarmAt = elapsed + 1;
          for (const n of nodes) {
            if (n.kind !== "food" || !n.hp || distance(n, swath) > 148) continue;
            n.hp = 0;
            n.respawnAt = Date.now() + 90000 * regrowth("food");
            ecology.forage = Math.max(0, ecology.forage - 3);
          }
        }
      }
    }
    function walk(player, distance) {
      if (!distance) return;
      paths.step(player.x, player.y, minute);
      const thirst = state.stats.thirst;
      thirst.current = Math.max(0, thirst.current - distance * .0018 * conditions.thirst);
    }
    return { map, paths, ecology, configure, refresh, advance, walk, surface, nearWater, drink,
      regrowth, recovery, migrate, hazards, swath, streamY, floodDepth,
      get minute() { return minute; }, get elapsed() { return elapsed; },
      get conditions() { return conditions; }, get daylight() { return daylight(minute); },
      get sight() { return conditions.sight * (.7 + .3 * daylight(minute)); },
      snapshot: () => ({ ...ecology, minute, paths: paths.snapshot(minute) }) };
  }
  return { create, townSky, forecast, daylight, weather, events, seasons, seasonAt, seasonLength };
})();
