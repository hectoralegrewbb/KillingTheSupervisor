import { workshop, series, sum, result, letters, cycle } from './workshop.js';
import { palette as p } from '../ui/theme.js';
import { message as tr } from '../data/messages.js';

export const loads = workshop({
  id: 'cargas',
  create(r,d) {
    const goal = 6 + 2*d;
    const parts = series(3, () => {
      const a = r.int(1,goal-2);
      const b = r.int(1,goal-a-1);
      return d === 1 ? [a,goal-a] : [a,b,goal-a-b];
    });
    return {goal, queue:r.shuffle(parts.flat()), history:[], bars:[0,0,0]};
  },
  keys: () => ['A','B','C',tr('electrical.undo')],
  press(s,i) {
    if (i === 3) {
      if (s.history.length) {
        const last = s.history.pop();
        s.bars[last] -= s.queue[s.history.length];
      }
      return;
    }
    const value = s.queue[s.history.length];
    if (s.bars[i]+value > s.goal) return 'miss';
    s.bars[i] += value;
    s.history.push(i);
    if (s.history.length === s.queue.length) return 'win';
  },
  status: s => tr('electrical.target')+'   '+s.goal,
  draw(b,s) {
    b.cells(s.queue.map((v,i)=> i<s.history.length ? letters[s.history[i]] : v), -55, s.history.length);
    s.bars.forEach((v,i)=>{
      const x = (i-1)*100;
      b.rect(x, -9, 64, 48);
      b.rect(x, 15-24*v/s.goal, 60, 48*v/s.goal, v===s.goal?p.green:p.blue);
      b.line(x-34,-33,x+34,-33,p.yellow);
      b.text(x,32,letters[i]+'  '+v);
    });
  },
});

export const winding = workshop({
  id: 'bobinado',
  create(r,d) { return {order:r.shuffle(series(d+2,i=>i)), row:0}; },
  keys:s=>s.order.map((_,i)=>letters[i]),
  press(s,i) {
    if (s.order[s.row]!==i) return 'miss';
    if (++s.row===s.order.length) return 'win';
  },
  status:s=>tr('electrical.winding')+Math.min(s.row+1,s.order.length),
  draw(b,s) {
    const x = i => 16+(i-(s.order.length-1)/2) * 40;
    s.order.forEach((v,i)=>{
      const y=-41+i*20;
      b.text(x(i),-63,letters[i],p.blue);
      if (i===s.row) b.rect(0,y,288,19,p.panelLight);
      b.text(-122,y,i<s.row ? 'OK' : (i===s.row?'> ':'')+(i+1),i<s.row?p.green:p.yellow);
      s.order.forEach((_,j)=>b.text(x(j),y,Number(j===v),v===j?p.text:p.muted));
    });
  },
});

export const outage = workshop({
  id: 'corte',
  create(r,d) { return {count:2+d, channel:r.int(0,d+1), col:0, offset:r.int(4,10), interval:0.21-0.03*d, clock:0, frozen:false}; },
  keys:s=>[tr('electrical.freeze'),...series(s.count,i=>letters[i])],
  tick(s,dt) {
    if (s.frozen) return false;
    s.clock+=dt;
    if (s.clock<s.interval) return false;
    s.clock-=s.interval;
    s.col=(s.col+1)%24;
    return true;
  },
  press(s,i) {
    if (!i) {
      if (!s.frozen && cycle(s.col-s.offset,24)>=10) return 'miss';
      s.frozen=!s.frozen;
    } else return result(s.frozen && i===s.channel+1);
  },
  status:s=>s.frozen?tr('electrical.paused'):tr('electrical.live'),
  draw(b,s) {
    const t=cycle(s.col-s.offset,24);
    for(let i=0;i<s.count;i++){
      const y=-60+i*23;
      b.text(-138,y+4,letters[i],p.yellow);
      b.rect(12,y+4,260,21,p.panel);
      if(t<10 && i===s.channel){
        const x=110-t*24;
        b.line(-115,y,x,y,p.blue); b.line(x,y,x,y+11,p.orange);
        b.line(x,y+11,x+22,y+11,p.orange); b.line(x+22,y+11,x+22,y,p.orange);
        b.line(x+22,y,140,y,p.blue);
      }else b.line(-115,y,140,y,p.blue);
    }
  },
});

