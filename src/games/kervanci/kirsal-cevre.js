"use strict";

window.KervanciLandscape = (() => {
  // Source rectangles for terraces, crags, grotto, spur, four loose stones,
  // ledge, thorn bush, dry grass and flowering grass.
  const frames = [[0,0,512,339],[512,0,512,340],[1024,0,512,335],[0,341,512,339],
    [535,342,260,160],[810,381,180,129],[532,504,254,165],[791,520,200,143],
    [1024,342,512,339],[0,683,512,341],[512,683,512,341],[1024,683,512,341]];
  const footprints = {
    shelf: [[-.45,-.13],[-.26,-.22],[.27,-.26],[.44,-.19],[.40,-.04],[.22,.02],[-.29,.07],[-.44,.02]],
    spur: [[-.44,-.26],[-.32,-.36],[-.09,-.27],[.37,-.10],[.44,.02],[.21,.07],[-.16,-.02],[-.43,-.13]],
    boulder: [[-.43,-.05],[-.32,-.2],[.06,-.26],[.35,-.18],[.43,-.03],[.24,.05],[-.22,.06]]
  };
  function rock([frame,x,y,w], i) {
    const shape = frame === 3 ? footprints.spur : [0,2,8].includes(frame) ? footprints.shelf : footprints.boulder;
    const flip = i % 3 === 1 ? -1 : 1;
    const points = shape.map(([u,v]) => [x + u * flip * w, y + v * w]);
    return { x, y, frame, w, flip, type: "cliff", height: w * .54,
      radius: Math.ceil(w * .58), points, opacity: 1 };
  }

  function create(map, config) {
    const { width, height, ridges, saplings, resources, seed } = config;
    const relief = ridges.map(rock);
    const water = config.water ?? [];
    map.terrain = { relief, water };
    const featureIndex = window.KervanciRegionGenerator.spatialIndex(320);
    const nodeIndex = window.KervanciRegionGenerator.spatialIndex(192);
    const art = new Image(), ground = new Image();
    const source = config.imageRoot || "../../../assets/image/kaynak/taif-kirsali";
    art.src = source + ".png";
    ground.src = config.groundFile ? "../../../assets/image/kaynak/" + config.groundFile : source + ".webp";
    ground.fetchPriority = "high";
    const obstacleAt = (x,y,r=0) => window.KervanciTerrain.obstacleAt(map,x,y,r);
    function crosses(a,b) {
      const dx=b.x-a.x, dy=b.y-a.y, length=Math.hypot(dx,dy);
      return length>0 && rayDistance({ x:a.x,y:a.y,dx:dx/length,dy:dy/length }) < length;
    }
    const blocksShot = p => {
      const hit = obstacleAt(p.x,p.groundY,2);
      return hit?.type === "cliff" && p.height < hit.height + 10;
    };
    // Intersect a ray with the exact same polygon edges as movement.
    function rayDistance({ x,y,dx,dy }) {
      let nearest = Infinity;
      for (const shape of relief) {
        if (Math.abs((shape.x-x)*dy - (shape.y-y)*dx) > shape.radius) continue;
        let a = shape.points.at(-1);
        for (const b of shape.points) {
          const u = b[0]-a[0], v = b[1]-a[1], det = dx*v-dy*u;
          if (det) {
            const t = ((a[0]-x)*v-(a[1]-y)*u)/det;
            const s = ((a[0]-x)*dy-(a[1]-y)*dx)/det;
            if (s >= 0 && s <= 1 && t >= 0) nearest = Math.min(nearest,t);
          }
          a = b;
        }
      }
      return nearest;
    }
    for (const obj of relief) featureIndex.add(obj);
    for (const [sceneryTier,x,y,scale] of saplings) {
      featureIndex.add({ sceneryTier, x, y, scale, mirror: x % 3 === 0, tree: { state: "STANDING" } });
    }
    function place(nodes) {
      const cursor = {};
      for (const node of nodes) {
        const id = cursor[node.kind] || 0;
        cursor[node.kind] = id + 1;
        const point = resources[node.kind]?.[id];
        if (point) [node.x, node.y] = point;
        nodeIndex.add(node);
      }
    }

    // Only these tufts bend. Small rocks, scree, shadows and low scrub are
    // part of the pre-rendered soil and never enter the live object index.
    let sequence = seed;
    const random = () => (sequence = (Math.imul(sequence,1664525)+1013904223) >>> 0) / 4294967296;
    const clumps = [...resources.wood, ...resources.food, ...config.channel, ...ridges.map(([,x,y,w]) => [x,y+w*.10])];
    for (const [x,y] of clumps) {
      for (let n=0; n<3; n++) {
        const px = x + (random()-.5)*210, py = y + (random()-.5)*110;
        if (px<0 || py<0 || px>width || py>height || obstacleAt(px,py,2)) continue;
        featureIndex.add({ x:px, y:py, w: 20+Math.floor(random()*4)*6, frame: random()>.76 ? 11 : 10,
          flip: random()>.5 ? 1 : -1, phase: random()*6 });
      }
    }
    // Reflections are generated once and culled by bank and camera. Arrows
    // can fly over water, but all walkers share the actual shoreline polygon.
    const reflections = water.map(pool => {
      const glints = [];
      for (let i=0; i<180; i++) {
        const x = pool.x + (random()-.5)*pool.radius*2;
        const y = pool.y + (random()-.5)*pool.radius*2;
        if (window.KervanciTerrain.intersects(pool,x,y,0) &&
            window.KervanciTerrain.intersects(pool,x+14,y,0))
          glints.push({ x,y, phase:random()*6.28, length:4+random()*10 });
      }
      return { pool, glints };
    });
    function ripple(ctx,camera,now) {
      const right = camera.x+camera.width, bottom = camera.y+camera.height;
      ctx.save();
      ctx.fillStyle = "#e1fff6";
      for (const {pool,glints} of reflections) {
        const {x,y,radius:r}=pool;
        if (x+r<camera.x || x-r>right || y+r<camera.y || y-r>bottom) continue;
        for (const g of glints) {
          if (g.x+14<camera.x || g.x>right || g.y<camera.y || g.y>bottom) continue;
          const t=now*.0016+g.phase;
          ctx.globalAlpha=.5*Math.max(0,Math.sin(t))**3;
          if (ctx.globalAlpha>.02) ctx.fillRect(g.x+Math.sin(t*2)*2,g.y,g.length,1.6);
        }
      }
      ctx.restore();
    }
    const tiles = new Map();
    function tile(obj) {
      const key = obj.frame*2048 + obj.w*2 + (obj.flip+1)/2;
      if (tiles.has(key)) return tiles.get(key);
      const rect = frames[obj.frame];
      const surface = document.createElement("canvas");
      surface.width = obj.w;
      surface.height = Math.round(obj.w*rect[3]/rect[2]);
      const c = surface.getContext("2d");
      if (obj.flip<0) { c.translate(obj.w,0); c.scale(-1,1); }
      c.imageSmoothingQuality = "high";
      c.drawImage(art,...rect,0,0,obj.w,surface.height);
      tiles.set(key,surface);
      return surface;
    }
    let shadow;
    function treeShade(ctx,tree) {
      if (tree.tree?.state !== "STANDING") return;
      if (!shadow) {
        shadow = document.createElement("canvas");
        shadow.width = shadow.height = 96;
        const c = shadow.getContext("2d");
        const shade = c.createRadialGradient(48,48,1,48,48,48);
        shade.addColorStop(0,"#391e0e7a");
        shade.addColorStop(.54,"#4823073a");
        shade.addColorStop(1,"#45220900");
        c.fillStyle = shade;
        c.fillRect(0,0,96,96);
      }
      const size = tree.scale ?? 1;
      ctx.drawImage(shadow,tree.x-48*size,tree.y-15*size,128*size,46*size);
    }
    function actors(list,ctx,camera,player,now,drawTree,wallNow) {
      if (!art.naturalWidth) return;
      if (reflections.length) ripple(ctx,camera,now);
      for (const {node} of list) if (node?.tree) treeShade(ctx,node);
      const right = camera.x+camera.width, bottom = camera.y+camera.height;
      for (const obj of featureIndex.query(camera.x-300,camera.y-90,right+300,bottom+390)) {
        const { x,y,w } = obj;
        if (obj.sceneryTier) {
          if (x>camera.x-120 && x<right+120 && y>camera.y-30 && y<bottom+200) {
            treeShade(ctx,obj);
            list.push({ y, draw: () => drawTree(obj,now,wallNow) });
          }
          continue;
        }
        const left = x-w*.5, foot = y+w*.095;
        if (left>right || left+w<camera.x || foot<camera.y || foot-w*.78>bottom) continue;
        const sprite = tile(obj);
        const top = foot-sprite.height;
        if (top>bottom) continue;
        if (obj.phase != null) {
          const wind = .085*Math.sin(now*.0024+x*.014) + .038*Math.sin(now*.005+obj.phase);
          ctx.save();
          ctx.transform(1,0,wind,1,left,foot);
          ctx.drawImage(sprite,0,-sprite.height);
          ctx.restore();
          continue;
        }
        const behind = player.y < y && player.y+20 > top && Math.abs(player.x-x)<w*.46+12;
        const elapsed = Math.min(100,now-(obj.last ?? now-16));
        obj.last = now;
        obj.opacity += ((behind ? .24 : 1)-obj.opacity)*(1-Math.exp(-elapsed*.018));
        list.push({ y, draw() {
          ctx.globalAlpha = obj.opacity>.996 ? 1 : obj.opacity;
          ctx.drawImage(sprite,left,top);
          ctx.globalAlpha = 1;
        }});
      }
    }
    function air(ctx,camera,now,minute,nodes) {
      const {x,y,width:w,height:h} = camera;
      ctx.save();
      const light = Math.cos((minute-735)*Math.PI/720);
      const sunrise = Math.max(0,1-Math.abs(light)*2.8);
      if (light<0) {
        ctx.globalAlpha = -.26*light;
        ctx.fillStyle = "#28345b";
        ctx.fillRect(x,y,w,h);
      }
      if (sunrise>0) {
        ctx.globalAlpha = sunrise*(water.length ? .09 : .16);
        ctx.fillStyle = minute<720 ? "#ffcd85" : "#ed6923";
        ctx.fillRect(x,y,w,h);
      }
      for (let i=0;i<19;i++) {
        const t = now*.00013+i*36.7;
        ctx.globalAlpha = .25+.19*Math.sin(3*t);
        ctx.fillStyle = "#fff1c3";
        const px = ((i*283 + now*.018 - x) % w + w) % w;
        const py = ((i*137 + 23*Math.sin(t) - y) % h + h) % h;
        ctx.fillRect(x+px,y+py,i%3+1,1.45);
      }
      for (const tree of nodes) {
        if (tree.tree?.state !== "STANDING") continue;
        const t = ((now + tree.x*73)%9000)/3100;
        if (t>=1) continue;
        ctx.fillStyle = "#9b761f";
        ctx.globalAlpha = .83*Math.sin(t*Math.PI);
        ctx.beginPath();
        ctx.ellipse(tree.x+16+28*t+12*Math.sin(10*t),tree.y-102+108*t,3.4,1.5,7*t,0,Math.PI*2);
        ctx.fill();
      }
      ctx.restore();
    }
    return { config, ground, art, actors, air, obstacleAt, blocksShot, rayDistance, crosses, place, nodeIndex };
  }
  return { create, frames };
})();
