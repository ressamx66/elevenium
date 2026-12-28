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
  paths: [
    { points: [[960, 1748], [960, 920], [972, 420], [960, 230]], width: 106 },
    { points: [[260, 215], [620, 215], [980, 213], [1340, 215], [1680, 215]], width: 70 },
    { points: [[290, 459], [600, 469], [970, 460], [1320, 452], [1610, 470]], width: 80 },
    { points: [[300, 826], [565, 813], [960, 828], [1340, 830], [1760, 818]], width: 78 },
    { points: [[470, 1110], [820, 1115], [1120, 1115], [1395, 1110]], width: 74 },
    { points: [[300, 1475], [650, 1475], [1000, 1477], [1350, 1475], [1650, 1475]], width: 74 },
    { points: [[300, 1638], [650, 1638], [1000, 1640], [1350, 1638], [1650, 1638]], width: 74 }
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
    { id: "carpenter", name: "Marangoz", description: "Ahşap işlerinin yapıldığı atölye.", x: 1296, y: 637, w: 196, h: 126, tint: "#89633f" },
    { id: "blacksmith", name: "Demirci", description: "Alet ve silahların yükseltildiği demir ocağı.", x: 1296, y: 960, w: 196, h: 126, tint: "#5e5551" },
    { id: "shieldmaster", name: "Kalkan Ustası", description: "Odun ve maden kullanarak kalkan üretir.", x: 1080, y: 960, w: 160, h: 126, tint: "#65734a" },
    { id: "miner", name: "Madenci", description: "Maden cevherlerinin işlendiği ocak.", x: 1296, y: 1283, w: 196, h: 126, tint: "#6b625b" },
    { id: "jeweler", name: "Kuyumcu", description: "Değerli taşların ve madenlerin işlendiği dükkân.", x: 365, y: 1283, w: 226, h: 126, tint: "#a48753" },
    { id: "fletcher", name: "Okçu Dükkânı", description: "Yay ve okların hazırlandığı okçu dükkânı.", x: 660, y: 1283, w: 160, h: 126, tint: "#876441" },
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
    eastExit: { x: 1733, y: 818, name: "Taif Evleri", to: "homes", spawn: { x: 280, y: 470 }, facing: 0 },
    exit: { x: 196, y: 700, name: "Taif Kırsalı", to: "rural", spawn: { x: 1710, y: 700 }, facing: 4 }
  },
  homes: {
    name: "Taif Evleri", width: 1920, height: 1200, walls: [],
    exit: { x: 196, y: 470, name: "Taif", to: "taif", spawn: { x: 1640, y: 818 }, facing: 4 },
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
    exit: { x: 1800, y: 700, name: "Taif", to: "taif", spawn: { x: 246, y: 700 }, facing: 0 },
    enemySpawn: { x: 1610, y: 738 },
    paths: [{ points: [[1920, 700], [1640, 700], [1420, 750], [1130, 795], [810, 740], [480, 820], [0, 830]], width: 65 }]
  }
};
