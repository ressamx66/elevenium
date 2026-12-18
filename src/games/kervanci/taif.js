"use strict";

// Coordinates are in world pixels. The entrance zone extends south of each building.
window.KERVANCI_TAIF = {
  width: 1920,
  height: 1400,
  spawn: { x: 960, y: 1170 },
  gate: { x: 960, y: 1250, width: 144 },
  walls: [
    { x: 170, y: 142, w: 1580, h: 34 },
    { x: 170, y: 176, w: 34, h: 459 },
    { x: 170, y: 765, w: 34, h: 365 },
    { x: 1716, y: 176, w: 34, h: 954 },
    { x: 170, y: 1250, w: 718, h: 34 },
    { x: 1032, y: 1250, w: 718, h: 34 }
  ],
  paths: [
    { points: [[960, 1280], [960, 920], [972, 420], [960, 230]], width: 106 },
    { points: [[290, 459], [600, 469], [970, 460], [1320, 452], [1610, 470]], width: 80 },
    { points: [[300, 826], [565, 813], [960, 828], [1340, 830], [1580, 818]], width: 78 },
    { points: [[470, 1035], [820, 1045], [1120, 1045], [1395, 1045]], width: 74 }
  ],
  places: [
    { id: "inn", name: "Hancı", description: "Şehre gelen yolcuları ağırlayan han.", x: 385, y: 265, w: 195, h: 137, tint: "#a36c51" },
    { id: "mosque", name: "Cami", description: "Taif’teki ibadet alanı.", x: 864, y: 250, w: 210, h: 142, tint: "#887e61" },
    { id: "market", name: "Genel Pazar", description: "Şehrin ortasındaki tezgâhların toplandığı pazar.", x: 1340, y: 272, w: 228, h: 127, tint: "#a75f48" },
    { id: "animals", name: "Hayvan Pazarı", description: "Hayvanlar için ayrılmış çitli avlu.", x: 365, y: 615, w: 226, h: 146, tint: "#986541" },
    { id: "farrier", name: "Nalbant", description: "Binek hayvanlarının bakım ve nal işlerinin yapıldığı dükkân.", x: 365, y: 850, w: 226, h: 126, tint: "#756052" },
    { id: "well", name: "Su Kuyusu", description: "Şehir sakinlerinin su aldığı taş kuyu.", x: 781, y: 690, w: 64, h: 64, tint: "#837268" },
    { id: "carpenter", name: "Marangoz", description: "Ahşap işlerinin yapıldığı atölye.", x: 1296, y: 637, w: 196, h: 126, tint: "#89633f" },
    { id: "blacksmith", name: "Demirci", description: "Alet ve silahların yükseltildiği demir ocağı.", x: 1296, y: 885, w: 196, h: 126, tint: "#5e5551" }
  ]
};

window.KervanciMaps = {
  taif: {
    ...window.KERVANCI_TAIF, name: "Taif",
    exit: { x: 196, y: 700, name: "Taif Kırsalı", to: "rural", spawn: { x: 1710, y: 700 }, facing: 4 }
  },
  rural: {
    name: "Taif Kırsalı", width: 1920, height: 1440, walls: [], places: [],
    exit: { x: 1800, y: 700, name: "Taif", to: "taif", spawn: { x: 246, y: 700 }, facing: 0 },
    enemySpawn: { x: 1610, y: 738 },
    paths: [{ points: [[1920, 700], [1640, 700], [1420, 750], [1130, 795], [810, 740], [480, 820], [0, 830]], width: 65 }]
  }
};
