const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

test("Rural maps draw a cached fallback while the ground image loads or fails", () => {
  const source = readFileSync(join(__dirname, "../src/games/kervanci/kervanci.js"), "utf8");
  const start = source.indexOf("  function draw(now) {");
  const end = source.indexOf("    ctx.save();", start);
  const ground = { complete: false, naturalWidth: 0 };
  const fallback = {};
  const rendered = [];
  let fallbackCount = 0;
  const context = {
    city: { landscape: { ground } }, world: { map: "rural" }, floors: new Map(),
    canvas: { width: 800, height: 600 }, camera: { width: 800, height: 600 },
    treeLandingEffects: { prune() {} },
    terrain() { fallbackCount++; return fallback; },
    drawFloor(image) { rendered.push(image); }
  };
  runInNewContext(source.slice(start, end) + "}", context);
  context.draw(0);
  ground.complete = true; // A failed image is also complete, but has no natural width.
  context.draw(1);
  ground.naturalWidth = 3840;
  context.draw(2);
  assert.deepEqual(rendered, [fallback, fallback, ground]);
  assert.equal(fallbackCount, 1);
  assert.equal(context.floors.get("rural"), ground);
});

function load(search = "?kirsal2=1") {
  const storage = new Map();
  const location = { search, href: "file:///index.html" + search, assign(url) { this.href = url.href; } };
  const context = { window: {}, location, URL, URLSearchParams, Image: class {},
    localStorage: { getItem: key => storage.get(key), setItem: (key, val) => storage.set(key,val) } };
  for (const name of ["taif","yaban-hayati","bolge-ayarlari","arazi","bolge-uretimi","suruler","kirsal-cevre","taif-cayirlari","taif-kirsali"]) {
    const path = join(__dirname, "../src/games/kervanci", name + ".js");
    runInNewContext(readFileSync(path,"utf8"), context, { filename: path });
  }
  return { ...context.window, location, storage, map: context.window.KervanciMaps.rural };
}

test("Kırsal II uses a separate save and leaves the old local map and expedition intact", () => {
  const { map, KervanciKirsal, location, storage } = load("?sefer=1");
  assert.equal(map.width,1920);
  assert.equal(map.height,1440);
  assert.equal(map.landscape,undefined);
  storage.set("kervanci.taif.v1","original");
  const state = { world: { map:"taif", nodes:[{hp:20}], quick:[{kind:"axe"}], treeDrops:[{}] } };
  KervanciKirsal.open(state);
  assert.match(location.href,/sefer=1&kirsal2=1/);
  const copy = JSON.parse(KervanciKirsal.storage.getItem());
  assert.equal(copy.world.nodes,undefined);
  assert.equal(copy.world.treeDrops,undefined);
  assert.deepEqual(copy.world.quick,state.world.quick);
  copy.world.nodes=[{ hp:4, respawnAt:300 }];
  KervanciKirsal.storage.setItem(null,JSON.stringify(copy));
  KervanciKirsal.open(state);
  assert.equal(JSON.parse(KervanciKirsal.storage.getItem()).world.nodes[0].hp,4);
  KervanciKirsal.leave();
  assert.equal(location.href,"file:///index.html?sefer=1");
  assert.equal(storage.get("kervanci.taif.v1"),"original");
  assert.equal(state.world.map,"taif");
});

test("meadows keep their own nodes and only one route is active at a time", () => {
  const { map, KervanciKirsal: route, storage, location } = load("?sefer=1&kirsal3=1");
  assert.equal(map.name, "Taif Çayırları");
  assert.equal(map.terrain.water.length, 3);
  assert.ok(map.landscape.ground.src.endsWith("taif-cayirlari.webp"));
  for (const pool of map.terrain.water) {
    assert.equal(map.landscape.obstacleAt(pool.x,pool.y,14),pool);
    assert.ok(!map.landscape.blocksShot({x:pool.x,groundY:pool.y,height:20}));
  }
  const state = { world: { nodes:[{hp:9}], quick:[{kind:"bow"}] } };
  route.storage.setItem(null,JSON.stringify(state));
  route.open(state,"kirsal2");
  assert.equal(location.href,"file:///index.html?sefer=1&kirsal2=1");
  assert.equal(JSON.parse(storage.get("kervanci.taif.kirsal2.v1")).world.nodes,undefined);
  route.open(state,"kirsal3");
  assert.equal(location.href,"file:///index.html?sefer=1&kirsal3=1");
  assert.equal(JSON.parse(route.storage.getItem()).world.nodes[0].hp,9);
  route.leave();
  assert.equal(location.href,"file:///index.html?sefer=1");
});

