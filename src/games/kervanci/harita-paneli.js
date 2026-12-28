"use strict";

(() => {
  const test = window.KervanciMapTest;
  if (!test || test.expedition) return;
  const config = window.KervanciRegionConfig;
  const generator = window.KervanciRegionGenerator;
  const terrain = window.KervanciTerrain;
  function describe(s) {
    return s.name + (s.speed ? " · Hız %" + Math.round(s.speed * 100) +
      " · Enerji %" + Math.round(s.energy * 100) : " · Geçilemez") + " · Eğim " + Math.round(s.slope) + "°";
  }
  const harvest = window.KervanciKaynak;
  const storageKey = "kervanci-harita-testi-v1";
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "harita-paneli.css";
  document.head.append(css);
  const open = document.createElement("button");
  open.id = "region-open";
  open.textContent = "Test haritası · F8";
  test.showSurface = surface => {
    const text = describe(surface) + (surface.passes ? " · " + surface.passes + " geçiş" : "") + "  ·  F8";
    if (open.textContent !== text) open.textContent = text;
  };
  const panel = test.panel = document.createElement("dialog");
  panel.id = "region-panel";
  panel.setAttribute("aria-labelledby", "region-title");
  panel.innerHTML = `
    <div class="region-top">
      <div><small>KERVANCI &nbsp; / &nbsp; GELİŞTİRME</small><h2 id="region-title">Bölge atölyesi</h2></div>
      <div class="region-tools">
        <button id="enter-world" class="primary">Hicaz’a Gir</button>
        <button id="save-region">Ayarları Kaydet</button><button id="load-region">Ayarları Yükle</button>
        <button id="default-region">Varsayılana Dön</button><button id="export-region">Haritayı Dışa Aktar</button>
      </div>
      <button id="close-region" aria-label="Panele ara ver ve oyuna dön" title="Oyuna dön · Esc">×</button>
    </div>
    <div class="region-work">
      <form id="region-form">
        <div class="region-fields">
          <h3>Bölge ayarları</h3>
          <label>Bölge adı<input name="name" required maxlength="48"></label>
          <div class="pair">
            <label>Genişlik<input type="number" name="width" required></label>
            <label>Yükseklik<input type="number" name="height" required></label>
          </div>
          <label>Biyom<select name="biome"></select></label>
          <div class="pair">
            <label>Tier<select name="tier"></select></label>
            <label>Güvenlik<select name="security"></select></label>
          </div>
          <div class="pair">
            <label>Seed<input type="number" name="seed" required></label>
            <label>Yol sayısı<input type="number" name="roads" required></label>
          </div>
          <div class="pair">
            <button type="button" id="new-seed">Yeni Seed Oluştur</button>
            <button type="button" id="same-seed">Aynı Seed ile Yeniden Oluştur</button>
          </div>
          <label>Birinci yol<select name="roadType"></select></label>
          <h3>Yaban hayatı</h3>
          <div class="pair">
            <label>Otçul türü<select name="herbivoresType"></select></label>
            <label>Avcı türü<select name="predatorsType"></select></label>
          </div>
          <h3>Yoğunluklar</h3>
          <div id="densities"></div>
        </div>
        <div class="region-submit"><button class="primary" type="submit">Harita Oluştur</button></div>
      </form>
      <section class="region-preview">
        <div class="region-heading"><div><h2 id="map-name"></h2><span id="map-info"></span></div>
          <button id="play-region" class="primary">Haritada Dene ›</button></div>
        <div class="region-modes">
          <label>Katman<select id="region-mode">
            <option value="">Doğal görünüm</option><option value="height">Yükseklik</option>
            <option value="slope">Eğim</option><option value="surface">Zemin türü</option>
          </select></label>
          <label>Vakit<select id="region-hour">
            <option value="sabah">06.00</option><option value="gece">21.00</option>
          </select></label>
          <label>Deneme<select id="region-party">
            <option value="foot">Yaya</option><option value="camel">Deve</option><option value="donkey">Eşek</option>
            <option value="horse">Kırat</option><option value="caravan">Üçlü kervan</option>
          </select></label>
        </div>
        <div class="region-stage"><canvas id="region-view" aria-label="Kaynak yerleşimi ve başlangıç konumu"></canvas></div>
        <div id="region-probe"></div>
        <div class="region-layers">
          <button data-layer="collision">Çarpışma Alanlarını Göster</button>
          <button data-layer="tier">Tier Dağılımını Göster</button>
          <button data-layer="resource">Kaynak Dağılımını Göster</button>
          <button data-layer="walk">Yürünebilir Alanları Göster</button>
          <button data-layer="population">Sürüleri Göster</button>
        </div>
        <div id="region-key"></div>
        <div id="region-note" role="status"></div>
      </section>
      <aside class="region-report">
        <h3>Harita özeti</h3>
        <div id="region-stats"></div>
        <div id="region-routes"></div>
        <h3>Yaban hayatı</h3>
        <div id="population-stats"></div>
        <label class="animal-labels"><input id="animal-labels" type="checkbox"> Davranışları göster</label>
        <p>Hayvan veya eşkıya işaretçisine tıklayarak yakınında başla.</p>
        <h3>Tier dağılımı</h3>
        <div id="tier-bars"></div>
        <div id="tier-bands"></div>
        <p id="tier-note"></p>
        <h3>Ağaç türleri</h3>
        <div id="tree-stats"></div>
        <h3>Deneme oturumu</h3>
        <p>F7 · Çevre ve zaman<br>Hava, olay, saat hızı ve dinamik patikaları oyunda ayarla.</p>
        <p>1 · T8 balta &nbsp; 2 · T8 kazma<br>Kaynağa yaklaş ve sol tuşu basılı tut. F8 ile panele dön.</p>
        <p>3 · Kılıç &nbsp; 5 · Yay &nbsp; 7 · Mızrak<br>Avladığın hayvana yaklaşarak ganimeti topla.</p>
        <p>Hicaz’da ilerlemen otomatik kaydolur. Tek bölge denemeleri geçicidir. Taif kaydın ayrı tutulur.</p>
      </aside>
    </div>`;
  document.body.append(open, panel);
  const find = selector => panel.querySelector(selector);
  const set = (selector, text) => { find(selector).textContent = text; };
  const note = message => set("#region-note", message);
  const form = find("form");
  const input = key => form.elements.namedItem(key);
  const canvas = find("canvas");
  const mode = find("#region-mode"), party = find("#region-party");
  const hour = find("#region-hour");
  hour.value = test.night ? "gece" : "sabah";
  const labelToggle = find("#animal-labels");
  labelToggle.checked = test.labels = new URLSearchParams(location.search).get("etiket") === "1";
  labelToggle.onchange = () => { test.labels = labelToggle.checked; };
  party.value = test.party;
  let point;
  const ctx = canvas.getContext("2d");
  const layerButtons = [...panel.querySelectorAll("[data-layer]")];
  const layers = new Set();
  const tierColors = ["#f3ecda", "#97d476", "#78c3fc", "#c7a1f7", "#efa941", "#f57666", "#ff8cc4", "#74fff0"];
  const categories = {
    trees: ["Ağaç", "#1d603e"], rocks: ["Kaya", "#484754"], ores: ["Maden", "#9b3514"], shrubs: ["Çalı", "#ccbe26"],
    herbivores: ["Otçul", "#5ad9c3"], predators: ["Yırtıcı", "#ef5454"], bandits: ["Eşkıya", "#322337"]
  };
  const category = node => node.kind === "wood" ? "trees" : node.kind === "food" ? "shrubs" :
    node.tier === 1 ? "rocks" : "ores";
  const treeName = tier => harvest.items[harvest.treeWoodKinds[tier - 1]].name.replace(/^T\d+ | odunu$/g, "");
  for (const [key, value] of Object.entries(config.biomes)) input("biome").add(new Option(value.name, key));
  for (const [key, road] of Object.entries(config.terrain.roads)) input("roadType").add(new Option(road.name, key));
  for (const [key, name] of Object.entries(config.security)) input("security").add(new Option(name, key));
  for (let i = 1; i <= 8; i++) input("tier").add(new Option("T" + i, i));
  const animalTypes = ["herbivoresType", "predatorsType"];
  const fauna = window.KervanciFauna.species;
  for (const key of animalTypes) input(key).add(new Option("Otomatik", "auto"));
  for (const [id, def] of Object.entries(fauna)) {
    input(def.group + "Type").add(new Option(def.name + " · T" + def.tier + "+", id));
  }
  let lastTier;
  function filterSpecies() {
    lastTier = Number(input("tier").value);
    for (const key of animalTypes) {
      for (const opt of input(key).options) opt.disabled = fauna[opt.value]?.tier > lastTier;
      if (input(key).selectedOptions[0]?.disabled) input(key).value = "auto";
    }
  }
  for (const [key, [min, max]] of Object.entries(config.bounds)) Object.assign(input(key), { min, max });
  for (const [key, title] of Object.entries(config.densityLabels)) {
    const label = document.createElement("label");
    label.textContent = title;
    const slider = document.createElement("input");
    Object.assign(slider, { type: "range", min: 0, max: 100, name: key });
    const value = document.createElement("span");
    slider.oninput = () => { value.textContent = "%" + slider.value; };
    label.append(slider, value);
    find("#densities").append(label);
  }
  let options = test.settings, map = test.map, grid, backdrop, focus, fps = "…", restart = false;
  function fill(settings) {
    for (const key of ["name", "biome", "security", "roadType", ...animalTypes, ...Object.keys(config.bounds)]) input(key).value = settings[key];
    filterSpecies();
    for (const [key, value] of Object.entries(settings.density)) {
      input(key).value = value;
      input(key).oninput();
    }
  }
  function read() {
    if (!form.reportValidity()) throw new Error("Harita ayarlarını kontrol et.");
    const values = Object.fromEntries(new FormData(form));
    const density = {};
    for (const key of Object.keys(config.densityLabels)) density[key] = Number(values[key]);
    for (const key of Object.keys(config.bounds)) values[key] = Number(values[key]);
    const live = test.journey && options === test.settings ? { id: options.id, neighbors: options.neighbors } : {};
    return config.settings({ ...values, ...live, name: values.name.trim(), density, landmarks: options.landmarks });
  }
  function row(parent, label, value) {
    const el = document.createElement("div");
    el.className = "stat-line";
    const title = document.createElement("span"), amount = document.createElement("b");
    title.textContent = label;
    amount.textContent = value;
    el.append(title, amount);
    parent.append(el);
    return el;
  }
  const percent = fraction => "%" + (fraction * 100).toFixed(1).replace(".", ",");
  function report(ms) {
    set("#map-name", map.name);
    set("#map-info", "T" + map.tier + " · " + config.biomes[map.biome].name + " · " +
      map.width + " × " + map.height + " · Seed " + map.seed);
    const stats = find("#region-stats"), bars = find("#tier-bars"), trees = find("#tree-stats");
    const pop = find("#population-stats"), bands = find("#tier-bands");
    for (const el of [stats, bars, trees, pop, bands]) el.replaceChildren();
    const total = map.nodes.length;
    const count = key => map.nodes.filter(node => category(node) === key).length;
    row(stats, "Toplam kaynak", total);
    row(stats, "Ağaç", count("trees"));
    row(stats, "Kaya + maden", count("rocks") + " + " + count("ores") + " = " + (count("rocks") + count("ores")));
    row(stats, "Çalı", count("shrubs"));
    row(stats, "Su noktası", map.terrain.water.length);
    row(stats, "Uçurum", map.terrain.relief.length);
    row(stats, "Yürünebilir alan", percent(grid.ratio));
    row(stats, "Üretim", ms.toFixed(1).replace(".", ",") + " ms");
    row(stats, "FPS", fps).lastChild.id = "region-fps";
    const routes = find("#region-routes");
    routes.replaceChildren();
    for (const path of map.paths) {
      const line = row(routes, config.terrain.roads[path.type].name, path.width + " br");
      line.title = path.destination;
    }
    const byTier = Array(8).fill(0);
    for (const node of map.nodes) byTier[node.tier - 1]++;
    byTier.forEach((n, i) => {
      const line = row(bars, "T" + (i + 1), n);
      const bar = document.createElement("i");
      bar.style.background = tierColors[i];
      bar.style.width = 100 * n / (total || 1) + "%";
      const track = document.createElement("div");
      track.append(bar);
      line.children[0].after(track);
      row(trees, "T" + (i + 1) + " · " + treeName(i + 1), map.nodes.filter(node =>
        node.kind === "wood" && node.tier === i + 1).length);
    });
    row(bands, "Aralık", "Hedef / Gerçek");
    config.tierBands[Math.floor((map.tier - 1) / 2)].forEach((weight, i) => {
      if (!weight) return;
      const n = byTier[i * 2] + byTier[i * 2 + 1];
      row(bands, "T" + (2 * i + 1) + "–" + (2 * i + 2), "%" + weight + " / " + (total ? percent(n / total) : "—"));
    });
    const maximum = key => Math.round(map.width * map.height / 1e6 * config.limits[key] * map.density[key] / 100);
    const reasons = [];
    if (map.tier === 1 && maximum("ores")) reasons.push("Madenler T2’de başlar.");
    if (count("trees") < Math.min(config.maxTreesPerMap, maximum("trees"))) reasons.push("Ağaçlar için uygun alan sınırlı.");
    if (count("rocks") + count("shrubs") < maximum("rocks") + maximum("shrubs")) {
      reasons.push("T1 kaya ve çalı sayısı Tier hedefi ve boş alana göre sınırlandı.");
    }
    set("#tier-note", reasons.join(" "));
    reportAnimals();
  }
  function reportAnimals() {
    const pop = find("#population-stats");
    pop.replaceChildren();
    const animals = map.population.filter(p => p.type);
    const active = !restart && map === test.map ? test.herds.animals : null;
    row(pop, active ? "Canlı / toplam" : "Toplam hayvan", active ?
      active.filter(a => a.hp).length + " / " + animals.length : animals.length);
    row(pop, "Sürü sayısı", new Set(animals.map(a => a.herd).filter(h =>
      animals.filter(a => a.herd === h).length > 1)).size);
    for (const type of new Set(animals.map(a => a.type))) {
      const count = animals.filter(a => a.type === type).length;
      row(pop, fauna[type].name, active ? active.filter(a => a.hp && a.type === type).length + " / " + count : count);
    }
    const bandits = map.population.length - animals.length;
    row(pop, "Eşkıya", active ? test.bandits.filter(b => b.hp).length + " / " + bandits : bandits);
    row(pop, "Kamp / pusu", map.camps.length + " / " + map.population.filter(p => p.ambush).length);
  }

  function marker(x, y, radius, color, stroke, label) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (label) {
      ctx.fillStyle = "#231b16";
      ctx.font = "bold " + Math.round(radius * 1.5) + "px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x, y);
    }
  }
  function sprite(node) {
    if (node.kind === "wood") {
      const art = test.art.treeArtByTier.get(node.tier);
      const { image, rootX, rootY } = art.frames[0];
      if (!image.naturalWidth) return;
      const scale = art.scale * node.scale;
      ctx.save();
      ctx.translate(node.x, node.y + 19);
      ctx.scale(node.mirror ? -scale : scale, scale);
      ctx.drawImage(image, -rootX, -rootY);
      ctx.restore();
    } else {
      const { image } = test.art.resourceArt[node.kind];
      const { w, h } = harvest.kinds[node.kind];
      if (image.naturalWidth) ctx.drawImage(image, node.x - w / 2, node.y - h / 2, w, h);
    }
  }
  function draw() {
    if (!backdrop) return;
    ctx.drawImage(backdrop, 0, 0, map.width, map.height);
    if (mode.value) ctx.globalAlpha = .24;
    for (const node of [...map.nodes].sort((a, b) => a.y - b.y)) sprite(node);
    ctx.globalAlpha = 1;
    if (layers.has("collision")) {
      for (const s of [...map.terrain.water, ...map.terrain.relief]) {
        ctx.beginPath();
        s.points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#ff233f";
        ctx.stroke();
      }
    }
    if (layers.has("walk")) {
      ctx.fillStyle = "#72f5c147";
      ctx.fillRect(0, 0, map.width, map.height);
      ctx.fillStyle = "#731827c2";
      grid.cells.forEach((value, i) => {
        if (value !== 2) ctx.fillRect(i % grid.cols * grid.step, Math.floor(i / grid.cols) * grid.step, grid.step, grid.step);
      });
    }
    for (const node of map.nodes) {
      const { x, y, radius, tier } = node;
      if (layers.has("resource")) marker(x, y, 21, categories[category(node)][1], "#fff6d3");
      if (layers.has("tier")) marker(x, y - (layers.has("resource") ? 28 : 0), 18, tierColors[tier - 1], "#3b3222", tier);
      if (layers.has("collision")) marker(x, y, radius, "#c80d2940", "#ff233f");
    }
    if (layers.has("population")) {
      const centers = new Map();
      ctx.lineWidth = 2;
      for (const p of map.population) {
        const lead = centers.get(p.herd);
        if (lead) {
          ctx.strokeStyle = categories[p.group][1];
          ctx.beginPath(); ctx.moveTo(lead.x, lead.y); ctx.lineTo(p.x, p.y); ctx.stroke();
        } else if (p.herd) centers.set(p.herd, p);
      }
      for (const p of map.population) marker(p.x, p.y, 21, categories[p.group][1], "#fff6d3",
        p.type ? p.species[0] : "");
    }
    for (const gate of map.exits) {
      if (test.journey && map === test.map && !gate.to) continue;
      marker(gate.x, gate.y, 22, "#f7da99", "#5c4328", { east: "D", west: "B", north: "K", south: "G" }[gate.side]);
    }
    const symbols = { city: "Ş", village: "K", well: "S", oasis: "V" };
    for (const site of map.landmarks) marker(site.x, site.y, 20, "#ffefb8", "#5c4328", symbols[site.type]);
    const start = test.journey && !restart && map === test.map && test.current ? test.current :
      focus ? { x: focus.x - 35, y: focus.y } : (point || map.spawn);
    marker(start.x, start.y, 22, "#2b201f", "#ffedac");
    marker(start.x, start.y, 10, "#fff3ac", "#fff3ac");
    const key = find("#region-key");
    key.replaceChildren();
    function legend(label, color) {
      const el = document.createElement("span");
      el.textContent = label;
      el.style.setProperty("--dot", color);
      key.append(el);
    }
    legend("Başlangıç", "#fff3ac");
    if (mode.value === "surface") {
      for (const s of Object.values(config.terrain.surfaces)) legend(s.name, s.color);
    } else {
      legend("Su", "#6aafab");
      legend("Uçurum", "#82553c");
      if (mode.value === "height") { legend("Alçak", "#2a5651"); legend("Yüksek", "#f6c985"); }
      if (mode.value === "slope") { legend("Düz", "#439e7d"); legend("Dik", "#fd4127"); }
    }
    if (layers.has("resource")) for (const k of ["trees", "rocks", "ores", "shrubs"]) legend(...categories[k]);
    if (layers.has("population")) for (const k of ["herbivores", "predators", "bandits"]) legend(...categories[k]);
    if (layers.has("walk")) legend("Erişilebilir", "#72f5c1");
    if (layers.has("collision")) legend("Çarpışma", "#ff233f");
    if (!layers.size) legend(test.journey ? "K / G / D / B · Geçitler" : "B / D · Batı ve doğu", "#f7da99");
  }
  function preview(elapsed) {
    focus = map === test.map ? test.initialFocus : null;
    point = map === test.map ? test.initialPoint : null;
    grid = generator.walkability(map);
    backdrop = test.ground(map, 1600, mode.value);
    canvas.width = backdrop.width;
    canvas.height = backdrop.height;
    ctx.scale(canvas.width / map.width, canvas.height / map.height);
    fit();
    draw();
    report(elapsed);
    probe(map.spawn);
    note("Başlangıç için zemine veya bir kaynağın tabanına tıkla.");
  }
  function fit() {
    const box = canvas.parentElement;
    canvas.style.width = Math.min(box.clientWidth, box.clientHeight * map.width / map.height) + "px";
  }
  function generate(next) {
    if (test.journey) find("#play-region").textContent = "Ayrı dene ›";
    const start = performance.now();
    map = generator.generate(next, test.catalog);
    const elapsed = performance.now() - start;
    options = next;
    restart = true;
    fill(options);
    preview(elapsed);
  }
  function action(id, fn) {
    find(id).onclick = () => {
      try { fn(); } catch (error) { note(error.message); }
    };
  }
  function show() {
    if (panel.open || document.querySelector("dialog[open]")) return;
    if (test.journey && map !== test.map && !restart) {
      options = test.settings;
      map = test.map;
      fill(options);
      preview(test.elapsed);
    }
    if (test.journey && !restart) {
      find("#play-region").textContent = "Oyuna dön ›";
      draw();
    }
    reportAnimals();
    panel.showModal();
    fit();
  }
  open.onclick = show;
  panel.onkeydown = e => { if (e.code !== "F8") e.stopPropagation(); };
  window.addEventListener("keydown", e => {
    if (e.code !== "F8" || e.repeat) return;
    e.preventDefault();
    if (panel.open) panel.close();
    else show();
  });
  action("#close-region", () => panel.close());
  if (test.journey) {
    find("#enter-world").textContent = "Dünya haritası · F9";
    find("#play-region").textContent = "Oyuna dön ›";
    test.regionChanged = () => { restart = false; test.refreshRoute?.(); };
    form.addEventListener("input", () => { find("#play-region").textContent = "Ayrı dene ›"; });
    for (const control of [hour, party]) control.addEventListener("change", () => {
      find("#play-region").textContent = "Ayrı dene ›";
    });
    panel.addEventListener("click", event => {
      if (event.target === canvas || restart) find("#play-region").textContent = "Ayrı dene ›";
    });
  }
  action("#enter-world", () => {
    if (test.journey) {
      panel.close();
      test.openAtlas();
      return;
    }
    const url = new URL(location.href);
    url.search = new URLSearchParams({ haritaTest: "1", dunya: "1", grup: party.value, vakit: hour.value,
      etiket: test.labels ? "1" : "0" }).toString();
    location.replace(url.href);
  });
  action("#play-region", () => {
    const next = read();
    if (JSON.stringify(next) !== JSON.stringify(options)) generate(next);
    if (!restart && party.value === test.party && (hour.value === "gece") === test.night) return panel.close();
    const url = new URL(location.href);
    url.searchParams.delete("dunya");
    url.searchParams.set("ayar", JSON.stringify(options));
    url.searchParams.set("grup", party.value);
    url.searchParams.set("vakit", hour.value);
    url.searchParams.set("etiket", test.labels ? "1" : "0");
    if (point) url.searchParams.set("konum", point.x + "," + point.y);
    else url.searchParams.delete("konum");
    if (focus) url.searchParams.set("odak", focus.id);
    else url.searchParams.delete("odak");
    location.replace(url.href);
  });
  form.onsubmit = event => {
    event.preventDefault();
    try { generate(read()); } catch (error) { note(error.message); }
  };
  form.oninput = () => note("Ayarlar değişti. Önizlemeyi yenilemek için Harita Oluştur’a bas.");
  input("tier").onchange = () => {
    const key = input("biome").value;
    const predators = input("predators");
    if (Number(predators.value) === config.profileDensity(key, lastTier).predators) {
      predators.value = config.profileDensity(key, Number(input("tier").value)).predators;
      predators.oninput();
    }
    filterSpecies();
  };
  input("biome").onchange = () => {
    const biome = config.biomes[input("biome").value];
    if (["Sidr Vadisi", ...Object.values(config.biomes).map(b => b.name)].includes(input("name").value)) {
      input("name").value = biome.name;
    }
    for (const [key, value] of Object.entries(config.profileDensity(input("biome").value, lastTier))) {
      input(key).value = value;
      input(key).oninput();
    }
  };
  action("#new-seed", () => {
    input("seed").value = crypto.getRandomValues(new Uint32Array(1))[0];
    generate(read());
  });
  action("#same-seed", () => {
    generate(options);
    note("Aynı seed ve son üretilen ayarlar kullanıldı.");
  });
  action("#default-region", () => generate(config.settings()));
  action("#save-region", () => {
    localStorage.setItem(storageKey, JSON.stringify(read()));
    note("Ayarlar bu tarayıcıda oyun kaydından ayrı saklandı.");
  });
  action("#load-region", () => {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return note("Bu tarayıcıda kayıtlı harita ayarı yok.");
    generate(config.settings(JSON.parse(saved)));
    note("Kayıtlı ayarlar yüklendi ve harita üretildi.");
  });
  action("#export-region", () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(map, null, 2)], { type: "application/json" }));
    link.download = "hicaz-T" + map.tier + "-" + map.seed + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    note("Önizlemedeki temel harita JSON olarak dışa aktarıldı.");
  });
  for (const button of layerButtons) {
    button.setAttribute("aria-pressed", "false");
    button.onclick = () => {
      const key = button.dataset.layer;
      if (!layers.delete(key)) layers.add(key);
      button.setAttribute("aria-pressed", String(layers.has(key)));
      draw();
    };
  }
  mode.onchange = () => {
    backdrop = test.ground(map, 1600, mode.value);
    draw();
  };
  function probe({ x, y }) {
    const animal = animalAt(x, y);
    if (animal) {
      if (animal.group === "bandits") {
        set("#region-probe", "Eşkıya · " + (animal.ambush ? "Pusu" : "Nöbet") + " · " + config.risk[map.security].info);
        return;
      }
      const def = fauna[animal.type];
      set("#region-probe", "T" + animal.tier + " · " + animal.species + " · " +
        map.population.filter(p => p.herd === animal.herd).length + " birey · " +
        ({ day: "Gündüz", night: "Gece", both: "Gece ve gündüz" })[def.activity]);
      return;
    }
    const s = terrain.at(map, x, y);
    set("#region-probe", describe(s) + " · Yükseklik " + Math.round(s.height * 100) + "/100");
  }
  function coordinates(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: Math.round((event.clientX - rect.left) / rect.width * map.width),
      y: Math.round((event.clientY - rect.top) / rect.height * map.height) };
  }
  canvas.onpointermove = event => probe(coordinates(event));
  function animalAt(x, y) {
    return layers.has("population") && map.population.find(p => Math.hypot(p.x - x, p.y - y) < 31);
  }
  canvas.onclick = event => {
    const { x, y } = coordinates(event);
    const animal = animalAt(x, y);
    if (animal) {
      const towardCenter = Math.atan2(map.spawn.y - animal.y, map.spawn.x - animal.x);
      for (const distance of [190, 145, 110]) {
        for (let i = 0; i < 16; i++) {
          const theta = towardCenter + i * Math.PI / 8;
          const px = Math.round(animal.x + distance * Math.cos(theta));
          const py = Math.round(animal.y + distance * Math.sin(theta));
          if (!test.canStart(map, px, py) || map.population.some(p => Math.hypot(p.x - px, p.y - py) < 55)) continue;
          focus = null;
          point = { x: px, y: py };
          restart = true;
          note(animal.species + " seçildi. Haritada Dene ile " + distance + " birim yakınında başla.");
          draw();
          return;
        }
      }
      return note("Bu sürünün yakınında boş bir nokta seç.");
    }
    const node = map.nodes.find(n => Math.hypot(n.x - x, n.y - y) <= 35);
    if (!node && !test.canStart(map, x, y)) return note("Bu noktada durulamaz. Açık bir alan seç.");
    focus = node;
    point = node ? null : { x, y };
    restart = true;
    const name = focus?.kind === "wood" ? treeName(focus.tier) : harvest.items[focus?.kind]?.name;
    note(focus ? "T" + focus.tier + " · " + name + " seçildi. Haritada Dene ile yanında başla." :
      "Başlangıç · " + x + ", " + y + " · " + terrain.at(map, x, y).name);
    draw();
  };
  new ResizeObserver(fit).observe(canvas.parentElement);
  let frames = 0, last = performance.now();
  function measure(now) {
    frames++;
    if (now - last >= 1000) {
      fps = Math.round(frames * 1000 / (now - last));
      set("#region-fps", fps);
      last = now;
      frames = 0;
    }
    requestAnimationFrame(measure);
  }
  fill(options);
  preview(test.elapsed);
  if (test.error) note(test.error);
  if (!test.playing) show();
  window.addEventListener("load", draw, { once: true });
  requestAnimationFrame(measure);
})();
