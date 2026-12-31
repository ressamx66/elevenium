const {test}=require("node:test");
const assert=require("node:assert/strict");
const {runInNewContext}=require("node:vm");
const {readFileSync}=require("node:fs");
const {join}=require("node:path");

test("Mustang iki yönde kademeli döner ve oyuncu yaklaşınca şahlanır",()=>{
  const window={KervanciFauna:{species:new Proxy({}, {get:()=>({tier:1})})}};
  runInNewContext(readFileSync(join(__dirname,"../src/games/kervanci/taif-cayirlari.js"),"utf8"),
    {window, Image:class {naturalWidth=1152;}});
  const config=window.KervanciMeadow.plan({exit:{}});
  for(const side of [1,-1]){
    config.entry={x:side===1?200:3600,y:1200};
    const horse=config.wildMustang({landscape:{config},width:3840,height:2880},()=>false,()=>side===1?.5:0);
    const frames=new Set(), mirrors=new Set();
    let file;
    const ctx={save(){},restore(){},translate(){},scale(x){mirrors.add(x)},beginPath(){},ellipse(){},fill(){},
      drawImage(img,x,y){file=img.src;if(file.endsWith("donus.webp"))frames.add(x+","+y)}};
    for(let i=0;i<55;i++){
      horse.update(1/60,{x:0,y:0}); horse.draw(ctx);
    }
    assert.equal(frames.size,16);
    assert.ok(mirrors.has(-1)&&mirrors.has(1));
    assert.equal(horse.facing,side===1?6:2);
    horse.update(.02,horse);horse.draw(ctx);
    assert.match(file,/sahlan.webp$/);
  }
});
