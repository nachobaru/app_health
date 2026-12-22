// Récords, evolución y sugerencias por ejercicio. Funciones puras sobre training.sessions.
// Un ejercicio de tiempo lleva t:1 y sus segundos van en el campo reps; nunca se mezclan con repeticiones.
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isNaN(n)?0:n};
const nf=n=>n.toLocaleString('es-ES',{maximumFractionDigits:2});
const day=864e5;
export const secTxt=s=>s<60?nf(s)+' s':Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0')+' min';

// Todas las veces que se ha hecho un ejercicio, de la más antigua a la más reciente.
export function history(sessions,x,t){
 const out=[];
 for(const s of sessions){
  const sets=(s.ex||[]).filter(e=>e.x===x&&!!e.t===!!t).flatMap(e=>e.sets||[]).map(q=>({kg:num(q.kg),reps:num(q.reps)})).filter(q=>q.reps>0);
  if(sets.length)out.push({id:s.id,date:s.date,at:+s.start||+new Date(s.date+'T12:00'),sets});
 }
 return out.sort((a,b)=>a.at-b.at);
}
// Lista de ejercicios hechos alguna vez; el modo (tiempo o repeticiones) es el de la última.
export function exercises(sessions){
 const m=new Map();
 for(const s of [...sessions].sort((a,b)=>(a.start||0)-(b.start||0)))for(const e of s.ex||[])if((e.sets||[]).some(q=>num(q.reps)>0)){
  const o=m.get(e.x)||{x:e.x,n:0};if(!!o.t!==!!e.t)o.n=0;o.name=e.n||o.name;o.t=e.t?1:0;o.date=s.date;o.at=+s.start||0;o.n++;m.set(e.x,o)}
 return [...m.values()].sort((a,b)=>b.at-a.at);
}

const max=(a,f)=>Math.max(...a.map(f)),sum=(a,f)=>a.reduce((r,q)=>r+f(q),0);
// 1RM estimado con la fórmula de Epley. Por encima de 12 repeticiones deja de ser fiable y no se calcula.
export const oneRm=q=>q.kg>0&&q.reps<=12?(q.reps===1?q.kg:q.kg*(1+q.reps/30)):0;
const kg1=n=>nf(Math.round(n*10)/10)+' kg',whole=n=>nf(Math.round(n));
const M={
 kg:{k:'kg',l:'Peso',rec:'Peso máximo',f:S=>max(S,q=>q.kg),txt:n=>nf(n)+' kg'},
 rm:{k:'rm',l:'1RM',rec:'1RM estimado',f:S=>max(S,oneRm),txt:kg1},
 vol:{k:'vol',l:'Volumen',rec:'Volumen en un día',f:S=>sum(S,q=>q.kg*q.reps),txt:n=>whole(n)+' kg'},
 reps:{k:'reps',l:'Reps',rec:'Más reps en una serie',f:S=>max(S,q=>q.reps),txt:n=>nf(n)+' reps'},
 rtot:{k:'rtot',l:'Total',rec:'Más reps en un día',f:S=>sum(S,q=>q.reps),txt:n=>nf(n)+' reps'},
 sec:{k:'sec',l:'Tiempo',rec:'Serie más larga',f:S=>max(S,q=>q.reps),txt:secTxt},
 stot:{k:'stot',l:'Total',rec:'Más tiempo en un día',f:S=>sum(S,q=>q.reps),txt:secTxt}
};
export function metrics(H,t){
 if(t)return [M.sec,M.stot];
 const S=H.flatMap(h=>h.sets);
 if(!S.some(q=>q.kg>0))return [M.reps,M.rtot];
 return [M.kg,...(S.some(q=>oneRm(q))?[M.rm]:[]),M.vol,...(S.some(q=>!q.kg)?[M.reps]:[])];
}
export const series=(H,m)=>H.map(h=>({id:h.id,date:h.date,at:h.at,v:m.f(h.sets)})).filter(p=>p.v>0);
// La primera vez que se alcanzó el máximo.
export const best=pts=>pts.reduce((b,p)=>!b||p.v>b.v+1e-9?p:b,null);

