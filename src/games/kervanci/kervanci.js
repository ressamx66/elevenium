"use strict";

(() => {
  const city = window.KERVANCI_TAIF;
  const canvas = document.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const dialog = document.getElementById("place-dialog");
  const mosque = window.KervanciCami;
  const modalOpen = () => dialog.open || mosque.isOpen();
  const prompt = document.getElementById("prompt");
  const keys = new Set();
  const movementKeys = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"];
  const player = { ...city.spawn, facing: 6, radius: 14, speed: 130 };
  // Same 45-degree sectors and horizontal mirroring as Elewar.
  const poses = [["c", false], ["b", false], ["a", false], ["b", true],
    ["c", true], ["d", true], ["e", false], ["d", false]];
  const sprites = Object.fromEntries(["a", "b", "c", "d", "e"].map(letter => {
    const image = new Image();
    image.src = "../../../assets/image/kahraman/kah01" + letter + ".png";
    return [letter, image];
  }));
  const gate = city.gate;
  const gateTowers = [-gate.width / 2 - 30, gate.width / 2].map(offset => ({
    x: gate.x + offset, y: gate.y - 10, w: 30, h: 54
  }));
  const solids = [...city.walls, ...gateTowers, ...city.places];
  const clamp = (value, max) => Math.max(0, Math.min(max, value));
  const camera = {
    x: clamp(player.x - canvas.width / 2, city.width - canvas.width),
    y: clamp(player.y - canvas.height / 2, city.height - canvas.height)
  };
  let nearby = null;

  function blocked(x, y) {
    const r = player.radius;
    if (x < r || y < r || x > city.width - r || y > city.height - r) return true;
    return solids.some(box => {
      const dx = x - box.x - clamp(x - box.x, box.w);
      const dy = y - box.y - clamp(y - box.y, box.h);
      return dx * dx + dy * dy < r * r;
    });
  }

  function update(dt) {
    if (modalOpen()) return;
    const axis = (a, b) => Number(keys.has(a) || keys.has(b));
    const x = axis("KeyD", "ArrowRight") - axis("KeyA", "ArrowLeft");
    const y = axis("KeyS", "ArrowDown") - axis("KeyW", "ArrowUp");
    if (x || y) {
      player.facing = (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8;
      const step = player.speed * dt / Math.hypot(x, y);
      if (!blocked(player.x + x * step, player.y)) player.x += x * step;
      if (!blocked(player.x, player.y + y * step)) player.y += y * step;
    }
    const ease = 1 - Math.exp(-8 * dt);
    camera.x += (clamp(player.x - canvas.width / 2, city.width - canvas.width) - camera.x) * ease;
    camera.y += (clamp(player.y - canvas.height / 2, city.height - canvas.height) - camera.y) * ease;
    const place = city.places.find(p => Math.abs(player.x - (p.x + p.w / 2)) <= 46 &&
      player.y >= p.y + p.h && player.y <= p.y + p.h + 72);
    if (place !== nearby) {
      nearby = place;
      prompt.hidden = !place;
      prompt.textContent = place ? place.name + " · E - Etkileşim" : "";
    }
  }

  function terrain() {
    const layer = document.createElement("canvas");
    layer.width = city.width;
    layer.height = city.height;
    const ground = layer.getContext("2d");
    ground.fillStyle = "#c79c68";
    ground.fillRect(0, 0, city.width, city.height);
    ground.lineCap = "round";
    ground.lineJoin = "round";
    for (const path of city.paths) {
      ground.beginPath();
      path.points.forEach(([x, y], index) => index ? ground.lineTo(x, y) : ground.moveTo(x, y));
      ground.lineWidth = path.width + 10;
      ground.strokeStyle = "#b78a59";
      ground.stroke();
      ground.lineWidth = path.width;
      ground.strokeStyle = "#dbb789";
      ground.stroke();
    }
    let seed = 701;
    const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 6000; i++) {
      ground.fillStyle = i % 2 ? "#77513625" : "#fff0cc32";
      ground.fillRect(rand() * city.width, rand() * city.height, 1 + rand() * 5, 1 + rand() * 2);
    }
    return layer;
  }

  function drawWall({ x, y, w, h }) {
    ctx.fillStyle = "#68482f45";
    ctx.fillRect(x + 10, y + 10, w, h);
    ctx.fillStyle = "#946b49";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#b78d61";
    ctx.fillRect(x, y, w, h - 8);
    ctx.fillStyle = "#d1ae82";
    const horizontal = w > h;
    for (let d = 0; d < (horizontal ? w : h) - 16; d += 28) {
      ctx.fillRect(x + (horizontal ? d : 0), y + (horizontal ? 0 : d), 15, 11);
    }
  }

  function drawPlace(place) {
    const { x, y, w, h, tint, name, id } = place;
    const center = x + w / 2;
    ctx.fillStyle = "#5e3e2d44";
    ctx.fillRect(x + 10, y + 12, w, h);
    ctx.fillStyle = tint;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#694a35";
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
    ctx.fillStyle = "#f5d7a536";
    ctx.fillRect(x + 10, y + 10, w - 20, h - 30);
    ctx.fillStyle = "#4a3528";
    if (id === "well") {
      ctx.beginPath();
      ctx.arc(center, y + h / 2, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#567875";
      ctx.fillRect(center - 10, y + h / 2 + 3, 20, 5);
    } else {
      ctx.fillRect(center - 18, y + h - 19, 36, 19);
    }
    ctx.fillStyle = "#382719";
    ctx.font = "600 16px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(name, center, y - 10);
    ctx.strokeStyle = nearby === place ? "#fff2a9" : "#7d563bb0";
    ctx.lineWidth = 2;
    ctx.strokeRect(center - 46, y + h + 4, 92, 68);
  }

  function drawPlayer() {
    const [letter, flip] = poses[player.facing];
    const image = sprites[letter];
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.fillStyle = "#37261755";
    ctx.beginPath();
    ctx.ellipse(1, 15, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (image.complete && image.naturalWidth) {
      const height = 48;
      const width = height * image.naturalWidth / image.naturalHeight;
      ctx.scale(flip ? -1 : 1, 1);
      ctx.drawImage(image, -width / 2, -height / 2, width, height);
    }
    ctx.restore();
  }

  const floor = terrain();
  function draw() {
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    ctx.drawImage(floor, 0, 0);
    ctx.fillStyle = "#6c4732";
    ctx.fillRect(gate.x - gate.width / 2, gate.y, gate.width, 8);
    ctx.font = "600 16px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("Taif Kapısı", gate.x, gate.y + 56);
    city.walls.forEach(drawWall);
    gateTowers.forEach(drawWall);
    city.places.forEach(drawPlace);
    drawPlayer();
    ctx.restore();
  }

  window.addEventListener("keydown", event => {
    if (movementKeys.includes(event.code) && !modalOpen()) {
      event.preventDefault();
      keys.add(event.code);
    }
    if (event.code === "KeyE" && nearby && !modalOpen() && !event.repeat) {
      keys.clear();
      if (nearby.id === "mosque") {
        mosque.open();
        return;
      }
      document.getElementById("place-name").textContent = nearby.name;
      document.getElementById("place-description").textContent = nearby.description;
      dialog.showModal();
    }
  });
  window.addEventListener("keyup", event => keys.delete(event.code));
  window.addEventListener("blur", () => keys.clear());

  let previous = performance.now();
  function frame(now) {
    update(Math.min(0.05, (now - previous) / 1000));
    previous = now;
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
