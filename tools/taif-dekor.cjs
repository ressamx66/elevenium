"use strict";

// Each cell of the six-column sprite sheet has a two-pixel transparent gutter.
// Anchor buildings and decorations at their ground contact.
module.exports = function drawTown(context, town, atlas) {
  const building = {
    inn: 0, market: 1, animals: 2, knifemaster: 3, spearmaster: 4, carpenter: 5,
    farrier: 6, swordmaster: 7, shieldmaster: 8, blacksmith: 9, jeweler: 10,
    fletcher: 11, hunter: 12, miner: 13, well: 14, mosque: 15
  };
  const props = {
    tower: [16, 1.12], tent: [17, .57], palms: [18, 1.08], rocks: [19, .62],
    shrub: [20, .76], grass: [21, .70], jars: [22, .85], bales: [23, .72],
    fruit: [24, .82], rug: [25, .55], wall: [26, .56], gate: [27, .9],
    trough: [28, .73], carpets: [29, .83]
  };

  function sprite(ctx, id, x, y, w, h) {
    ctx.drawImage(atlas, id % 6 * 256 + 2, Math.floor(id / 6) * 180 + 2, 252, 176, x, y, w, h);
  }
  function shade(ctx, x, y, w, h, strength) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "#48230f");
    g.addColorStop(1, "#562a1100");
    ctx.fillStyle = g;
    ctx.globalAlpha = strength;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function prop(ctx, kind, x, foot, width, flip = false) {
    const [id, ratio] = props[kind], h = Math.round(width * ratio);
    shade(ctx, x + width * .07, foot - h * .05, width * .63, width * .12, .52);
    ctx.save();
    ctx.translate(x, foot);
    if (flip) ctx.scale(-1, 1);
    if (width >= 61) {
      ctx.shadowOffsetX = width * .08;
      ctx.shadowOffsetY = width * .045;
      ctx.shadowBlur = 4;
      ctx.shadowColor = "#3d21105e";
    }
    sprite(ctx, id, -width / 2, -h, width, h);
    ctx.restore();
  }

  function rampart(ctx, { x, y, w, h }) {
    const upright = h > w, length = Math.max(w, h);
    const count = Math.round(length / 103), size = length / count;
    ctx.save();
    ctx.translate(x, y);
    if (upright) { ctx.translate(w, 0); ctx.rotate(Math.PI / 2); }
    const start = upright ? -24 : 9;
    const edge = ctx.createLinearGradient(0, start, 0, start + 52);
    edge.addColorStop(0, "#4a241000");
    edge.addColorStop(.48, "#4a241075");
    edge.addColorStop(1, "#4a241000");
    ctx.fillStyle = edge;
    ctx.fillRect(0, start, length, 52);
    ctx.fillStyle = "#9a6139";
    ctx.fillRect(0, 1, length, 29);
    for (let i = 0; i < count; i++) {
      sprite(ctx, props.wall[0], size * i - 1, upright ? -6 : -19, size + 2, upright ? 44 : 56);
    }
    ctx.restore();
  }

  // The leaves are folded back against the gateposts. Never paint across a passage.
  function gateLeaf(ctx, x, y, side, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.transform(side, -.34, 0, 1, 0, 0);
    const id = props.gate[0];
    ctx.drawImage(atlas, id % 6 * 256 + 2, Math.floor(id / 6) * 180 + 2, 126, 176, 0, -68, 39, 70);
    ctx.restore();
  }
  function fortifications(ctx, map, south, west) {
    for (const wall of map.walls) rampart(ctx, wall);
    for (const [x, y, w] of [
      [186,182,76],[1732,182,76],[186,465,61],[1733,465,61],
      [186,1158,62],[1733,1160,62],[186,1599,63],[1733,1490,58],
      [186,1757,77],[1733,1757,77],[540,1757,66],[1395,1757,66],
      [591,180,57],[1350,180,57]
    ]) prop(ctx, "tower", x, y, w);
    for (const [i, box] of south.entries()) {
      const x = box.x + box.w / 2;
      const side = i ? -1 : 1;
      prop(ctx, "tower", x - side * 20, box.y + box.h, 92);
      gateLeaf(ctx, x + side * 12, box.y + box.h - 4, side, 0);
    }
    for (const [exit, top, bottom, side] of [
      [map.exit, west[0].y + west[0].h, west[1].y, -1],
      [map.eastExit, map.walls[3].y + map.walls[3].h, map.walls[4].y, 1]
    ]) {
      const x = exit.x + (side < 0 ? -9 : 0);
      gateLeaf(ctx, x + 18 * side, top - 3, -side, side * Math.PI / 2);
      gateLeaf(ctx, x + 18 * side, bottom + 3, side, side * Math.PI / 2);
      prop(ctx, "tower", x, top + 6, 62);
      prop(ctx, "tower", x, bottom + 35, 60);
    }
  }

  function shop(ctx, place) {
    const { x, y, w, h, id } = place;
    if (!Object.hasOwn(building, id)) throw new Error("Missing Taif sprite: " + id);
    const cx = x + w / 2, foot = y + h;
    shade(ctx, cx + 6, foot - 4, w * .7, h * .24, .66);
    ctx.save();
    ctx.shadowOffsetX = 15;
    ctx.shadowOffsetY = 10;
    ctx.shadowBlur = 5;
    ctx.shadowColor = "#4c241a71";
    sprite(ctx, building[id], x, y, w, h);
    ctx.restore();
  }

  // Low clusters by foundations and walls, with the centre of every threshold clear.
  const groups = {
    palms: [[277,355,135],[613,417,96],[1264,390,140],[1664,417,95],
      [371,690,103],[1507,707,116],[350,1028,112],[1650,1088,142],
      [418,1341,119],[1490,1346,129],[254,1564,145],[1611,1622,148],
      [811,1655,102],[1180,1673,128],[75,571,129],[1835,1265,125]],
    tent: [[1573,614,148],[585,1658,149],[428,1208,114]],
    fruit: [[1572,421,87],[1296,449,80],[1153,558,94],[1268,1620,109]],
    carpets: [[1644,471,68],[312,413,73],[1076,532,60],[1355,1639,80]],
    trough: [[357,761,65],[343,1074,68],[707,1653,74],[1541,926,71]],
    bales: [[382,428,49],[592,431,52],[1444,576,63],[1519,766,62],
      [611,1043,51],[1266,1078,50],[505,1638,68],[1231,1652,56],[1504,1402,54]],
    rug: [[1170,388,94],[519,1222,87],[1419,1655,95],[260,915,67]],
    jars: [[553,416,31],[740,383,29],[1091,395,38],[1358,413,34],[1527,418,29],
      [1643,615,44],[592,761,35],[1093,562,34],[649,748,26],[824,756,29],
      [1067,767,29],[363,1201,38],[371,1412,38],[662,1415,31],[1093,1414,37],
      [511,1657,36],[1403,1657,32],[1230,1095,29],[1497,1085,32]],
    shrub: [[258,372,49],[1130,335,48],[1694,457,31],[357,643,47],[1518,691,49],
      [348,1010,47],[1515,1037,50],[560,1264,47],[1260,1342,38],[1631,1618,65],
      [780,1664,38],[1131,1659,56],[386,1362,50],[237,1523,44],[261,537,58]],
    rocks: [[234,380,55],[329,621,56],[1599,1084,69],[1680,1297,66],
      [232,1541,81],[756,1614,48],[1223,1682,46],[84,1484,97],[1809,497,102],
      [284,1037,49],[353,1335,45],[1478,1334,53],[1629,1642,63]]
  };
  function surroundings(ctx, map) {
    let seed = 701;
    const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    for (const { x, y, w, h } of map.walls) {
      for (let d = 23; d < Math.max(w, h) - 15; d += 32 + rand() * 69) {
        const side = rand() < .5 ? -1 : 1;
        const cx = w > h ? x + d : x + w / 2 + side * (30 + rand() * 12);
        const foot = h > w ? y + d : y + h / 2 + side * 28 + 16;
        prop(ctx, rand() < .55 ? "grass" : rand() < .5 ? "rocks" : "shrub", cx, foot, 21 + rand() * 34, rand() < .5);
      }
    }
    for (const { x, y, w, h } of map.places) {
      for (const side of [-1, 1]) {
        if (rand() < .72) prop(ctx, "grass", x + w / 2 + side * (w / 2 + 2), y + h - rand() * 48, 18 + rand() * 20);
      }
    }
    for (const [type, entries] of Object.entries(groups)) {
      for (const [x, y, width] of entries) prop(ctx, type, x, y, width, rand() > .5);
    }
  }

  surroundings(context, town);
  fortifications(context, town, town.gateTowers, town.westTowers);
  for (const place of town.places) shop(context, place);
};
