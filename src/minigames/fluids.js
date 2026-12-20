import { workshop, series, result, letters, cycle } from './workshop.js';
import { palette as p } from '../ui/theme.js';
import { message as tr } from '../data/messages.js';

export const pistons = workshop({
  id: 'pistones',
  create(r,d){
    const sequence=series(3+d,()=>r.int(0,1));
    sequence[1]=1-sequence[0];
    return {sequence,step:0,out:false};
  },
  keys:()=>['A+','A−','B+','B−'],
  press(s,i){
    if(i!==s.sequence[s.step]*2+Number(s.out))return 'miss';
    s.out=!s.out;
    if(!s.out && ++s.step===s.sequence.length)return 'win';
  },
  status:s=>s.out?tr('fluids.retract'):tr('fluids.clear'),
  draw(b,s){
    b.cells(s.sequence.map(v=>letters[v]),-54,s.step);
    b.rect(0,0,38,62,p.panelLight);
    for(let i=0;i<2;i++){
      const k=i?1:-1, end=s.out && s.sequence[s.step]===i?5:66;
      b.rect(110*k,0,72,40,i?p.orange:p.blue);
      b.rect((end+80)*k/2,0,80-end,10,p.muted);
      b.rect(end*k,0,8,34,p.text);
      b.text(110*k,0,letters[i],p.bg);
    }
  },
});

export const tank = workshop({
  id: 'tanque',
  create(r,d){
    const volume = r.pick([2, 6]);
    const flow = series(4 + 2 * d, () => r.int(1, 5));
    // El primer paso exige cuidar el límite más próximo.
    flow[0] = volume === 2 ? r.int(1, 3) : r.int(3, 5);
    return {volume, flow, step:0};
  },
  keys:()=>['−1','−3','−5'],
  press(s,i){
    const volume=s.volume+s.flow[s.step]-1-2*i;
    if(volume<2 || volume>6)return 'miss';
    s.volume=volume;
    if(++s.step===s.flow.length)return 'win';
  },
  status:s=>tr('fluids.level')+s.volume+'    +    '+tr('fluids.inflow')+(s.flow[s.step]??0),
  draw(b,s){
    b.rect(-98,-12,80,120,p.border);
    b.rect(-98,-12,72,114,p.bgDeep);
    b.rect(-98,45-s.volume*7,72,s.volume*14,p.blue);
    for(const v of [2,6]){
      b.line(-142,45-14*v,-54,45-14*v,p.yellow);
      b.text(-45,45-14*v,v);
    }
    b.text(62,-44,tr('fluids.inflows'),p.muted);
    for(let i=0;i<2;i++)b.cells(s.flow.slice(5*i,5*i+5).map(v=>'+'+v),-10+32*i,s.step-i*5,183,58);
  },
});

export const filter = workshop({
  id: 'filtro',
  create(r,d){
    const bad=r.int(0,d+1), values=[r.int(80,98)];
    for(let i=0;i<d+2;i++)values.push(values[i]-(i===bad?r.int(10,14):r.int(1,3+d*2)));
    return {values};
  },
  keys:s=>series(s.values.length-1,i=>letters[i]),
  press(s,i){
    const drops=s.values.slice(1).map((v,j)=>s.values[j]-v);
    return result(drops[i]===Math.max(...drops));
  },
  status:()=>tr('fluids.pressure'),
  draw(b,s){
    const dx=260/(s.values.length-1);
    b.line(-135,0,135,0,p.borderLight,8);
    s.values.forEach((v,i)=>{
      const x=-130+dx*i;
      b.line(x,0,x,-40,p.borderLight,3);
      b.dot(x,-45,19,p.border); b.dot(x,-45,16,p.panel);
      b.text(x,-45,v);
      if(i<s.values.length-1){
        b.rect(x+dx/2,0,24,32,p.blue);
        for(let j=-1;j<=1;j++) b.line(x+dx/2-10,j*8+4,x+dx/2+10,j*8-4,p.bg,2);
        b.text(x+dx/2,32,letters[i],p.yellow);
      }
    });
  },
});

