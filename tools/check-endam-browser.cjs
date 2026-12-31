// Local Chrome smoke test. Run from the project root with Node 22+.
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");

function browserProbe() {
  window.addEventListener("load", () => {
    const result = document.createElement("pre");
    result.id = "endam-browser-result";
    try {
      const h = window.KervanciKaynak;
      if (!h) throw Error("Game did not initialize");
      h.addItem("wood1", 2); h.addItem("featherQuail");
      document.querySelector("#bag-dialog").showModal();
      document.querySelector("#endam-crafting").open = true;
      document.querySelector("#endam-crafting").dispatchEvent(new Event("toggle"));
      const buttons = () => document.querySelectorAll(".endam-row button");
      if (buttons().length !== 8) throw Error("Missing recipe buttons");
      for (let i = 0; i < 4; i++) {
        if (buttons()[i].disabled) throw Error("Disabled recipe " + i);
        buttons()[i].click();
      }
      if (h.count("endam1") !== 5) throw Error("Incorrect output");
      h.addItem("wood1", 30);
      const shieldPanel = document.querySelector("#shield-self-crafting");
      shieldPanel.open = true;
      shieldPanel.dispatchEvent(new Event("toggle"));
      const craftShield = shieldPanel.querySelector('[data-action="craft"]');
      if (craftShield.disabled) throw Error("Personal shield unavailable");
      craftShield.click();
      if (h.count("shield1") !== 1) throw Error("Personal shield not crafted");
      if (document.querySelectorAll("#arrow-market-grid article").length !== 8) throw Error("Missing market items");
      const workshop = window.KervanciWorkshop.mount({
        panel: document.querySelector("#workshop-panel"), harvest: h, state: window.KervanciSave.state,
        getCargo: () => [], onChange() {}, tracker: { isTracked: () => false, track() {} }
      });
      for (const [shop, recipe] of [["blacksmith", "arrowTip3"], ["jeweler", "arrowTip7"],
        ["carpenter", "arrowShaft3"], ["fletcher", "endam3"]]) {
        workshop.open(shop);
        if (!workshop.focus(recipe)) throw Error("Missing workshop recipe " + recipe);
      }
      result.textContent = "ENDAM_BROWSER_PASS";
    } catch (error) { result.textContent = "ENDAM_BROWSER_FAIL " + error.message; }
    document.body.append(result);
  });
}

async function main() {
  const chrome = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
  if (!fs.existsSync(chrome)) throw Error("Set CHROME_PATH to a Chrome executable.");
  const root = process.cwd();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "endam-check-"));
  const server = http.createServer((req, res) => {
    const file = path.resolve(root, "." + decodeURIComponent(req.url.split("?")[0]));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile())
      return res.writeHead(404).end();
    const type = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
      ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
      ".svg": "image/svg+xml" }[path.extname(file)];
    if (type) res.setHeader("Content-Type", type);
    if (file.endsWith(path.join("kervanci", "index.html"))) {
      const probe = "<script>(" + browserProbe.toString() + ")();</script>";
      return res.end(fs.readFileSync(file, "utf8").replace("</body>", probe + "</body>"));
    }
    fs.createReadStream(file).pipe(res);
  });
  try {
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    const url = "http://127.0.0.1:" + server.address().port + "/src/games/kervanci/index.html";
    const output = await new Promise((resolve, reject) => {
      const flags = process.env.CHROME_NO_SANDBOX === "1" ? ["--no-sandbox"] : [];
      const child = spawn(chrome, [...flags, "--headless=new", "--disable-gpu", "--disable-extensions", "--no-first-run",
        "--disable-background-networking", "--user-data-dir=" + profile, "--dump-dom",
        "--virtual-time-budget=5000", url], { windowsHide: true, stdio: ["ignore", "pipe", "ignore"] });
      let html = "";
      const timer = setTimeout(() => { child.kill(); reject(Error("Chrome timed out")); }, 45000);
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", data => { html += data; });
      child.on("error", reject);
      child.on("close", code => { clearTimeout(timer); code ? reject(Error("Chrome exit " + code)) : resolve(html); });
    });
    const result = output.match(/<pre id="endam-browser-result">([^<]*)<\/pre>/)?.[1];
    assert.equal(result, "ENDAM_BROWSER_PASS", result || "Browser probe did not run");
    console.log("Endam inventory browser smoke test passed.");
  } finally {
    server.close();
    if (path.dirname(profile) === os.tmpdir() && path.basename(profile).startsWith("endam-check-"))
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