for (const route of ["kirsal2","kirsal3"]) {
test(route + " has walkable approaches to all resources from the Taif gate", () => {
  const { map } = load("?" + route + "=1");
    assert.ok(map.population.some(animal => animal.type === "crow"), route + " includes a crow flock");
  const { config, obstacleAt, place, nodeIndex } = map.landscape;
  const { resources, entry } = config;
  assert.equal(map.width*map.height,4*1920*1440);
  assert.equal(resources.wood.length,8);
  assert.equal(resources.food.length,12);
  const nodes = Object.entries(resources).flatMap(([kind,slots]) =>
    slots.map(() => ({kind,hp:3,respawnAt:999})));
  assert.equal(nodes.length,36);
  place(nodes);
  assert.equal(nodeIndex.query(0,0,map.width,map.height).length,36);
  for (const node of nodes) {
    assert.equal(node.hp,3);
    assert.equal(node.respawnAt,999);
    assert.ok(!obstacleAt(node.x,node.y,24),node.kind + " touches a cliff");
  }
  const step=12, cols=map.width/step, rows=map.height/step;
  const visited=new Uint8Array(cols*rows);
  const queue=[];
  function visit(i,j) {
    if (i<1 || j<1 || i>=cols-1 || j>=rows-1) return;
    const id=j*cols+i;
    if (visited[id]) return;
    const x=i*step,y=j*step;
    visited[id]=1;
    if (obstacleAt(x,y,14) || nodes.some(n=>(x-n.x)**2+(y-n.y)**2<32**2)) return;
    visited[id]=2;
    queue.push(id);
  }
  visit(Math.round(entry.x/step),Math.round(entry.y/step));
  for (let k=0;k<queue.length;k++) {
    const i=queue[k]%cols,j=Math.floor(queue[k]/cols);
    visit(i-1,j);visit(i+1,j);visit(i,j-1);visit(i,j+1);
  }
  for (const n of [...nodes,map.exit,...map.population]) {
    const reachable=queue.some(id=>(step*(id%cols)-n.x)**2+(step*Math.floor(id/cols)-n.y)**2<52**2);
    assert.ok(reachable,n.kind || n.type || n.name);
  }
  for (const path of map.paths) {
    for (let i=1;i<path.points.length;i++) for (let t=0;t<1;t+=.025) {
      const [x,y]=path.points[i].map((v,k)=>v*t+(1-t)*path.points[i-1][k]);
      assert.ok(!obstacleAt(x,y,16),"blocked path at "+x+","+y);
    }
  }
});

test(route + " blocks low shots at cliffs and keeps animal homes separated and clear", () => {
  const { map, KervanciHerds }=load("?" + route + "=1");
    assert.ok(map.population.filter(animal => animal.type === "crow").length >= 2);
  const { config, obstacleAt, rayDistance, blocksShot }=map.landscape;
  const rock=map.terrain.relief.find(o=>o.frame===2);
  if (rock) {
    const y=rock.y-35;
    assert.ok(obstacleAt(rock.x,y,0));
    assert.ok(rayDistance({x:rock.x-410,y,dx:1,dy:0})<410);
    assert.ok(blocksShot({x:rock.x,groundY:y,height:30}));
    assert.ok(!blocksShot({x:rock.x,groundY:y,height:500}));
  }
  const herd=KervanciHerds.create(map,{ blocked:()=>false, collect:()=>0 });
  const homes=[...herd.animals,...Object.values(config.habitat),config.enemySpawn];
  for (const home of homes) {
    assert.ok(!obstacleAt(home.x,home.y,home.radius || 22));
    assert.ok(!Object.values(config.resources).flat().some(([x,y])=>Math.hypot(x-home.x,y-home.y)<36));
    for (const other of homes) if (home!==other)
      assert.ok(Math.hypot(home.x-other.x,home.y-other.y)>40);
  }
  const hawk = herd.animals.find(animal => animal.type === "hawk");
  assert.ok(hawk, "each rural region includes its test hawk");
  assert.equal(hawk.group, "predators");
  assert.equal(hawk.bodyHeight, 224);
  assert.ok(Math.hypot(hawk.x - config.entry.x, hawk.y - config.entry.y) < 300);
  for (let i=0;i<600;i++) {
    herd.update(.05,i*50,config.entry,600);
    for (const a of herd.animals) assert.ok(!obstacleAt(a.x,a.y,a.radius));
  }
});
}
