"use strict";

window.KervanciWildlifeArt = (() => {
  const storkSheets = ["kuzey", "kuzeydogu", "dogu", "guneydogu", "guney", "guneybati", "bati", "kuzeybati"].map(dir => {
    const image = new Image();
    image.src = "../../../assets/image/hayvan/leylek/leylek-" + dir + "-ucus.png";
    return image;
  });
  const storkCycle = [0, 1, 2, 3, 4, 5, 6, 7, 9, 8, 5, 4, 3, 2, 1];
  const hawkAtlas = new Image();
  let hawkAtlasRequested = false;
  const larkAtlas = new Image();
  const quailAtlas = new Image();
  const partridgeWalkAtlas = new Image();
  const partridgeFlightAtlas = new Image();
  const birdSources = new Map([
    [larkAtlas, "col_toygari/col-toygari-8y-10k-atlas.webp"],
    [quailAtlas, "bildircin/bildircin-yuruyus-8yon-16k.webp"],
    [partridgeWalkAtlas, "keklik/keklik-yuruyus-8yon-16k.webp"],
    [partridgeFlightAtlas, "keklik/keklik-ucus-8yon-16k.webp"]
  ]);
  const smallSheets = new Map();
  function requestSheet(image) {
    if (!image.src) image.src = "../../../assets/image/hayvan/" + birdSources.get(image);
  }
  // D1 revisits these large sheets after long gaps. Keep one decoded half-size
  // copy per atlas so the first visible frame need not decode it again.
  async function prepareBirds(animals) {
    const types = new Set(animals.map(a => a.type));
    for (const image of birdSources.keys()) {
      const type = image === larkAtlas ? "lark" : image === quailAtlas ? "quail" : "partridge";
      if (!types.has(type) || smallSheets.has(image)) continue;
      requestSheet(image);
      if (!window.createImageBitmap) continue;
      try {
        await image.decode();
        smallSheets.set(image, await window.createImageBitmap(image, {
          resizeWidth: image.naturalWidth / 2, resizeHeight: image.naturalHeight / 2, resizeQuality: "high"
        }));
      } catch { /* Keep drawing from the original sheet when resizing is unavailable. */ }
    }
  }
  function birdFrame(ctx, image, sx, sy, sw, sh, x, y, w, h) {
    const small = smallSheets.get(image);
    if (small) ctx.drawImage(small, sx / 2, sy / 2, sw / 2, sh / 2, x, y, w, h);
    else ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
  }
  const smallFlightBirdAtlases = {
    oriole: { image: new Image(), requested: false,
      src: "../../../assets/image/hayvan/sari_asma/sari-asma-flight-8yon-16k.webp" },
    kingfisher: { image: new Image(), requested: false,
      src: "../../../assets/image/hayvan/yali_capkini/yalicapkini-t8-flight-8yon-16k.webp" }
  };
  const crowSheets = Object.fromEntries(["kuzey", "guney", "kuzeydogu", "guneydogu", "dogu"].map(dir => {
    const image = new Image();
    image.src = "../../../assets/image/hayvan/karga/karga-" + dir + ".png";
    return [dir, image];
  }));
  // The four-row source was checked in order. Its rows face north, south,
  // northeast, and southeast. The separate ten-frame strip faces east.
  const crowDirections = [
    { sheet: "kuzey", frames: 8 }, { sheet: "kuzeydogu", frames: 8 },
    { sheet: "dogu", frames: 10 }, { sheet: "guneydogu", frames: 8 },
    { sheet: "guney", frames: 8 }, { sheet: "guneydogu", frames: 8, mirror: true },
    { sheet: "dogu", frames: 10, mirror: true }, { sheet: "kuzeydogu", frames: 8, mirror: true }
  ];
  const deadBirdAssets = {
    quail: "bildircin", lark: "col_toygari", hawk: "kizil_sahin", partridge: "keklik",
    stork: "leylek", oriole: "sari_asma", crow: "karga", kingfisher: "yali_capkini"
  };
  const deadBirdImages = Object.fromEntries(Object.keys(deadBirdAssets).map(type => [type,
    [new Image(), new Image()].map((image, variant) => ({ image, variant, requested: false }))]));
  const deadBirdLongSide = { quail: 54, lark: 92, hawk: 118, partridge: 66,
    stork: 102, oriole: 76, crow: 94, kingfisher: 76 };
  const deadBounds = {"quail":[[0.03907,0.16427,0.95933,0.85486],[0.10447,0.24561,0.9051,0.77113]],"lark":[[0.13955,0.38357,0.9362,0.67305],[0.0622,0.30064,0.93541,0.78868]],"hawk":[[0.02632,0.19936,0.98006,0.88995],[0.06539,0.33333,0.94418,0.70813]],"partridge":[[0.06778,0.21691,0.94577,0.82616],[0.1556,0.25781,0.85286,0.72363]],"stork":[[0.05423,0.29665,0.95215,0.83812],[0.10048,0.35965,0.92743,0.70175]],"oriole":[[0.05981,0.3756,0.95375,0.66348],[0.02313,0.28788,0.98724,0.7799]],"crow":[[0.07227,0.06055,0.92643,0.96582],[0.09115,0.21875,0.9401,0.84766]],"kingfisher":[[0.11589,0.21777,0.89193,0.86621],[0.10945,0.25399,0.86902,0.78959]]};
  const deadBirdRatios = { quail: [1,1], lark: [1,1], hawk: [1,1], partridge: [1,2/3],
    stork: [1,1], oriole: [1,1], crow: [2/3,2/3], kingfisher: [2/3,941/1672] };
  // Load the resting sprites before the first bird lands.
  for (const [type, folder] of Object.entries(deadBirdAssets)) {
    for (const entry of deadBirdImages[type]) {
      entry.image.src = "../../../assets/image/hayvan/" + folder + "/dead-" + (entry.variant + 1) + ".png";
      entry.requested = true;
    }
  }
  function deadVariant(a) {
    if (!Number.isInteger(a.deadImageIndex))
      a.deadImageIndex = ((a.row | 0) + Math.floor(Math.abs(a.x) * .13 + Math.abs(a.y) * .17)) & 1;
    return a.deadImageIndex;
  }
  function landingCenter(a, down) {
    if (!down) return a.y - a.bodyHeight;
    const ratio = deadBirdRatios[a.type]?.[deadVariant(a)] ?? 1;
    const height = (deadBirdLongSide[a.type] ?? 0) * ratio;
    const bottom = deadBounds[a.type]?.[a.deadImageIndex]?.[3] ?? 1;
    return a.y - a.bodyHeight * (1 - down) + (2 + height * (.5 - bottom)) * down;
  }
  const colors = {
    rabbit: ["#93613d", "#e7c9a1"], gazelle: ["#aa622d", "#f4dcac"], ibex: ["#77503b", "#c5a079"],
    wolf: ["#49413b", "#b2a795"], hyena: ["#784c31", "#c79962"], vulture: ["#332b28", "#857362"]
  };
  const fall = (a, now) => a.hp ? 0 : Math.max(0, Math.min(1, (now - a.deadAt) / 500));
  function drawDeadBird(ctx, a, now, delay = 500) {
    if (a.hp || now - a.deadAt < delay) return false;
    const folder = deadBirdAssets[a.type];
    if (!folder) return false;
    deadVariant(a);
    const entry = deadBirdImages[a.type][a.deadImageIndex];
    if (!entry.requested) {
      entry.image.src = "../../../assets/image/hayvan/" + folder + "/dead-" + (entry.variant + 1) + ".png";
      entry.requested = true;
    }
    if (!entry.image.naturalWidth || !entry.image.naturalHeight) return false;
    const scale = deadBirdLongSide[a.type] / Math.max(entry.image.naturalWidth, entry.image.naturalHeight);
    const width = entry.image.naturalWidth * scale;
    const height = entry.image.naturalHeight * scale;
    ctx.save();
    const [left, top, right, bottom] = deadBounds[a.type][a.deadImageIndex];
    const visibleWidth = width * (right - left);
    const visibleHeight = height * (bottom - top);
    const imageX = a.x - width * (left + right) / 2;
    const imageY = a.y + 2 - height * bottom;
    // Place the shadow under the visible silhouette, ignoring transparent margins.
    ctx.save();
    ctx.translate(a.x, a.y - Math.min(3, visibleHeight * .06));
    ctx.scale(Math.max(5, visibleWidth * .46), Math.max(2, visibleHeight * .13));
    if (ctx.createRadialGradient) {
      const shadow = ctx.createRadialGradient(0, 0, .08, 0, 0, 1);
      shadow.addColorStop(0, "rgba(35,23,14,.48)");
      shadow.addColorStop(.55, "rgba(35,23,14,.27)");
      shadow.addColorStop(1, "rgba(35,23,14,0)");
      ctx.fillStyle = shadow;
    } else ctx.fillStyle = "rgba(35,23,14,.25)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 1, 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.drawImage(entry.image, imageX, imageY, width, height);
    ctx.restore();
    return true;
  }
  function body(a, now) {
    const lift = a.bodyHeight * (1 - fall(a, now) * .76);
    if (a.type === "stork") {
      const center = landingCenter(a, fall(a, now));
      return { x: a.x, y: center, top: center - 45.5, size: 91, grounded: fall(a, now) >= 1 };
    }
    if (a.type === "crow") {
      const center = landingCenter(a, fall(a, now));
      return { x: a.x, y: center, top: center - 40, size: 80, grounded: fall(a, now) >= 1 };
    }
    if (a.type === "hawk") {
      const center = landingCenter(a, fall(a, now));
      return { x: a.x, y: center, top: center - 54, size: 108, grounded: fall(a, now) >= 1 };
    }
    if (a.type === "lark") {
      const down = fall(a, now);
      const center = landingCenter(a, down);
      return { x: a.x, y: center, top: center - 42, size: 84, grounded: down >= 1 };
    }
    if (a.type === "oriole" || a.type === "kingfisher") {
      const center = landingCenter(a, fall(a, now));
      return { x: a.x, y: center, top: center - 34, size: 68, grounded: fall(a, now) >= 1 };
    }
    if (a.type === "quail") return { x: a.x, y: a.y - 25, top: a.y - 45, size: 40, grounded: true };
    if (a.type === "partridge") {
      const airborne = !!a.hp && a.state === "flight";
      const center = a.y - (airborne ? a.bodyHeight : 23);
      return { x: a.x, y: center, top: center - (airborne ? 22 : 30), size: airborne ? 44 : 42, grounded: !airborne };
    }
    return { x: a.x, y: a.y - lift, top: a.y - lift * 2 - 14, size: a.radius * 4, grounded: fall(a, now) >= 1 };
  }

  // Use the existing directional artwork without running its original Taif patrol.
  function bind(animals, sprites, { cacheFalls = false } = {}) {
    for (const a of animals) {
      let skin;
      if (a.type === "fox") skin = window.KervanciFoxAnimation.createFox(a.home, () => false);
      if (a.type === "leopard" || a.type === "lion") {
        const appearance = a.type === "lion" ? { scale: .95, torso: window.KervanciLionTorso } : {};
        skin = window.KervanciParsAnimation.createPars(a.home, () => false, () => [], appearance);
      }
      if (skin) {
        function sync() {
          Object.assign(skin, { x: a.x, y: a.y, hp: a.hp, deadAt: a.deadAt, row: a.row, pose: a.pose,
            moving: a.moving, fleeing: a.pose === "run", animationPhase: a.phase % 8, animationStrike: a.attackAt });
        }
        a.frame = now => { sync(); return skin.frame(now); };
        a.draw = (ctx, now) => {
          sync();
          return a.type === "fox" ? skin.draw(ctx, sprites.fox, .65, now) : skin.draw(ctx, sprites[a.type], now);
        };
      } else {
        a.frame = now => body(a, now);
        a.draw = (ctx, now) => {
          if (a.type === "stork") drawStork(ctx, a, now);
          else if (a.type === "crow") drawCrow(ctx, a, now);
          else if (a.type === "hawk") drawHawk(ctx, a, now);
          else if (a.type === "lark") drawLark(ctx, a, now);
          else if (a.type === "oriole" || a.type === "kingfisher") drawSmallFlyingBird(ctx, a, now);
          else if (a.type === "quail") drawQuail(ctx, a, now);
          else if (a.type === "partridge") drawPartridge(ctx, a, now);
          else if (a.type === "deer") drawDeer(ctx, a, now, sprites.deer);
          else if (cacheFalls && !a.hp) drawFallenSketch(ctx, a, now);
          else sketch(ctx, a, now);
          return body(a, now);
        };
      }
    }
  }

  function drawStork(ctx, a, now) {
    if (drawDeadBird(ctx, a, now)) return;
    const image = storkSheets[a.row];
    if (!image?.naturalWidth) return;
    const down = fall(a, now);
    const frame = storkCycle[Math.floor(a.phase * 2) % storkCycle.length];
    const size = 91;
    ctx.save();
    ctx.fillStyle = "#45311f40";
    ctx.beginPath();
    ctx.ellipse(a.x, a.y + 2, 19, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    const center = landingCenter(a, down);
    ctx.drawImage(image, (down ? 0 : frame) * 256, 0, 256, 256,
      a.x - size / 2, center - size / 2, size, size);
    ctx.restore();
  }
  function drawCrow(ctx, a, now) {
    if (drawDeadBird(ctx, a, now)) return;
    const direction = crowDirections[a.row & 7];
    const image = crowSheets[direction.sheet];
    if (!image?.naturalWidth) return;
    const down = fall(a, now);
    const frame = a.hp ? Math.floor(a.phase * 2) % direction.frames : 0;
    const center = landingCenter(a, down);
    ctx.save();
    ctx.fillStyle = "#45311f40";
    ctx.beginPath();
    ctx.ellipse(a.x, a.y + 2, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (direction.mirror) {
      ctx.translate(a.x * 2, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(image, frame * 128, 0, 128, 128, a.x - 64, center - 64, 128, 128);
    ctx.restore();
  }
  function drawHawk(ctx, a, now) {
    if (drawDeadBird(ctx, a, now)) return;
    if (!hawkAtlasRequested) {
      hawkAtlas.src = "../../../assets/image/hayvan/kizil_sahin/kizil-sahin-64-atlas.webp";
      hawkAtlasRequested = true;
    }
    if (!hawkAtlas.naturalWidth) return;
    const down = fall(a, now);
    const center = landingCenter(a, down);
    const frame = Math.max(0, Math.min(63, a.flightFrame ?? 0));
    const sx = (frame % 8) * 320, sy = Math.floor(frame / 8) * 270;
    ctx.save();
    ctx.fillStyle = "#45311f40";
    ctx.beginPath();
    ctx.ellipse(a.x, a.y + 2, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (a.flightFlip) {
      ctx.translate(a.x * 2, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(hawkAtlas, sx, sy, 320, 270, a.x - 64, center - 54, 128, 108);
    ctx.restore();
  }
  function drawLark(ctx, a, now) {
    if (drawDeadBird(ctx, a, now)) return;
    requestSheet(larkAtlas);
    if (!larkAtlas.naturalWidth) return;
    const down = fall(a, now);
    const center = landingCenter(a, down);
    const frame = Math.max(0, Math.min(9, a.hp ? (a.flightFrame ?? 0) : 0));
    const sx = frame * 200, sy = (a.row & 7) * 200, size = 84;
    ctx.save();
    ctx.fillStyle = "#45311f40";
    ctx.beginPath();
    ctx.ellipse(a.x, a.y + 2, 12, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    birdFrame(ctx, larkAtlas, sx, sy, 200, 200, a.x - size / 2, center - size / 2, size, size);
    ctx.restore();
  }

  function drawSmallFlyingBird(ctx, a, now) {
    if (drawDeadBird(ctx, a, now)) return;
    const atlas = smallFlightBirdAtlases[a.type];
    if (!atlas.requested) {
      atlas.image.src = atlas.src;
      atlas.requested = true;
    }
    if (!atlas.image.naturalWidth) return;
    const down = fall(a, now);
    const center = landingCenter(a, down);
    const frame = Math.max(0, Math.min(15, a.hp ? (a.flightFrame ?? 0) : 0));
    const size = 68;
    ctx.save();
    ctx.fillStyle = "#45311f40";
    ctx.beginPath();
    ctx.ellipse(a.x, a.y + 2, 11, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(atlas.image, frame * 128, (a.row & 7) * 128, 128, 128,
      a.x - size / 2, center - size / 2, size, size);
    ctx.restore();
  }

  function drawQuail(ctx, a, now) {
    if (drawDeadBird(ctx, a, now, 0)) return;
    requestSheet(quailAtlas);
    if (!quailAtlas.naturalWidth) return;
    const frame = a.moving && a.hp ? Math.floor(a.phase * 2) % 16 : 0;
    const sx = frame * 128, sy = (a.row & 7) * 180;
    ctx.save();
    ctx.fillStyle = "#45311f40";
    ctx.beginPath();
    ctx.ellipse(a.x, a.y + 1, 7, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    birdFrame(ctx, quailAtlas, sx, sy, 128, 180, a.x - 18, a.y - 46, 36, 50);
    ctx.restore();
  }

  function drawPartridge(ctx, a, now) {
    if (drawDeadBird(ctx, a, now, a.deadAirborne ? 500 : 0)) return;
    const flying = !!a.hp && a.state === "flight";
    requestSheet(partridgeWalkAtlas);
    requestSheet(partridgeFlightAtlas);
    const atlas = flying && partridgeFlightAtlas.naturalWidth ? partridgeFlightAtlas : partridgeWalkAtlas;
    if (!atlas.naturalWidth) return;
    const row = a.row & 7;
    ctx.save();
    ctx.fillStyle = "#45311f40";
    ctx.beginPath();
    ctx.ellipse(a.x, a.y + 1, 6, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    if (flying && atlas === partridgeFlightAtlas) {
      const frame = Math.max(0, Math.min(15, a.flightFrame ?? 0));
      const center = a.y - a.bodyHeight;
      birdFrame(ctx, atlas, frame * 128, row * 128, 128, 128, a.x - 22, center - 22, 44, 44);
    } else {
      const frame = a.moving && a.hp ? Math.floor(a.phase * 2) % 16 : 0;
      birdFrame(ctx, atlas, frame * 128, row * 180, 128, 180, a.x - 21, a.y - 52, 42, 59);
    }
    ctx.restore();
  }

  function drawDeer(ctx, a, now, sprites) {
    const anim = window.KervanciDeerAnimation;
    const pose = !a.hp ? (anim.fallClips[a.weapon] ? a.weapon : "arrow") : a.pose;
    const column = !a.hp ? Math.min(anim.fallClips[pose].frames - 1, Math.floor(Math.max(0, now - a.deadAt) * .012)) :
      pose === "idle" ? 0 : Math.floor(a.phase) % (pose === "run" ? 8 : 16);
    const frame = { row: a.row, column, pose, running: pose === "run", sx: column * 128, sy: a.row * 128 };
    const image = sprites[pose];
    if (!image?.naturalWidth) return;
    anim.drawShadow(ctx, sprites, frame, a.x, a.y, .65);
    anim.draw(ctx, sprites, frame, a.x, a.y, .65);
  }

  // Local map previews for species without sprite sheets. Project head, body,
  // legs and tail separately onto the same ground plane as the existing animals.
  // Compositing the translucent gradient and strokes directly on the world
  // canvas can stall the GPU on the first kill. Rasterize just the small body.
  const fallenSketches = new WeakMap();
  function drawFallenSketch(ctx, a, now) {
    let layer = fallenSketches.get(a);
    if (!layer) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 192;
      layer = { canvas, paint: canvas.getContext("2d", { willReadFrequently: true }) };
      fallenSketches.set(a, layer);
    }
    if (layer.settledAt !== a.deadAt) {
      const c = layer.paint;
      c.resetTransform();
      c.clearRect(0, 0, 192, 192);
      c.setTransform(2, 0, 0, 2, 96 - a.x * 2, 120 - a.y * 2);
      sketch(c, a, now);
      if (fall(a, now) === 1) layer.settledAt = a.deadAt;
    }
    ctx.drawImage(layer.canvas, a.x - 48, a.y - 60, 96, 96);
  }

  function sketch(ctx, a, now) {
    const { type, row, phase, pose } = a;
    const angle = (row - 2) * Math.PI / 4;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const gait = phase * Math.PI / 4, moving = a.moving && a.hp;
    const down = fall(a, now);
    const strike = pose === "attack" ? Math.sin(Math.min(1, (now - a.attackAt) / 660) * Math.PI) : 0;
    const rise = 1 - down * .78;
    const step = moving ? (pose === "run" ? 8 : 4) : 0;
    const project = (u, v, h) => [u * cos - v * sin, (u * sin + v * cos) * .55 - h * rise];
    const ink = "#422d21";
    function oval(p, w, h, color, tilt = 0, border = true) {
      ctx.beginPath();
      ctx.ellipse(p[0], p[1], w, h, tilt, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      if (border) { ctx.strokeStyle = ink; ctx.lineWidth = .9; ctx.stroke(); }
    }
    function line(points, color, width) {
      ctx.beginPath();
      for (const [i, p] of points.entries()) i ? ctx.lineTo(...p) : ctx.moveTo(...p);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.translate(a.x, a.y);
    oval([0, 1], a.radius * 1.23, a.radius * .48, "#38251a49", 0, false);
    ctx.globalAlpha = a.hp ? 1 : .86;
    if (type === "snake") {
      const points = [];
      for (let i = -17; i <= 15; i++) {
        points.push(project(i, 5 * Math.sin(i * .26 - gait), 2 + Math.max(0, i - 7) * (.65 + strike)));
      }
      line(points, ink, 6);
      line(points, "#b29247", 4);
      for (let i = 2; i < 28; i += 5) line(points.slice(i, i + 2), "#63452c", 3);
      oval(points.at(-1), 4.5, 3.2, "#ac8444");
    } else if (type === "scorpion") {
      for (const s of [-1, 1]) {
        for (let i = -6; i < 7; i += 4) line([project(i, 0, 2), project(i + 2, s * 7, 4),
          project(i + Math.cos(i + gait) * 2, s * 10, 0)], ink, 1.5);
        const claw = project(10 + strike * 4, s * 7, 4);
        line([project(3, 0, 3), claw], ink, 2);
        oval(claw, 3, 2.5, "#883b1a");
      }
      for (let j = 0; j < 7; j++) oval(project(-3 - Math.sin(j * .55) * 10 + strike * j, 0, j * 2.7), 3, 2.7, "#8b5021");
      oval(project(1, 0, 4), 5 + 3 * Math.abs(cos), 4, "#673117");
    } else {
      const rabbit = type === "rabbit", bird = type === "vulture";
      const horned = type === "gazelle" || type === "ibex";
      const [dark, light] = colors[type];
      const length = rabbit ? 8 : bird ? 10 : 16;
      const h = a.bodyHeight + step * .2 * Math.sin(gait * 2);
      const torso = project(0, 0, h);
      const headH = a.state === "graze" || (a.state === "drink" && !moving) ? 6 :
        h + (horned ? 14 : rabbit ? 5 : bird ? 8 : 4);
      const neck = (rabbit ? 10 : bird ? 9 : 20) + strike * 7;
      const head = project(neck, 0, headH);
      const width = 7 + (length - 5) * Math.abs(cos);
      const tilt = Math.atan2(sin * .55, cos);
      function legs(side) {
        for (const end of bird ? [0] : [-1, 1]) {
          const stride = Math.sin(gait + (side * end > 0 ? Math.PI : 0) + end * .52);
          const base = length * .64 * end, u = base + step * stride;
          const hoof = project(u, side * (4 + down * 7), step * Math.max(0, Math.cos(gait) * side * end));
          const knee = project(base - end * 2 + step * stride * .44, side * 4, h * .46);
          line([project(base, side * 4, h), knee, hoof], ink, horned ? 2.8 : 3.7);
          line([project(base, side * 4, h), knee], side === 1 ? light : dark, horned ? 2.2 : 3.2);
          oval(hoof, 2.1, 1.4, ink, 0, false);
        }
      }
      const near = cos >= 0 ? 1 : -1;
      legs(-near);
      if (!rabbit && !bird) {
        line([project(-length + 2, 0, h), project(-length - 4, 0, h - 3),
          project(-length - (horned ? 4 : 10), Math.sin(gait) * 3, h * .45)], dark, horned ? 3 : 5);
      }
      function face() {
        const inset = project(length * .6, 0, h);
        line([inset, head], ink, horned ? 7 : 9);
        line([inset, head], bird ? "#c8b697" : dark, horned ? 5.5 : 7);
        for (const s of [-1, 1]) {
          if (horned) {
            const back = type === "ibex" ? 12 : 4;
            line([project(neck, s * 2, headH + 2), project(neck - 3, s * 4, headH + 11),
              project(neck - back, s * 5, headH + 15)], ink, type === "ibex" ? 2.8 : 1.7);
          }
          if (!bird) oval(project(neck - 2, s * 4, headH + (rabbit ? 8 : 4)), 2.3, rabbit ? 7 : 3.5,
            rabbit ? "#d49b80" : dark, .45 * s);
        }
        oval(head, bird ? 4 : 6, bird ? 4 : 5.5, bird ? "#be7956" : dark);
        oval(project(neck + 5, 0, headH - 1), 3.5, 2.7, bird ? "#deb65a" : light);
        oval(project(neck + 7, 0, headH - 1), 1.7, 1.4, ink, 0, false);
        for (const s of [-1, 1]) oval(project(neck + 2, s * 4, headH + 1.7), 1.2, 1.2, "#171510", 0, false);
      }
      if (sin < -.6) face();
      legs(near);
      const gradient = ctx.createLinearGradient(0, torso[1] - 10, 0, torso[1] + 9);
      gradient.addColorStop(0, light);
      gradient.addColorStop(.52, dark);
      gradient.addColorStop(1, horned ? "#f8e8be" : dark);
      oval(torso, width, 8 + 3 * Math.abs(sin), gradient, tilt);
      if (type === "hyena") for (let i = -2; i <= 2; i++) {
        oval(project(i * 5, near * 4, h + i % 2 * 3), 1.7, 1.5, ink, 0, false);
      }
      if (bird) oval(project(0, near * 4, h), width - 1, 5.5, "#4c4039", tilt);
      if (rabbit) oval(project(-8, 0, h + 1), 3, 3, "#f9ead2");
      if (sin >= -.6) face();
    }
    ctx.restore();
  }
  return { bind, prepareBirds };
})();
