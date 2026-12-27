"use strict";

window.KervanciAnimation = {
  // Eight 45-degree sectors. Each pose gives the sprite suffix and whether to mirror it.
  poses: [["c", false], ["b", false], ["a", false], ["b", true],
    ["c", true], ["d", true], ["e", false], ["d", false]],
  walkFrames: 8,
  walkFps: 12,
  runFps: 18,
  drinkClip: { duration: 1250, liftEnd: .36, sipEnd: .71, facing: 2 },

  // The side views use different hands from the same rig when mirrored.
  eastWalkGrips: [[-4.1, 15.6], [-3.6, 15.2], [-2.7, 14.6], [-1.8, 14.8],
    [-1.4, 15.1], [-1.9, 14.8], [-2.7, 14.6], [-3.6, 15.2]],
  westWalkGrips: [[-8.3, 14.9], [-7.9, 14.7], [-7.1, 14.6], [-6.2, 15.3],
    [-5.8, 15.8], [-6.2, 15.3], [-7.1, 14.6], [-7.9, 14.7]],
  // Pixel offsets used by animation-test/generate_directional_walk.py.
  walkArmSteps: [1, 2, 1, 0, -1, -2, -1, 0],
  walkBodyBob: [0, -1, -2, -1, 0, -1, -2, -1],
  runArmSteps: [2, 3, 2, 0, -2, -3, -2, 0],
  runBodyBob: [0, -1, -2, -3, 0, -1, -2, -3],

  // Right shoulder, grip and arm outline in the unmirrored sprite's pixels.
  rightArms: [
    { shoulder: [29, 73], grip: [30, 85], outline: [[21, 70], [33, 70], [39, 78], [37, 93], [25, 96], [20, 86]] },
    { shoulder: [22, 67], grip: [21, 80], outline: [[12, 65], [26, 66], [32, 75], [29, 90], [15, 94], [10, 81]] },
    { shoulder: [21, 62], grip: [13, 73], outline: [[13, 61], [26, 63], [24, 75], [17, 86], [7, 83], [5, 71]] },
    { shoulder: [62, 58], grip: [65, 68], outline: [[59, 58], [70, 58], [73, 73], [64, 77], [59, 69]] },
    { shoulder: [55, 68], grip: [62, 72], hidden: true, spearBehindBody: true },
    { shoulder: [26, 67], spearBehindBody: true, grip: [21, 74], outline: [[15, 65], [28, 65], [29, 76], [24, 83], [14, 81]] },
    { shoulder: [55, 65], spearBehindBody: true, grip: [60, 75], outline: [[50, 62], [63, 62], [68, 74], [64, 84], [53, 82]] },
    { shoulder: [47, 71], spearBehindBody: true, grip: [47, 82], outline: [[40, 69], [53, 69], [58, 83], [53, 95], [41, 94], [36, 83]] }
  ],

  // Equipped pose offsets used by both the standing and moving character.
  heldItemPose: { restAngleOffset: .18, swingArmRotation: .72, swingBodyRotation: .14 },

  createEquipment(drawBow) {
    return {
      axe: { height: 38, mustafaHeight: 27, grip: [.17, .76], axis: [.38, -.67], normalized: true, mirror: -1 },
      sword: { height: 49, mustafaHeight: 32, grip: [36, 43], axis: [48, 237], mirror: 1, mirrorWest: -1, damage: 1, specialMultiplier: 2 },
      spear: { height: 64, mustafaHeight: 43, widthScale: .52, grip: [14, 82], axis: [0, -100], tip: [14, 2], meleeReach: 58.4, mirror: 1, damage: 1, chargedMultiplier: 4, specialMultiplier: 2.5 },
      pickaxe: { height: 37, mustafaHeight: 28, grip: [.20, .76], axis: [.38, -.67], normalized: true, mirror: 1 },
      bow: { draw: drawBow, damage: 1 }
    };
  },

  createActionClips(settings, { chopArc, swordArc, swordRelease, strikeEnemy, looseArrow, spearRelease, thrustEnemy }) {
    return {
      axe: {
        duration: settings.swingMs, cooldown: settings.interval, startDelay: settings.interval,
        map: "rural", repeat: true, contactPhase: .52, windup: -.94, followThrough: .48,
        harvest: true, arc: chopArc
      },
      sword: {
        duration: 340, cooldown: 340, releasePhase: .23, contactPhase: .43, trailEnd: .72,
        arc: swordArc, release: swordRelease, attack: strikeEnemy
      },
      bow: { duration: 520, cooldown: 600, releasePhase: .72, release: looseArrow },
      spear: {
        duration: 390, cooldown: 500, releasePhase: .24, contactPhase: .52,
        release: spearRelease, attack: thrustEnemy
      },
      pickaxe: {
        duration: 320, cooldown: settings.interval, contactPhase: .58, windup: -1.22, followThrough: .32,
        repeat: true, harvest: true, mining: true, arc: chopArc
      }
    };
  }
};
