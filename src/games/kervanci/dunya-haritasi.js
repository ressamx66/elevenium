"use strict";

(() => {
  function openTaifAtlas(shared) {
    const { world } = window.KervanciKaynak;
    const { regions } = shared;
    const style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = "dunya-haritasi.css?v=taif";
    document.head.append(style);
    const button = document.createElement("button");
    button.id = "world-open";
    button.textContent = shared.error ? "Kayıt uyarısı · F9" : "Hicaz haritası · F9";
    const dialog = shared.atlas = document.createElement("dialog");
    dialog.id = "world-atlas";
    dialog.setAttribute("aria-labelledby", "atlas-title");
    dialog.innerHTML = '<header><h2 id="atlas-title">Hicaz Bölgesi</h2><div class="atlas-progress"></div>' +
      '<button id="atlas-close" aria-label="Haritayı kapat">×</button></header>' +
      '<div class="atlas-body"><section><div class="atlas-chart taif-chart"></div>' +
      '<div class="atlas-legend">✦ Bulunduğun yer · Yolu görmek için bir bölge seç.</div></section>' +
      '<aside><small>AÇIK BÖLGELER</small><div class="atlas-plan"></div>' +
      '<p id="atlas-route" aria-live="polite"></p><p id="atlas-save"></p></aside></div>';
    document.body.append(button, dialog);
    const find = selector => dialog.querySelector(selector);
    const chart = find(".atlas-chart");
    const art = new Image();
    art.alt = "Hicaz Bölgesi Haritası";
    art.src = "../../../assets/image/MAP/Hicaz_Bolgesi.webp";
    chart.append(art);
    const order = Object.keys(regions);
    function select(id) {
      const current = world.region;
      for (const el of dialog.querySelectorAll("[data-region]")) {
        const here = el.dataset.region === current;
        el.setAttribute("aria-pressed", el.dataset.region === id);
        el.classList.toggle("here", here);
        if (el.firstElementChild) el.firstElementChild.textContent = here ? "✦" : "";
      }
      const from = order.indexOf(current), to = order.indexOf(id);
      const dir = from < to ? "sağ" : "sol";
      const path = [];
      for (let i = from; i !== to; i += Math.sign(to - from)) path.push(regions[order[i]].name);
      path.push(regions[id].name);
      find(".atlas-progress").textContent = regions[current].name;
      find("#atlas-route").textContent = from === to ? "Buradasın. Geçitlerde E tuşuyla yolculuk edebilirsin." :
        path.join(" → ") + ". " + (path.length > 2 ? "İki bölgede de " : "Önce ") + dir + " kapıya git ve E tuşuna bas.";
      find("#atlas-save").textContent = shared.error;
    }
    for (const [id, region] of Object.entries(regions)) {
      const pin = document.createElement("button");
      pin.className = "atlas-pin";
      pin.title = region.name;
      pin.setAttribute("aria-label", region.name);
      pin.style.left = region.pin[0] / 13.44 + "%";
      pin.style.top = region.pin[1] / 7.56 + "%";
      pin.append(document.createElement("span"));
      const item = document.createElement("button");
      item.textContent = region.name;
      for (const el of [pin, item]) {
        el.dataset.region = id;
        el.onclick = () => select(id);
      }
      chart.append(pin);
      find(".atlas-plan").append(item);
    }
    button.onclick = () => {
      if (document.querySelector("dialog[open]")) return;
      window.dispatchEvent(new Event("blur"));
      select(world.region);
      dialog.showModal();
      const section = chart.parentElement;
      section.scrollLeft = section.scrollWidth - section.clientWidth;
    };
    find("#atlas-close").onclick = () => dialog.close();
    window.addEventListener("keydown", event => {
      if (event.code === "F9") {
        event.preventDefault();
        if (!event.repeat) dialog.open ? dialog.close() : button.click();
      } else if (!dialog.open) return;
      event.stopImmediatePropagation();
    }, true);
  }

  if (window.KervanciTaifWorld) {
    if (window.KervanciTaifWorld.desert) return;
    openTaifAtlas(window.KervanciTaifWorld);
    return;
  }
  const test = window.KervanciMapTest;
  if (!test) return;
  const { regions, route, directions, town, start } = window.KervanciHicaz;
  const { biomes, security, risk } = window.KervanciRegionConfig;
  const { journey } = test;
  let nextGate = null;

  test.drawCamps = (ctx, camera) => {
    ctx.save();
    for (const camp of test.map.camps) {
      if (Math.abs(camp.x - camera.x - camera.width / 2) > camera.width / 2 + 65 ||
          Math.abs(camp.y - camera.y - camera.height / 2) > camera.height / 2 + 65) continue;
      ctx.save();
      ctx.translate(camp.x, camp.y - 13);
      ctx.fillStyle = "#4b2f204d";
      ctx.beginPath(); ctx.ellipse(1, 5, 43, 12, 0, 0, 2 * Math.PI); ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#553725";
      ctx.beginPath(); ctx.moveTo(-19, 7); ctx.lineTo(-18, -53); ctx.stroke();
      ctx.fillStyle = "#a03927";
      ctx.beginPath(); ctx.moveTo(-18, -53); ctx.lineTo(7, -47); ctx.lineTo(-18, -41); ctx.fill();
      for (const [color, points] of [
        ["#684131", [-39, 6, -18, -37, 25, -27, 36, 5]],
        ["#ad6541", [-18, -37, 25, -27, 36, 5, 4, 9]],
        ["#cb9460", [-39, 6, -18, -37, 4, 9]],
        ["#40261f", [-29, 6, -18, -26, -7, 8]]
      ]) {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(points[0], points[1]);
        for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  };
  // Draw labels above tall foliage, fading them when the player walks under one.
  test.drawSigns = (ctx, camera, player) => {
    ctx.save();
    for (const gate of test.gates) {
      if (gate.x < camera.x || gate.x > camera.x + camera.width ||
          gate.y < camera.y || gate.y > camera.y + camera.height) continue;
      const dir = directions[gate.side];
      const chosen = nextGate === gate.side;
      ctx.save();
      ctx.translate(gate.x, gate.y);
      ctx.scale(1, .58);
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fillStyle = "#fff3bf40"; ctx.fill();
      ctx.strokeStyle = chosen ? "#fff5aa" : gate.color; ctx.stroke();
      ctx.restore();
      const x = gate.x - dir.dx * 91 + (dir.dy ? 155 : 0);
      const y = gate.y - dir.dy * 42 - (dir.dx ? 58 : 0);
      ctx.font = "bold 13px system-ui";
      ctx.textAlign = "center";
      const label = dir.glyph + "  " + gate.name;
      const w = ctx.measureText(label).width + 26;
      ctx.globalAlpha = Math.abs(player.x - x) < w / 2 + 20 && Math.abs(player.y - y - 24) < 42 ? .68 : 1;
      ctx.fillStyle = "#624125";
      ctx.fillRect(x - 3, y + 10, 6, 22);
      ctx.fillStyle = chosen ? "#533410" : "#33261eed";
      ctx.strokeStyle = chosen ? "#ffef92" : "#e9c988";
      ctx.lineWidth = chosen ? 3 : 1;
      ctx.beginPath(); ctx.roundRect(x - w / 2, y - 14, w, 28, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff0cd"; ctx.fillText(label, x, y + 5);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };
  if (!journey) return;

  const places = new Map(regions);
  if (test.expedition) {
    places.set("taif", town);
    places.set(start, { ...regions.get(start), px: 205, py: 327 });
  }
  const seen = id => id === "taif" || journey.visited.has(id);
  const inHomes = () => window.KervanciKaynak.world.map === "homes";

  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = "dunya-haritasi.css";
  document.head.append(style);
  const button = document.createElement("button");
  button.id = "world-open";
  const atlas = test.atlas = document.createElement("dialog");
  atlas.id = "world-atlas";
  atlas.setAttribute("aria-labelledby", "atlas-title");
  atlas.innerHTML = `
    <header><div><small>KERVANCI &nbsp; / &nbsp; DÜNYA HARİTASI</small><h2 id="atlas-title">Hicaz yolları</h2></div>
      <div class="atlas-progress"></div><button id="atlas-close" aria-label="Haritayı kapat" title="Kapat · Esc">×</button></header>
    <div class="atlas-body">
      <section>
        <div class="atlas-chart"></div>
        <div class="atlas-legend"></div>
      </section>
      <aside><div id="atlas-detail"></div><p id="atlas-save"></p></aside>
    </div>`;
  document.body.append(button, atlas);
  const find = s => atlas.querySelector(s);
  const chart = find(".atlas-chart");
  const dot = key => '<i style="background:' + risk[key].color + '"></i>';
  find(".atlas-legend").innerHTML = Object.entries(security).map(([k, name]) =>
    '<span>' + dot(k) + name + '</span>').join("") + '<span>✦ &nbsp;Bulunduğun yer</span>';
  let selected;
  const icon = (type, x, y, scale = 1) => '<use href="#hz-' + type + '" transform="translate(' + x + ' ' + y + ') scale(' + scale + ')"/>';
  const motifs = {
    farms: "town", valley: "tree", acacia: "tree", sidr: "tree", palms: "palms", oasis: "palms",
    mountain: "ridge", rock: "ridge", basalt: "ridge", wadi: "dunes", desert: "dunes", dunes: "dunes"
  };

  function landscape() {
    const ridges = [[410,19,.75],[450,35,.65],[492,49,.84],[530,61,.5],[591,88,.9],[620,94,.65],
      [645,117,.8],[696,176,1],[735,189,.6],[766,212,.8],[862,228,1],[881,261,.6],
      [420,333,.8],[456,350,.72],[472,378,.9],[485,393,.5],[281,356,.55],[299,366,.45]];
    let detail = "";
    for (let i = 0; i < 36; i++) {
      const x = (i * 177 + 70) % 865 + 34, y = (i * 269 + 10) % 535 + 30;
      detail += icon("dunes", x, y, .32 + .4 * (i % 3));
    }
    for (const [x, y, scale] of ridges) detail += icon("ridge", x, y, scale);
    for (const [x, y] of [[179,201],[200,192],[239,215],[285,63],[310,49],[191,397],[212,410],
      [312,410],[291,417],[315,395],[397,220],[420,211],[142,552]]) detail += icon("tree", x, y, .65);
    return `<svg viewBox="0 0 920 600" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <linearGradient id="hz-paper" x2="1" y2="1"><stop stop-color="#e5c789"/><stop offset=".5" stop-color="#f2dba7"/><stop offset="1" stop-color="#c6884b"/></linearGradient>
        <pattern id="hz-grain" width="110" height="110" patternUnits="userSpaceOnUse">
          <filter id="hz-noise"><feTurbulence baseFrequency=".52" numOctaves="3" stitchTiles="stitch"/></filter>
          <rect width="110" height="110" filter="url(#hz-noise)" opacity=".42"/>
        </pattern>
        <g id="hz-ridge" stroke="#754423" stroke-width="1.4" stroke-linejoin="round">
          <path d="M-34 7 -13 -19 -4 -9 7 -34 32 7" fill="#d69e62"/>
          <path d="M-26 6 -13 -19 -16 -3 -6 -8 7 -34 2 -4 11 -10 23 7" fill="#f4d8a2"/>
          <path d="M-19 2 -12 -6 M10 -21 22 2 M8 -18 15 -6 M7 -12 10 -7 M-35 10 -11 10" fill="none"/>
        </g>
        <g id="hz-tree" stroke="#614729" stroke-width="1.7"><path d="M0 5 0 -13 M0 -5 -10 -13 M0 -6 9 -14"/>
          <path d="M-21 -12Q-22 -19 -11 -19Q-8 -25 2 -21Q12 -23 15 -17Q26 -14 18 -10L-14 -10Z" fill="#838141"/>
          <path d="M-8 5H8"/></g>
        <g id="hz-palms" fill="none" stroke-linecap="round"><ellipse cy="4" rx="24" ry="6" fill="#68968b"/>
          <path d="M-12 4Q-4 -6 -10 -22M9 3Q6 -7 13 -15" stroke="#69412c" stroke-width="4"/>
          <path d="M-25 -15Q-16 -32 -1 -12M-21 -26Q-16 -23 -10 -22Q-3 -33 6 -23M2 -8Q9 -22 23 -10M9 -23 13 -16 22 -22" stroke="#575c30" stroke-width="4"/></g>
        <g id="hz-dunes" fill="#c88d4e" stroke="#9c592d" stroke-width="1.5">
          <path d="M-36 3Q-18 2 -7 -14Q4 -2 25 1M-14 6Q10 4 15 -7Q23 2 36 5"/>
          <path d="M-30 3 -7 -14 -17 2M-6 6 15 -7 8 5" fill="#f9e0a6" stroke="none"/></g>
        <g id="hz-town" fill="#e0b679" stroke="#59391d" stroke-width="1.7">
          <path d="M-22 5V-14H-15V-7H-9V-20H-4V-24H4V-20H9V-7H15V-14H22V5Z"/>
          <path d="M-4 5V-2Q0 -10 4 -2V5M-18 -3V2M18 -3V2" fill="#59391d"/></g>
      </defs>
      <rect width="920" height="600" fill="url(#hz-paper)"/>
      <path d="M0 0H75Q14 148 71 212T32 427Q3 478 50 600H0Z" fill="#689395" stroke="#466e67" stroke-width="3"/>
      <path d="M82 0Q18 148 78 212T39 427Q10 478 57 600 M260 0Q214 84 312 88T356 189Q314 238 448 293T538 431Q558 494 678 486T841 600" fill="none" stroke="#855630" opacity=".48" stroke-width="2"/>
      <path d="M250 0Q204 84 302 88T346 189Q304 238 438 293T528 431Q548 494 668 486T831 600" fill="none" stroke="#855630" opacity=".22" stroke-width="2"/>
      <path d="M77 365Q213 320 237 411T366 427M180 134Q236 168 304 128T372 159" fill="none" stroke="#899359" stroke-width="52" opacity=".2"/>
      <g opacity=".61">${detail}</g>
      <rect width="920" height="600" fill="url(#hz-grain)" style="mix-blend-mode:multiply"/>
      <g transform="translate(850 527)" stroke="#684325" fill="none"><circle r="30"/><circle r="24"/>
        <path d="M0 -41 7 -7 39 0 7 7 0 41 -7 7 -39 0 -7 -7Z" fill="#f6d297"/>
        <path d="M0 0V-41L7 -7M0 0H39L7 7M0 0V41L-7 7M0 0H-39L-7 -7" fill="#684325"/>
        <text y="-46" fill="#563815" text-anchor="middle" font-size="15">K</text>
      </g>`;
  }
  const paper = landscape();
  function paint() {
    const home = journey.here;
    const path = route(home, selected);
    const ids = [home, ...path.map(step => step.id)];
    const active = (a, b) => ids.includes(a) && ids.includes(b) && Math.abs(ids.indexOf(a) - ids.indexOf(b)) === 1;
    let lines = "", markers = "";
    for (const [id, place] of places) {
      const { px, py, settings: s } = place;
      for (const side of ["east", "south"]) {
        const to = s.neighbors[side];
        if (!to) continue;
        const end = places.get(to);
        const cx = (px + end.px) / 2, cy = (py + end.py) / 2;
        const d = "M" + px + " " + py + " Q" + (cx + (side === "east" ? 0 : 48)) + " " +
          (cy + (side === "east" ? -48 : 0)) + " " + end.px + " " + end.py;
        const follow = active(id, to);
        lines += '<path d="' + d + '" fill="none" stroke="#ffe7a8" stroke-width="8" opacity=".76"/>' +
          '<path d="' + d + '" fill="none" stroke="' + (follow ? "#146358" : "#704525") +
          '" stroke-width="' + (follow ? 5 : 3) + '" stroke-dasharray="' +
          (follow || (seen(id) && seen(to)) ? "none" : "7 6") + '"/>';
      }
      const motif = id === "taif" ? "town" : test.expedition && id === start ? "tree" : motifs[s.biome];
      markers += icon(motif, px, py - 22, 1.05);
    }
    chart.innerHTML = paper + lines + markers + "</svg>";
    for (const [id, { px, py, settings: s }] of places) {
      const pin = document.createElement("button");
      pin.className = "atlas-pin";
      pin.dataset.id = id;
      pin.style.left = px / 9.2 + "%";
      pin.style.top = py / 6 + "%";
      pin.classList.toggle("here", id === home);
      pin.classList.toggle("seen", seen(id));
      pin.setAttribute("aria-pressed", id === selected);
      pin.innerHTML = '<span style="background:' + (id === "taif" ? "#e9b453" : risk[s.security].color) + '">' +
        (id === home ? "✦" : "") + '</span><b>' + (s.tier ? "T" + s.tier + " · " : "") + s.name + '</b>';
      pin.title = id === "taif" ? "Taif Şehri · Güvenli" :
        s.name + " · " + security[s.security] + (seen(id) ? " · Keşfedildi" : "");
      pin.onclick = () => { selected = id; paint(); chart.querySelector('[aria-pressed="true"]').focus({ preventScroll: true }); };
      chart.append(pin);
    }
    find(".atlas-progress").textContent = journey.visited.size + " / " + regions.size + " bölge keşfedildi";
    const s = places.get(selected).settings;
    const first = path[0] && directions[path[0].side];
    const steps = path.map(({ side, id }) => '<li><b>' + directions[side].glyph + '</b>' + places.get(id).settings.name + '</li>').join("");
    const gates = home === "taif" ? [{ side: "south", to: start }] : test.gates;
    const exits = gates.map(g => '<button data-to="' + g.to + '">' + directions[g.side].glyph + " " +
      directions[g.side].name + ' · ' + places.get(g.to).settings.name + '</button>').join("");
    const hint = inHomes() ? "Önce Taif Evleri’nin doğu kapısından şehir merkezine dön." :
      home === "taif" ? "Ana yolu güneye doğru takip et. Batı kapısı da aynı yola çıkar." :
      "Taif Çevresi’nin batı geçidinden şehre dön.";
    find("#atlas-detail").innerHTML = `
      <small>${selected === home ? "BURADASIN" : seen(selected) ? "KEŞFEDİLDİ" : "KEŞFEDİLMEDİ"}</small>
      <h3>${s.name}</h3>${selected === "taif" ?
        `<div class="atlas-type">Güvenli şehir · Pazar ve atölyeler</div><p>${hint}</p>` :
        `<div class="atlas-type">T${s.tier} · ${biomes[s.biome].name}</div>
      <div class="atlas-risk">${dot(s.security)}${security[s.security]} bölge</div>
      <p>${risk[s.security].info}</p>`}
      <div class="atlas-plan">${path.length ? `<small>${path.length} GEÇİŞ</small>
        <ol>${steps}</ol><p>${inHomes() ? hint : first.name + " çıkışına yürü."} Geçitte <strong>E</strong> tuşuna bas.</p>
        <button id="atlas-target">${journey.destination === selected ? "Rotayı kaldır" : "Rotayı izle"}</button>` :
        `<small>GEÇİTLER</small>${exits}<p>Rota çizmek için bir bölge seç. Geçitlerde <strong>E</strong> ile yolculuk et.</p>`}</div>`;
    for (const el of atlas.querySelectorAll("[data-to]")) el.onclick = () => { selected = el.dataset.to; paint(); };
    if (path.length) find("#atlas-target").onclick = () => {
      journey.destination = journey.destination === selected ? null : selected;
      test.refreshRoute();
      test.store();
      atlas.close();
    };
    test.showSave();
  }
  test.refreshRoute = () => {
    const target = journey.destination || (journey.here === "taif" ? start : null);
    const step = target && route(journey.here, target)[0];
    nextGate = inHomes() ? "east" : step?.side;
    const dir = directions[nextGate];
    button.textContent = inHomes() ? "→ Doğu · Taif  /  F9" :
      dir ? dir.glyph + " " + dir.name + " · " + places.get(step.id).settings.name +
      "  /  F9" : "Dünya haritası · F9";
  };
  test.showSave = () => {
    const message = journey.error || (journey.savedAt ? "Otomatik kayıt · " +
      new Date(journey.savedAt).toLocaleTimeString("tr-TR") : "Ayrı dünya kaydı");
    if (journey.error) button.textContent = "Kayıt uyarısı · F9";
    if (atlas.open) find("#atlas-save").textContent = message;
  };
  test.openAtlas = () => {
    if (document.querySelector("dialog[open]")) return;
    window.dispatchEvent(new Event("blur"));
    selected = journey.destination || journey.here;
    test.store();
    atlas.showModal();
    paint();
  };
  button.onclick = test.openAtlas;
  find("#atlas-close").onclick = () => atlas.close();
  window.addEventListener("keydown", event => {
    if (event.code === "F9" && !event.repeat) {
      event.preventDefault();
      if (atlas.open) atlas.close();
      else if (test.panel?.open) { test.panel.close(); test.openAtlas(); }
      else test.openAtlas();
    } else if (!atlas.open) return;
    event.stopImmediatePropagation();
  }, true);
  test.refreshRoute();
})();
