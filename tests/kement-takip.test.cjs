const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {runInNewContext} = require("node:vm");
const window = {KervanciFauna:{species:new Proxy({}, {get:()=>({tier:1})})}};
for (const file of ["kement","taif-cayirlari","binekler"]) {
  runInNewContext(readFileSync(join(__dirname,"../src/games/kervanci/"+file+".js"),"utf8"),
    {window,Image:class {naturalWidth=1440;}});
}
const {KervanciLasso:api,KervanciMounts:stable}=window;
const config=window.KervanciMeadow.plan({exit:{}});
config.entry={x:3000,y:3500};
const map={width:10000,height:10000,landscape:{config}};
test("Mustang bir oyun günü sonra geri gelir, kayıt ve mevcut binek korunur",()=>{
  const mounts={list:[{type:"horse",inventory:[{kind:"wood",count:2}]},null],riding:0};
  stable.prepare(mounts);
  assert.equal(stable.tameMustang(mounts),1);
  mounts.mustangReturnsAt=3000;
  const saved=JSON.parse(JSON.stringify(mounts));
  assert.equal(stable.refreshMustang(saved,2999),false);
  assert.equal(stable.refreshMustang(saved,3000),true);
  assert.equal(stable.refreshMustang(saved,3001),false);
  assert.equal(saved.list[0].inventory[0].count,2);
  assert.equal(saved.list[1].type,"mustang");
  assert.equal(saved.riding,0);
  const legacy={meadowTamed:true};
  stable.refreshMustang(legacy,100);
  assert.equal(legacy.mustangReturnsAt,1540);
});
function caught(fps=60,blocked=()=>false) {
  const horse=config.wildMustang(map,blocked,()=>0);
  const rider={x:horse.x-220,y:horse.y}, mount={type:"horse"}, stack={kind:"lasso"};
  const outcomes=[], targets=[horse];
  let visible=true;
  const l=api.create("",{targets:()=>targets,clear:()=>visible,
    onEscape:()=>outcomes.push("escape"),onTame:h=>{assert.equal(h,horse);outcomes.push("tamed");}});
  let now=1800;
  l.begin(1,mount,stack,0);
  l.release(1,rider,horse.neck(),750);
  l.update(now);
  assert.equal(l.phase,"bound");
  assert.equal(l.locked,false);
  function step(count=1,move=()=>{}) {
    for(let i=0;i<count;i++) {
      move(i);
      horse.update(1/fps,rider);
      l.update(now+=1000/fps,1/fps);
    }
  }
  function pause() { l.pause(now+=30000); }
  return {horse,rider,step,pause,l,targets,outcomes,stack,mount,obstruct(){visible=false;}};
}

function straight(fps) {
  const session=caught(fps);
  const {horse,rider,step}=session;
  // Keep both horses moving while varying only their separation.
  horse.evade=dt=>({started:true,mode:"run",moved:1,seconds:dt});
  function run(metres,frames) {
    rider.x=horse.x-metres*40;
    step(frames,()=>{horse.x++;rider.x++;});
  }
  return {...session,run};
}
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+" ≠ "+expected);

