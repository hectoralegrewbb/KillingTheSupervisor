import { workshop, series, result, letters, cycle } from './workshop.js';
import { palette as p } from '../ui/theme.js';
import { message as tr } from '../data/messages.js';

export const bearing = workshop({
  id: 'rodamiento',
  create(r,d) {
    const peak = r.int(1,4+d), bad = r.int(0,3);
    return {waves:series(4,i=>series(6+d,j=>j===peak && bad===i ? 12 : 3+d))};
  },
  keys:()=>['A','B','C','D'],
  press:(s,i)=>result(s.waves[i].some(v=>v>8)),
  status:()=>tr('mechanical.vibration'),
  draw(b,s) {
    s.waves.forEach((wave,i)=>{
      const y=-54+i*28, dx=256/wave.length;
      b.text(-139,y,letters[i],p.yellow);
      b.rect(12,y,264,26,p.panel);
      b.line(-118,y,144,y,p.border,1);
      wave.forEach((v,j)=>{
        const x=-116+j*dx;
        b.line(x,y,x+dx/4,y-v,p.blue);
        b.line(x+dx/4,y-v,x+3*dx/4,y+v,p.blue);
        b.line(x+3*dx/4,y+v,x+dx,y,p.blue);
      });
    });
  },
});

export const belt = workshop({
  id: 'correa',
  create(r,d) {
    const spans=series(2+d,()=>r.shuffle([1,2,3,4,5,6]).slice(0,2));
    return {spans,goal:spans.reduce((n,row)=>n+r.pick(row),0),path:[],total:0};
  },
  keys:()=>[tr('mechanical.high'),tr('mechanical.low'),tr('mechanical.undo')],
  shortcuts:{ArrowUp:0,ArrowDown:1,Backspace:2},
  press(s,i) {
    const n=s.path.length;
    if(i===2){if(n)s.total-=s.spans[n-1][s.path.pop()];return;}
    const next=s.total+s.spans[n][i];
    if(next>s.goal || (n===s.spans.length-1 && next!==s.goal))return 'miss';
    s.total=next; s.path.push(i);
    if(s.path.length===s.spans.length)return 'win';
  },
  status:s=>tr('mechanical.length')+s.total+' / '+s.goal,
  draw(b,s) {
    let x=-145, y=-10;
    b.dot(x,y,7); b.dot(145,y,7);
    s.spans.forEach((pair,j)=>{
      const u=-145+290*(j+1)/(s.spans.length+1);
      if(j===s.path.length)b.rect(u,-10,42,108,p.panelLight);
      if(j<s.path.length){
        const v=s.path[j]*68-44;
        b.line(x,y,u,v,p.green,4); x=u; y=v;
      }
      pair.forEach((length,i)=>{
        const v=i*68-44;
        b.dot(u,v,16,s.path[j]===i?p.green:j===s.path.length?p.yellow:p.borderLight);
        b.dot(u,v,13,p.bg); b.text(u,v,length);
      });
    });
    if(s.path.length===s.spans.length)b.line(x,y,145,-10,p.green,4);
  },
});

export const format = workshop({
  id: 'formato',
  create(r,d){
    const small=r.int(2,3), large=r.int(4,5+d);
    return {gap:1, sizes:series(2+d,i=>i%2?large:small),step:0};
  },
  keys:()=>['−',tr('mechanical.pass'),'+'], shortcuts:{ArrowLeft:0,ArrowRight:2,Enter:1},
  press(s,i){
    if(i!==1){s.gap=Math.max(1,Math.min(8,s.gap+i-1));return;}
    if(s.gap!==s.sizes[s.step])return 'miss';
    if(++s.step===s.sizes.length)return 'win';
  },
  status:s=>tr('mechanical.gap')+s.gap+'    ·    '+tr('mechanical.pack')+(s.sizes[s.step]??'OK'),
  draw(b,s) {
    b.rect(0,-16,274,108,p.panel);
    for(let x=-126;x<135;x+=18)b.rect(x,-16,2,108,p.border);
    const gap=9*s.gap;
    for(const side of [-1,1]){
      b.rect(side*(gap+140)/2,-36,140-gap,14,p.blue);
      b.rect(side*(gap+3),-39,6,55,p.muted);
    }
    const w=(s.sizes[s.step]??0)*18;
    b.rect(0,14,w,34,p.yellowDark); b.rect(0,11,w,32,p.yellow);
    b.rect(0,11,9,32,p.orange);
    b.text(0,-50,s.step+'/'+s.sizes.length);
  },
});

