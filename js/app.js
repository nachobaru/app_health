import {TIMED} from './timed.js';
import * as store from './store.js';
import * as native from './native.js';
import {pressScene,pressTap,sceneBtn,sceneTap,cubTrack,cubTimer,cubDone,cubParty} from './cub.js';
import {showTour,tourSeen,tourOpen} from './tour.js';
import {MUSCLES,works,levels,bodyMap,muscleAt} from './body.js';
import * as prog from './progress.js';
import {guidePlan} from './guide.js';

// ---------- utilidades ----------
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>ymd(new Date());
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d)};
const diffDays=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const fmt=(n,d=1)=>n==null||isNaN(n)?'–':n.toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
const sgn=(n,d=1)=>n==null||isNaN(n)?'–':(n>0?'+':n<0?'−':'±')+fmt(Math.abs(n),d);
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const MESC=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const cap=s=>s[0].toUpperCase()+s.slice(1);
const uid=()=>Math.random().toString(36).slice(2,9);
// Con undo, el aviso dura más y lleva un botón para deshacer.
const toast=(m,undo)=>{const t=$('#toast');t.textContent=m;toast.undo=undo||null;t.classList.toggle('act',!!undo);
 if(undo){const b=document.createElement('button');b.id='undo';b.textContent='Deshacer';t.append(b)}
 t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>{t.classList.remove('show');toast.undo=null},undo?7000:2200)};

const ICONS={
 check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 agua:'<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>',
 libro:'<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 5v16M8 7h7"/>',
 correr:'<circle cx="14" cy="4.5" r="2"/><path d="M8 21l3-6 3 2v5M6 12l3-4 4 1 3 3 3 1"/>',
 luna:'<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
 hoja:'<path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15zM5 19l7-7"/>',
 pesa:'<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
 medita:'<circle cx="12" cy="5" r="2"/><path d="M12 8v5M7 12l5 1 5-1M5 19c2-3 4-4 7-4s5 1 7 4"/>',
 bici:'<circle cx="6" cy="16.5" r="3.5"/><circle cx="18" cy="16.5" r="3.5"/><path d="M6 16.5l3.5-7H15l3 7M9.5 9.5l3 7L15 9.5M8 7h3M15 9.5L14 6h2.5"/>',
 nosugar:'<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>'
};
const ico=(k,sw=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]||ICONS.check}</svg>`;
const FLAME='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"/></svg>';
const COLORS=['#ff5a1f','#f2a93b','#c8f53c','#35e0c2','#ff4d6d','#9b8cff','#d9825f','#7fae96','#f0a385','#8fb3d9'];

// ---------- estado y persistencia ----------
const DEF={
 weight:{entries:{},goal:null,height:null},
 habits:{habits:[],reminder:'21:00'},
 training:{presets:[
  {id:'abs',name:'Abs',prep:10,work:20,rest:10,rounds:8,sets:2,setRest:60},
  {id:'fuerza',name:'Fuerza',prep:10,work:40,rest:20,rounds:6,sets:3,setRest:90}],
  routines:[],custom:[],sessions:[],live:null,log:[]},
 nutrition:{prof:{sex:'h',age:null,act:1.55,aim:'keep'},custom:null,foods:[],days:{}}
};
const S={};
for(const k in DEF)S[k]=store.load(k,DEF[k]);
const save=k=>{store.save(k,S[k]);if(k==='habits'){checkBadges();scheduleNotif()}};
const syncLine=()=>store.getStatus();
function renderSync(){document.querySelectorAll('.sync').forEach(el=>el.textContent=syncLine())}
let localMode=(()=>{try{return localStorage.getItem('salud.localMode')==='1'}catch(e){return false}})();
const BRAND='<img class="brand" src="icons/logo.png" alt="" width="30" height="30">';
const GEAR='<button class="gear" id="gear" aria-label="Cuenta y ajustes"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg></button>';

// ---------- peso ----------
let range=30;
function wSeries(){return Object.entries(S.weight.entries).map(([d,v])=>({d,v:+v})).sort((a,b)=>a.d<b.d?-1:1)}
function avgBetween(arr,from,to){const a=arr.filter(p=>p.d>=from&&p.d<=to);return a.length?a.reduce((s,p)=>s+p.v,0)/a.length:null}
function wStats(arr){
 if(!arr.length)return null;
 const t=today(),last=arr[arr.length-1],first=arr[0];
 const vals=arr.map(p=>p.v);
 const a7=avgBetween(arr,addDays(t,-6),t),p7=avgBetween(arr,addDays(t,-13),addDays(t,-7));
 const rec=arr.filter(p=>p.d>=addDays(t,-29));
 let slope=null;
 if(rec.length>=3){const xs=rec.map(p=>diffDays(rec[0].d,p.d)),mx=xs.reduce((a,b)=>a+b)/xs.length,my=rec.reduce((a,p)=>a+p.v,0)/rec.length;let n=0,dd=0;xs.forEach((x,i)=>{n+=(x-mx)*(rec[i].v-my);dd+=(x-mx)**2});slope=dd?n/dd*7:null}
 let streak=0;for(let d=t;S.weight.entries[d]!=null;d=addDays(d,-1))streak++;
 const h=S.weight.height?S.weight.height/100:null;
 return{last,first,min:Math.min(...vals),max:Math.max(...vals),minD:arr[vals.indexOf(Math.min(...vals))].d,maxD:arr[vals.indexOf(Math.max(...vals))].d,a7,p7,week:a7!=null&&p7!=null?a7-p7:null,total:last.v-first.v,slope,streak,bmi:h?last.v/(h*h):null,count:arr.length};
}
function bmiLabel(b){return b<18.5?'bajo peso':b<25?'normal':b<30?'sobrepeso':'obesidad'}
// Si la media de la semana va hacia el objetivo (o ya está ahí), chocan las zarpas.
function pesoScene(st,g){
 const left=g&&st?st.last.v-g:null,ok=left!=null&&(Math.abs(left)<.3||(st.week&&Math.sign(st.week)===-Math.sign(left)));
 return ok?sceneBtn('choca','Vas hacia tu objetivo: los osos chocan las zarpas'):sceneBtn('bascula','El osezno se pesa y el oso mira la báscula');
}
function viewPeso(){
 const arr=wSeries(),st=wStats(arr),t=today(),g=S.weight.goal;
 const todayV=S.weight.entries[t];
 let goalHtml='';
 if(g&&st){const start=st.first.v,done=start===g?100:Math.max(0,Math.min(100,(start-st.last.v)/(start-g)*100));const left=st.last.v-g;
  goalHtml=`<div class="card"><h2>Objetivo <span class="sub">${fmt(g)} kg</span></h2><div class="prog"><i style="width:${done.toFixed(0)}%"></i></div><div class="hstack"><b>${done.toFixed(0)}%</b><span class="mute grow">del camino desde ${fmt(start)} kg</span><span class="mute">${Math.abs(left)<.05?'¡Conseguido!':'Faltan '+fmt(Math.abs(left))+' kg'}</span></div>${st.slope&&Math.sign(st.slope)===Math.sign(g-st.last.v)&&Math.abs(left)>=.05?`<p class="mute" style="margin:8px 0 0;font-size:14px">A tu ritmo actual (${sgn(st.slope,2)} kg/sem) llegarías hacia el ${(()=>{const d=parse(t);d.setDate(d.getDate()+Math.round(Math.abs(left/st.slope)*7));return d.getDate()+' '+MESC[d.getMonth()]+' '+d.getFullYear()})()}.</p>`:''}</div>`}
 return `<header class="hero"><div class="wrap">${GEAR}<div class="row withgear"><div><h1 class="vh">Peso</h1><p class="sync">${syncLine()}</p></div>
  <div style="text-align:right"><div class="big">${st?fmt(st.last.v):'–'}<small>kg</small></div><p style="margin:2px 0 0">${st?(st.week!=null?sgn(st.week)+' kg esta semana':'último registro'):'Sin registros aún'}</p></div></div>${pesoScene(st,g)}</div></header>
 <main class="wrap lift">
  <div class="card"><h2>${todayV!=null?'Hoy ya has registrado':'Registrar peso de hoy'}</h2>
   <form id="wform" class="wform"><input id="wkg" type="number" inputmode="decimal" step="0.1" min="20" max="350" placeholder="kg" value="${todayV??(st?st.last.v:'')}" required>
   <input id="wdate" type="date" value="${t}" max="${t}" aria-label="Fecha">
   <button class="btn" type="submit">${todayV!=null?'Actualizar':'Guardar'}</button></form></div>
  ${arr.length?`<div class="card"><div class="hstack" style="justify-content:space-between"><h2 style="margin:0">Evolución</h2><div class="seg" id="range">${[[30,'30 d'],[90,'90 d'],[365,'1 año'],[0,'Todo']].map(([v,l])=>`<button data-r="${v}" class="${range===v?'on':''}">${l}</button>`).join('')}</div></div>
   <div class="fig" id="wfig"></div>
   <div class="hstack mute" style="font-size:13px;font-weight:600;gap:16px;margin-top:4px"><span><b style="color:var(--acc)">●</b> registro diario</span><span><b style="color:var(--ink)">—</b> media 7 días</span>${g?'<span id="wgoalleg"><b style="color:var(--acc2)">- -</b> objetivo</span>':''}</div></div>
  <div class="card"><h2>Estadísticas</h2><div class="stats">
   <div class="stat"><span>Cambio semanal</span><b class="${st.week>0?'up':st.week<0?'down':''}">${sgn(st.week)} kg</b><span>media 7 d vs anterior</span></div>
   <div class="stat"><span>Tendencia</span><b class="${st.slope>0?'up':st.slope<0?'down':''}">${sgn(st.slope,2)}</b><span>kg/semana (30 d)</span></div>
   <div class="stat"><span>Cambio total</span><b class="${st.total>0?'up':st.total<0?'down':''}">${sgn(st.total)} kg</b><span>desde ${parse(st.first.d).getDate()} ${MESC[parse(st.first.d).getMonth()]}</span></div>
   <div class="stat"><span>Mínimo</span><b>${fmt(st.min)} kg</b><span>${parse(st.minD).getDate()} ${MESC[parse(st.minD).getMonth()]}</span></div>
   <div class="stat"><span>Máximo</span><b>${fmt(st.max)} kg</b><span>${parse(st.maxD).getDate()} ${MESC[parse(st.maxD).getMonth()]}</span></div>
   <div class="stat"><span>${st.bmi?'IMC':'Racha de registro'}</span><b>${st.bmi?fmt(st.bmi):st.streak+(st.streak===1?' día':' días')}</b><span>${st.bmi?bmiLabel(st.bmi):'seguidos'}</span></div>
  </div></div>${goalHtml}
  <div class="card"><h2>Últimos registros <span class="sub">${st.count} en total</span></h2><ul class="list">${arr.slice(-10).reverse().map((p,i,a)=>{const prev=arr[arr.length-2-i];const dl=prev?p.v-prev.v:null;const d=parse(p.d);return `<li><span class="grow"><b>${d.getDate()} ${MESC[d.getMonth()]}</b> <span class="mute">${['dom','lun','mar','mié','jue','vie','sáb'][d.getDay()]}</span></span><span class="${dl>0?'up':dl<0?'down':'mute'}" style="font-size:14px;font-weight:700">${dl==null?'':sgn(dl)}</span><b style="width:70px;text-align:right">${fmt(p.v)}</b><button class="x" data-del="${p.d}" aria-label="Borrar">×</button></li>`}).join('')}</ul></div>`
  :`<div class="card empty"><svg viewBox="0 0 120 80" fill="none"><path d="M6 60 30 44l20 10 26-30 20 12 14-14" stroke="var(--acc)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".35"/><circle cx="110" cy="22" r="7" fill="var(--acc)"/></svg><b style="color:var(--ink)">Tu gráfica empieza hoy</b><br>Registra tu peso cada mañana y aquí verás la curva, la tendencia y tu cambio semanal.<br><br><button class="btn ghost sm" id="demoW">Ver con datos de ejemplo</button></div>`}
  <div class="card"><h2>Ajustes</h2><div class="form">
   <label>Objetivo (kg)<input id="wgoal" type="number" step="0.1" inputmode="decimal" value="${g??''}" placeholder="p. ej. 78"></label>
   <label>Altura (cm)<input id="wh" type="number" inputmode="numeric" value="${S.weight.height??''}" placeholder="para el IMC"></label></div>
   ${arr.length?'<p style="margin:12px 0 0"><button class="btn plain sm" id="wclear">Borrar todos los registros</button></p>':''}</div>
 </main>`;
}
function drawChart(){
 const el=$('#wfig');if(!el)return;
 const all=wSeries();const t=today();
 const pts=range?all.filter(p=>p.d>=addDays(t,-range+1)):all;
 const W=el.clientWidth,H=el.clientHeight,m={l:40,r:14,t:16,b:26};
 if(!pts.length){el.innerHTML='<p class="empty">Sin registros en este periodo</p>';return}
 // Eje X ajustado a los datos: del primer al último registro del periodo, con un mínimo de una semana centrado (pocos datos quedan en medio).
 const d0=pts[0].d,dn=diffDays(d0,pts.at(-1).d),MIN=6;
 let xa,xb;if(dn<MIN){const h=(MIN-dn)/2;xa=-h;xb=dn+h}else{const pd=Math.max(.5,dn*.03);xa=-pd;xb=dn+pd}
 const xs=xb-xa;
 const g=S.weight.goal;let lo=Math.min(...pts.map(p=>p.v)),hi=Math.max(...pts.map(p=>p.v));
 // El objetivo solo se dibuja si queda cerca de los datos; si no, su línea caería fuera de la gráfica, encima de otras tarjetas.
 const showG=!!g&&g>=lo-3&&g<=hi+3,lg=$('#wgoalleg');if(lg)lg.hidden=!showG;
 if(showG){lo=Math.min(lo,g);hi=Math.max(hi,g)}
 const padv=Math.max(.5,(hi-lo)*.15);lo-=padv;hi+=padv;
 const step=[.5,1,2,5,10,20].find(s=>(hi-lo)/s<=5)||50;
 const x=d=>m.l+(diffDays(d0,d)-xa)/xs*(W-m.l-m.r),y=v=>m.t+(hi-v)/(hi-lo)*(H-m.t-m.b);
 let s='';
 for(let v=Math.ceil(lo/step)*step;v<=hi;v+=step)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${m.l-8}" y="${y(v)+4}" text-anchor="end">${fmt(v,step<1?1:0)}</text>`;
 const nT=W<420?3:5,ta=Math.ceil(xa),tb=Math.floor(xb),ticks=[...new Set(Array.from({length:nT+1},(_,i)=>Math.round(ta+(tb-ta)*i/nT)))];
 for(const k of ticks){const d=addDays(d0,k),dd=parse(d),px=x(d);s+=`<text x="${px}" y="${H-6}" text-anchor="${px<m.l+24?'start':px>W-m.r-24?'end':'middle'}">${dd.getDate()} ${MESC[dd.getMonth()]}</text>`}
 if(showG)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${y(g)}" y2="${y(g)}" stroke="var(--acc2)" stroke-width="2" stroke-dasharray="6 5"/>`;
 const line=pts.map((p,i)=>(i?'L':'M')+x(p.d).toFixed(1)+','+y(p.v).toFixed(1)).join('');
 s+=`<defs><linearGradient id="wg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--acc)" stop-opacity=".32"/><stop offset="1" stop-color="var(--acc)" stop-opacity="0"/></linearGradient></defs>`;
 if(pts.length>1)s+=`<path class="fadein" d="${line}L${x(pts.at(-1).d)},${H-m.b}L${x(pts[0].d)},${H-m.b}Z" fill="url(#wg)"/><path class="draw" pathLength="1" d="${line}" fill="none" stroke="var(--acc)" stroke-width="2" stroke-opacity=".55" stroke-linejoin="round"/>`;
 const ma=pts.map(p=>({d:p.d,v:avgBetween(all,addDays(p.d,-6),p.d)}));
 if(ma.length>1)s+=`<path d="${ma.map((p,i)=>(i?'L':'M')+x(p.d).toFixed(1)+','+y(p.v).toFixed(1)).join('')}" fill="none" class="draw" pathLength="1" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
 const r=pts.length>60?2:3.5;s+=pts.map(p=>`<circle cx="${x(p.d)}" cy="${y(p.v)}" r="${r}" fill="var(--acc)"/>`).join('');
 const L=pts.at(-1);s+=`<circle cx="${x(L.d)}" cy="${y(L.v)}" r="7" fill="var(--acc)" stroke="var(--bg)" stroke-width="3"/><text x="${Math.min(x(L.d),W-m.r)}" y="${y(L.v)-14}" text-anchor="end" style="fill:var(--ink);font-weight:800;font-size:14px;paint-order:stroke;stroke:var(--bg);stroke-width:4px">${fmt(L.v)}</text>`;
 el.innerHTML=`<svg>${s}</svg>`;
}
const chartRO=new ResizeObserver(()=>drawChart());

// ---------- hábitos ----------
let openHabit=null,calMonth=null,newColor=COLORS[0],newIcon='agua',newGoal=7;
const PHRASES=['La constancia gana a la intensidad.','No rompas la cadena.','Pequeños pasos, cada día.','Hoy cuenta. Márcalo.','Eres lo que haces a diario.','Un día más es un día ganado.'];
const XMARK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>';
const hMiss=(h,d)=>!!h.miss?.[d];
function hStreak(h){let t=today(),n=0;if(!h.done[t]){if(hMiss(h,t))return 0;t=addDays(t,-1)}for(let d=t;h.done[d];d=addDays(d,-1))n++;return n}
function hBest(h){const ds=Object.keys(h.done).filter(d=>h.done[d]).sort();let best=0,cur=0,prev=null;for(const d of ds){cur=prev&&diffDays(prev,d)===1?cur+1:1;best=Math.max(best,cur);prev=d}return best}
function hRate(h,days=30){const t=today();const start=h.created>addDays(t,-days+1)?h.created:addDays(t,-days+1);const n=diffDays(start,t)+1;let c=0;for(let i=0;i<n;i++)if(h.done[addDays(start,i)])c++;return n?c/n:0}
// Análisis de un hábito: cada día desde que se creó cuenta como cumplido o no (un día pasado sin marcar = no cumplido; hoy solo cuenta si ya está marcado).
const DOW=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'],DOWC=['L','M','X','J','V','S','D'];
const pctOf=a=>a.length?a.filter(x=>x.ok).length/a.length:null;
function hAnalysis(h){
 const t=today(),first=Object.keys(h.done).filter(k=>h.done[k]).sort()[0];
 const start=first&&first<h.created?first:h.created,end=h.done[t]||hMiss(h,t)?t:addDays(t,-1);
 const n=end<start?0:diffDays(start,end)+1,seq=[];
 for(let i=0,d=start;i<n;i++,d=addDays(d,1))seq.push({d,ok:!!h.done[d],w:(parse(d).getDay()+6)%7});
 let missRun=0,run=0;for(const x of seq){run=x.ok?0:run+1;if(run>missRun)missRun=run}
 const wr=DOW.map((_,i)=>pctOf(seq.filter(x=>x.w===i)));
 let weak=null,best=null;
 if(n>=14){const idx=wr.map((r,i)=>i);weak=idx.reduce((a,i)=>wr[i]<wr[a]?i:a,0);best=idx.reduce((a,i)=>wr[i]>wr[a]?i:a,0)}
 const W=n>=56?28:n>=28?14:n>=14?7:0,rec=W?pctOf(seq.slice(-W)):null,prev=W?pctOf(seq.slice(-2*W,-W)):null;
 const weeks=[];for(let b=0;b<8&&n-7*b>0;b++){const sl=seq.slice(Math.max(0,n-7*(b+1)),n-7*b);weeks.unshift({d:sl[0].d,r:pctOf(sl),rec:W&&b<W/7})}
 return {n,done:seq.filter(x=>x.ok).length,rate:pctOf(seq),last30:pctOf(seq.slice(-30)),missRun,wr,weak,best,flat:weak!=null&&wr[best]-wr[weak]<.1,W,rec,prev,weeks};
}
function hTip(a){
 const P=r=>Math.round(r*100)+' %';
 if(a.n<14)return 'Sigue marcando cada día. Con dos semanas de datos te diré cuál es tu punto débil y cómo reforzarlo.';
 if(!a.flat){const d=DOW[a.weak];
  if(a.weak>=5)return `Los ${d}s se te escapan (${P(a.wr[a.weak])}). El fin de semana rompe la rutina: hazlo nada más levantarte, antes de que el día se complique.`;
  if(a.weak===0)return `Los lunes te cuestan (${P(a.wr[0])}). Déjalo preparado el domingo por la noche y ponte un aviso extra para el lunes.`;
  return `El ${d} es tu punto débil (${P(a.wr[a.weak])}). Piensa qué tiene ese día (agenda, cansancio) y resérvale un momento fijo.`}
 if(a.prev!=null&&a.rec-a.prev<=-.1)return 'Has bajado respecto a las semanas anteriores. Vuelve a lo básico: si no puedes completo, haz la versión mínima para no cortar la racha.';
 if(a.missRun>=3)return 'Rendimiento parejo toda la semana. Tu reto son los baches: aplica la regla de no fallar nunca dos días seguidos.';
 return 'Eres igual de constante todos los días. Mantén el ritmo y apunta a superar tu mejor racha.';
}
function viewAnalysis(h){
 const a=hAnalysis(h),P=r=>r==null?'–':Math.round(r*100)+'%',st=hStreak(h),bst=hBest(h),dd=n=>n+(n===1?' día':' días');
 const col=h.color,soft=`color-mix(in srgb,${col} 45%,var(--card2))`;
 const resumen=`<div class="card"><h2>Resumen</h2><div class="stats">
   <div class="stat"><span>Cumplimiento</span><b>${P(a.rate)}</b><small class="mute">${a.done} de ${dd(a.n)}</small></div>
   <div class="stat"><span>Últimos 30 días</span><b>${P(a.last30)}</b></div>
   <div class="stat"><span>Racha actual</span><b class="flame">${FLAME} ${st}</b></div>
   <div class="stat"><span>Mejor racha</span><b>${dd(bst)}</b></div>
   <div class="stat"><span>Peor bache</span><b${a.missRun>=3?' style="color:var(--bad)"':''}>${dd(a.missRun)}</b><small class="mute">seguidos sin cumplir</small></div>
   <div class="stat"><span>Próxima meta</span><b>${[3,7,14,21,30,60,100,365].find(n=>n>st)||'∞'} días</b></div></div></div>`;
 if(a.n<14)return resumen+`<div class="card"><h2>Análisis</h2><p class="mute" style="margin:0;font-size:14px">Llevas ${dd(a.n)} de datos. A partir de 14 verás aquí tu punto débil, tu mejor día de la semana y tu tendencia.</p></div>`;
 const bars=a.wr.map((r,i)=>{const cls=!a.flat&&i===a.weak?'weak':!a.flat&&i===a.best?'best':'';
  return `<div class="anb ${cls}"><em>${P(r)}</em><div class="anb-t"><i style="height:${Math.max(4,(r||0)*100)}%;background:${cls==='weak'?'var(--bad)':cls==='best'?col:soft}"></i></div><span>${DOWC[i]}</span></div>`}).join('');
 const dias=`<div class="card"><h2>Por día de la semana</h2><div class="anbars">${bars}</div>
   ${a.flat?`<p class="mute" style="margin:12px 0 0;font-size:14px">Sin un día flojo claro: tu cumplimiento es parecido toda la semana.</p>`
   :`<div class="anhl"><div class="weak"><span>Punto débil</span><b>${DOW[a.weak]}</b><em>${P(a.wr[a.weak])}</em></div><div class="best"><span>Mejor día</span><b>${DOW[a.best]}</b><em>${P(a.wr[a.best])}</em></div></div>${native.isNative&&S.habits.weakOff!==true?`<p class="mute" style="margin:12px 0 0;font-size:14px">Los ${DOW[a.weak]}${a.weak<5?'':'s'} te mandaré un aviso extra a las ${aftTime()} si aún no lo has marcado.</p>`:''}`}</div>`;
 const dl=a.rec-a.prev,pts=Math.round(dl*100),tw=a.W/7,lbl=tw===1?'la última semana':`las últimas ${tw} semanas`,lbp=tw===1?'la anterior':`las ${tw} anteriores`;
 const tcls=pts>=5?'t-up':pts<=-5?'t-down':'t-flat',tword=pts>=5?'Subiendo':pts<=-5?'Bajando':'Estable';
 const tend=`<div class="card"><h2>Tendencia</h2><div class="antr ${tcls}"><div><span>Antes</span><b>${P(a.prev)}</b></div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M14 6l6 6-6 6"/></svg><div><span>Ahora</span><b>${P(a.rec)}</b></div><div class="antag">${tword}<br><small>${pts>0?'+':pts<0?'−':'±'}${Math.abs(pts)} pts</small></div></div>
   <div class="anwk">${a.weeks.map(w=>`<div><div class="anb-t"><i style="height:${Math.max(4,w.r*100)}%;background:${w.rec?col:soft}"></i></div><span>${parse(w.d).getDate()} ${MESC[parse(w.d).getMonth()]}</span></div>`).join('')}</div>
   <p class="mute" style="font-size:13px;margin:10px 0 0">Cumplimiento de ${lbl} (barras de color) frente a ${lbp}. Cada barra es una semana.</p></div>`;
 const tip=`<div class="card antip" style="--hc:${col}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/></svg><div><h2>Consejo</h2><p>${hTip(a)}</p></div></div>`;
 return resumen+dias+tend+tip;
}
// ---------- motivación: objetivo semanal, nunca dos seguidos, resumen del domingo, logros ----------
// Semana de lunes a domingo. Un día pasado sin marcar cuenta como no cumplido.
const wkOf=d=>addDays(d,-((parse(d).getDay()+6)%7));
const hGoal=h=>Math.min(7,Math.max(1,+h.goal||7));
const hWeekDone=(h,ws)=>{let c=0;for(let i=0;i<7;i++)if(h.done[addDays(ws,i)])c++;return c};
// Meta de la semana teniendo en cuenta si el hábito se creó a mitad de semana.
// h.gh → [[lunes, meta]]: al cambiar la meta, las semanas anteriores conservan la que tenían.
const goalAt=(h,ws)=>{let g=hGoal(h);if(h.gh?.length){g=h.gh[0][1];for(const[w,v]of h.gh)if(w<=ws)g=v}return g};
function setGoal(h,n,from=wkOf(today())){
 const gh=(h.gh||[[wkOf(h.created),hGoal(h)]]).filter(x=>x[0]<from);
 h.goal=n;if(gh.length)h.gh=[...gh,[from,n]];else delete h.gh;
}
const hWeekGoal=(h,ws)=>{const from=h.created>ws?h.created:ws,days=diffDays(from,addDays(ws,6))+1;return Math.max(0,Math.min(goalAt(h,ws),days))};
// Hábito de entrenar (h.train) con meta de menos de 7 días: los días sin entrenar son descanso,
// no fallos, y la racha se cuenta en semanas con la meta cumplida.
const flex=h=>!!h.train&&hGoal(h)<7;
// ¿Cuenta hoy? Un hábito flexible solo cuando ya está hecho o no queda margen para llegar a la meta.
function hDue(h){
 const t=today();if(!flex(h)||h.done[t])return true;
 const ws=wkOf(t),need=hWeekGoal(h,ws)-hWeekDone(h,ws);
 return need>0&&need===diffDays(t,addDays(ws,6))+1;
}
function hWeeks(h){const cur=wkOf(today()),out=[];for(let ws=wkOf(h.created);ws<=cur;ws=addDays(ws,7)){const d=hWeekDone(h,ws),g=hWeekGoal(h,ws);out.push({ws,d,g,ok:d>=g,cur:ws===cur})}return out}
// Racha con su unidad: días, o semanas si el hábito es flexible (la semana en curso no la rompe).
function streakOf(h){
 if(!flex(h)){const n=hStreak(h);return{n,u:n===1?'día':'días',days:n}}
 const W=hWeeks(h);if(W.length&&!W.at(-1).ok)W.pop();
 let n=0;while(n<W.length&&W[W.length-1-n].ok)n++;
 return{n,u:n===1?'semana':'semanas',days:n*7};
}
const topStreak=H=>H.map(streakOf).reduce((a,b)=>b.days>a.days?b:a,{n:0,u:'días',days:0});
// Hábitos que cuentan hoy. rest = solo hay entreno y hoy se puede descansar.
function dayState(){
 const H=S.habits.habits,t=today();let due=H.filter(hDue);const rest=H.length>0&&!due.length;if(rest)due=H;
 const done=due.filter(h=>h.done[t]).length,pend=rest?0:due.filter(h=>!h.done[t]&&!hMiss(h,t)).length;
 return{total:due.length,done,pend,rest,p:due.length?done/due.length:0,full:due.length>0&&done===due.length};
}
// "Nunca dos seguidos": ayer se escapó y hoy aún no está. Con meta de menos de 7 días
// solo avisa cuando ya no quedan días de margen para llegar a la meta de la semana.
function hAtRisk(h){
 if(flex(h))return S.habits.ndt!==false&&!h.done[today()]&&!hMiss(h,today())&&hDue(h);
 const t=today(),y=addDays(t,-1);
 if(S.habits.ndt===false||h.done[t]||hMiss(h,t)||h.done[y]||y<h.created)return false;
 if(hGoal(h)>=7)return true;
 const ws=wkOf(t),need=hWeekGoal(h,ws)-hWeekDone(h,ws),left=diffDays(t,addDays(ws,6))+1;
 return need>=left;
}
// Hora del aviso de la tarde: 3 h antes del recordatorio diario (si el diario es por la mañana, a las 18:00).
function aftTime(){const[hh,mm]=(S.habits.reminder||'21:00').split(':').map(Number);const m=hh*60+mm;const a=m<=12*60?18*60:Math.max(9*60,m-180);return pad(Math.floor(a/60))+':'+pad(a%60)}
// Punto débil de cada hábito (null si aún no hay datos o no hay un día flojo claro).
function hWeak(h){if(flex(h))return null;const a=hAnalysis(h);return a.n>=14&&!a.flat?a.weak:null}

