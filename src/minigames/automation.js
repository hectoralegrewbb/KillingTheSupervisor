import { workshop, series, result, letters, cycle } from './workshop.js';
import { palette as p } from '../ui/theme.js';
import { message as tr } from '../data/messages.js';

export const reject = workshop({
  id: 'rechazo',
  create(r,d) {
    return {lag:d+1, packs:r.shuffle(series(d+4,i=>i%2)), marked:[], step:0, removed:[]};
  },
  keys:()=>[tr('automation.mark'),tr('automation.advance'),tr('automation.eject')],
  press(s,i){
    const here=s.step, out=here-s.lag;
    if(i===0){
      if(!s.packs[here] || s.marked[here])return 'miss';
      s.marked[here]=true;
    } else if(i===2){
      if(!s.marked[out] || s.removed[out])return 'miss';
      s.removed[out]=true;
    } else {
      if((s.packs[here] && !s.marked[here]) || (s.packs[out] && !s.removed[out]))return 'miss';
      if(++s.step===s.packs.length+s.lag)return 'win';
    }
  },
  status:s=>tr('automation.step')+Math.min(s.step+1,s.packs.length+s.lag)+' / '+(s.packs.length+s.lag),
  draw(b,s) {
    b.rect(0,13,304,12,p.border);
    b.text(-105,-58,tr('automation.sensor'),p.blue);
    b.text(105,-58,tr('automation.gate'),p.yellow);
    for(let j=0;j<=s.lag;j++){
      const x=-105+210*j/s.lag, index=s.step-j;
      if(j===0 || j===s.lag)b.rect(x,-15,48,54,j===0?p.blue:p.yellow);
      b.rect(x,-15,42,48,p.bgDeep);
      if(s.packs[index]!==undefined && !s.removed[index]){
        b.rect(x,-11,34,34,s.packs[index]?p.redDark:p.greenDark);
        b.text(x,-11,s.packs[index]?'X':'OK');
        if(s.marked[index])b.rect(x,-33,18,5,p.yellow);
      }
      b.dot(x,13,4,p.muted);
    }
    b.text(0,35,tr('automation.direction'),p.muted);
  },
});

export const vision = workshop({
  id: 'vision',
  create(r,d) {
    const target=r.int(0,2);
    const regions=series(3,i=>{
      const cut=r.int(3,7);
      const good=series(d+1,()=>r.int(cut+1,9));
      const bad=series(d+1,()=>r.int(1,cut-1));
      good[0]=cut+1;bad[0]=cut-1;
      if(i!==target)bad[1]=cut+1;
      return {good,bad};
    });
    return {regions,pos:0,threshold:2};
  },
  keys:()=>[tr('automation.region'),'−','+','OK'],
  press(s,i) {
    if(i===0)s.pos=cycle(s.pos+1,3);
    else if(i===3){
      const {good,bad}=s.regions[s.pos];
      return result(Math.max(...bad)<s.threshold && Math.min(...good)>s.threshold);
    } else s.threshold=Math.max(1,Math.min(9,s.threshold+(i===2?1:-1)));
  },
  status:s=>tr('automation.regionLabel')+letters[s.pos]+tr('automation.threshold')+s.threshold,
  draw(b,s) {
    const {good,bad}=s.regions[s.pos];
    [good,bad].forEach((row,i)=>{
      const dx=136/row.length;
      row.forEach((v,j)=>{
        const x=(i?8:-144)+(j+0.5)*dx;
        b.rect(x,22-v*4.5,dx-6,v*9,i?p.redDark:p.greenDark);
        b.text(x,36,v);
      });
      b.text(i?78:-78,-68,i?'X':'OK',i?p.orange:p.green);
    });
    b.line(-150,22-s.threshold*9,150,22-s.threshold*9,p.yellow,3);
  },
});

