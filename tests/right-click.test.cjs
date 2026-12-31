const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const read = name => require("node:fs").readFileSync("src/games/kervanci/" + name + ".js","utf8");
const game = read("kervanci");
for (const mounted of [false,true]) test("Right click detour and keyboard override, mounted=" + mounted, () => {
  const noop = () => {};
  const ctx = vm.createContext({
    window:{addEventListener:(_,fn)=>ctx.click=fn}, Image:class {}, document:{hidden:false},
    canvas:{getBoundingClientRect:noop}, screen:{pointerPosition:(_,__,e)=>e}, camera:{x:50,y:50},
    combatNotice:noop, performance:{now:()=>0}, suppressAimMenu:false,bowCharge:null,spearCharge:null,special:{}, playerBusy:()=>false,
    player:{x:50,y:50,speed:100,facing:0}, keys:new Set(), mapTest:null, selectedCharacter:"test",lasso:{locked:false},
    blocked:(x,y)=>x>=90 && x<=110 && Math.abs(y-50)<25,
    riding:()=>mounted, mounts:{list:[{}],riding:0}, mountedTerrain:noop,mountSpecies:()=>ctx.window.KervanciMounts.catalog.horse,ridingSpeed:()=>2,
    riddenSteering:null,
    caravanTrail:[1],session:null,travelWithCaravan:noop,advanceRide:noop,recordCaravanStep:noop,harvest:{movementSupplyMultiplier:()=>1},
    sprintKeys:[],moveOrder:null,standingAt:null
  });
  vm.runInContext(read("binekler"),ctx);
  ctx.binekler=ctx.window.KervanciMounts;
  vm.runInContext(read("oturma")+"; const sittingAnimation=window.KervanciOturma;",ctx);
  vm.runInContext(game.slice(game.indexOf('window.addEventListener("contextmenu"'),game.indexOf('window.addEventListener("pointerup"',game.indexOf('window.addEventListener("contextmenu"'))),ctx);
  vm.runInContext(game.slice(game.indexOf("function update(dt, now)"),game.indexOf("if (now >= nextRideDisplay"))+"}",ctx);
  const click = () => ctx.click({target:ctx.canvas,x:103,y:2,preventDefault:noop});
  click();
  assert.ok(ctx.moveOrder.path.length>1);
  for(let i=0;i<200 && ctx.moveOrder;i++){
    ctx.update(.02,i*20);
    assert.ok(!ctx.blocked(ctx.player.x,ctx.player.y));
  }
  assert.equal(ctx.moveOrder,null);
  assert.equal(ctx.player.x,153);
  assert.equal(ctx.player.y,52);
  ctx.player.x=50;
  click();
  ctx.keys.add("KeyA");
  ctx.update(.02,5000);
  assert.equal(ctx.moveOrder,null);
  if (mounted) {
    const start = ctx.player.x;
    for (let i=0;i<100;i++) ctx.update(.02,5020+i*20);
    assert.ok(ctx.player.x < start);
    assert.equal(ctx.player.facing,4);
  } else assert.equal(ctx.player.x,48);
});