// Récords que batió una sesión frente a todas las anteriores (la primera vez no cuenta).
export function beaten(sessions,ss,x,t){
 const H=history(sessions,x,t),i=H.findIndex(h=>h.id===ss.id);if(i<1)return [];
 const prev=H.slice(0,i);
 return metrics(H.slice(0,i+1),t).map(m=>({m,v:m.f(H[i].sets),was:best(series(prev,m))?.v})).filter(r=>r.was&&r.v>r.was+1e-9);
}
// ¿La serie recién hecha supera lo mejor de antes, contando las series previas de hoy?
export function setRecord(H,doneBefore,q,t){
 if(!H.length)return null;
 const all=[...H.flatMap(h=>h.sets),...doneBefore].map(s=>({kg:num(s.kg),reps:num(s.reps)}));
 const s={kg:num(q.kg),reps:num(q.reps)},hadKg=all.some(a=>a.kg>0);
 if(t)return s.reps>max(all,a=>a.reps)?M.sec.txt(s.reps):null;
 if(s.kg>0)return hadKg&&s.kg>max(all,a=>a.kg)?M.kg.txt(s.kg):null;
 return !hadKg&&s.reps>max(all,a=>a.reps)?M.reps.txt(s.reps):null;
}

export function setsText(sets,t){
 if(!sets.length)return '';
 const one=q=>t?secTxt(q.reps):nf(q.reps),kg=q=>q.kg?nf(q.kg)+' kg':'';
 if(sets.every(q=>q.kg===sets[0].kg)){
  const same=sets.every(q=>q.reps===sets[0].reps);
  return (same?`${sets.length}×${one(sets[0])}`:sets.map(one).join(', '))+(!t&&!sets[0].kg?' reps':'')+(sets[0].kg?' · '+kg(sets[0]):'');
 }
 return sets.map(q=>(q.kg?nf(q.kg)+'×':'')+one(q)).join(', ')+(t?'':' kg');
}

// Cuánto subir: poco en cargas ligeras y más en pierna pesada con barra o máquina.
function kgStep(W,info){
 if(W<10)return 1;if(W<20)return 2;
 return info?.c===9&&W>=40&&!info.e?.includes(3)?5:2.5;
}
// Sugerencia para hoy según la última sesión. goal: {sets,reps} de la rutina, si lo hay.
// Devuelve {dir:'up'|'hold',sets:[{kg,reps}],why} para n series.
export function suggest(H,{t,goal,info,n,now=Date.now()}){
 const last=H.at(-1);if(!last)return null;
 const L=last.sets,W=max(L,q=>q.kg),top=L.filter(q=>q.kg===W),u=t?'segundos':'reps';
 const T=goal?.reps>=(t?5:1)?+goal.reps:top[0].reps,plan=+goal?.sets||L.length;
 const make=f=>Array.from({length:n},(_,j)=>f(L[j]||L.at(-1)));
 const away=Math.floor((now-last.at)/day);
 if(away>=21)return{dir:'hold',sets:make(q=>({...q})),why:`Llevas ${away} días sin hacerlo. Repite lo último antes de subir.`};
 if(L.length<plan)return{dir:'hold',sets:make(q=>({...q})),why:`La última vez hiciste ${L.length} de ${plan} series. Complétalas todas antes de subir.`};
 const met=top.every(q=>q.reps>=T);
 if(!met){const inc=t?5:1;
  return{dir:'hold',sets:make(q=>q.kg===W&&q.reps<T?{kg:q.kg,reps:Math.min(T,q.reps+inc)}:{...q}),
   why:`Aún no llegas a ${t?secTxt(T):T+' reps'} en todas${W?' con '+nf(W)+' kg':''}. Suma ${t?'unos segundos':'una rep'} donde te quedaste corto.`}}
 if(!t&&W){const k=W+kgStep(W,info);
  return{dir:'up',sets:make(q=>q.kg===W?{kg:k,reps:T}:{...q}),why:`Completaste ${T} ${T===1?'rep':'reps'} con ${nf(W)} kg. Toca subir ${nf(k-W)} kg.`}}
 const inc=t?(top[0].reps>=60?10:5):1;
 return{dir:'up',sets:make(q=>({kg:q.kg,reps:q.reps+inc})),why:`Cumpliste todas las series. Sube ${inc} ${t?u:'rep'} en cada una.`};
}
