"use strict";

window.KervanciLasso = (() => {
  // World space, seconds. Eight metres is slightly shorter than the spear's 355 units.
  const settings = Object.freeze({
    unitsPerMetre: 40, metres: 8, charge: .75, spin: .38,
    minFlight: .15, maxFlight: .38, rewind: .55, arc: 36, aboveHead: 16,
    tightenEnds: Object.freeze([.06,.12,.19,.25,.31,.37]),
    pullDuration: .32, pullMetres: .5, nearMetres: 4,
    // Pursuit uses metres and seconds. Speeds are metres per second.
    safeMin:4, safeMax:6, extremeMin:2, extremeMax:8,
    warningSeconds:2.5, extremeSeconds:1, retreatSeconds:.6,
    shakeStart:.75, shakeHz:9, shakeMin:.2, shakeMax:1.35,
    rope: Object.freeze({
      safe: Object.freeze({edge:"#412514",core:"#d9a46a",label:"#f9cf88"}),
      loose: Object.freeze({edge:"#0b4625",core:"#45ff79",label:"#87f6a0"}),
      tight: Object.freeze({edge:"#721815",core:"#ff4235",label:"#ff9b83"}),
      seam:"#25130885", glint:"#fff4cf96", waveTip:"#ffffde", twistSpacing:4.5, tipLength:4
    }),
    calmSeconds:12, requiredRuns:2,
    runFollowSeconds:1, minRunSeconds:2, recoverySeconds:1, turnSeconds:.5,
    runSeconds:3.2, runSpeed:5.25, speedVariation:.12, turnSpeed:1.45,
    accelerationSeconds:.48, joinSpeed:9, joinMetres:2
  });
  const range = settings.unitsPerMetre * settings.metres;
  const tau = Math.PI * 2;
  // Centre and knot in each 240 x 135 frame. A 0–5, 12–18, 19–22, 29–47.
  const spin = [65,80,105,82];
  const anchors = [
    spin,spin,spin,spin,spin,spin,
    spin,[85,77,105,84],[103,69,112,77],[141,53,124,67],
    [159,44,132,57],[184,33,146,46],[191,31,157,42],
    [197,29,166,40],[201,28,169,38],[204,27,174,36],[204,27,174,36],
    [201,28,174,40],[196,29,172,45],[188,34,168,54],[182,36,166,58],
    [174,41,163,66],[167,44,161,69],[158,51,162,74],[153,55,160,76],
    [140,64,153,84],[134,67,148,86],[116,75,139,94],[104,77,125,97],
    [83,80,100,105],[70,85,84,109],[53,86,61,114],[43,89,52,118],
    [21,100,38,123],[12,106,28,129],[0,115,9,133]
  ];
  const spinEnds = [.06,.13,.19,.25,.31,.38];
  const tighten = settings.tightenEnds.at(-1);
  // B 19–24 in the horizontal atlas, relative to the loop centre.
  const knots = [[-44,0],[-37,2],[-23,13],[-13,16],[-11,13],[-11,13]];
  const sourceAngle = Math.atan2(-11,34);
  const lerp = (a,b,t) => a+(b-a)*t;
  const smooth = t => t*t*(3-2*t);
  function fillSeconds(metres) {
    return metres<settings.extremeMin || metres>settings.extremeMax ?
      settings.extremeSeconds : settings.warningSeconds;
  }
  // One fraction of the knot-side half of the rope drives both paint and escape.
  // Keep its colour through recovery so only a change of side resets the wave.
  function advanceDanger(chase,dt) {
    if (chase.band==="safe") {
      chase.danger-=dt/settings.retreatSeconds;
      if (chase.danger<1e-9) {
        chase.danger=0;
        chase.dangerBand=null;
      }
      return;
    }
    if (chase.band!==chase.dangerBand) {
      chase.dangerBand=chase.band;
      chase.danger=0;
    }
    chase.danger+=dt/fillSeconds(chase.metres);
    if (chase.danger>=1-1e-9) chase.danger=1;
  }
  function aim(origin, point) {
    const dx = point.x-origin.x, dy = point.y-origin.y;
    const distance = Math.hypot(dx,dy);
    const scale = distance > range ? range/distance : 1;
    return { x:origin.x+dx*scale, y:origin.y+dy*scale, outside:distance>range,
      distance:Math.min(distance,range), angle:Math.atan2(dy,dx) };
  }

  // Right rein hand relative to the centre and top of each painted rider, N to NW.
  // In rear views the hand is occluded, so the rope meets the edge of the cuff.
  const darkHorse = [[10,29],[9,28],[6,29],[3,29],[-7,29],[-7,27],[-7,29],[-6,27]];
  const reinHands = {
    horse: [[10,35],[9,35],[7,35],[4,34],[-8,35],[-7,34],[-7,34],[-9,34]],
    chestnut: [[10,31],[9,29],[2,29],[2,31],[-8,30],[-5,28],[-12,27],[-9,29]],
    blackHorse:darkHorse, bayHorse:darkHorse, mustang:darkHorse
  };
  // The separate rider sprite is drawn from the saddle, with a small walking tilt.
  const saddleHands = [[10,-2],[8,-2],[5,-3],[-2,-2],[-11,-1],[-10,-2],[-8,-4],[-7,-4]];
  function grip(player,index,tilt,seat,top,painted,recoil,type) {
    const [u,v] = painted ? (reinHands[type] || reinHands.horse)[index] : saddleHands[index];
    const lean = seat.tilt || 0;
    let x = painted ? u : seat.x+u*Math.cos(lean)-v*Math.sin(lean);
    let y = painted ? top+v+seat.bob : seat.y+v*Math.cos(lean)+u*Math.sin(lean);
    if (recoil) {
      x += (y-recoil.pivot)*recoil.shear;
      y += (y-recoil.pivot)*recoil.stretch;
    }
    const c = Math.cos(tilt), s = Math.sin(tilt);
    return { x:player.x+x*c-(y-14)*s, y:player.y+14+x*s+(y-14)*c, left:x<seat.x,
      headX:player.x+seat.x, headY:player.y+(painted ? top+seat.bob : seat.y-30) };
  }

  function strokeRope(ctx,ink) {
    ctx.lineWidth = 3.3;
    ctx.strokeStyle = ink.edge;
    ctx.stroke();
    ctx.lineWidth = 1.65;
    ctx.strokeStyle = ink.core;
    ctx.stroke();
  }
  function strand(ctx,hand,knotX,knotY,sag) {
    ctx.beginPath();
    ctx.moveTo(hand.x,hand.y);
    ctx.quadraticCurveTo((hand.x+knotX)/2,(hand.y+knotY)/2+sag,knotX,knotY);
    ctx.lineCap = "round";
    strokeRope(ctx,settings.rope.safe);
  }

  // A sagging rope's halfway point is not generally the Bézier point at t=.5.
  // Reuse a small arc-length table for the wave, its tip and the braid.
  const samples=48, lengths=new Float64Array(samples+1);
  function parameterAt(distance) {
    if (distance<=0) return 0;
    if (distance>=lengths[samples]) return 1;
    let lo=0, hi=samples;
    while (hi-lo>1) {
      const mid=(lo+hi)>>1;
      if (lengths[mid]<distance) lo=mid;
      else hi=mid;
    }
    return (lo+(distance-lengths[lo])/(lengths[hi]-lengths[lo]))/samples;
  }

  function tether(ctx,hand,x,y,sag,chase) {
    const dx=x-hand.x, dy=y-hand.y, span=Math.hypot(dx,dy);
    if (span<.001) return;
    const {danger,dangerBand,elapsed}=chase, {rope}=settings;
    const intensity=Math.max(0,(danger-settings.shakeStart)/(1-settings.shakeStart));
    const shake=danger<settings.shakeStart ? 0 :
      lerp(settings.shakeMin,settings.shakeMax,smooth(intensity))*Math.sin(elapsed*tau*settings.shakeHz);
    // P(t) = hand + t * delta + t * (1-t) * bend. Shake across the
    // strand, keeping both ends pinned even for a vertical throw.
    const bx=-4*shake*dy/span, by=2*sag+4*shake*dx/span;
    for (let i=1;i<=samples;i++) {
      const weight=1-(2*i-1)/samples;
      const vx=dx+weight*bx, vy=dy+weight*by;
      lengths[i]=lengths[i-1]+Math.sqrt(vx*vx+vy*vy)/samples;
    }
    const length=lengths[samples];
    // Preserve the exact quadratic on each painted section.
    function section(a,b) {
      const ax=hand.x+a*(dx+(1-a)*bx), ay=hand.y+a*(dy+(1-a)*by);
      ctx.beginPath();
      ctx.moveTo(ax,ay);
      ctx.quadraticCurveTo(ax+(b-a)*.5*(dx+(1-2*a)*bx),ay+(b-a)*.5*(dy+(1-2*a)*by),
        hand.x+b*(dx+(1-b)*bx),hand.y+b*(dy+(1-b)*by));
    }
    ctx.lineCap="round";
    section(0,1);
    strokeRope(ctx,rope.safe);
    ctx.lineCap="butt";
    if (danger>0) {
      const centre=length/2, front=centre*(1+danger);
      const end=parameterAt(front);
      section(parameterAt(centre),end);
      strokeRope(ctx,rope[dangerBand]);
      section(parameterAt(Math.max(centre,front-rope.tipLength)),end);
      ctx.lineWidth=1;
      ctx.strokeStyle=rope.waveTip;
      ctx.stroke();
    }
    // Two batched strokes for slanted fibres, continuous across the colour change.
    for (let layer=0;layer<2;layer++) {
      ctx.beginPath();
      for (let d=1.5+layer;d<length-1;d+=rope.twistSpacing) {
        const t=parameterAt(d);
        const px=hand.x+t*(dx+(1-t)*bx), py=hand.y+t*(dy+(1-t)*by);
        const vx=dx+(1-2*t)*bx, vy=dy+(1-2*t)*by;
        const scale=.88/Math.max(.001,Math.sqrt(vx*vx+vy*vy));
        const u=(vx-vy)*scale, v=(vy+vx)*scale;
        ctx.moveTo(px-u,py-v);
        ctx.lineTo(px+u,py+v);
      }
      ctx.lineWidth=.8;
      ctx.strokeStyle=layer ? rope.glint : rope.seam;
      ctx.stroke();
    }
  }

  function create(assetRoot,{targets=()=>[],clear=()=>true,onTame,onEscape}={}) {
    const sheet = new Image();
    sheet.src = assetRoot+"davranis/kement/kement-atlas.png";
    const collarSheet = new Image();
    collarSheet.src = assetRoot+"davranis/kement/kement-yakala.png";
    let cast = null, lastContact = null;
    let debug = false;
    function cancel(escaped=false) {
      const horse = cast?.horse;
      // Show the wave touching the knot for the impact frame only. Release is
      // immediate even if rendering is skipped, and a new cast never inherits it.
      lastContact = escaped && cast?.chase?.danger===1 ? cast : null;
      cast = null;
      horse?.release(escaped);
      if (escaped && horse) onEscape?.();
    }
    function begin(id, mount, stack, now) {
      if (cast || !mount || stack?.kind !== "lasso") return false;
      lastContact = null;
      cast = { phase:"aim", id, mount, stack, started:now, time:0 };
      return true;
    }
    function validate(mount,stack) {
      if (cast && (cast.mount !== mount || cast.stack !== stack || stack?.kind !== "lasso")) cancel();
      return !!cast;
    }
    function release(id,origin,point,now) {
      if (cast?.phase !== "aim" || id !== cast.id) return;
      update(now);
      if (cast.time < settings.charge) return cancel();
      const target = aim(origin,point);
      cast.phase = "flight";
      cast.rider = origin;
      cast.target = target;
      cast.duration = lerp(settings.minFlight,settings.maxFlight,target.distance/range);
      cast.spinTime = cast.time;
      cast.started = now;
      cast.time = 0;
    }
    function eligible(horse) {
      return horse !== cast.mount && horse.type === "mustang" && horse.wild &&
        horse.catchable && horse.owner == null;
    }
    function arrive() {
      let closest = null, best = Infinity;
      for (const horse of targets()) {
        if (!eligible(horse)) continue;
        const neck = horse.neck();
        if (!neck) continue;
        const d = Math.hypot(neck.x-cast.target.x,neck.y-cast.target.y);
        if (d <= neck.radius && d < best && clear(cast.rider,horse)) {
          closest = horse;
          best = d;
        }
      }
      if (!closest?.attach()) {
        cast.phase = "rewind";
        return;
      }
      cast.phase = "bound";
      cast.horse = closest;
      cast.side = cast.rider.x > closest.x ? -1 : 1;
      cast.chase = {mode:"recover",calm:0,runs:0,followed:0,danger:0,dangerBand:null,
        x:cast.rider.x,y:cast.rider.y,elapsed:0};
      measure();
    }
    function measure() {
      const {horse,rider,chase} = cast;
      chase.metres = Math.hypot(horse.x-rider.x,horse.y-rider.y)/settings.unitsPerMetre;
      chase.band = chase.metres < settings.safeMin ? "loose" :
        chase.metres > settings.safeMax ? "tight" : "safe";
    }
    function pursue(dt) {
      const {horse,rider,chase} = cast;
      const dx=rider.x-chase.x, dy=rider.y-chase.y;
      chase.x=rider.x;
      chase.y=rider.y;
      chase.elapsed+=dt;
      const leg=horse.evade(dt,rider,settings,chase.elapsed);
      measure();
      if (!leg) return;
      chase.mode=leg.mode;
      // The first turn is still part of landing. Subsequent turns count for tension.
      if (!leg.started) return;
      advanceDanger(chase,dt);
      if (chase.danger===1) return cancel(true);
      if (chase.band==="safe") {
        // Credit actual pursuit, never held movement keys against an obstacle.
        if (leg.mode==="run" && leg.moved && !leg.interrupted && dx*(horse.x-rider.x)+dy*(horse.y-rider.y)>0) {
          chase.calm=Math.min(settings.calmSeconds,chase.calm+leg.seconds);
          chase.followed+=leg.seconds;
        }
      }
      if (leg.finished || leg.interrupted) {
        if (leg.finished && chase.followed+1e-9 >= settings.runFollowSeconds)
          chase.runs=Math.min(settings.requiredRuns,chase.runs+1);
        chase.followed=0;
      }
    }
    function pullProgress() {
      return Math.max(0,Math.min(1,(cast.time-tighten)/settings.pullDuration));
    }
    function tug() {
      return cast?.phase === "bound" && pullProgress()<1 ? Math.sin(Math.PI*pullProgress()) : 0;
    }
    function updateBound(dt) {
      const {horse,rider} = cast;
      if (!eligible(horse) || !targets().includes(horse)) return cancel();
      if (cast.pulled === 1 && dt>0) {
        pursue(dt);
        if (!cast) return;
      }
      // Recheck the ground segment when either endpoint moves.
      if (cast.rx!==rider.x || cast.ry!==rider.y || cast.hx!==horse.x || cast.hy!==horse.y) {
        if (!clear(rider,horse)) return cancel(true);
        cast.rx=rider.x; cast.ry=rider.y; cast.hx=horse.x; cast.hy=horse.y;
      }
      if (cast.pulled === 1) {
        if (cast.chase.calm+1e-9 >= settings.calmSeconds && cast.chase.runs >= settings.requiredRuns) {
          cancel();
          onTame?.(horse);
        }
        return;
      }
      measure();
      if (cast.time < tighten) return;
      if (cast.pulled == null) {
        const dx = rider.x-horse.x, dy = rider.y-horse.y, distance = Math.hypot(dx,dy);
        const step = distance > settings.nearMetres*settings.unitsPerMetre ?
          settings.pullMetres*settings.unitsPerMetre/distance : 0;
        cast.dx = dx*step;
        cast.dy = dy*step;
        cast.pulled = 0;
      }
      const progress = smooth(pullProgress()), delta = progress-cast.pulled;
      cast.pulled = horse.pull(rider,cast.dx*delta,cast.dy*delta) ? progress : 1;
    }
    // The launch uses the frame clock. Pursuit uses only active simulation steps.
    function update(now,dt=0) {
      if (!cast) return;
      cast.time = Math.max(0,(now-cast.started)/1000);
      if (cast.phase === "flight" && now >= cast.started+cast.duration*1000) {
        cast.started += cast.duration*1000;
        cast.time = (now-cast.started)/1000;
        arrive();
      }
      if (cast.phase === "bound") return updateBound(dt);
      if (cast.phase === "rewind" && cast.time >= settings.rewind) cancel();
    }
    function collar(binding) {
      const neck = binding.horse.neck();
      if (!neck) return;
      const i = settings.tightenEnds.findIndex(end=>end>binding.time);
      const frame = i < 0 ? knots.length-1 : i;
      const scale = (neck.radius+2)/26;
      return {...neck,frame,sx:binding.side*scale,sy:scale*.72};
    }
    function drawCollar(ctx,horse,front) {
      const binding = cast ?? lastContact;
      if (binding?.horse !== horse || !collarSheet.naturalWidth) return;
      const loop = collar(binding);
      if (!loop) return;
      ctx.save();
      ctx.translate(loop.x,loop.y);
      ctx.rotate(loop.angle);
      ctx.scale(loop.sx,loop.sy);
      ctx.drawImage(collarSheet,loop.frame*96,front ? 40 : 0,96,40,-48,front ? 0 : -40,96,40);
      ctx.restore();
    }
    function mark(ctx,point,radius,color) {
      if (!point) return;
      ctx.beginPath();
      ctx.arc(point.x,point.y,radius,0,tau);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#27130e";
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    function markers(ctx,hand,centre) {
      if (!debug) return;
      ctx.save();
      for (const horse of targets()) {
        const neck = horse.neck();
        if (neck) mark(ctx,neck,neck.radius,"#51ffae");
      }
      mark(ctx,centre,2,"#ffda40");
      mark(ctx,hand,2.5,"#56e6ff");
      ctx.restore();
    }
    function draw(ctx,hand,origin,cursor) {
      const binding = cast ?? lastContact;
      lastContact = null;
      if (!hand || !sheet.naturalWidth) return;
      if (!binding) {
        ctx.drawImage(sheet,160,0,62,23,hand.x-8,hand.y-2,16,6);
        markers(ctx,hand);
        return;
      }
      const {phase,time,target} = binding;
      if (phase === "bound") {
        const loop = collar(binding);
        if (!loop) return;
        const [kx,ky] = knots[loop.frame];
        const c=Math.cos(loop.angle), s=Math.sin(loop.angle);
        const x=loop.x+kx*loop.sx*c-ky*loop.sy*s, y=loop.y+kx*loop.sx*s+ky*loop.sy*c;
        const distance = Math.hypot(x-hand.x,y-hand.y);
        const {metres} = binding.chase;
        const slack = Math.max(0,Math.min(1,(settings.safeMin-metres)/(settings.safeMin-settings.extremeMin)));
        const tension = Math.max(0,Math.min(1,(metres-settings.safeMin)/(settings.safeMax-settings.safeMin)));
        const sag = Math.min(distance*.7,1+14*(1-tension)+34*slack)*(1-tug());
        ctx.save();
        tether(ctx,hand,x,y,sag,binding.chase);
        ctx.restore();
        markers(ctx,hand,loop);
        return;
      }
      const aiming = phase === "aim", flying = phase === "flight";
      // Keep the overhead strand on the hand side, even when facing west.
      // After release the loop's orientation is independent of the returning rider.
      const mirror = aiming ? hand.left : (cast.mirror ??= hand.left);
      const sign = mirror ? -1 : 1;
      const cycle = ((aiming ? time : cast.spinTime) % settings.spin)/settings.spin;
      const t = aiming ? 0 : time/(flying ? cast.duration : settings.rewind);
      const fromX = hand.headX+4*Math.cos(tau*cycle);
      const fromY = hand.headY-settings.aboveHead+2*Math.sin(tau*cycle);
      let x=fromX, y=fromY, rotation=0, scale=.8, frame;
      if (aiming) {
        frame = spinEnds.findIndex(end => cycle*settings.spin < end);
      } else {
        // Rotate by the difference from the original up-right throw.
        const angle = target.angle-(mirror ? Math.PI-sourceAngle : sourceAngle);
        rotation = Math.atan2(Math.sin(angle),Math.cos(angle));
        if (flying) {
          const u = t*(1.4-.4*t);
          x = lerp(fromX,target.x,u);
          y = lerp(fromY,target.y,u)-settings.arc*target.distance/range*Math.sin(t*Math.PI);
          rotation *= smooth(Math.min(1,t*2));
          frame = 6+Math.min(6,Math.floor(t*7));
        } else {
          const u = smooth(Math.max(0,(t-.1)/.9));
          x = lerp(target.x,hand.x,u);
          y = lerp(target.y,hand.y,u)+13*Math.sin(Math.PI*u);
          scale *= 1-.88*u*u;
          frame = 13+Math.min(22,Math.floor(t*23));
        }
      }
      const [cx,cy,kx,ky] = anchors[frame];
      const c = Math.cos(rotation)*scale, s = Math.sin(rotation)*scale;
      const knotX = x+sign*(kx-cx)*c-(ky-cy)*s, knotY = y+sign*(kx-cx)*s+(ky-cy)*c;
      ctx.save();
      if (!aiming && !flying) ctx.globalAlpha *= Math.min(1,(1-t)*7);
      const sag = Math.min(20,Math.hypot(knotX-hand.x,knotY-hand.y)*.11);
      strand(ctx,hand,knotX,knotY,sag);
      ctx.translate(x,y);
      ctx.rotate(rotation);
      ctx.scale(sign*scale,scale);
      const width = frame < 6 ? 135 : 240;
      ctx.drawImage(sheet,frame%6*240,Math.floor(frame/6)*135,width,135,-cx,-cy,width,135);
      ctx.restore();
      if (aiming && cursor) drawSight(ctx,origin,cursor,time);
      markers(ctx,hand,{x,y});
    }
    return { begin, validate, release, cancel, update, draw, drawCollar,
      pause(now) { if (cast) cast.started=now-cast.time*1000; },
      get chase() { return cast?.chase; },
      toggleDebug() { return debug = !debug; },
      get tug() { return tug(); },
      get phase() { return cast?.phase; },
      get arrival() { return cast?.phase === "flight" ? cast.started+cast.duration*1000 : Infinity; },
      get locked() { return cast?.phase === "aim" || cast?.phase === "flight"; },
      get pointerId() { return cast?.phase === "aim" ? cast.id : null; }
    };
  }

  function drawSight(ctx,origin,cursor,time) {
    const target = aim(origin,cursor);
    const ready = time >= settings.charge;
    ctx.save();
    ctx.translate(cursor.x,cursor.y);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#321b12";
    ctx.beginPath();
    ctx.arc(0,0,12,0,tau);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = target.outside ? "#ff7856" : ready ? "#acff74" : "#ffdb83";
    ctx.beginPath();
    ctx.arc(0,0,12,-Math.PI/2,tau*Math.min(1,time/settings.charge)-Math.PI/2);
    ctx.stroke();
    if (ready) {
      ctx.beginPath();
      for (let i=0;i<4;i++) {
        ctx.moveTo(7,0); ctx.lineTo(16,0); ctx.rotate(Math.PI/2);
      }
      ctx.stroke();
    }
    if (target.outside) {
      ctx.font = "bold 12px system-ui";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff0cd";
      ctx.strokeStyle = "#4a1b10";
      ctx.lineWidth = 3;
      ctx.strokeText("Menzil dışı",0,-21);
      ctx.fillText("Menzil dışı",0,-21);
      ctx.beginPath();
      ctx.arc(target.x-cursor.x,target.y-cursor.y,5,0,tau);
      ctx.stroke();
      ctx.fill();
    }
    ctx.restore();
  }
  function panel(element) {
    const find = key => element.querySelector("[data-"+key+"]");
    const runs=find("runs"), cue=find("cue"), gap=find("gap"), calm=find("calm");
    const stage=find("stage"), warning=find("warning"), bar=element.querySelector("progress");
    bar.max=settings.calmSeconds;
    const decimal = n => n.toFixed(1).replace(".",",");
    const write = (node,value) => { if (node.textContent!==value) node.textContent=value; };
    const cues = {loose:"Yavaşla",safe:"Ritmi koru",tight:"Yaklaş"};
    const bands = {loose:"İp bol",safe:"İp dengede",tight:"İp gergin"};
    return chase => {
      if (element.hidden===!!chase) element.hidden=!chase;
      if (!chase) return;
      const {mode,band,metres,danger}=chase;
      if (element.dataset.band!==band) {
        element.dataset.band=band;
        element.style.setProperty("--signal",settings.rope[band].label);
      }
      const atRisk=band!=="safe" && danger>0;
      element.toggleAttribute("data-danger",atRisk);
      write(runs,"Koşu "+chase.runs+"/"+settings.requiredRuns);
      write(cue,mode==="recover" ? "Hazırlan" : cues[band]);
      // Do not round an unsafe distance into the displayed safe range.
      const shown = band==="loose" ? Math.floor(metres*10)/10 :
        band==="tight" ? Math.ceil(metres*10)/10 : metres;
      write(gap,decimal(shown)+" m");
      write(calm,Math.floor(chase.calm/settings.calmSeconds*100)+"%");
      if (bar.value!==chase.calm) bar.value=chase.calm;
      write(stage,mode==="turn" ? "Yön değiştiriyor" : bands[band]);
      const left=(1-danger)*fillSeconds(metres);
      write(warning,atRisk ? "Kaçışa "+decimal(Math.ceil(left*10-1e-9)/10)+" sn" :
        "İdeal "+settings.safeMin+"–"+settings.safeMax+" m");
    };
  }
  return { settings, create, grip, panel };
})();
