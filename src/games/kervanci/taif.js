"use strict";

// Coordinates are in world pixels. The entrance zone extends south of each building.
window.KERVANCI_TAIF = {
  width: 1920,
  height: 1818,
  spawn: { x: 960, y: 1170 },
  gate: { x: 960, y: 1718, width: 144 },
  walls: [
    { x: 170, y: 142, w: 1580, h: 34 },
    { x: 170, y: 176, w: 34, h: 459 },
    { x: 170, y: 765, w: 34, h: 833 },
    { x: 1716, y: 176, w: 34, h: 560 },
    { x: 1716, y: 900, w: 34, h: 818 },
    { x: 170, y: 1718, w: 718, h: 34 },
    { x: 1032, y: 1718, w: 718, h: 34 }
  ],
  // Visual routes only. Rebuild the sand and packed earth with node tools/taif-zemin.cjs.
  paths: [
    { width: 158, points: [[948,1850],[960,1715],[991,1540],[944,1350],[947,1145],[985,1010],[966,856],[928,683],[968,464]] },
    { width: 128, points: [[-50,667],[191,700],[281,708],[386,821],[565,800],[760,821],[983,839],[1200,808],[1410,840],[1690,811],[1980,838]] },
    { width: 111, points: [[292,556],[437,457],[579,458],[718,483],[956,460],[1135,482],[1381,440],[1550,476],[1620,564]] },
    { width: 113, points: [[292,1046],[456,1111],[616,1125],[727,1104],[944,1151],[1126,1143],[1367,1157],[1577,1103]] },
    { width: 102, points: [[313,1395],[420,1461],[627,1493],[782,1464],[975,1510],[1181,1466],[1320,1456],[1468,1485],[1590,1378]] },
    { width: 65, points: [[281,720],[296,535],[333,307],[435,212],[656,226],[831,211],[1011,209],[1205,237],[1506,211],[1610,307],[1626,542],[1566,755],[1604,941],[1549,1144],[1620,1333],[1514,1573],[1304,1597],[980,1548]] },
    { width: 64, points: [[276,691],[321,870],[284,1042],[330,1216],[293,1381],[403,1541],[640,1608],[800,1577],[967,1491]] },
    { width: 50, points: [[661,210],[693,341],[581,488],[639,609],[619,746],[579,813]] },
    { width: 57, points: [[1216,226],[1241,354],[1190,480],[1260,560],[1275,713],[1244,822]] },
    { width: 46, points: [[524,810],[619,893],[631,1000],[565,1144],[645,1246],[619,1423],[702,1522]] },
    { width: 42, points: [[1363,829],[1244,917],[1267,1031],[1252,1151],[1436,1197],[1557,1323]] }
  ],
  places: [
    { id: "inn", name: "Hancı", description: "Şehre gelen yolcuları ağırlayan han.", x: 385, y: 265, w: 195, h: 137, tint: "#a36c51" },
    { id: "mosque", name: "Cami", description: "Taif’teki ibadet alanı.", x: 864, y: 250, w: 210, h: 142,
      tint: "#887e61", image: "bina/cami1.png" },
    { id: "market", name: "Genel Pazar", description: "Şehrin ortasındaki tezgâhların toplandığı pazar.", x: 1340, y: 272, w: 228, h: 127, tint: "#a75f48" },
    { id: "animals", name: "Hayvan Pazarı", description: "Hayvanlar için ayrılmış çitli avlu.", x: 365, y: 615, w: 226, h: 146, tint: "#986541" },
    { id: "farrier", name: "Nalbant", description: "Binek hayvanlarının bakım ve nal işlerinin yapıldığı dükkân.", x: 365, y: 925, w: 226, h: 126, tint: "#756052" },
    { id: "swordmaster", name: "Kılıç Ustası", description: "Kılıç ustasının çalışma dükkânı.", x: 660, y: 925, w: 160, h: 126, tint: "#756052" },
    { id: "well", name: "Su Kuyusu", description: "Şehir sakinlerinin su aldığı taş kuyu.", x: 750, y: 310, w: 64, h: 64, tint: "#837268" },
    { id: "knifemaster", name: "Bıçak Ustası", description: "Bıçak ustasının çalışma dükkânı.", x: 660, y: 625, w: 160, h: 126, tint: "#756052" },
    { id: "spearmaster", name: "Mızrak Ustası", description: "Mızrakların hazırlandığı atölye.", x: 1080, y: 637, w: 160, h: 126, tint: "#89633f" },
    { id: "carpenter", name: "Marangoz", description: "Balta ve kazma sapı üretilir, baltalar burada birleştirilir.", x: 1296, y: 637, w: 196, h: 126, tint: "#89633f" },
    { id: "blacksmith", name: "Demirci", description: "Tunç, demir, gümüş ve altın alet başları üretilir, cevherler işlenir.", x: 1296, y: 960, w: 196, h: 126, tint: "#5e5551" },
    { id: "shieldmaster", name: "Kalkan Ustası", description: "Odun ve maden kullanarak kalkan üretir.", x: 1080, y: 960, w: 160, h: 126, tint: "#65734a" },
    { id: "miner", name: "Madenci", description: "Kazma başı ve sapı burada birleştirilir.", x: 1296, y: 1283, w: 196, h: 126, tint: "#6b625b" },
    { id: "jeweler", name: "Kuyumcu", description: "Akik ve elmas işlenir, bu taşlardan balta ve kazma başları üretilir.", x: 365, y: 1283, w: 226, h: 126, tint: "#a48753" },
    { id: "fletcher", name: "Okçu Dükkânı", description: "Burada yay kabzası ve kirişi hazırlanır, yay parçaları birleştirilir.", x: 660, y: 1283, w: 160, h: 126, tint: "#876441" },
    { id: "hunter", name: "Avcı Dükkânı", description: "Av malzemelerinin bulunduğu avcı dükkânı.", x: 1100, y: 1283, w: 160, h: 126, tint: "#65734a" }
  ]
};

