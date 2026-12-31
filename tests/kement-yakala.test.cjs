const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {runInNewContext} = require("node:vm");
const window = {KervanciFauna:{species:new Proxy({}, {get:()=>({tier:1})})}};
for (const file of ["kement","taif-cayirlari","ekran"]) {
  runInNewContext(readFileSync(join(__dirname,"../src/games/kervanci/"+file+".js"),"utf8"),
    {window,Image:class {naturalWidth=1440;}});
}
const api = window.KervanciLasso;
const config = window.KervanciMeadow.plan({exit:{}});
config.entry = {x:200,y:1200};
const map = {width:3840,height:2880,landscape:{config}};
const wild = (blocked=()=>false)=>config.wildMustang(map,blocked,()=>0);
const mount = {type:"horse"}, stack = {kind:"lasso"};
function setup(distance=210,blocked,clear) {
  const horse = wild(blocked);
  const player = {x:horse.x-distance,y:horse.y};
  const targets = [horse];
  const l = api.create("",{targets:()=>targets,clear});
  function fire(point=horse.neck()) {
    assert.ok(l.begin(4,mount,stack,0));
    l.release(4,player,point,750);
    assert.equal(l.phase,"flight");
    return 750+150+230*Math.min(1,Math.hypot(point.x-player.x,point.y-player.y)/320);
  }
  return {horse,player,targets,l,fire};
}

test("İsabet varışta ölçülür. Gövde, gölge, boş zemin, engel ve uzaklaşan boyun ıskalanır",()=>{
  for (const mode of ["body","shadow","empty","wall","move","tamed","other","disabled","owned"]) {
    const {horse,fire,l}=setup(210,undefined,()=>mode!=="wall");
    const {x,y}=horse;
    const point = {body:{x,y:y-32},shadow:{x,y},empty:{x:x-60,y:y+50}}[mode];
    const time = fire(point);
    if (mode==="move") for(let i=0;i<6;i++) horse.update(.05,{x:0,y:0});
    if (mode==="tamed") horse.wild=false;
    if (mode==="other") horse.type="horse";
    if (mode==="disabled") horse.catchable=false;
    if (mode==="owned") horse.owner=0;
    l.update(time+1);
    assert.equal(l.phase,"rewind",mode);
    assert.ok(!l.locked);
    l.update(time+551);
    assert.equal(l.phase,undefined);
  }
});

test("Varışta boynu hedefe giren en yakın geçerli tek Mustang bağlanır",()=>{
  const {horse,targets,fire,l}=setup();
  const other=wild(), unavailable=wild();
  unavailable.owner="player";
  other.x+=5;
  targets.unshift(other,unavailable);
  const point=horse.neck();
  horse.x+=30;
  const time=fire(point);
  l.update(time-1);
  assert.ok(l.locked);
  horse.x-=30;
  l.update(time+1);
  assert.equal(l.phase,"bound");
  assert.equal(l.locked,false);
  assert.equal(l.begin(5,mount,stack,time+1),false);
  l.update(time+701);
  assert.equal(horse.state,"rear");
  assert.equal(other.state,"roam");
  assert.equal(unavailable.state,"roam");
  targets.pop();
  l.update(time+800);
  assert.equal(l.phase,undefined);
  assert.ok(horse.attach());
});

test("Hızlı hedefin konumu ekran karesinin sonunda değil, temas anında örneklenir",()=>{
  const game=readFileSync(join(__dirname,"../src/games/kervanci/kervanci.js"),"utf8");
  const first=game.indexOf("const casting = lasso.phase");
  const tick=game.slice(first,game.indexOf("if (herds)",first));
  for(const fps of [30,60,144]) {
    const {horse,player,l,fire}=setup();
    const contact=fire();
    const dt=1/fps, start=horse.x;
    // At impact, just inside the leading edge. Even 1/144 s later it would miss.
    horse.x+=horse.neck().radius-.5-235*dt*.25;
    horse.update=elapsed=>{if(l.phase!=="bound") horse.x+=235*elapsed;};
    runInNewContext(tick,{lasso:l,dt,now:contact+dt*750,player,mounts:{},
      binekler:{refreshMustang(){}},gameTime:()=>0,debugMustangs:new WeakMap(),
      validLasso:()=>true,modalOpen:()=>false,changing:false,document:{hidden:false},
      city:{landscape:{config,mustang:horse}}});
    assert.equal(l.phase,"bound");
    assert.ok(Math.abs(horse.x-start-horse.neck().radius+.5)<.001);
  }
});

