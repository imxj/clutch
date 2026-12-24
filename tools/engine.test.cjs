const assert = require('node:assert/strict');
const { training, waves, shoot, advance, makeRun, tracking, push, sample, latest } = require('../engine');
const test = require('node:test');

test('34 time windows stay playable and traps do not overlap targets', () => {
  assert.equal(waves.length,34);
  for(const w of waves){
    for(const p of [w,...w.traps]){
      assert(p.x-p.r>0 && p.x+p.r<1440 && p.y-p.r>113 && p.y+p.r<692);
      if(p!==w)assert(Math.hypot(p.x-w.x,p.y-w.y)>p.r+w.r);
    }
  }
});
test('one shot per window, decoy penalty, combo reset and score floor',()=>{
 const r=makeRun('A');
 assert.equal(shoot(r,100,waves[0]).type,'hit');
 assert.equal(shoot(r,105,waves[0]),undefined);
 assert.equal(shoot(r,15500,waves[1]),undefined);
 assert.equal(shoot(r,30001,waves[16].traps[0]).points,-120);
 assert.equal(r.combo,0);
 shoot(r,31001,waves[17].traps[0]);assert.equal(r.score,0);
 assert.equal(shoot(r,45000,waves[33]),undefined);
});
test('tracking requires hold and awards at most 150 ticks',()=>{
 for(const down of [true,false]){
  const r=makeRun('B');
  for(let i=15000;i<=30000;i+=25){
   push(r,i,{...tracking(i),down});advance(r,i);
  }
  advance(r,45000);
  assert.equal(r.track,down?150:0);assert.equal(r.score,down?1800:0)
 }
});
test('ghost positions and scores survive a local save',()=>{
 const r=training(),copy=JSON.parse(JSON.stringify(r));
 assert.deepEqual(r,training());
 assert.equal(latest(copy,45000).score,r.score);
 assert.equal(r.score,4370);
 assert.deepEqual(sample(copy.path,12345),sample(r.path,12345));
});

test('time bonuses stay identical across browser clock origins',()=>{
  for(const [id,frame] of [[16,913],[17,940],[18,964],[20,1017],[33,1336]]){
    const expected=shoot(makeRun('baseline'),frame*1000/30,waves[id]).points;
    for (const origin of [3000,51018,195072,432162,3600000,86400000.25]){
      const elapsed=origin+frame*1000/30-origin;
      const actual=shoot(makeRun('challenger'),elapsed,waves[id]);
      assert.equal(actual.points,expected,'wave '+id+' at origin '+origin);
    }
  }
});
test('the timer still distinguishes the two sides of a bonus boundary',()=>{
  const w=waves[16], t=30400;
  assert.equal(shoot(makeRun('early'),t-.001,w).points,126);
  assert.equal(shoot(makeRun('late'),t+.001,w).points,125);
});
