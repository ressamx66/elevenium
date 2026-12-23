(() => {
  "use strict";
  const deer = window.KervanciDeerAnimation;
  const get = id => document.getElementById(id);
  const canvas = get("stage");
  const ctx = canvas.getContext("2d");
  const fps = 12;
  // Zero-based contact frames, longitudinal offsets and dust counts.
  const clips = {
    sword: {
      label: "Kılıç", frames: 12, contacts: [[7,13,22],[8,-18,14]],
      phases: [[0,"İsabet"],[2,"Yana savrulma"],[5,"Devrilme"],[8,"Yere temas"],[11,"Yerde"]]
    },
    spear: {
      label: "Mızrak", frames: 15, contacts: [[7,-21,17],[11,16,19]],
      phases: [[0,"İsabet"],[2,"Geriye sendeleme"],[5,"Arka ayakların çöküşü"],[9,"Öne kapanma"],[14,"Yerde"]]
    },
    arrow: {
      label: "Ok", frames: 18, contacts: [[10,24,10],[13,-12,22]],
      phases: [[0,"İsabet"],[3,"Sendeleme"],[8,"Diz çökme"],[12,"Yana düşüş"],[17,"Yerde"]]
    }
  };
  let weapon = "sword";
  const sprites = {};
  const clamp = t => Math.max(0, Math.min(1, t));
  const directions = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"];
  const modes = {
    idle: { label: "Duruş", speed: 0, lead: .85, advance: 6 },
    walk: { label: "Yürüyüş", speed: 64, lead: .88, advance: 39 },
    run: { label: "Koşu", speed: 192, lead: .55, advance: 68 }
  };
  let row = 2, mode = "walk", time = -modes.walk.lead, paused = false;
  let previous = null, ready = false;
  const background = document.createElement("canvas");
  background.width = canvas.width;
  background.height = canvas.height;

  // Paint the stationary ground once. Keep the middle clear for the hooves.
  function landscape(g) {
    g.scale(2, 2);
    let seed = 1293;
    function rand() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const sand = g.createRadialGradient(448, 140, 10, 480, 180, 525);
    sand.addColorStop(0, "#e9c38b");
    sand.addColorStop(.68, "#d3a66e");
    sand.addColorStop(1, "#b6804c");
    g.fillStyle = sand;
    g.fillRect(0, 0, 940, 380);
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = rand() < .5 ? "#86492119" : "#fff0b72b";
      g.fillRect(rand()*940, rand()*380, 1+rand()**5*10, 1+rand()*1.8);
    }
    for (let i = 0; i < 95; i++) {
      const x = rand()*940, y = rand()*380;
      if (Math.abs(x-470) < 260 && y > 30 && y < 355) continue;
      g.save();
      g.translate(x,y);
      const size = .4+rand()*.85;
      g.scale(size,size);
      g.fillStyle = "#63371935";
      g.beginPath(); g.ellipse(4,0,13,3,0,0,Math.PI*2); g.fill();
      if (rand() < .35) {
        g.fillStyle = "#926746";
        g.beginPath(); g.moveTo(-9,-2);g.lineTo(-5,-8);g.lineTo(3,-9);g.lineTo(9,-3);g.lineTo(5,0);g.lineTo(-7,0);g.fill();
        g.fillStyle = "#edc791";
        g.beginPath();g.moveTo(-9,-2);g.lineTo(-5,-8);g.lineTo(3,-9);g.lineTo(0,-5);g.fill();
      } else {
        for(let k=0;k<12;k++) {
          const tip = rand()*28-14;
          g.fillStyle = ["#836029","#b0913b","#e5c15e","#ffdb83"][k%4];
          g.beginPath();g.moveTo(tip*.32,0);g.quadraticCurveTo(tip*.48,-10,tip,-5-rand()*14);
          g.lineTo(tip*.32+2.7,0);g.fill();
        }
      }
      g.restore();
    }
  }

  function setPaused(value) {
    paused = value;
    get("play").textContent = value ? "Oynat" : "Duraklat";
    previous = null;
  }
  function replay() {
    time = -modes[mode].lead;
    setPaused(false);
  }
  function toggle() {
    if (paused && time >= clips[weapon].frames/fps) replay();
    else setPaused(!paused);
  }
  function seek(column) {
    setPaused(true);
    time = Math.min(clips[weapon].frames-1, Math.max(0,column))/fps;
    draw();
  }
  const current = () => Math.min(clips[weapon].frames-1, Math.floor(time*fps+1e-7));
  function step(by) { seek(current()+by); }
  get("play").onclick = toggle;
  get("prev").onclick = () => step(-1);
  get("next").onclick = () => step(1);
  get("replay").onclick = replay;
  get("seek").oninput = event => seek(Number(event.target.value)-1);
  window.addEventListener("keydown", event => {
    if (event.target.tagName === "SELECT") return;
    if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
      event.preventDefault();
      step(event.code === "ArrowRight" ? 1 : -1);
    } else if (event.code === "Space" && !event.target.matches("input[type=checkbox]")) {
      event.preventDefault();
      toggle();
    }
  });
  function chooseWeapon(key) {
    weapon = key;
    const clip = clips[key];
    for (const b of get("weapon").children) b.setAttribute("aria-pressed", b.dataset.weapon === key);
    get("seek").max = clip.frames;
    get("clip").textContent = clip.label+" · "+(clip.frames/fps).toLocaleString("tr-TR")+" sn";
    replay();
  }
  for (const button of get("weapon").children) {
    button.onclick = () => chooseWeapon(button.dataset.weapon);
  }
  chooseWeapon(weapon);
  for (const button of get("motion").children) {
    button.onclick = () => {
      mode = button.dataset.mode;
      for (const b of get("motion").children) b.setAttribute("aria-pressed", b === button);
      replay();
    };
  }
  deer.directions.forEach((name,index) => {
    const button = document.createElement("button");
    button.innerHTML = "<span aria-hidden='true'>" + directions[index] + "</span>" + name;
    button.setAttribute("aria-pressed", row === index);
    button.onclick = () => {
      row = index;
      for (const b of get("directions").children) b.setAttribute("aria-pressed", b === button);
      if (paused) draw();
      else replay();
    };
    get("directions").append(button);
  });

  // Project the same shoulder and shaft endpoints as the 3D impact pose.
  function flyingArrow(side, front) {
    const sign = side < -.1 ? -1 : 1;
    const dx = -22*side-15*front*sign;
    const dy = .18*(-22*front+15*side*sign)-.984*15;
    const len = Math.hypot(dx,dy);
    ctx.save();
    ctx.translate(10*side-front*8*sign, .18*(10*front+8*sign*side)-.984*52);
    ctx.rotate(Math.atan2(dy,dx));
    ctx.translate(-time*650,0);
    ctx.fillStyle = "#4c2b20"; ctx.fillRect(0,-1.15,len,2.3);
    ctx.fillStyle = "#efb872"; ctx.fillRect(0,-.8,len,.88);
    ctx.fillStyle = "#403330";
    ctx.beginPath();ctx.moveTo(-3,0);ctx.lineTo(3,-2.3);ctx.lineTo(3,2.3);ctx.fill();
    ctx.fillStyle = "#e8d8b5";
    ctx.beginPath();ctx.moveTo(len*.68,0);ctx.lineTo(len,-3);ctx.lineTo(len,3);ctx.fill();
    ctx.fillStyle = "#fff2ce";ctx.fillRect(len-2,-2.4,1.3,4.8);
    ctx.restore();
  }

  // The weapon is only drawn in the preview. Keep its pivot at the point of
  // impact as the animal moves away, so the weapon never follows the fall.
  function meleeStrike(side, front, travel, drift) {
    if (time < -.29 || time > .24) return;
    const blade = weapon === "sword";
    const image = sprites[weapon+"Item"];
    const facing = side < -.1 ? -1 : 1;
    const reach = blade ? 14 : 23;
    ctx.save();
    ctx.translate((reach-travel)*side-drift, -50+front*(reach*.18-travel*.125));
    ctx.scale(facing,1);
    ctx.globalAlpha = clamp((time+.29)/.09)*clamp((.24-time)/.1);
    if (blade) {
      // The sword's grip is at (36,43) and the tip points down in the source.
      const angle = 1.28*Math.sin(clamp((time+.22)/.44)*Math.PI-Math.PI/2);
      ctx.translate(48,4);
      ctx.rotate(Math.PI/2+.22-angle);
      ctx.scale(.205,.205);
      ctx.drawImage(image,-36,-43);
    } else {
      // Move the spear tip to the chest, then pull it clear on the same axis.
      const distance = 76*clamp(Math.abs(time)/(time < 0 ? .27 : .21))**1.5;
      ctx.rotate(.13);
      ctx.translate(distance,0);
      ctx.rotate(-Math.PI/2);
      ctx.scale(.61,.61);
      ctx.drawImage(image,-14,-2);
    }
    ctx.restore();
  }

  function dust(t, x, amount) {
    if (t < 0 || t >= .56) return;
    const u = t/.56;
    ctx.save();
    for (let i=0; i<amount; i++) {
      const drift = Math.sin(i*45.1);
      const h = 3+9*Math.abs(Math.cos(i*72));
      ctx.globalAlpha = .32*(1-u)**2;
      ctx.fillStyle = i%3 ? "#ffe2a1" : "#aa693e";
      ctx.beginPath();
      ctx.arc(x+drift*(6+u*35),-h*Math.sin(u*2.55)+Math.cos(i)*3,1+u*4+i%4,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }

  function movement(advance, side, front) {
    const ease = end => 1-(1-clamp(time*fps/end))**2;
    if (weapon === "sword") {
      // Forward momentum decays while the shoulder is knocked sideways.
      const lateral = (side < -.1 ? -1 : 1)*ease(7);
      return { travel: advance*.36*ease(6), drift: -front*lateral*19, depth: side*lateral*10 };
    }
    if (weapon === "spear") {
      return { travel: advance*.26*ease(2)-29*ease(8), drift: 0, depth: 0 };
    }
    return { travel: advance*(1-(1-clamp(time/.98))**1.65), drift: 0, depth: 0 };
  }

  function draw() {
    if (!ready) return;
    const { lead, speed, advance, label } = modes[mode];
    const side = Math.sin(row*Math.PI/4), front = -Math.cos(row*Math.PI/4);
    const hit = time >= 0;
    const clip = clips[weapon];
    const rate = mode === "run" ? 12 : 16;
    const columns = mode === "run" ? deer.runColumns : mode === "idle" ? 1 : deer.walkColumns;
    const col = hit ? current() : Math.floor((time+lead)*rate)%columns;
    const frame = {row, column:col, sx:col*128, sy:row*128, pose:hit ? weapon : mode};
    const { travel, drift, depth } = hit ? movement(advance,side,front) : { travel: time*speed, drift:0, depth:0 };
    const offset = travel - (weapon === "arrow" ? advance*.55 : weapon === "sword" ? advance*.16 : -14);
    const approach = mode === "run" && !hit ? 1+.36*time : 1;
    ctx.drawImage(background,0,0);
    ctx.save();
    ctx.scale(2,2);
    ctx.translate(470+(offset*side*approach+drift)*2.4,299+offset*front*.30+depth);
    ctx.scale(2.4,2.4);
    deer.drawShadow(ctx,sprites,frame,0,0);
    if (hit) {
      ctx.save();
      ctx.globalAlpha = .23*clamp((time*fps-clip.contacts[0][0]+1)/4);
      ctx.fillStyle = "#512d1a";
      ctx.filter = "blur(6px)";
      ctx.beginPath();ctx.ellipse(0,0,20+24*Math.abs(side),6,0,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
    deer.draw(ctx,sprites,frame,0,0);
    if (weapon === "arrow") {
      if (!hit && time > -.38) flyingArrow(side,front);
    } else {
      meleeStrike(side,front,travel,drift);
    }
    for (const [at, x, amount] of clip.contacts) dust(time-at/fps,x*side,amount);
    ctx.restore();
    const stage = !hit ? label : clip.phases.findLast(([at]) => col >= at)[1];
    get("phase").textContent = deer.directions[row]+" · "+stage;
    get("seek").value = hit ? col+1 : 1;
    get("counter").textContent = (hit ? col+1 : "—")+" / "+clip.frames+" kare";
  }
  function animate(now) {
    if (!paused) {
      if (previous !== null) time += Math.min(.1,(now-previous)/1000)*Number(get("rate").value);
      previous = now;
      if (time >= clips[weapon].frames/fps+.95) {
        if (get("loop").checked) replay();
        else setPaused(true);
      }
      draw();
    }
    requestAnimationFrame(animate);
  }
  landscape(background.getContext("2d"));
  const files = { idle:["idle_v2",1], walk:["walk_v2",deer.walkColumns],
    run:["run_v2",deer.runColumns], swordItem:["silah/sword-demir_01"], spearItem:["silah/mizrak-ahsap"] };
  for (const [key,clip] of Object.entries(clips)) files[key] = ["fall_"+key,clip.frames];
  Promise.all(Object.entries(files).map(async ([key,[name,count]]) => {
    const image = new Image();
    image.src = "../../assets/image/"+(count ? "hayvan/geyik1/deer_" : "")+name+".png";
    await image.decode();
    if (count && (image.naturalWidth !== count*deer.cell || image.naturalHeight !== deer.rows*deer.cell)) {
      throw new Error(name+" boyutları hatalı.");
    }
    sprites[key] = image;
  })).then(() => {
    ready = true;
    draw();
    requestAnimationFrame(animate);
  }).catch(error => { get("phase").textContent = "Yüklenemedi · "+error.message; });
})();
