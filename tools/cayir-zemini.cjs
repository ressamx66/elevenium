"use strict";

// Offline painting pass for Taif Çayırları. Only the baked WebP and the
// shared rock atlas are loaded by the game. Run node tools/taif-kirsali.cjs --cayir.
const path = require("node:path");

module.exports = async function meadow({ map, ctx, loadImage, createCanvas, root,
    wear, rock, grass, grid, field, dab, trace, shade, random, clamp, mix, smooth }) {
  const { width, height, paths, terrain } = map;
  const { config, obstacleAt } = map.landscape;
  const { resources, saplings } = config;
  const [sod, sand, herbs, stone] = await Promise.all([
    "cayir-otu.png", "taif-kum.webp", "cayir-bitkileri.png", root + ".png"
  ].map(file => loadImage(path.resolve(__dirname,file))));
  const index = (x,y) => Math.floor(y)*width+Math.floor(x);
  const bank = grid();
  const wet = new Uint8Array(width*height);
  const hill = field(395), soil = field(146), clover = field(51), edge = field(15), grain = field(5);
  function shoreMask(pool) {
    const { points } = pool;
    const ox = Math.floor(Math.min(...points.map(p=>p[0])))-1;
    const oy = Math.floor(Math.min(...points.map(p=>p[1])))-1;
    const w = Math.ceil(Math.max(...points.map(p=>p[0])))-ox+2;
    const h = Math.ceil(Math.max(...points.map(p=>p[1])))-oy+2;
    const mask = createCanvas(w,h).getContext("2d");
    mask.beginPath();
    for (let i=0;i<points.length;i++) {
      const [x,y]=points[i], [u,v]=points[(i+1)%points.length];
      mask.lineTo(x-ox,y-oy);
      const samples=Math.ceil(Math.hypot(x-u,y-v)/3);
      for (let j=0;j<samples;j++) dab(bank, mix(x,u,j/samples),mix(y,v,j/samples),102,102);
    }
    mask.closePath();
    mask.fill();
    const pixels=mask.getImageData(0,0,w,h).data;
    for(let y=0;y<h;y++) for(let x=0;x<w;x++)
      wet[index(ox+x,oy+y)] = pixels[4*(y*w+x)+3] > 127;
  }
  for (const pool of terrain.water) shoreMask(pool);
  for (const {points,width:size,taper} of paths) {
    trace(wear,points,size,taper);
    if (!taper) continue;
    const [x,y]=points.at(-1);
    for (let j=y-95;j<=y+95;j++) for(let i=x-95;i<=x+95;i++)
      wear[index(i,j)]*=smooth(clamp(Math.hypot(i-x,j-y)/95));
  }
  for (const {x,y,w} of terrain.relief) dab(rock,x,y,w*1.04,w*.8);
  const trees = [...resources.wood,...saplings.map(([,x,y])=>[x,y])];
  for (const [x,y] of trees) dab(grass,x,y,200,130);
  for (const {x,y,radius:r} of terrain.water) dab(grass,x,y,r+290,r+190);
  // Mirror the grass at alternate edges. Large-scale colour comes from the
  // height and moisture fields so the individual tiles don't read as patches.
  function surface(image,tw,th) {
    for(let y=0;y*th<height;y++) for(let x=0;x*tw<width;x++) {
      ctx.save();
      ctx.translate((x+x%2)*tw,(y+y%2)*th);
      ctx.scale(x%2 ? -1 : 1,y%2 ? -1 : 1);
      ctx.drawImage(image,0,0,tw,th);
      ctx.restore();
    }
    return ctx.getImageData(0,0,width,height);
  }
  const plane=surface(sand,width/2,height/2);
  const p=plane.data, turf=surface(sod,900,760).data;
  const shimmer=field(11), reflection=field(79);
  for(let y=0,i=0;y<height;y++) for(let x=0;x<width;x++,i++) {
    const k=i*4, a=hill(x,y), b=soil(x,y), c=clover(x,y), d=edge(x,y), g=grain(x,y);
    const variation=random()-.5;
    const roughness=c*.35+d*.31+g*.24+variation*.13;
    const shore=bank[i] ? Math.sqrt(1-bank[i])*102+roughness*9 : 104;
    if (wet[i]) {
      const depth=smooth(clamp(shore/94+c*.28+b*.17));
      const ripple=shimmer(x*.4,y*.62);
      const sky=reflection(x+15*ripple,y+4*Math.sin(y*.49+d));
      const glimmer=Math.max(0,Math.sin(y*.63+2*d+3*c+ripple*2)-.76)*47;
      const halo=22*clamp(1-Math.abs(shore-6)/3);
      const light=b*24+c*15+d*8+variation*7+glimmer+halo+ripple*12+sky*27;
      const under=clamp(1-shore/30);
      const fringe=clamp(1-shore/54)*(c*34+18);
      p[k]=mix(110,30,depth)+light+(p[k]-170)*under-fringe;
      p[k+1]=mix(189,122,depth)+light+(p[k+1]-150)*under-fringe;
      p[k+2]=mix(148,127,depth)+light+(p[k+2]-113)*under-fringe;
      continue;
    }
    const ridges=clamp(rock[i]+roughness*.47);
    const damp=clamp(grass[i]*.8+bank[i]*.66-.18+roughness*.65);
    const trail=wear[i]+roughness*1.06;
    const lane=smooth(clamp((trail-.06)*1.33))*(.966+.055*b);
    const slope=clamp(.15+1.15*a+.65*b+.51*c+.20*d+.15*g-damp*.6+ridges*.84);
    const dry=smooth(clamp((slope-.33)*1.53));
    const dirt=clamp(Math.max(lane, dry*.93, 1-shore/17));
    const valley=clamp(.35-a*.85-b*.25+damp*.55);
    const sun=29*a+22*b+16*c+8*d+6*g+variation*10;
    const lip=clamp(1-Math.abs(trail-.24)*7);
    const track=clamp(1-Math.abs(trail-.78)*14);
    const dryLight=(p[k]-206)*.70+sun*.53+track*6-lip*9-shoreFade(shore)*47;
    const leaf=sun+variation*4+soil(x*.51,y*.48)*24;
    const r=turf[k]*.83+leaf+28+28*slope-34*valley;
    const green=turf[k+1]*.78+leaf+47-11*slope-8*valley;
    const blue=turf[k+2]*.78+leaf*.67+20+14*slope+16*valley;
    p[k]=mix(r,186+lane*44+dryLight,dirt);
    p[k+1]=mix(green,145+lane*40+dryLight,dirt);
    p[k+2]=mix(blue,85+lane*43+dryLight,dirt);
    grass[i]=clamp(1-dirt*.9+damp*.26-slope*.52);
  }
  function shoreFade(d) { return clamp(1-d/14); }
  ctx.putImageData(plane,0,0);

  // Rasterize the small sprites once per size. No decorative tuft enters
  // the resource index or contributes to the harvest budget.
  const tiles=new Map();
  const rects=window.KervanciLandscape.frames;
  function stamp(frame,x,y,size,opacity=1) {
    const w=Math.max(2,Math.round(size/2)*2);
    const key=frame*256+w;
    if(!tiles.has(key)) {
      const plant=frame>=12;
      const rect=plant ? [(frame-12)%3*512,frame<15 ? 0 : 512,512,512] : rects[frame];
      const tile=createCanvas(w,Math.max(2,Math.round(w*rect[3]/rect[2])));
      const c=tile.getContext("2d");
      c.imageSmoothingQuality="high";
      c.drawImage(plant ? herbs : stone,...rect,0,0,w,tile.height);
      tiles.set(key,tile);
    }
    const sprite=tiles.get(key);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(random()<.5 ? -1 : 1,1);
    ctx.globalAlpha=opacity;
    ctx.drawImage(sprite,-w/2,-sprite.height*.91);
    ctx.restore();
  }
  const clearings=[...Object.values(resources).flat(),...trees];
  const clear=(x,y,r)=>clearings.every(([u,v])=>(x-u)**2+(y-v)**2>r*r);
  const plants=[];
  function plant(frame,x,y,w) {
    if(x<0 || y<0 || x>=width || y>=height) return;
    const i=index(x,y);
    if(wear[i]>.13 || wet[i] || (w>27 && !clear(x,y,w*.58+24))) return;
    plants.push({frame,x,y,w});
  }
  // Pale exposed soil, worn edges and loose clusters of gravel along the lane.
  for(let j=0;j<49000;j++) {
    const x=random()*width,y=random()*height,i=index(x,y);
    if(wet[i] || (!rock[i] && !wear[i] && !bank[i])) continue;
    const w=1+random()**3*4;
    ctx.fillStyle="#532e1966";ctx.fillRect(x,y,w,w*.55);
    ctx.fillStyle="#fff0c78c";ctx.fillRect(x-.5,y-.8,w*.9,.8);
    if(wear[i]<.58 && random()<.12)
      stamp(4+Math.floor(random()*4),x,y,4+random()**2*13,.74);
  }
  for(const {x,y,w} of terrain.relief) {
    shade(x+w*.05,y-w*.04,w*.63,w*.28,.64);
    shade(x+w*.08,y,w*.54,w*.14,.46);
    for(let j=0;j<w*.14;j++) {
      const u=x+(random()-.5)*w*1.23, v=y+w*(random()*.13-.012);
      if(wet[index(u,v)]) continue;
      stamp(4+Math.floor(random()*4),u,v,5+random()**3*29,.91);
      if(random()<.16) plant(random()<.72 ? 15 : 17,u,v+6,35+random()*44);
    }
  }
  for (const pool of terrain.water) {
    for (let j=0;j<pool.points.length;j++) {
      const [x,y]=pool.points[j];
      const adjacent=pool.points[(j+1)%pool.points.length];
      const reeds=Math.sin(j*.36)+Math.cos(j*.2);
      for(let n=0;n<8;n++) {
        const t=random(),u=mix(x,adjacent[0],t),v=mix(y,adjacent[1],t);
        const x1=u+random()*24-12,y1=v+random()*18-9;
        if (wet[index(x1,y1)]) {
          stamp(6,x1,y1,3+random()**2*14,.36);
        } else {
          stamp(4+Math.floor(random()*4),x1,y1,6+random()**2*21,.87);
          if(reeds>0 && random()<.64) plant(16,x1,y1,21+random()*36);
        }
      }
      if(random()<.16) plant(17,x,y,40+random()*50);
      if(reeds<-.25) plant(12,x+random()*40-20,y+random()*40-20,22+random()*18);
    }
  }
  // Windswept islands of a single flower colour, interspersed with open turf.
  for(let n=0;n<285;n++) {
    const x=random()*width,y=random()*height,i=index(x,y);
    if(wet[i] || grass[i]<.57 || wear[i]>.35) continue;
    const frame=12+Math.floor(random()*3);
    const size=60+random()*175, angle=(random()-.5)*1.5;
    for(let j=0;j<size*.13;j++) {
      const u=(random()-.5)*size, v=(random()-.5)*52+Math.sin(u/39)*12;
      const px=x+u*Math.cos(angle)-v*Math.sin(angle);
      const py=y+u*Math.sin(angle)+v*Math.cos(angle);
      plant(random()<.91 ? frame : 12,px,py,13+random()**2*32);
    }
  }
  for(let j=0;j<4400;j++) {
    const x=random()*width,y=random()*height,i=index(x,y);
    if(wet[i] || wear[i]>.15 || obstacleAt(x,y,0)) continue;
    const grove=grass[i]>.53 && clover(x,y)>.12;
    if (grove && random()<.23) plant(15,x,y,31+random()*52);
    else if (random()<.4) plant(grass[i]<.48 ? 10 : 16,x,y,12+random()*23);
    else if (rock[i]>.38 && random()<.07) plant(17,x,y,33+random()*44);
  }
  for(const [x,y] of trees) {
    for(let j=0;j<8;j++) plant(j<2 ? 15 : 12,x+random()*139-70,y+random()*54-30,18+random()*32);
  }
  // Broken grass and small flowering drifts soften the sides of worn trails.
  for(let n=0;n<55000;n++) {
    const x=random()*width,y=random()*height,i=index(x,y);
    if (wear[i]<.01 || wear[i]>.34 || wet[i]) continue;
    if (wear[i]<.11 && clover(x,y)>.04) plant(12+Math.floor(random()*3),x,y,11+random()*23);
    ctx.strokeStyle=random()<.5 ? "#66753399":"#ffe1949c";
    ctx.beginPath();
    for (let j=0;j<5;j++) {
      const px=x+random()*11,py=y+random()*8;
      ctx.moveTo(px,py);ctx.lineTo(px+random()*6-2,py-random()*6-2);
    }
    ctx.stroke();
    if (random()<.13) stamp(10,x,y,10+random()*14,.73);
  }
  for(const [x,y,frame] of [[3150,1565,12],[3590,1355,13],[2890,1810,14],[2340,1610,13],
      [1100,1410,14],[1760,1415,12],[1410,2120,13],[2820,2230,12],[760,1210,14]]) {
    for(let j=0;j<32;j++){
      const u=random()*180-90;
      plant(frame,x+u,y+random()*49-24+Math.cos(u*.032)*19,15+random()**2*31);
    }
  }
  for(const {frame,x,y,w} of plants.sort((a,b)=>a.y-b.y)) {
    if(w>=23) shade(x+3,y-2,w*.62,w*.22,.43);
    stamp(frame,x,y,w,frame<15 ? .94 : .98);
  }
  for (const side of [-1,1]) {
    const x=config.exit.x,y=config.exit.y+61*side;
    shade(x+4,y,47,15,.50);
    stamp(17,x-13,y+2,61);
    for(const [dx,dy,w] of [[12,0,47],[7,-15,34],[10,-28,25],[9,-37,17]])
      stamp(6,x+dx,y+dy,w);
  }
};
