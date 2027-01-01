"use strict";

// New T1–T5 tree clips share one atlas image per species. Frames are read
// directly from the atlas so cutting many trees does not multiply textures.
window.KervanciTreeFalls = (() => {
  const source = "../../../assets/image/agaclar/agac_animasyon/";
  const specs = {
    1: { dir: "T1_Hurma-48-Ceyrek/Hurma-48-Ceyrek/", name: "hurma", width: 256, height: 224, rootX: 78, rootY: 190, columns: 8, drawScale: 1 },
    2: { dir: "T2_Akasya-48-Ceyrek/Akasya-48-Ceyrek/", name: "akasya", width: 224, height: 176, rootX: 68, rootY: 146, columns: 8, drawScale: 1 },
    3: { dir: "T3_Sidre-48-Ceyrek/Sidre-48-Ceyrek/", name: "sidre", width: 256, height: 192, rootX: 78, rootY: 160, columns: 8, drawScale: 1 },
    4: { dir: "T4_Cam-48-Ceyrek/", name: "cam", width: 176, height: 144, rootX: 44, rootY: 124, columns: 8, drawScale: 2, extension: "png" },
    5: { dir: "T5_Zeytin-48-Yarim/Zeytin-48-Yarim/", name: "zeytin", width: 640, height: 512, rootX: 196, rootY: 436, columns: 6, drawScale: .5 }
  };
  return Object.fromEntries(Object.entries(specs).map(([tierText, spec]) => {
    const tier = Number(tierText);
    const ext = spec.extension ?? "webp";
    const base = source + spec.dir;
    const image = file => {
      const result = new Image();
      result.decoding = "async";
      result.src = base + file;
      return result;
    };
    let frames;
    const makeFrames = atlas => Array.from({ length: 48 }, (_, i) => ({
      image: atlas,
      rect: [i % spec.columns * spec.width, Math.floor(i / spec.columns) * spec.height, spec.width, spec.height],
      rootX: spec.rootX, rootY: spec.rootY, angle: 0
    }));
    const getFrames = () => frames ??= makeFrames(image("atlas." + ext));
    // A decoded <img> can be evicted between the first and last axe strikes.
    // Keep the six rows of the D1 sheet ready, spreading the copies over frames.
    let preparing = false;
    async function prepareRows() {
      if (preparing || frames?.[0].row) return;
      preparing = true;
      let bitmap;
      try {
        // Decode directly from bytes. Copying a decoded HTMLImageElement into
        // a CPU canvas can otherwise force a second synchronous WebP decode.
        if (!frames && window.createImageBitmap && location.protocol !== "file:") {
          const response = await fetch(base + "atlas." + ext);
          if (!response.ok) throw Error("Atlas unavailable");
          bitmap = await window.createImageBitmap(await response.blob());
        } else {
          const atlas = getFrames()[0].image;
          await atlas.decode();
          if (window.createImageBitmap) bitmap = await window.createImageBitmap(atlas);
        }
        const sheet = makeFrames(bitmap || frames[0].image);
        for (let i = 0; i < sheet.length; i += spec.columns) {
          if (i) await new Promise(resolve => requestAnimationFrame(resolve));
          const row = document.createElement("canvas");
          row.width = spec.columns * spec.width;
          row.height = spec.height;
          const painter = row.getContext("2d", { willReadFrequently: true });
          painter.drawImage(sheet[i].image, 0, sheet[i].rect[1], row.width, row.height, 0, 0, row.width, row.height);
          for (let j = i; j < i + spec.columns; j++) {
            sheet[j].image = null;
            sheet[j].row = row;
          }
        }
        frames = sheet;
      } catch {
        getFrames(); // keep the original loader as a fallback
      } finally {
        bitmap?.close();
        preparing = false;
      }
    }
    const roots = {
      1: { standing: [70, 170], stump: [24, 28] },
      2: { standing: [63, 128], stump: [27, 26] },
      3: { standing: [56, 143], stump: [47, 30] },
      5: { standing: [159, 395], stump: [141, 92] }
    }[tier];
    return [tier, {
      tier, fps: 24, frameCount: 48, durationMs: 2000, impactFrame: 24,
      impactMs: 24 * 1000 / 24, drawScale: spec.drawScale,
      getFrames, prepareRows,
      standing: roots ? { image: image(spec.name + ".webp"), rootX: roots.standing[0], rootY: roots.standing[1], angle: 0 } : null,
      stump: roots ? { image: image("kutuk.webp"), rootX: roots.stump[0], rootY: roots.stump[1], angle: 0 } : null
    }];
  }));
})();
