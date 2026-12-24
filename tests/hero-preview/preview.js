(() => {
  "use strict";

  const { poses, walkFrames, walkFps } = window.KervanciAnimation;
  const get = id => document.getElementById(id);
  const names = ["Kuzey", "Kuzeydoğu", "Doğu", "Güneydoğu", "Güney", "Güneybatı", "Batı", "Kuzeybatı"];
  const arrows = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"];
  const models = [get("old"), get("new")];
  const cycleRate = walkFps / walkFrames;
  const heroHeight = 48;
  const stride = 27;
  const depthScale = .46;
  const samples = 32;
  const oldSheets = {};
  let newFrames;

  // Register each upper body by its turban, independently of the original feet.
  const rows = [
    { height: 129, centers: [248,440,633,824,1017,1209,1404], crowns: [8,8,8,8,8,8,8] },
    { height: 118, centers: [249,441,636,828,1021,1213,1408], crowns: [143,143,143,143,144,144,143] },
    { height: 117, centers: [244,438,630,825,1019,1211,1404], crowns: [269,269,269,269,269,270,270] },
    { height: 119, centers: [248,439,633,825,1018,1210,1403], crowns: [396,396,396,396,396,396,396] },
    { height: 121, centers: [252,445,637,829,1021,1214,1407], crowns: [524,524,524,525,524,524,524] },
    { height: 117, centers: [255,447,639,831,1023,1216,1408], crowns: [655,655,655,655,655,655,655] },
    { height: 111, centers: [260,452,644,836,1028,1220,1413], crowns: [781,782,781,781,781,782,782] },
    { height: 119, centers: [257,446,638,828,1019,1211,1406], crowns: [900,900,899,899,899,900,902] }
  ];

  async function load(name) {
    const image = new Image();
    image.src = "../../assets/image/kahraman/" + name + ".png";
    try {
      await image.decode();
      return image;
    } catch {
      throw new Error(name + ".png yüklenemedi.");
    }
  }

  function sliceFrames(sheet) {
    if (sheet.naturalWidth !== 1536 || sheet.naturalHeight !== 1024) {
      throw new Error("Yeni model için 1536 × 1024 piksel bekleniyor.");
    }
    return rows.map(row => row.centers.map((center, i) => {
      const frame = document.createElement("canvas");
      frame.width = 96;
      frame.height = row.height;
      const ctx = frame.getContext("2d");
      const crop = [center - 48, row.crowns[i] - 2, frame.width, frame.height, 0, 0, frame.width, frame.height];
      ctx.drawImage(sheet, ...crop);
      // Suppress the faint matte without reading pixels on file:// previews.
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(sheet, ...crop);
      const scale = 44.5 / row.height;
      const anchor = row.height + 2;
      const edge = ctx.createLinearGradient(0, anchor - 16 / scale, 0, anchor - 11.8 / scale);
      edge.addColorStop(0, "#fff");
      edge.addColorStop(1, "transparent");
      ctx.fillStyle = edge;
      ctx.fillRect(0,0,frame.width,frame.height);
      return { frame, anchor, scale };
    }));
  }

  // Positions are in the character's local forward/right/up axes. Both the
  // scroll and the planted boot use exactly one stride per complete cycle.
  function legPose(phase, side, hipHeight) {
    const t = (phase + (side > 0 ? .5 : 0)) % 1;
    const stance = .54;
    const swing = Math.max(0, (t - stance) / (1 - stance));
    const transfer = swing * swing * (3 - 2 * swing);
    const lift = Math.sin(Math.PI * swing) ** 2;
    const reach = stride * (stance / 2 - t + transfer);
    const ankle = 2.3 + 3.8 * lift;
    const drop = hipHeight - ankle;
    const distance = Math.hypot(reach, drop);
    // Bend the knee forward at the intersection of the two leg segments.
    const bend = Math.sqrt(Math.max(0, 8.45 ** 2 - (distance / 2) ** 2));
    return {
      side: side * 2.8, reach, ankle, lift,
      pitch: -.52 * Math.sin(2 * Math.PI * swing) * Math.sin(Math.PI * swing),
      knee: reach / 2 + bend * drop / distance,
      kneeHeight: (hipHeight + ankle) / 2 + bend * reach / distance
    };
  }

  function drawLeg(ctx, project, leg, traveler) {
    const { side, reach, ankle, pitch } = leg;
    const joint = project(leg.knee, side, leg.kneeHeight);
    const heel = project(reach, side, ankle);
    const footLength = traveler ? 3.05 : 3.6;
    const toe = project(reach + footLength * Math.cos(pitch), side, ankle + footLength * Math.sin(pitch));
    const ink = "#2d1a13";
    function line(a, b, width, color) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = width * (traveler ? .85 : 1);
      ctx.stroke();
    }
    ctx.lineCap = "round";
    // The knee itself stays inside the tunic. Expose only the lower shin.
    const shin = { x: heel.x*.32 + joint.x*.68, y: heel.y*.32 + joint.y*.68 };
    line(shin, heel, 4, ink);
    line(shin, heel, 3.25, "#815032");
    line({x:shin.x-.5,y:shin.y}, {x:heel.x-.5,y:heel.y}, 1.2, "#b77b4e");
    const band = { x: heel.x*.52 + joint.x*.48, y: heel.y*.52 + joint.y*.48 };
    line(heel, band, 4.1, "#40271a");
    line(heel, band, 3.4, "#734129");
    line({x:band.x-1.55,y:band.y-.25}, {x:band.x+1.55,y:band.y+.35}, .65, "#bd8a56");
    const sole = p => ({ x:p.x, y:p.y + .62 });
    line(sole(heel), sole(toe), 3.65, ink);
    line(heel, toe, 3.35, ink);
    line(heel, toe, 2.55, "#754329");
    const arch = {x:heel.x*.48 + toe.x*.52, y:heel.y*.48 + toe.y*.52};
    line({x:arch.x, y:arch.y-1}, {x:arch.x-.4,y:arch.y+1}, .55, "#412515");
    line({x:toe.x-.55,y:toe.y-.65}, {x:toe.x+.25,y:toe.y-.65}, .62, "#c38e5e");
  }

  function drawRobe(ctx, legs, project, bob, sway, waist = 16.5) {
    const hem = legs.map(leg => {
      const forward = leg.knee * .36 + leg.reach * .64;
      return project(forward, leg.side, 7.45 + leg.lift * 1.1 - bob);
    }).sort((a,b) => a.x-b.x);
    const left = Math.min(-7, hem[0].x - 3.1);
    const right = Math.max(7, hem[1].x + 3.1);
    const hemY = i => -8.1 + (hem[i].y + 7.6) * .48;
    const middle = (left + right) / 2;
    const cloth = ctx.createLinearGradient(left,0,right,0);
    for (const [at, color] of [[0,"#917158"],[.17,"#cfb8a0"],[.31,"#f3e6d4"],
      [.43,"#d3bfa9"],[.64,"#fff5e6"],[.87,"#d9c6b1"],[1,"#a88d76"]]) {
      cloth.addColorStop(at,color);
    }
    ctx.beginPath();
    ctx.moveTo(sway - 5.5,-waist+bob);
    ctx.quadraticCurveTo(sway - 6.3,-11+bob,left,hemY(0));
    ctx.quadraticCurveTo(left + 2,hemY(0)-.5,middle,-7.45+bob);
    ctx.quadraticCurveTo(right - 3,hemY(1)+1.3,right,hemY(1));
    ctx.quadraticCurveTo(sway + 6.3,-11+bob,sway + 5.5,-waist+bob);
    ctx.fillStyle = cloth;
    ctx.fill();
    ctx.strokeStyle = "#493222";
    ctx.lineWidth = .55;
    ctx.stroke();
    ctx.fillStyle = "#8e674c55";
    ctx.beginPath();
    ctx.moveTo(middle - 2,-7.9+bob);
    ctx.quadraticCurveTo(middle - .6,-10,sway + 2,-14+bob);
    ctx.lineTo(middle - .6,-8+bob);
    ctx.fill();
  }

  // One gait clock drives both feet and shoulders. Use fixed segment lengths
  // in local space, then project once, so a turn cannot change the elbow bend.
  function armPose(phase, side, bob, project) {
    const a = 2 * Math.PI * phase;
    const swing = side * Math.cos(a - .12);
    const upper = -.13 + .48 * swing;
    const lower = upper + .42 + .12 * swing - .09 * side * Math.sin(a);
    const shoulder = { f: .5 + .65 * swing, s: side * 5.15, h: 27.6 - bob };
    function extend(from, angle, length, lateral) {
      const reach = Math.sqrt(length * length - lateral * lateral);
      return {
        f: from.f + reach * Math.sin(angle),
        s: from.s + side * lateral,
        h: from.h - reach * Math.cos(angle)
      };
    }
    const elbow = extend(shoulder, upper, 6.65, 1.38);
    // Let the hand pass slightly inwards in front of the belt.
    const wrist = extend(elbow, lower, 5.45, .52 - .88 * swing);
    const hand = extend(wrist, lower * .75, 1.6, -.22 * swing);
    const point = p => project(p.f, p.s, p.h);
    return { side, shoulder: point(shoulder), elbow: point(elbow), wrist: point(wrist),
      hand: point(hand) };
  }

  // Palette, silhouette and details for the two articulated costumes.
  const ink = "#34201c";
  function oval(ctx,x,y,rx,ry,fill,outline=ink,width=.55,angle=0) {
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (outline) {
      ctx.lineWidth = width;
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
  }

  function path(ctx,d,fill,outline=ink,width=.56) {
    const shape = new Path2D(d);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(shape);
    }
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = width;
      ctx.stroke(shape);
    }
  }

  function shade(ctx,x1,x2,...colors) {
    const gradient = ctx.createLinearGradient(x1,0,x2,0);
    colors.forEach((color,i) => gradient.addColorStop(i/(colors.length-1),color));
    return gradient;
  }

  function between(a,b,t) {
    return {x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t};
  }

  function stroke(ctx,a,b,width,color) {
    ctx.beginPath();
    ctx.moveTo(a.x,a.y);
    ctx.lineTo(b.x,b.y);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function drawArm(ctx,arm,traveler,far) {
    const {shoulder,elbow,wrist,hand} = arm;
    const cuff = between(elbow,wrist,traveler ? .76 : .83);
    const linen = far ? "#bb9b7c" : "#f6e5c6";
    const skin = far ? "#b46b40" : "#df9157";
    // Outline the whole sleeve before filling to avoid a seam at the elbow.
    for (const [extra,color] of [[1.1,ink],[0,far ? "#92765e" : "#c7a684"]]) {
      stroke(ctx,shoulder,elbow,4.9+extra,color);
      stroke(ctx,elbow,cuff,4.45+extra,color);
    }
    ctx.save();
    ctx.translate(-.36,-.45);
    stroke(ctx,shoulder,elbow,3.75,linen);
    stroke(ctx,elbow,cuff,3.3,linen);
    stroke(ctx,between(shoulder,elbow,.09),between(shoulder,elbow,.57),1.45,far ? "#d7bea0" : "#fff9e8");
    ctx.restore();
    const angle = Math.atan2(wrist.y-elbow.y,wrist.x-elbow.x) - Math.PI/2;
    stroke(ctx,cuff,wrist,4,ink);
    stroke(ctx,cuff,wrist,3.1,traveler ? "#834127" : skin);
    oval(ctx,cuff.x,cuff.y,2.28,.75,traveler ? "#a59672" : linen,ink,.42,angle);
    ctx.save();
    ctx.translate(hand.x,hand.y);
    ctx.rotate(angle * .65);
    if (traveler) ctx.scale(.8,.92);
    path(ctx,"M-1.75 -1.2 Q-1.6 -2.2 .98 -1.8 Q2.45 -.56 1.59 1.1 Q.2 2.34 -1.46 1.21 Q-2.18 .28 -1.75 -1.2Z",skin);
    path(ctx,"M-1.38 -.55 Q.1 -.98 .55 .18 L.07 .72",null,"#81432d",.36);
    oval(ctx,-.6,-.98,.77,.34,"#ffd29a",null);
    ctx.restore();
  }

  function drawTunic(ctx,traveler,dx,dy,twist) {
    const cloth = shade(ctx,-7,7,"#92765e","#f9e6c2","#fff6df","#d4b28a","#82604d");
    const teal = shade(ctx,-7,7,"#273b37","#536951","#74856a","#4c624e","#273b37");
    const leather = shade(ctx,-6,6,"#58261b","#ae6033","#76351f");
    ctx.save();
    ctx.translate(twist,0);
    ctx.scale(1-.18*Math.abs(dx),1);
    if (traveler) {
      path(ctx,"M-5.3 -20 Q-6 -16 -7.5 -12.3 Q-2 -10.7 0 -11.5 Q4 -10.7 7.4 -12.3 L5.4 -20Z",cloth);
      path(ctx,"M-7 -13.5 Q0 -11.4 7 -13.5",null,"#b37b47",.62);
    }
    path(ctx,"M-5.1 -18 C-5.7 -22 -8 -27 -4.8 -29 Q0 -31.5 4.8 -29 C7.6 -27 5.1 -22 5.2 -18Z",traveler ? teal : cloth);
    if (dy > .1 && traveler) {
      ctx.save();
      ctx.translate(dx*4,0);
      ctx.scale(dy,1);
      path(ctx,"M-2.8 -28 L0 -24 L2.7 -28 L1.5 -19 L-1.6 -19Z",cloth);
      path(ctx,"M-2.8 -28 L-1.65 -19 M2.7 -28 L1.5 -19",null,"#ffc463",.75);
      ctx.restore();
    }
    const sign = dy < 0 ? -1 : 1;
    const top = {x:sign * 4.4, y:-28.4};
    const bottom = {x:-sign * 4.6, y:-19.4};
    stroke(ctx,top,bottom,traveler ? 2.95 : 4.3,ink);
    stroke(ctx,top,bottom,traveler ? 2.1 : 3.35,leather);
    stroke(ctx,top,bottom,.43,"#e39955");
    path(ctx,"M-5.45 -20.8 Q0 -19 5.48 -20.8 L5.7 -18 Q0 -16.5 -5.7 -18Z",leather);
    if (dy > 0) {
      oval(ctx,dx*4.5,-18.65,1.43*dy,1.19,"#8d3e1c","#ffc066",.65);
    }
    if (traveler) {
      path(ctx,"M-4.7 -29 Q0 -27 4.6 -29 L4.3 -26.8 Q1 -25.4 -4.5 -26.8Z","#7b4e3a");
      path(ctx,"M-4 -28 Q0 -26.8 4 -28",null,"#b18563",.48);
    }
    ctx.restore();
  }

  function drawHead(ctx,dx,dy) {
    ctx.save();
    path(ctx,"M-2.5 -34.8 L2.9 -34.8 L2.65 -28.5 Q0 -27 -2.65 -28.8Z","#b37e57");
    ctx.translate(dx*.72,-35.9);
    ctx.scale(dx < -.1 ? -.70 : .70,.78);
    const profile = Math.abs(dx) > .9;
    const back = dy < -.1;
    const skin = shade(ctx,-7,7,"#a45335","#ffd091","#eda360","#bb673d");
    const hair = shade(ctx,-7,7,"#2c1b1b","#5e3524","#291a1b");
    oval(ctx,0,.25,6.65,6.55,hair);
    if (!back) {
      ctx.save();
      ctx.translate(Math.abs(dx)*2.55,.1);
      if (profile) ctx.scale(.83,1);
      else if (Math.abs(dx) > .1) ctx.scale(.85,1);
      path(ctx,"M-6.45 -3 Q-7 2 -5.7 4.2 Q-3.6 7 0 7 Q5.6 6.8 6.2 3.2 L6.5 -3Z",skin);
      path(ctx,"M-6.6 -1.9 Q-5.8 3 -3 4.1 Q1.8 3.1 5.75 3.45 Q5 7.3 1 7.52 Q-4.8 7.25 -6.6 3.5Z",hair,.42);
      const mouth = profile ? 4.0 : Math.abs(dx)*1.45;
      path(ctx,`M${mouth-1.1} 4.85 l2.2 -.14`,null,"#b78058",.4);
      for (const side of [-1,1]) {
        if (profile && side < 0) continue;
        const x = profile ? 3.23 : side * 3.18;
        path(ctx,`M${x-1.25} 1 Q${x} -.12 ${x+1.25} .8 Q${x+.2} 1.68 ${x-1.25} 1Z`,"#e5c5a1",null);
        oval(ctx,x+(dx && .28),.73,.51,.68,"#2f251d",null);
        path(ctx,`M${x-1.28} -.39 Q${x} -.91 ${x+1.26} -.55`,null,ink,.58);
      }
      const nose = profile ? 6.15 : Math.abs(dx)*1.95;
      path(ctx,`M${nose} 1 l1 1.65 -1.5 .2`,"#de854c","#924a2f",.43);
      if (Math.abs(dx) > .1) {
        oval(ctx,-5.74,1.1,1.48,2.04,"#df8c55");
        oval(ctx,-5.9,1,.5,.84,"#a95538",null);
      } else {
        for (const side of [-1,1]) oval(ctx,side*6.47,1.05,1,1.56,"#df8c55");
      }
      ctx.restore();
    } else {
      path(ctx,"M-6 3 L-4.1 6.5 -3.5 5 -1 7.4 0 6.2 2 7.6 4.6 4.9 5 6 6.8 2",hair);
      if (dx) oval(ctx,5.78,1.6,1.24,1.97,"#d9874f");
    }
    const linen = shade(ctx,-9,9,"#95856f","#d5c7ab","#ece2cb","#c5b799","#96856b");
    oval(ctx,0,-5.3,8.3,5.3,linen);
    path(ctx,"M-8.2 -6.6 Q-4.4 -3.7 6 -8.6 Q10 -7.3 8.3 -3.3 Q1 -.7 -7.9 -3.25Z",linen);
    path(ctx,"M-7.9 -8 Q-2.5 -4 8.44 -4.2 Q8.3 -1.7 6.3 -1.4 Q-2.3 -.94 -8.22 -4.25 Q-9.42 -6 -7.9 -8Z",linen);
    path(ctx,"M-6.4 -7.97 Q-4.4 -10.4 2.7 -9.44 M-7 -5.59 Q-2.6 -3.16 4.25 -2.98",null,"#f1e7d3",.64);
    ctx.restore();
  }

  // Clip away the baked sleeves while keeping the source head, collar,
  // sash and tunic. Coordinates are relative to the planted-foot origin.
  const dilenciTorsoMasks = [
    "M-16 -48 H16 V-35 L6 -31 7 -25 7 -21 6 -17 7 -12 H-8 L-5 -18 -4 -23 -4 -27 -6 -32 -16 -34Z",
    "M-16 -48 H16 V-32 L8 -31 4 -28 3 -24 4 -20 6 -15 7 -12 H-8 L-7 -18 -5 -21 -6 -24 -7 -27 -9 -31Z",
    "M-16 -48 H16 V-32 L5 -31 1 -29 .1 -25 1 -21 4 -18 9 -15 10 -12 H-10 L-6 -18 -8 -24 -9 -28 -7 -31 -16 -34Z",
    "M-16 -48 H16 V-34 L6 -30 7 -26 8 -22 8 -18 8 -12 H-10 L-7 -18 -4 -21 -5 -25 -3 -29 -7 -32 -16 -34Z",
    "M-16 -48 H16 V-34 L5.6 -32 4.6 -28 5 -24 4.8 -20 5 -16 7 -12 H-8 L-6 -16 -5.4 -20 -5 -24 -5.7 -28 -6 -32 -16 -34Z",
    "M-16 -48 H16 V-34 L7 -33 3.7 -30 4 -26 4 -22 2.8 -18 6 -14 10 -12 H-9 L-7 -16 -6 -21 -7 -25 -6 -29 -9 -32 -16 -34Z",
    "M-16 -48 H16 V-34 L8 -30 9 -23 9 -17 10 -12 H-10 L-6 -17 -2 -18 2 -21 2 -26 0 -30 -5 -32 -16 -34Z",
    "M-16 -48 H16 V-34 L8 -31 8 -26 8 -21 7 -17 9 -12 H-8 L-5 -18 -4 -22 -3 -25 -4 -29 -7 -32 -16 -34Z"
  ].map(outline => new Path2D(outline));

  // Sleeve attachment points for the artwork in each direction, left then
  // right in character space. The elbows and hands retain the gait motion.
  const dilenciShoulders = [
    [[-5,-29],[6,-28]], [[-6,-28],[4.2,-28.5]], [[-4,-27],[2,-28]],
    [[6,-28],[-4,-28.7]], [[6,-28],[-6,-28]], [[3.5,-28],[-6,-27.4]],
    [[.5,-28],[-3.5,-27]], [[-4.5,-29],[6,-28]]
  ];

  function positionDilenciArm(arm, bob) {
    const [x,y] = dilenciShoulders[direction][arm.side < 0 ? 0 : 1];
    const dx = x - arm.shoulder.x;
    const dy = y + bob - arm.shoulder.y;
    const move = point => ({ x: point.x + dx, y: point.y + dy });
    return { side: arm.side, shoulder: move(arm.shoulder), elbow: move(arm.elbow),
      wrist: move(arm.wrist), hand: move(arm.hand) };
  }

  function drawDilenciTorso(ctx, bob, sway) {
    const { frame, scale, anchor } = newFrames[direction][0];
    ctx.save();
    ctx.translate(sway,bob);
    ctx.clip(dilenciTorsoMasks[direction]);
    ctx.scale(scale,scale);
    ctx.drawImage(frame,-frame.width/2,-anchor);
    ctx.restore();
  }

  function drawCostume(ctx,phase,project,dx,dy,bob,sway,legs,traveler) {
    const arms = [-1,1].map(side => {
      const arm = armPose(phase,side,bob,project);
      return traveler ? arm : positionDilenciArm(arm,bob);
    });
    const behind = arm => Math.abs(dx) > .1 ? dx*arm.side < 0 : dy < 0;
    const twist = Math.cos(2*Math.PI*phase);
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.translate(sway,0);
    for (const arm of arms) if (behind(arm)) drawArm(ctx,arm,traveler,true);
    ctx.translate(-sway,0);
    if (traveler) {
      ctx.save();
      ctx.translate(sway,bob);
      drawTunic(ctx,true,dx,dy,twist*.27*dy);
      ctx.restore();
    } else {
      drawRobe(ctx,legs,project,bob,sway,18);
      drawDilenciTorso(ctx,bob,sway);
    }
    ctx.translate(sway,0);
    for (const arm of arms) if (!behind(arm)) drawArm(ctx,arm,traveler,false);
    if (traveler) {
      ctx.translate(0,bob);
      drawHead(ctx,dx,dy);
    }
    ctx.restore();
  }

  function drawWalker(ctx, phase) {
    const mode = get("hero").value;
    const traveler = mode === "traveler";
    const angle = direction * Math.PI / 4;
    const dx = Math.sin(angle), dy = -Math.cos(angle);
    function project(forward, side, height) {
      const depth = dy * forward + dx * side;
      return { x: dx * forward - dy * side, y: depth * depthScale - height, depth };
    }
    const bob = (traveler ? .38 : .58) * Math.cos(4 * Math.PI * phase);
    const sway = .48 * Math.sin(2 * Math.PI * phase) * dy;
    const legs = [-1,1].map(side => legPose(phase, side, 17.1 - bob));
    legs.sort((a,b) => project(a.reach,a.side,0).depth - project(b.reach,b.side,0).depth);
    for (const leg of legs) {
      const foot = project(leg.reach + 1.6,leg.side,0);
      ctx.fillStyle = "rgba(53,31,16," + (traveler ? (.14 - .10 * leg.lift) : (.29 - .22 * leg.lift)) + ")";
      ctx.beginPath();
      ctx.ellipse(foot.x,foot.y,2.4 + 1.7 * Math.abs(dx),1.12,0,0,Math.PI*2);
      ctx.fill();
    }
    for (const leg of legs) {
      if (traveler) {
        const hip = project(0,leg.side,17.1-bob);
        const knee = project(leg.knee,leg.side,leg.kneeHeight);
        const calf = between(knee,project(leg.reach,leg.side,leg.ankle),.32);
        ctx.lineCap = "round";
        for (const [width,color] of [[5.6,ink],[4.7,"#4c4138"],[3.2,"#6a5b49"]]) {
          stroke(ctx,hip,knee,width,color);
          stroke(ctx,knee,calf,width-.75,color);
        }
      }
      drawLeg(ctx, project, leg, traveler);
    }
    if (mode !== "original") {
      drawCostume(ctx,phase,project,dx,dy,bob,sway,legs,traveler);
      return;
    }
    drawRobe(ctx, legs, project, bob, sway);
    // Keep the original turban, torso and arm artwork above the moving hem.
    const index = Math.floor(phase * 7);
    const { frame, scale, anchor } = newFrames[direction][index];
    ctx.save();
    ctx.translate(sway,bob);
    ctx.scale(scale,scale);
    ctx.drawImage(frame,-frame.width/2,-anchor);
    ctx.restore();
  }

  // The two canvases share the same seamless ground texture and displacement.
  function sandTile() {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 384;
    const ctx = tile.getContext("2d");
    let seed = 182;
    const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
    ctx.fillStyle = "#dab27c";
    ctx.fillRect(0, 0, 384, 384);
    for (let i = 0; i < 1650; i++) {
      ctx.fillStyle = random() < .5 ? "#74431d15" : "#ffedbe33";
      ctx.fillRect(random()*384, random()*384, 1 + random()**5*9, 1 + random());
    }
    for (let i = 0; i < 42; i++) {
      const x = 14 + random()*356, y = 16 + random()*350;
      ctx.fillStyle = "#81543133";
      ctx.beginPath();
      ctx.ellipse(x + 2, y, 8, 2, 0, 0, Math.PI*2);
      ctx.fill();
      if (i % 4 === 0) {
        for (let j = 0; j < 8; j++) {
          const spread = random()*20 - 10;
          ctx.fillStyle = ["#97733a","#ba913e","#f7d989"][j%3];
          ctx.beginPath();
          ctx.moveTo(x + spread*.4, y);
          ctx.quadraticCurveTo(x + spread*.5, y - 8, x + spread, y - random()*12);
          ctx.lineTo(x + spread*.4 + 2, y);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = "#ad7f55";
        ctx.fillRect(x - 3, y - 2, 7, 2);
        ctx.fillStyle = "#f4d199";
        ctx.fillRect(x - 3, y - 3, 5, 2);
      }
    }
    return tile;
  }

  const tile = sandTile();
  const patterns = models.map(canvas => canvas.getContext("2d").createPattern(tile,"repeat"));
  let direction = 2;
  let cycles = 0;
  let playing = true;
  let lastTime = null;
  let groundX = 0, groundY = 0;
  const controls = get("directions");
  const keys = new Set();
  const directions = names.map((name, index) => {
    const button = document.createElement("button");
    button.innerHTML = "<span aria-hidden='true'>" + arrows[index] + "</span>" + name;
    button.onclick = () => choose(index);
    controls.append(button);
    return button;
  });

  function choose(index) {
    direction = index;
    directions.forEach((button, i) => button.setAttribute("aria-pressed", i === index));
    get("heading").textContent = names[index];
    draw();
  }

  function drawGround(ctx, width, height, scale, pattern) {
    ctx.save();
    const textureScale = .45 + scale * .22;
    ctx.scale(textureScale, textureScale);
    const size = tile.width;
    const origin = offset => get("scroll").checked ? (offset * scale / textureScale % size + size) % size : 0;
    const x = origin(groundX), y = origin(groundY);
    ctx.translate(-x,-y);
    ctx.fillStyle = pattern;
    ctx.fillRect(x,y,width/textureScale,height/textureScale);
    ctx.restore();
    const light = ctx.createLinearGradient(0, 0, 0, height);
    light.addColorStop(0, "#f7d7a0f5");
    light.addColorStop(.36, "#f3d29860");
    light.addColorStop(.82, "#bf854217");
    light.addColorStop(1, "#93532745");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, width, height);
  }

  function draw() {
    if (!newFrames) return;
    const phase = cycles % 1;
    const oldIndex = Math.floor(phase * walkFrames + 1e-8) % walkFrames;
    const newIndex = Math.floor(phase * samples);
    const zoom = Number(get("zoom").value);
    const [letter, flip] = poses[(direction + 6) % 8];
    models.forEach((canvas, i) => {
      const ctx = canvas.getContext("2d");
      const width = canvas.clientWidth, height = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(width*ratio) || canvas.height !== Math.round(height*ratio)) {
        canvas.width = Math.round(width*ratio);
        canvas.height = Math.round(height*ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawGround(ctx, width, height, zoom, patterns[i]);
      ctx.save();
      ctx.translate(width/2, (height + 60)/2 + 22*zoom);
      ctx.scale(zoom, zoom);
      ctx.fillStyle = "#37261755";
      ctx.beginPath();
      ctx.ellipse(1, -4, i === 0 ? 16 : 12, 5, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.imageSmoothingQuality = "high";
      if (i === 0) {
        const sheet = oldSheets[letter];
        const w = sheet.naturalWidth / walkFrames;
        const destWidth = w * heroHeight / sheet.naturalHeight;
        ctx.scale(flip ? -1 : 1, 1);
        ctx.drawImage(sheet, oldIndex*w, 0, w, sheet.naturalHeight, -destWidth/2, -46, destWidth, heroHeight);
      } else {
        drawWalker(ctx, phase);
      }
      ctx.restore();
    });
    get("old-frame").textContent = (oldIndex + 1) + " / " + walkFrames + " kare";
    get("new-frame").textContent = (newIndex + 1) + " / " + samples + " kare";
    get("position").value = newIndex;
    get("speed").textContent = playing ? (2 * cycleRate * Number(get("rate").value)).toLocaleString("tr-TR") + " adım/sn" : "Duraklatıldı";
  }

  function advance(delta) {
    cycles = (cycles + delta + 1) % 1;
    const angle = direction * Math.PI / 4;
    groundX += Math.sin(angle) * stride * delta;
    groundY -= Math.cos(angle) * stride * delta * depthScale;
  }

  function animate(now) {
    if (playing && lastTime !== null) {
      const elapsed = Math.min(.1, (now - lastTime)/1000) * Number(get("rate").value);
      advance(elapsed * cycleRate);
      draw();
    }
    lastTime = now;
    requestAnimationFrame(animate);
  }

  function setPlaying(value) {
    playing = value;
    lastTime = null;
    get("play").textContent = playing ? "Duraklat" : "Oynat";
    draw();
  }
  function step(by) {
    const count = Number(get("step-model").value);
    const index = Math.floor(cycles * count + 1e-8);
    advance((index + by) / count - cycles);
    setPlaying(false);
  }
  get("play").onclick = () => setPlaying(!playing);
  get("prev").onclick = () => step(-1);
  get("next").onclick = () => step(1);
  get("position").oninput = event => {
    advance(Number(event.target.value) / samples - cycles);
    setPlaying(false);
  };
  get("zoom").onchange = get("scroll").onchange = draw;
  get("hero").onchange = () => {
    const name = get("hero").selectedOptions[0].textContent;
    get("hero-name").textContent = name;
    get("new").setAttribute("aria-label",name + " yürüyüşü");
    draw();
  };
  const keyMap = { KeyW:"up", ArrowUp:"up", KeyS:"down", ArrowDown:"down",
    KeyA:"left", ArrowLeft:"left", KeyD:"right", ArrowRight:"right" };
  window.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.matches("select,input")) return;
    if (event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) setPlaying(!playing);
      return;
    }
    if (!keyMap[event.code]) return;
    event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    const held = new Set([...keys].map(code => keyMap[code]));
    const dx = Number(held.has("right")) - Number(held.has("left"));
    const dy = Number(held.has("down")) - Number(held.has("up"));
    if (dx || dy) choose((Math.round(Math.atan2(dy, dx) / (Math.PI/4)) + 10) % 8);
  });
  window.addEventListener("keyup", event => keys.delete(event.code));
  window.addEventListener("blur", () => keys.clear());
  window.addEventListener("resize", draw);
  choose(direction);

  async function init() {
    const letters = [...new Set(poses.map(([letter]) => letter))];
    await Promise.all(letters.map(async letter => {
      oldSheets[letter] = await load("kah01-walk-" + (letter === "c" ? "east" : letter));
    }));
    newFrames = sliceFrames(await load("kah-x1erkek/kah-x1e-walk").catch(() => load("dilenci/dilenci")));
    draw();
    requestAnimationFrame(animate);
  }
  init().catch(error => { get("speed").textContent = error.message; });
})();
