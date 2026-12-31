// Run from the project root. Set CHROME_PATH if Chrome is installed elsewhere.
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");

function probe() {
  window.addEventListener("load", () => {
    const result = document.createElement("pre");
    result.id = "field-test-result";
    try {
      const h = window.KervanciKaynak;
      const panel = document.querySelector("#tool-self-crafting");
      h.addItem("wood1", 15);
      document.querySelector("#bag-dialog").showModal();
      panel.open = true;
      panel.dispatchEvent(new Event("toggle"));
      const buttons = panel.querySelectorAll("button");
      if (buttons.length < 2 || buttons[0].disabled) throw Error("T1 buttons unavailable");
      buttons[0].click();
      if (!h.count("axe")) throw Error("T1 craft failed");
      document.querySelector("#bag-dialog").close();
      window.__fieldTest.goToDoor();
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyE", key: "e", bubbles: true }));
      const dialog = document.querySelector("#place-dialog");
      if (!dialog.open || document.querySelector("#workshop-panel").dataset.shop !== "fieldworkshop")
        throw Error("E did not open tent");
      const cards = document.querySelectorAll('#workshop-panel [data-recipe-id]');
      if (![...cards].some(card => card.dataset.recipeId === "axe2") ||
          ![...cards].some(card => card.dataset.recipeId === "pickaxe2")) throw Error("T2 recipes missing");
      for (const kind of ["sword2", "spear2", "knife2", "bow2", "shield2"])
        if (![...cards].some(card => card.dataset.recipeId === kind)) throw Error(kind + " missing");
      h.addItem("wood2", 30);
      const deposit = document.querySelector('[data-action="axe2 Malzeme teslim et"]');
      if (!deposit || deposit.disabled) throw Error("Deposit unavailable");
      deposit.click();
      if (h.toolOrders.axe2?.wood2 !== 30) throw Error("Deposit failed");
      dialog.close();
      window.__fieldTest.openHunter();
      const lassoCard = document.querySelector('#workshop-panel [data-recipe-id="lasso"]');
      if (!lassoCard || !lassoCard.textContent.includes("Yabani Hurma Çalısı lifi")) throw Error("Hunter recipe missing");
      result.textContent = "FIELD_TEST_PASS";
    } catch (error) { result.textContent = "FIELD_TEST_FAIL " + error.message; }
    document.body.append(result);
  });
}

async function run(route) {
  const chrome = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
  const root = process.cwd(), profile = fs.mkdtempSync(path.join(os.tmpdir(), "field-test-"));
  const server = http.createServer((req, res) => {
    const file = path.resolve(root, "." + decodeURIComponent(req.url.split("?")[0]));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile())
      return res.writeHead(404).end();
    const type = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
      ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg" }[path.extname(file)];
    if (type) res.setHeader("Content-Type", type);
    if (file.endsWith(path.join("kervanci", "index.html")))
      return res.end(fs.readFileSync(file, "utf8").replace("</body>", "<script>(" + probe.toString() + ")();</script></body>"));
    if (file.endsWith(path.join("kervanci", "cami.js"))) {
      // Seed the same rural world shape normally created by entering the route.
      const seed = `const { state } = book;
  state.world = { map: "rural", position: null, quick: Array(8).fill(null),
    bag: Array(15).fill(null), selected: 0, nodes: [], treeDrops: [], dirhemDrops: [] };`;
      return res.end(fs.readFileSync(file, "utf8").replace("const { state } = book;", seed));
    }
    if (file.endsWith(path.join("kervanci", "kervanci.js"))) {
      const hook = `
  window.__fieldTest = { openHunter() {
    openWorkshop({ id: "hunter", name: "Avcı Dükkânı", description: "" });
  }, goToDoor() {
    const p = currentFieldTent();
    if (!p) throw Error("Tent missing");
    Object.assign(player, { x: p.x + p.w / 2, y: p.y + p.h + 25 });
    update(0, performance.now());
  } };
  `;
      return res.end(fs.readFileSync(file, "utf8").replace("  function update(dt, now) {", hook + "  function update(dt, now) {"));
    }
    fs.createReadStream(file).pipe(res);
  });
  try {
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    const url = "http://127.0.0.1:" + server.address().port + "/src/games/kervanci/index.html?" + route + "=1";
    const html = await new Promise((resolve, reject) => {
      const flags = process.env.CHROME_NO_SANDBOX === "1" ? ["--no-sandbox"] : [];
      const child = spawn(chrome, [...flags, "--headless=new", "--disable-gpu", "--disable-extensions",
        "--no-first-run", "--disable-background-networking", "--user-data-dir=" + profile,
        "--dump-dom", "--virtual-time-budget=5000", url], { windowsHide: true, stdio: ["ignore", "pipe", "ignore"] });
      let output = "";
      const timer = setTimeout(() => { child.kill(); reject(Error("Chrome timed out")); }, 60000);
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", chunk => { output += chunk; });
      child.on("error", reject);
      child.on("close", code => { clearTimeout(timer); code ? reject(Error("Chrome exit " + code)) : resolve(output); });
    });
    const result = html.match(/<pre id="field-test-result">([^<]*)<\/pre>/)?.[1];
    assert.equal(result, "FIELD_TEST_PASS", result || "Browser probe did not run");
    console.log(route + ": T1 craft, E interaction, T2 recipes and deposit passed.");
  } finally {
    server.close();
    if (path.dirname(profile) === os.tmpdir() && path.basename(profile).startsWith("field-test-"))
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
run("kirsal2").then(() => run("kirsal3")).catch(error => { console.error(error); process.exitCode = 1; });
