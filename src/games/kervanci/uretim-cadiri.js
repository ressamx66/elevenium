"use strict";

window.KervanciUretimCadiri = (() => {
  const make = (x, y) => ({
    id: "fieldworkshop", name: "T1 Üretim Çadırı",
    description: "T2 balta ve kazma üretimi.",
    x, y, w: 246, h: 145, tint: "#92734e", image: "MAP/t1-uretim_cadiri_sprite.png"
  });
  const places = { kirsal2: make(1810, 1280), kirsal3: make(1790, 1290) };
  function placeFor(world, legacyRoute) {
    if (world.map !== "rural") return null;
    return places[legacyRoute || world.region] || null;
  }
  function entrance(tent) {
    return { x: tent.x + tent.w * .57, y: tent.y + tent.h + 17, rx: 47, ry: 15 };
  }
  function entranceContains(tent, x, y, radius = 0) {
    const e = entrance(tent);
    return ((x - e.x) / (e.rx + radius)) ** 2 + ((y - e.y) / (e.ry + radius)) ** 2 <= 1;
  }
  return { placeFor, entrance, entranceContains };
})();