export const bus = workshop({
  id: 'bus',
  create(r,d){
    const order=r.shuffle(series(d+2,i=>i));
    return {n:order.length, edges:r.shuffle(order.slice(1).map((v,i)=>[order[i],v])), path:[]};
  },
  keys:s=>series(s.n,i=>letters[i]),
  press(s,i){
    if(!s.path.length?s.edges.some(pair=>pair[1]===i):!s.edges.some(([a,b])=>a===s.path.at(-1)&&b===i))return 'miss';
    s.path.push(i);
    if(s.path.length===s.n)return 'win';
  },
  status:s=>tr('automation.nodes')+s.path.length+' / '+s.n,
  draw(b,s){
    s.edges.forEach(([u,v],i)=>{
      const x=(i%2?1:-1)*70,y=-53+Math.floor(i/2)*28;
      b.rect(x,y,126,24,p.panelLight);
      b.text(x,y,letters[u]+'  >  '+letters[v],p.blue);
    });
    b.cells(series(s.n,i=>letters[s.path[i]]??'?'),23,s.path.length);
  },
});

export const recipe = workshop({
  id: 'receta',
  create(r,d){
    const now=series(3,()=>r.int(3,6));
    const delta=now.map(()=>r.pick([-1,1])*r.int(1,d));
    return {now,delta,values:[...now]};
  },
  keys:()=>['A+','B+','C+','OK'],
  press(s,i) {
    if(i===3)return result(s.values.every((v,j)=>v+s.delta[j]===s.now[j]));
    s.values[i]=cycle(s.values[i]+1,10);
  },
  status:()=>tr('automation.history'),
  draw(b,s){
    const titles=[tr('automation.now'),tr('automation.change'),tr('automation.before')];
    [s.now,s.delta,s.values].forEach((row,i)=>{
      const y=-32+i*32;
      b.text(-107,y,titles[i],p.muted);
      row.forEach((v,j)=>{
        const x=-27+j*77;
        if(!i)b.text(x,-62,letters[j],p.yellow);
        b.rect(x,y,70,27,i===2?p.greenDark:p.panelLight);
        b.text(x,y,(i===1 && v>0?'+':'')+v);
      });
    });
  },
});

export const debounce = workshop({
  id: 'rebote',
  create(r,d){
    const spikes=series(d+1,()=>r.int(1,2+d));
    const limit=Math.max(...spikes)+1;
    return {spikes, pulse:limit+r.int(1,3), options:r.shuffle([limit-1,limit,limit+1,limit+4])};
  },
  keys:s=>s.options.map(v=>v+' ms'),
  press:(s,i)=>result(s.options[i]===Math.max(...s.spikes)+1 && s.options[i]<=s.pulse),
  status:()=>tr('automation.digital'),
  draw(b,s){
    const pulses=[...s.spikes,s.pulse];
    const step=296/pulses.length;
    b.line(-147,11,147,11,p.border);
    pulses.forEach((v,i)=>{
      const x=-148+(i+0.5)*step, w=v*2.6, last=i===pulses.length-1, ink=last?p.green:p.orange;
      b.line(x-w,11,x-w,-29,ink);
      b.line(x-w,-29,x+w,-29,ink);
      b.line(x+w,-29,x+w,11,ink);
      b.text(x,-50,v+' ms',p.text,step-3);
      b.text(x,32,last?'OK':'X',ink);
    });
  },
});

export const bottleneck = workshop({
  id: 'cuello',
  create(r,d){
    const need=series(3,()=>r.int(2,2+d));
    const slack=r.int(1,2);
    return {need,slack,assigned:[0,0,0],remaining:need.reduce((a,b)=>a+b)+slack};
  },
  keys:()=>['A+','B+','C+','R','OK'],
  shortcuts: { r:3, R:3, Enter:4 },
  press(s,i) {
    if(i===3){s.remaining+=s.assigned.reduce((a,b)=>a+b);s.assigned.fill(0);}
    else if(i===4)return result(s.assigned.every((v,j)=>v>=s.need[j]));
    else if(s.remaining){s.assigned[i]++;s.remaining--;}
    else return 'miss';
  },
  status:s=>tr('automation.secondsLeft')+s.remaining+tr('automation.resetHint'),
  draw(b,s) {
    s.need.forEach((n,i)=>{
      const x=(i-1)*100, v=s.assigned[i];
      b.text(x,-57,letters[i]+'   '+n+' s',p.yellow);
      b.rect(x,-15,86,41,v<n?p.panelLight:p.greenDark);
      b.text(x,-15,v+' s');
      for(let j=0;j<n-v;j++)b.rect(x-30+j*15,26,12,12,p.orange);
      if(v>=n)b.text(x,26,'OK',p.green);
    });
  },
});
