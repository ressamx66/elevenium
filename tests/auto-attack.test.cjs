const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const game = require("node:fs").readFileSync(require("node:path").join(__dirname,"../src/games/kervanci/kervanci.js"),"utf8");
function setup(kind="sword") {
  const enemy={x:200,y:80,radius:15,hp:5,isBandit:true};
  const c=vm.createContext({
    enemy,combatTargets:[enemy],targetVisible:t=>t.hp>0&&!t.hidden,deer:{},
    player:{x:0,y:80},selectedItem:()=>kind,selectedKind:()=>kind,
    actionClips:{[kind]:{duration:340,releasePhase:.2,contactPhase:.4,release(){},attack:kind==="bow"?undefined:t=>c.strikeEnemy(t)}},
    canUseClip:()=>true,document:{},rain:{},movementKeys:["KeyW"],keys:new Set(),
    meleeReach:{sword:46,knife:20,spear:58},arrowRange:355,blocked:()=>false,
    sittingAnimation:{routeToPoint:(_,goal)=>[goal]},swingCooldown:()=>kind==="bow"?1200:800,
    swungAt:-Infinity,swingKind:null,meleeHitPending:false,swingEffectPending:false,
    moveOrder:null,lock:null,harvest:{canUsePickaxe:()=>true,count:()=>2},updateMining(){},
    strikeTarget:t=>t.hp--,bowTrajectory:{DEFAULT_ARC:0},bowPreview:(shot,p)=>shot.path={p},
    shots:[],looseArrow:(_,path)=>c.shots.push(path)
  });
  for(const [start,end] of [["function unlock()", "  let lastToolCombatHit"],["function strikeEnemy(","  function strikeTarget("],["function spearAimPoint(","  function updateArrows("]])
    vm.runInContext(game.slice(game.indexOf(start),game.indexOf(end,game.indexOf(start))),c);
  return c;
}
test("Body click, pursuit, contact timing, repeat and death",()=>{
  const c=setup();
  assert.equal(c.targetAt({x:0,y:0}),null);
  c.selectEnemy(c.targetAt({x:200,y:50}).enemy);
  c.pursue(0);
  assert.ok(c.moveOrder.pursuit);
  c.player.x=c.moveOrder.path[0].x;
  c.pursue(310);
  c.attack(350);
  assert.equal(c.enemy.hp,5);
  c.attack(480);
  assert.equal(c.enemy.hp,4);
  c.pursue(1109);
  assert.equal(c.swungAt,310);
  c.pursue(1110);
  c.attack(1300);
  assert.equal(c.enemy.hp,3);
  c.enemy.hp=0;
  c.pursue(1500);
  assert.equal(c.lock,null);
});
test("Moving target, leash and manual interruption",()=>{
  for(const cancel of [c=>c.keys.add("KeyW"),c=>c.enemy.x=800,c=>c.enemy.hidden=true,c=>c.unlock()]){
    const c=setup("knife");
    c.selectEnemy(c.enemy);
    c.pursue(0);
    c.enemy.x+=50;
    c.pursue(301);
    assert.equal(c.moveOrder.path[0].x,218);
    cancel(c);
    c.pursue(302);
    assert.equal(c.lock,null);
    assert.equal(c.moveOrder,null);
  }
});
test("Bow uses projectile release once per cooldown",()=>{
  const c=setup("bow");
  c.selectEnemy(c.enemy);
  for(const t of [0,100,1199,1200]) c.pursue(t);
  assert.equal(c.shots.length,2);
  assert.equal(c.shots[0].p.y,50);
});
test("Canvas click switches targets and empty ground queues the original swing",()=>{
  const c=setup();
  Object.assign(c,{canvas:{addEventListener:(_,fn)=>c.down=fn},playerBusy:()=>false,
    performance:{now:()=>10},camera:{x:100,y:20},aim:e=>c.pointer=e,swingKind:"sword"});
  Object.assign(c.harvest,{items:{sword:{}},equippedWeapon:()=>({}),durability:()=>10,weaponUsable:()=>true});
  const start=game.indexOf('canvas.addEventListener("pointerdown"');
  vm.runInContext(game.slice(start,game.indexOf('window.addEventListener("pointermove"',start)),c);
  const other={...c.enemy,x:300};
  c.combatTargets.push(other);
  c.down({button:0,x:100,y:30});
  assert.equal(c.lock.enemy,c.enemy);
  c.down({button:0,x:200,y:30});
  assert.equal(c.lock.enemy,other);
  c.down({button:0,x:10,y:30});
  assert.equal(c.lock,null);
  assert.equal(c.nextSwing,10);
});
test("Spear closes to thrust range and starts the normal attack",()=>{
  const c=setup("spear");
  c.selectEnemy(c.enemy);
  c.pursue(0);
  c.player.x=c.moveOrder.path[0].x;
  c.pursue(400);
  assert.equal(c.swingKind,"spear");
  assert.equal(c.meleeHitPending,true);
  assert.equal(c.aimTarget.x,c.enemy.x);
});