const houseTypes = [
  { label: "Küçük ev", w: 132, h: 100, tint: "#a67d58", rent: 5, price: 45 },
  { label: "Orta ev", w: 174, h: 122, tint: "#9b715b", rent: 10, price: 95 },
  { label: "Büyük ev", w: 214, h: 146, tint: "#8c6853", rent: 18, price: 180 }
];
const homes = [
  [330, 180, 0], [630, 180, 0], [960, 180, 0], [1290, 180, 0], [1590, 180, 0],
  [460, 515, 0], [1460, 515, 1],
  [330, 880, 1], [630, 880, 1], [960, 880, 1], [1290, 880, 2], [1590, 880, 2]
].map(([center, y, type], index) => {
  const house = houseTypes[type];
  const id = "TE-" + String(index + 1).padStart(3, "0");
  const owner = ({ 2: "Salim", 8: "Leyla", 11: "Harith" })[index];
  const status = owner ? "Dolu" : "Boş";
  return {
    ...house, id, name: id + " · " + status, x: center - house.w / 2, y,
    description: house.label + " · Sahibi: " + (owner || "Taif Belediyesi") +
      " · Günlük kira: " + house.rent + " dirhem."
  };
});

window.KervanciMaps = {
  taif: {
    ...window.KERVANCI_TAIF, name: "Taif",
    eastExit: { x: 1733, y: 818, name: "Taif Çevresi", to: "rural", spawn: { x: 1710, y: 700 }, facing: 4 },
    exit: { x: 196, y: 700, name: "Taif Evleri", to: "homes", spawn: { x: 1640, y: 470 }, facing: 4 }
  },
  homes: {
    name: "Taif Evleri", width: 1920, height: 1200, walls: [],
    exit: { x: 1724, y: 470, name: "Taif", to: "taif", spawn: { x: 246, y: 700 }, facing: 0 },
    paths: [
      { points: [[180, 470], [1750, 470]], width: 74 },
      { points: [[300, 335], [1630, 335]], width: 66 },
      { points: [[300, 725], [1630, 725]], width: 74 },
      { points: [[300, 1080], [1630, 1080]], width: 74 },
      { points: [[280, 335], [280, 725], [180, 725], [180, 1080], [300, 1080]], width: 64 },
      { points: [[1660, 335], [1740, 335], [1740, 1080], [1630, 1080]], width: 64 }
    ],
    places: [...homes, { id: "palace", name: "Saray", description: "Taif Evleri’nin merkezindeki saray.",
      x: 800, y: 510, w: 320, h: 180, tint: "#b38d55" }]
  },
  rural: {
    name: "Taif Kırsalı", width: 1920, height: 1440, walls: [], places: [],
    wildPlants: [
      { kind: "wildPalm", x: 1640, y: 596 },
      { kind: "oasisFlax", x: 1722, y: 598 },
      { kind: "desertHemp", x: 1795, y: 592 },
      { kind: "wildHemp", x: 1690, y: 527 }
    ],
    exit: { x: 1800, y: 700, name: "Taif", to: "taif", spawn: { x: 1665, y: 818 }, facing: 4 },
    enemySpawn: { x: 1610, y: 738 },
    paths: [{ points: [[1920, 700], [1640, 700], [1420, 750], [1130, 795], [810, 740], [480, 820], [0, 830]], width: 65 }]
  }
};

// Keep the defensive towers' footprints shared by collisions and the ground painter.
const taifMap = window.KervanciMaps.taif;
const taifGate = taifMap.gate;
taifMap.gateTowers = [-taifGate.width / 2 - 30, taifGate.width / 2].map(offset => ({
  x: taifGate.x + offset, y: taifGate.y - 10, w: 30, h: 54
}));
taifMap.westTowers = [-89, 65].map(offset => ({ x: 164, y: taifMap.exit.y + offset, w: 47, h: 24 }));
