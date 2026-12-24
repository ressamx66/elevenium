"use strict";

window.KervanciMustafaAnimation = (() => {
  // Outlines in the five idle sprites, from the shoulder down to the tunic hem.
  // The west-facing poses mirror the whole rig, including the two grips.
  const views = {
    a: { left: [19, 19, 12], right: [61, 61, 68], shoulders: [-4.5, 4.5], depth: 1 },
    b: { left: [38, 37, 31], right: [79, 71, 84], shoulders: [-4.7, 3.4], depth: .65 },
    c: { left: [40, 45, 34], right: [73, 78, 82], shoulders: [-1, 1], depth: 0 },
    d: { left: [32, 36, 26], right: [61, 65, 75], shoulders: [2.7, -3.7], depth: -.65 },
    e: { left: [36, 36, 26], right: [76, 76, 86], shoulders: [4.6, -4.6], depth: -1 }
  };
  const torsos = new WeakMap();
  function torsoLayer(image, view) {
    if (torsos.has(image)) return torsos.get(image);
    const layer = document.createElement("canvas");
    layer.width = image.naturalWidth;
    layer.height = image.naturalHeight;
    const g = layer.getContext("2d");
    const { left: l, right: r } = view;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(layer.width, 0);
    g.lineTo(layer.width, 46);
    g.lineTo(r[0], 55);
    g.lineTo(r[1], 102);
    g.lineTo(r[2], 166);
    g.lineTo(l[2], 166);
    g.lineTo(l[1], 102);
    g.lineTo(l[0], 55);
    g.lineTo(0, 46);
    g.closePath();
    g.clip();
    g.drawImage(image, 0, 0);
    // The profile's resting forearm hides the belt. Continue the adjacent cloth folds underneath.
    if (view === views.c) {
      g.drawImage(image, 65, 55, 6, 65, 44, 55, 22, 65);
      g.drawImage(image, 48, 120, 6, 35, 54, 120, 17, 35);
    }
    torsos.set(image, layer);
    return layer;
  }

  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  function chopPose(view, { phase, target, repeat }, player) {
    const depth = view.depth;
    const side = Math.sqrt(1 - depth * depth);
    const distance = target ? Math.hypot(target.x - player.x, target.y - player.y) : 48;
    const reach = Math.max(4, Math.min(11, (distance - 32) / 2));
    const impactX = view === views.e ? 5.5 : side * reach + (1 - side) * 3;
    const impactY = -4 + depth * 4;
    const impactAngle = view === views.e ? -1.95 : .12 + depth * 1.12;
    // Lower hand, shaft angle, torso pitch, knee compression, spacing of the hands.
    const restAngle = depth > 0 ? 2.05 : 1.09;
    const guard = repeat ? [5, -7, -.55, 0, 1, 5] : [view.shoulders[0], 2, restAngle, 0, 0, 3.5];
    const high = 4 + 3.5 * Math.abs(depth);
    const raisedAngle = view === views.e ? -.85 : -2.06;
    const strike = [impactX, impactY, impactAngle, .25, 2.2, 3.4];
    const keys = [
      [-1, guard],
      [-.73, [7, -11, -1.05, -.065, .5, 5.3]],
      [-.49, [high, -18, raisedAngle, -.16, -.6, 5.3]],
      [-.4, [high + .6, -18.5, raisedAngle - .03, -.11, -.4, 5]],
      [0, strike],
      [.10, [impactX + .3, impactY + .6, impactAngle + .04, .29, 2.7, 3.4]],
      [.31, [impactX - .6, impactY - 1, impactAngle - .12, .21, 2, 3.8]],
      [1, guard]
    ];
    return interpolate(keys, phase);
  }

  function miningPose(view, { phase, target, repeat }, player, flip) {
    const { depth, shoulders } = view;
    const side = Math.sqrt(1 - depth * depth);
    const north = view === views.e;
    const rest = [shoulders[0], 2.5, depth > 0 ? 2.05 : 1.09, 0, 0, 3.6, 1];
    const ready = [6, -8, -.8, .05, 1, 5.8, 1];
    const guard = repeat ? ready : rest;

    // Local coordinates are half world size, with the origin 24 px above the feet.
    const rockX = target ? (target.x - player.x) * (flip ? -.5 : .5) : 23 * side;
    const rockY = target ? (target.y - player.y) * .5 + 12 : 6 + 22 * depth;
    const x = north ? 6 : 6 * side - 2 * depth;
    const y = 1.5 + 3.5 * depth;
    const dx = side ? Math.max(3, rockX - x) : rockX - x;
    const dy = north ? Math.min(-4, rockY - y) : rockY - y;
    // The pointed end sits about 18 units along the handle and 9 across it.
    // Shorten the projected shaft for blows aimed into the screen.
    const length = Math.min(18, Math.sqrt(Math.max(81, dx * dx + dy * dy - 81)));
    const angle = Math.atan2(dy, dx) - Math.atan2(9, length);
    const reach = length / 18;
    const high = north ? -.7 : -2.22;
    const strike = [x, y, angle, .39, 3.6, 3.6, reach];
    // Lift with hands apart, slide the upper hand down, plant the point, then pry it loose.
    return interpolate([
      [-1, guard],
      [-.76, [7, -12, -1.22, -.025, .4, 6.2, 1]],
      [-.54, [4 + 4 * Math.abs(depth), -19, high, -.18, -.5, 5.6, 1]],
      [-.43, [5 + 4 * Math.abs(depth), -19, high, -.08, 0, 5.4, 1]],
      [0, strike],
      [.10, [x, y, angle, .44, 4.2, 3.5, reach]],
      [.23, [x - .5, y - 1.3, angle - .08, .36, 3.6, 4, reach]],
      [.43, [x, y - .6, angle, .33, 3, 4.5, reach]],
      [.72, [5.5, -4, angle * .55, .15, 1.6, 5.2, .95]],
      [1, guard]
    ], phase);
  }

  function interpolate(keys, phase) {
    const index = keys.findIndex(([time]) => time >= phase);
    if (index <= 0) return keys[0][1];
    const [start, from] = keys[index - 1];
    const [end, to] = keys[index];
    const t = (phase - start) / (end - start);
    const progress = end === 0 ? t * t * (2 - t) : smooth(t);
    return from.map((value, i) => mix(value, to[i], progress));
  }

  const skin = ["#70412c", "#e1ae82", "#ac714d"];
  const linen = ["#97836c", "#fff4df", "#caba9e"];
  const leather = ["#452b20", "#956341", "#68442e"];
  function segment(ctx, start, end, radius, colors, cuff = false) {
    const [x, y] = start;
    const dx = end[0] - x, dy = end[1] - y;
    const scale = radius / (Math.hypot(dx, dy) || 1);
    const shade = cuff ? ctx.createLinearGradient(0, -radius, 0, radius)
      : ctx.createLinearGradient(x + dy * scale, y - dx * scale, x - dy * scale, y + dx * scale);
    shade.addColorStop(0, colors[0]);
    shade.addColorStop(.65, colors[1]);
    shade.addColorStop(1, colors[2]);
    if (cuff) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(dy, dx));
      const length = Math.hypot(dx, dy);
      ctx.beginPath();
      ctx.moveTo(0, -radius);
      ctx.quadraticCurveTo(-radius * 1.65, 0, 0, radius);
      ctx.lineTo(length + .6, radius * 1.13);
      ctx.quadraticCurveTo(length + 1.4, 0, length + .6, -radius * 1.13);
      ctx.closePath();
      ctx.fillStyle = shade;
      ctx.fill();
      ctx.lineWidth = .22;
      ctx.strokeStyle = "#543420";
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(length, radius);
      ctx.quadraticCurveTo(length + .8, 0, length, -radius);
      ctx.strokeStyle = "#765335aa";
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(...end);
    ctx.lineCap = "round";
    ctx.lineWidth = radius * 2 + .38;
    ctx.strokeStyle = "#634331";
    ctx.stroke();
    ctx.lineWidth = radius * 2;
    ctx.strokeStyle = shade;
    ctx.stroke();
  }

  function arm(ctx, shoulder, hand, bend, elbowPose = null) {
    const dx = hand[0] - shoulder[0], dy = hand[1] - shoulder[1];
    const distance = Math.max(.1, Math.hypot(dx, dy));
    const bendRadius = Math.sqrt(Math.max(0, 7.6 ** 2 - distance ** 2 / 4));
    const elbow = elbowPose ?? [shoulder[0] + dx / 2 - dy * bend * bendRadius / distance,
      shoulder[1] + dy / 2 + Math.abs(dx) * .85 * bendRadius / distance];
    const along = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
    segment(ctx, shoulder, elbow, 1.38, skin);
    segment(ctx, shoulder, along(shoulder, elbow, .55), 1.84, linen, true);
    segment(ctx, elbow, hand, 1.22, skin);
    segment(ctx, along(elbow, hand, .32), along(elbow, hand, .72), 1.34, leather, true);
  }

  // The sword arm leads. The free arm folds in on the windup and opens as the weight shifts.
  function swordPose(view, strike, flip) {
    const { phase, clip, spin, idle, restAngle, aim } = strike;
    const sign = flip ? -1 : 1;
    const localAngle = angle => flip ? Math.PI - angle : angle;
    const side = Math.sqrt(1 - view.depth ** 2);
    const guard = [idle.handX, idle.handY, 0, 0, view.shoulders[1] * 1.28, 2, 1, 0];
    if (spin) {
      const charge = smooth(Math.min(1, spin.age / spin.spec.windup));
      const power = charge * (1 - smooth(spin.recovery));
      const angle = localAngle(spin.direction + (1 - power) * (restAngle - spin.facing * Math.PI / 4));
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const extended = [12 * dx + (view === views.e ? 6 : 0), -6 + 9 * dy, .18, 2.6, -9 * dx, -6 - 6 * dy, .76, 0];
      return [...guard.map((v, i) => mix(v, extended[i], power)), angle];
    }

    const release = clip.releasePhase, hit = clip.contactPhase;
    const forward = Math.cos(aim) * sign;
    const down = Math.sin(aim);
    const strikeX = view === views.e ? 7.5 : 13 * forward + (view.depth < 0 ? 2 : -2);
    const windupX = view.depth < 0 ? 9 : 4 - 8 * view.depth;
    const [x, y, pitch, drop, offX, offY, reach, step] = interpolate([
      [0, guard],
      [release, [windupX, -9, -.16, .9, 4, -7, .86, .15]],
      [hit, [strikeX, -6 + 8 * down, .26, 2.5, -8 * side + view.shoulders[1], -5, .83, 1]],
      [.63, [6 * side - 6 * view.depth, -3 + 4 * side, .32, 3, -6 * side + view.shoulders[1], -4, .79, 1]],
      [.79, [6 * side + idle.handX * .6, -1, .1, 1.6, view.shoulders[1], -3, .9, .6]],
      [1, guard]
    ], phase);
    const engaged = phase < release ? smooth(phase / release) : 1 - smooth(Math.max(0, (phase - .64) / .36));
    const turn = Math.atan2(Math.sin(aim - restAngle), Math.cos(aim - restAngle));
    const angle = localAngle(restAngle + turn * engaged) + clip.arc(phase, clip);
    return [x, y, pitch, drop, offX, offY, reach, step, angle];
  }

  function swordTrail(ctx, strike, length) {
    const { phase, clip } = strike;
    const t = (phase - clip.releasePhase) / (clip.trailEnd - clip.releasePhase);
    if (strike.spin || t <= 0 || t >= 1) return;
    const sweep = Math.min(1.18, 3.4 * t);
    ctx.save();
    ctx.globalAlpha *= Math.sin(Math.PI * t);
    const glow = ctx.createRadialGradient(0, 0, length * .55, 0, 0, length);
    glow.addColorStop(0, "rgba(184,226,255,0)");
    glow.addColorStop(.87, "rgba(192,229,255,.27)");
    glow.addColorStop(1, "rgba(255,251,220,.8)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, length, -sweep, 0);
    ctx.lineTo(length * .55, 0);
    ctx.quadraticCurveTo(length * .69, -length * sweep * .52, length * Math.cos(sweep), -length * Math.sin(sweep));
    ctx.fill();
    ctx.restore();
  }

  function spearStrikePose(view, strike, flip) {
    const { charge, phase, clip, idle, aim, restAngle } = strike;
    const release = charge ? .24 : clip.releasePhase;
    const contact = clip.contactPhase;
    const localAim = flip ? Math.PI - aim : aim;
    const localRest = flip ? Math.PI - restAngle : restAngle;
    const turn = Math.atan2(Math.sin(localAim - localRest), Math.cos(localAim - localRest));
    const dx = Math.cos(localAim);
    const dy = Math.sin(localAim);
    // Keep the shaft beside the character on the front and rear views.
    const sideGrip = idle.handX * .8;
    const guard = [idle.handX, idle.handY, 0, 0, 0, 1, 0, 0];
    const windup = [sideGrip - 5.5 * dx, -4 - 5 * dy, -.22, 1.2, .5, .82, 0, 1];
    const reach = .84 - .13 * Math.abs(dy);
    const shoulderClearance = view === views.e ? 3.5 : 0;
    const thrust = [sideGrip + shoulderClearance + 8 * dx, -5 + 6 * dy, charge ? .47 : .34,
      charge ? 3.6 : 2.5, 5.8, reach, 1, 1];
    const [x, y, pitch, drop, spacing, length, step, aimBlend] = interpolate([
      [0, guard],
      [release, windup],
      [contact, thrust],
      [contact + .075, thrust],
      [.81, [sideGrip - dx, -3, .08, 1.1, 2.8, .89, .42, .82]],
      [1, guard]
    ], phase);
    return [x, y, localRest + turn * aimBlend, pitch, drop, spacing, length, step];
  }

  function spearTrail(ctx, strike, length) {
    if (strike.charge) return;
    const { phase, clip } = strike;
    const progress = (phase - clip.releasePhase) / (.75 - clip.releasePhase);
    if (progress <= 0 || progress >= 1) return;
    ctx.save();
    ctx.globalAlpha *= .7 * Math.sin(Math.PI * progress) ** 2;
    const tip = length * .93;
    const trail = ctx.createLinearGradient(tip - 24, 0, tip, 0);
    trail.addColorStop(0, "rgba(199,235,255,0)");
    trail.addColorStop(.86, "#c7ebff");
    trail.addColorStop(1, "#fff8dd");
    ctx.fillStyle = trail;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(tip - 24, side * 5);
      ctx.quadraticCurveTo(tip - 7, side * 6, tip + 2, 0);
      ctx.quadraticCurveTo(tip - 9, side * 2, tip - 24, side * 5);
      ctx.fill();
    }
    ctx.restore();
  }

  // T1-yay-ahsap has a painted string. Clip it out along the inner edge of
  // the limbs so the moving string meets the two bindings as the bow flexes.
  const bow = new Image();
  bow.src = "../../../assets/image/silah/T1-yay-ahsap.png";
  const bowOutline = new Path2D("M0 0 H146 V293 H0 V256 L21 254 L112 37 H0 Z");
  const bowScale = .108;
  const bowTilt = Math.atan2(94, 223);
  const stringDepth = 5.45;
  const fullDraw = 14.5;
  const shaftLength = 18;

  function drawBow(ctx, x, y, angle, pull = 0) {
    if (!bow.naturalWidth) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const stringX = -mix(stringDepth, fullDraw, pull);
    const tipX = -stringDepth - 1.8 * pull;
    const halfSpan = 13.05 - .85 * pull;
    ctx.beginPath();
    ctx.moveTo(tipX, -halfSpan);
    ctx.lineTo(stringX, 0);
    ctx.lineTo(tipX, halfSpan);
    ctx.strokeStyle = "#593d28";
    ctx.lineWidth = .54;
    ctx.stroke();
    ctx.strokeStyle = "#e9ce95";
    ctx.lineWidth = .25;
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-16, -side * .15, 32, side * 20);
      ctx.clip();
      ctx.transform(1, 0, -side * 1.8 * pull / 13.05, halfSpan / 13.05, 0, 0);
      ctx.rotate(-bowTilt);
      ctx.scale(bowScale, bowScale);
      ctx.translate(-109, -166);
      ctx.clip(bowOutline);
      ctx.drawImage(bow, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  function bowPose({ phase, clip, aim, idle, restAngle, rain }, flip) {
    const localAim = flip ? Math.PI - aim : aim;
    const rest = flip ? Math.PI - restAngle : restAngle;
    const turn = Math.atan2(Math.sin(localAim - rest), Math.cos(localAim - rest));
    const release = clip.releasePhase;
    const lift = smooth(Math.min(1, phase / .36)) * smooth(Math.min(1, (1 - phase) / .2));
    const tension = smooth(Math.max(0, Math.min(1, (phase - .18) / (release - .28))));
    const after = Math.max(0, (phase - release) / (1 - release));
    const recoil = Math.sin(Math.PI * Math.min(1, after * 1.6));
    const pull = phase < release ? tension : Math.exp(-12 * after) * Math.cos(22 * after);
    const angle = rest + turn * lift - recoil * .055;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const draw = mix(9, fullDraw, tension);
    const anchorX = Math.abs(dy) * (dy > 0 ? 2.3 : 4.5);
    const anchorY = -14.5 + Math.max(0, dy) * 1.3 - (rain ? .8 : 0);
    const x = mix(idle.handX, anchorX + dx * draw, lift);
    const y = mix(idle.handY, anchorY + dy * draw * (dy > 0 ? 1 : .65), lift);
    const distance = mix(stringDepth, fullDraw, tension) + 2.3 * recoil;
    const grasp = smooth(Math.min(1, phase / .18)) * lift;
    const hand = [mix(-idle.handX, x - dx * distance, grasp), mix(2, y - dy * distance + 2 * recoil, grasp)];
    return { x, y, angle, pull, hand, lift, recoil, nocked: phase >= .16 && phase < release };
  }

  function drawArcher(ctx, view, pose, strike, shoulder, drawBody) {
    const { x, y, angle, pull, hand, lift, recoil, nocked } = pose;
    const back = view.depth < 0;
    const elbowX = view.depth > 0 ? 8.4 : hand[0] - 7 * Math.cos(angle) + 5 * view.depth;
    const elbow = [mix(shoulder[1][0] * 1.32, elbowX, lift),
      mix(-5, Math.max(-14, hand[1] + 1.4 - recoil), lift)];
    const drawGrip = ([hx, hy]) => segment(ctx, [hx - .3, hy - .45], [hx + .3, hy + .45], 1.23, skin);
    function drawEquipment() {
      arm(ctx, shoulder[0], [x, y], .84);
      drawBow(ctx, x, y, angle, pull);
      drawGrip([x, y]);
      if (!nocked) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      const tip = shaftLength - mix(stringDepth, fullDraw, pull);
      ctx.translate(tip, 0);
      ctx.scale(shaftLength / strike.arrowLength, .62);
      strike.drawArrow(0, 0, 0);
      if (strike.rain) {
        ctx.globalAlpha = pull;
        ctx.strokeStyle = "#ffedab";
        ctx.lineWidth = .9;
        ctx.beginPath();
        ctx.arc(0, 0, 8 - pull * 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (back) {
      drawEquipment();
      arm(ctx, shoulder[1], hand, 1, elbow);
      drawGrip(hand);
    }
    drawBody();
    if (!back) {
      drawEquipment();
      arm(ctx, shoulder[1], hand, 1, elbow);
      drawGrip(hand);
    }
  }

  function drawLegs(ctx, image, letter, scale, drop, step) {
    const split = letter === "a" ? 174 : 166;
    const top = 151 * scale - 24 + drop;
    const w = image.naturalWidth, h = image.naturalHeight;
    const left = -w * scale / 2;
    if (!step) {
      ctx.drawImage(image, 0, split, w, h - split, left, top, w * scale, 24 - top);
      return;
    }
    // The profile has one visible boot. Separate the feet during the lunge,
    // sliding the boot rigidly while the lower leg angles forward.
    const profile = letter === "c";
    const mid = Math.floor(w / 2);
    const stride = step * (profile ? 7 : 3);
    const ankle = h - 29;
    const ankleY = 24 - (h - ankle) * scale;
    const rearWidth = profile ? w : mid;
    ctx.drawImage(image, 0, split, rearWidth, h - split, left, top, rearWidth * scale, 24 - top);
    const start = profile ? 0 : mid;
    const frontX = left + start * scale, width = (w - start) * scale;
    const slope = stride / (ankleY - top);
    ctx.save();
    ctx.transform(1, 0, slope, 1, -slope * top, 0);
    ctx.drawImage(image, start, split, w - start, ankle - split, frontX, top, width, ankleY - top);
    ctx.restore();
    ctx.drawImage(image, start, ankle, w - start, h - ankle, frontX + stride, ankleY, width, 24 - ankleY);
  }

  function draw(ctx, image, letter, flip, strike, player, tool, drawHeldItem) {
    const view = views[letter];
    let x, y, angle, pitch, drop, reach, lead, step = 0;
    let leadGrip = !strike.sword;
    let archer;
    if (strike.bow) {
      archer = bowPose(strike, flip);
      step = .72 * archer.lift;
      pitch = -.065 * archer.lift - .04 * archer.recoil;
      drop = .85 * archer.lift;
    } else if (strike.sword) {
      let offX, offY;
      [x, y, pitch, drop, offX, offY, reach, step, angle] = swordPose(view, strike, flip);
      lead = [offX, offY];
    } else {
      let spacing;
      if (strike.spear) {
        [x, y, angle, pitch, drop, spacing, reach, step] = spearStrikePose(view, strike, flip);
      } else {
        [x, y, angle, pitch, drop, spacing, reach = 1] = strike.mining
          ? miningPose(view, strike, player, flip) : chopPose(view, strike, player);
      }
      lead = [x + Math.cos(angle) * spacing, y + Math.sin(angle) * spacing];
      if (strike.spear && spacing < 4) {
        const grip = smooth(spacing / 4);
        lead = [mix(view.shoulders[1] * 1.28, lead[0], grip), mix(2.5, lead[1], grip)];
        leadGrip = spacing >= 3.5;
      }
    }
    const side = Math.sqrt(1 - view.depth ** 2);
    const lean = pitch * (.25 + .75 * side);
    const scale = 48 / image.naturalHeight;
    const width = image.naturalWidth * scale;
    const torso = torsoLayer(image, view);
    const base = [x, y];
    const shoulder = view.shoulders.map(s => [s * Math.cos(lean) + 10 * Math.sin(lean),
      -3 + drop + s * Math.sin(lean) - 10 * Math.cos(lean)]);
    ctx.save();
    ctx.scale(flip ? -1 : 1, 1);
    drawLegs(ctx, image, letter, scale, drop, step);
    function drawBody() {
      ctx.save();
      ctx.translate(0, -3 + drop);
      ctx.rotate(lean);
      ctx.drawImage(torso, -width / 2, -21, width, 48);
      ctx.restore();
    }
    if (archer) {
      drawArcher(ctx, view, archer, strike, shoulder, drawBody);
      ctx.restore();
      return;
    }
    const back = view.depth < 0;
    const front = view.depth > 0;
    if (!front) arm(ctx, shoulder[1], lead, .8);
    if (strike.sword || (strike.spear && !leadGrip && !front)) {
      segment(ctx, lead, [lead[0], lead[1] + .7], 1.25, skin);
    }
    function drawTool() {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(reach, 1);
      if (strike.sword) {
        swordTrail(ctx, strike, (tool.mustafaHeight ?? tool.height) * .85);
        const mirror = !strike.spin && strike.facing === 4 ? tool.mirrorWest : tool.mirror;
        drawHeldItem({ ...tool, mirror: flip ? -mirror : mirror }, 0, 0, 0, 0);
      } else {
        if (strike.spear) spearTrail(ctx, strike, tool.mustafaHeight ?? tool.height);
        drawHeldItem({ ...tool, mirror: strike.mining ? -1 : 1 }, 0, 0, 0, 0);
      }
      ctx.restore();
      for (const [hx, hy] of leadGrip ? [lead, base] : [base]) {
        segment(ctx, [hx - .35, hy - .4], [hx + .35, hy + .4], 1.28, skin);
      }
    }
    const behind = back && (!strike.sword && !strike.spear || Math.sin(angle) < -.25);
    if (behind) drawTool();
    drawBody();
    if (front) arm(ctx, shoulder[1], lead, -.78);
    if (strike.spear && !leadGrip && front) segment(ctx, lead, [lead[0], lead[1] + .7], 1.25, skin);
    arm(ctx, shoulder[0], base, back && strike.sword ? -.88 : .88);
    if (!behind) drawTool();
    ctx.restore();
  }
  function drawChips(ctx, point, age) {
    if (age < 0 || age >= 260) return;
    const t = age / 260;
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(point.x + (i - 2) * 13 * t, point.y - (34 + i * 3 + i % 2 * 20) * t + 55 * t * t);
      ctx.rotate(i + t * 6);
      ctx.fillStyle = i % 2 ? "#fbe4ab" : "#816042";
      ctx.beginPath();
      ctx.moveTo(-2.4, 0);
      ctx.lineTo(.7, -1.6);
      ctx.lineTo(2, 1.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  return { draw, drawChips, drawBow, bowPose, shaftLength, fullDraw };
})();
