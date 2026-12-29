"use strict";

// Offline terrain bake. Add --cayir to render the pasture instead of Kırsal II.
const fs = require("node:fs");
const path = require("node:path");
const { createCanvas, loadImage } = require("../animation-test/node_modules/@napi-rs/canvas");
global.window = {};
const meadow = process.argv.includes("--cayir");
global.location = { search: meadow ? "?kirsal3=1" : "?kirsal2=1" };
global.Image = class {};
for (const name of ["taif","yaban-hayati","bolge-ayarlari","arazi","bolge-uretimi","kirsal-cevre","taif-cayirlari","taif-kirsali"])
  require("../src/games/kervanci/" + name + ".js");

const map = window.KervanciMaps.rural;
const { config, obstacleAt } = map.landscape;
const { width, height, paths, channel, resources } = config;
const canvas = createCanvas(width,height);
const ctx = canvas.getContext("2d");
const root = path.join(__dirname,"../assets/image/kaynak/taif-kirsali");
const grid = () => new Float32Array(width*height);
const wear = grid(), wash = grid(), rock = grid(), grass = grid();
let seed = config.seed;
const random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0)/4294967296;
const mix = (a,b,t) => a + (b-a)*t;
const clamp = t => Math.max(0,Math.min(1,t));
const smooth = t => t*t*(3-2*t);
function dab(field, x,y,rx,ry) {
  for (let j=Math.max(0,Math.floor(y-ry));j<height && j<y+ry;j++) {
    const a = 1-((j-y)/ry)**2;
    for (let i=Math.max(0,Math.floor(x-rx));i<width && i<x+rx;i++) {
      const k = i+j*width;
      field[k] = Math.max(field[k], a-((i-x)/rx)**2);
    }
  }
}
function trace(field, points, size, taper=false) {
  let distance=0;
  for (let i=1; i<points.length; i++) {
    const a=points[i-2] || points[i-1], b=points[i-1], c=points[i], d=points[i+1] || c;
    const steps=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/6);
    for (let j=0;j<steps;j++,distance+=6) {
      const t=j/steps;
      const curve=k => mix(b[k],c[k],smooth(t))+.5*t*(1-t)*((1-t)*(c[k]-a[k])+t*(b[k]-d[k]));
      const fray=taper && i===points.length-1 ? smooth(clamp((t-.32)/.68)) : 0;
      const r=size*(.71+.105*Math.sin(distance/103)+.052*Math.cos(distance/39))*(1-.82*fray);
      dab(field,curve(0)+fray*Math.sin(distance/12)*6,curve(1),r,r*.92);
    }
  }
}
function field(size) {
  const stride=Math.ceil(width/size)+2;
  const samples=Float32Array.from({length:stride*(Math.ceil(height/size)+2)},()=>random()-.5);
  return (x,y) => {
    const u=x/size,v=y/size,i=Math.floor(u),j=Math.floor(v),k=i+j*stride,t=smooth(u-i);
    return mix(mix(samples[k],samples[k+1],t),mix(samples[k+stride],samples[k+stride+1],t),smooth(v-j));
  };
}
function earth(texture) {
  paths.forEach(path=>trace(wear,path.points,path.width,path.taper));
  trace(wash,channel,177);
  trace(wash,[[1790,505],[2070,690],[2480,735],[2650,610],[2750,440],[3070,-180]],63);
  for (const path of paths.filter(path=>path.taper)) {
    const [cx,cy]=path.points.at(-1);
    for (let y=Math.max(0,cy-145);y<Math.min(height,cy+145);y++)
      for (let x=Math.max(0,cx-145);x<Math.min(width,cx+145);x++)
        wear[y*width+x]*=smooth(clamp(Math.hypot(x-cx,y-cy)/145));
  }
  for (const {x,y,w} of map.terrain.relief) dab(rock,x,y,w*.95,w*.67);
  const green = ["wood","food","wildPalm","oasisFlax","desertHemp","wildHemp"];
  const roots = green.flatMap(kind=>resources[kind]).concat(config.saplings.map(([,x,y])=>[x,y]));
  for (const [x,y] of roots) dab(grass,x,y,180+random()*130,125+random()*85);
  for (const [x,y] of channel) dab(grass,x,y,345,348);
  // Mirror adjacent panels so the bazaar's mineral grain retains its scale.
  for (let j=0;j<2;j++) for (let i=0;i<2;i++) {
    ctx.save();
    ctx.translate(i*width,j*height);
    ctx.scale(1-i*2,1-j*2);
    ctx.drawImage(texture,0,0,width/2,height/2);
    ctx.restore();
  }
  const large=field(252), patch=field(66), vein=field(22), grit=field(6), fleck=field(2);
  const plane=ctx.getImageData(0,0,width,height), p=plane.data;
  for (let y=0,i=0;y<height;y++) for(let x=0;x<width;x++,i++) {
    const k=4*i, a=large(x,y), b=patch(x,y), c=vein(x,y), d=grit(x,y), f=fleck(x,y);
    const detail=(p[k]-208)*.78;
    const n=b*.38+c*.25+d*.19+f*.12;
    const slope=clamp(rock[i]+n*.8);
    const bank=wash[i]+n*.92;
    const bed=smooth(clamp((bank-.21)*2.1));
    const rim=Math.max(0,1-Math.abs(bank-.41)*8);
    const sward=clamp(grass[i]*.85+n*2+a*.5-bed*.96-slope*.36);
    const dry=clamp((a+.24)*1.51+b*.6+n);
    const rut=wear[i]+n*.87;
    const road=smooth(clamp((rut-.1)*1.86));
    const edge=Math.max(0,1-Math.abs(rut-.25)*7);
    const light=detail + a*23+b*29+c*15+d*15+f*12+(random()-.5)*14;
    const line=Math.max(0,1-Math.abs(rut-.83)*17);
    const track=light*.7+5*line-15*edge;
    const shade=light-23*rim-10*slope;
    const bedLight=light*.85-32*rim+10*Math.sin(bank*21)+12*Math.sin(bank*11);
    const r=mix(205+dry*9-58*sward-17*slope+shade,173+bedLight,bed);
    const g=mix(151+dry*16-9*sward-17*slope+shade,137+bedLight,bed);
    const bl=mix(99+dry*5-34*sward-12*slope+shade,102+bedLight,bed);
    p[k]=mix(r,237+track,road);
    p[k+1]=mix(g,194+track,road);
    p[k+2]=mix(bl,137+track,road);
    grass[i]=sward;
  }
  ctx.putImageData(plane,0,0);
}
function shade(x,y,rx,ry,darkness) {
  ctx.save();
  ctx.translate(x,y);ctx.scale(rx,ry);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,"rgba(57,32,18,"+darkness+")");
  g.addColorStop(1,"rgba(81,43,25,0)");
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}
function detail(art) {
  const frames=window.KervanciLandscape.frames;
  ctx.imageSmoothingQuality="high";
  const tiles=new Map();
  function stamp(frame,x,y,w,opacity=1) {
    const key=w*16+frame;
    if (!tiles.has(key)) {
      const r=frames[frame],tile=createCanvas(w,Math.max(1,Math.round(r[3]*w/r[2])));
      const brush=tile.getContext("2d");
      brush.imageSmoothingQuality="high";
      brush.drawImage(art,...r,0,0,w,tile.height);
      tiles.set(key,tile);
    }
    const tile=tiles.get(key);
    ctx.save();
    ctx.translate(x,y);ctx.scale(random()<.5 ? -1 : 1,1);
    ctx.globalAlpha=opacity;
    ctx.drawImage(tile,-w/2,2-tile.height);
    ctx.restore();
  }
  const pos=(x,y) => Math.floor(y)*width+Math.floor(x);
  // Coarse alluvium catches on the banks. The central runnel and the
  // caravan crossings have finer sediment and more exposed, cracked clay.
  for (let n=0;n<27000;n++) {
    const x=random()*width,y=random()*height,i=pos(x,y);
    if (wash[i]<.18 || wear[i]>.38) continue;
    if (wash[i]>.78) {
      ctx.lineWidth=.65;
      ctx.strokeStyle="#512e1d6a";
      ctx.beginPath();
      let a=x,b=y;
      ctx.moveTo(a,b);
      for (let j=0;j<4;j++) {
        a+=random()*17-7;b+=random()*9-1;
        ctx.lineTo(a,b);
        if (j===1) {ctx.lineTo(a-6,b+3);ctx.moveTo(a,b);}
      }
      ctx.stroke();
    } else {
      for (let j=0;j<4;j++)
        stamp(4+Math.floor(random()*4),x+21*random(),y+16*random(),Math.round(5+random()**2*26),.85);
      if (wash[i]<.38 && random()>.4) stamp(10,x,y,22,.85);
    }
  }
  for (let n=0;n<25000;n++) {
    const x=random()*width,y=random()*height,i=pos(x,y);
    const rubble=rock[i]*.41+wash[i]*.85+(wear[i]>.07 && wear[i]<.46 ? .43 : .04);
    if (wear[i]>.48 || random()>rubble) continue;
    const r=random()*random(), count=3+random()*9;
    for (let j=0;j<count;j++) {
      const size=Math.round(2+(2+10*r)*random());
      stamp(4+Math.floor(random()*4),x+random()*39,y+random()*22,size,.38+random()*.42);
    }
  }
  for (let i=0;i<55000;i++) {
    const x=random()*width,y=random()*height,k=pos(x,y);
    if (wear[k]>.68 && random()<.78) continue;
    const size=1+random()**3*4;
    ctx.fillStyle="#77441948";ctx.fillRect(x,y,size,size*.5);
    ctx.fillStyle="#fff2bc80";ctx.fillRect(x-.5,y-.7,size*.82,.72);
  }
  // Scattered short blades, broken stalks and straw following fertile seams.
  for (let n=0;n<32000;n++) {
    const x=random()*width,y=random()*height,i=pos(x,y);
    if (random()>.065+grass[i]*.85 || wear[i]>.08 || wash[i]>.39) continue;
    ctx.strokeStyle=random()<.55 ? "#61542076" : "#ffe29891";
    ctx.beginPath();
    for (let j=0;j<8;j++) {
      const px=x+random()*29,py=y+random()*15;
      ctx.moveTo(px,py);ctx.lineTo(px+random()*6-2,py-random()*5-1);
    }
    ctx.stroke();
  }
  for (const {x,y,w} of map.terrain.relief) {
    shade(x+w*.045,y-w*.036,w*.62,w*.235,.62);
    shade(x+w*.08,y,w*.53,w*.135,.46);
    for (let i=0;i<w*.12;i++) {
      const u=(random()-.5)*w*1.26;
      stamp(4+Math.floor(random()*4),x+u,y+w*(random()*.18-.025),Math.round(5+random()**3*38),.91);
    }
  }
  const shrubs=[];
  const clearings = Object.values(resources).flat();
  for (let j=0;j<5600;j++) {
    const x=random()*width,y=random()*height,i=pos(x,y);
    if (wear[i]>.1 || wash[i]>.47 || obstacleAt(x,y,0)) continue;
    if (random()>.085+grass[i]*.78+rock[i]*.23) continue;
    const bush=random()<.19;
    const w=Math.round(bush ? 30+random()*49 : 12+random()*29);
    if (bush && clearings.some(([a,b])=>Math.hypot(a-x,b-y)<70)) continue;
    shrubs.push({ x,y,w,frame:bush ? 9 : random()<grass[i]*.54 ? 11 : 10 });
  }
  for (const {x,y,w,frame} of shrubs.sort((a,b)=>a.y-b.y)) {
    shade(x+3,y-1,w*.57,w*.18,.44);
    stamp(frame,x,y,w,.95);
    if (w>43) stamp(10,x-w*.38,y+2,24,.85);
  }
  // Flank the eastward opening to Taif with two low stone cairns.
  for (const side of [-1,1]) {
    const y=config.exit.y+69*side;
    shade(3744,y,45,15,.55);
    for (const [dx,dy,s] of [[-23,1,36],[15,-3,49],[0,-14,46],[6,-31,31],[2,-43,19]])
      stamp(6,3740+dx,y+dy,s);
  }
}
async function render() {
  if (meadow) {
    await require("./cayir-zemini.cjs")({ map, ctx, loadImage, createCanvas, root,
      wear, rock, grass, grid, field, dab, trace, shade, random, clamp, mix, smooth });
    fs.writeFileSync(path.join(path.dirname(root),config.groundFile),canvas.toBuffer("image/webp",88));
    return;
  }
  earth(await loadImage(path.join(__dirname,"taif-kum.webp")));
  detail(await loadImage(root+".png"));
  fs.writeFileSync(root+".webp",canvas.toBuffer("image/webp",89));
}
if (require.main===module) render().catch(err=>{console.error(err);process.exitCode=1;});