test("30/60/144 FPS, tek çekiş, yakın mesafede yerinde tepki, uzak mesafede en fazla 0,5 m",()=>{
  for(const fps of [30,60,144]) for(const distance of [100,160,161,260]) {
    const {horse,player,l,fire}=setup(distance);
    const {x,y}=horse;
    const time=fire();
    let pulses=0, last=0;
    for(let frame=0;frame<fps*7;frame++) {
      l.update(time+1+frame*1000/fps);
      horse.update(1/fps,player);
      if(l.tug>0 && last===0) pulses++;
      last=l.tug;
      assert.equal(l.phase,"bound");
      assert.ok(Math.abs(horse.x-x)<=20.00001);
    }
    assert.equal(pulses,1);
    assert.ok(Math.abs(x-horse.x-(distance>160?20:0))<.00001);
    assert.equal(horse.y,y);
    assert.equal(horse.state,"rear");
    assert.equal(horse.owner,null);
    assert.ok(horse.wild);
    l.cancel();
    horse.update(.05,player);
    assert.equal(horse.state,"flee");
    assert.ok(l.begin(5,mount,stack,time+8000));
  }
});

test("İlk adım engelden önce durur, görüş kapanınca veya ekipman değişince ip çözülür",()=>{
  for (const mode of ["wall","dismount","item"]) {
    let visible=true;
    const {horse,fire,l}=setup(210,x=>x<448,()=>visible);
    const time=fire();
    l.update(time+800);
    assert.ok(horse.x>=448 && horse.x<450);
    if(mode==="wall") visible=false;
    if(mode==="dismount") l.validate(null,stack);
    if(mode==="item") l.validate(mount,{kind:"spear"});
    l.update(time+900);
    assert.equal(l.phase,undefined);
    assert.ok(horse.attach());
  }
});

test("Sekiz yön, ayna ve kamera ölçeklerinde görünen boyun koordinatı isabet verir",()=>{
  const screen=window.KervanciScreen;
  for(const height of [540,920,1440]) for(let i=0;i<8;i++) {
    const {horse,player,l,fire}=setup();
    horse.facing=i;
    const n=horse.neck();
    horse.facing=(8-i)%8;
    const mirror=horse.neck();
    assert.ok(Math.abs(n.x+mirror.x-2*horse.x)<.001);
    assert.equal(n.y,mirror.y);
    horse.facing=i;
    const camera={...screen.viewport(1280,height,map,2),x:45,y:500};
    const rect={left:23,top:55,width:1280,height};
    const p=screen.pointerPosition(camera,rect,{clientX:23+(n.x-camera.x)*camera.zoom,
      clientY:55+(n.y-camera.y)*camera.zoom});
    l.update(fire({x:p.x+camera.x,y:p.y+camera.y})+1);
    assert.equal(l.phase,"bound");
    assert.ok(Number.isFinite(n.angle));
    assert.ok(n.y<horse.y-35);
    assert.ok(horse.x>player.x);
  }
});

test("B 19–24 saydam atlası iki katmanlıdır, ip hareketli el ve boyunla birlikte çizilir",()=>{
  const atlas=readFileSync(join(__dirname,"../assets/image/davranis/kement/kement-yakala.png"));
  assert.deepEqual([atlas.readUInt32BE(16),atlas.readUInt32BE(20),atlas[25]],[576,80,6]);
  const {horse,l,fire,player}=setup();
  const time=fire();
  for (const [i,ms] of [1,61,121,191,251,311,520,950].entries()) {
    l.update(time+ms);
    horse.update(.05,player);
    const n=horse.neck(), frames=[],starts=[],ends=[];
    const ctx={save(){},restore(){},rotate(){},scale(){},beginPath(){},stroke(){},lineTo(){},
      translate(x,y){assert.equal(x,n.x);assert.equal(y,n.y);},
      drawImage(img,x,y){frames.push([x,y]);},moveTo(x,y){this.start=[x,y];},
      quadraticCurveTo(a,b,x,y){starts.push(this.start);ends.push([x,y]);}};
    const grip=api.grip(player,i,.15,{x:1,y:-41,bob:i%2},-87,true);
    l.drawCollar(ctx,horse,false);
    l.drawCollar(ctx,horse,true);
    l.draw(ctx,grip,player,null);
    const col=Math.min(i,5)*96;
    assert.deepEqual(frames,[[col,0],[col,40]]);
    assert.deepEqual(starts,[[grip.x,grip.y]]);
    assert.equal(ends.length,1);
    // Invert the collar's rotation and scale to compare to the atlas knot.
    const dx=ends[0][0]-n.x, dy=ends[0][1]-n.y, scale=(n.radius+2)/26;
    const c=Math.cos(n.angle),s=Math.sin(n.angle);
    const u=(dx*c+dy*s)/scale, v=(dy*c-dx*s)/(scale*.72);
    const [kx,ky]=[[-44,0],[-37,2],[-23,13],[-13,16],[-11,13],[-11,13]][Math.min(i,5)];
    assert.ok(Math.abs(u-kx)<.001 && Math.abs(v-ky)<.001);
    player.x-=3;
  }
});