for (const fps of [30,60,144]) {
  test("2, 4, 6 ve 8 m sınırları ve tehlikenin dolduğu kare · "+fps+" FPS",()=>{
    for(const [metres,seconds] of [[1.99,1],[2,2.5],[3.99,2.5],[6.01,2.5],[8,2.5],[8.01,1]]) {
      const {l,horse,run,step,pause,outcomes,stack}=straight(fps);
      run(4,fps);
      run(6,fps);
      assert.equal(l.chase.band,"safe");
      assert.equal(l.chase.danger,0);
      assert.ok(l.chase.calm>1.9);
      const calm=l.chase.calm;
      run(metres,seconds*fps-1);
      assert.equal(l.phase,"bound");
      assert.equal(l.chase.calm,calm);
      assert.equal(l.chase.dangerBand,metres<4?"loose":"tight");
      pause();
      near(l.chase.danger,1-1/(seconds*fps));
      const chase=l.chase;
      run(metres,1);
      assert.equal(chase.danger,1);
      assert.equal(l.phase,undefined);
      assert.equal(horse.state,"flee");
      step(fps);
      assert.deepEqual(outcomes,["escape"]);
      assert.deepEqual(stack,{kind:"lasso"});
    }
  });

  test("Hız değişimi, akıcı geri çekilme ve yön değişimi · "+fps+" FPS",()=>{
    for (const sign of [-1,1]) {
      const {l,run,outcomes}=straight(fps);
      const mild=5+2*sign, extreme=5+4*sign, opposite=5-2*sign;
      run(mild,fps/2);
      near(l.chase.danger,.2);
      run(extreme,fps/2);
      near(l.chase.danger,.7);
      run(mild,fps/2);
      near(l.chase.danger,.9);
      const band=l.chase.dangerBand, calm=l.chase.calm;
      run(5,fps/6);
      const back=.9-(1/6)/.6;
      near(l.chase.danger,back);
      assert.equal(l.chase.dangerBand,band);
      assert.ok(l.chase.calm>calm);
      run(mild,fps/2);
      near(l.chase.danger,back+.2);
      run(opposite,1);
      near(l.chase.danger,1/(2.5*fps));
      assert.notEqual(l.chase.dangerBand,band);
      run(opposite,fps-1);
      run(5,1);
      run(extreme,1);
      near(l.chase.danger,1/fps);
      assert.equal(l.chase.dangerBand,band);
      run(extreme,fps-2);
      const recoveryFrames=Math.ceil((1-1/fps)*.6*fps-1e-9);
      run(5,recoveryFrames-1);
      assert.ok(l.chase.danger>0);
      run(5,1);
      assert.equal(l.chase.danger,0);
      assert.equal(l.chase.dangerBand,null);
      assert.deepEqual(outcomes,[]);
    }
  });

  test("Normal tehlikeden aşırıya geçince kalan pay kadar süre tanınır · "+fps+" FPS",()=>{
    for(const sign of [-1,1]) {
      const {run,l,outcomes}=straight(fps);
      run(5+sign*2,Math.floor(fps*1.25));
      const level=l.chase.danger;
      const remaining=Math.ceil((1-level)*fps-1e-9);
      run(5+sign*4,remaining-1);
      near(l.chase.danger,level+(remaining-1)/fps);
      assert.deepEqual(outcomes,[]);
      run(5+sign*4,1);
      assert.deepEqual(outcomes,["escape"]);
    }
  });

  test("Şahlanma, dönüş, değişen hızlar, etkin takip ve tek sonuç · "+fps+" FPS",()=>{
    const {horse,rider,l,step,outcomes}=caught(fps);
    step(fps);
    assert.equal(l.chase.mode,"recover");
    assert.equal(l.chase.calm,0);
    assert.equal(l.chase.danger,0);
    const directions=new Set(), speeds=new Set();
    let previews=0,lastMode,calm,runs;
    for(let i=0;i<30*fps && l.chase;i++) {
      const before={x:horse.x,y:horse.y};
      const dx=horse.x-rider.x,dy=horse.y-rider.y,d=Math.hypot(dx,dy);
      const forward=Math.min(Math.max(0,d-200),300/fps);
      rider.x+=forward*dx/d;
      rider.y+=forward*dy/d;
      ({calm,runs}=l.chase);
      step();
      if (!l.chase) break;
      const speed=Math.hypot(horse.x-before.x,horse.y-before.y)*fps;
      assert.ok(speed<=240);
      if (l.chase.mode==="turn") previews++;
      if (l.chase.mode==="run") {
        if (lastMode==="turn") { assert.ok(previews>=.5*fps-1); previews=0; }
        directions.add(horse.facing);
        speeds.add(Math.round(speed));
      }
      lastMode=l.chase.mode;
    }
    assert.deepEqual(outcomes,["tamed"]);
    assert.ok(directions.size>1 && speeds.size>3);
    assert.ok(calm>=12-1/fps-1e-6 && runs>=2);
    assert.equal(l.phase,undefined);
    step(2*fps);
    assert.equal(outcomes.length,1);
  });
}

