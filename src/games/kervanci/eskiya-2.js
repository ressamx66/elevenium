"use strict";

window.KervanciBanditTwo = (() => {
  const directions = ["north", "northeast", "east", "southeast", "south"];
  // Horizontal centers of the five poses on the supplied idle strip.
  const centers = [1959, 1516, 1083, 659, 230];

  function create(root, height) {
    function load(path) {
      const image = new Image();
      image.src = root + path;
      return image;
    }
    const folder = "npc/eskiya-02/";
    const idle = load(folder + "eskiya-2_idle.png");
    const sword = load("silah/sword-demir_01.png");
    const clips = directions.map(key => {
      const set = window.KervanciBanditFrames[key];
      return Object.fromEntries(Object.entries(set).map(([name, clip]) => {
        const sheet = load(folder + clip.image);
        const hand = clip.handOverlay && load(folder + clip.handOverlay);
        return [name, { ...clip, sheet, hand }];
      }));
    });
    const contacts = [];
    let duration = 0;
    for (const f of clips[0].attack.frames) {
      if (f.event?.startsWith("swing_")) contacts.push(duration);
      duration += f.durationMs;
    }
    const tail = duration - contacts[0];

    function advanceAttack(actor, now, strike) {
      if (actor.attackAt) {
        if (now < actor.attackAt) return;
        actor.contactAt = actor.attackAt;
        actor.attackAt = 0;
        actor.readyAt = actor.contactAt + actor.stats.recover;
      }
      const age = now - actor.contactAt + contacts[0];
      while (actor.nextContact < contacts.length && age >= contacts[actor.nextContact]) {
        actor.nextContact++;
        strike();
        if (actor.contactAt === -Infinity) break;
      }
    }

    function timedFrame(clip, age) {
      for (const frame of clip.frames) {
        age -= frame.durationMs;
        if (age < 0) return frame;
      }
      return clip.frames.at(-1);
    }

    function drawSword(ctx, grip) {
      if (!sword.naturalWidth) return;
      ctx.save();
      ctx.translate(grip.x, grip.y);
      ctx.rotate(grip.angleDeg * Math.PI / 180);
      ctx.scale(grip.lengthScale, 1);
      ctx.rotate(-Math.atan2(237, 48));
      ctx.scale(.49, .49);
      ctx.drawImage(sword, -36, -43);
      ctx.restore();
    }

    function draw(ctx, actor, now) {
      const mirrored = actor.facing > 4;
      const index = mirrored ? 8 - actor.facing : actor.facing;
      const set = clips[index];
      let clip, frame;
      if (!actor.hp) {
        clip = set.fall;
        frame = timedFrame(clip, now - actor.hitAt);
      } else if (actor.attackAt || now - actor.contactAt < tail) {
        clip = set.attack;
        frame = timedFrame(clip, now - (actor.attackAt || actor.contactAt) + contacts[0]);
      } else if (actor.walking) {
        clip = set.walk;
        const step = Math.floor((now - actor.walkStart) * clip.fps / 1000);
        frame = { sourceX: clip.frameOrder[step % clip.frameOrder.length] * clip.frameWidth };
      }
      ctx.save();
      ctx.translate(actor.x, actor.y + 5);
      ctx.fillStyle = "#37261755";
      ctx.beginPath();
      ctx.ellipse(0, 0, height * .24, height * .09, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.scale((mirrored ? -1 : 1) * height / 256, height / 256);
      if (clip?.sheet.naturalWidth) {
        const w = clip.frameWidth, h = clip.frameHeight;
        ctx.translate(-w / 2, -h);
        ctx.drawImage(clip.sheet, frame.sourceX, 0, w, h, 0, 0, w, h);
        if (frame.grip) {
          drawSword(ctx, frame.grip);
          if (clip.hand.naturalWidth) ctx.drawImage(clip.hand, frame.sourceX, 0, w, h, 0, 0, w, h);
        }
      } else if (idle.naturalWidth) {
        const scale = 256 / 724;
        ctx.drawImage(idle, centers[index] - 190, 0, 380, 724, -190 * scale, -256, 380 * scale, 256);
      }
      ctx.restore();
    }
    return { contacts, tail, advanceAttack, draw };
  }

  return { create };
})();
