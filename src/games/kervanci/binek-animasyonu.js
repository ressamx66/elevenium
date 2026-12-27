"use strict";

(() => {
  const turnDuration = 120;

  // Clockwise from north. Each row includes the saddle, harness and muzzle
  // in the source art, then the lower-leg outlines for the walking cycle.
  const unmountedArt = {
    donkey: {
      file: "Tarihî Hicaz Eşeği Sprite Sayfası.png", height: 66,
      tops: [33, 27, 40, 65, 483, 486, 484, 474],
      anchors: [
        [202,159, 204,212, 202,130], [590,174, 552,225, 719,168],
        [1060,173, 975,211, 1272,194], [1524,163, 1466,221, 1655,224],
        [199,624, 202,627, 203,655], [666,605, 731,649, 531,649],
        [1125,621, 1220,660, 930,642], [1580,619, 1645,675, 1460,618]
      ],
      frames: [
        [147,265,421,319, [165,204,243],[165,204,245],[165,204,245]],
        [535,741,428,317, [542,573,603,639,692],[542,568,601,639,692],[542,562,605,642,696]],
        [941,1297,420,310, [956,986,1045,1135,1184],[948,987,1045,1138,1190],[948,995,1045,1143,1190]],
        [1441,1684,421,322, [1452,1496,1542,1590,1626],[1452,1496,1542,1593,1630],[1452,1496,1542,1598,1633]],
        [143,263,862,752, [163,203,242],[163,203,241],[163,203,242]],
        [505,757,861,745, [553,595,634,699,752],[553,595,634,698,752],[553,595,635,699,752]],
        [908,1260,858,749, [1011,1050,1100,1197,1258],[1010,1052,1100,1193,1258],[1009,1052,1100,1191,1258]],
        [1437,1672,870,756, [1499,1543,1587,1632,1672],[1499,1543,1587,1631,1672],[1499,1543,1587,1633,1672]]
      ]
    },
    horse: {
      file: "at-saydam.png", height: 76,
      tops: [7, 56, 70, 80, 503, 499, 498, 487],
      anchors: [
        [184,164, 186,218, 185,145], [575,168, 514,230, 715,164],
        [1035,181, 933,219, 1280,178], [1525,181, 1456,228, 1680,206],
        [182,628, 183,614, 182,635], [645,606, 734,652, 485,613],
        [1126,617, 1229,658, 884,609], [1567,613, 1655,676, 1442,591]
      ],
      frames: [
        [114,260,434,375, [140,185,230],[140,185,230],[140,185,230]],
        [446,735,444,324, [481,533,577,637,693],[476,535,577,637,693],[471,541,578,639,697]],
        [862,1309,437,332, [900,973,1056,1140,1183],[900,964,1055,1140,1183],[900,975,1062,1144,1183]],
        [1407,1705,444,335, [1453,1513,1578,1623,1673],[1453,1512,1579,1628,1673],[1453,1518,1582,1631,1673]],
        [114,252,874,758, [142,183,224],[142,183,224],[142,183,224]],
        [464,777,875,752, [525,553,606,663,731],[525,557,606,664,731],[524,559,606,665,731]],
        [862,1312,869,751, [963,1024,1088,1195,1264],[965,1022,1090,1195,1264],[961,1024,1090,1197,1264]],
        [1417,1716,879,756, [1483,1532,1574,1626,1678],[1483,1534,1574,1631,1678],[1483,1534,1574,1630,1678]]
      ]
    },
    camel: {
      file: "İki sırada sekiz binicisiz deve.png", height: 83,
      tops: [95, 92, 102, 124, 554, 564, 547, 537],
      anchors: [
        [218,151, 220,210, 218,128], [621,142, 556,232, 754,128],
        [1069,141, 957,235, 1265,131], [1517,140, 1457,232, 1647,164],
        [220,570, 220,641, 220,629], [657,594, 721,687, 518,621],
        [1101,586, 1213,687, 912,580], [1569,584, 1633,686, 1444,575]
      ],
      frames: [
        [161,279,420,318, [179,223,263],[179,223,263],[179,223,263]],
        [542,771,423,313, [544,575,615,656,706],[544,574,615,656,706],[544,579,615,656,706]],
        [931,1290,412,310, [934,975,1048,1103,1167],[934,974,1048,1104,1167],[934,987,1048,1108,1167]],
        [1431,1670,415,311, [1431,1473,1522,1549,1595],[1431,1473,1521,1549,1595],[1431,1475,1519,1553,1595]],
        [149,287,868,764, [170,218,266],[170,218,266],[170,218,266]],
        [493,746,867,752, [554,606,641,698,746],[554,606,641,702,746],[554,606,641,700,746]],
        [888,1249,855,744, [993,1056,1100,1197,1249],[993,1057,1100,1199,1249],[993,1057,1100,1202,1249]],
        [1420,1667,868,755, [1474,1535,1583,1627,1667],[1474,1537,1583,1630,1667],[1474,1537,1583,1628,1667]]
      ]
    }
  };

  // Each sheet has eight unique paintings, clockwise from north. The cells
  // aren't evenly spaced. Coordinates below are in the original 1774x887 art:
  // left, right, ground, leg joint Y, then leg boundaries at joint, shin and hoof.
  const mountedArt = {
    donkey: {
      file: "Sekiz yönlü eşek ve binici sprite sayfası.png", height: 92,
      anchors: [
        [201,179, 201,232, 201,157], [585,183, 533,264, 708,201],
        [1060,188, 962,241, 1251,212], [1528,193, 1465,249, 1656,242],
        [199,626, 201,635, 201,692], [646,649, 714,691, 518,685],
        [1107,649, 1214,705, 932,665], [1548,634, 1640,710, 1458,644]
      ],
      frames: [
        [126,275,422,319, [163,202,242],[158,203,245],[158,202,246]],
        [512,735,428,301, [515,551,594,628,670],[512,546,585,628,678],[512,549,589,631,685]],
        [936,1285,422,337,[959,990,1065,1129,1178],[950,995,1065,1127,1180],[939,1000,1065,1143,1188]],
        [1442,1687,424,318,[1461,1495,1550,1589,1630],[1453,1499,1550,1587,1634],[1450,1504,1555,1598,1642]],
        [121,283,878,762, [161,202,245],[158,202,245],[158,202,245]],
        [491,737,879,773,[540,590,633,685,723],[536,591,631,684,734],[534,586,630,679,737]],
        [898,1253,876,786,[1003,1053,1115,1198,1240],[1000,1055,1113,1197,1241],[992,1045,1111,1187,1246]],
        [1434,1677,883,753, [1490,1546,1586,1628,1675],[1484,1546,1590,1641,1676],[1481,1542,1590,1634,1676]]
      ]
    },
    horse: {
      file: "Sekiz yönlü beyaz atlı sprite seti.png", height: 101,
      anchors: [
        [201,176, 199,233, 202,160], [566,178, 495,255, 715,169],
        [1052,188, 917,244, 1269,186], [1522,183, 1434,247, 1654,209],
        [202,618, 202,618, 202,658], [645,650, 737,696, 509,641],
        [1114,639, 1251,690, 910,633], [1540,638, 1654,699, 1452,615]
      ],
      frames: [
        [122,281,425,340, [162,202,241],[158,202,244],[156,202,246]],
        [465,740,436,326,[509,538,596,634,682],[514,535,590,630,682],[513,546,596,635,683]],
        [879,1295,426,324,[940,980,1071,1138,1181],[930,980,1072,1129,1186],[922,987,1071,1141,1192]],
        [1412,1686,436,329,[1469,1500,1556,1645],[1456,1504,1561,1644],[1455,1510,1570,1651]],
        [121,283,881,776, [157,202,246],[157,202,246],[157,202,246]],
        [476,771,879,769,[530,610,673,711],[532,610,672,720],[532,604,666,721]],
        [883,1310,874,775,[991,1041,1108,1210,1249],[988,1044,1107,1205,1257],[985,1035,1106,1193,1264]],
        [1427,1705,881,776,[1485,1534,1571,1633,1660],[1486,1536,1582,1634,1660],[1474,1531,1578,1628,1666]]
      ]
    },
    camel: {
      file: "Sekiz yönlü deve binicisi sprite seti.png", height: 106,
      anchors: [
        [220,149, 223,207, 222,142], [610,156, 563,233, 749,126],
        [1056,157, 955,231, 1260,133], [1508,169, 1448,227, 1644,157],
        [220,575, 218,629, 221,620], [646,616, 714,686, 521,602],
        [1094,605, 1215,683, 914,579], [1554,601, 1641,681, 1447,566]
      ],
      frames: [
        [145,301,418,290, [173,223,274],[172,223,274],[170,223,274]],
        [538,775,421,284, [540,580,624,659,705],[539,573,610,655,710],[533,574,616,661,713]],
        [925,1293,410,322,[930,972,1046,1110,1162],[929,974,1046,1109,1166],[926,987,1046,1119,1172]],
        [1424,1674,413,284, [1426,1469,1509,1552,1603],[1426,1471,1517,1546,1595],[1425,1474,1520,1554,1597]],
        [135,304,866,725, [166,219,274],[162,219,274],[160,219,274]],
        [487,750,864,726, [548,603,651,700,749],[548,603,650,707,749],[546,595,640,696,749]],
        [882,1257,853,754,[1004,1060,1132,1207,1245],[1004,1064,1131,1208,1255],[991,1057,1123,1191,1255]],
        [1417,1670,866,737, [1477,1536,1581,1628,1669],[1475,1540,1590,1640,1669],[1473,1535,1585,1629,1669]]
      ]
    }
  };

  function createFrame(sheet, art, index, rig) {
    const [left, right, bottom, joint, upper, middle, lower] = art.frames[index];
    const top = art.tops?.[index] ?? (index < 4 ? 0 : 444);
    const image = document.createElement("canvas");
    const w = image.width = right - left, h = image.height = bottom - top;
    const visibleHeight = Math.min(h, sheet.naturalHeight - top);
    image.getContext("2d").drawImage(sheet, left, top, w, visibleHeight, 0, 0, w, visibleHeight);
    // Head-on and rear artwork is narrower than the diagonal poses.
    const straight = index === 0 || index === 4;
    const height = art.height * (straight ? 1.08 : 1);
    const width = w * art.height / h * (straight ? 1.22 : 1);
    const view = { width, height };
    const x = value => (value - left) / w;
    const [seatX, seatY, rearX, rearY, muzzleX, muzzleY] = art.anchors[index];
    const normalized = (px, py) => [x(px), (py - top) / h];
    view.seat = normalized(seatX, seatY);
    view.hitch = normalized(rearX, rearY);
    view.muzzle = normalized(muzzleX, muzzleY);
    view.front = index < 2 || index === 7;
    const y = (joint - top) / h;
    const mid = (1 + y) / 2;
    // In the two forward diagonal horse views the front hooves overlap.
    const phases = upper.length === 3 ? [0, 2] : upper.length === 4
      ? (index === 3 ? [0, 2, 1] : [1, 2, 0]) : [0, 2, 1, 3];
    const diagonal = index % 2;
    const hoofSpan = lower.at(-1) - lower[0];
    view.shadow = {
      x: (x((lower[0] + lower.at(-1)) / 2) - .5) * view.width,
      y: diagonal ? -5 : -2,
      radius: Math.max(9, (hoofSpan * .5 + 8) * width / w),
      angle: diagonal ? (index === 1 || index === 5 ? -.27 : .27) : 0
    };
    const legs = phases.map((phase, i) => [
      [x((upper[i] + upper[i + 1]) / 2), y], phase,
      [[x(upper[i]), y], [x(upper[i + 1]), y], [x(middle[i + 1]), mid],
        [x(lower[i + 1]), 1], [x(lower[i]), 1], [x(middle[i]), mid]]
    ]);
    return { image, view, rig: { ...rig, legs } };
  }

  function create(assetRoot) {
    const rigs = {
      donkey: { strideLength: 7, legRotation: .24, legSwing: .11, legLift: .20 },
      camel: { strideLength: 7, legRotation: .12, legSwing: .06, legLift: .10 },
      horse: { strideLength: 7, legRotation: .24, legSwing: .11, legLift: .20 }
    };
    const rigFor = mount => rigs[mount.type] ?? rigs.donkey;

    const sheets = new Map();
    function viewFor(mount, index, art) {
      let entry = sheets.get(art);
      if (!entry) {
        const sheet = new Image();
        sheet.src = assetRoot + "hayvan/yeni_hayvan/" + art.file;
        entry = { sheet, frames: [] };
        sheets.set(art, entry);
      }
      if (!entry.sheet.complete || !entry.sheet.naturalWidth) return null;
      return entry.frames[index] ??= createFrame(entry.sheet, art, index, rigFor(mount));
    }

    function mountView(mount, index) {
      return viewFor(mount, index, unmountedArt[mount.type] ?? unmountedArt.donkey);
    }

    function mustafaMountView(mount, index) {
      return viewFor(mount, index, mountedArt[mount.type] ?? mountedArt.donkey);
    }

    const states = new WeakMap();
    let previousRiddenMount;
    function stateFor(mount) {
      if (!states.has(mount)) states.set(mount, { stride: 0, turn: null });
      return states.get(mount);
    }

    const riddenStride = mount => stateFor(mount).stride;

    function beginRide(mount) {
      // Carry over the rider's cadence when switching mounts, as in the original animation.
      if (previousRiddenMount && previousRiddenMount !== mount) {
        stateFor(mount).stride = riddenStride(previousRiddenMount);
      }
      previousRiddenMount = mount;
    }

    function advanceRide(mount, distance) {
      beginRide(mount);
      const state = stateFor(mount);
      state.stride = (state.stride + distance / rigFor(mount).strideLength) % (Math.PI * 2);
    }

    const trailStride = (mount, distance, rank) => distance / rigFor(mount).strideLength + rank;
    const bodyBob = (stride, moving) => moving ? -.7 + Math.cos(stride * 2) * .7 : 0;

    function riderSeat(view, left, top, stride, moving) {
      const bob = bodyBob(stride, moving);
      const sway = moving ? Math.sin(stride) * 1.1 : 0;
      return {
        x: left + view.seat[0] * view.width + sway,
        y: top + view.seat[1] * view.height + bob,
        bob,
        tilt: sway * .025
      };
    }

    function mountTurnPose(mount, index, now) {
      const state = stateFor(mount);
      let turn = state.turn;
      if (!turn || now - turn.seen > turnDuration) {
        turn = { from: index, to: index, started: now, seen: now };
        state.turn = turn;
      }
      const progress = Math.min(1, (now - turn.started) / turnDuration);
      if (turn.to !== index) {
        if (turn.from === index && progress < 1) {
          turn.from = turn.to;
          turn.started = now - (1 - progress) * turnDuration;
        } else {
          if (progress >= .5) turn.from = turn.to;
          turn.started = now;
        }
        turn.to = index;
      }
      turn.seen = now;
      const t = Math.min(1, (now - turn.started) / turnDuration);
      const visibleIndex = t < .5 ? turn.from : turn.to;
      const direction = (turn.to - turn.from + 12) % 8 - 4;
      const tilt = t < 1 ? Math.sign(direction) * Math.sin(Math.PI * t) * .075 : 0;
      return { index: visibleIndex, tilt };
    }

    return { mountView, mustafaMountView, riddenStride, beginRide, advanceRide, trailStride, bodyBob, riderSeat, mountTurnPose };
  }

  window.KervanciMountAnimation = { create };
})();