export const mixer = workshop({
  id: 'mezclador',
  create(r,d){
    const ratio=r.pick([[1,2],[2,1],[3,1],[1,3],[2,3]]);
    return {a:0,b:0,ratio,total:(ratio[0]+ratio[1])*r.int(2,d+2)};
  },
  keys:()=>['A−','A+','B−','B+','OK'],
  press(s,i) {
    if(i===4)return result(s.a+s.b===s.total && s.a*s.ratio[1]===s.b*s.ratio[0]);
    const key=i<2?'a':'b';
    if(i%2 && s.a+s.b>=s.total)return 'miss';
    s[key]=Math.max(0,s[key]+(i%2?1:-1));
  },
  status:s=>'A/B   '+s.ratio.join(' : ')+'     ·     '+(s.a+s.b)+' / '+s.total+' L',
  draw(b,s){
    const a=104*s.a/s.total, c=104*s.b/s.total;
    b.rect(0,-12,90,114,p.border);
    b.rect(0,-12,82,104,p.bgDeep);
    b.rect(0,40-a/2,82,a,p.blue); b.rect(0,40-a-c/2,82,c,p.orange);
    b.text(-102,-14,'A   '+s.a+' L',p.blue);
    b.text(102,-14,'B   '+s.b+' L',p.orange);
    for(let i=0;i<11;i++) b.line(-40,40-i*10.4,-31,40-i*10.4,p.text,1);
  },
});

// La burbuja rueda hasta un tope. La salida se elige entre posiciones
// alcanzables a una distancia mínima conocida, sin rutas imposibles.
function slide(rows, pos, i) {
  const step=[-1,-rows[0].length,rows[0].length,1][i];
  const map=rows.join('');
  while(map[pos+step]==='.')pos+=step;
  return pos;
}
export const bubble = workshop({
  id: 'burbuja',
  create(r,d){
    let rows=['#########','#....#..#','#.#.....#','#...#.#.#','#..#....#','#....#..#','#########'];
    if(r.chance(0.5))rows.reverse();
    if(r.chance(0.5))rows=rows.map(line=>[...line].reverse().join(''));
    const pos=r.pick([10,16,46,52]);
    const distances=new Map([[pos,0]]);
    for(const [at,n] of distances){
      for(let i=0;i<4;i++){
        if(i===4){s.pos=s.start;return;}
    const next=slide(rows,at,i);
        if(!distances.has(next))distances.set(next,n+1);
      }
    }
    const length=Math.min(2+d,Math.max(...distances.values()));
    return {rows,pos,start:pos,exit:r.pick([...distances.keys()].filter(k=>distances.get(k)===length))};
  },
  keys:()=>['<',tr('fluids.up'),tr('fluids.down'),'>','R'],
  shortcuts:{ArrowLeft:0,ArrowUp:1,ArrowDown:2,ArrowRight:3,r:4,R:4},
  press(s,i){
    if(i===4){s.pos=s.start;return;}
    const next=slide(s.rows,s.pos,i);
    if(next===s.pos)return 'miss';
    s.pos=next;
    if(next===s.exit)return 'win';
  },
  status:()=>tr('fluids.exit'),
  draw(b,s){
    const x=i=>((i%9)-4)*30, y=i=>(Math.floor(i/9)-3)*17-13;
    [...s.rows.join('')].forEach((v,i)=>b.rect(x(i),y(i),29,16,v==='#'?p.border:p.panel));
    b.rect(x(s.exit),y(s.exit),16,16,p.yellow);
    b.dot(x(s.pos),y(s.pos),8,p.blue); b.dot(x(s.pos)-2,y(s.pos)-2,3,p.text);
  },
});

export const bypass = workshop({
  id: 'derivacion',
  create(r,d){
    const n=d>1?3:2, blocked=series(n,()=>r.int(0,1));
    const path=blocked.map(v=>r.chance(0.4)?1-v:v);
    const obstruction=r.int(0,n-1); path[obstruction]=blocked[obstruction];
    return {blocked,path};
  },
  keys:s=>[...s.path.map((_,i)=>letters[i]),'OK'],
  press(s,i){
    if(i===s.path.length)return result(s.path.every((v,j)=>v!==s.blocked[j]));
    s.path[i]^=1;
  },
  status:()=>tr('fluids.outlets'),
  draw(b,s){
    const dx=252/s.path.length;
    b.line(-144,-11,-126,-11,p.blue,6);
    s.path.forEach((v,i)=>{
      const x=-126+i*dx;
      b.text(x+dx/2,-12,letters[i]);
      for(let j=0;j<2;j++){
        const y=j?22:-46, ink=v===j?p.blue:p.border;
        b.line(x,-11,x+12,y,ink,4);
        b.line(x+12,y,x+dx-12,y,ink,4);
        b.line(x+dx-12,y,x+dx,-11,ink,4);
        if(j===s.blocked[i]){ b.rect(x+dx/2,y,22,22,p.redDark); b.text(x+dx/2,y,'X'); }
        if(v===j)b.dot(x+13,y,5,p.yellow);
      }
    });
    for(const y of [-40,18]){
      b.line(126,-11,144,y,p.green,4);
      b.dot(144,y,6,p.green);
    }
  },
});