// Independently measure the curves passed to Canvas rather than assuming t is length.
function strokes(l,hand) {
  const paths=[];
  const ctx={save(){},restore(){},drawImage(){},lineTo(){},beginPath(){this.curve=null;},
    moveTo(x,y){this.start=[x,y];},
    quadraticCurveTo(a,b,x,y){this.curve=[...this.start,a,b,x,y];},
    stroke(){if(this.curve) paths.push({color:this.strokeStyle,width:this.lineWidth,curve:this.curve});}
  };
  l.draw(ctx,hand);
  return paths;
}
function arc([x,y,a,b,u,v],stop=1) {
  let total=0,px=x,py=y;
  for(let i=1;i<=2048;i++) {
    const t=i*stop/2048, s=1-t;
    const nx=s*s*x+2*s*t*a+t*t*u, ny=s*s*y+2*s*t*b+t*t*v;
    total+=Math.hypot(nx-px,ny-py);
    px=nx;py=ny;
  }
  return total;
}
test("Renk kavisli ipin tam yarısında başlar ve tehlikeyle aynı oranda düğüme ilerler",()=>{
  const {rope}=api.settings;
  for (const m of [2.5,7]) {
    const {l,run,rider,horse,outcomes}=straight(60);
    const band=m<4?"loose":"tight";
    run(m,90);
    for (const hand of [{x:rider.x,y:rider.y+35},{x:horse.x+23,y:horse.y-160}]) {
      const strokesAtHand=strokes(l,hand);
      const base=strokesAtHand.find(s=>s.color===rope.safe.core);
      const wave=strokesAtHand.find(s=>s.color===rope[band].core);
      assert.equal(wave.width,base.width);
      const [x,y,,,u,v]=base.curve;
      const split=(wave.curve[0]-x)/(u-x); // no transverse vibration below 75%
      const total=arc(base.curve);
      assert.ok(Math.abs(arc(base.curve,split)-total/2)<.04);
      assert.ok(Math.abs(arc(wave.curve)-total*l.chase.danger/2)<.04);
      assert.ok(Math.hypot(u-wave.curve[4],v-wave.curve[5])>0);
      assert.equal(y,hand.y);
    }
    run(m,60);
    assert.deepEqual(outcomes,["escape"]);
    const hand={x:rider.x,y:rider.y-45};
    const final=strokes(l,hand);
    const wave=final.find(s=>s.color===rope[band].core);
    assert.deepEqual(wave.curve.slice(-2),final[0].curve.slice(-2));
    assert.deepEqual(strokes(l,hand),[]);
  }
});

test("Uyarı süresi hız değişimine uyar, ideal mesafede geri çekilen renk korunur",()=>{
  const {l,run,rider}=straight(60);
  const nodes={};
  const render=api.panel({hidden:true,dataset:{},style:{setProperty(){}},toggleAttribute(){},
    querySelector:key=>(nodes[key]={})});
  run(7,75);
  render(l.chase);
  assert.equal(nodes["[data-warning]"].textContent,"Kaçışa 1,3 sn");
  run(9,6);
  render(l.chase);
  assert.equal(nodes["[data-warning]"].textContent,"Kaçışa 0,4 sn");
  run(5,6);
  render(l.chase);
  assert.equal(nodes["[data-cue]"].textContent,"Ritmi koru");
  assert.equal(nodes["[data-warning]"].textContent,"İdeal 4–6 m");
  assert.ok(strokes(l,rider).some(s=>s.color===api.settings.rope.tight.core));
  run(3,1);
  const reversed=strokes(l,rider);
  assert.ok(reversed.some(s=>s.color===api.settings.rope.loose.core));
  assert.ok(!reversed.some(s=>s.color===api.settings.rope.tight.core));
  run(5,36);
  assert.equal(strokes(l,rider).length,2);
});

