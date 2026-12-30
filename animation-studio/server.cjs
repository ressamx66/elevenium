"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".png": "image/png", ".json": "application/json", ".jpg": "image/jpeg" };
const port = Number(process.env.PORT || 4173);

http.createServer((request, response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname); }
  catch { response.writeHead(400).end(); return; }
  if (pathname === "/") {
    response.writeHead(302, { Location: "/animation-studio/index.html" }).end();
    return;
  }
  const file = path.resolve(root, "." + pathname);
  const allowed = [path.join(root, "animation-studio"), path.join(root, "assets", "image"),
    path.join(root, "src", "games", "kervanci")];
  if (!allowed.some(dir => file.startsWith(dir + path.sep)) || !types[path.extname(file)]) {
    response.writeHead(403).end(); return;
  }
  fs.readFile(file, (error, data) => {
    if (error) { response.writeHead(404).end(); return; }
    response.writeHead(200, { "Content-Type": types[path.extname(file)] });
    response.end(data);
  });
}).listen(port, "127.0.0.1", () => console.log("Game Animation Studio: http://127.0.0.1:" + port));