export const rotor = workshop({
  id: 'desbalance',
  create(r,d){
    const x=r.int(1,d+1)*r.pick([-1,1]), y=r.int(1,d+1)*r.pick([-1,1]);
    return {x,y,start:[x,y],left:Math.abs(x)+Math.abs(y)};
  },
  keys:()=>['<',tr('mechanical.up'),tr('mechanical.down'),'>','R'],
  shortcuts:{ArrowLeft:0,ArrowUp:1,ArrowDown:2,ArrowRight:3,r:4,R:4},
  press(s,i){
    if(i===4){[s.x,s.y]=s.start;s.left=Math.abs(s.x)+Math.abs(s.y);return;}
    const x=s.x+[-1,0,0,1][i], y=s.y+[0,-1,1,0][i];
    if(Math.abs(x)+Math.abs(y)>=s.left)return 'miss';
    s.x=x;s.y=y;
    if(!--s.left)return 'win';
  },
  status:s=>tr('mechanical.weights')+s.left,
  draw(b,s){
    b.dot(0,-13,60,p.border); b.dot(0,-13,55,p.panel);
    for(let j=-4;j<=4;j++){
      b.line(j*10,-53,j*10,27,j?p.border:p.green,j?1:2);
      b.line(-40,j*10-13,40,j*10-13,j?p.border:p.green,j?1:2);
    }
    b.dot(s.x*10,s.y*10-13,6,p.yellow);
    b.text(-105,-13,'X  '+s.x); b.text(105,-13,'Y  '+(-s.y));
  },
});

export const jam = workshop({
  id: 'trabado',
  create(r,d){return {stack:r.shuffle(series(d+2,i=>i)),n:d+2};},
  keys:s=>series(s.n,i=>letters[i]),
  press(s,i){
    if(i!==s.stack.at(-1))return 'miss';
    s.stack.pop();
    if(!s.stack.length)return 'win';
  },
  status:s=>tr('mechanical.parts')+s.stack.length,
  draw(b,s) {
    // Todas las barras cruzan por el eje y se distinguen por su extremo izquierdo.
    s.stack.forEach(i=>{
      const y=(i-(s.n-1)/2)*24-12;
      b.line(-108,y,108,-24-y,p.bgDeep,21);
      b.line(-108,y,108,-24-y,[p.blue,p.orange,p.green,p.purple,p.red][i],14);
      b.dot(108,-24-y,4,p.text);
      b.text(-131,y,letters[i]);
    });
  },
});

export const cam = workshop({
  id: 'leva',
  create(r,d){return {target:series(d+3,()=>r.int(1,4)), heights:series(d+3,()=>0),pos:0};},
  keys:()=>['<','−','+','>','OK'],shortcuts:{ArrowLeft:0,ArrowDown:1,ArrowUp:2,ArrowRight:3,Enter:4},
  press(s,i){
    if(i===4)return result(s.target.every((v,j)=>v===s.heights[j]));
    if(i===0 || i===3)s.pos=cycle(s.pos+(i===0?-1:1),s.heights.length);
    else s.heights[s.pos]=Math.max(0,Math.min(4,s.heights[s.pos]+(i===1?-1:1)));
  },
  status:s=>tr('mechanical.segment')+(s.pos+1)+'    ·    '+s.heights[s.pos]+' / '+s.target[s.pos],
  draw(b,s){
    const width=280/s.target.length;
    s.target.forEach((v,i)=>{
      const x=(i-(s.target.length-1)/2)*width, h=s.heights[i]*19;
      b.rect(x,-17,width-3,90,i===s.pos?p.border:p.panel);
      b.rect(x,28-h/2,width-7,h,p.blue);
      b.rect(x,28-v*19,width,4,p.yellow);
      b.text(x,39,v,i===s.pos?p.yellow:p.text);
    });
  },
});