const BADGES=[
 ['primer','Primer zarpazo','Marca un hábito por primera vez.','1'],
 ['r3','Calentando','Racha de 3 días.','3'],
 ['completo','Día completo','Todos tus hábitos en un mismo día (mínimo 2).','✓'],
 ['revancha','Revancha','Fallas un día y lo cumples al siguiente.','↺'],
 ['r7','Semana de oso','Racha de 7 días.','7'],
 ['meta','Meta semanal','Cumple el objetivo de la semana de un hábito.','◎'],
 ['perfecta','Semana perfecta','Todas tus metas semanales en una misma semana.','★'],
 ['r14','Dos semanas','Racha de 14 días.','14'],
 ['cien','Cien marcas','100 días cumplidos sumando todos tus hábitos.','100'],
 ['r30','Un mes entero','Racha de 30 días.','30'],
 ['hierro','Mes de hierro','4 semanas perfectas seguidas.','4×'],
 ['r60','Imparable','Racha de 60 días.','60'],
 ['r100','Leyenda grizzly','Racha de 100 días.','100']
];
// Semanas (lunes) desde el primer hábito hasta la actual, con si todas las metas se cumplieron.
function perfectWeeks(){
 const H=S.habits.habits;if(!H.length)return[];
 const t=today(),cur=wkOf(t),first=wkOf(H.reduce((a,h)=>h.created<a?h.created:a,t)),out=[];
 for(let ws=first;ws<=cur;ws=addDays(ws,7)){const hs=H.filter(h=>h.created<=addDays(ws,6));
  out.push({ws,ok:hs.length>0&&hs.every(h=>hWeekDone(h,ws)>=hWeekGoal(h,ws))})}
 return out;
}
function earnedBadges(){
 const H=S.habits.habits,e=new Set();if(!H.length)return e;
 const best=Math.max(0,...H.map(hBest)),marks=H.reduce((a,h)=>a+Object.values(h.done).filter(Boolean).length,0);
 if(marks)e.add('primer');if(marks>=100)e.add('cien');
 for(const[n,k]of[[3,'r3'],[7,'r7'],[14,'r14'],[30,'r30'],[60,'r60'],[100,'r100']])if(best>=n)e.add(k);
 if(H.length>=2){const days=new Set(H.flatMap(h=>Object.keys(h.done).filter(d=>h.done[d])));for(const d of days)if(H.every(h=>h.done[d]||flex(h))&&H.filter(h=>h.done[d]).length>=2){e.add('completo');break}}
 for(const h of H)if(!flex(h))for(const d of Object.keys(h.done))if(h.done[d]){const y=addDays(d,-1);if(y>=h.created&&!h.done[y]){e.add('revancha');break}}
 const W=perfectWeeks();
 if(H.some(h=>W.some(w=>hWeekDone(h,w.ws)>=hWeekGoal(h,w.ws)&&hWeekGoal(h,w.ws)>0)))e.add('meta');
 if(W.some(w=>w.ok))e.add('perfecta');
 let run=0;for(const w of W){run=w.ok?run+1:0;if(run>=4){e.add('hierro');break}}
 return e;
}
// Guarda los logros nuevos. La primera vez (o al cargar) se apuntan sin celebrarlo.
function checkBadges(silent){
 const had=S.habits.badges,B=had?{...had}:{},fresh=[];
 for(const k of earnedBadges())if(!B[k]){B[k]=today();fresh.push(k)}
 if(!fresh.length&&had)return;
 S.habits.badges=B;store.save('habits',S.habits);
 const ix=k=>BADGES.findIndex(b=>b[0]===k);fresh.sort((a,b)=>ix(b)-ix(a));
 if(!silent&&had&&fresh.length)setTimeout(()=>celebrate(fresh),350);
}
const medal=(k,on,big)=>{const b=BADGES.find(x=>x[0]===k);return `<span class="medal ${on?'on':''} ${big?'big':''}"><svg viewBox="0 0 60 60"><path d="M30 3l23.4 13.5v27L30 57 6.6 43.5v-27z" class="m-hex"/><path d="M30 10l17.3 10v20L30 50 12.7 40V20z" class="m-in"/></svg><b${b[3].length>2?' class="sm"':''}>${on?esc(b[3]):'?'}</b></span>`};
function celebrate(ks){
 $('#cele')?.remove();const k=ks[0],b=BADGES.find(x=>x[0]===k);if(!b)return;
 const el=document.createElement('div');el.id='cele';el.className='cele';
 el.innerHTML=`<div class="cele-box" role="dialog" aria-label="Logro desbloqueado"><div class="cele-art">${medal(k,true,true)}</div><p class="cele-k">Logro desbloqueado</p><h2>${esc(b[1])}</h2><p>${esc(b[2])}</p>${ks.length>1?`<p class="mute" style="font-size:13px">Y ${ks.length-1} más en Hábitos → Logros.</p>`:''}<button class="btn" id="celeok">¡Grrr!</button></div>`;
 document.body.appendChild(el);beep(990,.12,.15);setTimeout(()=>beep(1320,.18,.15),140);
}
function viewBadges(){
 const B=S.habits.badges||{},n=BADGES.filter(b=>B[b[0]]).length;
 return `<div class="card"><h2>Logros <span class="sub">${n}/${BADGES.length}</span></h2><div class="medals">${BADGES.map(([k,name])=>`<button class="mcell" data-badge="${k}">${medal(k,!!B[k])}<span>${esc(name)}</span></button>`).join('')}</div></div>`;
}
// Tarjeta de "nunca dos seguidos": los hábitos que ayer se escaparon y hoy aún no están.
function viewRisk(){
 const all=S.habits.habits.filter(hAtRisk),R=all.filter(h=>!flex(h)),F=all.find(flex);
 const go=F?`<div class="card cubcard risk"><div><h2>Hoy toca entrenar</h2><p>${trainLeft(F)}</p></div></div>`:'';
 if(!R.length)return go;
 const names=R.map(h=>`<b>${esc(h.name)}</b>`),list=names.length===1?names[0]:names.slice(0,-1).join(', ')+' y '+names.at(-1);
 return go+`<div class="card cubcard risk"><div><h2>Nunca dos seguidos</h2><p>Ayer se te escapó ${list}. Un fallo es un accidente; dos, el inicio de otro hábito. <b>Hoy sí.</b></p>${!native.isNative?'':`<p class="mute" style="font-size:13px;margin:6px 0 0">Te lo recordaré también a las ${aftTime()}.</p>`}</div></div>`;
}
// Resumen de la semana: el domingo (semana en curso) y el lunes (semana pasada) se avisa en Hoy hasta abrirlo.
function sumWeek(){const t=today(),dow=(parse(t).getDay()+6)%7;return dow===6?wkOf(t):dow===0?addDays(wkOf(t),-7):null}
const sumPending=()=>{const ws=sumWeek();return ws&&S.habits.sumSeen!==ws&&S.habits.habits.some(h=>h.created<=addDays(ws,6))?ws:null};
// Pestaña Semana: hbWeek = lunes de la semana que se mira (null = la actual).
function viewWeek(){
 const t=today(),cur=wkOf(t),ws=hbWeek||cur,end=addDays(ws,6),H=S.habits.habits.filter(h=>h.created<=end||hWeekDone(h,ws));
 const first=wkOf(S.habits.habits.reduce((a,h)=>[h.created,...Object.keys(h.done)].reduce((x,y)=>y<x?y:x,a),t));
 const closed=ws<cur||t===end,sum=ws===sumWeek();
 const rows=H.map(h=>{const d=hWeekDone(h,ws),g=hWeekGoal(h,ws),ok=d>=g;return {h,d,g,ok,up:sum&&ok&&d>g&&hGoal(h)<7&&hGoal(h)===goalAt(h,ws)}});
 const met=rows.filter(r=>r.ok).length,tot=rows.reduce((a,r)=>a+r.d,0),best=topStreak(H),all=met===rows.length;
 const head=all?'¡Semana perfecta!':!closed?'Semana en marcha':met*2>=rows.length?'Buena semana':'Semana de remontar';
 const txt=rows.some(r=>r.up)?'Has ido sobrado en algún hábito. ¿Subimos la meta?':!sum?'':all?'Mantén el nivel la semana que viene.':'Misma meta y a por ella. Empieza el lunes fuerte.';
 const a=parse(ws),e=parse(end),range=a.getMonth()===e.getMonth()?`${a.getDate()}–${e.getDate()} ${MESC[e.getMonth()]}`:`${a.getDate()} ${MESC[a.getMonth()]} – ${e.getDate()} ${MESC[e.getMonth()]}`;
 const cell=(h,i)=>{const d=addDays(ws,i),on=!!h.done[d],no=!on&&(hMiss(h,d)||d<t&&d>=h.created&&!flex(h));
  return `<i class="${on?'on':no?'no':d>t||d<h.created?'off':''}${d===t?' now':''}" style="${on?'background:'+h.color:''}">${on?ico('check',3.4):no?XMARK:''}</i>`};
 return `<div class="card sunday"><div class="wknav"><button class="btn plain sm" id="wkprev" aria-label="Semana anterior" ${ws<=first?'disabled':''}>‹</button><b>${ws===cur?'Esta semana':ws===addDays(cur,-7)?'Semana pasada':'Semana'}<small>${range}</small></b><button class="btn plain sm" id="wknext" aria-label="Semana siguiente" ${ws>=cur?'disabled':''}>›</button></div>
  <div class="cubhead"><h2>${head}</h2></div>
  <div class="sunstats"><div><b>${met}/${rows.length}</b><span>metas</span></div><div><b>${tot}</b><span>${tot===1?'día cumplido':'días cumplidos'}</span></div>${ws===cur||sum?`<div><b class="flame">${FLAME}${best.n}</b><span>${best.u} de racha</span></div>`:`<div><b>${rows.length?Math.round(met/rows.length*100):0}%</b><span>de tus metas</span></div>`}</div>
  ${txt?`<p class="mute" style="font-size:14px;margin:10px 0 0">${txt}</p>`:''}</div>
 <div class="card wkcard"><h2>Día a día</h2>${rows.map(r=>`<div class="wkrow"><div class="wkh" data-open="${r.h.id}" role="button" tabindex="0"><span class="hico" style="background:${r.h.color}">${ico(r.h.icon)}</span><b>${esc(r.h.name)}</b><span class="sunv ${r.ok?'ok':''}">${r.d}/${r.g}${r.ok?' ✓':''}</span></div>
   <div class="wkd">${DOWC.map((l,i)=>`<span>${l}${cell(r.h,i)}</span>`).join('')}</div>${r.up?`<button class="btn ghost sm" data-goalup="${r.h.id}">Subir meta a ${hGoal(r.h)+1}/7</button>`:''}</div>`).join('')}
  <p class="mute" style="font-size:13px;margin:14px 0 0">Toca un hábito para ver su calendario y corregir días pasados.</p></div>`;
}
// Barra de la semana en curso en cada hábito: un segmento por día de la meta.
function weekBar(h){
 const ws=wkOf(today()),d=hWeekDone(h,ws),g=hWeekGoal(h,ws)||hGoal(h),ok=d>=g;
 return `<div class="wgoal ${ok?'ok':''}"><span>Semana</span><div class="wsegs" style="--n:${g}">${Array.from({length:g},(_,i)=>`<i style="${i<d?'background:'+h.color:''}"></i>`).join('')}</div><b>${ok?'✓ ':''}${d}/${g}</b></div>`;
}
const goalPicker=(cur,attr)=>`<div class="seg goalseg">${[1,2,3,4,5,6,7].map(n=>`<button type="button" data-${attr}="${n}" class="${cur===n?'on':''}">${n}</button>`).join('')}</div>`;
function ringSvg(p,col){const R=36,C=2*Math.PI*R;return `<svg class="ring" viewBox="0 0 84 84"><circle cx="42" cy="42" r="${R}" fill="none" stroke="var(--card)" stroke-width="9"/><circle cx="42" cy="42" r="${R}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" class="ringfill" stroke-dasharray="${C*p} ${C}" transform="rotate(-90 42 42)"/><text x="42" y="47" text-anchor="middle" style="fill:var(--ink);font-size:17px;font-weight:800">${Math.round(p*100)}%</text></svg>`}
function habitForm(){return `<form id="hform"><input id="hname" maxlength="40" placeholder="p. ej. Beber 2 L de agua, Leer 20 min…" required>
   <p class="mute" style="font-size:13px;font-weight:700;margin:12px 0 6px">Icono</p><div class="swatches" id="hicons">${Object.keys(ICONS).filter(k=>k!=='check').map(k=>`<button type="button" data-ic="${k}" class="${newIcon===k?'on':''}" style="background:${newColor}">${ico(k)}</button>`).join('')}</div>
   <p class="mute" style="font-size:13px;font-weight:700;margin:12px 0 6px">Color</p><div class="swatches" id="hcols">${COLORS.map(c=>`<button type="button" data-col="${c}" class="${newColor===c?'on':''}" style="background:${c}" aria-label="Color"></button>`).join('')}</div>
   <p class="mute" style="font-size:13px;font-weight:700;margin:12px 0 6px">Objetivo: días por semana</p><div id="hgoals">${goalPicker(newGoal,'ngoal')}</div>
   <p style="margin:14px 0 0"><button class="btn" type="submit">Añadir hábito</button></p></form>`}
// Hábitos en tres pestañas: hoy (marcar), semana (resumen) y logros. Los avisos, en la campana.
let hbTab='hoy',hbWeek=null;
const BELL='<button class="gear bell" id="bell" aria-label="Avisos y motivación"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 0112 0c0 6 2.5 7 2.5 7h-17S6 15 6 9M10 20a2 2 0 004 0"/></svg></button>';
const hbSeg=()=>`<div class="seg trseg">${[['hoy','Hoy'],['semana','Semana'],['logros','Logros']].map(([k,l])=>`<button data-hb="${k}" class="${hbTab===k?'on':''}" aria-pressed="${hbTab===k}">${l}${k==='semana'&&hbTab!==k&&sumPending()?'<em class="dot" aria-label="Resumen nuevo"></em>':''}</button>`).join('')}</div>`;
const EMPTY_HAB=`<div class="card empty"><svg viewBox="0 0 120 80"><g fill="var(--acc2)">${Array.from({length:21},(_,i)=>`<rect x="${6+(i%7)*16}" y="${8+Math.floor(i/7)*24}" width="12" height="18" rx="4" opacity="${[1,1,1,.2,1,1,1,1,.2,1,1,1,1,1,1,1,1,1,1,.2,.2][i]}"/>`).join('')}</g></svg><b style="color:var(--ink)">Crea tu primer hábito</b><br>Pulsa el botón + de abajo y márcalo cada día para hacer crecer tu racha.</div>`;
function setHbTab(k){
 if(k==='semana'){const p=sumPending();hbWeek=p;if(p){S.habits.sumSeen=p;save('habits')}}
 hbTab=k;animNext=true;render();window.scrollTo(0,0);
}
function viewHoy(D,bs,phrase){
 const H=S.habits.habits,t=today(),ws=wkOf(t);
 return `<div class="card"><div class="ring-row">${ringSvg(D.p,'var(--acc2)')}<div class="grow"><div class="quote">${phrase}</div><div class="mute" style="font-size:14px;font-weight:600;margin-top:4px"><span class="flame">${FLAME} ${bs.n}</span> ${bs.u} es tu mejor racha activa</div></div></div></div>
  ${sumPending()?`<button class="card sumcta" data-hb="semana"><span><b>Tu resumen de la semana</b><small>Mira cómo te ha ido</small></span><i>›</i></button>`:''}
  <div class="card hlist">${H.map(h=>{const on=!!h.done[t],no=hMiss(h,t),st=streakOf(h),rk=hAtRisk(h),fx=flex(h),wd=hWeekDone(h,ws),wg=hWeekGoal(h,ws);return `<div class="habit"><button class="hico" style="background:${h.color};border:0" data-open="${h.id}" aria-label="Ver calendario">${ico(h.icon)}</button>
   <div data-open="${h.id}" style="cursor:pointer"><div class="hname">${esc(h.name)}</div><div class="hmeta"><span class="flame">${FLAME} ${st.n} ${st.u}</span>${rk?`<span class="riskt">${fx?'¡Hoy toca!':'¡Hoy sí!'}</span>`:no?`<span class="nomark">${fx?'Hoy no entreno':'No cumplido'}</span>`:fx&&!on?'<span>Hoy puedes descansar</span>':`<span>${wd}/${wg} semana</span>`}</div></div>
   <div class="hbtns">${fx&&!no&&(on||!hDue(h))?'':`<button class="nope ${no?'on':''}" data-nope="${h.id}" aria-label="No cumplido hoy" aria-pressed="${no}">${XMARK}</button>`}<button class="check ${on?'on':''}" style="${on?'background:'+h.color:''}" data-tog="${h.id}" aria-label="Marcar hoy" aria-pressed="${on}">${ico('check',3)}</button></div></div>`}).join('')}</div>
  ${viewRisk()}`;
}
const viewReminder=()=>native.isNative?viewReminderNative():`<div class="card"><h2>Recordatorio diario</h2><p class="mute" style="margin:-4px 0 12px;font-size:14px">Añade un aviso diario a tu calendario del móvil para acordarte de marcar tus hábitos.</p>
   <div class="hstack"><input id="htime" type="time" value="${esc(S.habits.reminder)}" style="width:130px"><button class="btn ghost" id="ics">Añadir al calendario</button><button class="btn plain sm" id="notif">Avisos en este navegador</button></div>
   <p class="mute" id="remnote" style="font-size:13px;margin:10px 0 0">El archivo .ics crea un evento que se repite cada día a esa hora con alarma. Ábrelo en tu móvil para importarlo.</p></div>`;
// Hoja de avisos (campana): se redibuja con cada render mientras está abierta.
function drawAvisos(){const el=$('#avisos');if(el)el.innerHTML=(S.habits.habits.length?viewMotiv():'')+viewReminder()}
function openAvisos(){
 const el=document.createElement('div');el.className='sheet';el.id='sheet';
 el.innerHTML='<div><div class="hstack" style="justify-content:space-between;margin-bottom:12px"><h2 style="margin:0;font:800 24px/1 var(--disp);text-transform:uppercase">Avisos</h2><button class="x" id="sclose" aria-label="Cerrar">×</button></div><div id="avisos"></div></div>';
 document.body.appendChild(el);drawAvisos();refreshRemSt();
}
function viewHabitos(){
 if(!viewHabitos.c){viewHabitos.c=1;const a=getComputedStyle(document.documentElement).getPropertyValue('--acc').trim();if(/^#[0-9a-f]{6}$/i.test(a)){if(!COLORS.includes(a))COLORS.unshift(a);newColor=a}}
 const H=S.habits.habits;
 const D=dayState(),bs=topStreak(H);
 const phrase=D.full?'¡Día completo! Así se hace.':D.rest?'Hoy puedes descansar.':H.length&&!D.pend?'Día cerrado. Mañana, revancha.':PHRASES[new Date().getDate()%PHRASES.length];
 if(openHabit){const h=H.find(x=>x.id===openHabit);if(h)return viewHabit(h);openHabit=null}
 return `<header class="hero"><div class="wrap">${GEAR}${BELL}<div class="row withgear"><div><h1 class="vh">Hábitos</h1><p>${new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})}</p></div>
  <div style="text-align:right"><div class="big">${D.done}<small>/ ${D.total}</small></div><p style="margin:2px 0 0">hechos hoy</p></div></div>${D.full?sceneBtn('medalla','Día completo: el oso le pone una medalla al osezno'):sceneBtn(bs.n>=14?'correr-3':bs.n>=5?'correr-2':'correr','Los dos osos corren, más rápido cuanto más larga es tu racha')}</div></header>
 <main class="wrap lift">
  ${H.length?hbSeg()+(hbTab==='semana'?viewWeek():hbTab==='logros'?viewBadges():viewHoy(D,bs,phrase)):EMPTY_HAB}
 </main>${hbTab==='hoy'||!H.length?`<button class="fab" id="fab" aria-label="Nuevo hábito"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>`:''}`;
}
function viewHabit(h){
 const t=today();if(!calMonth)calMonth=t.slice(0,7);
 const [Y,M]=calMonth.split('-').map(Number),first=new Date(Y,M-1,1),days=new Date(Y,M,0).getDate(),off=(first.getDay()+6)%7;
 let cells='';for(let i=0;i<off;i++)cells+='<span></span>';
 for(let d=1;d<=days;d++){const k=Y+'-'+pad(M)+'-'+pad(d);const fut=k>t,on=!!h.done[k],miss=!on&&!fut&&((k>=h.created&&k<t&&!flex(h))||(k===t&&hMiss(h,k)));
  cells+=`<button data-day="${k}" class="${on?'done':''} ${miss?'miss':''} ${k===t?'today':''} ${h.train&&trainedOn(k)?'det':''}" style="${on?'background:'+h.color:''}" ${fut?'disabled':''}>${d}</button>`}
 const monthDone=Object.keys(h.done).filter(k=>h.done[k]&&k.startsWith(calMonth)).length;
 return `<header class="hero" style="background:${h.color};color:#17120f;--mute:#17120fb3;--ink:#17120f"><div class="wrap"><button class="btn sm" style="background:#17120f22;color:#17120f" id="back">‹ Hábitos</button>
  <div class="row" style="margin-top:14px"><div><h1>${esc(h.name)}</h1><p>desde el ${parse(h.created).getDate()} de ${MES[parse(h.created).getMonth()]}</p></div><div style="text-align:right"><div class="big">${streakOf(h).n}<small>${streakOf(h).u}</small></div><p style="margin:2px 0 0">racha actual</p></div></div></div></header>
 <main class="wrap lift">
  <div class="card"><div class="hstack" style="justify-content:space-between;margin-bottom:12px"><button class="btn plain sm" id="mprev">‹</button><h2 style="margin:0;text-transform:capitalize">${MES[M-1]} ${Y}<span class="sub" style="text-transform:none">${monthDone} ${monthDone===1?'día':'días'}</span></h2><button class="btn plain sm" id="mnext" ${calMonth>=t.slice(0,7)?'disabled style="opacity:.3"':''}>›</button></div>
   <div class="cal">${['L','M','X','J','V','S','D'].map(d=>`<span class="dn">${d}</span>`).join('')}${cells}</div>
   <p class="mute" style="font-size:13px;margin:12px 0 0">${h.train?`Toca un día para apuntar qué ejercicio hiciste. Con un punto, los días que ya lo tienen. Lo que entrenas en Grizz se apunta solo${flex(h)?' y los días sin marcar son descanso, no fallos':''}.`:'Toca un día para marcarlo o desmarcarlo. En rojo, los días que no lo cumpliste. Hoy puedes tocar dos veces para marcarlo como no cumplido.'}</p>${weekBar(h)}</div>
  ${flex(h)?viewTrainAnalysis(h):viewAnalysis(h)}
  <details class="card hedit" ${editOpen===h.id?'open':''}><summary><h2>Editar hábito</h2></summary><div class="hstack"><input id="ename" value="${esc(h.name)}" maxlength="40" class="grow" style="flex:1;width:auto"><button class="btn ghost sm" id="erename">Guardar</button></div>
   <p class="mute" style="font-size:13px;font-weight:700;margin:14px 0 6px">Icono</p><div class="swatches">${Object.keys(ICONS).filter(k=>k!=='check').map(k=>`<button type="button" data-eic="${k}" class="${h.icon===k?'on':''}" style="background:${h.color}" aria-label="Icono">${ico(k)}</button>`).join('')}</div>
   <p class="mute" style="font-size:13px;font-weight:700;margin:12px 0 6px">Color</p><div class="swatches">${COLORS.map(c=>`<button type="button" data-ecol="${c}" class="${h.color===c?'on':''}" style="background:${c}" aria-label="Color"></button>`).join('')}</div>
   <p class="mute" style="font-size:13px;font-weight:700;margin:12px 0 6px">Objetivo: días por semana</p>${goalPicker(hGoal(h),'egoal')}
   <button class="opt ${h.train?'on':''}" id="etrain" aria-pressed="${!!h.train}" style="margin-top:14px"><span><b>Es mi hábito de entrenar</b><small>Se marca solo al entrenar en Grizz o al apuntar ejercicio de fuera. Con menos de 7 días por semana, descansar no cuenta como fallo.</small></span><i></i></button>
   <p style="margin:14px 0 0"><button class="btn plain sm" id="edel" style="color:var(--bad)">${delArm===h.id?'Toca otra vez para borrar':'Borrar hábito'}</button></p></details>
 </main>`;
}
let delArm=null,editOpen=null;
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('hedit'))editOpen=e.target.open?openHabit:null},true);
function buildICS(time){
 const [hh,mm]=time.split(':');const d=today().replace(/-/g,'');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Grizz//ES','BEGIN:VEVENT','UID:habitos-'+uid()+'@grizz','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+d+'T'+hh+mm+'00','DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:Marcar mis hábitos','DESCRIPTION:Abre Grizz Health y marca los hábitos de hoy. ¡No rompas la racha!','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Marcar mis hábitos','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
}
// Recordatorio en la app Android: notificación del sistema aunque la app esté cerrada.
let remSt=null;
function refreshRemSt(){if(!native.isNative)return;native.reminderStatus().then(r=>{const ch=JSON.stringify(r)!==JSON.stringify(remSt);remSt=r;if(ch&&tab==='habitos'&&!openHabit)render()}).catch(()=>{})}
// Ajustes de motivación: nunca dos seguidos y aviso extra en el día débil de cada hábito.
function viewMotiv(){
 const ndt=S.habits.ndt!==false,weak=S.habits.weakOff!==true,at=aftTime(),na=native.isNative;
 const W=S.habits.habits.map(h=>[h,hWeak(h)]),known=W.filter(x=>x[1]!=null);
 const wl=known.length?known.map(([h,w])=>`<b>${esc(h.name)}</b>: ${DOW[w]}`).join(' · '):'Aún no hay datos: con 2 semanas de marcas sabré qué día te cuesta más cada hábito.';
 return `<div class="card"><h2>Motivación</h2>
  <button class="opt ${ndt?'on':''}" id="optndt" aria-pressed="${ndt}"><span><b>Nunca dos seguidos</b><small>Si ayer se te escapó un hábito, hoy te lo recuerdo con más fuerza${na?` y con un aviso extra a las ${at}`:''}.</small></span><i></i></button>
  <button class="opt ${weak?'on':''}" id="optweak" aria-pressed="${weak}"><span><b>Aviso extra en tu día débil</b><small>${na?`Una notificación a las ${at} el día de la semana que más fallas cada hábito, si aún no lo has marcado.`:'En la app Android: una notificación por la tarde el día que más fallas cada hábito.'}</small></span><i></i></button>
  ${weak?`<p class="mute" style="font-size:13px;margin:8px 2px 0">${wl}</p>`:''}</div>`;
}
function viewReminderNative(){
 const st=remSt?.state,on=st==='on';
 const note=!remSt?'':on?`Te avisaré cada día a las ${esc(S.habits.reminder)} si te quedan hábitos por marcar.`:st==='denied'?'Las notificaciones están bloqueadas. Actívalas en Ajustes de Android → Apps → Grizz → Notificaciones.':st==='off'?'Recordatorio desactivado.':'Activa el aviso y te recordaré marcar tus hábitos aunque la app esté cerrada.';
 return `<div class="card"><h2>Recordatorio diario</h2><p class="mute" style="margin:-4px 0 12px;font-size:14px">Una notificación a la hora que elijas para que no se te escape ningún día.</p>
   <div class="hstack"><input id="htime" type="time" value="${esc(S.habits.reminder)}" style="width:130px">${on?'<button class="btn plain sm" id="remoff">Desactivar</button>':`<button class="btn" id="remon">${st==='denied'?'Reintentar':'Activar recordatorio'}</button>`}</div>
   <p class="mute" style="font-size:13px;margin:10px 0 0">${note}</p>
   ${on&&remSt&&!remSt.exact?'<p class="mute" style="font-size:13px;margin:8px 0 0">Android puede retrasar el aviso unos minutos. <button class="btn plain sm" id="remexact">Permitir hora exacta</button></p>':''}</div>`;
}
// Avisos de la tarde (Android): el día débil de cada hábito y, hoy, los que ayer se escaparon.
function afternoonPlan(){
 const H=S.habits.habits,t=today(),wk=S.habits.weakOff===true?[]:H.map(h=>[h,hWeak(h)]).filter(x=>x[1]!=null),days=[];
 const joinN=L=>L.length===1?L[0]:L.slice(0,-1).join(', ')+' y '+L.at(-1);
 for(let i=0;i<30;i++){const d=addDays(t,i),dow=(parse(d).getDay()+6)%7;
  const risk=i===0?H.filter(hAtRisk):[],weak=wk.filter(([h,w])=>w===dow&&!risk.includes(h)&&(i>0||(!h.done[t]&&!hMiss(h,t)))).map(x=>x[0]);
  let body=null;
  const rd=risk.filter(h=>!flex(h)),rf=risk.find(flex);
  if(rd.length)body=`Ayer se te escapó ${joinN(rd.map(h=>h.name))}. Nunca dos días seguidos: hoy sí.`+(rf?' Y hoy toca entrenar para llegar a tu meta.':'');
  else if(rf)body=trainLeft(rf);
  else if(weak.length)body=`Es ${DOW[dow]}, el día que más te cuesta ${joinN(weak.map(h=>h.name))}. Que hoy no se escape.`;
  if(body)days.push({i,body,title:rd.length?'Grizz · Nunca dos seguidos':rf?'Grizz · Hoy toca entrenar':'Grizz · Tu día débil'});
 }
 return {time:aftTime(),days};
}
let notifTimer=null;
function scheduleNotif(){
 if(native.isNative){native.scheduleReminders({pending:dayState().pend,daily:S.habits.habits.filter(h=>!flex(h)).length,total:S.habits.habits.length},S.habits.reminder,afternoonPlan());return}
 clearTimeout(notifTimer);
 try{if(!('Notification' in window)||Notification.permission!=='granted')return}catch(e){return}
 const [hh,mm]=S.habits.reminder.split(':').map(Number);const now=new Date(),at=new Date();at.setHours(hh,mm,0,0);if(at<=now)at.setDate(at.getDate()+1);
 notifTimer=setTimeout(()=>{const pend=dayState().pend;if(pend)try{new Notification('Grizz Health',{body:`Te quedan ${pend} hábitos por marcar hoy`})}catch(e){}scheduleNotif()},at-now);
}

