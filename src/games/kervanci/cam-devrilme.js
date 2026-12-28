"use strict";

// Both packages carry 48 frames at 24 FPS. The quarter atlas is drawn at 2x
// so it occupies the same world-space size as the original atlas.
window.KervanciPineFall = (() => {
  const frameCount = 48;
  const variants = {
    original: {
      fps: 24, width: 352, height: 288, rootX: 88, rootY: 248, drawScale: 1,
      file: "agaclar/T4_Cam-Devrilme/atlas/cam-48.png"
    },
    quarter: {
      fps: 24, width: 176, height: 144, rootX: 44, rootY: 124, drawScale: 2,
      file: "agaclar/T4_Cam-48-Ceyrek/atlas.png"
    }
  };
  const requested = new URLSearchParams(location.search).get("camVar");
  const testSession = window.KervanciMapTest?.pineTest;
  const variant = testSession && requested === "original" ? "original" : "quarter";
  const data = variants[variant];
  const columns = 8;
  const rects = Array.from({ length: frameCount }, (_, i) =>
    [i % columns * data.width, Math.floor(i / columns) * data.height, data.width, data.height]);
  return { ...data, variant, frameCount, durationMs: frameCount * 1000 / data.fps, rects };
})();