test("Titreşim %75 öncesinde yoktur, sonra güçlenir ve ipin uçlarını oynatmaz",()=>{
  const {l,rider,run}=straight(144);
  const hand={x:rider.x,y:rider.y-170};
  const peak=[0,0,0];
  for(let i=1;i<144;i++) {
    run(9,1);
    hand.x=rider.x;
    const [x,y,a,b,u,v]=strokes(l,hand)[0].curve;
    near(x,hand.x);
    near(y,hand.y);
    const dx=u-x,dy=v-y;
    const shake=Math.hypot(a-(x+u)/2,b-(y+v)/2-1)/2;
    assert.ok(dx>300 && dy>0);
    const interval=i<108?0:i<122?1:2;
    peak[interval]=Math.max(peak[interval],shake);
  }
  near(peak[0],0);
  assert.ok(peak[1]>.1 && peak[2]>peak[1] && peak[2]<=api.settings.shakeMax);
});

test("Beklemek, kapalı yolda kalmak, bir saniyeden az izlemek veya tek koşu yetmez",()=>{
  const {horse,rider,l,step,outcomes}=caught();
  let frame=0;
  horse.evade=dt=>({started:true,mode:"run",moved:1,seconds:dt,finished:++frame%180===0});
  step(180);
  assert.equal(l.chase.calm,0);
  assert.equal(l.chase.runs,0);
  const follow=()=>{rider.x+=1;horse.x+=1;};
  step(59,follow);
  step(121);
  assert.equal(l.chase.runs,0);
  step(180,follow);
  assert.equal(l.chase.runs,1);
  horse.evade=dt=>({started:true,mode:"run",moved:0,seconds:dt,interrupted:true});
  const before=l.chase.calm;
  step(120,follow);
  assert.equal(l.chase.calm,before);
  horse.evade=dt=>({started:true,mode:"run",moved:1,seconds:dt});
  step(12*60,follow);
  assert.equal(l.chase.calm,12);
  assert.equal(l.chase.runs,1);
  assert.deepEqual(outcomes,[]);
});

test("Gerçek engel kontrolü, iptal, hedef kaybı, inme, ekipman değişimi ve görüş kaybı",()=>{
  for(const mode of ["cancel","missing","dismount","item","wall"]) {
    let closed=false;
    const {l,step,horse,rider,targets,outcomes,obstruct,mount,stack}=caught(60,()=>closed);
    closed=true;
    const {x,y}=horse;
    step(8*60);
    assert.deepEqual([horse.x,horse.y],[x,y]);
    assert.equal(l.chase.calm,0);
    assert.equal(l.chase.runs,0);
    if(mode==="cancel") l.cancel();
    if(mode==="missing") targets.pop();
    if(mode==="dismount") l.validate(null,stack);
    if(mode==="item") l.validate(mount,{kind:"spear"});
    if(mode==="wall") {obstruct();rider.x++;}
    step();
    assert.equal(l.chase,undefined);
    assert.equal(l.phase,undefined);
    assert.deepEqual(outcomes,mode==="wall"?["escape"]:[]);
    assert.ok(horse.attach());
  }
});

test("Mevcut binek, yük ve kimlik korunur. Satın alınan Mustang ayrı kalır, tek vahşi at kaydedilir",()=>{
  const bag=[{kind:"wood",count:3}];
  const mounts={list:[null,{type:"horse",inventory:bag},{type:"mustang"}],riding:1};
  stable.prepare(mounts);
  const original=JSON.stringify(mounts.list[1]);
  const slot=stable.tameMustang(mounts);
  assert.equal(slot,0);
  assert.equal(mounts.list[0].type,"mustang");
  assert.equal(mounts.riding,1);
  assert.equal(mounts.list[1].inventory,bag);
  const restored=JSON.parse(JSON.stringify(mounts));
  stable.prepare(restored);
  assert.equal(stable.tameMustang(restored),null);
  assert.equal(JSON.stringify(restored.list[1]),original);
  assert.equal(new Set(restored.list.filter(Boolean).map(m=>m.id)).size,3);
  assert.equal(restored.list.filter(Boolean).length,3);
  for(const full of [{list:Array.from({length:8},()=>({type:"horse"}))},{list:[null],parked:{animals:[]}}]) {
    const before=JSON.stringify(full);
    assert.equal(stable.tameMustang(full),null);
    assert.equal(JSON.stringify(full),before);
  }
});