export const diagram = workshop({
  id: 'plano',
  create(r,d) {return {tracks:series(d+2,()=>r.int(0,3)), changed:r.int(0,d+1), layer:0, seen:false};},
  keys:s=>['A/B',...s.tracks.map((_,i)=>letters[i])],
  press(s,i) {
    if (!i) {s.layer^=1; s.seen=true;}
    else return result(s.seen && i-1===s.changed);
  },
  status:s=>tr('electrical.diagram')+letters[s.layer]+(s.seen?'   ·   ?':'   ·   A/B'),
  draw(b,s) {
    s.tracks.forEach((v,i)=>{
      const x=(i-(s.tracks.length-1)/2)*58;
      const dir=(v+(s.layer && i===s.changed?1:0))%4;
      const dx=[-15,15,-15,15][dir], y=dir<2?-40:-6;
      const color=s.layer?p.orange:p.blue;
      b.rect(x,-22,52,94,p.panel);
      b.line(x,-60,x,y,color,3); b.line(x,y,x+dx,y,color,3);
      b.line(x+dx,y,x+dx,16,color,3);
      b.dot(x,-60,4); b.dot(x+dx,16,4);
      b.text(x,37,letters[i]);
    });
  },
});

export const thermal = workshop({
  id: 'caliente',
  create(r,d) {
    const n=4+d, target=r.int(0,n-1);
    return {pos:0, readings:series(n,i=>{
      const a=r.int(28,55), k=r.int(3,9);
      return i===target?[a,a+k,a+2*k]:r.pick([[a,a-k,a+k],[a,a+k,a],[a,a,a+k]]);
    })};
  },
  keys:()=>['<','OK','>'], shortcuts:{ArrowLeft:0,Enter:1,ArrowRight:2},
  press(s,i) {
    if(i===1){const [a,b,c]=s.readings[s.pos];return result(a<b && b<c);}
    s.pos=cycle(s.pos+i-1,s.readings.length);
  },
  status:s=>tr('electrical.probe')+(s.pos+1)+' / '+s.readings.length,
  draw(b,s) {
    b.cells(s.readings.map((_,i)=>i+1),-53,s.pos);
    s.readings[s.pos].forEach((v,i)=>{
      const x=(i-1)*90;
      b.rect(x,-11,68,36,v>=50?p.redDark:v>=35?p.yellowDark:p.border);
      b.text(x,-11,v+' °C');
      b.text(x,28,'T'+(i+1),p.muted);
    });
  },
});

export const reserve = workshop({
  id: 'reserva',
  create(r,d) {
    const costs=r.shuffle([2,3,4,5,6,7]).slice(0,d+2), points=costs.map(()=>r.int(2,9));
    const cap=Math.ceil(sum(costs)/2);
    let best=0;
    for(let mask=1;mask<2**costs.length;mask++){
      const selected=(_,i)=>mask & (1<<i);
      if(sum(costs.filter(selected))<=cap)best=Math.max(best,sum(points.filter(selected)));
    }
    return {costs,points,cap,best,on:costs.map(()=>false)};
  },
  keys:s=>[...s.on.map((_,i)=>letters[i]),'OK'],
  press(s,i) {
    if(i===s.on.length) return result(sum(s.points.filter((_,j)=>s.on[j]))===s.best);
    if(!s.on[i] && sum(s.costs.filter((_,j)=>s.on[j]))+s.costs[i]>s.cap)return 'miss';
    s.on[i]=!s.on[i];
  },
  status:s=>tr('electrical.battery')+sum(s.costs.filter((_,j)=>s.on[j]))+'/'+s.cap+'   ·   '+sum(s.points.filter((_,j)=>s.on[j]))+'/'+s.best+' pts',
  draw(b,s) {
    b.text(-119,-13,'Wh',p.muted); b.text(-119,21,'PTS',p.muted);
    s.costs.forEach((cost,i)=>{
      const x=23+(i-(s.costs.length-1)/2)*49;
      b.rect(x,-13,43,98,s.on[i]?p.greenDark:p.panelLight);
      b.text(x,-46,letters[i]+(s.on[i]?'+':''),p.yellow);
      b.text(x,-13,cost); b.text(x,21,s.points[i]);
    });
  },
});
