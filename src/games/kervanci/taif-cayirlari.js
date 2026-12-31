"use strict";

// A spring pasture on the high ground above Taif. The same bank vertices are
// used for the offline painting, path checks, animal navigation and footfalls.
window.KervanciMeadow = (() => {
  const entry = { x: 3420, y: 1480, facing: 4 };
  function spring(id, x, y, shore) {
    const points = [];
    for (let i = 0; i < shore.length; i++) {
      const n = shore.length;
      const a = shore[(i + n - 1) % n], b = shore[i], c = shore[(i + 1) % n], d = shore[(i + 2) % n];
      for (let j = 0; j < 6; j++) {
        const t = j / 6;
        points.push([0,1].map(k => b[k] + (c[k]-b[k])*t*t*(3-2*t)
          + .5*t*(1-t)*((1-t)*(c[k]-a[k]) + t*(b[k]-d[k]))));
      }
    }
    const radius = Math.ceil(Math.max(...points.map(([u,v]) => Math.hypot(u-x,v-y))));
    return { type: "water", id, x, y, points, radius };
  }

  // Source x, y and collar angle in degrees per frame, before scaling and mirroring.
  const neckFrames = {
    k: [
      120,37,0, 120,39,0, 120,41,0, 120,42,0, 120,43,0, 120,44,0, 120,44,0, 120,43,0,
      120,41,0, 120,39,0, 120,37,0, 120,36,0, 120,35,0, 120,36,0, 120,37,0, 120,39,0,
      120,40,0, 120,42,0, 120,43,0, 120,44,0, 120,44,0, 120,42,0, 120,41,0, 120,38,0,
      120,37,0, 120,35,0, 120,35,0, 120,36,0, 120,37,0, 120,39,0, 120,40,0, 120,42,0,
      120,43,0, 120,44,0, 120,44,0, 120,42,0, 120,41,0, 120,38,0, 120,37,0, 120,35,0,
      120,35,0, 120,37,0, 120,38,0, 120,40,0, 120,41,0, 120,43,0, 120,44,0, 120,44,0,
    ],
    kd: [
      138,36,33, 140,39,33, 140,40,33, 142,41,33, 142,41,33, 142,39,33, 140,37,33, 140,35,33,
      140,34,33, 140,34,33, 140,34,33, 140,36,33, 141,38,33, 142,40,33, 144,42,33, 144,43,33,
      144,42,33, 144,40,33, 143,39,33, 141,36,33, 140,36,33, 140,35,33, 140,34,33, 140,36,33,
      142,37,33, 142,40,33, 143,41,33, 144,43,33, 144,42,33, 144,40,33, 143,39,33, 142,36,33,
      140,36,33, 140,34,33, 140,34,33, 140,36,33, 142,38,33, 142,40,33, 144,41,33, 144,43,33,
      144,43,33, 144,41,33, 144,39,33, 142,37,33, 141,36,33, 140,35,33, 140,35,33, 140,36,33,
    ],
    d: [
      135,49,42, 135,51,42, 137,52,42, 137,54,42, 139,55,42, 139,57,42, 139,57,42, 141,56,42,
      139,55,42, 139,53,42, 138,52,42, 137,49,42, 135,48,42, 135,48,42, 135,47,42, 135,49,42,
      137,50,42, 137,52,42, 137,53,42, 139,56,42, 139,57,42, 141,56,42, 141,55,42, 139,53,42,
      139,53,42, 137,49,42, 137,49,42, 135,48,42, 135,48,42, 135,49,42, 135,50,42, 137,52,42,
      137,53,42, 139,56,42, 139,57,42, 139,56,42, 139,55,42, 139,53,42, 139,52,42, 137,49,42,
      137,49,42, 135,48,42, 135,48,42, 135,49,42, 135,50,42, 137,52,42, 137,53,42, 139,56,42,
      139,57,42, 141,56,42, 139,55,42, 139,53,42, 139,53,42, 137,49,42, 137,49,42, 135,48,42,
      135,48,42, 135,49,42, 135,49,42, 137,52,42, 137,53,42, 139,55,42, 139,56,42, 139,57,42,
    ],
    gd: [
      132,46,34, 132,49,34, 132,50,34, 134,49,34, 134,48,34, 132,45,34, 132,43,34, 130,41,34,
      128,40,34, 128,39,34, 128,40,34, 130,42,34, 130,44,34, 132,46,34, 132,47,34, 133,50,34,
      134,50,34, 134,48,34, 132,47,34, 131,44,34, 130,42,34, 130,40,34, 128,39,34, 128,41,34,
      130,41,34, 130,45,34, 130,45,34, 132,48,34, 132,50,34, 134,49,34, 134,48,34, 132,45,34,
      132,44,34, 130,40,34, 130,40,34, 128,39,34, 128,41,34, 130,43,34, 130,44,34, 132,47,34,
      132,49,34, 134,50,34, 134,50,34, 133,48,34, 132,45,34, 130,42,34, 130,41,34, 128,40,34,
    ],
    g: [
      119,54,0, 119,56,0, 119,57,0, 119,60,0, 119,62,0, 119,64,0, 119,64,0, 119,62,0,
      119,61,0, 119,58,0, 119,58,0, 119,54,0, 119,53,0, 119,52,0, 119,53,0, 119,55,0,
      119,57,0, 119,59,0, 119,61,0, 119,63,0, 119,63,0, 119,61,0, 119,60,0, 119,58,0,
      119,57,0, 119,54,0, 119,53,0, 119,52,0, 119,52,0, 119,55,0, 119,56,0, 119,59,0,
      119,60,0, 119,63,0, 119,63,0, 119,62,0, 119,61,0, 119,59,0, 119,58,0, 119,56,0,
      119,54,0, 119,52,0, 119,52,0, 119,54,0, 119,55,0, 119,58,0, 119,59,0, 119,62,0,
    ],
    sahlan: [
      138,53,40, 138,53,40, 138,53,40, 138,54,43, 138,54,43, 138,54,43, 139,53,42, 138,48,36,
      133,46,34, 129,42,31, 126,41,28, 122,37,23, 121,36,17, 119,33,12, 118,31,8, 118,30,4,
      117,36,4, 117,36,3, 117,35,3, 117,33,3, 117,33,3, 117,33,3, 117,33,3, 117,33,3,
      116,34,3, 117,34,3, 117,34,5, 119,35,9, 119,36,12, 120,37,14, 121,37,18, 122,39,20,
      123,40,24, 125,43,26, 126,44,27, 131,49,38, 136,52,48, 141,57,61, 147,61,75, 151,70,97,
      150,70,102, 151,72,108, 151,72,107, 151,72,106, 150,73,109, 150,73,108, 149,73,106, 148,73,105,
      146,69,100, 146,67,97, 146,66,95, 145,61,79, 142,58,65, 133,50,46, 129,47,30, 126,44,20,
      125,43,20, 124,41,19, 123,41,18, 123,40,15, 123,40,15, 123,40,15, 124,41,15, 124,41,15,
      123,43,18, 125,44,21, 126,46,23, 128,47,26, 128,47,25, 128,47,25, 128,47,25, 128,47,25,
      130,47,32, 131,46,32, 131,46,32, 133,47,32, 134,49,35, 136,51,36, 138,53,39, 139,54,40,
    ],
    donus: [
      74,39,5, 75,40,14, 76,40,18, 77,40,24, 79,41,28, 82,41,37, 87,42,43, 92,42,44,
      95,41,43, 93,41,38, 90,41,30, 88,40,33, 90,42,17, 84,42,13, 80,44,7, 74,46,0,
      71,47,0, 72,47,0, 74,45,6, 75,44,10, 74,45,14, 73,45,17, 75,44,18, 78,43,27,
      94,42,43, 93,42,40, 92,42,30, 90,41,26, 89,40,23, 86,40,18, 84,40,12, 74,40,4,
    ],
  };

  // One non-combat animal per meadow. The route supplies its own entrance.
  function wildMustang(map, blocked, random = Math.random, hazard = ()=>false, generation=0) {
    const { entry } = map.landscape.config;
    const side = entry.x < map.width / 2 ? 1 : -1;
    const home = { x: entry.x + side * (255+(generation%3)*145),
      y: entry.y - 85 + (generation%2)*240 };
    const horse = { ...home, type:"mustang", wild:true, catchable:true, owner:null,
      state: "roam", facing: side > 0 ? 2 : 6, update, draw, neck, attach, pull, release, evade };
    const sheets = {};
    let held = false, dash = null;
    function sheet(key) {
      if (!sheets[key]) {
        const image = sheets[key] = new Image();
        image.src = "../../../assets/image/hayvan/horse_mustang_ozel/"+key+".webp";
      }
      return sheets[key];
    }
    sheet("sahlan");
    const turns = new Image();
    turns.src = "../../../assets/image/hayvan/horse_mustang_ozel/donus.webp";
    let bearing = horse.facing, turnFrame = -1, turnMirror = false;
    function rotate(dt, target, rate=5) {
      const delta = (target-bearing+12)%8-4;
      const step = Math.sign(delta)*Math.min(Math.abs(delta),dt*rate);
      const before = bearing;
      bearing = (bearing+step+8)%8;
      horse.facing = Math.round(bearing)%8;
      turnFrame = -1;
      if (Math.abs(delta) <= Math.abs(step)) return;
      const mid = (before+step/2+8)%8;
      turnMirror = mid > 4;
      const forward = (step > 0) !== turnMirror;
      const index = Math.min(15,Math.floor((turnMirror ? 8-mid : mid)*4));
      turnFrame = forward ? index : 31-index;
    }
    const dirs = ["k","kd","d","gd","g","gd","d","kd"];
    // Mean silhouette height and hoof baseline, measured across each run.
    const poses = {
      k: [120,120,104], kd: [112,121,108], d: [115,113,82],
      gd: [110,120,102], g: [119,124,104], sahlan: [118,127,105]
    };
    let probe = 0, detour = 1;
    let phase = 0, heading = side > 0 ? 0 : Math.PI, remaining = 1, turn = 0;
    let flip = side < 0;
    function clear(x,y) {
      return x > 55 && y > 55 && x < map.width-55 && y < map.height-55 && !blocked(x,y,42);
    }
    for (let i=0; i<64 && !clear(horse.x,horse.y); i++) {
      horse.x = home.x + Math.cos(i*2.4)*18*Math.sqrt(i);
      horse.y = home.y + Math.sin(i*2.4)*18*Math.sqrt(i);
    }
    Object.assign(home, { x:horse.x, y:horse.y });
    function steer(preferred) {
      // Keep a consistent side around a cliff even when the player is directly behind.
      let best = heading, score = -Infinity;
      for (const offset of [0,1,-1,2,-2,3,-3,4]) {
        const angle = preferred + detour*offset*Math.PI/4;
        const ux = Math.cos(angle), uy = Math.sin(angle);
        let free = 0;
        for (const ahead of [12,36,64,92]) {
          if (!clear(horse.x+ux*ahead,horse.y+uy*ahead)) break;
          free = ahead;
        }
        if (free === 92 && !offset) return preferred;
        const value = free + 20*Math.cos(angle-preferred) + 14*Math.cos(angle-heading);
        if (value > score) { best = angle; score = value; }
      }
      if (Math.abs(Math.sin(best-preferred)) > .1) detour = Math.sign(Math.sin(best-preferred));
      return best;
    }
    function attach() {
      if (held) return false;
      held = true;
      for (const key of new Set(dirs)) sheet(key);
      return true;
    }
    function rear(player) {
      if (horse.state === "rear") return;
      horse.state = "rear";
      turnFrame = -1;
      phase = 0;
      // Avoid flipping an east/west-facing animal across the knot on contact.
      flip = held && horse.facing%4 !== 0 ? horse.facing>4 : horse.x > player.x;
    }
    function pull(player,dx,dy) {
      if (!held) return;
      rear(player);
      const steps = Math.ceil(Math.hypot(dx,dy)/2);
      for (let i=0;i<steps;i++) {
        const x = horse.x+dx/steps, y = horse.y+dy/steps;
        if (!clear(x,y)) return false;
        horse.x = x;
        horse.y = y;
      }
      return true;
    }
    function release(escaped) {
      held = false;
      probe = turn = 0;
      if (dash || escaped) {
        horse.state = "flee";
        remaining = 2;
        turnFrame = -1;
      }
      dash = null;
    }
    // Choose a clear corridor before committing to a burst. Prefer a bend away
    // from the rider, but take a shorter path if the meadow closes in.
    function planDash(player,rules) {
      const previous = dash?.index;
      const away = Math.atan2(horse.y-player.y,horse.x-player.x);
      const duration = Math.max(rules.minRunSeconds,rules.runSeconds);
      const number = (dash?.number ?? 0)+1;
      const speed = rules.runSpeed*rules.unitsPerMetre*(1+rules.speedVariation*Math.sin(number*2.4));
      const reach = speed*duration + rules.turnSpeed*rules.unitsPerMetre*rules.turnSeconds;
      let best = -Infinity, index = horse.facing, seconds=duration;
      for (let i=0;i<8;i++) {
        const angle = (i-2)*Math.PI/4;
        const ux=Math.cos(angle), uy=Math.sin(angle);
        let free=0, danger=false;
        for (let d=12;d<reach+24;d+=24) {
          const x=horse.x+ux*d, y=horse.y+uy*d;
          if (!clear(x,y) || Math.hypot(x-player.x,y-player.y)<55) break;
          if (hazard(x,y)) danger=true;
          free=d;
        }
        const alignment=Math.cos(angle-away);
        const bend = previous==null ? 0 : Math.abs((i-previous+12)%8-4);
        const available=(free-rules.turnSpeed*rules.unitsPerMetre*rules.turnSeconds)/speed;
        const score = Math.min(1,available/rules.minRunSeconds)*5 + alignment*1.6 +
          (bend===1 ? 1.1 : bend===2 ? .35 : 0) + .08*Math.sin(number*3+i) - (danger ? 2 : 0);
        if (free>0 && score>best) {
          best=score;
          index=i;
          seconds=Math.max(rules.minRunSeconds,Math.min(available,duration));
        }
      }
      dash = {index,number,speed,duration:seconds,started:dash?.started ?? false,
        preview:rules.turnSeconds,elapsed:0,turnRate:Math.abs((index-bearing+12)%8-4)/rules.turnSeconds};
    }
    function evade(dt,player,rules,elapsed) {
      if (!held) return;
      if (horse.state==="rear") {
        if (phase < 5-rules.turnSeconds || elapsed < rules.recoverySeconds) return;
        horse.state="bolting";
        bearing=horse.facing=flip ? 6 : 2;
        phase=0;
      }
      if (!dash || dash.done) planDash(player,rules);
      const turning=dash.preview>1e-9;
      const seconds=Math.min(dt,turning ? dash.preview : dash.duration-dash.elapsed);
      if (turning) {
        dash.preview-=seconds;
        rotate(seconds,dash.index,dash.turnRate);
      } else {
        dash.started=true;
        turnFrame=-1;
        bearing=horse.facing=dash.index;
      }
      const slow=rules.turnSpeed*rules.unitsPerMetre;
      const ramp=Math.min(1,(dash.elapsed+seconds/2)/rules.accelerationSeconds);
      const speed=turning ? slow : slow+(dash.speed-slow)*ramp;
      heading=(bearing-2)*Math.PI/4;
      const length=seconds*speed, steps=Math.ceil(length/5);
      const dx=Math.cos(heading)*length/steps, dy=Math.sin(heading)*length/steps;
      let moved=0;
      for (let i=0;i<steps;i++) {
        if (!clear(horse.x+dx,horse.y+dy)) break;
        horse.x+=dx;
        horse.y+=dy;
        moved+=length/steps;
      }
      phase+=moved/185;
      const result={mode:turning ? "turn" : "run", started:dash.started, seconds, moved};
      if (!turning) {
        if (moved+1e-6<length) {
          dash.done=result.interrupted=true;
        } else {
          dash.elapsed+=seconds;
          if (dash.elapsed+1e-9>=dash.duration) dash.done=result.finished=true;
        }
      }
      return result;
    }
    function update(dt,player) {
      if (dt <= 0) return;
      if (held) {
        // Hold the contact pose during tightening, then play one rear to its last frame.
        if (horse.state === "rear") phase = Math.min(4.999,phase+dt);
        return;
      }
      const dx = horse.x-player.x, dy = horse.y-player.y;
      const distance = Math.hypot(dx,dy);
      if (horse.state === "roam" && distance < 155) rear(player);
      if (horse.state === "rear") {
        phase += dt;
        if (phase < 5) return;
        horse.state = "flee";
        remaining = 2;
        phase = turn = 0;
      }
      const escape = horse.state === "flee";
      remaining -= dt;
      turn -= dt;
      if (escape && remaining <= 0 && distance > 365) {
        horse.state = "roam";
        remaining = turn = 0;
        return;
      }
      probe -= dt;
      if (turn <= 0 || probe <= 0) {
        let preferred = heading;
        if (turn <= 0) {
          if (escape) {
            preferred = Math.atan2(dy,dx);
            turn = .32;
          } else {
            const far = Math.hypot(home.x-horse.x,home.y-horse.y)>380;
            preferred = far ? Math.atan2(home.y-horse.y,home.x-horse.x) : random()*Math.PI*2;
            turn = 1.3 + random()*1.8;
          }
        }
        heading = steer(preferred);
        // Finish rounding the obstacle before aiming directly away again.
        if (escape && Math.cos(heading-preferred) < .8) turn = 1.5;
        probe = .16;
      }
      const target = (Math.round(heading*4/Math.PI)%8+10)%8;
      if (escape) {
        horse.facing = bearing = target;
        turnFrame = -1;
      } else rotate(dt,target);
      const step = (escape ? 235 : 52)*dt;
      const angle = turnFrame < 0 ? heading : (bearing-2)*Math.PI/4;
      const x = horse.x + Math.cos(angle)*step, y = horse.y + Math.sin(angle)*step;
      if (!clear(x,y)) {
        probe = 0;
        return;
      }
      horse.x = x;
      horse.y = y;
      phase += dt*(escape ? 1.2 : .55);
    }
    // Hit testing and rendering must sample exactly the same animation pose.
    function visual() {
      if (turnFrame >= 0 && turns.naturalWidth) {
        return {key:"donus", image:turns, frame:turnFrame, mirror:turnMirror,
          cx:72,foot:96,scale:1,w:144,h:112,shadow:16+21*Math.abs(Math.sin(bearing*Math.PI/4))};
      }
      const rear = horse.state === "rear";
      const key = rear ? "sahlan" : dirs[horse.facing];
      const ms = phase*1000, t = ms%250;
      const frame = (Math.floor(ms/250)*4 + (t<60 ? 0 : t<130 ? 1 : t<190 ? 2 : 3)) %
        (rear ? 80 : key==="d" ? 64 : 48);
      const mirror = rear ? flip : horse.facing>4;
      const [cx,foot,height] = poses[key];
      return {key,image:sheet(key),frame,mirror,cx,foot,scale:(rear ? 82 : 73)/height,
        w:240,h:135,shadow:key==="g" || key==="k" ? 16 : 37};
    }
    function neck() {
      const {key,image,frame,mirror,cx,foot,scale} = visual();
      if (!image.naturalWidth) return null;
      const data = neckFrames[key], i = frame*3, sign = mirror ? -1 : 1;
      return {x:horse.x+(data[i]-cx)*scale*sign, y:horse.y+(data[i+1]-foot)*scale,
        angle:data[i+2]*sign*Math.PI/180, radius:key==="donus" ? 7 : 10*scale};
    }
    function draw(ctx) {
      const {image,frame,mirror,cx,foot,scale,w,h,shadow} = visual();
      if (!image.naturalWidth) return;
      ctx.save();
      ctx.translate(horse.x, horse.y);
      ctx.scale(mirror ? -1 : 1,1);
      ctx.fillStyle = "#27150852";
      ctx.beginPath();
      ctx.ellipse(0,0,shadow,7,0,0,Math.PI*2);
      ctx.fill();
      ctx.scale(scale,scale);
      ctx.drawImage(image, frame%8*w, Math.floor(frame/8)*h,w,h,-cx,-foot,w,h);
      ctx.restore();
    }
    return horse;
  }

  function plan(map) {
    const water = [
      spring("west", 1310, 1150, [
        [925,1180],[964,1080],[1100,1040],[1160,945],[1290,927],[1340,864],
        [1310,760],[1370,684],[1510,660],[1630,740],[1570,825],[1450,866],
        [1430,946],[1540,1016],[1605,1100],[1560,1180],[1620,1270],[1490,1340],
        [1350,1300],[1240,1340],[1130,1300],[1080,1245],[990,1245]
      ]),
      spring("east", 2730, 1180, [
        [2395,1140],[2470,1065],[2580,1040],[2660,974],[2820,969],[2880,1030],
        [2850,1090],[2960,1130],[3045,1210],[2960,1300],[2850,1290],[2790,1340],
        [2620,1330],[2535,1260],[2440,1235]
      ]),
      spring("south", 2110, 2230, [
        [1850,2230],[1940,2140],[2070,2130],[2160,2070],[2280,2110],[2270,2220],
        [2340,2300],[2260,2380],[2120,2360],[2060,2300],[1930,2310]
      ])
    ];
    const paths = [
      { width: 79, points: [[3910,1480],[3440,1480],[3200,1435],[3020,1455],[2730,1580],
        [2490,1575],[2200,1470],[1970,1480],[1670,1655],[1340,1710],[1040,1600],[795,1510],
        [540,1530],[280,1650],[-60,1620]] },
      { width: 39, points: [[3200,1435],[3245,1280],[3130,980],[2940,780],[2670,700],
        [2440,785],[2240,1050],[2120,1270],[2200,1470]] },
      { width: 29, taper: true, points: [[2940,780],[3130,630],[3410,545],[3530,395]] },
      { width: 41, points: [[1990,1470],[1820,1220],[1890,960],[1770,630],[1610,480],[1460,455],
        [1180,580],[945,810],[715,980],[655,1240],[795,1510]] },
      { width: 31, taper: true, points: [[945,810],[790,685],[510,640],[335,490]] },
      { width: 25, points: [[1770,630],[2040,545],[2330,610],[2670,700]] },
      { width: 41, points: [[3020,1455],[2970,1740],[2740,1920],[2580,2150],[2490,2460],
        [2220,2590],[1900,2550],[1640,2370],[1580,2080],[1680,1650]] },
      { width: 31, points: [[1580,2080],[1300,1990],[980,2110],[770,1970],[540,1530]] },
      { width: 25, taper: true, points: [[980,2110],[840,2330],[540,2460],[390,2660]] },
      { width: 29, taper: true, points: [[2740,1920],[2940,2100],[3170,2170],[3330,2390],[3550,2440]] }
    ];
    // Keep the centre open for grazing. The ridges frame three distinct basins.
    const ridges = [
      [1,40,280,470],[2,364,382,495],[8,705,270,383],[3,894,428,284],
      [8,1215,185,440],[1,1660,271,320],[0,1920,294,435],[8,2170,333,291],
      [3,2670,242,397],[8,3030,405,326],[1,3370,273,395],[0,3735,302,465],
      [3,158,910,430],[1,197,1140,330],[8,469,1040,263],
      [4,1200,900,95],[6,1150,922,63],[8,1580,626,188],
      [3,2090,863,266],[4,2180,933,89],[6,2350,705,92],
      [8,2585,962,259],[1,2770,887,218],[4,2970,1090,93],
      [1,3760,826,320],[8,3510,930,289],[7,3580,1012,114],
      [1,115,2120,420],[8,341,2025,354],[3,580,2175,317],
      [8,185,2820,390],[0,840,2740,352],[1,1080,2595,330],[8,1260,2490,240],
      [4,1330,1785,100],[6,1410,1820,69],[7,1270,1860,95],
      [8,1930,2075,280],[6,2130,2010,98],[5,1840,2110,74],
      [8,2150,2820,430],[1,2770,2700,294],[3,3020,2825,370],
      [8,3420,2075,360],[1,3660,1970,327],[3,3835,2120,256],[0,3720,2720,400],
      [4,3160,1810,85],[5,3200,1830,59],[6,570,1430,87],[7,2175,1670,96]
    ];
    const resources = {
      wood: [[3080,1350],[1760,1180],[2380,1320],[1030,706],[1520,1440],[2430,2330],[665,2320],[1040,1830]],
      food: [[3280,1145],[3030,1700],[2480,1380],[2220,1930],[2820,2250],[1590,872],
        [1300,1410],[790,1160],[1030,2250],[360,1370],[1840,740],[2220,2480]],
      wildPalm: [[3460,1250]], oasisFlax: [[3380,1650]], desertHemp: [[3675,1280]], wildHemp: [[3580,1740]],
      sandstone: [[3535,1060]], limestone: [[3450,2160]], stone: [[3185,1980]], rockSalt: [[2500,1010]],
      copper: [[1830,2175]], tin: [[1360,1885]], lead: [[1280,2570]], iron: [[545,1110]],
      silver: [[2090,955]], gold: [[2130,401]], agate: [[680,360]], diamond: [[265,455]]
    };
    const saplings = [
      [3,3190,1255,.74],[3,3100,1120,.62],[3,3030,1030,.83],
      [2,1590,987,.78],[2,1690,1060,.69],[2,1680,1295,.83],
      [5,1430,1390,.65],[3,1250,805,.74],[3,1130,760,.57],
      [2,664,2235,.63],[2,524,2240,.82],[2,770,2270,.73],
      [1,2315,1395,.85],[1,2350,1170,.56],[6,2380,2200,.65],
      [5,970,1760,.69],[5,860,1790,.82],[3,1940,1920,.7],
      [2,3100,1900,.7],[2,3230,1930,.9],[2,3300,1815,.61]
    ];
    const habitat = { fox: {x:730,y:1250}, pars: {x:445,y:528}, lion: {x:465,y:2530},
      deer: {x:3010,y:1620}, bandit: {x:1180,y:1600} };
    const packs = [
      ["rabbit",[[3180,1155],[3345,1215],[3210,1320]]],["rabbit",[[1570,1510],[1430,1500],[1630,1430]]],
      ["rabbit",[[880,1810],[1020,1900],[930,1870]]],["rabbit",[[2600,2360],[2670,2400]]],
      ["gazelle",[[2490,1670],[2570,1740],[2670,1690],[2760,1760]]],
      ["gazelle",[[390,1750],[465,1810],[520,1710]]],["gazelle",[[1250,615],[1280,535],[1110,610]]],
      ["stork",[[2845,1360],[2755,1395]]],["stork",[[955,1300],[1060,1330]]],
      ["stork",[[2090,2420],[2160,2420]]],
      ["crow",[[3300,1400],[3370,1440]]], ["oriole",[[1050,920]]], ["kingfisher",[[3060,1430]]],
      ["quail",[[3010,1480],[3070,1525]]], ["partridge",[[2920,1680]]],
      ["lark",[[3160,1480],[3230,1520]]], ["hawk",[[3560,1550]]]
    ];
    const population = packs.flatMap(([type, positions], herd) => positions.map(([x,y], i) => ({
      type, x, y, id: "k3-" + herd + "-" + i, herd, group: window.KervanciFauna.species[type].group,
      species: window.KervanciFauna.species[type].name, tier: window.KervanciFauna.species[type].tier
    })));
    return { width: 3840, height: 2880, seed: 1729, paths, ridges, water, saplings, habitat, wildMustang,
      resources, population, entry, exit: { ...map.exit, x: 3740, y: 1480 }, enemySpawn: {x:1920,y:1580},
      groundFile: "taif-cayirlari.webp", channel: water.flatMap(pool => pool.points.filter((_,i) => i%12===0)) };
  }
  return { name: "Taif Çayırları", entry, plan, wildMustang };
})();
