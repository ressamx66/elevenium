"use strict";

window.KervanciHerds = (() => {
  const { species } = window.KervanciFauna;
  const terrain = window.KervanciTerrain;
  const labels = {
    idle: "Bekliyor", roam: "Dolaşıyor", graze: "Otlanıyor", drink: "Su arıyor",
    rest: "Dinleniyor", flee: "Kaçıyor", chase: "Takipte", attack: "Saldırıyor",
    return: "Sürüye dönüyor", migrate: "Göç ediyor", flight: "Uçuyor", down: "Yerde"
  };
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const point = (p, heading, d) => ({ x: p.x + Math.cos(heading) * d, y: p.y + Math.sin(heading) * d });
  const running = new Set(["flee", "chase", "return", "flight"]);

  // The immutable spawn plan is separate from health, AI timers and inventory.
  function create(map, { blocked, damagePlayer, collect, environment, inView, awake, attackDamage = amount => amount }) {
    let time = 0, safeUntil = 3;
    const herds = new Map(), animals = [];
    // Long routes share this stable list with targeting and rendering.
    const nearby = awake ? [] : animals;
    for (const spawn of map.population) {
      if (spawn.group === "bandits") continue;
      const def = species[spawn.type], levels = spawn.tier - def.tier;
      const power = (def.aggression && window.KervanciRegionConfig?.risk?.[map.security]?.power) || 1;
      const maxHp = Math.max(1, Math.round((def.hp + Math.floor(levels * (def.aggression ? .9 : .4))) * power));
      let seed = (map.seed ^ Math.imul(animals.length + 1, 2654435761)) >>> 0;
      const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      const a = { ...spawn, home: { x: spawn.x, y: spawn.y }, def, random, maxHp,
        radius: def.radius, sight: def.sight + (def.aggression ? levels * 11 : 0),
        speed: def.speed * (.97 + .06 * random()), damage: def.damage ? Math.max(1, Math.round((def.damage + Math.floor(levels * .65)) * power)) : 0,
        row: Math.floor(random() * 8), phase: random() * 8, side: random() < .5 ? -1 : 1,
        bodyHeight: ({ stork: 224, crow: 224, hawk: 224, lark: 176, oriole: 150, kingfisher: 150, partridge: 84, quail: 0, scorpion: 4, snake: 5, rabbit: 9, deer: 22, gazelle: 24, ibex: 19, lion: 23,
          leopard: 18, wolf: 16, hyena: 16, fox: 13, vulture: 13 })[spawn.type] };
      if (a.type === "hawk") Object.assign(a, { flightFrame: 0, flightElapsed: 0, flightEndAt: null, flightFlip: false });
      if (a.type === "partridge") Object.assign(a, { flightFrame: 0, flightElapsed: 0, nextFlightAt: 2 + a.random() * 2 });
      if (a.type === "lark") Object.assign(a, { flightFrame: 0, flightElapsed: 0 });
      if (a.type === "oriole" || a.type === "kingfisher") Object.assign(a, { flightFrame: 0, flightElapsed: 0 });
      let herd = herds.get(a.herd);
      if (!herd) {
        herd = { members: [], alarmUntil: 0, huntUntil: 0, satiatedUntil: 0 };
        herds.set(a.herd, herd);
      }
      herd.members.push(a);
      animals.push(a);
      revive(a);
    }
    function revive(a) {
      Object.assign(a, a.home, { hp: a.maxHp, attachedArrows: [], state: "idle", pose: "idle",
        deadAt: null, deadTime: null, hidden: false, drops: null, target: null, goal: null,
        hitAt: -Infinity, attackAt: -Infinity, attackReady: time, alertUntil: 0, avoidUntil: 0,
        nextDecision: time + a.random() * .18, until: time + .4 + 1.8 * a.random(),
        thirstyAt: time + 12 + a.random() * 34, stuck: 0, moving: false, accumulated: 0 });
      if (a.type === "hawk") Object.assign(a, { flightFrame: 0, flightElapsed: 0, flightEndAt: null });
      if (a.type === "partridge") Object.assign(a, { flightFrame: 0, flightElapsed: 0, nextFlightAt: time + 2 + a.random() * 2 });
      if (a.type === "lark") Object.assign(a, { flightFrame: 0, flightElapsed: 0 });
      if (a.type === "oriole" || a.type === "kingfisher") Object.assign(a, { flightFrame: 0, flightElapsed: 0 });
    }
    function transition(a, state, duration = 0, goal = null) {
      a.state = state;
      a.until = time + duration;
      a.goal = goal;
      if (state !== "chase" && state !== "attack") a.target = null;
    }
    function hit(a, amount, weapon, now, hunter = null) {
      if (!a.hp || !(amount > 0)) return false;
      a.hp = Math.max(0, a.hp - amount);
      a.hitAt = now;
      const herd = herds.get(a.herd);
      if (a.def.flees) {
        herd.alarmUntil = time + 3;
        herd.danger = hunter;
      } else if (!hunter) {
        a.alertUntil = time + 5;
        herd.target = null;
        herd.huntUntil = time + 3;
      }
      a.nextDecision = time;
      if (!a.hp) {
        a.deadAirborne = a.state === "flight";
        transition(a, "down");
        a.deadAt = now;
        a.deadTime = time;
        a.weapon = weapon;
        a.pose = "fall";
        a.moving = false;
        a.recoverySeconds = a.def.respawn * (environment?.recovery(a, !hunter) ?? 1);
        a.respawnAt = time + a.recoverySeconds;
        if (hunter) {
          const pack = herds.get(hunter.herd);
          pack.satiatedUntil = time + 25;
          pack.huntUntil = 0;
        } else a.drops = { ...a.def.loot };
      }
      return true;
    }
    function free(a, p, checkAnimals = true) {
      const r = a.radius;
      if (p.x < r || p.y < r || p.x > map.width - r || p.y > map.height - r ||
          terrain.obstacleAt(map, p.x, p.y, r) || blocked(p.x, p.y, r)) return false;
      if (!checkAnimals) return true;
      // A respawn site can be outside the simulation window.
      for (const b of a.hp ? nearby : animals) {
        if (a === b || !b.hp || Math.abs(b.x - p.x) > r + b.radius) continue;
        if (distance(b, p) < r + b.radius && distance(b, p) <= distance(b, a)) return false;
      }
      return true;
    }
    function clearStrike(a, target) {
      const d = distance(a, target);
      for (let i = 5; i < d; i += 5) {
        if (!free({ radius: 3 }, point(a, angle(a, target), i), false)) return false;
      }
      return true;
    }
    function face(a, heading) {
      const delta = heading - (a.row - 2) * Math.PI / 4;
      if (Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) > .52) {
        a.row = (Math.round(heading * 4 / Math.PI) + 10) % 8;
      }
    }
    function walk(a, dt) {
      const clearance = a.goal.radius ? a.radius + a.goal.radius + 1 : 0;
      const d = distance(a, a.goal) - clearance;
      if (d < (clearance ? .01 : 5)) return;
      const speed = a.speed * (a.state === "attack" ? 1.23 : running.has(a.state) ? 1 : .29);
      let remaining = Math.min(d, dt * speed);
      const desired = angle(a, a.goal);
      const dirs = time < a.avoidUntil ? [a.detour, 0, .65, -.65, 1.2, -1.2, 1.7, -1.7] :
        [0, .55, -.55, 1.05, -1.05, 1.52, -1.52, 1.95, -1.95];
      while (remaining > .001) {
        const step = Math.min(5, remaining);
        let advanced = false;
        for (const offset of dirs) {
          const heading = desired + offset * a.side;
          const dest = point(a, heading, step);
          if (!free(a, dest)) continue;
          if (offset && time >= a.avoidUntil) {
            a.detour = offset;
            a.avoidUntil = time + .25;
          }
          a.x = dest.x;
          a.y = dest.y;
          a.moving = true;
          face(a, heading);
          a.phase = (a.phase + step / (running.has(a.state) ? 13 : 5)) % 16;
          if (a.type === "hawk" && Math.abs(Math.cos(heading)) > .25) a.flightFlip = Math.cos(heading) > 0;
          advanced = true;
          break;
        }
        if (!advanced) break;
        remaining -= step;
      }
    }
    function advanceHawkFlight(a, dt) {
      if (a.type !== "hawk" || !a.hp) return;
      if (a.flightFrame >= 63) {
        const offscreen = inView ? !inView(a) : false;
        // Let the final glide pose linger, then loop even when the hawk stays
        // in view. Otherwise a bird that never leaves the camera freezes here.
        const heldFor = time - (a.flightEndAt ?? time);
        if ((offscreen && heldFor >= 1.2) || (!offscreen && heldFor >= .8)) {
          a.flightFrame = 0;
          a.flightElapsed = 0;
          a.flightEndAt = null;
        }
        return;
      }
      a.flightElapsed += dt * 1000;
      while (a.flightFrame < 63) {
        // The source sequence alternates 60/70 ms. Hold only the two
        // inspected full-span glide poses, keeping every other frame moving.
        const baseDuration = a.flightFrame % 2 === 0 ? 60 : 70;
        const frameDuration = baseDuration * ([30, 31].includes(a.flightFrame) ? 5 : 1);
        if (a.flightElapsed < frameDuration) break;
        a.flightElapsed -= frameDuration;
        a.flightFrame++;
        if (a.flightFrame === 63) a.flightEndAt = time;
      }
    }
    function advanceLarkFlight(a, dt) {
      if (a.type !== "lark" || !a.hp) return;
      a.flightElapsed += dt * 1000;
      const frameDuration = 60;
      while (a.flightElapsed >= frameDuration) {
        a.flightElapsed -= frameDuration;
        a.flightFrame = (a.flightFrame + 1) % 10;
      }
    }
    function advanceSmallBirdFlight(a, dt) {
      if ((a.type !== "oriole" && a.type !== "kingfisher") || !a.hp) return;
      a.flightElapsed += dt * 1000;
      while (a.flightElapsed >= 40) {
        a.flightElapsed -= 40;
        a.flightFrame = (a.flightFrame + 1) % 16;
      }
    }
    function advancePartridgeFlight(a, dt) {
      if (a.type !== "partridge" || !a.hp || a.state !== "flight") return;
      a.flightElapsed += dt * 1000;
      while (a.flightElapsed >= 40) {
        a.flightElapsed -= 40;
        a.flightFrame = (a.flightFrame + 1) % 16;
      }
    }

    function findShore(a) {
      if (environment && environment.ecology.water < 5) return null;
      const pools = [...map.terrain.water].sort((p, q) => distance(a, p) - distance(a, q));
      for (const pool of pools) {
        const base = angle(pool, a);
        for (const offset of [0, .6, -.6, 1.3, -1.3, 2, -2, Math.PI]) {
          const dest = point(pool, base + offset, pool.radius + a.radius + 4);
          if (free(a, dest, false)) return dest;
        }
      }
      return null;
    }
    function roam(a) {
      for (let i = 0; i < 10; i++) {
        const dest = point(a.home, a.random() * Math.PI * 2, 55 + a.random() * 156);
        if (free(a, dest, false)) return transition(a, "roam", 4 + a.random() * 3, dest);
      }
      transition(a, "idle", .6);
    }
    function nearest(a, radius, accept) {
      let best = null;
      for (const b of nearby) {
        if (!b.hp || b === a || Math.abs(a.x - b.x) > radius || !accept(b)) continue;
        const d = distance(a, b);
        if (d < radius) { radius = d; best = b; }
      }
      return best;
    }

    function think(a, player, night, now) {
      const def = a.def, herd = herds.get(a.herd);
      const active = def.activity === "both" || def.activity === (night ? "night" : "day");
      const sight = a.sight * (active ? 1 : .62) * (environment?.conditions.sight ?? 1);
      const playerDistance = distance(a, player);
      if (def.flees) {
        const danger = playerDistance < sight ? player : nearest(a, sight, b =>
          b.def.aggression && (!b.def.prey || b.def.prey.includes(a.type)));
        if (danger) {
          herd.danger = danger;
          herd.alarmUntil = time + 1.9;
        }
        if (herd.alarmUntil > time) {
          const source = herd.danger || player;
          const away = angle(source, a);
          for (const turn of [0, .65, -.65, 1.3, -1.3, 1.7, -1.7]) {
            const goal = point(a, away + turn * a.side, 60);
            if (free(a, goal, false)) return transition(a, "flee", .5, goal);
          }
          return transition(a, "idle", .25);
        }
      }

      if (a.state === "attack" && time < a.until) return;
      if (a.state === "attack") transition(a, "idle");
      const inRange = distance(a, a.home) < 490 + sight;
      let target = null;
      if (inRange && !def.flees && time > safeUntil &&
          (playerDistance < sight * def.aggression || time < a.alertUntil)) {
        target = player;
      } else if (inRange && herd.huntUntil > time && !def.flees) {
        const candidate = herd.target || player;
        if ((candidate === player ? time > safeUntil : candidate.hp > 0) &&
            distance(a, candidate) < sight * 1.5) target = candidate;
      }
      if (!target && active && inRange && a.damage && herd.satiatedUntil <= time) {
        target = nearest(a, sight * 1.3, b => b.group === "herbivores" && (!def.prey || def.prey.includes(b.type)));
      }
      if (target) {
        if (target !== herd.target || time >= herd.huntUntil) {
          herd.target = target === player ? null : target;
          herd.huntUntil = time + 2.8;
        }
        a.target = target;
        if (distance(a, target) <= a.radius + target.radius + 17 && clearStrike(a, target)) {
          face(a, angle(a, target));
          if (time >= a.attackReady) {
            // Continue the final pounce on fleeing prey until contact. Attacks
            // against the player retain the original, dodgeable wind-up.
            transition(a, "attack", .67, target === player ? null : target);
            a.attackAt = now;
            a.strike = time + .31;
            a.attackReady = time + 1.5 + .4 * a.random();
          } else transition(a, "chase", .2);
        } else transition(a, "chase", .3, target);
        return;
      }

      if (a.state === "drink" && a.goal && time < a.until) {
        if (distance(a, a.goal) < 10) {
          if (environment) environment.ecology.water = Math.max(0, environment.ecology.water - .08);
          transition(a, "rest", 2);
        }
        return;
      }
      if (time >= a.thirstyAt && active) {
        a.thirstyAt = time + (50 + 30 * a.random()) / (environment?.conditions.thirst ?? 1);
        const shore = findShore(a);
        if (shore) return transition(a, "drink", 24, shore);
      }
      const leader = herd.members.find(b => b.hp);
      const following = leader && leader !== a;
      const destination = environment?.migrate(a);
      if (destination) {
        const goal = following ? leader : destination;
        const stop = following ? 68 : (destination.radius || 0) + 55;
        if (distance(a, goal) > stop) return transition(a, "migrate", 1, goal);
        if (a.state !== "graze" || time >= a.until) transition(a, "graze", 2);
        return;
      }
      if (following && (distance(a, leader) > 155 || (a.state === "return" && distance(a, leader) > 85))) {
        return transition(a, "return", 1, leader);
      }
      if (!following && distance(a, a.home) > 260) return transition(a, "return", 1, a.home);
      // Hawks stay in the air and patrol between nearby waypoints, including
      // during their rest/activity windows, instead of hovering in place.
      if (a.type === "hawk") {
        if (a.state === "roam" && a.goal && distance(a, a.goal) > 7 && time < a.until) return;
        roam(a);
        return;
      }
      // Storks are airborne while resting too. Keep them circling between
      // nearby waypoints instead of visually hovering until the player nears.
      if (a.type === "stork" || a.type === "crow" || a.type === "lark" ||
          a.type === "oriole" || a.type === "kingfisher") {
        if (a.state === "roam" && a.goal && distance(a, a.goal) > 7 && time < a.until) return;
        roam(a);
        return;
      }
      if (!active && a.state !== "return") return transition(a, "rest", 1);
      if (a.type === "partridge") {
        if (a.state === "flight") {
          if (a.goal && distance(a, a.goal) > 8 && time < a.until) return;
          a.nextFlightAt = time + 3 + a.random() * 3;
          return transition(a, "idle", .55);
        }
        if (a.state === "roam" && a.goal && distance(a, a.goal) > 7 && time < a.until) return;
        if (a.state === "idle" && time < a.until) return;
        if (time >= a.nextFlightAt && a.random() < .45) {
          for (let attempt = 0; attempt < 8; attempt++) {
            const goal = point(a, a.random() * Math.PI * 2, 82 + a.random() * 62);
            if (!free(a, goal, false)) continue;
            a.flightFrame = 0;
            a.flightElapsed = 0;
            return transition(a, "flight", Math.max(.9, distance(a, goal) / a.speed * 1.4), goal);
          }
        }
        return roam(a);
      }
      if (following && leader.moving && distance(a, leader) > 72) {
        const offset = angle(leader.home, a.home);
        return transition(a, "roam", .65, point(leader, offset, 53));
      }
      if (time < a.until && (!a.goal || distance(a, a.goal) > 7)) return;
      if (a.state === "roam" || a.state === "return") {
        const grazing = a.group === "herbivores" && a.random() < .84;
        if (environment && grazing) environment.ecology.forage = Math.max(0, environment.ecology.forage - .015);
        transition(a, grazing ? "graze" : "idle", 1 + a.random() * 3.5);
      } else if (a.random() < .12) transition(a, "rest", 2 + a.random() * 3);
      else roam(a);
    }

    function tryRevive(a, player) {
      if (time >= a.respawnAt && distance(a.home, player) > 210 && free(a, a.home)) revive(a);
    }
    function update(dt, now, player, minute) {
      if (!(dt > 0)) return;
      time += dt;
      const night = minute < 360 || minute >= 1080;
      if (awake) {
        nearby.length = 0;
        for (const a of animals) {
          if (awake(a)) nearby.push(a);
          else if (!a.hp) tryRevive(a, player);
        }
      }
      for (const a of nearby) {
        advanceHawkFlight(a, dt);
        advanceLarkFlight(a, dt);
        advanceSmallBirdFlight(a, dt);
        advancePartridgeFlight(a, dt);
        const d = distance(a, player);
        if (!a.hp) {
          const age = time - a.deadTime;
          if (age >= 1.5 && d <= 68 && a.drops && time >= a.nextDecision) {
            a.nextDecision = time + .8;
            for (const [kind, count] of Object.entries(a.drops)) {
              const taken = collect(kind, count, a);
              if (taken >= count) delete a.drops[kind];
              else a.drops[kind] -= taken;
            }
            if (!Object.keys(a.drops).length) a.drops = null;
          }
          a.hidden = !a.drops && age > 12;
          tryRevive(a, player);
          continue;
        }
        a.accumulated += dt;
        const far = d > 620 && !running.has(a.state) && a.state !== "attack" &&
          (inView ? !inView(a) : d > 1050);
        if (far && a.accumulated < .3) continue;
        const elapsed = a.accumulated;
        a.accumulated = 0;
        if (a.state === "attack" && a.strike && time >= a.strike) {
          a.strike = 0;
          a.goal = null;
          const b = a.target;
          if (b && distance(a, b) <= a.radius + b.radius + 25 && clearStrike(a, b)) {
            if (b === player && time > safeUntil) damagePlayer(a.damage, a, now);
            else if (b !== player) hit(b, attackDamage(a.damage, a), "bite", now, a);
          }
        }
        if (time >= a.nextDecision) {
          a.nextDecision = time + (far ? .45 : .1) + a.random() * .06;
          think(a, player, night, now);
        }
        a.moving = false;
        if (a.goal) walk(a, elapsed);
        a.stuck = a.goal && !a.moving ? a.stuck + elapsed : 0;
        if (a.stuck > .65) {
          a.side *= -1;
          a.stuck = 0;
          a.until = 0;
        }
        a.pose = a.state === "flight" ? "fly" : a.state === "attack" ? "attack" : !a.moving ? "idle" : running.has(a.state) ? "run" : "walk";
      }
    }
    function resetAggro() {
      safeUntil = time + 6;
      for (const pack of herds.values()) pack.huntUntil = 0;
      for (const a of animals) if (a.hp) {
        a.alertUntil = 0;
        transition(a, "return", 2, a.home);
      }
    }
    return { animals, nearby, update, hit, resetAggro, get time() { return time; } };
  }
  return { create, labels };
})();
