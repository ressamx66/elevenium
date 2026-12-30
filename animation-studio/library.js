"use strict";

const hero = "../assets/image/kahraman/kah-x2/";
const directions = [
  ["Kuzey", "north", false], ["Kuzeydoğu", "north-east", false],
  ["Doğu", "east", false], ["Güneydoğu", "south-east", false],
  ["Güney", "front", false], ["Güneybatı", "south-east", true],
  ["Batı", "east", true], ["Kuzeybatı", "north-east", true]
];
const walkWidths = { north: 112, "north-east": 144, east: 184, "south-east": 144, front: 104 };

window.StudioLibrary = [{
  id: "human-v1-mustafa-walk", name: "İnsan V1 · Mustafa yürüyüş",
  style: "Semi-realistik", camera: "İzometrik / 8 yön", loop: true,
  fps: 12, frameCount: 8, center: [.5, 1], background: "transparent",
  motion: "Yürüme, karşılıklı kol ve bacak salınımı",
  code: ["../src/games/kervanci/animasyon.js", "../src/games/kervanci/mustafa-animasyon.js"],
  directions: directions.map(([name, suffix, flip]) => ({
    name, flip, src: hero + "kah-x2-walk-" + suffix + ".png",
    frameWidth: walkWidths[suffix], frameHeight: 256
  }))
}, {
  id: "human-v1-mustafa-idle", name: "İnsan V1 · Mustafa duruş",
  style: "Semi-realistik", camera: "İzometrik / 8 yön", loop: false,
  fps: 12, frameCount: 1, center: [.5, 1], background: "transparent",
  motion: "Duruş",
  directions: directions.map(([name, suffix, flip]) => ({
    name, flip, src: hero + "mustafa-idle-" + suffix + ".png"
  }))
}];
