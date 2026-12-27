"use strict";

(() => {
  const test = window.KervanciMapTest;
  if (!test || test.expedition) return;
  const { state } = window.KervanciSave;
  const engine = window.KervanciEnvironment;
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "cevre-paneli.css";
  document.head.append(css);
  const open = document.createElement("button");
  open.id = "climate-open";
  open.title = "Çevre ve zaman · F7";
  open.classList.toggle("in-world", !!test.journey);
  const dialog = test.weatherPanel = document.createElement("dialog");
  dialog.id = "climate-panel";
  dialog.setAttribute("aria-labelledby", "climate-title");
  dialog.innerHTML = `
    <form>
      <header>
        <canvas aria-hidden="true" width="1456" height="240"></canvas>
        <div><small id="climate-region"></small><h2 id="climate-title">Çevre ve zaman</h2><p id="forecast"></p></div>
        <button id="climate-close" type="button" aria-label="Kapat">×</button>
      </header>
      <div class="climate-body">
        <div id="environment-stats"></div>
        <div class="climate-controls">
          <label>Hava<select name="weather"></select></label>
          <label>Çevre olayı<select name="event"></select></label>
          <label>Mevsim<select name="season"></select></label>
          <label>Saati ileri al<select name="hour">
            <option value="">Şimdiki saat</option><option value="6">06.00 · Şafak</option>
            <option value="12">12.00 · Öğle</option><option value="18">18.00 · Gün batımı</option>
            <option value="21">21.00 · Gece</option></select></label>
          <label>Saat hızı<select name="clockRate"><option value="1">Normal</option><option value="15">15 kat</option>
             <option value="60">60 kat</option><option value="300">300 kat</option></select></label>
          <label>Bir yürüyüş<select name="weight">
            <option value="1">1 geçiş</option><option value="50">50 geçiş</option><option value="200">200 geçiş</option>
            <option value="500">500 geçiş</option><option value="1000">1000 geçiş</option></select></label>
        </div>
        <div id="climate-tip"></div>
        <div class="trail-setting">
          <label><input name="trails" type="checkbox"> Dinamik patikalar</label><span id="trail-count"></span>
        </div>
        <div class="trail-key"><span>50 · Ezilmiş ot</span><span>200 · Patika</span>
          <span>500 · Toprak yol</span><span>1000 · Kervan yolu</span></div>
        <p class="climate-note">Yeni bir iz için mevcut yollardan çık. Hız ve geçiş çarpanları yalnızca bu oturumda geçerli.<span id="climate-save"></span></p>
      </div>
      <footer><button type="button" id="climate-auto">Doğal akışa dön</button><button id="climate-apply">Uygula ve dön</button></footer>
    </form>`;
  document.body.append(open, dialog);
  const el = s => dialog.querySelector(s);
  const form = el("form");
  const fields = form.elements;
  const header = el("canvas").getContext("2d");
  const pct = n => "%" + Math.round(n * 100);
  for (const [key, items] of [["weather", engine.weather], ["event", engine.events], ["season", engine.seasons]]) {
    const select = fields.namedItem(key);
    select.add(new Option("Otomatik", "auto"));
    for (const [id, value] of Object.entries(items)) select.add(new Option(value.name, id));
  }
  const pad = n => String(Math.floor(n)).padStart(2, "0");
  function scene(light, rain, sand) {
    const ctx = header;
    ctx.save();
    ctx.scale(2, 2);
    const sky = ctx.createLinearGradient(0, 0, 0, 120);
    const colors = light < .1 ? ["#142345", "#58738e", "#ad8890"] :
      rain ? ["#30464d", "#73817b", "#c8b38f"] : light < .9 || sand ? ["#613937", "#d7824b", "#f9cc7b"] :
        ["#639ba1", "#d5c999", "#ffe0a1"];
    sky.addColorStop(0, colors[0]); sky.addColorStop(.7, colors[1]); sky.addColorStop(1, colors[2]);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 728, 120);
    ctx.fillStyle = "#fff1cc";
    if (light < .1) for (let i = 0; i < 53; i++) ctx.fillRect(i * 131 % 728, i * i * 53 % 85, 1.2, 1.2);
    ctx.beginPath(); ctx.arc(550, 40 + Math.sin(light * Math.PI) * 26, 19, 0, 2 * Math.PI); ctx.fill();
    if (light < .1) {
      ctx.fillStyle = "#344969"; ctx.beginPath(); ctx.arc(558, 35, 18, 0, 2 * Math.PI); ctx.fill();
    }
    for (const i of [0, 1, 2]) {
      ctx.beginPath(); ctx.moveTo(0, 120);
      for (let x = 0; x <= 730; x += 5) {
        const y = 75 + i * 16 + 17 * Math.sin(.03 * x + i * 2) + Math.cos(x * .071) * 6 + Math.sin(x * .19) * (3 - i);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(730, 120); ctx.fillStyle = (light < .1 ? ["#434764","#333951","#1c2335"] :
        ["#b4744e", "#77503d", "#392e22"])[i]; ctx.fill();
    }
    if (rain || sand) {
      ctx.strokeStyle = "#ffedc580";
      ctx.beginPath();
      for (let i = 0; i < 110; i++) {
        const x = i * 171 % 728, y = i * i * 13 % 123;
        ctx.moveTo(x, y); ctx.lineTo(x + (rain ? -3 : 16), y + (rain ? 11 : -2));
      }
      ctx.stroke();
    }
    const shade = ctx.createLinearGradient(0, 0, 520, 0);
    shade.addColorStop(0, "#211e19ff"); shade.addColorStop(.5, "#211e19e3"); shade.addColorStop(1, "#211e1900");
    ctx.fillStyle = shade; ctx.fillRect(0, 0, 728, 120);
    ctx.restore();
  }
  function read() {
    return { weather: fields.weather.value, event: fields.namedItem("event").value, season: fields.season.value,
      clockRate: Number(fields.clockRate.value), weight: Number(fields.weight.value), trails: fields.trails.checked };
  }
  function skip() {
    if (!fields.hour.value) return 0;
    if (Number(fields.hour.value) * 60 === Math.floor(state.minute)) return 0;
    return (Number(fields.hour.value) * 60 - state.minute + 1440) % 1440;
  }
  function preview() {
    const prefs = read(), minute = test.environment.minute + skip();
    const f = engine.forecast(test.map, minute, prefs);
    const light = engine.daylight(minute);
    scene(light, f.kind === "rain", f.kind === "sand");
    fields.weight.disabled = !prefs.trails;
    el("#climate-region").textContent = test.map.name + "  ·  Gün " + (1 + Math.floor(minute / 1440)) + "  ·  " +
      pad(minute / 60 % 24) + "." + pad(minute % 60);
    el("#forecast").textContent = f.season.name + "  ·  " + f.name + "  ·  " + engine.events[f.event].name;
    const info = f.event === "rocks" && !test.map.terrain.relief.length ?
      "Bu bölgede uçurum yok. Kaya düşmesini dağlık arazide dene." : engine.events[f.event].tip;
    el("#climate-tip").textContent = "Görüş " + pct(f.sight * (.7 + .3 * light)) + "   ·   Hız " + pct(f.speed) +
      "   ·   Su tüketimi " + pct(f.thirst) + "\n" + info;
  }
  function populate(prefs) {
    for (const [key, value] of Object.entries(prefs)) {
      if (key === "trails") fields.trails.checked = value;
      else fields.namedItem(key).value = value;
    }
    fields.hour.value = "";
    preview();
  }
  function show() {
    if (document.querySelector("dialog[open]")) return;
    window.dispatchEvent(new Event("blur"));
    const env = test.environment;
    env.refresh();
    const { water, forage, pressure } = env.ecology;
    const live = test.herds.animals.filter(a => a.hp).length;
    el("#environment-stats").innerHTML = [["Su rezervi", test.map.terrain.water.length ? pct(water / 100) : "Kaynak yok"],
      ["Otlak", pct(forage / 100)], ["Av baskısı", pct(pressure / 100)], ["Canlı hayvan", live + " / " + test.herds.animals.length]]
      .map(([label, value]) => "<div>" + label + "<b>" + value + "</b></div>").join("");
    el("#climate-save").textContent = test.journey ? " Geçen zaman ve bıraktığın izler kaydolur." : "";
    el("#trail-count").textContent = "Burada " + (test.current?.passes || 0) + " geçiş";
    populate(test.climate);
    dialog.showModal();
  }
  form.onchange = preview;
  form.onsubmit = e => {
    e.preventDefault();
    Object.assign(test.climate, read());
    test.advanceClock(skip());
    test.environment.configure();
    test.store?.();
    dialog.close();
    status();
  };
  el("#climate-auto").onclick = () => {
    populate({ weather: "auto", event: "auto", season: "auto", clockRate: 1, weight: 1, trails: true });
    form.requestSubmit();
  };
  el("#climate-close").onclick = () => dialog.close();
  open.onclick = show;
  function status() {
    const env = test.environment, f = env.conditions;
    const event = f.event !== "none" ? " · " + engine.events[f.event].name : "";
    const rate = test.climate.clockRate > 1 ? " · " + test.climate.clockRate + "×" : "";
    const text = (window.KervanciMounts.periodAt(state.minute) === "night" ? "☾ " : "☀ ") + f.name + event + rate + " · F7";
    if (open.textContent !== text) open.textContent = text;
  }
  window.addEventListener("keydown", event => {
    if (event.code === "F7" && !event.repeat) {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else if (test.panel.open) { test.panel.close(); show(); }
      else show();
    } else if (!dialog.open) return;
    event.stopImmediatePropagation();
  }, true);
  status();
  setInterval(status, 500);
})();
