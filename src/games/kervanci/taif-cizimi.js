"use strict";

window.KervanciTaifArt = (() => {
  // Small engraved pictograms share the same warm brass ink as the lettering.
  const emblems = {
    inn: "M-8 5V-5M8 5V-1H-8M-8 2H8M-5 -2V-4H-2V-2",
    market: "M-8 -2L-5 -7H5L8 -2Q6 2 3 -1Q0 2 -3 -1Q-6 2 -8 -2M-6 0V6H6V0M-6 3H6",
    animals: "M-6 7L-5 2L-8 1L-4 -5L-5 -8L1 -6Q7 -4 7 7H-1L1 1L-3 2",
    knifemaster: "M-6 6L-2 2M-4 0L0 4M-2 2L6 -7Q8 -2 0 3",
    spearmaster: "M-7 7L4 -4M2 -3L7 -7L5 -1Z",
    carpenter: "M-7 6L5 -6M-2 -6L5 1L8 -4L3 -8Z",
    farrier: "M-3 -7H-6C-13 12 13 12 6 -7H3C8 7 -8 7 -3 -7Z",
    swordmaster: "M-6 7L-3 4M-6 1L0 7M-4 3L4 -6L7 -7L6 -3L-2 5Z",
    shieldmaster: "M0 -7L7 -5Q7 4 0 8Q-7 4 -7 -5ZM0 -6V6",
    blacksmith: "M-8 -4H8Q7 0 3 0L2 4L5 6H-5L-2 4L-3 0Q-7 0 -8 -4Z",
    jeweler: "M-8 -2L-4 -6H4L8 -2L0 7ZM-8 -2H8M-3 -2L0 6L3 -2L0 -6Z",
    fletcher: "M-5 -7Q12 0 -5 7ZM-8 0H8L5 -3M8 0L5 3",
    hunter: "M0 7V-2M0 2L-6 -2L-8 -7M0 2L6 -2L8 -7M-4 -1V-6M4 -1V-6",
    miner: "M-6 7L4 -5M-3 -7Q5 -7 7 3L2 -2Z",
    well: "M0 -8Q12 6 0 7Q-12 6 0 -8ZM-3 1L-2 3",
    mosque: "M-6 7V-1Q-6 -4 0 -7Q6 -4 6 -1V7ZM-2 7V2Q0 -2 2 2V7"
  };
  const boards = new Map();
  function board(label, id, big = false) {
    if (boards.has(label)) return boards.get(label);
    const tile = document.createElement("canvas");
    const c = tile.getContext("2d");
    const font = big ? "bold 21px Georgia, serif" : "bold 16px Georgia, serif";
    c.font = font;
    const w = Math.ceil(c.measureText(label).width / 2) * 2 + (id ? 56 : 38), h = big ? 36 : 28;
    tile.width = w * 2;
    tile.height = (h + 5) * 2;
    c.scale(2, 2);
    c.font = font;
    const plank = new Path2D();
    plank.moveTo(3, 1); plank.lineTo(w - 5, 1); plank.lineTo(w - 1, 5);
    plank.lineTo(w - 2, h - 2); plank.lineTo(w - 6, h); plank.lineTo(4, h);
    plank.lineTo(1, h - 4); plank.closePath();
    const wood = c.createLinearGradient(0, 0, 0, h);
    wood.addColorStop(0, "#95603a"); wood.addColorStop(.22, "#61391f");
    wood.addColorStop(.8, "#422317"); wood.addColorStop(1, "#764827");
    c.fillStyle = wood;
    c.shadowColor = "#3215039c"; c.shadowOffsetY = 4; c.shadowBlur = 4;
    c.fill(plank); c.shadowColor = "transparent";
    c.strokeStyle = "#3f2216"; c.lineWidth = 1.5; c.stroke(plank);
    c.fillStyle = "#c89859"; c.fillRect(5, 2, w - 11, 1);
    c.fillRect(6, h - 3, w - 12, .8);
    for (const x of [8, w - 8]) {
      c.beginPath(); c.arc(x, h / 2, 1.8, 0, 2 * Math.PI); c.fill();
    }
    if (id) {
      c.save(); c.translate(23, h / 2);
      c.strokeStyle = "#efbb69"; c.lineJoin = c.lineCap = "round";
      c.stroke(new Path2D(emblems[id])); c.restore();
    }
    c.textAlign = "center";
    c.fillStyle = "#ffedc4";
    c.fillText(label, w / 2 + (id ? 10 : 0), h / 2 + (big ? 7 : 5.5));
    boards.set(label, tile);
    return tile;
  }
  function sign(ctx, label, x, y, id, big) {
    const image = board(label, id, big);
    ctx.drawImage(image, x - image.width / 4, y - image.height / 4, image.width / 2, image.height / 2);
  }
  function directions(upper, lower) {
    const post = document.createElement("canvas");
    post.width = 344; post.height = 150;
    const ctx = post.getContext("2d");
    ctx.scale(2, 2);
    const x = 86, y = 70;
    ctx.fillStyle = "#4d30164d";
    ctx.beginPath(); ctx.ellipse(x + 6, y, 14, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#4e2a15"; ctx.fillRect(x - 4, y - 64, 8, 64);
    ctx.fillStyle = "#a26735"; ctx.fillRect(x - 3, y - 64, 2, 64);
    ctx.save(); ctx.translate(x, y - 51); ctx.scale(.84, .84);
    ctx.rotate(-.045); sign(ctx, "← " + upper, -6, 0);
    ctx.rotate(.09); sign(ctx, lower + " →", 5, 31);
    ctx.restore();
    return post;
  }

  let posts;
  function prepare(map) {
    posts = [
      [1012, 605, directions("Hancı", "Pazar")],
      [884, 915, directions("Hayvan Pazarı", window.KervanciTaifWorld ? "Çayırlar" : "Evler")],
      [1051, 1244, directions("Kuyumcu", "Madenci")]
    ];
    for (const place of map.places) board(place.name, place.id);
    board("Taif Kapısı", null, true);
    board(map.exit.name);
    board(map.eastExit.name);
  }
  function wayfinding(ctx, map, expedition, inView) {
    for (const [x, y, post] of posts) {
      if (inView(x, y, 90)) ctx.drawImage(post, x - 86, y - 70, 172, 75);
    }
    if (inView(map.gate.x - 204, map.gate.y, 110)) {
      sign(ctx, "Taif Kapısı", map.gate.x - 204, map.gate.y + 14, null, true);
    }
    if (!expedition) {
      if (inView(map.exit.x, map.exit.y, 170)) sign(ctx, map.exit.name, map.exit.x + 82, map.exit.y - 54);
      if (inView(map.eastExit.x, map.eastExit.y, 170)) sign(ctx, map.eastExit.name, map.eastExit.x - 81, map.eastExit.y - 55);
    }
  }

  function threshold(ctx, place) {
    const { x, y, w, h, id } = place;
    const well = id === "well";
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h + (well ? -7 : 8), well ? 44 : 40, well ? 21 : 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe78942"; ctx.fill();
    ctx.strokeStyle = "#ffefab"; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  // Keep names legible above the night overlay without covering a passing player.
  function label(ctx, place, player) {
    const { x, y, w, id, name } = place;
    const center = x + w / 2;
    ctx.save();
    if (Math.abs(player.x - center) < 98 && Math.abs(player.y - y - 6) < 56) ctx.globalAlpha = .32;
    sign(ctx, name, center, y - 13, id);
    ctx.restore();
  }
  return { prepare, wayfinding, threshold, label, sign };
})();
