// Soluciones de referencia desde el tablero, sin consultar el veredicto del juego.
// -1 avanza un intervalo del osciloscopio. El resto son índices de botones.
const repeat = (n,i) => Array(n).fill(i);
const adjust = (delta,down,up) => repeat(Math.abs(delta),delta<0?down:up);
function distribute(queue, target, totals=[0,0,0], n=0){
  if(n===queue.length)return [];
  for(let i=0;i<3;i++){
    if(totals[i]+queue[n]>target || totals.indexOf(totals[i])!==i)continue;
    const next=totals.slice();
    next[i]+=queue[n];
    const rest=distribute(queue,target,next,n+1);
    if(rest)return [i,...rest];
  }
}
function route(s){
  const cells=s.rows.join(''), paths=new Map([[s.pos,[]]]);
  for(const [pos,path] of paths){
    if(pos===s.exit)return path;
    [-1,-9,9,1].forEach((dx,i)=>{
      let at=pos;
      while(cells[at+dx]==='.')at+=dx;
      if(!paths.has(at))paths.set(at,[...path,i]);
    });
  }
}
export function solution(id,s){
  switch(id){
    case 'cargas':return distribute(s.queue,s.goal);
    case 'bobinado':return [...s.order];
    case 'corte':return [...repeat(s.offset+2,-1),0,s.channel+1];
    case 'plano':return [0,s.changed+1];
    case 'caliente':{
      const n=s.readings.findIndex(([a,b,c])=>c>b&&b>a);
      return [...repeat(n,2),1];
    }
    case 'reserva':{
      let best=-1, choice;
      for(let mask=0;mask<2**s.costs.length;mask++){
        const ids=s.costs.map((_,i)=>i).filter(i=>mask>>i&1);
        const cost=ids.reduce((v,i)=>v+s.costs[i],0), value=ids.reduce((v,i)=>v+s.points[i],0);
        if(cost<=s.cap && value>best){choice=ids;best=value;}
      }
      return [...choice,s.costs.length];
    }
    case 'rodamiento':return [s.waves.findIndex(row=>new Set(row).size>1)];
    case 'correa':{
      for(let mask=0;mask<2**s.spans.length;mask++){
        const path=s.spans.map((_,i)=>mask>>i&1);
        if(path.reduce((v,i,k)=>v+s.spans[k][i],0)===s.goal)return path;
      }
      break;
    }
    case 'formato':return s.sizes.flatMap((v,i)=>[...adjust(v-(s.sizes[i-1]??s.gap),0,2),1]);
    case 'desbalance':return [...adjust(-s.x,0,3),...adjust(-s.y,1,2)];
    case 'trabado':return [...s.stack].reverse();
    case 'leva':return [...s.target.flatMap((n,i)=>[...repeat(n,2),...(i===s.target.length-1?[]:[3])]),4];
    case 'pistones':return s.sequence.flatMap(i=>[i*2,i*2+1]);
    case 'tanque':{
      let volume=s.volume;
      return s.flow.map(flow=>{
        const i=[1,3,5].findIndex(out=>Math.abs(volume+flow-out-4)<=2);
        volume+=flow-(2*i+1);
        return i;
      });
    }
    case 'filtro':{
      const diffs=s.values.slice(1).map((v,j)=>s.values[j]-v);
      return [diffs.indexOf(Math.max(...diffs))];
    }
    case 'mezclador':{
      const a=s.total*s.ratio[0]/(s.ratio[0]+s.ratio[1]);
      return [...repeat(a,1),...repeat(s.total-a,3),4];
    }
    case 'burbuja':return route(s);
    case 'derivacion':return [...s.path.flatMap((v,i)=>v===s.blocked[i]?[i]:[]),s.path.length];
    case 'rechazo':return Array.from({length:s.packs.length+s.lag},(_,i)=>[
      ...(s.packs[i]?[0]:[]),...(s.packs[i-s.lag]?[2]:[]),1]).flat();
    case 'vision':{
      for(const [i,region] of s.regions.entries()){
        for(let cut=1;cut<10;cut++)if(region.good.every(v=>v>cut)&&region.bad.every(v=>v<cut))
          return [...repeat(i,0),...adjust(cut-s.threshold,1,2),3];
      }
      break;
    }
    case 'bus':{
      const path=[s.edges.find(([a])=>!s.edges.some(([,b])=>a===b))[0]];
      for(let i=1;i<s.n;i++)path.push(s.edges.find(([a])=>a===path.at(-1))[1]);
      return path;
    }
    case 'receta':return [...s.now.flatMap((v,i)=>repeat((v-s.delta[i]-s.values[i]+10)%10,i)),3];
    case 'rebote':return [s.options.indexOf(Math.min(...s.options.filter(v=>s.spikes.every(n=>n<v)&&v<=s.pulse)))];
    case 'cuello':return [...s.need.flatMap((n,i)=>repeat(n,i)),4];
  }
  throw Error('Sin solución para '+id);
}

export function wrongMoves(id,s,plan) {
  switch(id) {
    case 'cargas':return [...repeat(s.queue.length,0),...repeat(s.queue.length,3)];
    case 'bobinado':case 'rodamiento':case 'trabado':case 'filtro':case 'bus':case 'rebote':
      return [plan[0]===0?1:0];
    case 'corte':case 'plano':case 'pistones':return [1];
    case 'caliente':return plan.length>1?[1]:[2,1,0];
    case 'reserva':return [s.costs.length];
    case 'correa':{
      const path=plan.slice();
      path[path.length-1]^=1;
      return path.concat(repeat(path.length,2));
    }
    case 'formato':return [1];
    case 'desbalance':return [s.x<0?0:3];
    case 'leva':case 'mezclador':case 'cuello':return [4];
    case 'tanque':return [s.volume===2?2:0];
    case 'burbuja':return [s.pos%9===1?0:3];
    case 'derivacion':return [s.path.length];
    case 'rechazo':return [2];
    case 'vision':case 'receta':return [3];
  }
}
