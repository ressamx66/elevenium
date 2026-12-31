const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {runInNewContext} = require("node:vm");

const window = {};
const root = join(__dirname,"../src/games/kervanci");
runInNewContext(readFileSync(join(root,"kement.js"),"utf8"),{
  window, Image:class { naturalWidth=1440; }
});
const api=window.KervanciLasso;
const horse={type:"horse"}, stack={kind:"lasso"}, player={x:400,y:300};
const cursor={x:720,y:300}, hand={x:410,y:245,headX:400,headY:215};
const start=(lasso, now=0)=>lasso.begin(5,horse,stack,now);
function render(lasso,grip=hand,point=cursor) {
  const calls={images:[],moves:[],origins:[],labels:[]};
  const ctx={
    save(){},restore(){},rotate(){},scale(){},beginPath(){},arc(){},stroke(){},fill(){},strokeText(){},
    moveTo(...p){calls.moves.push(p);},lineTo(){},quadraticCurveTo(){},translate(...p){calls.origins.push(p);},
    drawImage(...args){calls.images.push(args);},fillText(s){calls.labels.push(s);}
  };
  lasso.draw(ctx,grip,player,point);
  assert.equal(calls.images.length,1);
  return calls;
}
test("Kement 5 saniye boyunca dönmeyi sürdürür, tuşu erken bırakmak veya vazgeçmek kilidi açar",()=>{
  const l=api.create("");
  assert.equal(l.begin(5,null,stack,0),false);
  assert.equal(l.begin(5,horse,{kind:"spear"},0),false);
  start(l);
  l.release(5,player,cursor,749);
  assert.equal(l.phase,undefined);
  assert.ok(start(l));
  const frames=new Set();
  for(let now=0;now<=5000;now+=10) {
    l.update(now);
    assert.equal(l.phase,"aim");
    assert.ok(l.locked);
    const image=render(l).images[0];
    frames.add(image[1]);
    assert.equal(image[2],0);
  }
  assert.equal(frames.size,6);
  l.cancel();
  l.release(5,player,cursor,5010);
  assert.equal(l.locked,false);
  assert.equal(l.phase,undefined);
});
test("10 ıska, sabit 8 metre sınırı, hareketli ele dönüş ve tekrar atış",()=>{
  const l=api.create("");
  for(let i=0;i<10;i++) {
    const now=i*3000;
    assert.ok(start(l,now));
    const point={x:2000,y:300};
    assert.deepEqual(render(l,hand,point).labels,["Menzil dışı"]);
    l.release(5,player,point,now+750);
    point.y=-400;
    assert.equal(l.phase,"flight");
    l.update(now+1129);
    assert.ok(l.locked);
    assert.equal(start(l,now+1129),false);
    l.update(now+1130);
    assert.equal(l.phase,"rewind");
    assert.equal(l.locked,false);
    assert.deepEqual(render(l).origins[0],[720,300]);
    l.update(now+1450);
    const moved={...hand,x:505,y:222};
    assert.deepEqual(render(l,moved).moves[0],[505,222]);
    assert.equal(start(l,now+1450),false);
    l.update(now+1680);
    assert.equal(l.phase,undefined);
  }
  assert.deepEqual(stack,{kind:"lasso"});
});
test("Atış süresi FPS ve basılı tutma süresinden bağımsızdır, yalnızca mesafeye bağlıdır",()=>{
  for(const fps of [10,30,60,144]) for(const [distance,ms] of [[0,150],[160,265],[320,380],[500,380]]) {
    const l=api.create("");
    start(l);
    const release=5000;
    for(let i=0;i<5*fps;i++) l.update(i*1000/fps);
    l.release(5,player,{x:400,y:300-distance},release);
    l.update(release+ms-1);
    assert.equal(l.phase,"flight");
    l.update(release+ms);
    assert.equal(l.phase,"rewind");
    l.update(release+ms+550);
    assert.equal(l.phase,undefined);
  }
});
test("At veya ekipman değişimi her aşamada ipi bırakır",()=>{
  for(const [mount,item] of [[null,stack],[{},stack],[horse,null],[horse,{kind:"spear"}]]) {
    for(const when of [500,850,1200]) {
      const l=api.create("");
      start(l);
      if(when>750) l.release(5,player,cursor,750);
      l.update(when);
      assert.ok(l.validate(horse,stack));
      assert.equal(l.validate(mount,item),false);
      assert.equal(l.phase,undefined);
      assert.equal(l.locked,false);
    }
  }
});
test("Kement atlası şeffaf 36 kare içerir ve girdi GIF’leri çalışma anında yüklenmez",()=>{
  const file=readFileSync(join(__dirname,"../assets/image/davranis/kement/kement-atlas.png"));
  assert.equal(file.readUInt32BE(16),240*6);
  assert.equal(file.readUInt32BE(20),135*6);
  assert.equal(file[25],6);
  assert.doesNotMatch(readFileSync(join(root,"kement.js"),"utf8"),/\.gif|getImageData/);
});
