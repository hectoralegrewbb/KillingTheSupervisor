import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { minigames } from '../src/minigames/index.js';
import { minigamesByDomain, bindRotation, pickMinigame } from '../src/systems/minigameRules.js';
import { createRng } from '../src/core/rng.js';
import { solution, wrongMoves } from './workshopSolutions.mjs';

const shape=()=>{
  const obj=new Proxy({width:1},{get:(o,k)=>o[k]??(()=>obj)});
  return obj;
};
function run(id,difficulty,seed,mode){
  const scores=[], keyboard=new EventEmitter();
  const scene={session:{seed},gameId:id,stepIndex:0,incidentId:2,input:{keyboard},
    add:{graphics:shape,zone:shape,container:shape,text:shape},time:{delayedCall:(_,cb)=>cb()},
    tweens:{killTweensOf(){},isTweening:()=>false}};
  const g=new minigames[id](scene,{area:{x:8,y:50,width:344,height:256},skill:1,difficulty,round:0,onDone:s=>scores.push(s)});
  const path=solution(id,g.state);
  if(id==='burbuja')assert.equal(path.length,difficulty+2);
  if(mode==='timeout')g.update(99);
  else {
    if(mode==='error'){
      for(const i of wrongMoves(id,g.state,path))g.press(i);
      assert.ok(g.errors>0 && !g.finished,id+' error '+seed);
    }
    keyboard.emit('keydown',{key:'1',repeat:true});
    g.press(-1);g.press(null);g.press(9);
    for(const i of path){
      if(i===-1){g.update(g.state.interval);continue;}
      assert.ok(g.controls[i] && !g.finished,id+' '+seed+' '+i);
      if(seed%2){
        // Phaser puede volver a entregar el mismo evento dentro de un cuadro.
        const event={key:String(i+1)};
        keyboard.emit('keydown',event);
        keyboard.emit('keydown',event);
      } else g.controls[i].onClick();
    }
  }
  assert.equal(scores.length,1,[id,difficulty,seed,mode].join(' '));
  assert.equal(scores[0].score,mode==='timeout'?0.2:mode==='error'?Math.max(0.55,1-g.errors*0.15):1,id);
  g.update(99);g.press(0);g.finish(true);
  assert.equal(scores.length,1);
  g.destroy();assert.equal(keyboard.listenerCount('keydown'),0);
}

assert.equal(Object.keys(minigames).length,40);
for(const [domain,pool] of Object.entries(minigamesByDomain)){
  assert.equal(new Set(pool).size,10);
  const rng=createRng(domain);
  bindRotation(rng,{[domain]:pool.slice(0,4)});
  const next=Array.from({length:6},()=>pickMinigame({domain},rng));
  assert.deepEqual(next.sort(),pool.slice(4).sort());
  for(const id of pool.slice(4)){
    assert.equal(minigames[id].id,id);
    for(const d of [1,2,3]){
      for(let seed=0;seed<100;seed++){
        run(id,d,seed,'solve');
        run(id,d,seed,'error');
      }
      run(id,d,101,'timeout');
    }
  }
}
console.log('OK · 40 reparaciones, 7200 soluciones, 7200 recuperaciones, 72 vencimientos y rotaciones anteriores');
