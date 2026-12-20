import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { EventEmitter } from 'node:events';

const [code, factor] = process.argv.slice(2);
if (!code) {
  // Mismos movimientos de casco y sorteo, con métricas de fuente diferentes.
  function simulate(lang, scale) {
    return JSON.parse(execFileSync(process.execPath, [fileURLToPath(import.meta.url), lang, String(scale)], {encoding:'utf8'}));
  }
  const es = simulate('es-AR', 1);
  const en = simulate('en', 1);
  assert.deepEqual(es.hash, en.hash);
  assert.deepEqual(es.hash, simulate('en', 1.4).hash);
  assert.deepEqual(es.hash, simulate('ja', 2).hash);
  assert.ok(es.hits > 0);
  assert.notDeepEqual(es.labels, en.labels);
  assert.equal(es.titles.length, 40);
  assert.equal(en.titles.length, 40);
  assert.ok(en.titles.every((v,i) => v !== es.titles[i]));
  console.log('OK · 6 roles × 20 semillas, trayectorias y daño idénticos en ES, EN, texto expandido y reserva');
} else {
  globalThis.location = { search: '?lang='+code };
  const { translate, resolveLocale } = await import('../src/core/i18n.js');
  const { pressureBullets } = await import('../src/data/dialogues.js');
  const { pressureMessage } = await import('../src/data/pressureText.js');
  const { DodgePhase, minigames } = await import('../src/minigames/index.js');
  const { repairTitle, repairHelp } = await import('../src/data/localeCatalog.js');
  assert.equal(resolveLocale('constructor'), 'es-AR');
  assert.equal(resolveLocale('pt'), 'pt-BR');
  assert.equal(translate({'es-AR':'Hola {n}'}, {n:'$&'}, 'ja'), 'Hola $&');
  const { messages } = await import('../src/data/messages.js');
  const tokens = text => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const [key, text] of Object.entries(messages)) {
    assert.ok(text['es-AR'] && text.en, key);
    assert.deepEqual(tokens(text['es-AR']), tokens(text.en), key);
  }
  const labels = [];
  const titles = Object.values(minigames).map(game => {
    assert.ok(repairHelp(game));
    return repairTitle(game);
  });
  const hash = createHash('sha256');
  let hits = 0;
  const object = (x,y,value='') => {
    const model = {
      x, y, width: String(value).length * 8 * Number(factor), height: 8 * Number(factor),
      setPosition(x,y) { this.x=x; this.y=y; return this; },
    };
    const node = new Proxy(model,{get:(o,k)=>o[k]??(()=>node)});
    return node;
  };
  for(const [role,group] of Object.entries(pressureBullets)){
    group.lines.forEach((line,i)=>{
      const msg = pressureMessage(role,i);
      labels.push(msg.text);
      assert.ok(msg.width && msg.text);
      assert.equal(msg.width,8*line.length);
    });
    for(let seed=0;seed<20;seed++){
      const scene = {
        session:{seed},stepIndex:0,incidentId:1,gameId:'aire',input:new EventEmitter(),
        add:{image:object,sprite:object,text:object,graphics:object,container:object,rectangle:object},
        make:{graphics:object},tweens:{add(){},killTweensOf(){}},cameras:{main:{shake(){}}},
        time:{delayedCall:(_,cb)=>cb()},
      };
      let damage=0,done=0;
      const d = new DodgePhase(scene,{area:{x:8,y:50,width:344,height:256},archetypeId:role,
        onHit:v=>{damage+=v;},onDone:()=>done++});
      for(let frame=0;frame<280;frame++){
        d.moveSoulTo(180+100*Math.sin(frame/40),d.box.y+64+48*Math.cos(frame/20));
        d.update(1/60);
        hash.update(JSON.stringify([damage,d.hits,d.bullets.map(b=>[b.text.x,b.text.y,b.halfWidth,b.halfHeight])]));
      }
      assert.equal(done,1);
      hits+=d.hits;
      d.destroy();
    }
  }
  console.log(JSON.stringify({hash:hash.digest('hex'),hits,labels,titles}));
}
