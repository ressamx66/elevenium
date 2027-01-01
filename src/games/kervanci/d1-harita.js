"use strict";

(() => {
  const route = window.KervanciTaifWorld?.desert;
  if (!route) return;
  const { map, regions } = route;
  const w = 276, h = 66, pad = 11;
  const worldScale = (w - 2 * pad) / map.width;
  const nearPad = 9;
  const nearScale = (h - 2 * nearPad) / map.height;
  const nearWidth = map.width * nearScale + 2 * nearPad;
  const overviewX = x => pad + x * worldScale;
  const number = new Intl.NumberFormat("tr-TR");

  // Two small, static charts. The close view scrolls a crop of the second one.
  function chart(close) {
    const width = close ? Math.ceil(nearWidth) : w;
    const canvas = document.createElement("canvas");
    canvas.width = width * 2;
    canvas.height = h * 2;
    const c = canvas.getContext("2d");
    c.scale(2, 2);
    c.fillStyle = "#e8b66d";
    c.fillRect(0, 0, width, h);
    if (route.sand) {
      c.globalAlpha = .64;
      for (let x = -45; x < width; x += 110) c.drawImage(route.sand, 0, 144, 616, 450, x, 0, 148, h);
      c.globalAlpha = 1;
    }
    const project = close ? x => nearPad + x * nearScale : overviewX;
    const street = window.KervanciMaps.taif.eastExit.y;
    const y = close ? nearPad + street * nearScale : pad + street / map.height * (h - 2 * pad);
    c.textAlign = "center";
    c.font = "bold 12px Georgia, serif";
    regions.forEach(({ left, right }, i) => {
      const a = project(left), b = project(right);
      if (i % 2) {
        c.fillStyle = "#9c53201f";
        c.fillRect(a, 0, b - a, h);
      }
      c.fillStyle = "#7e451655";
      c.fillRect(a, 0, .7, h);
      if (!close) {
        c.fillStyle = "#593316";
        c.fillText(i + 1, (a + b) / 2, 13);
      }
    });
    const first = project(regions[0].left), last = project(regions.at(-1).right);
    c.fillStyle = "#7e451655";
    c.fillRect(last, 0, .7, h);
    c.strokeStyle = "#78421f";
    c.lineWidth = 1.4;
    c.setLineDash([3, 4]);
    c.beginPath();
    c.moveTo(first, y);
    c.lineTo(last, y);
    c.stroke();
    if (close) {
      c.fillStyle = "#7b481842";
      c.fillRect(0, 0, width, nearPad);
      c.fillRect(0, h - nearPad, width, nearPad);
      if (route.townImage) {
        c.imageSmoothingQuality = "high";
        c.drawImage(route.townImage, nearPad, nearPad, first - nearPad, h - 2 * nearPad);
        c.translate(nearWidth, 0);
        c.scale(-1, 1);
        c.drawImage(route.townImage, nearPad, nearPad, first - nearPad, h - 2 * nearPad);
      }
    } else {
      for (const x of [(pad + first) / 2, (last + w - pad) / 2]) {
        c.fillStyle = "#673719";
        c.fillRect(x - 8, y - 3, 16, 9);
        for (const dx of [-8, 4]) c.fillRect(x + dx, y - 7, 4, 9);
        c.fillStyle = "#efc68c";
        c.fillRect(x - 2, y, 4, 6);
      }
      c.font = "bold 10px system-ui";
      c.fillStyle = "#4d280d";
      c.fillText("TAİF", 18, h - 6);
      c.fillText("MEKKE", w - 23, h - 6);
    }
    return canvas;
  }

  function marker(c, x, y, facing, scale = 1) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.rotate(facing * Math.PI / 4);
    c.beginPath();
    c.moveTo(10, 0);
    c.lineTo(-7, -7);
    c.lineTo(-4, 0);
    c.lineTo(-7, 7);
    c.closePath();
    c.lineJoin = "round";
    c.lineWidth = 4;
    c.strokeStyle = "#392013";
    c.stroke();
    c.lineWidth = 2;
    c.strokeStyle = "#fff5d2";
    c.stroke();
    c.fillStyle = "#086663";
    c.fill();
    c.restore();
  }

  route.mountMap = (player, camera) => {
    const hud = document.createElement("aside");
    hud.id = "d1-map";
    hud.setAttribute("aria-label", "Taif–Mekke yolculuğu");
    hud.innerHTML = `
      <div class="d1-heading">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/>
          <path d="M12 1v4m0 14v4M1 12h4m14 0h4M16 8l-2.5 5.5L8 16l2.5-5.5Z"/></svg>
        <strong></strong><b></b>
        <button class="d1-zoom" type="button" aria-label="Yakın görünüm" title="Yakın görünüm">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/>
            <path d="M15 15l6 6M7 10h6"/><path class="d1-plus" d="M10 7v6"/></svg>
        </button>
        <button class="d1-toggle" type="button" aria-expanded="true" aria-label="Mini haritayı kapat" title="Mini haritayı kapat (F9)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>
          <span>Harita · F9</span>
        </button>
      </div>
      <canvas width="${2*w}" height="${2*h}" aria-label="Taif ve Mekke arasında altı çöl bölgesi"></canvas>
      <div class="d1-track"><i></i></div>
      <div class="d1-distances" title="Şehir sınırlarına uzaklık · dünya birimi">
        <span>Taif <b></b></span><small>birim</small><span>Mekke <b></b></span>
      </div>`;
    document.querySelector("main").append(hud);
    const find = selector => hud.querySelector(selector);
    const zoom = find(".d1-zoom"), toggle = find(".d1-toggle");
    const label = find("strong"), percent = find("b"), track = find("i");
    const [from, to] = hud.querySelectorAll(".d1-distances b");
    const c = find("canvas").getContext("2d", { alpha: false });
    c.scale(2, 2);
    let open = true, close = false, next = 0, previousX, previousY, facing, cameraX, cameraY;
    let overview, detail, sand, town, viewWidth, viewHeight, bounds;
    window.addEventListener("resize", () => { bounds = null; });
    function update(now, force = false) {
      if (!open || (!force && now < next)) return;
      next = now + 1000 / 30;
      if (sand !== route.sand || town !== route.townImage) {
        sand = route.sand;
        town = route.townImage;
        overview = detail = null;
        force = true;
      }
      if (!bounds) {
        bounds = hud.getBoundingClientRect();
        force = true;
      }
      if (!force && player.x === previousX && player.y === previousY && player.facing === facing &&
          (!close || (cameraX === camera.x && cameraY === camera.y &&
            viewWidth === camera.width && viewHeight === camera.height))) return;
      const px = (player.x - camera.x) * camera.zoom, py = (player.y - camera.y) * camera.zoom;
      hud.classList.toggle("over-player", px > bounds.left - 22 && py > bounds.top - 16 && py < bounds.bottom + 75);
      if (force || player.x !== previousX) {
        const { label: area, fromTaif, toMecca, tenths } = route.journey(player.x);
        if (label.textContent !== area) label.textContent = area;
        const value = "%" + number.format(tenths / 10);
        if (percent.textContent !== value) {
          percent.textContent = value;
          track.style.transform = "scaleX(" + tenths / 1000 + ")";
        }
        from.textContent = number.format(fromTaif);
        to.textContent = number.format(toMecca);
      }
      previousX = player.x;
      previousY = player.y;
      facing = player.facing;
      if (close) {
        detail ||= chart(true);
        const left = Math.max(0, Math.min(nearWidth - w, nearPad + player.x * nearScale - w / 2));
        c.drawImage(detail, left * 2, 0, w * 2, h * 2, 0, 0, w, h);
        cameraX = camera.x;
        cameraY = camera.y;
        viewWidth = camera.width;
        viewHeight = camera.height;
        const rect = [nearPad + cameraX * nearScale - left, nearPad + cameraY * nearScale,
          viewWidth * nearScale, viewHeight * nearScale];
        c.fillStyle = "#fff5cf44";
        c.fillRect(...rect);
        c.strokeStyle = "#51321c";
        c.lineWidth = 2.5;
        c.strokeRect(...rect);
        c.strokeStyle = "#fff5cf";
        c.lineWidth = 1;
        c.strokeRect(...rect);
        marker(c, nearPad + player.x * nearScale - left, nearPad + player.y * nearScale, facing, .78);
      } else {
        overview ||= chart(false);
        c.drawImage(overview, 0, 0, w, h);
        marker(c, overviewX(player.x), pad + player.y / map.height * (h - 2 * pad), facing);
      }
    }
    zoom.onclick = () => {
      close = !close;
      hud.classList.toggle("d1-close", close);
      zoom.title = close ? "Genel görünüm" : "Yakın görünüm";
      zoom.setAttribute("aria-label", zoom.title);
      update(performance.now(), true);
    };
    toggle.onclick = () => {
      open = !open;
      hud.classList.remove("over-player");
      bounds = null;
      hud.classList.toggle("d1-folded", !open);
      toggle.setAttribute("aria-expanded", String(open));
      const action = open ? "Mini haritayı kapat" : "Mini haritayı aç";
      toggle.title = action + " (F9)";
      toggle.setAttribute("aria-label", action);
      update(performance.now(), true);
    };
    window.addEventListener("keydown", event => {
      if (event.code !== "F9" || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      if (!event.repeat) toggle.click();
    });
    return update;
  };
})();