// ---------- entreno semanal ----------
// Un solo hábito puede ser "el de entrenar" (h.train): se marca solo al terminar una sesión de
// musculación o un TABATA y al apuntar ejercicio hecho fuera. h.auto → días marcados solos.
// training.log → [{id,kind:'ext'|'rut'|'tabata',type,date,min,at,r}]   'rut' = rutina propia (r) apuntada a mano, sin series
const SPORTS=[['Spinning','bici'],['Bici','bici'],['Correr','correr'],['Caminar','correr'],['Natación','agua'],['Clase dirigida','pesa'],['Pádel','correr'],['Fútbol','correr'],['Yoga o pilates','medita'],['Senderismo','hoja']];
const actIco=e=>e.kind==='tabata'||e.kind==='rut'?'pesa':SPORTS.find(a=>a[0]===e.type)?.[1]||'pesa';
const LOGBTN='<p style="margin:12px 0 0"><button class="btn plain sm" data-lognew="1">+ Apuntar ejercicio de fuera</button></p>';
const KIND={tabata:'TABATA',rut:'apuntada a mano'};
const trainHabit=()=>S.habits.habits.find(h=>h.train);
const allTrain=()=>[...S.training.sessions,...S.training.log.map(e=>({...e,start:e.at}))].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.start||0)-(b.start||0));
const trainedOn=d=>S.training.sessions.some(s=>s.date===d)||S.training.log.some(e=>e.date===d);
function trainMsg(h){
 const ws=wkOf(today()),d=hWeekDone(h,ws),g=hWeekGoal(h,ws);
 return d===g?`¡Meta de la semana cumplida! ${d}/${g}`:d>g?`${d} días esta semana, por encima de tu meta.`:`Llevas ${d}/${g} esta semana.`;
}
function trainLeft(h){
 const t=today(),ws=wkOf(t),n=hWeekGoal(h,ws)-hWeekDone(h,ws);
 return n===1?'Es el último día para llegar a tu meta de la semana. Te falta 1 entreno.':`Te faltan ${n} entrenos para tu meta y quedan ${n} días de semana.`;
}
function markDay(h,date){
 if(h.done[date])return;
 h.done[date]=true;(h.auto||(h.auto={}))[date]=true;if(h.miss)delete h.miss[date];
 if(date<h.created&&wkOf(date)===wkOf(h.created))h.created=date;
}
// Marca el día en el hábito de entrenar. Devuelve cómo va la semana (o null si no hay hábito).
function markTrain(date){
 const h=trainHabit();if(!h||date>today())return null;
 markDay(h,date);save('habits');
 return wkOf(date)===wkOf(today())?trainMsg(h):null;
}
// Al borrar un entreno: quita la marca si la puso Grizz y ese día no queda otro entreno.
function unmarkTrain(date){
 const h=trainHabit();if(!h||!h.auto?.[date]||trainedOn(date))return;
 delete h.auto[date];delete h.done[date];save('habits');
}
// Convierte h en el hábito de entrenar y marca lo entrenado esta semana.
function linkTrain(h){
 for(const x of S.habits.habits)delete x.train;
 h.train=true;const ws=wkOf(today());
 for(const e of allTrain())if(e.date>=ws&&e.date<=today()&&!hMiss(h,e.date))markDay(h,e.date);
}
let trGoalN=3;
// Primera vez: elegir cuántos días a la semana. Con el hábito ya creado, la semana va en la cabecera.
function viewTrainSetup(){
 if(trainHabit()||S.habits.trainOff)return '';
 const H=S.habits.habits,sug=H.find(x=>/entren|gym|gimnas|ejerc|deport|muscul|train/.test(fold(x.name)));
 return `<div class="card"><h2>Tu objetivo semanal</h2><p class="mute" style="margin:-4px 0 12px;font-size:14px">¿Cuántos días quieres entrenar a la semana? Cada entreno marcará el día solo y los de descanso no contarán como fallo.</p>
   ${goalPicker(trGoalN,'trgoal')}
   ${H.length?`<label class="mute" style="display:block;font-size:13px;font-weight:700;margin-top:12px">Hábito<select id="trhab" style="margin-top:4px"><option value="">Crear uno nuevo: Entrenar</option>${H.map(x=>`<option value="${x.id}" ${x===sug?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>`:''}
   <div class="hstack" style="margin-top:14px"><button class="btn" id="trlink">Activar</button><button class="btn plain sm" id="trno">Ahora no</button></div></div>`;
}
function trainWeek(h){const ws=wkOf(today()),d=hWeekDone(h,ws),g=hWeekGoal(h,ws)||hGoal(h);return{ws,d,g}}
function viewTrainWeek(){
 const h=trainHabit();if(!h)return '';
 const t=today(),{ws,d,g}=trainWeek(h),st=streakOf(h),left=diffDays(t,addDays(ws,6))+1;
 const msg=d>=g?'Meta cumplida. Lo que venga ahora es extra.':g-d>left?'Esta semana ya no llegas, pero cada entreno suma.':hAtRisk(h)?trainLeft(h):h.done[t]?'Hoy hecho.':`Quedan ${left} ${left===1?'día':'días'} de semana.${flex(h)&&!hDue(h)?' Hoy puedes descansar.':''}`;
 return `<div class="trwk" style="--hc:${h.color}"><div class="trweek">${DOWC.map((l,i)=>{const k=addDays(ws,i),on=!!h.done[k];return `<div class="${on?'on':''} ${k===t?'today':''}"><i>${on?ico('check',3):''}</i><span>${l}</span></div>`}).join('')}</div>
  <p class="mute">${msg}${st.n?` <span class="flame">${FLAME} ${st.n}</span> ${st.u} de racha.`:''}</p></div>`;
}
// Análisis del hábito de entrenar: por semanas, no por días.
function viewTrainAnalysis(h){
 const W=hWeeks(h),shut=W.filter(w=>!w.cur||w.ok),ok=shut.filter(w=>w.ok).length,past=W.filter(w=>!w.cur),st=streakOf(h);
 let best=0,run=0;for(const w of shut){run=w.ok?run+1:0;best=Math.max(best,run)}
 const days=Object.values(h.done).filter(Boolean).length,avg=past.length?past.reduce((a,w)=>a+w.d,0)/past.length:null;
 const from=addDays(today(),-29),by={};for(const e of allTrain())if(e.date>=from){const k=!e.kind||e.kind==='rut'?'Musculación':e.kind==='tabata'?'TABATA':e.type;by[k]=(by[k]||0)+1}
 const L=W.slice(-8),mx=Math.max(1,...L.map(w=>Math.max(w.d,w.g))),K=Object.entries(by).sort((a,b)=>b[1]-a[1]);
 return `<div class="card"><h2>Resumen</h2><div class="stats">
   <div class="stat"><span>Semanas cumplidas</span><b>${ok}/${shut.length}</b></div>
   <div class="stat"><span>Racha actual</span><b class="flame">${FLAME} ${st.n}</b><small class="mute">${st.u}</small></div>
   <div class="stat"><span>Mejor racha</span><b>${best}</b><small class="mute">${best===1?'semana':'semanas'}</small></div>
   <div class="stat"><span>Media</span><b>${avg==null?'–':fmt(avg)}</b><small class="mute">días por semana</small></div>
   <div class="stat"><span>Total</span><b>${days}</b><small class="mute">${days===1?'día entrenado':'días entrenados'}</small></div></div></div>
  <div class="card"><h2>Por semanas</h2><div class="anwk">${L.map(w=>`<div><em class="trwn">${w.d}/${w.g}</em><div class="anb-t"><i style="height:${Math.max(4,w.d/mx*100)}%;background:${w.ok?h.color:`color-mix(in srgb,${h.color} 40%,var(--card2))`}"></i></div><span>${dmy(w.ws)}</span></div>`).join('')}</div>
   <p class="mute" style="font-size:13px;margin:10px 0 0">Días entrenados cada semana. En color fuerte, las que llegaste a la meta.</p></div>
  ${K.length?`<div class="card"><h2>Qué has hecho <span class="sub">30 días</span></h2><div class="chips">${K.map(([k,n])=>`<span class="chip">${esc(k)} · ${n}</span>`).join('')}</div></div>`:''}`;
}
const logRow=e=>`<li data-log="${e.id}" style="cursor:pointer"><span class="grow"><b>${esc(e.type)}</b><br><span class="mute" style="font-size:13px;font-weight:600">${dmy(e.date)}${e.min?` · ${e.min} min`:''} · ${KIND[e.kind]||'fuera de Grizz'}</span></span><span class="logic">${ico(actIco(e))}</span></li>`;
// Un entreno de musculación en una lista: al tocarlo se abre su detalle.
const sessRow=s=>`<li data-hist="${s.id}" style="cursor:pointer"><span class="grow"><b>${esc(s.name)}</b><br><span class="mute" style="font-size:13px;font-weight:600">${dmy(s.date)} · ${dur(s)} min · ${sessSets(s)} series</span></span><b>${sessVol(s)||!sessTime(s)?kgf(Math.round(sessVol(s)))+' kg':secTxt(sessTime(s))}</b></li>`;
let lf=null;
// Hoja para apuntar (o editar) ejercicio hecho fuera de la app. Los TABATA solo cambian fecha y minutos.
// Con day (desde el calendario del hábito) muestra también lo que ya hay ese día y deja marcarlo sin detallar.
function openLog(id,day){
 const e=id&&S.training.log.find(x=>x.id===id);if(id&&!e)return;
 const last=S.training.log.filter(x=>x.kind==='ext').at(-1),tab=e?.kind==='tabata',R=S.training.routines.filter(r=>r.name);
 const rut=e?.kind==='rut'?e:null,type=e?.type||(day?null:last?.type||'Spinning'),own=!tab&&!rut&&type!=null&&!SPORTS.some(a=>a[0]===type);
 lf={id:e?.id,type:rut||own?'':type,r:rut?rut.r:null,rn:rut?.type,tab,day};$('#sheet')?.remove();
 const has=day?allTrain().filter(x=>x.date===day):[],on=day&&!!trainHabit()?.done[day];
 const title=day?cap(parse(day).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})):tab?esc(type):e?'Editar ejercicio':'Apuntar ejercicio';
 const chip=(on,a,l)=>`<button type="button" class="chip ${on?'on':''}" ${a}>${l}</button>`,lab=t=>`<p class="mute" style="font-size:13px;font-weight:700;margin:14px 0 6px">${t}</p>`;
 const rts=rut&&!R.some(r=>r.id===rut.r)?[...R,{id:rut.r,name:rut.type}]:R;
 const el=document.createElement('div');el.className='sheet';el.id='sheet';
 el.innerHTML=`<div><div class="hstack" style="justify-content:space-between;margin-bottom:12px;flex-wrap:nowrap"><h2 style="margin:0;font:800 24px/1 var(--disp);text-transform:uppercase">${title}</h2><button class="x" id="sclose" aria-label="Cerrar">×</button></div>
  ${has.length?`<div class="card" style="padding:6px 16px"><ul class="list">${has.map(x=>x.kind?logRow(x):sessRow(x)).join('')}</ul></div>`:''}
  <form id="logform"><div id="ltypes">${tab?'':`${lab(has.length?'Añadir otro ejercicio':'¿Qué hiciste?').replace('14px','0')}<div class="chips qchips">${[...SPORTS.map(a=>a[0]),''].map(a=>chip(!rut&&a===lf.type,`data-ltype="${a}"`,a||'Otro')).join('')}</div>
   <input id="lname" maxlength="30" placeholder="p. ej. Escalada, Boxeo…" aria-label="Nombre del ejercicio" value="${own?esc(type):''}" style="margin-top:10px" ${own?'':'hidden'}>
   ${rts.length&&(!e||rut)?`${lab('Una rutina mía, sin apuntar las series')}<div class="chips qchips">${rts.map(r=>chip(rut?.r===r.id,`data-lrut="${esc(r.id)}"`,esc(r.name))).join('')}</div>`:''}`}</div>
   <div class="form" style="margin-top:14px">${day?`<input id="ldate" type="hidden" value="${day}">`:`<label>Día<input id="ldate" type="date" max="${today()}" value="${e?.date||today()}" required></label>`}<label class="${day?'full':''}">Minutos<input id="lmin" type="number" inputmode="numeric" min="1" max="900" value="${e?e.min||'':day?'':last?.min||45}" placeholder="opcional"></label></div>
   <div class="hstack" style="margin-top:16px"><button class="btn" type="submit">Guardar</button>${e?`<button class="btn plain sm" type="button" id="ldel" style="color:var(--bad)">Borrar</button>`:''}${day&&!(on&&has.length)?`<button class="btn plain" type="button" id="lmark">${on?'Quitar la marca':'Marcar sin detallar'}</button>`:''}</div></form></div>`;
 document.body.appendChild(el);
}
function saveLog(){
 const own=$('#lname')?.value.trim(),rut=lf.r!=null,type=lf.tab?null:rut?lf.rn:lf.type||(lf.type===''?own:''),date=$('#ldate').value,min=parseInt($('#lmin').value)||null;
 if(!lf.tab&&!type){if(lf.type==null)toast('Elige qué hiciste');else{toast('Ponle nombre al ejercicio');$('#lname').focus()}return}
 if(!date||date>today()){toast('Elige un día que ya haya pasado, u hoy');return}
 const what=lf.tab?{}:rut?{kind:'rut',r:lf.r,type}:{kind:'ext',type};
 let e=S.training.log.find(x=>x.id===lf.id);const old=e?.date;
 if(e)Object.assign(e,{date,min},what);else{e={id:uid(),...what,date,min,at:Date.now()};S.training.log.push(e)}
 save('training');if(old&&old!==date)unmarkTrain(old);
 // Apuntado desde el hábito: cuenta igual que tocar ese día, aunque sea anterior a crearlo.
 const h=trainHabit();if(lf.day&&h&&date<h.created)h.created=date;
 const m=old===date?null:markTrain(date);
 $('#sheet')?.remove();lf=null;beep(990,.12,.15);render();toast(`${e.type}: guardado. ${m||''}`.trim());
}
// Marca o desmarca un día a mano en el calendario de un hábito.
function toggleDay(h,k){
 if(h.auto)delete h.auto[k];
 if(h.done[k]){delete h.done[k];if(k===today()&&!flex(h))(h.miss||(h.miss={}))[k]=true}
 else if(hMiss(h,k))delete h.miss[k];
 else{h.done[k]=true;if(k<h.created)h.created=k}
 save('habits');render();
}
function trainClick(b,d){
 if(d.lognew){openLog();return true}
 if(d.log){openLog(d.log);return true}
 if((d.ltype!=null||d.lrut)&&lf){
  lf.type=d.ltype??null;lf.r=d.lrut??null;lf.rn=d.lrut?b.textContent:null;
  document.querySelectorAll('#ltypes .chip').forEach(c=>c.classList.toggle('on',c===b));const i=$('#lname');i.hidden=d.ltype!=='';if(!i.hidden)i.focus();return true}
 if(b.id==='lmark'&&lf){const h=trainHabit(),k=lf.day;$('#sheet')?.remove();lf=null;if(h){if(!h.done[k]&&hMiss(h,k))delete h.miss[k];toggleDay(h,k)}return true}
 if(b.id==='ldel'&&lf){
  if(delArm!=='l'+lf.id){delArm='l'+lf.id;b.textContent='Toca otra vez para borrar';return true}
  const e=S.training.log.find(x=>x.id===lf.id);S.training.log=S.training.log.filter(x=>x!==e);save('training');if(e)unmarkTrain(e.date);
  delArm=null;lf=null;$('#sheet')?.remove();render();toast('Ejercicio borrado');return true}
 if(d.trgoal){trGoalN=+d.trgoal;b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));return true}
 if(b.id==='trno'){S.habits.trainOff=true;save('habits');render();toast('Puedes activarlo desde Hábitos, al editar uno');return true}
 if(b.id==='trlink'){
  let h=S.habits.habits.find(x=>x.id===$('#trhab')?.value);
  if(!h){h={id:uid(),name:'Entrenar',color:COLORS[0],icon:'pesa',created:today(),done:{}};S.habits.habits.push(h)}
  h.goal=trGoalN;delete h.gh;linkTrain(h);save('habits');animNext=true;render();toast(`Objetivo: ${trGoalN} ${trGoalN===1?'día':'días'} por semana. ${trainMsg(h)}`);return true}
 if(b.id==='etrain'){const h=S.habits.habits.find(x=>x.id===openHabit);if(h.train)delete h.train;else linkTrain(h);save('habits');render();toast(h.train?'Se marcará solo al entrenar':'Ya no se marca solo');return true}
 return false;
}

// ---------- training ----------
let editing=null;
const totalSecs=p=>p.prep+p.sets*(p.rounds*p.work+(p.rounds-1)*p.rest)+(p.sets-1)*p.setRest;
const mmss=s=>Math.floor(s/60)+':'+pad(Math.round(s%60));
// Training tiene tres apartados: Entrenar (empezar algo), Progreso (historial y récords) y Ejercicios (catálogo).
const TRTABS=[['do','Entrenar'],['prog','Progreso'],['ex','Ejercicios']];
const PLAY='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
const PEN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg>';
const trSeg=()=>`<div class="seg trseg">${TRTABS.map(([k,l])=>`<button data-tm="${k}" class="${trMode===k?'on':''}" aria-pressed="${trMode===k}">${l}</button>`).join('')}</div>`;
// Escena de Entrenar: lo de fuera de hoy, la cama si hace días que no se entrena, los
// estiramientos si hoy ya está hecho o toca descansar y, si no, la rutina que viene.
const CATSCENE={9:'sentadilla',14:'sentadilla',12:'dominadas',8:'curl',10:'plancha',15:'saco'};
const SCTXT={spinning:'El osezno pedalea y el oso le marca el ritmo',cama:'El oso saca al osezno de la cama',estirar:'Los dos osos estiran en sus esterillas',sentadilla:'El osezno hace sentadillas con el oso',dominadas:'El osezno hace dominadas y el oso le anima',curl:'El osezno levanta mancuernas con el oso',plancha:'El osezno aguanta la plancha y el oso cronometra',saco:'El osezno golpea el saco que sujeta el oso',correr:'Los dos osos corren'};
function routineScene(ex){
 const n={};for(const e of ex||[]){const c=exInfo(e.x)?.c;if(c)n[c]=(n[c]||0)+(+e.sets||e.sets?.length||1)}
 const top=Object.entries(n).sort((a,b)=>b[1]-a[1])[0];return top?CATSCENE[top[0]]:null;
}
function trainScene(){
 const t=today(),h=trainHabit(),A=allTrain(),last=A.at(-1)?.date,ext=S.training.log.filter(e=>e.date===t&&e.kind==='ext').at(-1);
 const k=S.training.live?routineScene(S.training.live.ex)
  :ext?({bici:'spinning',correr:'correr'}[actIco(ext)]||'estirar')
  :trainedOn(t)?'estirar'
  :last&&diffDays(last,t)>=5?'cama'
  :h&&flex(h)&&!hDue(h)?'estirar'
  :routineScene(nextRoutine()?.ex);
 return k?sceneBtn(k,SCTXT[k],'pressbox'):pressScene();
}
function viewTraining(){
 loadCat();
 if(gv==='session'&&S.training.live)return viewSession();
 if(gv?.k==='edit'){const r=S.training.routines.find(r=>r.id===gv.id);if(r)return viewRoutineEdit(r)}
 if(gv?.k==='tabata'&&editing)return viewPresetEdit();
 if(gv?.k==='hist'){const ss=S.training.sessions.find(s=>s.id===gv.id);if(ss)return viewSessionDetail(ss)}
 if(gv?.k==='progs')return viewProgressList();
 if(gv?.k==='prog'&&S.training.sessions.some(s=>s.ex?.some(e=>e.x===gv.id)))return viewProgress(gv.id);
 gv=null;
 const h=trainHabit(),ws=weekStart(),week=allTrain().filter(s=>s.date>=ws).length,w=h&&trainWeek(h);
 const big=w?`<div class="big">${w.d}<small>de ${w.g} ${w.g===1?'día':'días'}</small></div><p style="margin:2px 0 0">${w.d>=w.g?'¡Meta cumplida!':w.g-w.d===1?'Te queda 1':`Te quedan ${w.g-w.d}`}</p>`
  :`<div class="big">${week}<small>${week===1?'entreno':'entrenos'}</small></div><p style="margin:2px 0 0">esta semana</p>`;
 // Entrenar lleva la escena del día; Progreso, el espejo, y Ejercicios, la pizarra.
 if(trMode==='do'){const[n,m]=w?[`${w.d}<small>de ${w.g} ${w.g===1?'día':'días'}</small>`,w.d>=w.g?'¡Meta cumplida!':w.g-w.d===1?'Te queda 1':`Te quedan ${w.g-w.d}`]:[`${week}<small>${week===1?'entreno':'entrenos'}</small>`,''];
  return `<header class="hero"><div class="wrap">${GEAR}<h1 class="vh">Training</h1><div class="presshead"><div><p>Esta semana</p><div class="big">${n}</div></div>${m?`<p class="prpill">${m}</p>`:''}</div>${trainScene()}</div></header>
 <main class="wrap lift">${trSeg()}${viewTrDo()}</main>`}
 return `<header class="hero"><div class="wrap">${GEAR}<div class="row withgear"><div><h1 class="vh">Training</h1><p>${w?'Esta semana':'Training'}</p></div>
  <div style="text-align:right">${big}</div></div>${trMode==='prog'?sceneBtn('espejo','El osezno se mira al espejo y se ve como el oso adulto'):sceneBtn('pizarra','El oso le explica un ejercicio al osezno en la pizarra')}</div></header>
 <main class="wrap lift">${trSeg()}${trMode==='prog'?viewTrProg():trMode==='ex'?viewTrEx():viewTrDo()}</main>`;
}
const ago=d=>{const n=diffDays(d,today());return n<=0?'hoy':n===1?'ayer':n<30?`hace ${n} días`:dmy(d)};
// Última vez que se hizo una rutina, en Grizz o apuntada a mano.
const routineLast=id=>allTrain().filter(s=>s.r===id).at(-1)?.date||null;
// La que toca: de las rutinas en uso (hechas en los últimos 30 días), la que lleva más tiempo sin hacerse.
function nextRoutine(){
 const R=S.training.routines.filter(r=>r.ex.length).map(r=>({r,d:routineLast(r.id)||''})),from=addDays(today(),-30);
 const use=R.filter(x=>x.d>=from),L=use.length?use:R;
 return L.reduce((a,b)=>!a||b.d<a.d?b:a,null)?.r||null;
}
function viewTrDo(){
 const R=S.training.routines,P=S.training.presets,lv=S.training.live,nx=lv?null:nextRoutine();
 const nSets=r=>r.ex.reduce((a,e)=>a+(+e.sets||0),0),exs=r=>`${r.ex.length} ${r.ex.length===1?'ejercicio':'ejercicios'}`,when=r=>{const d=routineLast(r.id);return d?ago(d):'sin estrenar'};
 const row=(name,sub,ed,play)=>`<li class="trrow"><button class="trname" ${ed}><b>${esc(name)}</b><small>${sub}</small></button><button class="tredit" ${ed} aria-label="Editar ${esc(name)}">${PEN}</button><button class="play soft" ${play} aria-label="Empezar ${esc(name)}">${PLAY}</button></li>`;
 return `${viewTrainWeek()}
  ${lv?`<div class="card trnext"><div class="tlabel">Sesión en curso</div><div class="trbig">${esc(lv.name)}</div><p>${lv.ex.reduce((a,e)=>a+e.sets.filter(s=>s.done).length,0)}/${lv.ex.reduce((a,e)=>a+e.sets.length,0)} series · desde las ${new Date(lv.start).toTimeString().slice(0,5)}</p>
   <div class="trgo"><button class="btn" data-gresume="1">Continuar</button></div></div>`
  :nx?`<div class="card trnext"><div class="tlabel">${trainedOn(today())?'La próxima':'Te toca'}</div><div class="trbig">${esc(nx.name||'Rutina')}</div><p>${exs(nx)} · ${nSets(nx)} series · ${when(nx)}</p>
   <div class="trgo"><button class="btn" data-gstart="${nx.id}">Empezar</button><button class="btn alt" data-redit="${nx.id}">Editar</button></div></div>`
  :R.length?'':`<div class="card empty"><svg viewBox="0 0 120 80" fill="none" stroke="var(--acc)" stroke-width="7" stroke-linecap="round"><path d="M30 22v36M16 30v20M90 22v36M104 30v20M30 40h60"/></svg><b style="color:var(--ink)">Crea tu primera rutina</b><br>Elige ejercicios, series y repeticiones. Luego registra cada serie con su peso y Grizz te recordará lo que hiciste la última vez.
   <p style="margin:16px 0 0"><button class="btn" data-rnew="1">Crear rutina</button></p>
   <p style="margin:14px 0 6px;font-size:13px;font-weight:700">O empieza con una plantilla</p>${tplBtns('justify-content:center')}</div>`}
  <div class="card"><div class="hstack" style="justify-content:space-between"><h2 style="margin:0">${nx&&R.length+P.length>1?'Más rutinas':'Mis rutinas'}</h2><button class="btn ghost sm" data-trnew="1">+ Nueva</button></div>
   <ul class="list" style="margin-top:6px">${R.filter(r=>r!==nx).map(r=>row(r.name||'Rutina',`${exs(r)} · ${when(r)}`,`data-redit="${r.id}"`,r.ex.length?`data-gstart="${r.id}"`:'disabled')).join('')}${P.map(p=>row(p.name,`TABATA · ${p.work}/${p.rest} s · ${mmss(totalSecs(p))} min`,`data-edit="${p.id}"`,`data-play="${p.id}"`)).join('')}</ul></div>
  <button class="btn ghost" data-lognew="1" style="width:100%;margin-bottom:12px">+ Apuntar ejercicio de fuera</button>
  ${viewTrainSetup()}`;
}
const tplBtns=(st='')=>`<div class="hstack" style="${st}">${Object.entries(TPL).map(([k,v])=>`<button class="btn ghost sm" data-tpl="${k}">${v.name}</button>`).join('')}</div>`;
function openNewRoutine(){
 const el=document.createElement('div');el.className='sheet';el.id='sheet';
 el.innerHTML=`<div><div class="hstack" style="justify-content:space-between;margin-bottom:12px"><h2 style="margin:0;font:800 24px/1 var(--disp);text-transform:uppercase">Nueva rutina</h2><button class="x" id="sclose" aria-label="Cerrar">×</button></div>
  <button class="opt" data-rnew="1"><span><b>Musculación</b><small>Ejercicios con series, repeticiones y peso.</small></span></button>
  <button class="opt" data-edit="new"><span><b>TABATA</b><small>Temporizador de trabajo y descanso por rondas.</small></span></button>
  <p class="mute" style="font-size:13px;font-weight:700;margin:16px 0 8px">Plantillas de musculación</p>${tplBtns()}</div>`;
 document.body.appendChild(el);
}
function viewTrProg(){
 const L=S.training.sessions,A=allTrain(),t=today(),ws=weekStart(),month=A.filter(s=>s.date.startsWith(t.slice(0,7))).length;
 if(!A.length)return `<div class="card empty"><b style="color:var(--ink)">Aquí verás tu progreso</b><br>Con tu primer entreno aparecerán el calendario, tus récords y la gráfica de cada ejercicio.</div>`;
 return `<div class="card"><h2>Historial</h2>${gymCal()}
   <div class="stats" style="margin-top:14px"><div class="stat"><span>Este mes</span><b>${month}</b><span>${month===1?'entreno':'entrenos'}</span></div><div class="stat"><span>Total</span><b>${A.length}</b><span>${A.length===1?'entreno':'entrenos'}</span></div><div class="stat"><span>Volumen semana</span><b>${fmt(L.filter(s=>s.date>=ws).reduce((a,s)=>a+sessVol(s),0)/1000,1)}</b><span>toneladas</span></div></div>
   <ul class="list" style="margin-top:8px">${A.slice(-6).reverse().map(s=>s.kind?logRow(s):sessRow(s)).join('')}</ul></div>
  ${progressCard()}`;
}
function viewTrEx(){
 const C=S.training.custom;
 return `<button class="exsearch" data-browse="1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>Buscar ejercicio</button>
  <div class="card"><h2>Por músculo</h2><div class="exbody">${bodyMap({},true)}</div><p class="bhint" style="margin-bottom:0">Toca un músculo para ver sus ejercicios.</p></div>
  <div class="card"><h2>Mis ejercicios${C.length?` <span class="sub">${C.length}</span>`:''}</h2>
   ${C.length?`<ul class="list">${C.map(c=>`<li><button class="prow" data-info="${c.id}">${thumb(c.id)}<span class="grow"><b>${esc(c.n)}</b><br><span class="mute" style="font-size:13px">${esc(exTags(c))}</span></span></button></li>`).join('')}</ul>`:'<p class="mute" style="margin:0;font-size:14px">¿Haces alguno que no está en el catálogo? Créalo una vez y lo tendrás siempre para tus rutinas.</p>'}
   <p style="margin:12px 0 0"><button class="btn ghost sm" data-cnew="1">+ Crear ejercicio</button></p></div>`;
}
const viewPresetEdit=()=>subHero(editing==='new'?'Nuevo TABATA':S.training.presets.find(x=>x.id===editing)?.name||'TABATA','Temporizador','')+`<main class="wrap lift"><div class="card">${presetForm()}</div></main>`;
function presetForm(){
 const p=editing&&editing!=='new'?S.training.presets.find(x=>x.id===editing):{name:'',prep:10,work:20,rest:10,rounds:8,sets:1,setRest:60};
 const f=(k,l,min,max)=>`<label>${l}<input type="number" inputmode="numeric" id="p_${k}" value="${p[k]}" min="${min}" max="${max}" required></label>`;
 return `<form id="pform" class="form"><label class="full">Nombre<input id="p_name" value="${esc(p.name)}" maxlength="30" placeholder="p. ej. Cardio, Piernas…" required></label>
  ${f('work','Trabajo (s)',5,600)}${f('rest','Descanso (s)',0,600)}${f('rounds','Rondas',1,50)}${f('sets','Series',1,20)}${f('setRest','Descanso entre series (s)',0,900)}${f('prep','Preparación (s)',0,120)}
  <div class="full hstack"><button class="btn" type="submit">${editing&&editing!=='new'?'Guardar cambios':'Guardar rutina'}</button><button class="btn plain" type="button" id="pcancel">Cancelar</button>${editing&&editing!=='new'?`<button class="btn plain" type="button" id="pdel" style="color:var(--bad)">${delArm===editing?'Confirmar borrado':'Borrar'}</button>`:''}</div></form>`;
}
// motor del temporizador
let T=null,actx=null;
function beep(f=880,d=.12,v=.25){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;o.type='sine';g.gain.setValueAtTime(v,actx.currentTime);g.gain.exponentialRampToValueAtTime(.001,actx.currentTime+d);o.connect(g).connect(actx.destination);o.start();o.stop(actx.currentTime+d)}catch(e){}}
function startTimer(p){
 const ph=[];if(p.prep)ph.push({k:'prep',n:'Prepárate',s:p.prep,c:'var(--prep)'});
 for(let s=1;s<=p.sets;s++){for(let r=1;r<=p.rounds;r++){ph.push({k:'work',n:'¡Dale!',s:p.work,c:'var(--acc)',r,set:s});if(r<p.rounds&&p.rest)ph.push({k:'rest',n:'Descansa',s:p.rest,c:'var(--rest)',r,set:s})}if(s<p.sets&&p.setRest)ph.push({k:'setrest',n:'Pausa larga',s:p.setRest,c:'var(--prep)',set:s})}
 T={p,ph,i:0,left:ph[0].s,run:true,last:performance.now(),lastBeep:null,wl:null};
 try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(e){}
 try{navigator.wakeLock?.request('screen').then(l=>T&&(T.wl=l)).catch(()=>{})}catch(e){}
 const el=document.createElement('div');el.className='timer';el.id='timer';document.body.appendChild(el);
 beep(660,.2);tick();
}
function tick(){
 if(!T)return;const now=performance.now();
 if(T.run){T.left-=(now-T.last)/1000;if(T.guide)guideTick((now-T.last)/1000);
  const sec=Math.ceil(T.left);if(sec<=3&&sec>0&&T.lastBeep!==sec){T.lastBeep=sec;beep(880,.1)}
  if(T.left<=0){T.i++;T.lastBeep=null;if(T.i>=T.ph.length){const p=T.p;finishTimer();if(p.rounds){$('.toast')?.classList.remove('show');cubParty(p.name,`${p.sets*p.rounds} rondas · ${mmss(totalSecs(p))} de trabajo`)}return}T.left+=T.ph[T.i].s;beep(T.ph[T.i].k==='work'?1320:520,.35,.35)}}
 T.last=now;drawTimer();cubTimer($('#timer'),T.ph[T.i].k,T.run,!!T.hold);T.raf=requestAnimationFrame(tick);
}
const SKIP_ICO='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 5v14l9-7zM15 5h3v14h-3z"/></svg>';
function drawTimer(){
 const el=$('#timer');if(!el||!T)return;const c=T.ph[T.i],nx=T.ph[T.i+1];
 const R=48,C=2*Math.PI*R,frac=Math.max(0,T.left/c.s);
 const elapsed=T.ph.slice(0,T.i).reduce((a,b)=>a+b.s,0)+c.s-T.left,tot=T.ph.reduce((a,b)=>a+b.s,0);
 if(!el.dataset.built){
  el.dataset.built='1';
  el.innerHTML=`<div style="text-align:center"><div style="font-weight:700;opacity:.8">${esc(T.p.name)}</div><div class="ph" id="tph"></div></div>
  <div class="tring"><i class="wave"></i><i class="wave"></i><i class="wave"></i><i class="disc"></i><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${R}" fill="none" stroke="currentColor" stroke-opacity=".2" stroke-width="4"/><circle id="tarc" cx="50" cy="50" r="${R}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg><div class="tnum" id="tnum"></div></div>
  <div style="text-align:center"><div class="info" id="tinfo"></div><div class="next" id="tnext" style="margin-top:6px"></div></div>
  <div class="ctl${T.rest||T.guide?' named':''}"><button id="tstop" aria-label="${T.rest?'Saltar descanso':T.guide==='warm'?'Saltar calentamiento':'Terminar'}">${T.rest?SKIP_ICO:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>'}</button>
  <button class="main" id="tpause" aria-label="Pausa"></button>
  <button id="tskip" aria-label="${T.rest||T.hold?'Añadir 15 segundos':'Saltar'}">${T.rest||T.hold?'<b style="font:800 22px/1 var(--disp)">+15</b>':SKIP_ICO}</button>${T.rest?'<label for="tstop">Saltar</label><label for="tpause" id="tplbl"></label><label for="tskip">Segundos</label>':T.guide?`<label for="tstop">${T.guide==='warm'?'Saltar todo':'Terminar'}</label><label for="tpause" id="tplbl"></label><label for="tskip">Siguiente</label>`:''}</div>`;
 }
 const set=(id,v,prop='textContent')=>{const n=document.getElementById(id);if(n&&n[prop]!==v)n[prop]=v};
 el.style.setProperty('--ph',c.c);el.style.setProperty('--phInk',c.k==='work'||c.k==='rest'||T.guide?'var(--accInk)':'var(--ink)');
 el.classList.toggle('paused',!T.run);el.classList.toggle('calm',c.k!=='work');el.classList.toggle('guide',!!T.guide);
 set('tph',c.n);{const n=document.getElementById('tnum'),v=String(Math.max(0,Math.ceil(T.left)));if(n.textContent!==v){n.textContent=v;n.classList.toggle('long',v.length>2);n.classList.remove('tick');void n.offsetWidth;n.classList.add('tick')}}
 document.getElementById('tarc').setAttribute('stroke-dasharray',(C*frac).toFixed(2)+' '+C);
 if(T.guide)drawGuide(set,c,nx,tot-elapsed);
 else if(T.rest){set('tinfo','<span>Siguiente</span>','innerHTML');set('tnext',T.label||'Última serie hecha')}
 else if(T.hold){const e=S.training.live?.ex[T.hold.i];set('tinfo',`<span>Serie ${T.hold.j+1}/${e?.sets.length||1}</span><span>Objetivo ${secTxt(T.ph[1].s)}</span>`,'innerHTML');set('tnext',T.i?'Si paras antes, se apunta lo que aguantes':'Colócate')}
 else{set('tinfo',`<span>Ronda ${c.r||'–'}/${T.p.rounds}</span><span>Serie ${c.set||1}/${T.p.sets}</span><span>${mmss(Math.max(0,tot-elapsed))}</span>`,'innerHTML');
 set('tnext',nx?'Siguiente: '+nx.n.replace('¡','').replace('!','')+' · '+nx.s+'s':'Último intervalo')}
 const ic=T.run?'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>':'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
 const pb=document.getElementById('tpause');if(pb.dataset.run!==String(T.run)){pb.dataset.run=String(T.run);pb.innerHTML=ic;const l=(T.run?'Pausar':'Reanudar')+(T.rest?' descanso':'');pb.setAttribute('aria-label',l);if(T.rest||T.guide)set('tplbl',l)}
}
function stopTimer(){if(!T)return;cancelAnimationFrame(T.raf);try{T.wl?.release()}catch(e){}T=null;$('#timer')?.remove()}
function finishTimer(){if(T.guide){endGuide(true);return}if(T.hold){T.i=1;T.left=0;beep(1320,.2);setTimeout(()=>beep(1760,.4),220);endHold();return}if(T.rest){beep(1320,.25);setTimeout(()=>beep(1760,.35),260);if(T.next){readyHold();return}stopTimer();render();toast('¡A por la siguiente serie!');return}const n=T.p.name,dur=totalSecs(T.p);beep(1320,.2);setTimeout(()=>beep(1320,.2),250);setTimeout(()=>beep(1760,.5),500);stopTimer();
 const e={id:uid(),kind:'tabata',type:n,date:today(),min:Math.max(1,Math.round(dur/60)),at:Date.now()};S.training.log.push(e);save('training');const m=markTrain(e.date);render();toast(`¡${n} completado! ${m||mmss(dur)+' de trabajo.'}`)}

// ---------- musculación ----------
// training.routines → [{id,name,warm,cool,ex:[{x,n,sets,reps,rest,t}]}]   x: 'w<id>' (wger) o 'c<id>' (propio)
//   warm / cool: minutos de calentamiento y estiramiento (0 o sin poner = no hay)
// training.custom   → [{id:'c…',n,c,m:[músculos de wger],t,d}]   los antiguos solo tienen id, n y c
// training.sessions → [{id,r,name,date,start,end,warm,cool,ex:[{x,n,t,sets:[{kg,reps}]}]}]
// t:1 = ejercicio de tiempo: el campo reps guarda segundos.
// training.log      → otros entrenos (TABATA y ejercicio de fuera): ver «entreno semanal»
// training.live     → sesión en curso (sobrevive a recargas y se sincroniza)
let trMode='do'; // apartado de Training: do · prog · ex
let gv=null,gymMonth=null,CAT=null,catP=null;
let gvNext=null,habitNext=null; // qué abrir al cambiar de pestaña desde la otra
const BACK_ICO='‹';
const TPL={
 torso:{name:'Torso',ex:[[73,'Press de banca',4,8,120],[83,'Remo inclinado con barra',4,8,120],[418,'Press militar',3,10,90],[475,'Dominadas',3,8,120],[348,'Elevación lateral con mancuernas',3,12,60],[91,'Curl con barra',3,10,60],[1185,'Extensión de tríceps en polea con cuerda',3,12,60]]},
 pierna:{name:'Pierna',ex:[[615,'Sentadillas',4,8,150],[184,'Peso muerto convencional',3,5,150],[371,'Prensa de piernas',3,10,120],[364,'Curl femoral',3,12,60],[294,'Hip thrust con barra',3,10,90],[146,'Gemelos en prensa',4,15,45]]},
 full:{name:'Full body',ex:[[615,'Sentadillas',3,8,120],[73,'Press de banca',3,8,120],[81,'Remo con mancuernas',3,10,90],[567,'Press militar con mancuernas',3,10,90],[1307,'Plancha frontal',3,45,60]]}
};
function loadCat(){
 if(CAT)return Promise.resolve(CAT);
 return catP||(catP=fetch('data/exercises.json').then(r=>r.ok?r.json():Promise.reject()).catch(()=>null).then(j=>{
  CAT=j&&j.ex?j:{ex:[],muscles:{},cats:{},equip:{},imgBase:''};CAT.by={};for(const e of CAT.ex){CAT.by['w'+e.id]=e;if(TIMED.has('w'+e.id))e.t=1}
  if(tab==='training'&&!T)render();return CAT}));
}
const CATS_ES={10:'Abdomen',8:'Brazos',12:'Espalda',14:'Gemelos',15:'Cardio',11:'Pecho',9:'Piernas',13:'Hombros'};
// Músculos con los ids de wger (los mismos que scripts/fetch-wger.mjs). Los 101-103 son nuestros: wger no los tiene.
const MUS={4:'Pecho',12:'Dorsales',9:'Trapecio',2:'Hombros',1:'Bíceps',13:'Braquial',5:'Tríceps',6:'Abdomen',14:'Oblicuos',3:'Serrato',8:'Glúteos',10:'Cuádriceps',11:'Isquios',7:'Gemelos',15:'Sóleo',101:'Antebrazo',102:'Lumbar',103:'Aductores'};
// Los que se ofrecen en un ejercicio propio: braquial y sóleo van con bíceps y gemelos.
const MUS_PICK=Object.entries(MUS).filter(([k])=>k!=='13'&&k!=='15').sort((a,b)=>a[1].localeCompare(b[1],'es'));
const exInfo=x=>x?.[0]==='c'?S.training.custom.find(c=>c.id===x):CAT?.by[x];
const exName=it=>it.n||exInfo(it.x)?.n||'Ejercicio';
// Ejercicios de tiempo: segundos que se proponen y cómo se escriben.
const isTimed=x=>x?.[0]==='c'?!!exInfo(x)?.t:TIMED.has(x);
const defReps=(x,t)=>t?TIMED.get(x)||30:10;
const secTxt=v=>{const n=Math.round(num(v)||0);return n<60?n+' s':n%60?mmss(n)+' min':n/60+' min'};
const SECS=[15,20,30,45,60,90,120,300,600,1200];
const exImg=x=>{const e=exInfo(x);return e?.i&&CAT?.imgBase?CAT.imgBase+e.i:null};
const thumb=(x,sz=44)=>{const u=exImg(x);return `<span class="thumb" style="width:${sz}px;height:${sz}px">${ico('pesa')}${u?`<img src="${esc(u)}" alt="" loading="lazy" onerror="this.remove()">`:''}</span>`};
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isNaN(n)?null:n};
const kgf=v=>{const n=num(v);return n==null?'–':n.toLocaleString('es-ES',{maximumFractionDigits:2})};
const kgs=v=>v==null||v===''?'':String(v).replace('.',',');
const fold=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const sessVol=ss=>ss.ex.reduce((a,e)=>a+(e.t?[]:e.sets).reduce((b,st)=>b+(num(st.kg)||0)*(num(st.reps)||0),0),0);
const sessTime=ss=>ss.ex.reduce((a,e)=>a+(e.t?e.sets:[]).reduce((b,st)=>b+(num(st.reps)||0),0),0);
const sessSets=ss=>ss.ex.reduce((a,e)=>a+e.sets.length,0);
const dur=ss=>Math.max(1,Math.round((ss.end-ss.start)/6e4));
// Última vez que se hizo x en la misma modalidad (repeticiones o tiempo).
function lastSets(x,t){const L=S.training.sessions;for(let i=L.length-1;i>=0;i--){const e=L[i].ex.find(e=>e.x===x&&!!e.t===!!t);if(e&&e.sets.length)return{sets:e.sets,date:L[i].date}}return null}
function setsTxt(sets,t){
 if(!sets.length)return '';
 const val=t?secTxt:kgf;
 const same=sets.every(s=>s.kg===sets[0].kg&&s.reps===sets[0].reps);
 if(same)return `${sets.length}×${val(sets[0].reps)}${num(sets[0].kg)?' · '+kgf(sets[0].kg)+' kg':''}`;
 if(t)return sets.map(s=>secTxt(s.reps)+(num(s.kg)?' con '+kgf(s.kg)+' kg':'')).join(', ');
 return sets.map(s=>(num(s.kg)?kgf(s.kg)+'×':'')+kgf(s.reps)).join(', ')+(sets.some(s=>num(s.kg))?' kg':'');
}
const dmy=d=>{const x=parse(d);return x.getDate()+' '+MESC[x.getMonth()]};
function weekStart(){const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));return ymd(d)}

function gymCal(){
 const t=today();if(!gymMonth)gymMonth=t.slice(0,7);
 const [Y,M]=gymMonth.split('-').map(Number),first=new Date(Y,M-1,1),days=new Date(Y,M,0).getDate(),off=(first.getDay()+6)%7;
 const by={};for(const s of S.training.sessions)(by[s.date]=by[s.date]||[]).push(s);
 const lg={};for(const e of S.training.log)lg[e.date]=e.id;
 let cells='';for(let i=0;i<off;i++)cells+='<span></span>';
 for(let d=1;d<=days;d++){const k=Y+'-'+pad(M)+'-'+pad(d),ss=by[k];cells+=`<button ${ss?`data-hist="${ss.at(-1).id}"`:lg[k]?`data-log="${lg[k]}"`:'disabled'} class="${ss||lg[k]?'gdone':''} ${k===t?'today':''}">${d}</button>`}
 return `<div class="hstack" style="justify-content:space-between;margin-bottom:10px"><button class="btn plain sm" id="gprev">‹</button><b style="font:800 18px/1 var(--disp);text-transform:uppercase;letter-spacing:.03em">${MES[M-1]} ${Y}</b><button class="btn plain sm" id="gnext" ${gymMonth>=t.slice(0,7)?'disabled style="opacity:.3"':''}>›</button></div>
  <div class="cal gcal">${['L','M','X','J','V','S','D'].map(d=>`<span class="dn">${d}</span>`).join('')}${cells}</div>`;
}
const subHero=(title,sub,right,back='‹ Training')=>`<header class="hero"><div class="wrap"><button class="btn plain sm" id="gback">${back}</button>
  <div class="row" style="margin-top:14px"><div><h1 class="ttl">${esc(title)}</h1>${sub?`<p>${sub}</p>`:''}</div>${right||''}</div></div></header>`;
// ---- calentamiento y estiramiento (movimientos en guide.js) ----
// En la sesión, warm/cool son los minutos elegidos y warmS/coolS los segundos hechos (sin poner = pendiente).
const GUIDE={warm:{n:'Calentamiento',c:'var(--acc)',sub:'Al empezar, con movimientos para los músculos de esta rutina.'},cool:{n:'Estiramiento',c:'var(--rest)',sub:'Al acabar las series, para los músculos que has trabajado.'}};
const GMINS=[3,5,8,10,15],GMAX=30;
function guideMus(ex){
 const n={};for(const e of ex){const x=exInfo(e.x);if(!x)continue;const L=levels(x),w=+e.sets||e.sets?.length||1;for(const k in L)n[k]=(n[k]||0)+L[k]*w}
 return n;
}
const guideMoves=(k,o)=>guidePlan(k,guideMus(o.ex),o[k]*60);
const guideNames=(k,o)=>[...new Set(guideMoves(k,o).map(m=>m.n))].join(' · ');
function guideBody(r,k){
 const v=+r[k]||0;
 return `<div class="hstack" style="justify-content:space-between;flex-wrap:nowrap"><h2>${GUIDE[k].n}</h2>${v?`<label class="gmin"><input data-gmin="${k}" type="number" inputmode="numeric" min="1" max="${GMAX}" value="${v}" aria-label="Minutos de ${GUIDE[k].n.toLowerCase()}"><span>min</span></label>`:''}</div>
  <div class="chips pcats gchips" role="group" aria-label="${GUIDE[k].n}">${[0,...GMINS].map(m=>`<button type="button" class="chip ${v===m?'on':''}" data-gset="${k}:${m}" aria-pressed="${v===m}">${m?m+' min':'Sin '+GUIDE[k].n.toLowerCase()}</button>`).join('')}</div>
  <p class="gmoves">${v&&r.ex.length&&CAT?esc(guideNames(k,r)):GUIDE[k].sub}</p>`;
}
const guideEdit=(r,k)=>`<div class="card gcard" id="g_${k}">${guideBody(r,k)}</div>`;
// Se repinta solo su tarjeta: así no se pierde el toque que saca el foco del campo.
function setGuide(r,k,v){r[k]=v;save('training');const el=$('#g_'+k);if(el)el.innerHTML=guideBody(r,k)}
function guideCard(k){
 const lv=S.training.live;if(!lv[k]||k==='warm'&&lv.ex.some(e=>e.sets.some(s=>s.done)))return '';
 const ok=lv[k+'S']!=null;
 return `<div class="card gcard ${ok?'exdone':''}"><div class="hstack" style="justify-content:space-between;flex-wrap:nowrap"><div><b class="exname">${GUIDE[k].n}</b><p class="gmoves">${ok?'Hecho':lv[k]+' min'+(CAT&&lv.ex.length?' · '+esc(guideNames(k,lv)):'')}</p></div>${ok?`<span class="gok">${ico('check',3)}</span>`:`<button class="btn sm" data-guide="${k}">Empezar</button>`}</div></div>`;
}
function startGuide(k){
 const lv=S.training.live;if(!lv?.[k]||T)return;
 try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(e){}
 loadCat().then(()=>{
  if(T||S.training.live?.id!==lv.id)return;
  const ph=guideMoves(k,S.training.live).map(m=>({...m,k,c:GUIDE[k].c}));
  T={p:{name:GUIDE[k].n,rounds:0,sets:0},ph,i:0,left:ph[0].s,run:true,last:performance.now(),lastBeep:null,wl:null,guide:k,spent:0};
  try{navigator.wakeLock?.request('screen').then(l=>T&&(T.wl=l)).catch(()=>{})}catch(e){}
  const el=document.createElement('div');el.className='timer';el.id='timer';document.body.appendChild(el);
  $('#toast').classList.remove('show');beep(660,.2);tick();
 });
}
// Suma lo hecho de verdad y avisa a mitad de los movimientos que van por lados.
function guideTick(dt){
 T.spent+=dt;const c=T.ph[T.i];
 if(c.side&&!c.half&&T.left<=c.s/2){c.half=true;if(T.left>.5){beep(780,.15);setTimeout(()=>beep(780,.15),200)}}
}
function drawGuide(set,c,nx,rest){
 set('tinfo',`<span>${T.i+1} de ${T.ph.length}</span>${c.side?`<span class="gside${c.half?' on':''}">${c.half?'Cambia de lado':'Primer lado'}</span>`:''}<span>Quedan ${mmss(Math.max(0,Math.ceil(rest)))}</span>`,'innerHTML');
 set('tnext',`<b>${c.d}</b>${nx?'Después: '+nx.n:'Último movimiento'}`,'innerHTML');
}
function endGuide(full){
 const k=T.guide,tot=T.ph.reduce((a,b)=>a+b.s,0),spent=Math.min(tot,Math.round(T.spent)),lv=S.training.live;stopTimer();
 // Parar antes de medio minuto es saltárselo: la tarjeta sigue ahí por si se quiere hacer.
 const ok=full||spent>=30;if(lv&&ok){lv[k+'S']=spent;save('training')}
 render();if(!lv)return;
 if(full){beep(1320,.2);setTimeout(()=>beep(1760,.4),220)}
 if(k==='warm')toast(ok?'¡En calor! A por la primera serie.':'Calentamiento saltado');
 else if(ok&&lv.ex.every(e=>e.sets.every(s=>s.done)))openSmall('¡Todo hecho!',`<p class="mute" style="margin:0 0 16px;font-weight:600">Series y estiramiento completados.</p>
  <button class="btn" id="sfinok" style="width:100%">Terminar entreno</button><button class="btn plain" id="sclose" style="width:100%;margin-top:10px">Ahora no</button>`);
 else if(ok)toast('¡Estiramiento hecho!');
}
function offerCool(){
 const m=S.training.live.cool;
 openSmall('¡Series hechas!',`<p class="mute" style="margin:0 0 16px;font-weight:600">Te quedan ${m} min de estiramiento para acabar.</p>
  <button class="btn" data-guide="cool" style="width:100%">Empezar a estirar</button><button class="btn plain" id="sclose" style="width:100%;margin-top:10px">Ahora no</button>`);
}
function viewRoutineEdit(r){
 return subHero(r.name||'Rutina',`${r.ex.length} ${r.ex.length===1?'ejercicio':'ejercicios'}`,'')+`
 <main class="wrap lift">
  <div class="card"><label class="form" style="display:block"><span class="mute" style="font-size:13px;font-weight:700">Nombre</span><input id="rname" value="${esc(r.name)}" maxlength="30" placeholder="p. ej. Torso A, Pierna…" style="margin-top:4px"></label></div>
  ${guideEdit(r,'warm')}
  ${r.ex.map((e,i)=>`<div class="card"><div class="exhead">${thumb(e.x)}<button class="exname" data-info="${e.x}">${esc(exName(e))}</button>
    <div class="hstack" style="gap:2px"><button class="x" data-rmv="${i}:-1" aria-label="Subir" ${i?'':'disabled style="opacity:.25"'}>↑</button><button class="x" data-rmv="${i}:1" aria-label="Bajar" ${i<r.ex.length-1?'':'disabled style="opacity:.25"'}>↓</button><button class="x" data-rdel="${i}" aria-label="Quitar">×</button></div></div>
   <div class="form f3" style="margin-top:12px"><label>Series<input data-rf="${i}:sets" type="number" inputmode="numeric" min="1" max="20" value="${e.sets}"></label><label>${e.t?'Segundos':'Reps'}<input data-rf="${i}:reps" type="number" inputmode="numeric" min="1" max="${e.t?7200:100}" value="${e.reps}"></label><label>Descanso (s)<input data-rf="${i}:rest" type="number" inputmode="numeric" min="0" max="900" step="15" value="${e.rest}"></label></div>
   <div class="seg tseg" role="group" aria-label="Cómo se mide">${[[0,'Repeticiones'],[1,'Tiempo']].map(([k,l])=>`<button type="button" data-rt="${i}:${k}" class="${+!!e.t===k?'on':''}" aria-pressed="${+!!e.t===k}">${l}</button>`).join('')}</div>
   ${e.t?`<div class="chips pcats tsecs">${SECS.map(s=>`<button type="button" class="chip ${+e.reps===s?'on':''}" data-rs="${i}:${s}">${secTxt(s)}</button>`).join('')}</div>`:''}</div>`).join('')}
  <div class="hstack" style="margin-bottom:12px"><button class="btn" data-pick="routine">+ Añadir ejercicio</button><button class="btn plain" id="gback2">Hecho</button></div>
  ${guideEdit(r,'cool')}
  <div class="card"><div class="hstack"><button class="btn plain sm" data-gstart="${r.id}" ${r.ex.length?'':'disabled style="opacity:.4"'}>Empezar ahora</button><button class="btn plain sm" id="rdelete" style="color:var(--bad)">${delArm===r.id?'Toca otra vez para borrar':'Borrar rutina'}</button></div></div>
 </main>`;
}
const DOTS='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg>';
function viewSession(){
 const lv=S.training.live,done=lv.ex.reduce((a,e)=>a+e.sets.filter(s=>s.done).length,0),tot=lv.ex.reduce((a,e)=>a+e.sets.length,0);
 return subHero(lv.name,`${done}/${tot} series hechas`,`<div><div class="big" id="elapsed"><span>${mmss(Math.floor((Date.now()-lv.start)/1000))}</span></div><button class="gear" data-smenu="all" aria-label="Opciones del entreno">${DOTS}</button></div>`,'‹ Salir (sigue en curso)')+cubTrack(lv.id,done,tot)+`
 <main class="wrap lift">
  ${guideCard('warm')}${lv.ex.map((e,i)=>{const l=lastSets(e.x,e.t),fin=e.sets.length&&e.sets.every(s=>s.done),nx=e.sets.findIndex(s=>!s.done);return `<div class="card ${fin?'exdone':''}"><div class="exhead">${thumb(e.x)}<div><button class="exname" data-info="${e.x}">${esc(exName(e))}</button>
    <div class="mute" style="font-size:13px;font-weight:600">${l?`Última vez (${dmy(l.date)}): ${setsTxt(l.sets,e.t)}`:'Primera vez: apunta tu marca'}${e.rest?` · descanso ${e.rest}s`:''}</div></div><button class="x exmore" data-smenu="${i}" aria-label="Opciones de ${esc(exName(e))}">${DOTS}</button></div>${fin?'':suggestRow(e,i)}
   <div class="sets">${e.sets.map((s,j)=>`<div class="setrow ${s.done?'on':''}"><span class="sn">${j+1}</span>
     <label><input data-sk="${i}:${j}" inputmode="decimal" value="${esc(s.kg)}" placeholder="–" aria-label="Kilos serie ${j+1}"><small>kg</small></label>
     <label><input data-sr="${i}:${j}" inputmode="numeric" value="${esc(s.reps)}" placeholder="–" aria-label="${e.t?'Segundos':'Repeticiones'} serie ${j+1}"><small>${e.t?'seg':'reps'}</small></label>
     <button class="check" data-sdone="${i}:${j}" aria-label="Serie hecha">${ico('check',3)}</button></div>`).join('')}</div>
   ${e.t&&nx>=0?`<button class="btn holdbtn" data-hold="${i}:${nx}"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>Cronometrar serie ${nx+1}</button>`:''}</div>`}).join('')}${guideCard('cool')}
  <div class="card"><button class="btn holdfin" id="sfinish"><span class="hf1">Mantén pulsado para terminar</span><span class="hf2">Sigue pulsando…</span></button>
   <p class="mute" style="margin:10px 0 0;text-align:center;font-size:13px;font-weight:600">${tot-done?`Te ${left1(tot-done)} de ${tot}`:'Todas las series hechas'}</p></div>
 </main>`;
}
const left1=n=>n===1?'queda 1 serie':`quedan ${n} series`;
// Todo lo que cambia el entreno en curso va en un menú, lejos de los botones que se tocan entre serie y serie.
function openSessionMenu(i){
 const lv=S.training.live,e=i==='all'?null:lv?.ex[+i];if(!lv||i!=='all'&&!e)return;
 const o=(at,t,sub,bad)=>`<button class="opt" ${at}${bad?' style="color:var(--bad)"':''}><span><b>${t}</b><small>${sub}</small></span></button>`;
 delArm=null;
 openSmall(e?esc(exName(e)):'Tu entreno',e?
  o(`data-sadd="${i}"`,'Añadir una serie','Con los datos de la última.')
  +(e.sets.length>1&&!e.sets.at(-1).done?o(`data-srm="${i}"`,'Quitar la última serie','Solo en este entreno.'):'')
  +(e.sets.every(s=>s.done)?'':o(`data-swap="${i}"`,'Cambiar ejercicio','Por otro parecido. Tu rutina no cambia.'))
  +(e.sets.some(s=>s.done)?'':o(`data-sexrm="${i}"`,'Quitar ejercicio','Solo en este entreno.',1))
  :o('data-pick="session"','Añadir ejercicio','Solo en este entreno.')+o('id="sdiscard"','Descartar entreno','Se borra lo apuntado hoy.',1));
}
function openSmall(title,body){
 $('#sheet')?.remove();const el=document.createElement('div');el.className='sheet';el.id='sheet';
 el.innerHTML=`<div><div class="hstack" style="justify-content:space-between;flex-wrap:nowrap;margin-bottom:12px"><h2 style="margin:0;font:800 24px/1 var(--disp);text-transform:uppercase">${title}</h2><button class="x" id="sclose" aria-label="Cerrar">×</button></div>${body}</div>`;
 document.body.appendChild(el);
}
// Terminar pide mantener pulsado; si faltan series (o viene del teclado), además pregunta.
function askFinish(ask){
 const lv=S.training.live;if(!lv)return;
 const L=lv.ex.flatMap(e=>e.sets),n=L.filter(s=>!s.done).length;
 if(n===L.length||!n&&!ask)return finishSession();
 openSmall(n?`Te ${left1(n)}`:'¿Terminar entreno?',`<p class="mute" style="margin:0 0 16px;font-weight:600">${n?'Si terminas ahora, se guardan solo las que has hecho.':'Has hecho todas las series.'}</p>
  <button class="btn" id="sclose" style="width:100%">Seguir entrenando</button><button class="btn plain" id="sfinok" style="width:100%;margin-top:10px">Terminar${n?' igualmente':''}</button>`);
}
let hf=null;
const hfStop=()=>{if(hf){clearTimeout(hf.t);hf.b.classList.remove('on');hf=null}};
document.addEventListener('pointerdown',e=>{const b=e.target.closest?.('#sfinish');if(!b||e.button)return;hfStop();b.classList.add('on');
 hf={b,t:setTimeout(()=>{const ok=b.isConnected;hfStop();if(ok){hfStop.at=Date.now();askFinish()}},1000)}});
for(const k of ['pointerup','pointercancel'])document.addEventListener(k,hfStop);
document.addEventListener('pointerout',e=>{if(hf&&e.target.closest?.('#sfinish')&&!hf.b.contains(e.relatedTarget))hfStop()});
document.addEventListener('contextmenu',e=>{if(e.target.closest?.('#sfinish'))e.preventDefault()});
function viewSessionDetail(ss){
 const vol=sessVol(ss),time=sessTime(ss),reps=ss.ex.reduce((a,e)=>a+(e.t?[]:e.sets).reduce((b,s)=>b+(num(s.reps)||0),0),0);
 const fresh=gv.fresh;
 return subHero(ss.name,`${parse(ss.date).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})}`,`<div><div class="big">${dur(ss)}<small>min</small></div>${fresh?'<p style="margin:2px 0 0">¡Entreno completado!</p>':''}</div>`,gv.habit?'‹ Hábito':gv.from?'‹ Volver':undefined)+(fresh?cubDone(`${sessSets(ss)} ${sessSets(ss)===1?'serie':'series'} en ${dur(ss)} min. Ahora come, bebe y descansa, que también cuenta.`,ss.ex.some(e=>prog.beaten(S.training.sessions,ss,e.x,e.t).length)):'')+`
 <main class="wrap lift">
  <div class="card"><div class="stats"><div class="stat"><span>Series</span><b>${sessSets(ss)}</b></div>${reps||!time?`<div class="stat"><span>Repeticiones</span><b>${reps}</b></div><div class="stat"><span>Volumen</span><b>${kgf(Math.round(vol))}</b><span>kg levantados</span></div>`:''}${time?`<div class="stat"><span>Tiempo</span><b>${secTxt(time)}</b><span>en ejercicios de tiempo</span></div>`:''}</div>${ss.warm||ss.cool?`<p class="gmoves">${[['warm','calentamiento'],['cool','estiramiento']].filter(([k])=>ss[k]).map(([k,n])=>`${secTxt(ss[k])} de ${n}`).join(' y ')}</p>`:''}</div>
  ${ss.ex.map(e=>`<div class="card"><div class="exhead">${thumb(e.x)}<button class="exname" data-info="${e.x}">${esc(exName(e))}</button></div>${recordChips(ss,e)}
   <ul class="list" style="margin-top:6px">${e.sets.map((s,j)=>`<li><span class="sn">${j+1}</span><span class="grow"><b>${num(s.kg)?kgf(s.kg)+' kg':'Sin peso'}</b></span><b>${e.t?secTxt(s.reps):kgf(s.reps)+' reps'}</b></li>`).join('')}</ul></div>`).join('')}
  <div class="card"><button class="btn plain sm" id="hdel" style="color:var(--bad)">${delArm===ss.id?'Toca otra vez para borrar':'Borrar este entreno'}</button></div>
 </main>`;
}

// récords, gráfica y sugerencias por ejercicio (cálculos en progress.js)
let pgM=null,pgR=0;
const UP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
const HOLD='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 9h12M6 15h12"/></svg>';
const CUP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v6a4 4 0 01-8 0zM8 6H4c0 3 1.5 5 4 5M16 6h4c0 3-1.5 5-4 5M12 14v5M8 20h8"/></svg>';
function suggestFor(e){
 const goal=S.training.routines.find(r=>r.id===S.training.live?.r)?.ex.find(q=>q.x===e.x);
 return prog.suggest(prog.history(S.training.sessions,e.x,e.t),{t:e.t,goal:goal&&!!goal.t===!!e.t?goal:null,info:exInfo(e.x),n:e.sets.length});
}
function suggestRow(e,i){
 const g=suggestFor(e);if(!g)return '';
 return `<div class="sug ${g.dir==='up'?'go':''}"><span class="sugi">${g.dir==='up'?UP:HOLD}</span><div><b>Hoy: ${prog.setsText(g.sets,e.t)}</b><span>${g.why}</span></div>${e.sug===e.x?'<span class="sugok">Puesto</span>':`<button class="btn sm" data-sug="${i}">Usar</button>`}</div>`;
}
// Aviso al marcar una serie que supera la mejor de siempre.
function recToast(e,st){
 const r=prog.setRecord(prog.history(S.training.sessions,e.x,e.t),e.sets.filter(s=>s.done&&s!==st),st,e.t);
 if(r)toast(`¡Récord! ${r} en ${exName(e)}`);
}
function recordChips(ss,e){
 const B=prog.beaten(S.training.sessions,ss,e.x,e.t);
 return B.length?`<div class="recs"><span class="recl">${CUP}Récord</span>${B.map(r=>`<span class="chip">${r.m.rec}: ${r.m.txt(r.v)}</span>`).join('')}</div>`:'';
}
function progressRow(o){
 const H=prog.history(S.training.sessions,o.x,o.t),m=prog.metrics(H,o.t)[0],P=prog.series(H,m),b=prog.best(P);
 const v=P.slice(-12).map(p=>p.v),lo=Math.min(...v),hi=Math.max(...v),X=i=>4+i/(v.length-1)*56,Y=q=>hi===lo?14:24-(q-lo)/(hi-lo)*20;
 const sp=v.length>1?`<svg class="pspark" viewBox="0 0 64 28" aria-hidden="true"><polyline points="${v.map((q,i)=>X(i).toFixed(1)+','+Y(q).toFixed(1)).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="60" cy="${Y(v.at(-1)).toFixed(1)}" r="3.5" fill="var(--acc)"/></svg>`:'';
 return `<li><button class="prow" data-prog="${o.x}">${thumb(o.x)}<span class="grow"><b>${esc(exName({x:o.x,n:o.name}))}</b><br><span class="mute" style="font-size:13px;font-weight:600">${o.n} ${o.n===1?'vez':'veces'} · ${dmy(o.date)}</span></span>${sp}<b class="pbest">${m.txt(b.v)}</b></button></li>`;
}
function progressCard(){
 const A=prog.exercises(S.training.sessions);if(!A.length)return '';
 return `<div class="card"><h2>Récords y progreso</h2><ul class="list">${A.slice(0,4).map(progressRow).join('')}</ul>${A.length>4?`<p style="margin:10px 0 0"><button class="btn plain sm" id="gprogs">Ver los ${A.length} ejercicios</button></p>`:''}</div>`;
}
function viewProgressList(){
 const A=prog.exercises(S.training.sessions);
 return subHero('Récords y progreso',`${A.length} ${A.length===1?'ejercicio':'ejercicios'}`,'')+`<main class="wrap lift"><div class="card"><ul class="list">${A.map(progressRow).join('')}</ul></div></main>`;
}
// Datos de la gráfica visible: los usan la vista, el dibujo y el globo al tocar.
function progressData(x){
 const o=prog.exercises(S.training.sessions).find(o=>o.x===x),H=prog.history(S.training.sessions,x,o.t),Ms=prog.metrics(H,o.t),m=Ms.find(m=>m.k===pgM)||Ms[0];
 const all=prog.series(H,m),from=pgR?addDays(today(),-pgR):'';
 return{o,H,Ms,m,all,pts:all.filter(p=>p.date>=from)};
}
function viewProgress(x){
 const{o,H,Ms,m,all}=progressData(x),span=diffDays(H[0].date,today()),ch=all.length>1?all.at(-1).v-all[0].v:null;
 return subHero(exName({x,n:o.name}),`${o.n} ${o.n===1?'vez':'veces'} · última: ${dmy(o.date)}`,'','‹ Volver')+`
 <main class="wrap lift">
  <div class="card"><h2>Récords</h2><div class="stats">${Ms.map(q=>{const b=prog.best(prog.series(H,q));return `<div class="stat"><span>${q.rec}</span><b>${q.txt(b.v)}</b><span>${dmy(b.date)}</span></div>`}).join('')}</div></div>
  <div class="card"><h2>Evolución</h2><div class="seg pgseg">${Ms.map(q=>`<button data-pgm="${q.k}" class="${q===m?'on':''}">${q.l}</button>`).join('')}</div>
   ${span>90?`<div class="seg pgseg" style="margin-top:8px">${[[90,'3 meses'],[365,'1 año'],[0,'Todo']].map(([v,l])=>`<button data-pgr="${v}" class="${pgR===v?'on':''}">${l}</button>`).join('')}</div>`:''}
   <div class="fig pgfig" id="pgfig"></div>
   <p class="mute" style="margin:8px 0 0;font-size:14px;font-weight:600">${ch==null?'Cuando lo repitas verás aquí la curva.':ch?`${ch>0?'+':'−'}${m.txt(Math.abs(ch))} desde la primera vez`:'Igual que la primera vez'}${m.k==='rm'?'. El 1RM es el peso que podrías levantar una sola vez, estimado con tus series de hasta 12 reps.':m.k==='vol'?'. El volumen es peso × repeticiones de todas las series.':''}</p></div>
  <div class="card"><h2>Sesiones</h2><ul class="list">${H.slice(-20).reverse().map(h=>`<li data-hist="${h.id}" style="cursor:pointer"><span class="mute" style="font-weight:700;width:58px">${dmy(h.date)}</span><b class="grow">${prog.setsText(h.sets,o.t)}</b></li>`).join('')}</ul></div>
 </main>`;
}
function drawProgress(){
 const el=$('#pgfig');if(!el||gv?.k!=='prog')return;
 const{m,pts}=progressData(gv.id);
 if(!pts.length){el.innerHTML='<p class="empty">Sin sesiones en este periodo</p>';return}
 const W=el.clientWidth,H=el.clientHeight,g={l:46,r:16,t:26,b:26},time=m.k==='sec'||m.k==='stot';
 let lo=Math.min(...pts.map(p=>p.v)),hi=Math.max(...pts.map(p=>p.v));const pv=Math.max(m.k==='kg'||m.k==='rm'?2:1,(hi-lo)*.15);lo=Math.max(0,lo-pv);hi+=pv;
 const step=(time?[1,5,10,15,30,60,120,300,600,1200]:[1,2,5,10,20,50,100,200,500,1000,2000,5000]).find(s=>(hi-lo)/s<=5)||10000;
 const a=pts[0].at,b=pts.at(-1).at,x=p=>b===a?(g.l+W-g.r)/2:g.l+8+(p.at-a)/(b-a)*(W-g.l-g.r-16),y=v=>g.t+(hi-v)/(hi-lo)*(H-g.t-g.b);
 let s='';
 for(let v=Math.ceil(lo/step)*step;v<=hi;v+=step)s+=`<line x1="${g.l}" x2="${W-g.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${g.l-8}" y="${y(v)+4}" text-anchor="end">${time&&hi>=60?mmss(v):fmt(v,0)}</text>`;
 const nT=b===a?0:Math.min(3,Math.max(1,Math.round((b-a)/864e5))),far=b-a>300*864e5;
 for(let i=0;i<=nT;i++){const at=nT?a+(b-a)*i/nT:a,D=new Date(at);s+=`<text x="${x({at})}" y="${H-6}" text-anchor="${!nT?'middle':i===0?'start':i===nT?'end':'middle'}">${far?MESC[D.getMonth()]+' '+String(D.getFullYear()).slice(2):D.getDate()+' '+MESC[D.getMonth()]}</text>`}
 if(pts.length>1)s+=`<path class="draw" pathLength="1" d="${pts.map((p,i)=>(i?'L':'M')+x(p).toFixed(1)+','+y(p.v).toFixed(1)).join('')}" fill="none" stroke="var(--acc)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
 if(pts.length<=40)s+=pts.map(p=>`<circle cx="${x(p)}" cy="${y(p.v)}" r="4" fill="var(--acc)" stroke="var(--card)" stroke-width="2"/>`).join('');
 const top=prog.best(pts),tx=x(top);
 s+=`<circle cx="${tx}" cy="${y(top.v)}" r="7" fill="var(--acc)" stroke="var(--card)" stroke-width="3"/><text class="pglab" x="${tx}" y="${y(top.v)-13}" text-anchor="${tx<g.l+40?'start':tx>W-60?'end':'middle'}">${m.txt(top.v)}</text>`;
 el.innerHTML=`<svg role="img" aria-label="${m.rec}: evolución por sesión">${s}<line class="pgx" y1="${g.t}" y2="${H-g.b}" stroke="var(--mute)" visibility="hidden"/></svg><div class="pgtip" hidden></div>`;
 const tip=el.querySelector('.pgtip'),cx=el.querySelector('.pgx');
 el.onpointermove=el.onpointerdown=ev=>{const px=ev.clientX-el.getBoundingClientRect().left,p=pts.reduce((q,p)=>Math.abs(x(p)-px)<Math.abs(x(q)-px)?p:q);
  tip.innerHTML=`<b>${m.txt(p.v)}</b> ${dmy(p.date)}`;tip.hidden=false;tip.style.left=Math.max(0,Math.min(W-tip.offsetWidth,x(p)-tip.offsetWidth/2))+'px';
  cx.setAttribute('x1',x(p));cx.setAttribute('x2',x(p));cx.setAttribute('visibility','visible')};
 el.onpointerleave=ev=>{if(ev.pointerType!=='mouse')return;tip.hidden=true;cx.setAttribute('visibility','hidden')};
}
const progRO=new ResizeObserver(()=>drawProgress());

// selector de ejercicios (hoja inferior)
// pickFor: 'routine' | 'session' | {swap:i} (cambiar el ejercicio i del entreno en curso)
let pickFor=null,pickCat=0,pickQ='',pickView='body',pickMus=null,pickEq=0;
const pickSwap=()=>pickFor?.swap!=null?S.training.live?.ex[pickFor.swap]:null;
const browsing=()=>pickFor==='browse';  // catálogo abierto desde Ejercicios: se mira, no se añade
const pickList=()=>browsing()?[]:(pickFor==='routine'?S.training.routines.find(r=>r.id===gv?.id):S.training.live)?.ex||[];
function openPicker(target){
 pickFor=target;pickQ='';pickCat=0;pickMus=null;pickEq=0;
 const sw=pickSwap();
 const el=document.createElement('div');el.className='sheet';el.id='sheet';
 el.innerHTML=`<div class="picker"><div class="hstack" style="justify-content:space-between;margin-bottom:12px"><h2 style="margin:0;font:800 24px/1 var(--disp);text-transform:uppercase">${sw?'Cambiar ejercicio':browsing()?'Ejercicios':'Añadir ejercicio'}</h2><button class="x" id="sclose" aria-label="Cerrar">×</button></div>
  ${sw?`<p class="swfrom">En lugar de <b>${esc(exName(sw))}</b>${sw.sets.some(s=>s.done)?'. Las series que ya has hecho se guardan.':''}</p>`:`<div class="seg pview">${[['body','Cuerpo'],['list','Lista']].map(([k,l])=>`<button class="${pickView===k?'on':''}" data-pview="${k}">${l}</button>`).join('')}</div>`}
  <input id="pq" type="search" placeholder="Buscar: press, sentadilla, remo…" autocomplete="off">
  <div class="chips pcats" id="pcats">${[[0,'Todos'],['t','Por tiempo'],...Object.entries(CATS_ES),['c','Propios']].map(([k,l])=>`<button class="chip ${String(pickCat)===String(k)?'on':''}" data-pcat="${k}">${l}</button>`).join('')}</div>
  <div id="pbody"></div>
  <div class="chips pcats" id="peq"></div>
  <ul class="list plist" id="plist"></ul>
  <button class="btn ghost" data-cnew="1" style="width:100%;margin-top:12px">+ Crear ejercicio propio</button>
  <p class="mute" style="font-size:12px;margin:12px 0 0">Catálogo e imágenes de <a href="https://wger.de" target="_blank" rel="noopener" style="color:inherit">wger.de</a> (CC-BY-SA 4.0).</p></div>`;
 document.body.appendChild(el);loadCat().then(drawPicker);
}
const exTags=e=>[...new Set([e.t&&'Por tiempo',CATS_ES[e.c],...(e.m||[]).map(m=>MUS[m])])].filter(Boolean).join(' · ');
const pickPool=()=>[...S.training.custom.map(c=>({...c,x:c.id,own:1})),...(CAT?.ex||[]).map(e=>({...e,x:'w'+e.id}))];
// Parecido entre dos ejercicios por músculos (0 = ninguno en común). Sin músculos, misma categoría.
function alike(a,b){
 const A=levels(a),B=levels(b),ks=new Set([...Object.keys(A),...Object.keys(B)]);
 const main=Object.keys(A).filter(k=>A[k]===2);
 if(!main.length)return a.c===b.c?.1:0;
 if(!Object.keys(B).length)return a.c===b.c?.05:0;
 if(!main.some(k=>B[k]===2))return 0;
 let lo=0,hi=0;for(const k of ks){lo+=Math.min(A[k]||0,B[k]||0);hi+=Math.max(A[k]||0,B[k]||0)}
 return lo/hi+(a.c===b.c?.15:0);
}
function drawPicker(){
 const ul=$('#plist');if(!ul)return;
 const q=fold(pickQ.trim()),words=q.split(/\s+/).filter(Boolean),sw=pickSwap(),body=!sw&&pickView==='body';
 const onBody=body&&!pickMus&&!words.length;                       // eligiendo músculo: aún no hay lista
 $('#pcats').hidden=body||!!sw;
 const list=pickList(),pb=$('#pbody');
 if(onBody){
  const lv={};for(const it of list){const e=exInfo(it.x);if(e)for(const k in MUSCLES)if(works(e,k)===2)lv[k]=1}
  pb.innerHTML=`${bodyMap(lv,true)}<p class="bhint">Toca un músculo para ver sus ejercicios.${Object.keys(lv).length?` <span><i></i>Ya en ${pickFor==='session'?'este entreno':'esta rutina'}</span>`:''}</p>
   <div class="chips bnames">${Object.entries(MUSCLES).map(([k,m])=>`<button class="chip" data-pmus="${k}">${m.n}</button>`).join('')}</div>`;
 }
 let res=[];
 if(!onBody){
  res=pickPool().filter(e=>words.every(w=>fold(e.n).includes(w)));
  if(sw){
   const from=exInfo(sw.x)||{n:sw.n},used=new Set(list.map(e=>e.x));
   res=res.filter(e=>!used.has(e.x)).map(e=>({...e,s:alike(from,e)})).filter(e=>words.length||e.s>0).sort((a,b)=>b.s-a.s||(!!b.i)-(!!a.i));
  }else if(body&&pickMus){
   // Primero los que lo trabajan de verdad y, entre ellos, con foto y más centrados en ese músculo.
   res=res.map(e=>({...e,s:works(e,pickMus)})).filter(e=>e.s).sort((a,b)=>b.s-a.s||(b.own||0)-(a.own||0)||(!!b.i)-(!!a.i)||(a.m?.length||0)-(b.m?.length||0));
  }else res=res.filter(e=>body||(pickCat==='c'?e.own:pickCat==='t'?e.t:!pickCat||String(e.c)===String(pickCat)))
   .sort((a,b)=>(b.own||0)-(a.own||0)||(!!b.i)-(!!a.i)||(q?fold(a.n).indexOf(words[0])-fold(b.n).indexOf(words[0]):0));
  // Material: solo el que aparece en estos ejercicios, del más al menos usado.
  const eq={};for(const e of res)for(const k of e.e||[])eq[k]=(eq[k]||0)+1;
  if(pickEq&&!eq[pickEq])eq[pickEq]=0;
  $('#peq').innerHTML=Object.keys(eq).length>1||pickEq?[[0,'Todo el material'],...Object.entries(eq).sort((a,b)=>b[1]-a[1]).map(([k])=>[k,CAT?.equip?.[k]||'Otro'])].map(([k,l])=>`<button class="chip ${String(pickEq)===String(k)?'on':''}" data-peq="${k}">${esc(l)}</button>`).join(''):'';
  if(pickEq)res=res.filter(e=>e.e?.some(k=>String(k)===String(pickEq)));
  pb.innerHTML=body&&pickMus?`<button class="bsel" data-pmus="" aria-label="Elegir otro músculo">${bodyMap({[pickMus]:2})}<span class="grow"><b>${MUSCLES[pickMus].n}</b><span class="mute">${res.length} ${res.length===1?'ejercicio':'ejercicios'}</span></span><span class="bback">Otro músculo</span></button>`:'';
 }
 $('#peq').hidden=onBody||!$('#peq').innerHTML;ul.hidden=onBody;if(onBody)return;
 const added=new Set(list.map(e=>e.x)),mus=body&&pickMus,first2=mus?res.findIndex(e=>e.s===1):-1;
 ul.innerHTML=res.slice(0,mus?200:sw?40:80).map((e,i)=>`${i===first2?`<li class="psep">${i?'También lo trabajan, como secundario':'Lo trabajan como secundario'}</li>`:''}<li><button class="pinfo" data-info="${e.x}" aria-label="Ver ${esc(e.n)}">${thumb(e.x,52)}</button><button class="prow" ${browsing()?'data-info':'data-padd'}="${e.x}"><span class="grow"><b>${esc(e.n)}</b><br><span class="mute" style="font-size:13px">${esc((mus||sw)&&e.e?.length?[e.t&&'Por tiempo',...e.e.map(k=>CAT?.equip?.[k])].filter(Boolean).join(' · '):exTags(e))}${e.own?' · propio':''}</span></span>${browsing()?'':`<span class="padd ${added.has(e.x)?'on':''}">${added.has(e.x)?'✓':sw?'⇄':'+'}</span>`}</button></li>`).join('')
  ||`<li class="mute" style="justify-content:center;padding:20px">${!CAT?'Cargando catálogo…':pickEq?'Nada con ese material. Prueba con otro.':'Nada por aquí. Créalo con el botón de abajo.'}</li>`;
}
// Cambia un ejercicio del entreno en curso. Las series ya hechas se quedan en el
// original y el nuevo entra detrás con las que faltaban. La rutina no se toca.
function swapExercise(i,x){
 const lv=S.training.live,old=lv?.ex[i];if(!old)return;
 const info=exInfo(x),n=info?.n||'Ejercicio',done=old.sets.filter(s=>s.done),left=Math.max(1,old.sets.length-done.length),t=isTimed(x)?1:0,l=lastSets(x,t);
 const reps=+!!old.t===t&&old.sets.at(-1)?.reps||defReps(x,t); // no mezclar segundos y repeticiones
 const nw={x,n,t,rest:old.rest,sets:Array.from({length:left},(_,j)=>{const p=l?.sets[j]||l?.sets.at(-1);return{kg:kgs(p?.kg),reps:kgs(p?.reps??reps),done:false}})};
 if(done.length){old.sets=done;lv.ex.splice(i+1,0,nw)}else lv.ex[i]=nw;
 $('#sheet2')?.remove();$('#sheet')?.remove();save('training');render();toast('Cambiado por '+n);
}
function addExercise(x){
 if(pickFor?.swap!=null)return swapExercise(pickFor.swap,x);
 const info=exInfo(x),n=info?.n||'Ejercicio',t=isTimed(x)?1:0,reps=defReps(x,t);
 if(pickFor==='session'){const lv=S.training.live;if(!lv)return;const l=lastSets(x,t);lv.ex.push({x,n,t,rest:t?60:90,sets:Array.from({length:3},(_,j)=>{const p=l?.sets[j]||l?.sets.at(-1);return{kg:kgs(p?.kg),reps:kgs(p?.reps??reps),done:false}})})}
 else{const r=S.training.routines.find(r=>r.id===gv?.id);if(!r)return;r.ex.push({x,n,t,sets:3,reps,rest:t?60:90})}
 save('training');render();drawPicker();toast(n+' añadido');
}
function openExInfo(x){
 const e=exInfo(x)||{n:'Ejercicio'},u=exImg(x),own=x[0]==='c';
 const el=document.createElement('div');el.className='sheet';el.id='sheet2';
 el.innerHTML=`<div>${u?`<div class="exhero"><img src="${esc(u)}" alt="${esc(e.n)}" onerror="this.parentNode.remove()"></div>`:''}<div class="hstack" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0;font:800 26px/1 var(--disp);text-transform:uppercase">${esc(e.n)}</h2><button class="x" id="s2close" aria-label="Cerrar">×</button></div>
  <div class="chips">${[e.t&&'Por tiempo',CATS_ES[e.c],...(e.e||[]).map(q=>CAT?.equip?.[q])].filter(Boolean).map(c=>`<span class="chip">${esc(c)}</span>`).join('')}</div>
  ${Object.keys(levels(e)).length?`<div class="binfo">${bodyMap(levels(e))}</div>`:''}
  ${e.m?.length||e.m2?.length?`<p style="margin:12px 0 0;font-size:14px"><b>Músculos:</b> ${esc((e.m||[]).map(m=>MUS[m]).join(', '))}${e.m2?.length?`<span class="mute"> · secundarios: ${esc(e.m2.map(m=>MUS[m]).join(', '))}</span>`:''}</p>`:''}
  ${e.d?`<p style="margin:12px 0 0;font-size:15px;line-height:1.55">${esc(e.d)}</p>`:''}
  ${(()=>{const t=isTimed(x),a=lastSets(x,t),l=a||lastSets(x,!t);return l?`<p class="mute" style="margin:12px 0 0;font-size:14px;font-weight:600">Última vez (${dmy(l.date)}): ${setsTxt(l.sets,a?t:!t)}</p>${gv?.k==='prog'?'':`<p style="margin:12px 0 0"><button class="btn ghost sm" data-prog="${x}">Ver récords y progreso</button></p>`}`:''})()}
  ${own?exInfo(x)?`<div class="hstack" style="margin-top:18px"><button class="btn" data-cedit="${x}">Editar</button><button class="btn plain" data-cdel="${x}" style="color:var(--bad)">Borrar</button></div>`:'<p class="mute" style="font-size:13px;margin:14px 0 0">Ejercicio propio que ya borraste.</p>':`<p class="mute" style="font-size:12px;margin:14px 0 0">Fuente: <a href="https://wger.de/es/exercise/${x.slice(1)}/view/" target="_blank" rel="noopener" style="color:inherit">wger.de</a>${e.a?' · imagen de '+esc(e.a):''} (CC-BY-SA 4.0)</p>`}
  ${$('#plist')&&!browsing()?`<button class="btn" data-padd2="${x}" style="width:100%;margin-top:16px">${pickSwap()?'Cambiar por este':'Añadir ejercicio'}</button>`:''}</div>`;
 document.body.appendChild(el);
}
// --- ejercicio propio: crear o editar (hoja inferior) ---
let cf=null;
function openCustomEx(id,name=''){
 const c=id&&S.training.custom.find(c=>c.id===id);
 cf={id:c?id:null,t:c?.t?1:0,m:new Set(c?.m||[])};
 $('#sheet2')?.remove();
 const el=document.createElement('div');el.className='sheet';el.id='sheet2';
 el.innerHTML=`<div><form id="cform"><div class="hstack" style="justify-content:space-between;margin-bottom:14px"><h2 style="margin:0;font:800 26px/1 var(--disp);text-transform:uppercase">${c?'Editar ejercicio':'Nuevo ejercicio'}</h2><button type="button" class="x" id="s2close" aria-label="Cerrar">×</button></div>
  <div class="form"><label class="full">Nombre<input id="cname" maxlength="40" value="${esc(c?.n??name)}" placeholder="p. ej. Paseo del granjero" autocomplete="off" required></label>
  <div class="full"><span class="flab">Se mide por</span><div class="seg tseg" id="ctype">${[[0,'Repeticiones'],[1,'Tiempo']].map(([k,l])=>`<button type="button" data-ct="${k}" class="${cf.t===k?'on':''}" aria-pressed="${cf.t===k}">${l}</button>`).join('')}</div></div>
  <label class="full">Grupo<select id="ccat">${Object.entries(CATS_ES).map(([k,l])=>`<option value="${k}" ${+k===c?.c?'selected':''}>${l}</option>`).join('')}</select></label>
  <div class="full"><span class="flab">Músculos que trabaja</span><div class="chips cmus">${MUS_PICK.map(([k,l])=>`<button type="button" class="chip ${cf.m.has(+k)?'on':''}" data-cm="${k}" aria-pressed="${cf.m.has(+k)}">${l}</button>`).join('')}</div></div>
  <label class="full">Notas (opcional)<textarea id="cdesc" maxlength="600" rows="3" placeholder="Cómo se hace, material, ajustes de la máquina…">${esc(c?.d||'')}</textarea></label>
  <button class="btn full" type="submit">${c?'Guardar cambios':$('#plist')&&!browsing()?'Crear y añadir':'Crear ejercicio'}</button></div></form></div>`;
 document.body.appendChild(el);if(!c&&!name)$('#cname').focus();
}
function saveCustomEx(){
 const n=$('#cname').value.trim();if(!n||!cf)return;
 const C=S.training.custom;
 if(C.some(c=>c.id!==cf.id&&fold(c.n)===fold(n))){toast('Ya tienes un ejercicio con ese nombre');return}
 const v={n,c:+$('#ccat').value,m:[...cf.m],t:cf.t,d:$('#cdesc').value.trim()};
 let c=C.find(c=>c.id===cf.id);const isNew=!c;
 if(c){Object.assign(c,v);
  // El nombre se guarda también en rutinas e historial: se cambia en todos.
  for(const L of [...S.training.routines,...S.training.sessions,S.training.live])for(const e of L?.ex||[])if(e.x===c.id)e.n=n}
 else{c={id:'c'+uid(),...v};C.push(c)}
 cf=null;$('#sheet2')?.remove();
 if(isNew&&$('#plist')&&!browsing()){addExercise(c.id);return}
 save('training');render();drawPicker();toast(isNew?n+' guardado en Mis ejercicios':'Ejercicio actualizado');
}
function newRoutine(tpl){
 const t=tpl&&TPL[tpl];
 const r={id:uid(),name:t?t.name:'',ex:t?t.ex.map(([id,n,sets,reps,rest])=>({x:'w'+id,n,t:isTimed('w'+id)?1:0,sets,reps,rest})):[]};
 S.training.routines.push(r);save('training');animNext=true;gv={k:'edit',id:r.id,isNew:!t};delArm=null;render();window.scrollTo(0,0);
 if(t)toast('Plantilla '+t.name+' añadida. Ajústala a tu gusto.');else setTimeout(()=>$('#rname')?.focus(),300);
}
function leaveEdit(){
 const r=S.training.routines.find(r=>r.id===gv?.id);
 if(r){if(!r.ex.length&&!r.name.trim()){S.training.routines=S.training.routines.filter(x=>x!==r);save('training')}else if(!r.name.trim()){r.name='Rutina '+S.training.routines.length;save('training')}}
 gv=null;
}
function startSession(id){
 const r=S.training.routines.find(r=>r.id===id);if(!r||!r.ex.length)return;
 if(S.training.live&&(S.training.live.warmS!=null||S.training.live.ex.some(e=>e.sets.some(s=>s.done)))){gv='session';animNext=true;render();toast('Ya tienes un entreno en curso: termínalo o descártalo');return}
 S.training.live={id:uid(),r:r.id,name:r.name,start:Date.now(),warm:+r.warm||0,cool:+r.cool||0,ex:r.ex.map(e=>{const l=lastSets(e.x,e.t);return{x:e.x,n:exName(e),t:e.t?1:0,rest:+e.rest||0,sets:Array.from({length:Math.max(1,+e.sets||1)},(_,j)=>{const p=l?.sets[j]||l?.sets.at(-1);return{kg:kgs(p?.kg),reps:kgs(p?.reps??e.reps),done:false}})}})};
 save('training');trMode='do';gv='session';animNext=true;delArm=null;
 if(location.hash!=='#training')location.hash='training';else{render();window.scrollTo(0,0)}
 startGuide('warm');
}
function nextSetLabel(only){
 const lv=S.training.live;for(const e of only?[only]:lv.ex){const j=e.sets.findIndex(s=>!s.done);if(j>=0){const s=e.sets[j];return `${exName(e)} · serie ${j+1}${num(s.kg)?' · '+kgf(s.kg)+' kg':''}${e.t?' · '+secTxt(s.reps):' × '+kgf(s.reps)}`}}return null;
}
function finishSession(){
 const lv=S.training.live;
 const ex=lv.ex.map(e=>({x:e.x,n:exName(e),t:e.t?1:0,sets:e.sets.filter(s=>s.done).map(s=>({kg:num(s.kg)??'',reps:num(s.reps)??0}))})).filter(e=>e.sets.length);
 if(!ex.length){toast('Marca al menos una serie, o descarta el entreno');return}
 const ss={id:lv.id,r:lv.r,name:lv.name,date:ymd(new Date(lv.start)),start:lv.start,end:Date.now(),...(lv.warmS>=30&&{warm:lv.warmS}),...(lv.coolS>=30&&{cool:lv.coolS}),ex};
 S.training.sessions.push(ss);S.training.live=null;save('training');const wk=markTrain(ss.date);
 const prs=ex.filter(e=>prog.beaten(S.training.sessions,ss,e.x,e.t).length).length;
 gv={k:'hist',id:ss.id,fresh:true};animNext=true;delArm=null;render();window.scrollTo(0,0);
 beep(1320,.2);setTimeout(()=>beep(1760,.4),220);
 toast((prs?`¡Entreno guardado! Has batido récords en ${prs} ${prs===1?'ejercicio':'ejercicios'}.`:!sessVol(ss)&&sessTime(ss)?`¡Entreno guardado! ${secTxt(sessTime(ss))} de trabajo.`:`¡Entreno guardado! ${kgf(Math.round(sessVol(ss)))} kg levantados.`)+(wk?' '+wk:''));
}
// Serie de un ejercicio de tiempo: 5 s para colocarse y cuenta atrás. Al llegar a
// cero, o al parar antes, se apuntan los segundos aguantados y empieza el descanso.
function startHold(i,j){
 const e=S.training.live?.ex[i],st=e?.sets[j],secs=Math.round(num(st?.reps)||0);
 if(!st)return;if(secs<1){toast('Apunta los segundos');return}
 if(T)stopTimer();
 T={p:{name:exName(e),rounds:0,sets:0},ph:[{k:'prep',n:'Prepárate',s:5,c:'var(--prep)'},{k:'work',n:'¡Aguanta!',s:secs,c:'var(--acc)'}],i:0,left:5,run:true,last:performance.now(),lastBeep:null,wl:null,hold:{i,j}};
 try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(e){}
 try{navigator.wakeLock?.request('screen').then(l=>T&&(T.wl=l)).catch(()=>{})}catch(e){}
 const el=document.createElement('div');el.className='timer';el.id='timer';document.body.appendChild(el);
 beep(660,.2);tick();
}
function endHold(){
 const {i,j}=T.hold,w=T.ph[1],held=T.i===0?0:Math.min(w.s,Math.round(w.s-Math.max(0,T.left)));
 const e=S.training.live?.ex[i],st=e?.sets[j];stopTimer();
 if(!st||held<1){render();return}
 st.reps=String(held);st.done=true;save('training');render();afterSet(e,true);recToast(e,st);
}
// Siguiente serie pendiente de un ejercicio de tiempo, si tiene segundos que cronometrar.
function nextHold(e){
 const i=S.training.live?.ex.indexOf(e)??-1,j=e.sets.findIndex(s=>!s.done);
 return e.t&&i>=0&&j>=0&&Math.round(num(e.sets[j].reps)||0)>0?{i,j}:null;
}
// held: la serie se acaba de cronometrar, así que se sigue en pantalla completa hasta la siguiente.
function afterSet(e,held){
 beep(990,.1,.15);const nx=nextHold(e),lbl=nextSetLabel(nx&&e);
 if(lbl&&e.rest>0){startRest(e.rest,lbl,nx);if(held)$('#timer').classList.add('cont')}
 else if(nx&&held)startRest(0,lbl,nx);
 else if(!lbl&&S.training.live.cool&&S.training.live.coolS==null)offerCool();
 else if(!lbl)toast('¡Todas las series hechas! Ya puedes terminar el entreno.');
}
// Descanso terminado (o saltado) en un ejercicio de tiempo: el círculo pasa a ser el
// botón que arranca la siguiente serie. Espera sin límite, no empieza sola.
function readyHold(){
 const {i,j}=T.next,e=S.training.live?.ex[i],st=e?.sets[j],el=$('#timer');cancelAnimationFrame(T.raf);
 if(!st||!el){stopTimer();render();return}
 T.run=false;T.ready=true;
 el.classList.remove('paused','calm');el.classList.add('ready','cont');el.style.setProperty('--ph','var(--rest)');el.style.setProperty('--phInk','var(--accInk)');
 el.innerHTML=`<div style="text-align:center"><div style="font-weight:700;opacity:.8">${esc(exName(e))}</div><div class="ph">¡Vamos!</div></div>
  <div class="tring"><i class="wave"></i><i class="wave"></i><i class="wave"></i><button class="tgo" id="tgo" aria-label="Ir a por la serie ${j+1}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><span>Ir a por la</span><b>Serie ${j+1}</b></button></div>
  <div style="text-align:center"><div class="info"><span>Serie ${j+1}/${e.sets.length}</span><span>Objetivo ${secTxt(st.reps)}</span></div><div class="next" style="margin-top:6px">Toca el círculo para empezar</div></div>
  <button class="tback" id="tstop">Volver al entreno</button>`;
 cubTimer(el,'prep',true,false);
}
function startRest(secs,label,next){
 if(T)stopTimer();
 T={p:{name:'Descanso',rounds:0,sets:0},ph:[{k:'rest',n:'Descansa',s:secs,c:'var(--rest)'}],i:0,left:secs,run:true,last:performance.now(),lastBeep:null,wl:null,rest:true,label,next};
 try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(e){}
 try{navigator.wakeLock?.request('screen').then(l=>T&&(T.wl=l)).catch(()=>{})}catch(e){}
 const el=document.createElement('div');el.className='timer';el.id='timer';document.body.appendChild(el);tick();
}
setInterval(()=>{const el=document.querySelector('#elapsed span');if(el&&S.training.live)el.textContent=mmss(Math.floor((Date.now()-S.training.live.start)/1000))},1000);

// ---------- nutrición ----------
// nutrition.prof   → {sex:'h'|'m', age, act, aim}   datos para calcular el objetivo
// nutrition.custom → {kcal,p,c,f} objetivo puesto a mano (null = calculado)
// nutrition.foods  → alimentos propios [{id:'c…',s,n,b,k,p,c,f,sv:[ración,g],bc}]
// nutrition.days   → {'AAAA-MM-DD': {de:[…],co:[…],me:[…],ce:[…],sn:[…]}}
//   cada alimento apuntado: {id,n,b,g,k,p,c,f,s,sv}: k/p/c/f por 100 g, g = gramos,
//   s = origen (g12 básico, off:<código> Open Food Facts, c… propio)
const MEALS=[['de','Desayuno'],['co','Comida'],['me','Merienda'],['ce','Cena'],['sn','Snacks']];
const mealName=m=>(MEALS.find(x=>x[0]===m)||MEALS[0])[1];
const ACTS=[[1.2,'Sedentario','sin ejercicio'],[1.375,'Ligero','1-3 días/semana'],[1.55,'Moderado','3-5 días/semana'],[1.725,'Alto','6-7 días/semana'],[1.9,'Muy alto','entreno duro + trabajo físico']];
const AIMS=[['lose1','Perder rápido','−1 kg/semana',-1000],['lose','Perder peso','−0,5 kg/semana',-500],['lose2','Perder suave','−0,25 kg/semana',-250],['keep','Mantener','',0],['gain','Ganar músculo','+0,25 kg/semana',250]];
const MAC=[['p','Proteína','var(--acc)'],['c','Carbohidratos','var(--acc2)'],['f','Grasa','var(--fat)']];
const BARCODE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 8V5.5A1.5 1.5 0 015.5 4H8M16 4h2.5A1.5 1.5 0 0120 5.5V8M20 16v2.5a1.5 1.5 0 01-1.5 1.5H16M8 20H5.5A1.5 1.5 0 014 18.5V16M8 8v8M11 8v8M14 8v8M17 8v8"/></svg>';
let nDate=null,nDetOpen=null,GEN=null,genP=null,nView='diario',nMonth=null;
const nDay=()=>nDate||today();
function loadGen(){
 if(GEN)return Promise.resolve(GEN);
 return genP||(genP=fetch('data/foods.json').then(r=>r.ok?r.json():Promise.reject()).catch(()=>null).then(j=>{
  GEN=(j?.foods||[]).map(([s,n,k,p,c,f,svn,svg,cat])=>({s,n,k,p,c,f,sv:[svn,svg],cat}));
  if($('#flist'))drawFoods();return GEN}));
}
const r1=v=>Math.round((+v||0)*10)/10;
const iv=(it,k)=>(+it[k]||0)*(+it.g||0)/100;
function mealTot(arr){const t={k:0,p:0,c:0,f:0};for(const it of arr||[])for(const k in t)t[k]+=iv(it,k);return t}
function dayTot(d){const D=S.nutrition.days[d]||{},t={k:0,p:0,c:0,f:0};for(const[m]of MEALS){const x=mealTot(D[m]);for(const k in t)t[k]+=x[k]}return t}
const lastKg=()=>{const a=wSeries();return a.length?a.at(-1).v:null};
// Objetivo: Mifflin-St Jeor × actividad ± el ajuste del objetivo. Proteína por kilo, 27 % grasa, resto carbohidratos.
function autoGoal(){
 const pr=S.nutrition.prof,w=lastKg(),h=S.weight.height,a=+pr.age;
 const missing=[!w&&'peso',!h&&'altura',!a&&'edad'].filter(Boolean);
 if(missing.length)return{kcal:2000,p:120,c:243,f:60,mode:'default',missing};
 const bmr=10*w+6.25*h-5*a+(pr.sex==='m'?-161:5),tdee=bmr*(+pr.act||1.55),aim=AIMS.find(x=>x[0]===pr.aim)||AIMS[2];
 const kcal=Math.max(pr.sex==='m'?1200:1400,Math.round((tdee+aim[3])/10)*10);
 const p=Math.round(w*(aim[3]<0?2:1.8)),f=Math.round(kcal*.27/9),c=Math.max(0,Math.round((kcal-p*4-f*9)/4));
 return{kcal,p,c,f,mode:'auto',tdee:Math.round(tdee)};
}
const nGoal=()=>S.nutrition.custom?{...S.nutrition.custom,mode:'custom'}:autoGoal();
function dayLabel(d){const t=today();if(d===t)return 'Hoy';if(d===addDays(t,-1))return 'Ayer';const x=parse(d);return ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'][x.getDay()]+' '+x.getDate()+' '+MESC[x.getMonth()]}
// Raciones: "1 huevo" → "2 × huevo"; si la ración ya dice los gramos ("125 g") no se repiten.
const svOne=sv=>/\d/.test(sv[0].replace(/^1\s+/,''))?sv[0]:sv[0].replace(/^1\s+/,'');
const svLabel=(sv,n)=>n===1?(/\d\s*(g|ml)\b/i.test(sv[0])?sv[0]:sv[0]+' ('+kgf(sv[1])+' g)'):(n===.5?'½':String(n).replace('.',','))+' × '+svOne(sv);
function qtyTxt(it){
 const g=+it.g||0,sv=it.sv;
 if(sv&&sv[1]>0){const n=g/sv[1];if(Math.abs(n*2-Math.round(n*2))<.01&&n>0&&n<=10)return svLabel(sv,Math.round(n*2)/2)}
 return kgf(g)+' g';
}
function kcalRing(eaten,goal){
 const R=52,C=2*Math.PI*R,p=goal?Math.min(1,eaten/goal):0,over=eaten>goal;
 return `<svg class="kring" viewBox="0 0 128 128"><circle cx="64" cy="64" r="${R}" fill="none" stroke="var(--card2)" stroke-width="12"/><circle cx="64" cy="64" r="${R}" fill="none" stroke="${over?'var(--bad)':'var(--acc)'}" stroke-width="12" stroke-linecap="round" class="ringfill" stroke-dasharray="${(C*p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 64 64)"/><text x="64" y="66" text-anchor="middle" style="fill:var(--ink);font:800 34px 'Barlow Condensed',sans-serif">${Math.round(eaten)}</text><text x="64" y="86" text-anchor="middle">de ${goal} kcal</text></svg>`;
}
const nSeg=()=>`<div class="seg trseg">${[['diario','Diario'],['hist','Historial']].map(([k,l])=>`<button data-nv="${k}" class="${nView===k?'on':''}">${l}</button>`).join('')}</div>`;
// Historial: últimos 7 días contra el objetivo, balance frente al gasto y calendario con las kcal de cada día.
const nState=(k,goal)=>!k?'':k>goal*1.1?'over':k<goal*.9?'under':'ok';
function viewNutriHist(){
 const t=today(),g=nGoal(),days=S.nutrition.days,kc=d=>days[d]?dayTot(d).k:0;
 const wk=Array.from({length:7},(_,i)=>addDays(t,i-6)),logged=wk.filter(d=>days[d]);
 const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
 const a7=avg(logged.map(kc)),p7=avg(logged.map(d=>dayTot(d).p));
 const m30=Array.from({length:30},(_,i)=>addDays(t,-i)).filter(d=>days[d]),ok30=m30.filter(d=>nState(kc(d),g.kcal)==='ok').length;
 const A=autoGoal(),tdee=A.tdee,bal=tdee&&logged.length?logged.reduce((s,d)=>s+kc(d)-tdee,0):null;
 let streak=0;for(let d=days[t]?t:addDays(t,-1);days[d];d=addDays(d,-1))streak++;
 // Cambio real de la báscula en la misma semana: último registro hasta hace 7 días (o el primero de la semana) contra el último.
 const ws=wSeries(),wEnd=ws.at(-1),wStart=wEnd&&([...ws].reverse().find(x=>x.d<=addDays(t,-7))||ws.find(x=>x.d>=addDays(t,-7)));
 const real=wEnd&&wStart&&wStart.d<wEnd.d&&wEnd.d>=addDays(t,-7)?{v:wEnd.v-wStart.v,from:wStart.d,to:wEnd.d}:null;
 const W=320,H=150,top=Math.max(g.kcal*1.3,...wk.map(kc)),y=v=>H-24-(v/top)*(H-44),bw=28,gx=i=>18+i*((W-36)/7)+((W-36)/7-bw)/2;
 const bars=wk.map((d,i)=>{const k=kc(d),st=nState(k,g.kcal),x=gx(i),yy=y(k);return `<rect class="nbar" x="${x}" y="${yy.toFixed(1)}" width="${bw}" height="${Math.max(0,H-24-yy).toFixed(1)}" rx="7" fill="${st==='over'?'var(--bad)':st==='ok'?'var(--acc)':'var(--acc2)'}" ${k?'':'opacity="0"'}/>${k?`<text x="${x+bw/2}" y="${(yy-6).toFixed(1)}" text-anchor="middle" style="font-size:11px;fill:var(--ink);font-weight:700">${Math.round(k)}</text>`:''}<text x="${x+bw/2}" y="${H-6}" text-anchor="middle" style="${d===t?'fill:var(--ink);font-weight:800':''}">${['D','L','M','X','J','V','S'][parse(d).getDay()]}</text>`}).join('');
 const chart=`<svg class="nweek" viewBox="0 0 ${W} ${H}"><line x1="10" x2="${W-10}" y1="${y(g.kcal).toFixed(1)}" y2="${y(g.kcal).toFixed(1)}" stroke="var(--ink)" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="5 4"/>${bars}</svg>`;
 if(!nMonth)nMonth=t.slice(0,7);
 const [Y,M]=nMonth.split('-').map(Number),first=new Date(Y,M-1,1),dim=new Date(Y,M,0).getDate(),off=(first.getDay()+6)%7;
 let cells='';for(let i=0;i<off;i++)cells+='<span></span>';
 for(let d=1;d<=dim;d++){const k=Y+'-'+pad(M)+'-'+pad(d),v=kc(k),st=nState(v,g.kcal);cells+=`<button data-nday="${k}" class="${st} ${k===t?'today':''}" ${k>t?'disabled':''}><b>${d}</b><small>${v?Math.round(v):''}</small></button>`}
 return `<header class="hero"><div class="wrap">${GEAR}<div class="row withgear"><div><h1 class="vh">Nutrición</h1><p>Últimos 7 días</p></div>
  <div style="text-align:right"><div class="big">${a7!=null?Math.round(a7):'–'}<small>kcal</small></div><p style="margin:2px 0 0">${a7!=null?'media diaria':'sin registros esta semana'}</p></div></div></div></header>
 <main class="wrap lift">${nSeg()}
  <div class="card"><h2>Esta semana <span class="sub">${logged.length}/7 días apuntados</span></h2>${chart}
   <div class="hstack mute nleg"><span><i style="background:var(--acc)"></i>en objetivo (±10 %)</span><span><i style="background:var(--acc2)"></i>por debajo</span><span><i style="background:var(--bad)"></i>por encima</span><span><i class="dash"></i>objetivo ${g.kcal} kcal</span></div>
   ${bal!=null?`<div class="nbal ${bal<0?'down':'up'}"><span class="nlab">Según calorías</span><b>${bal<0?'−':'+'}${fmt(Math.abs(bal)/7700,2)} kg</b><span>Balance de los días apuntados frente a tu gasto (~${tdee} kcal/día): ${bal<0?'−':'+'}${Math.abs(Math.round(bal)).toLocaleString('es-ES')} kcal. Estimación según lo que comes.</span>
    <div class="nreal">${real?`<b class="${real.v<0?'down':real.v>0?'up':''}">${sgn(real.v)} kg</b><span>Báscula (Peso): ${dmy(real.from)} → ${dmy(real.to)}. El peso diario baila con el agua y la sal: fíate de la tendencia de varias semanas.</span>`:`<span>Registra tu peso en "Peso" al menos dos veces en la semana para compararlo con la báscula.</span>`}</div></div>`:`<p class="mute" style="font-size:13px;margin:12px 0 0">Completa tus datos en Diario → Objetivo diario para ver tu balance frente a lo que gastas.</p>`}</div>
  <div class="card"><div class="stats">
   <div class="stat"><span>Proteína media</span><b>${p7!=null?Math.round(p7):'–'} g</b><span>objetivo ${g.p} g</span></div>
   <div class="stat"><span>En objetivo</span><b>${ok30}/${m30.length}</b><span>días (30 d)</span></div>
   <div class="stat"><span>Racha</span><b>${streak} ${streak===1?'día':'días'}</b><span>apuntando seguido</span></div>
  </div></div>
  <div class="card"><div class="hstack" style="justify-content:space-between;margin-bottom:10px"><button class="btn plain sm" id="nmprev">‹</button><b style="font:800 18px/1 var(--disp);text-transform:uppercase;letter-spacing:.03em">${MES[M-1]} ${Y}</b><button class="btn plain sm" id="nmnext" ${nMonth>=t.slice(0,7)?'disabled style="opacity:.3"':''}>›</button></div>
   <div class="cal ncal">${['L','M','X','J','V','S','D'].map(d=>`<span class="dn">${d}</span>`).join('')}${cells}</div>
   <p class="mute" style="font-size:13px;margin:12px 0 0">Toca un día para ver lo que comiste. Los colores comparan con tu objetivo actual.</p></div>
 </main>`;
}
function viewNutri(){
 loadGen();
 if(nView==='hist')return viewNutriHist();
 const d=nDay(),t=today(),g=nGoal(),tot=dayTot(d),left=Math.round(g.kcal-tot.k),D=S.nutrition.days[d]||{},Y=S.nutrition.days[addDays(d,-1)]||{};
 return `<header class="hero"><div class="wrap">${GEAR}<div class="row withgear"><div><h1 class="vh">Nutrición</h1>
   <div class="dnav"><button data-nd="-1" aria-label="Día anterior">‹</button><b>${dayLabel(d)}</b><button data-nd="1" aria-label="Día siguiente" ${d>=t?'disabled':''}>›</button></div></div>
  <div style="text-align:right"><div class="big">${Math.abs(left)}<small>kcal</small></div><p style="margin:2px 0 0">${left>=0?'te quedan':'por encima del objetivo'}</p></div></div>${sceneBtn('salmon','El oso cocina salmón y el osezno espera con el plato')}</div></header>
 <main class="wrap lift">${nSeg()}
  <div class="card"><div class="nsum">${kcalRing(tot.k,g.kcal)}<div class="macs">${MAC.map(([k,l,col])=>{const v=tot[k],gg=g[k]||0,pc=gg?Math.min(100,v/gg*100):0;
   return `<div class="mac"><div class="hstack"><b class="grow">${l}</b><span><b>${Math.round(v)}</b><span class="mute"> / ${gg} g</span></span></div><div class="prog"><i style="width:${pc.toFixed(0)}%;background:${v>gg*1.1&&gg?'var(--bad)':col}"></i></div></div>`}).join('')}</div></div>
   ${g.mode==='default'?`<p class="mute" style="font-size:13px;margin:12px 0 0">Objetivo provisional de 2000 kcal. Añade tu ${g.missing.join(', ').replace(/, ([^,]*)$/,' y $1')} abajo para calcular el tuyo.</p>`:''}</div>
  ${MEALS.map(([m,l])=>{const arr=D[m]||[],mt=mealTot(arr),ya=Y[m]||[];return `<div class="card meal"><div class="mhead"><h2>${l}</h2><span class="mk">${arr.length?Math.round(mt.k)+' kcal':''}</span><button class="madd" data-nadd="${m}" aria-label="Añadir a ${l}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button></div>
   ${arr.length?`<ul class="list nlist">${arr.map((it,i)=>`<li><button class="nit" data-nit="${m}:${i}"><span class="grow"><b>${esc(it.n)}</b><span class="mute">${esc([it.b,qtyTxt(it)].filter(Boolean).join(' · '))}</span></span><b>${Math.round(iv(it,'k'))}</b></button></li>`).join('')}</ul>
    <div class="mmac mute">P ${Math.round(mt.p)} g · C ${Math.round(mt.c)} g · G ${Math.round(mt.f)} g</div>`
   :ya.length?`<button class="linkbtn" data-ncopy="${m}">↻ Repetir ${l.toLowerCase()} de ${d===t?'ayer':'el día anterior'} · ${Math.round(mealTot(ya).k)} kcal</button>`:''}</div>`}).join('')}
  ${goalCard(g)}
 </main>`;
}
function goalCard(g){
 const N=S.nutrition,pr=N.prof,w=lastKg(),A=autoGoal(),open=nDetOpen??g.mode==='default';
 const ci=(id,l,v,ph)=>`<label>${l}<input id="${id}" type="number" inputmode="numeric" min="0" max="9999" value="${v??''}" placeholder="${ph}"></label>`;
 return `<div class="card"><h2>Objetivo diario <span class="sub">${g.kcal} kcal</span></h2>
  <div class="chips">${MAC.map(([k,l])=>`<span class="chip">${l} ${g[k]} g</span>`).join('')}${g.mode==='auto'?`<span class="chip">gastas ~${g.tdee} kcal</span>`:''}${g.mode==='custom'?'<span class="chip">puesto a mano</span>':''}</div>
  <details class="ndet" id="ndet" ${open?'open':''}><summary>Calcular con mis datos</summary>
  <div class="form" style="margin-top:12px">
   <label>Sexo<select id="nsex"><option value="h" ${pr.sex!=='m'?'selected':''}>Hombre</option><option value="m" ${pr.sex==='m'?'selected':''}>Mujer</option></select></label>
   <label>Edad<input id="nage" type="number" inputmode="numeric" min="14" max="99" value="${pr.age??''}" placeholder="años"></label>
   <label>Altura (cm)<input id="wh" type="number" inputmode="numeric" value="${S.weight.height??''}" placeholder="cm"></label>
   <label>Peso<input value="${w?fmt(w)+' kg':''}" placeholder="regístralo en Peso" disabled></label>
   <label class="full">Actividad<select id="nact">${ACTS.map(([v,l,s])=>`<option value="${v}" ${+pr.act===v?'selected':''}>${l} · ${s}</option>`).join('')}</select></label>
   <label class="full">Objetivo<select id="naim">${AIMS.map(([k,l,s])=>`<option value="${k}" ${pr.aim===k?'selected':''}>${l}${s?' · '+s:''}</option>`).join('')}</select></label>
  </div>
  <p class="mute" style="font-size:13px;margin:16px 0 6px;font-weight:700">O ponlo a mano</p>
  <div class="form f4">${ci('nck','kcal',N.custom?.kcal,A.kcal)}${ci('ncp','Prot. g',N.custom?.p,A.p)}${ci('ncc','Carb. g',N.custom?.c,A.c)}${ci('ncf','Grasa g',N.custom?.f,A.f)}</div>
  ${N.custom?'<p style="margin:12px 0 0"><button class="btn plain sm" id="nauto">Volver al cálculo automático</button></p>':''}
  <p class="mute" style="font-size:12px;margin:12px 0 0">Fórmula de Mifflin-St Jeor según tu actividad. Es una estimación: ajústala si en unas semanas tu peso no va hacia donde quieres.</p></details></div>`;
}
function setCustom(){
 const v=id=>{const n=num($('#'+id)?.value);return n>0?Math.round(n):null};
 const kcal=v('nck');
 if(!kcal){S.nutrition.custom=null}
 else{const A=autoGoal(),p=v('ncp')??A.p,f=v('ncf')??Math.round(kcal*.27/9),c=v('ncc')??Math.max(0,Math.round((kcal-p*4-f*9)/4));S.nutrition.custom={kcal,p,c,f}}
 save('nutrition');render();
}

// --- añadir alimentos (hoja inferior) ---
let fsMeal='de',fsTab='rec',fsQ='',offRes=null,offQ='',offBusy=false,offErr='',fsItems=[];
function nHistory(){
 const days=Object.keys(S.nutrition.days).sort().reverse().slice(0,90),seen=new Map();
 for(const d of days){const D=S.nutrition.days[d];for(const[m]of MEALS)for(const it of [...(D[m]||[])].reverse()){const key=it.s||fold(it.n);const e=seen.get(key);if(e)e.cnt++;else seen.set(key,{...it,cnt:1})}}
 const all=[...seen.values()];
 return{rec:all.slice(0,40),freq:all.filter(x=>x.cnt>1).sort((a,b)=>b.cnt-a.cnt).slice(0,30)};
}
function openFoodSheet(meal){
 fsMeal=meal||'de';fsQ='';offRes=null;offErr='';
 const H=nHistory();fsTab=H.rec.length?'rec':S.nutrition.foods.length?'mine':'gen';
 $('#sheet')?.remove();
 const el=document.createElement('div');el.className='sheet';el.id='sheet';
 el.innerHTML=`<div class="picker"><div class="hstack" style="justify-content:space-between;margin-bottom:10px"><h2 style="margin:0;font:800 24px/1 var(--disp);text-transform:uppercase">Añadir alimento</h2><button class="x" id="sclose" aria-label="Cerrar">×</button></div>
  <div class="chips pcats" id="fmeals">${MEALS.map(([m,l])=>`<button class="chip ${m===fsMeal?'on':''}" data-fsm="${m}">${l}</button>`).join('')}</div>
  <form id="fsform" class="fsearch"><input id="fq" type="search" placeholder="Buscar: yogur, pan, Hacendado…" autocomplete="off" enterkeyhint="search"><button type="button" class="btn ghost scanbtn" id="fscan" aria-label="Escanear código de barras">${BARCODE}</button></form>
  <div class="chips pcats" id="ftabs"></div>
  <ul class="list plist" id="flist"></ul>
  <details class="pcustom" id="fcdet"><summary>Crear alimento propio</summary><div id="fcwrap">${customForm()}</div></details>
  <p class="mute" style="font-size:12px;margin:12px 0 0">Productos de <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener" style="color:inherit">Open Food Facts</a> (ODbL). Básicos: valores medios orientativos.</p></div>`;
 document.body.appendChild(el);loadGen();drawFoods();el.querySelector('#fmeals .on')?.scrollIntoView({inline:'center',block:'nearest'});
}
function foodLine(f){
 const g=f.g||f.sv?.[1]||100;
 return [f.b,f.g?qtyTxt(f):f.sv?svLabel(f.sv,1):'100 g',Math.round(f.k*g/100)+' kcal'].filter(Boolean).join(' · ');
}
function drawFoods(){
 const ul=$('#flist'),tabs=$('#ftabs');if(!ul)return;
 const H=nHistory(),mine=S.nutrition.foods,q=fold(fsQ.trim()),words=q.split(/\s+/).filter(Boolean);
 fsItems=[];const row=(f,opt={})=>{const i=fsItems.push(f)-1;return `<li><button class="prow" data-fpick="${i}"><span class="grow"><b>${esc(f.n)}</b><br><span class="mute" style="font-size:13px">${esc(foodLine(f))}</span></span>${opt.quick?`<span class="padd" data-fquick="${i}" aria-label="Añadir ${esc(qtyTxt(f))}">+</span>`:''}</button>${opt.del?`<button class="x" data-fdel="${esc(f.id)}" aria-label="Borrar alimento">×</button>`:''}</li>`};
 const head=t=>`<li class="fhead">${t}</li>`;
 const empty=t=>`<li class="mute" style="justify-content:center;padding:18px;text-align:center">${t}</li>`;
 if(words.length){
  tabs.hidden=true;
  const match=f=>words.every(w=>fold(f.n+' '+(f.b||'')).includes(w)),seen=new Set(),loc=[];
  for(const f of [...mine,...H.rec,...(GEN||[])]){const k=f.s||fold(f.n);if(seen.has(k)||!match(f))continue;seen.add(k);loc.push(f)}
  let h=loc.length?head('En Grizz')+loc.slice(0,25).map(f=>row(f,{quick:!!f.g})).join(''):'';
  h+=head('Open Food Facts');
  if(offBusy)h+=empty('Buscando en Open Food Facts…');
  else if(offRes&&offQ===fsQ.trim())h+=offRes.length?offRes.map(f=>row(f)).join(''):empty('Sin resultados. Prueba con otras palabras o la marca.');
  else h+=`<li style="border:0;padding:8px 0"><button class="btn ghost" id="offgo" style="width:100%">Buscar «${esc(fsQ.trim())}» en Open Food Facts</button></li>`;
  if(offErr)h+=empty(esc(offErr));
  ul.innerHTML=h;return;
 }
 tabs.hidden=false;
 tabs.innerHTML=[['rec','Recientes'],['freq','Frecuentes'],['mine','Mis alimentos'],['gen','Básicos']].map(([k,l])=>`<button class="chip ${fsTab===k?'on':''}" data-ftab="${k}">${l}</button>`).join('');
 if(fsTab==='rec')ul.innerHTML=H.rec.map(f=>row(f,{quick:1})).join('')||empty('Aquí aparecerá lo que vayas apuntando, para añadirlo en dos toques.');
 else if(fsTab==='freq')ul.innerHTML=H.freq.map(f=>row(f,{quick:1})).join('')||empty('Lo que más repitas aparecerá aquí.');
 else if(fsTab==='mine')ul.innerHTML=mine.map(f=>row(f,{del:1})).join('')||empty('Crea tus alimentos y recetas abajo, o escanea un producto que no esté en Open Food Facts.');
 else{const g=GEN||[];let cat='',h='';for(const f of g){if(f.cat!==cat){cat=f.cat;h+=head(esc(cat))}h+=row(f)}ul.innerHTML=h||empty('Cargando…')}
}
// Open Food Facts: búsqueda de texto (Search-a-licious y, si falla, la búsqueda clásica de la web española).
// Límite de la API: 10 búsquedas por minuto, así que solo se busca al pulsar.
const OFF_FIELDS='code,product_name,product_name_es,brands,nutriments,serving_quantity,serving_size';
const otxt=v=>typeof v==='string'?v:Array.isArray(v)?otxt(v[0]):v&&typeof v==='object'?otxt(v.es||v.main||Object.values(v)[0]):'';
function offFood(p){
 const n=p.nutriments||{};let k=n['energy-kcal_100g'];if((k==null||k==='')&&n.energy_100g!=null)k=n.energy_100g/4.184;
 const name=(otxt(p.product_name_es)||otxt(p.product_name)||'').trim();if(!name||k==null||k===''||isNaN(+k))return null;
 const sq=+p.serving_quantity;
 return{s:'off:'+p.code,bc:p.code,n:name,b:(otxt(p.brands)||'').split(',')[0].trim(),k:r1(k),p:r1(n.proteins_100g),c:r1(n.carbohydrates_100g),f:r1(n.fat_100g),sv:sq>0&&sq<3000?[(otxt(p.serving_size)||'1 ración').slice(0,30),r1(sq)]:null};
}
async function getJSON(u){const r=await fetch(u);if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;throw e}return r.json()}
async function offSearch(q){
 const e=encodeURIComponent;let hits=null,err=null;
 try{hits=(await getJSON(`https://search.openfoodfacts.org/search?q=${e(q)}&langs=es&page_size=30&fields=${OFF_FIELDS}`)).hits}catch(x){err=x}
 if(!hits?.length){try{hits=(await getJSON(`https://es.openfoodfacts.org/cgi/search.pl?search_terms=${e(q)}&search_simple=1&action=process&json=1&page_size=30&fields=${OFF_FIELDS}`)).products}catch(x){err=x}}
 if(!hits&&err)throw err;
 const out=[],seen=new Set();for(const p of hits||[]){const f=offFood(p);if(f&&!seen.has(f.s)){seen.add(f.s);out.push(f)}}return out;
}
function runOff(){
 const q=fsQ.trim();if(q.length<2||offBusy)return;
 offBusy=true;offErr='';offQ=q;drawFoods();
 offSearch(q).then(r=>{offRes=r}).catch(e=>{offRes=null;offErr=e.status===429||e.status===503?'Open Food Facts va saturado. Espera un minuto y vuelve a probar.':'No se pudo buscar en Open Food Facts. ¿Tienes conexión?'}).finally(()=>{offBusy=false;drawFoods()});
}
async function onCode(code){
 code=String(code||'').replace(/\D/g,'');if(code.length<6)return toast('Código no válido');
 const own=S.nutrition.foods.find(f=>f.bc===code);if(own)return openQty(own,fsMeal);
 const rec=nHistory().rec.find(f=>f.s==='off:'+code);if(rec)return openQty(rec,fsMeal);
 toast('Buscando el producto…');
 try{
  let p=null;try{p=(await getJSON(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${OFF_FIELDS}`)).product}catch(e){if(e.status!==404)throw e}
  const f=p&&offFood({...p,code});
  if(f)return openQty(f,fsMeal);
  const n=p?(otxt(p.product_name_es)||otxt(p.product_name)):'';
  openCustom({n,b:p?otxt(p.brands).split(',')[0]:'',bc:code});
  toast(p?'Este producto no tiene calorías en Open Food Facts: apúntalas de la etiqueta':'Producto no encontrado: créalo con los datos de la etiqueta');
 }catch(e){toast('No se pudo buscar el producto. ¿Tienes conexión?')}
}
function openCustom(pre){
 if(!$('#sheet'))openFoodSheet(fsMeal);
 const w=$('#fcwrap'),d=$('#fcdet');if(!w)return;
 w.innerHTML=customForm(pre);d.open=true;setTimeout(()=>{d.scrollIntoView({behavior:'smooth',block:'start'});$(pre?.n?'#cf_k':'#cf_n')?.focus()},250);
}
function customForm(pre={}){
 const n=(id,l,req)=>`<label>${l}<input id="${id}" type="number" inputmode="decimal" step="any" min="0" max="${id==='cf_k'?900:100}" ${req?'required':''} placeholder="0"></label>`;
 return `<form id="cfform" class="form" style="margin-top:10px">
  <label class="full">Nombre<input id="cf_n" maxlength="50" required value="${esc(pre.n||'')}" placeholder="p. ej. Lentejas de casa, Batido post-entreno"></label>
  <label class="full">Marca (opcional)<input id="cf_b" maxlength="40" value="${esc(pre.b||'')}"></label>
  <p class="full mute" style="margin:2px 0 -4px;font-size:13px;font-weight:700">Valores por 100 g (o 100 ml)${pre.bc?' · código '+esc(pre.bc):''}</p>
  ${n('cf_k','Calorías (kcal)',1)}${n('cf_p','Proteína (g)')}${n('cf_c','Carbohidratos (g)')}${n('cf_f','Grasa (g)')}
  <label>Ración (opcional)<input id="cf_sn" maxlength="30" placeholder="1 plato"></label>
  <label>Gramos por ración<input id="cf_sg" type="number" inputmode="decimal" step="any" min="0" max="3000" placeholder="300"></label>
  <input type="hidden" id="cf_bc" value="${esc(pre.bc||'')}">
  <div class="full"><button class="btn" type="submit">Guardar y añadir</button></div></form>`;
}
function saveCustom(){
 const v=id=>num($('#'+id)?.value),n=$('#cf_n').value.trim();if(!n)return;
 const k=v('cf_k');if(k==null)return toast('Pon las calorías por 100 g');
 const id='c'+uid(),sg=v('cf_sg'),sn=$('#cf_sn').value.trim();
 const f={id,s:id,n,b:$('#cf_b').value.trim(),k:r1(k),p:r1(v('cf_p')),c:r1(v('cf_c')),f:r1(v('cf_f')),sv:sg>0?[sn||'1 ración',r1(sg)]:null,bc:$('#cf_bc').value||undefined};
 if(!f.b)delete f.b;if(!f.sv)delete f.sv;if(!f.bc)delete f.bc;
 S.nutrition.foods.push(f);save('nutrition');toast('Alimento guardado en "Mis alimentos"');openQty(f,fsMeal);
}

// --- cantidad (segunda hoja) ---
let qf=null;
function openQty(food,meal,ref){
 qf={food:{...food},meal:meal||fsMeal,ref:ref||null,g:ref?+food.g:(+food.g||food.sv?.[1]||100)};
 $('#sheet2')?.remove();
 const el=document.createElement('div');el.className='sheet';el.id='sheet2';document.body.appendChild(el);drawQty();
}
function drawQty(){
 const el=$('#sheet2');if(!el||!qf)return;const f=qf.food,sv=f.sv;
 const chips=[...(sv?[[sv[1]/2,'½ × '+svOne(sv)],[sv[1],sv[0]],[sv[1]*2,'2 × '+svOne(sv)]]:[]),[50,'50 g'],[100,'100 g'],[150,'150 g'],[200,'200 g']].slice(0,sv?5:4);
 el.innerHTML=`<div class="qsheet"><div class="hstack" style="justify-content:space-between;align-items:flex-start;flex-wrap:nowrap"><div><h2 class="qname">${esc(f.n)}</h2>${f.b?`<p class="mute" style="margin:4px 0 0;font-weight:600">${esc(f.b)}</p>`:''}</div><button class="x" id="s2close" aria-label="Cerrar">×</button></div>
  <div class="qtop"><label class="qin"><input id="qg" type="number" inputmode="decimal" step="any" min="1" max="5000" value="${r1(qf.g)}" aria-label="Cantidad en gramos"><small>g</small></label>
   <div class="qk"><b id="qkcal"></b><span>kcal</span></div></div>
  <div class="chips qchips">${chips.map(([g,l])=>`<button class="chip" data-qg="${r1(g)}">${esc(l)}</button>`).join('')}</div>
  <div class="qmac" id="qmac"></div>
  <p class="mute" style="font-size:13px;font-weight:700;margin:16px 0 6px">Comida</p>
  <div class="chips pcats">${MEALS.map(([m,l])=>`<button class="chip ${qf.meal===m?'on':''}" data-qm="${m}">${l}</button>`).join('')}</div>
  <p style="margin:16px 0 0"><button class="btn" id="qsave" style="width:100%">${qf.ref?'Guardar cambios':'Añadir a '+mealName(qf.meal).toLowerCase()}</button></p>
  ${qf.ref?`<p style="margin:10px 0 0;text-align:center"><button class="btn plain sm" id="qdel" style="color:var(--bad)">Quitar del diario</button></p>`:''}
  <p class="mute" style="font-size:12px;margin:14px 0 0">${kgf(f.k)} kcal · P ${kgf(f.p)} · C ${kgf(f.c)} · G ${kgf(f.f)} por 100 g${String(f.s).startsWith('off:')?` · <a href="https://world.openfoodfacts.org/product/${esc(f.s.slice(4))}" target="_blank" rel="noopener" style="color:inherit">ver en Open Food Facts</a>`:''}</p></div>`;
 updateQty();
}
function updateQty(){
 if(!qf)return;const f=qf.food,g=qf.g||0,m=k=>(+f[k]||0)*g/100;
 const k=$('#qkcal');if(k)k.textContent=Math.round(m('k'));
 const mm=$('#qmac');if(mm)mm.innerHTML=MAC.map(([x,l,col])=>`<span><i style="background:${col}"></i>${l} <b>${kgf(r1(m(x)))} g</b></span>`).join('');
 document.querySelectorAll('[data-qg]').forEach(c=>c.classList.toggle('on',Math.abs(+c.dataset.qg-g)<.05));
}
function saveQty(){
 const g=num($('#qg')?.value);if(!(g>0))return toast('Pon una cantidad');
 const d=nDay(),days=S.nutrition.days,D=days[d]||(days[d]={}),f=qf.food,ref=qf.ref,meal=qf.meal;
 const it={id:ref?f.id:uid(),n:f.n,b:f.b,g:r1(g),k:r1(f.k),p:r1(f.p),c:r1(f.c),f:r1(f.f),s:f.s,sv:f.sv};
 for(const k of ['b','s','sv'])if(!it[k])delete it[k];
 const arr=D[qf.meal]||(D[qf.meal]=[]);
 if(ref&&ref.m===qf.meal)arr[ref.i]=it;
 else{if(ref)D[ref.m]?.splice(ref.i,1);arr.push(it)}
 cleanDay(d);save('nutrition');
 $('#sheet2')?.remove();$('#sheet')?.remove();qf=null;render();
 toast(ref?'Guardado':`${it.n} · ${Math.round(iv(it,'k'))} kcal en ${mealName(meal).toLowerCase()}`);
}
function cleanDay(d){const D=S.nutrition.days[d];if(!D)return;for(const m in D)if(!D[m]?.length)delete D[m];if(!Object.keys(D).length)delete S.nutrition.days[d]}
function quickAdd(f){
 const d=nDay(),D=S.nutrition.days[d]||(S.nutrition.days[d]={});
 const it={id:uid(),n:f.n,b:f.b,g:f.g,k:f.k,p:f.p,c:f.c,f:f.f,s:f.s,sv:f.sv};for(const k of ['b','s','sv'])if(!it[k])delete it[k];
 (D[fsMeal]||(D[fsMeal]=[])).push(it);save('nutrition');render();beep(990,.08,.12);
 toast(`${it.n} añadido a ${mealName(fsMeal).toLowerCase()}`);
}

// --- escáner: en la app Android, la pantalla de Google; en la web, la cámara con BarcodeDetector ---
let scanSt=null;
async function startScan(){
 if(native.canScanNative()){
  try{const c=await native.scanBarcode();if(c)onCode(c)}
  catch(e){toast(e.code==='installing'?'Preparando el escáner de Google. Prueba otra vez en unos segundos.':'No se pudo abrir el escáner')}
  return;
 }
 const can='BarcodeDetector' in window&&!!navigator.mediaDevices?.getUserMedia;
 const el=document.createElement('div');el.className='scan';el.id='scan';
 el.innerHTML=`<div class="scanbox">${can?'<video id="svid" playsinline muted></video><i class="scanline"></i>':BARCODE}</div>
  <p id="smsg">${can?'Apunta al código de barras del envase':'Este navegador no lee códigos con la cámara. Escribe los números que hay debajo de las barras:'}</p>
  <form id="scanform" class="hstack"><input id="scode" inputmode="numeric" autocomplete="off" placeholder="8410000000000" style="flex:1;width:auto"><button class="btn" type="submit">Buscar</button></form>
  <button class="btn plain" id="scanclose">Cancelar</button>`;
 document.body.appendChild(el);
 if(!can){setTimeout(()=>$('#scode')?.focus(),250);return}
 try{
  const want=['ean_13','ean_8','upc_a','upc_e'],sup=await BarcodeDetector.getSupportedFormats?.()||want;
  const det=new BarcodeDetector({formats:want.filter(x=>sup.includes(x))});
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});
  if(!$('#scan')){stream.getTracks().forEach(t=>t.stop());return}
  scanSt={stream};const v=$('#svid');v.srcObject=stream;await v.play();
  const loop=async()=>{if(!scanSt)return;try{const r=await det.detect(v);const c=r?.[0]?.rawValue;if(c){stopScan();beep(1320,.1);onCode(c);return}}catch(e){}if(scanSt)scanSt.t=setTimeout(loop,180)};loop();
 }catch(e){const m=$('#smsg');if(m)m.textContent='No hay acceso a la cámara. Escribe los números del código:';$('.scanbox')?.classList.add('off')}
}
function stopScan(){if(scanSt){clearTimeout(scanSt.t);scanSt.stream?.getTracks().forEach(t=>t.stop());scanSt=null}$('#scan')?.remove()}

function nutriClick(b,d,e){
 const q=e.target.closest('[data-fquick]');
 if(q){const f=fsItems[+q.dataset.fquick];if(f){$('#sheet')?.remove();quickAdd(f)}return true}
 if(d.nv){nView=d.nv;nMonth=null;animNext=true;render();return true}
 if(d.nday){nDate=d.nday>=today()?null:d.nday;nView='diario';animNext=true;render();window.scrollTo(0,0);return true}
 if(b.id==='nmprev'||b.id==='nmnext'){const[y,m]=nMonth.split('-').map(Number);const nd=new Date(y,m-1+(b.id==='nmprev'?-1:1),1);nMonth=nd.getFullYear()+'-'+pad(nd.getMonth()+1);render();return true}
 if(d.nd){const nd=addDays(nDay(),+d.nd);nDate=nd>=today()?null:nd;animNext=true;render();return true}
 if(d.nadd){openFoodSheet(d.nadd);return true}
 if(d.nit){const[m,i]=d.nit.split(':'),it=S.nutrition.days[nDay()]?.[m]?.[+i];if(it){fsMeal=m;openQty(it,m,{m,i:+i})}return true}
 if(d.ncopy){const dd=nDay(),src=S.nutrition.days[addDays(dd,-1)]?.[d.ncopy]||[];if(!src.length)return true;const D=S.nutrition.days[dd]||(S.nutrition.days[dd]={});D[d.ncopy]=[...(D[d.ncopy]||[]),...src.map(it=>({...it,id:uid()}))];save('nutrition');render();toast(`${mealName(d.ncopy)} copiada: ${Math.round(mealTot(src).k)} kcal`);return true}
 if(b.id==='nauto'){S.nutrition.custom=null;save('nutrition');render();toast('Objetivo calculado con tus datos');return true}
 if(d.fsm){fsMeal=d.fsm;document.querySelectorAll('#fmeals .chip').forEach(c=>c.classList.toggle('on',c===b));return true}
 if(d.ftab){fsTab=d.ftab;drawFoods();return true}
 if(d.fpick){const f=fsItems[+d.fpick];if(f)openQty(f,fsMeal);return true}
 if(d.fdel){if(delArm!=='f'+d.fdel){delArm='f'+d.fdel;b.textContent='?';b.style.color='var(--bad)';toast('Toca otra vez para borrarlo');return true}S.nutrition.foods=S.nutrition.foods.filter(f=>f.id!==d.fdel);delArm=null;save('nutrition');drawFoods();toast('Alimento borrado');return true}
 if(b.id==='offgo'){runOff();return true}
 if(b.id==='fscan'){startScan();return true}
 if(b.id==='scanclose'){stopScan();return true}
 if(d.qg){qf.g=+d.qg;const i=$('#qg');if(i)i.value=String(qf.g);updateQty();return true}
 if(d.qm){qf.meal=d.qm;document.querySelectorAll('[data-qm]').forEach(c=>c.classList.toggle('on',c===b));const s=$('#qsave');if(s&&!qf.ref)s.textContent='Añadir a '+mealName(d.qm).toLowerCase();return true}
 if(b.id==='qsave'){saveQty();return true}
 if(b.id==='qdel'&&qf?.ref){const{m,i}=qf.ref;S.nutrition.days[nDay()]?.[m]?.splice(i,1);cleanDay(nDay());save('nutrition');$('#sheet2')?.remove();qf=null;render();toast('Quitado del diario');return true}
 if(b.id==='s2close'&&qf){$('#sheet2')?.remove();qf=null;return true}
 return false;
}

// ---------- cuenta ----------
let loginSent=null;
function viewLogin(){
 return `<div class="login"><div class="wrap"><img class="login-logo" src="icons/logo.png" alt="Logo de Grizz Health" width="112" height="112"><h1>Grizz<br>Health</h1><p class="sig"><i></i>by <b>Baru</b></p><p style="font-size:18px;font-weight:600;opacity:.92;margin:0">Tu peso, tus hábitos y tus entrenos, sincronizados en todos tus dispositivos.</p>
  <div class="card">${loginSent?`<h2>Revisa tu correo</h2><p style="margin:0">Te hemos enviado un enlace a <b>${esc(loginSent)}</b>. Ábrelo en este dispositivo para entrar.</p><p style="margin:14px 0 0"><button class="btn plain sm" id="relogin">Usar otro correo</button></p>`
  :`<h2>Entrar</h2><button class="btn plain" id="google" style="width:100%;display:flex;align-items:center;justify-content:center;gap:10px;border:1.5px solid var(--line);background:var(--bg)"><svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Entrar con Google</button>
  <p class="mute" style="text-align:center;font-size:13px;margin:12px 0">o con tu email</p><form id="lform"><input id="lemail" type="email" autocomplete="email" placeholder="tu@correo.com" required><p style="margin:12px 0 0"><button class="btn" type="submit" style="width:100%">Enviarme un enlace de acceso</button></p></form>
  <p class="mute" style="font-size:13px;margin:12px 0 0">Sin contraseñas: recibirás un enlace por email.</p>`}
  <p style="margin:14px 0 0"><button class="btn plain sm" id="localbtn">Usar sin cuenta en este dispositivo</button></p></div></div></div>`;
}
const PALETTES=[['grizzly','Grizzly',['#17120f','#ff5a1f','#f2a93b']],['bosque','Bosque y lima',['#0f241d','#c8f53c','#ff7a45']],['atleta','Rojo atleta',['#ffffff','#0d0d0d','#ff2d2d']],['glaciar','Glaciar',['#10161d','#35e0c2','#ff7a59']],['niebla','Niebla (gris claro)',['#e9e8e5','#17120f','#ff5a1f']],['arena','Arena (suave claro)',['#f5f2ed','#d9825f','#7fae96']],['crepusculo','Crepúsculo (suave oscuro)',['#2b2f37','#f0a385','#93c4ad']]];
function setPalette(k){animNext=true;document.documentElement.dataset.palette=k;try{localStorage.setItem('salud.palette',k)}catch(e){}const m=document.querySelector('meta[name=theme-color]');if(m)m.content=getComputedStyle(document.body).backgroundColor;document.querySelectorAll('[data-pal]').forEach(b=>b.classList.toggle('on',b.dataset.pal===k));render()}
function openHabitSheet(){
 const el=document.createElement('div');el.className='sheet';el.id='sheet';
 el.innerHTML=`<div><div class="hstack" style="justify-content:space-between;margin-bottom:12px"><h2 style="margin:0;font:800 24px/1 var(--disp);text-transform:uppercase">Nuevo hábito</h2><button class="x" id="sclose" aria-label="Cerrar">×</button></div>${habitForm()}</div>`;
 document.body.appendChild(el);setTimeout(()=>el.querySelector('#hname')?.focus(),350);
}
function openSheet(){
 const u=store.getUser();
 const el=document.createElement('div');el.className='sheet';el.id='sheet';
 el.innerHTML=`<div><div class="hstack" style="justify-content:space-between"><h2 style="margin:0;font-size:22px">Cuenta</h2><button class="x" id="sclose" aria-label="Cerrar">×</button></div>
  <p style="margin:10px 0 4px"><b>${u?esc(u.email):'Sin cuenta'}</b></p><p class="mute sync" style="margin:0;font-size:14px">${syncLine()}</p>
  <div class="hstack" style="margin-top:16px">
   ${u?'<button class="btn plain" id="logout">Cerrar sesión</button>':store.configured?'<button class="btn" id="tologin">Entrar para sincronizar</button>':''}
   <button class="btn ghost" id="export">Exportar mis datos (JSON)</button></div>
  ${native.isNative?'':'<p style="margin:14px 0 0"><a class="btn plain sm" href="descargar/" style="text-decoration:none;display:inline-flex;align-items:center">Descargar la app para Android</a></p>'}
  <h2 style="margin:20px 0 0;font-size:18px">Menú inferior</h2><p class="mute" style="font-size:13px;margin:4px 0 0">Elige las secciones que quieres ver. Inicio siempre está.</p>
  <div class="tabtoggles">${Object.entries(TAB_NAMES).map(([k,n])=>`<button data-tabt="${k}" class="${tabOn(k)?'on':''}" aria-label="Mostrar ${n}"><span>${n}</span><i></i></button>`).join('')}</div>
  <h2 style="margin:20px 0 0;font-size:18px">Tema</h2><div class="palettes">${PALETTES.map(([k,n,cs])=>`<button data-pal="${k}" class="${document.documentElement.dataset.palette===k?'on':''}">${cs.map(c=>`<i style="background:${c}"></i>`).join('')}<br>${n}</button>`).join('')}</div>
  <h2 style="margin:20px 0 0;font-size:18px">Ayuda</h2><p style="margin:8px 0 0"><button class="btn plain sm" id="tourbtn">Ver tutorial</button></p>
  ${!store.configured?'<p class="mute" style="font-size:13px;margin:14px 0 0">La sincronización se activa al configurar Supabase en js/config.js.</p>':''}
  ${native.isNative?'<p class="mute" id="appver" style="font-size:13px;margin:16px 0 0"></p>':''}
  <p class="sig sig-foot"><i></i>Grizz · by <b>Baru</b></p></div>`;
 document.body.appendChild(el);
 native.appVersion().then(v=>{const p=document.getElementById('appver');if(p&&v)p.textContent='Grizz para Android · versión '+v});
}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}

// ---------- inicio ----------
function greeting(){const h=new Date().getHours();return h<6?'Buenas noches':h<14?'Buenos días':h<21?'Buenas tardes':'Buenas noches'}
function spark(arr){
 if(arr.length<2)return '';const W=300,H=70,vs=arr.map(p=>p.v),lo=Math.min(...vs)-.3,hi=Math.max(...vs)+.3;
 const pts=arr.map((p,i)=>[i/(arr.length-1)*W,(hi-p.v)/(hi-lo)*(H-8)+4]);const l=pts.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+','+q[1].toFixed(1)).join('');
 return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:70px;display:block;margin-top:8px"><path class="fadein" d="${l}L${W},${H}L0,${H}Z" fill="var(--acc)" opacity=".14"/><path class="draw" pathLength="1" d="${l}" fill="none" stroke="var(--acc)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}
// Título de bloque: enlaza a su sección y hace tocable todo el bloque salvo los botones.
const hmHead=(k,n)=>`<h2><a href="#${k}">${n}</a></h2>`;
// Marcar o desmarcar con un toque; "no cumplido" se apunta en Hábitos.
function homeHabits(){
 const H=S.habits.habits,t=today(),D=dayState(),best=topStreak(H);
 if(!H.length)return `<section class="card hmb">${hmHead('habitos','Hábitos')}<p class="hmnote">Elige algo que quieras repetir cada día y márcalo aquí con un toque.</p><button class="btn hmbtn" data-gonewhabit="1">Crear un hábito</button></section>`;
 const miss=H.filter(h=>!flex(h)&&hAtRisk(h)),names=miss.map(h=>esc(h.name)),list=names.length>1?names.slice(0,-1).join(', ')+' y '+names.at(-1):names[0];
 return `<section class="card hmb"><div class="hmtop">${hmHead('habitos','Hábitos')}<span>${best.n?`<span class="flame">${FLAME} ${best.n}</span> ${best.u} · `:''}${D.rest?'hoy puedes descansar':`${D.done} de ${D.total}`}</span></div>
  <div class="hmhabits" style="--n:${Math.min(4,H.length)}">${H.map(h=>{const on=!!h.done[t],no=hMiss(h,t);
   return `<button data-tog="${h.id}" class="${on?'on':no?'no':''}" style="--hc:${h.color}" aria-pressed="${on}" aria-label="${esc(h.name)}${no?', no cumplido hoy':''}"><i>${on?ico('check',3):no?XMARK:ico(h.icon)}</i><span>${esc(h.name)}</span></button>`}).join('')}</div>
  ${miss.length?`<p class="hmrisk"><b>Nunca dos seguidos.</b> Ayer se te ${miss.length>1?'escaparon':'escapó'} ${list}. Hoy sí.</p>`:''}</section>`;
}
// La escena sigue el día: salen de la cueva por la mañana, estiran tras entrenar y de noche duermen.
function homeScene(){
 const h=new Date().getHours(),done=trainedOn(today());
 return S.training.live?sceneBtn('sentadilla','El osezno hace sentadillas y el oso lo anima','hmosc')
  :h<6||h>=21?sceneBtn('noche','El oso y el osezno duermen, cada uno en su cama','hmosc')
  :done?sceneBtn('estirar','Los dos osos estiran después de entrenar','hmosc')
  :h<11?sceneBtn('manana','Los osos salen de la cueva y se estiran','hmosc')
  :sceneBtn('dominadas','El osezno hace dominadas y el oso lo anima','hmosc');
}
function homeTrainSub(r){
 const h=trainHabit();
 if(trainedOn(today()))return 'Hoy ya has entrenado. Esta es la próxima.';
 if(h){const{d,g}=trainWeek(h);return d>=g?'Meta de la semana cumplida':flex(h)&&hAtRisk(h)?'Hoy toca: esta semana no queda margen':`Entreno ${d+1} de ${g} esta semana`}
 if(!r)return '';
 const last=routineLast(r.id);return last?`La última vez, ${ago(last)}`:'Sin estrenar';
}
function homeTrain(){
 const lv=S.training.live,r=lv?null:nextRoutine(),p=lv||r?null:S.training.presets[0];
 const name=lv?lv.name:r?r.name||'Rutina':p?p.name:'Training';
 const sub=lv?`Sesión en curso: ${lv.ex.reduce((a,e)=>a+e.sets.filter(x=>x.done).length,0)} de ${lv.ex.reduce((a,e)=>a+e.sets.length,0)} series`:r?homeTrainSub(r):p?`TABATA de ${mmss(totalSecs(p))} min`:'Crea tu primera rutina';
 const go=lv?'<button class="btn" data-gresume="1">Continuar</button>':r?`<button class="btn" data-gstart="${r.id}">Empezar</button>`:p?`<button class="btn" data-play="${p.id}">Empezar</button>`:'<a class="btn" href="#training">Ir a Training</a>';
 return `<section class="card hmb hmtrain">${homeScene()}<h2 class="${name.length>15?'xs':name.length>8?'sm':''}"><a href="#training">${esc(name)}</a></h2><div class="hmtx"><p>${esc(sub)}</p>${go}</div>${lv?'':'<button class="hmmore" data-homemore="1">Otro entreno</button>'}</section>`;
}
// Todo lo que se puede empezar desde Inicio: el resto de rutinas, los TABATA y lo hecho fuera de la app.
function openHomeTrain(){
 const row=(name,sub,act)=>`<li class="trrow"><button class="trname" ${act}><b>${esc(name)}</b><small>${sub}</small></button><button class="play soft" ${act} aria-label="Empezar ${esc(name)}">${PLAY}</button></li>`;
 const R=S.training.routines.filter(r=>r.ex.length),P=S.training.presets;
 openSmall('Otro entreno',`<ul class="list">${R.map(r=>{const d=routineLast(r.id);return row(r.name||'Rutina',d?ago(d):'sin estrenar',`data-gstart="${r.id}"`)}).join('')}${P.map(p=>row(p.name,`TABATA · ${mmss(totalSecs(p))} min`,`data-play="${p.id}"`)).join('')}</ul>${LOGBTN}`);
}
function homeWeight(){
 const t=today(),arr=wSeries(),st=wStats(arr),now=S.weight.entries[t];
 return `<section class="card hmb">${hmHead('peso','Peso')}<div class="tnum2">${st?fmt(st.last.v):'–'}<small>kg</small></div>
  <div class="tsub ${st&&st.week<0?'down':st&&st.week>0?'up':''}">${st&&st.week!=null?sgn(st.week)+' kg esta semana':st?'Último: '+ago(st.last.d):'Sin registros'}</div>
  <div class="hmspark">${spark(arr.filter(x=>x.d>=addDays(t,-29)))}</div><button class="btn plain hmbtn" data-homekg="1">${now==null?'Anotar hoy':'Cambiar'}</button></section>`;
}
function openHomeWeight(){
 const t=today(),v=S.weight.entries[t]??wStats(wSeries())?.last.v??'';
 openSmall('Peso de hoy',`<form id="wform" class="wform"><input id="wkg" type="number" inputmode="decimal" step="0.1" min="20" max="350" placeholder="kg" aria-label="Peso en kilos" value="${v}" style="grid-column:1/-1" required><input id="wdate" type="hidden" value="${t}"><button class="btn" type="submit">Guardar</button></form>`);
 const i=$('#wkg');i.focus();i.select();
}
function homeFood(){
 const g=nGoal().kcal,k=dayTot(today()).k,left=Math.round(g-k),R=50,C=2*Math.PI*R,over=left<0;
 return `<section class="card hmb">${hmHead('nutricion','Nutrición')}
  <div class="hmring"><svg viewBox="0 0 116 116" aria-hidden="true"><circle cx="58" cy="58" r="${R}" fill="none" stroke="var(--line)" stroke-width="11"/>${k>0?`<circle class="ringfill" cx="58" cy="58" r="${R}" fill="none" stroke="${over?'var(--bad)':'var(--acc2)'}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${(C*Math.min(1,k/g)).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 58 58)"/>`:''}</svg><p><b>${Math.abs(left).toLocaleString('es-ES',{useGrouping:'always'})}</b>${over?'kcal de más':'kcal quedan'}</p></div>
  <button class="btn plain hmbtn" data-homefood="1">Añadir comida</button></section>`;
}
// Comida del día según la hora, para abrir el buscador ya en su sitio.
const mealNow=()=>{const h=new Date().getHours();return h<12?'de':h<16?'co':h<20?'me':'ce'};
function viewInicio(){
 const duo=(tabOn('peso')?homeWeight():'')+(tabOn('nutricion')?homeFood():'');
 return `<header class="hero"><div class="wrap">${GEAR}<h1 class="vh">Inicio</h1><p>${new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})}</p><div class="hello">${greeting()}</div></div></header>
 <main class="wrap lift home">${tabOn('habitos')?homeHabits():''}${tabOn('training')?homeTrain():''}${duo?`<div class="duo ${tabOn('peso')&&tabOn('nutricion')?'':'solo'}">${duo}</div>`:''}</main>`;
}

// ---------- render y eventos ----------
const TABS=['inicio','peso','habitos','training','nutricion'];
// Secciones del menú inferior (Cuenta → Menú inferior). Se guarda en este dispositivo, como el tema.
const TAB_NAMES={peso:'Peso',habitos:'Hábitos',training:'Training',nutricion:'Nutrición'};
let tabsOff=(()=>{try{return JSON.parse(localStorage.getItem('salud.tabsOff'))||[]}catch(e){return []}})();
const tabOn=k=>!tabsOff.includes(k);
function applyTabs(){let n=0,i=-1;document.querySelectorAll('nav.tabs a').forEach(a=>{const on=a.dataset.t==='inicio'||tabOn(a.dataset.t);a.hidden=!on;if(on){if(a.dataset.t===tab)i=n;n++}});const w=$('nav.tabs .wrap');if(!w)return;w.style.setProperty('--ntabs',n);w.querySelector('.glide').hidden=i<0;if(i>=0)w.style.setProperty('--itab',i)}
function toggleTab(k){tabsOff=tabOn(k)?[...tabsOff,k]:tabsOff.filter(x=>x!==k);try{localStorage.setItem('salud.tabsOff',JSON.stringify(tabsOff))}catch(e){}applyTabs();document.querySelectorAll('[data-tabt]').forEach(b=>b.classList.toggle('on',tabOn(b.dataset.tabt)));if(tab==='inicio')render()}
let tab='inicio',animNext=true,booting=store.configured;
const hadSession=(()=>{try{return Object.keys(localStorage).some(k=>/^sb-.+-auth-token$/.test(k))}catch(e){return false}})();
function countUp(){
 const el=document.querySelector('.hero .big');if(!el||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const tn=el.firstChild;if(!tn||tn.nodeType!==3)return;
 const txt=tn.textContent.trim(),target=parseFloat(txt.replace(',','.'));if(isNaN(target))return;
 const dec=(txt.split(',')[1]||'').length,t0=performance.now(),D=700;
 const step=now=>{const k=Math.min(1,(now-t0)/D),e=1-(1-k)**3;tn.textContent=(target*e).toLocaleString('es-ES',{minimumFractionDigits:dec,maximumFractionDigits:dec});if(k<1)requestAnimationFrame(step)};
 requestAnimationFrame(step);
}
function render(){
 if(T)return;
 const h=location.hash.slice(1);tab=TABS.includes(h)?h:'inicio';
 document.body.dataset.tab=tab;applyTabs();
 document.querySelectorAll('nav.tabs a').forEach(a=>a.classList.toggle('on',a.dataset.t===tab));
 const y=window.scrollY,app=$('#app');
 // Mientras arranca Supabase, si hay una sesión guardada se muestra la app (sin destello del login).
 const gate=store.configured&&!store.getUser()&&!localMode&&!(booting&&hadSession);
 $('nav.tabs').hidden=gate;
 if(gate){app.innerHTML=viewLogin();return}
 app.innerHTML=tab==='inicio'?viewInicio():tab==='peso'?viewPeso():tab==='habitos'?viewHabitos():tab==='nutricion'?viewNutri():viewTraining();
 if(animNext){animNext=false;app.classList.remove('enter');void app.offsetWidth;app.classList.add('enter');app.querySelectorAll('.card').forEach((c,i)=>c.style.animationDelay=Math.min(i,6)*60+'ms');countUp();clearTimeout(render.t);render.t=setTimeout(()=>app.classList.remove('enter'),1400)}
 const f=$('#wfig');chartRO.disconnect();if(f){chartRO.observe(f);drawChart()}
 const pf=$('#pgfig');progRO.disconnect();if(pf)progRO.observe(pf);
 window.scrollTo(0,y);drawAvisos();
 pushWidgets();
 if(!tourSeen()&&!tourOpen()){clearTimeout(render.tt);render.tt=setTimeout(()=>{if(!tourSeen()&&!$('#sheet')&&!T)openTour()},500)}
}
function openTour(){showTour({palettes:PALETTES,onPalette:setPalette})}
// Widgets de Android: último peso, hábitos de hoy y rutinas TABATA.
function pushWidgets(){
 if(!native.isNative)return;
 const st=wStats(wSeries()),H=S.habits.habits,t=today();
 native.updateWidgets({date:t,
  weight:st?{value:fmt(st.last.v),sub:st.week!=null?sgn(st.week)+' kg esta semana':(st.last.d===t?'Registrado hoy':'Último: '+parse(st.last.d).getDate()+' '+MESC[parse(st.last.d).getMonth()])}:null,
  habits:{total:dayState().total,done:dayState().done,streak:topStreak(H).days},
  presets:S.training.presets.slice(0,4).map(p=>({id:p.id,name:p.name,info:`${p.work}s/${p.rest}s · ${mmss(totalSecs(p))}`}))});

 // Reloj Wear OS: presets TABATA y rutinas, con el peso y las reps de la última vez ya puestos.
 native.wearSync({presets:S.training.presets.map(({id,name,prep,work,rest,rounds,sets,setRest})=>({id,name,prep,work,rest,rounds,sets,setRest})),
  routines:S.training.routines.filter(r=>r.ex.length).map(r=>({id:r.id,name:r.name||'Rutina',ex:r.ex.map(e=>{const l=lastSets(e.x,e.t);
   return{x:e.x,n:exName(e),t:e.t?1:0,rest:+e.rest||0,sets:Array.from({length:Math.max(1,+e.sets||1)},(_,j)=>{const p=l?.sets[j]||l?.sets.at(-1);return{kg:num(p?.kg)??'',reps:num(p?.reps??e.reps)??0}})}})}))});
}
// Entrenos hechos en el reloj → historial de musculación.
let wearOn=false;
function startWear(){
 if(wearOn||!native.isNative)return;wearOn=true;
 native.onWearSessions(L=>{
  const ids=new Set(S.training.sessions.map(s=>s.id));let n=0;
  for(const s of L){if(!s?.id||ids.has(s.id)||!Array.isArray(s.ex)||!s.ex.length)continue;
   // Un reloj con la versión anterior no manda t: se mira en la rutina.
   const timed=e=>(e.t??S.training.routines.find(r=>r.id===s.r)?.ex.find(y=>y.x===e.x)?.t)?1:0;
   S.training.sessions.push({id:s.id,r:s.r||null,name:s.name||'Entreno',date:s.date||ymd(new Date(s.start||Date.now())),start:+s.start||Date.now(),end:+s.end||Date.now(),ex:s.ex.map(e=>({x:e.x,n:e.n,t:timed(e),sets:(e.sets||[]).map(st=>({kg:num(st.kg)??'',reps:num(st.reps)??0}))}))});ids.add(s.id);n++;markTrain(S.training.sessions.at(-1).date)}
  if(!n)return;S.training.sessions.sort((a,b)=>a.start-b.start);save('training');render();
  toast(n===1?'Entreno del reloj guardado':`${n} entrenos del reloj guardados`)});
}
window.addEventListener('hashchange',()=>{$('#sheet2')?.remove();stopScan();qf=null;nDate=null;nDetOpen=null;nMonth=null;animNext=true;openHabit=habitNext;if(!habitNext&&!gvNext){calMonth=null;hbTab='hoy';hbWeek=null}editing=null;delArm=null;trMode='do';if(gvNext)gv=gvNext;else if(gv!=='session'||location.hash!=='#training')gv=null;gvNext=habitNext=null;render();window.scrollTo(0,0)});

document.addEventListener('submit',e=>{
 e.preventDefault();const id=e.target.id;
 if(id==='lform'){const em=$('#lemail').value.trim();const btn=e.target.querySelector('button');btn.disabled=true;btn.textContent='Enviando…';store.signIn(em).then(()=>{loginSent=em;render()}).catch(err=>{btn.disabled=false;btn.textContent='Enviarme un enlace de acceso';toast('No se pudo enviar: '+(err.message||'error'))})}
 if(id==='wform'){const v=parseFloat($('#wkg').value.replace(',','.')),d=$('#wdate').value||today();if(!(v>20&&v<350))return toast('Introduce un peso válido');S.weight.entries[d]=Math.round(v*10)/10;save('weight');$('#sheet')?.remove();render();toast('Peso guardado: '+fmt(v)+' kg')}
 if(id==='hform'){const n=$('#hname').value.trim();if(!n)return;S.habits.habits.push({id:uid(),name:n,color:newColor,icon:newIcon,goal:newGoal,created:today(),done:{}});save('habits');$('#sheet')?.remove();render();toast('Hábito creado. ¡A por la racha!')}
 if(id==='fsform'){runOff();$('#fq')?.blur();return}
 if(id==='scanform'){const c=$('#scode').value;stopScan();onCode(c);return}
 if(id==='cfform'){saveCustom();return}
 if(id==='logform'){saveLog();return}
 if(id==='cform'){saveCustomEx();return}
 if(id==='pform'){const g=k=>Math.max(0,parseInt($('#p_'+k).value)||0);const p={name:$('#p_name').value.trim()||'Rutina',work:Math.max(5,g('work')),rest:g('rest'),rounds:Math.max(1,g('rounds')),sets:Math.max(1,g('sets')),setRest:g('setRest'),prep:g('prep')};
  if(editing&&editing!=='new'){Object.assign(S.training.presets.find(x=>x.id===editing),p)}else S.training.presets.push({id:uid(),...p});editing=null;gv=null;delArm=null;save('training');animNext=true;render();window.scrollTo(0,0);toast('Rutina guardada')}
});
document.addEventListener('change',e=>{
 const id=e.target.id;
 if(id==='wgoal'){const v=parseFloat(e.target.value);S.weight.goal=v>20?Math.round(v*10)/10:null;save('weight');render()}
 if(id==='wh'){const v=parseInt(e.target.value);S.weight.height=v>90&&v<250?v:null;save('weight');render()}
 const ds=e.target.dataset;
 if(id==='rname'){const r=S.training.routines.find(r=>r.id===gv?.id);if(r){r.name=e.target.value.trim();save('training');const h=$('.hero .ttl');if(h)h.textContent=r.name||'Rutina'}}
 if(ds.gmin){const r=S.training.routines.find(r=>r.id===gv?.id),v=parseInt(e.target.value);if(r)setGuide(r,ds.gmin,isNaN(v)?r[ds.gmin]:Math.min(GMAX,Math.max(0,v)))}
 if(ds.rf){const [i,k]=ds.rf.split(':'),r=S.training.routines.find(r=>r.id===gv?.id),v=parseInt(e.target.value);if(r&&r.ex[i]){r.ex[i][k]=Math.max(k==='rest'?0:1,isNaN(v)?0:v);save('training')}}
 if(ds.sk||ds.sr){const [i,j]=(ds.sk||ds.sr).split(':'),st=S.training.live?.ex[i]?.sets[j];if(st){st[ds.sk?'kg':'reps']=e.target.value.trim().replace('.',',');save('training')}}
 if(id==='nsex'||id==='nact'||id==='naim'){S.nutrition.prof={...S.nutrition.prof,[{nsex:'sex',nact:'act',naim:'aim'}[id]]:id==='nact'?+e.target.value:e.target.value};save('nutrition');render()}
 if(id==='nage'){const v=parseInt(e.target.value);S.nutrition.prof={...S.nutrition.prof,age:v>=14&&v<100?v:null};save('nutrition');render()}
 if(['nck','ncp','ncc','ncf'].includes(id))setCustom();
 if(id==='htime'&&e.target.value){S.habits.reminder=e.target.value;save('habits');scheduleNotif()}
});
document.addEventListener('input',e=>{const id=e.target.id;if(id==='pq'){pickQ=e.target.value;drawPicker()}
 if(id==='fq'){fsQ=e.target.value;drawFoods()}
 if(id==='qg'&&qf){qf.g=num(e.target.value)||0;updateQty()}});
document.addEventListener('toggle',e=>{if(e.target.id==='ndet')nDetOpen=e.target.open},true);
// Tocar el cuerpo: también vale cerca del músculo, que en el móvil los hay pequeños.
function pickMuscle(k){if(!$('#plist')){pickView='body';openPicker('browse')}pickMus=k||null;pickEq=0;drawPicker();const p=$('.picker');if(p)p.scrollTop=0}
document.addEventListener('click',e=>{if(!e.target.closest('.bmap.tap'))return;const k=e.detail?muscleAt(e.clientX,e.clientY):e.target.dataset.bm;if(k)pickMuscle(k)});
document.addEventListener('keydown',e=>{const k=e.target.dataset?.bm;if(k&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pickMuscle(k)}});
function gymClick(b,d,e){
 const live=S.training.live,R=S.training.routines;
 if(b.id==='s2close'){$('#sheet2')?.remove();return true}
 if(d.tm){trMode=d.tm;gv=null;editing=null;animNext=true;render();return true}
 if(d.trnew){openNewRoutine();return true}
 if(d.browse){pickView='list';openPicker('browse');$('#pq').focus();return true}
 if(d.gstart){$('#sheet')?.remove();startSession(d.gstart);return true}
 if(d.gresume){trMode='do';gv='session';animNext=true;if(location.hash!=='#training'){location.hash='training';return true}render();window.scrollTo(0,0);return true}
 if(d.redit){gv={k:'edit',id:d.redit};delArm=null;animNext=true;render();window.scrollTo(0,0);return true}
 if(d.rnew){$('#sheet')?.remove();newRoutine();return true}
 if(d.tpl){$('#sheet')?.remove();newRoutine(d.tpl);return true}
 if(d.hist){
  $('#sheet')?.remove();
  if(tab!=='training'){gvNext={k:'hist',id:d.hist,habit:openHabit};delArm=null;location.hash='training';return true} // desde el calendario del hábito
  gv={k:'hist',id:d.hist,from:gv?.k==='prog'?gv:null};delArm=null;animNext=true;render();window.scrollTo(0,0);return true}
 if(b.id==='gback'||b.id==='gback2'){const from=gv?.from,hb=gv?.habit;if(hb){habitNext=hb;gv=null;location.hash='habitos';return true}if(gv?.k==='edit')leaveEdit();gv=from??null;editing=null;delArm=null;animNext=true;render();window.scrollTo(0,0);return true}
 if(b.id==='gprev'||b.id==='gnext'){const[y,m]=gymMonth.split('-').map(Number);const nd=new Date(y,m-1+(b.id==='gprev'?-1:1),1);gymMonth=nd.getFullYear()+'-'+pad(nd.getMonth()+1);render();return true}
 if(d.prog){$('#sheet2')?.remove();$('#sheet')?.remove();gv={k:'prog',id:d.prog,from:gv};pgM=null;pgR=0;animNext=true;render();window.scrollTo(0,0);return true}
 if(b.id==='gprogs'){gv={k:'progs'};animNext=true;render();window.scrollTo(0,0);return true}
 if(d.pgm){pgM=d.pgm;render();return true}
 if(d.pgr){pgR=+d.pgr;render();return true}
 if(d.sug&&live){const e=live.ex[+d.sug],g=e&&suggestFor(e);if(!g)return true;e.sets.forEach((s,j)=>{if(!s.done){s.kg=g.sets[j].kg?kgs(g.sets[j].kg):'';s.reps=kgs(g.sets[j].reps)}});e.sug=e.x;save('training');render();return true}
 if(d.info){openExInfo(d.info);return true}
 if(d.pick){$('#sheet')?.remove();openPicker(d.pick);return true}
 if(d.pcat!=null){pickCat=d.pcat==='0'?0:d.pcat;document.querySelectorAll('#pcats .chip').forEach(c=>c.classList.toggle('on',c===b));drawPicker();return true}
 if(d.cnew){openCustomEx(null,$('#plist')?pickQ.trim():'');return true}
 if(d.cedit){openCustomEx(d.cedit);return true}
 if(d.cdel){if(delArm!==d.cdel){delArm=d.cdel;b.textContent='Toca otra vez para borrar';return true}delArm=null;S.training.custom=S.training.custom.filter(c=>c.id!==d.cdel);$('#sheet2')?.remove();save('training');render();drawPicker();toast('Ejercicio borrado. Tus rutinas e historial lo conservan.');return true}
 if(d.ct!=null&&cf){cf.t=+d.ct;document.querySelectorAll('#ctype button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});return true}
 if(d.cm&&cf){const m=+d.cm;cf.m.has(m)?cf.m.delete(m):cf.m.add(m);b.classList.toggle('on',cf.m.has(m));b.setAttribute('aria-pressed',cf.m.has(m));return true}
 if(d.guide&&live){$('#sheet')?.remove();startGuide(d.guide);return true}
 if(d.hold&&live){const[i,j]=d.hold.split(':').map(Number);startHold(i,j);return true}
 if(d.padd){addExercise(d.padd);return true}
 if(d.padd2){$('#sheet2')?.remove();addExercise(d.padd2);return true}
 if(d.smenu&&live){openSessionMenu(d.smenu);return true}
 if(d.swap&&live){$('#sheet')?.remove();openPicker({swap:+d.swap});return true}
 if(d.pview){pickView=d.pview;pickMus=null;pickEq=0;document.querySelectorAll('.pview button').forEach(c=>c.classList.toggle('on',c===b));drawPicker();return true}
 if(d.pmus!=null){pickMuscle(d.pmus);return true}
 if(d.peq){pickEq=d.peq==='0'?0:d.peq;drawPicker();return true}
 const r=gv?.k==='edit'&&R.find(r=>r.id===gv.id);
 if(d.gset&&r){const[k,m]=d.gset.split(':');setGuide(r,k,+m);return true}
 if(d.rmv&&r){const[i,dir]=d.rmv.split(':').map(Number),j=i+dir;if(r.ex[j]){[r.ex[i],r.ex[j]]=[r.ex[j],r.ex[i]];save('training');render()}return true}
 if(d.rt&&r){const[i,t]=d.rt.split(':').map(Number),e=r.ex[i];if(e&&+!!e.t!==t){e.t=t;e.reps=defReps(e.x,t);save('training');render()}return true}
 if(d.rs&&r){const[i,v]=d.rs.split(':').map(Number);if(r.ex[i]){r.ex[i].reps=v;save('training');const L=b.parentNode.scrollLeft;render();const n=document.querySelector(`[data-rs="${d.rs}"]`);if(n)n.parentNode.scrollLeft=L}return true}
 if(d.rdel&&r){r.ex.splice(+d.rdel,1);save('training');render();return true}
 if(b.id==='rdelete'&&r){if(delArm!==r.id){delArm=r.id;render();return true}S.training.routines=R.filter(x=>x!==r);gv=null;delArm=null;save('training');animNext=true;render();toast('Rutina borrada');return true}
 if(d.sdone&&live){const[i,j]=d.sdone.split(':').map(Number),e=live.ex[i],st=e?.sets[j];if(!st)return true;
  const kg=document.querySelector(`[data-sk="${i}:${j}"]`),rp=document.querySelector(`[data-sr="${i}:${j}"]`);if(kg)st.kg=kg.value.trim();if(rp)st.reps=rp.value.trim();
  if(!st.done&&!num(st.reps)){toast(e.t?'Apunta los segundos':'Apunta las repeticiones');rp?.focus();return true}
  st.done=!st.done;
  if(st.done){const nx=e.sets[j+1];if(nx&&!nx.done){if(nx.kg===''||nx.kg==null)nx.kg=st.kg}}
  save('training');render();
  if(st.done){afterSet(e);recToast(e,st)}
  return true}
 if(d.sadd&&live){const e=live.ex[+d.sadd],l=e.sets.at(-1);e.sets.push({kg:l?.kg??'',reps:l?.reps??defReps(e.x,e.t),done:false});$('#sheet')?.remove();save('training');render();return true}
 // Deshacer busca por id: el entreno puede haber cambiado o llegado de nuevo al sincronizar.
 if(d.srm&&live){const i=+d.srm,e=live.ex[i],st=e?.sets.pop();$('#sheet')?.remove();save('training');render();
  if(st)toast('Serie quitada',()=>{const q=S.training.live;if(q?.id!==live.id||q.ex[i]?.x!==e.x)return false;q.ex[i].sets.push(st)});return true}
 if(d.sexrm&&live){const i=+d.sexrm,[e]=live.ex.splice(i,1);$('#sheet')?.remove();save('training');render();
  if(e)toast('Ejercicio quitado',()=>{const q=S.training.live;if(q?.id!==live.id)return false;q.ex.splice(i,0,e)});return true}
 if(b.id==='undo'){const f=toast.undo;toast.undo=null;$('#toast').classList.remove('show');if(f){if(f()===false)toast('Ya no se puede deshacer');else{save('training');render()}}return true}
 if(b.id==='sfinish'&&live){if(!e.detail)askFinish(true);else if(!(Date.now()-hfStop.at<1500))toast('Mantén pulsado un segundo para terminar');return true}
 if(b.id==='sfinok'&&live){$('#sheet')?.remove();finishSession();return true}
 if(b.id==='sdiscard'&&live){if(delArm!=='live'){delArm='live';b.querySelector('b').textContent='Toca otra vez para descartarlo';return true}$('#sheet')?.remove();S.training.live=null;gv=null;delArm=null;save('training');animNext=true;render();toast('Entreno descartado');return true}
 if(b.id==='hdel'&&gv?.k==='hist'){if(delArm!==gv.id){delArm=gv.id;render();return true}const old=S.training.sessions.find(s=>s.id===gv.id)?.date;S.training.sessions=S.training.sessions.filter(s=>s.id!==gv.id);gv=null;delArm=null;save('training');unmarkTrain(old);animNext=true;render();toast('Entreno borrado');return true}
 return false;
}
document.addEventListener('click',async e=>{
 if(e.target.id==='sheet'||e.target.id==='sheet2'){e.target.remove();return}
 if(e.target.id==='cele'||e.target.id==='celeok'){$('#cele')?.remove();return}
 const b=e.target.closest('button,[data-open],[data-hist],[data-log]');if(!b)return;const d=b.dataset;
 if(nutriClick(b,d,e))return;
 if(trainClick(b,d))return;
 if(gymClick(b,d,e))return;
 if(d.press){pressTap(b);return}
 if(d.osc){sceneTap(b);return}
 if(b.id==='gear'){openSheet();return}
 if(b.id==='fab'){openHabitSheet();return}
 if(b.id==='bell'){openAvisos();return}
 if(d.hb){setHbTab(d.hb);return}
 if(b.id==='wkprev'||b.id==='wknext'){hbWeek=addDays(hbWeek||wkOf(today()),b.id==='wkprev'?-7:7);render();return}
 if(d.pal){setPalette(d.pal);return}
 if(d.tabt){toggleTab(d.tabt);return}
 if(b.id==='sclose'){$('#sheet')?.remove();return}
 if(b.id==='tourbtn'){$('#sheet')?.remove();openTour();return}
 if(b.id==='logout'){$('#sheet')?.remove();await store.signOut();store.resetLocal(S,DEF);localMode=false;try{localStorage.removeItem('salud.localMode')}catch(e){}render();return}
 if(b.id==='tologin'){$('#sheet')?.remove();localMode=false;try{localStorage.removeItem('salud.localMode')}catch(e){}render();return}
 if(b.id==='export'){download('grizz-'+today()+'.json',JSON.stringify(S,null,2),'application/json');return}
 if(b.id==='localbtn'){localMode=true;try{localStorage.setItem('salud.localMode','1')}catch(e){}render();return}
 if(b.id==='google'){store.signInWithGoogle().catch(err=>toast('No se pudo entrar con Google: '+(err.message||'error')));return}
 if(b.id==='relogin'){loginSent=null;render();return}
 if(d.r!=null){range=+d.r;render()}
 else if(d.del){delete S.weight.entries[d.del];save('weight');render();toast('Registro borrado')}
 else if(b.id==='wclear'){if(delArm!=='w'){delArm='w';b.textContent='Toca otra vez para confirmar';return}S.weight.entries={};delArm=null;save('weight');render()}
 else if(b.id==='demoW'){let v=84.6;for(let i=59;i>=0;i--){v+=(Math.random()-.58)*.45;if(Math.random()<.85)S.weight.entries[addDays(today(),-i)]=Math.round(v*10)/10}S.weight.goal=S.weight.goal||79;save('weight');render();toast('Datos de ejemplo cargados (puedes borrarlos en Ajustes)')}
 else if(d.tog){const h=S.habits.habits.find(x=>x.id===d.tog),t=today();if(h.auto)delete h.auto[t];if(h.done[t])delete h.done[t];else{h.done[t]=true;if(h.miss)delete h.miss[t];const s=hStreak(h),y=addDays(t,-1),ws=wkOf(t),wd=hWeekDone(h,ws),wg=hWeekGoal(h,ws);beep(990,.12,.15);toast(flex(h)?trainMsg(h):[3,7,14,21,30,60,100].includes(s)?`¡${s} días seguidos! Nuevo hito.`:wd===wg&&wg<7?`¡Meta de la semana cumplida! ${wd}/${wg}`:y>=h.created&&!h.done[y]?'¡Revancha! Nunca dos días seguidos.':`¡Hecho! Racha de ${s} ${s===1?'día':'días'}.`)}save('habits');render();if(h.train&&h.done[t]&&!trainedOn(t))openLog(null,t)}
 else if(d.nope){const h=S.habits.habits.find(x=>x.id===d.nope),t=today();if(hMiss(h,t))delete h.miss[t];else{(h.miss||(h.miss={}))[t]=true;delete h.done[t];toast(flex(h)?'Anotado: hoy no entrenas.':'Anotado como no cumplido. Mañana, a por ello.')}save('habits');render()}
 else if(d.open){animNext=true;openHabit=d.open;calMonth=null;delArm=null;render();window.scrollTo(0,0)}
 else if(b.id==='back'){animNext=true;openHabit=null;render();window.scrollTo(0,0)}
 else if(d.day){const h=S.habits.habits.find(x=>x.id===openHabit);if(h.train)openLog(null,d.day);else toggleDay(h,d.day)}
 else if(b.id==='mprev'||b.id==='mnext'){const[y,m]=calMonth.split('-').map(Number);const nd=new Date(y,m-1+(b.id==='mprev'?-1:1),1);calMonth=nd.getFullYear()+'-'+pad(nd.getMonth()+1);render()}
 else if(b.id==='erename'){const h=S.habits.habits.find(x=>x.id===openHabit);h.name=$('#ename').value.trim()||h.name;save('habits');render();toast('Nombre actualizado')}
 else if(b.id==='edel'){if(delArm!==openHabit){delArm=openHabit;render();return}S.habits.habits=S.habits.habits.filter(x=>x.id!==openHabit);openHabit=null;delArm=null;save('habits');render();toast('Hábito borrado')}
 else if(d.eic||d.ecol){const h=S.habits.habits.find(x=>x.id===openHabit);if(d.eic)h.icon=d.eic;else h.color=d.ecol;save('habits');render()}
 else if(d.ngoal){newGoal=+d.ngoal;document.querySelectorAll('#hgoals button').forEach(x=>x.classList.toggle('on',x===b))}
 else if(d.egoal){const h=S.habits.habits.find(x=>x.id===openHabit);setGoal(h,+d.egoal);save('habits');render();toast(h.goal===7?'Objetivo: todos los días':`Objetivo: ${h.goal} ${h.goal===1?'día':'días'} por semana`)}
 else if(d.goalup){const h=S.habits.habits.find(x=>x.id===d.goalup);setGoal(h,Math.min(7,hGoal(h)+1),addDays(sumWeek()||wkOf(today()),7));save('habits');render();toast(`Nueva meta: ${h.goal}/7 en ${h.name}`)}
 else if(b.id==='optndt'){S.habits.ndt=S.habits.ndt===false;save('habits');render()}
 else if(b.id==='optweak'){S.habits.weakOff=S.habits.weakOff!==true;save('habits');render()}
 else if(d.badge){const x=BADGES.find(y=>y[0]===d.badge),w=S.habits.badges?.[d.badge];toast(w?`${x[1]}: conseguido el ${parse(w).getDate()} de ${MES[parse(w).getMonth()]}`:`${x[1]}: ${x[2]}`)}
 else if(d.ic){newIcon=d.ic;document.querySelectorAll('#hicons button').forEach(x=>x.classList.toggle('on',x===b))}
 else if(d.col){newColor=d.col;document.querySelectorAll('#hcols button').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('#hicons button').forEach(x=>x.style.background=newColor)}
 else if(b.id==='ics'){const t=$('#htime').value||S.habits.reminder;S.habits.reminder=t;save('habits');const note=$('#remnote');
  try{const url=URL.createObjectURL(new Blob([buildICS(t)],{type:'text/calendar'}));const a=document.createElement('a');a.href=url;a.download='recordatorio-habitos.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);note.textContent='Listo. Abre el archivo descargado para añadir el aviso diario de las '+t+' a tu calendario.'}
  catch(err){note.textContent='No se pudo crear el archivo de calendario en este navegador.'}}
 else if(b.id==='remon'){if(await native.enableReminders()){scheduleNotif();toast('Recordatorio activado a las '+S.habits.reminder)}else toast('Sin permiso para notificaciones');refreshRemSt()}
 else if(b.id==='remoff'){await native.disableReminders();refreshRemSt();toast('Recordatorio desactivado')}
 else if(b.id==='remexact'){await native.openExactAlarmSettings()}
 else if(b.id==='notif'){const note=$('#remnote');try{if(!('Notification' in window))throw 0;const r=await Notification.requestPermission();if(r!=='granted')throw 0;scheduleNotif();note.textContent='Avisos activados: te avisaré a las '+S.habits.reminder+' mientras tengas la app abierta en este navegador.'}catch(err){note.textContent='Este navegador no permite avisos desde aquí. Usa "Añadir al calendario": funciona aunque la app esté cerrada.'}}
 else if(d.homemore)openHomeTrain();
 else if(d.homekg)openHomeWeight();
 else if(d.homefood){nDate=null;loadGen();openFoodSheet(mealNow())}
 else if(d.gonewhabit)location.hash='habitos';
 else if(d.play){$('#sheet')?.remove();startTimer(S.training.presets.find(x=>x.id===d.play))}
 else if(d.edit){$('#sheet')?.remove();editing=d.edit;gv={k:'tabata'};delArm=null;animNext=true;render();window.scrollTo(0,0)}
 else if(b.id==='pcancel'){editing=null;gv=null;delArm=null;render();window.scrollTo(0,0)}
 else if(b.id==='pdel'){if(delArm!==editing){delArm=editing;render();return}S.training.presets=S.training.presets.filter(x=>x.id!==editing);editing=null;gv=null;delArm=null;save('training');animNext=true;render();window.scrollTo(0,0);toast('Rutina borrada')}
 else if(b.id==='tpause'){T.run=!T.run;T.last=performance.now();drawTimer()}
 else if(b.id==='tskip'){if(T.guide){T.left=.001;T.run=true;T.last=performance.now()}else if(T.hold){T.ph[1].s+=15;if(T.i)T.left+=15}else if(T.rest){T.left+=15;T.ph[0].s=Math.max(T.ph[0].s,T.left)}else T.left=0.001}
 else if(b.id==='tgo'){const{i,j}=T.next;startHold(i,j);$('#timer')?.classList.add('cont')}
 else if(b.id==='tstop'){if(T.guide)endGuide(false);else if(T.hold)endHold();else if(T.next&&!T.ready)readyHold();else{stopTimer();render()}}
});
store.onChange(()=>{renderSync();const u=store.getUser()?.id??null;if(u!==lastUser){lastUser=u;if(u){localMode=false;store.pull(S,DEF).then(()=>{checkBadges(true);render();scheduleNotif()})}else render()}});
let lastUser=null;
render();scheduleNotif();
store.init().then(u=>{booting=false;lastUser=u?.id??null;if(u)store.pull(S,DEF).then(()=>{checkBadges(true);render();scheduleNotif();startWear()});else{render();startWear()}}).catch(()=>{if(!hadSession)booting=false;render();startWear()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;refreshRemSt();scheduleNotif();if(store.getUser()&&!T)store.pull(S,DEF).then(()=>{checkBadges(true);render();scheduleNotif()})});
if(native.isNative){refreshRemSt();native.onReminderTap(t=>{if(location.hash!=='#'+t)location.hash=t});
 native.onWidgetLink(([where,id])=>{
  if(where==='tabata'){const p=S.training.presets.find(x=>x.id===id);stopTimer();if(location.hash!=='#training'){location.hash='training';render()}if(p)startTimer(p);return}
  if(TABS.includes(where)&&location.hash!=='#'+where)location.hash=where});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pushWidgets()})}
else if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
