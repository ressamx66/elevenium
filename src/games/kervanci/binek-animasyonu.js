"use strict";

(() => {
  const donkeyViews = [
    { width: 18.2, height: 58, seat: [.50,.34], front: true },
    { width: 36.8, height: 57, seat: [.44,.34], front: true },
    { width: 62.8, height: 58, seat: [.43,.24] },
    { width: 48.6, height: 54, seat: [.46,.24] },
    { width: 24.9, height: 57, seat: [.50,.24] },
    { width: 48.6, height: 54, seat: [.54,.24] },
    { width: 62.8, height: 58, seat: [.57,.24] },
    { width: 36.8, height: 57, seat: [.56,.34], front: true }
  ];
  // Visible legs in back, diagonal, profile, diagonal-front and front views.
  // Each entry is a joint, stride offset and outline in normalized image coordinates.
  const donkeyLegs = [
    [
      [[.25,.66], 0, [[.10,.65],[.43,.65],[.46,.78],[.38,1],[.13,1],[.16,.82]]],
      [[.73,.66], 2, [[.57,.65],[.89,.65],[.84,.82],[.94,1],[.65,1],[.56,.79]]]
    ], [
      [[.18,.71], 2, [[.11,.68],[.25,.68],[.23,.82],[.18,.97],[.04,.96],[.07,.81]]],
      [[.52,.64], 3, [[.47,.64],[.56,.63],[.58,.80],[.54,.83],[.45,.80]]],
      [[.24,.68], 0, [[.20,.66],[.36,.66],[.32,.77],[.26,.86],[.35,1],[.19,1],[.17,.86]]],
      [[.64,.59], 1, [[.59,.58],[.72,.57],[.68,.73],[.76,.85],[.62,.87],[.59,.76]]]
    ], [
      [[.19,.62], 2, [[.16,.61],[.27,.61],[.24,.74],[.32,.89],[.24,.90],[.18,.81],[.15,.73]]],
      [[.62,.64], 3, [[.59,.63],[.68,.62],[.66,.79],[.70,.93],[.62,.94],[.59,.80]]],
      [[.12,.62], 0, [[.07,.60],[.17,.61],[.20,.66],[.16,.78],[.23,1],[.14,1],[.09,.86]]],
      [[.56,.61], 1, [[.51,.62],[.62,.59],[.61,.73],[.59,.87],[.64,1],[.55,1],[.53,.87]]]
    ], [
      [[.27,.54], 2, [[.22,.54],[.31,.54],[.32,.63],[.39,.74],[.30,.75],[.26,.65]]],
      [[.64,.60], 3, [[.60,.60],[.71,.59],[.70,.77],[.75,.93],[.63,.94],[.61,.78]]],
      [[.15,.46], 0, [[.12,.45],[.22,.46],[.19,.66],[.21,.80],[.12,.82],[.10,.70]]],
      [[.53,.60], 1, [[.47,.60],[.59,.59],[.59,.77],[.57,.89],[.61,1],[.50,1],[.47,.83]]]
    ], [
      [[.19,.66], 0, [[.11,.66],[.43,.66],[.39,.80],[.42,1],[.14,1],[.14,.80]]],
      [[.79,.66], 2, [[.57,.66],[.89,.66],[.87,.81],[.93,1],[.64,1],[.65,.82]]]
    ]
  ];
  const camelViews = [
    [72, .50, .28], [70, .44, .30], [68, .43, .22], [66, .45, .22], [70, .50, .25]
  ];
  // Joint and hoof coordinates in the five base views. Left-facing
  // sprites have their own artwork and use reflected coordinates.
  const camelLegs = [
    [
      [[.30,.68],0,[[.18,.68],[.43,.68],[.35,1],[.09,1]]],
      [[.68,.68],2,[[.55,.68],[.82,.68],[.91,1],[.61,1]]]
    ],
    [
      [[.12,.69],0,[[.06,.69],[.18,.69],[.17,.96],[.02,.96]]],
      [[.24,.66],2,[[.18,.66],[.33,.66],[.37,1],[.17,1]]],
      [[.47,.58],1,[[.40,.58],[.52,.58],[.54,.81],[.42,.81]]],
      [[.61,.56],3,[[.54,.56],[.69,.56],[.69,.85],[.55,.85]]]
    ],
    [
      [[.14,.57],0,[[.085,.57],[.17,.57],[.17,.76],[.18,1],[.07,1],[.05,.78]]],
      [[.22,.57],2,[[.17,.57],[.29,.57],[.30,.89],[.19,.89]]],
      [[.55,.57],1,[[.49,.57],[.58,.57],[.60,.99],[.49,.99]]],
      [[.62,.57],3,[[.58,.57],[.68,.57],[.68,.94],[.58,.94]]]
    ],
    [
      [[.13,.59],0,[[.07,.59],[.19,.59],[.19,.81],[.05,.81]]],
      [[.25,.59],2,[[.19,.59],[.34,.59],[.38,.84],[.20,.84]]],
      [[.48,.62],1,[[.41,.62],[.55,.62],[.56,1],[.42,1]]],
      [[.63,.62],3,[[.56,.62],[.71,.62],[.72,.95],[.57,.95]]]
    ],
    [
      [[.34,.68],0,[[.22,.68],[.47,.68],[.44,1],[.18,1]]],
      [[.66,.68],2,[[.53,.68],[.78,.68],[.82,1],[.56,1]]]
    ]
  ];
  const horseViews = [
    [68, .50, .40], [67, .47, .39], [66, .47, .25], [65, .47, .25], [68, .50, .23]
  ];
  const horseLegs = [
    [[.27,.66,.24,.99,.13],[.66,.66,.71,.99,.13]],
    [[.18,.65,.12,.94,.08],[.30,.66,.30,.99,.08],[.52,.56,.54,.78,.07],[.65,.53,.67,.82,.07]],
    [[.13,.56,.14,.96,.06],[.21,.57,.25,.89,.07],[.58,.53,.57,.99,.065],[.63,.54,.64,.92,.06]],
    [[.16,.45,.15,.78,.065],[.27,.45,.33,.70,.06],[.52,.52,.52,.99,.07],[.66,.53,.68,.93,.07]],
    [[.31,.65,.30,.99,.12],[.69,.65,.70,.99,.12]]
  ].map(legs => legs.map(([x,y,hoofX,hoofY,radius], phase) => [
    [x,y], [0,2,1,3][phase],
    [[x-radius,y],[x+radius,y],[hoofX+radius,hoofY+.025],[hoofX-radius,hoofY+.025]]
  ]));

  const turnDuration = 120;

  // Each sheet has eight unique paintings, clockwise from north. The cells
  // aren't evenly spaced. Coordinates below are in the original 1774x887 art:
  // left, right, ground, leg joint Y, then leg boundaries at joint, shin and hoof.
  const mountedArt = {
    donkey: {
      file: "Sekiz yönlü eşek ve binici sprite sayfası.png", height: 92,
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

  function mountedFrame(sheet, art, index, rig) {
    const [left, right, bottom, joint, upper, middle, lower] = art.frames[index];
    const top = index < 4 ? 0 : 444;
    const image = document.createElement("canvas");
    const w = image.width = right - left, h = image.height = bottom - top;
    image.getContext("2d").drawImage(sheet, left, top, w, h, 0, 0, w, h);
    const height = art.height;
    const view = { width: w * height / h, height };
    const x = value => (value - left) / w;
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
      radius: Math.max(9, (hoofSpan * .5 + 8) * height / h),
      angle: diagonal ? (index === 1 || index === 5 ? -.27 : .27) : 0
    };
    const mountedLegs = phases.map((phase, i) => [
      [x((upper[i] + upper[i + 1]) / 2), y], phase,
      [[x(upper[i]), y], [x(upper[i + 1]), y], [x(middle[i + 1]), mid],
        [x(lower[i + 1]), 1], [x(lower[i]), 1], [x(middle[i]), mid]]
    ]);
    return { image, view, rig: { ...rig, mountedLegs } };
  }

  function create(assetRoot) {
    const createSprites = prefix => Array.from({ length: 8 }, (_, index) => {
      const image = new Image();
      image.src = prefix + index + ".png";
      return image;
    });
    const rigs = {
      donkey: {
        sprites: createSprites(assetRoot + "hayvan/esek_"), views: donkeyViews, legs: donkeyLegs,
        strideLength: 7, legRotation: .24, legSwing: .11, legLift: .20
      },
      camel: {
        sprites: createSprites(assetRoot + "hayvan/deve_"), views: camelViews, legs: camelLegs,
        strideLength: 7, legRotation: .12, legSwing: .06, legLift: .10
      },
      horse: {
        sprites: createSprites("horse/at_"), views: horseViews, legs: horseLegs,
        strideLength: 7, legRotation: .24, legSwing: .11, legLift: .20
      }
    };
    const rigFor = mount => rigs[mount.type] ?? rigs.donkey;

    const mountedSheets = new Map();
    function mustafaMountView(mount, index) {
      const art = mountedArt[mount.type] ?? mountedArt.donkey;
      let entry = mountedSheets.get(art);
      if (!entry) {
        const sheet = new Image();
        sheet.src = assetRoot + "hayvan/yeni_hayvan/" + art.file;
        entry = { sheet, frames: [] };
        mountedSheets.set(art, entry);
      }
      if (!entry.sheet.complete || !entry.sheet.naturalWidth) return null;
      return entry.frames[index] ??= mountedFrame(entry.sheet, art, index, rigFor(mount));
    }

    function mountView(mount, index) {
      const rig = rigFor(mount);
      const image = rig.sprites[index];
      if (rig === rigs.donkey) return { image, view: rig.views[index], rig };
      const [height, seatX, seatY] = rig.views[Math.min(index, 8 - index)];
      return { image, rig, view: {
        width: height * image.naturalWidth / (image.naturalHeight || 1), height,
        seat: [index > 4 ? 1 - seatX : seatX, seatY], front: index < 2 || index === 7
      }};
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
