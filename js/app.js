import * as store from './store.js';
import * as native from './native.js';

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
const uid=()=>Math.random().toString(36).slice(2,9);
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),2200)};

const ICONS={
 check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 agua:'<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>',
 libro:'<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 5v16M8 7h7"/>',
 correr:'<circle cx="14" cy="4.5" r="2"/><path d="M8 21l3-6 3 2v5M6 12l3-4 4 1 3 3 3 1"/>',
 luna:'<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
 hoja:'<path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15zM5 19l7-7"/>',
 pesa:'<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
 medita:'<circle cx="12" cy="5" r="2"/><path d="M12 8v5M7 12l5 1 5-1M5 19c2-3 4-4 7-4s5 1 7 4"/>',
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
  routines:[],custom:[],sessions:[],live:null}
};
const S={};
for(const k in DEF)S[k]=store.load(k,DEF[k]);
const save=k=>{store.save(k,S[k]);if(k==='habits')scheduleNotif()};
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
function viewPeso(){
 const arr=wSeries(),st=wStats(arr),t=today(),g=S.weight.goal;
 const todayV=S.weight.entries[t];
 let goalHtml='';
 if(g&&st){const start=st.first.v,done=start===g?100:Math.max(0,Math.min(100,(start-st.last.v)/(start-g)*100));const left=st.last.v-g;
  goalHtml=`<div class="card"><h2>Objetivo <span class="sub">${fmt(g)} kg</span></h2><div class="prog"><i style="width:${done.toFixed(0)}%"></i></div><div class="hstack"><b>${done.toFixed(0)}%</b><span class="mute grow">del camino desde ${fmt(start)} kg</span><span class="mute">${Math.abs(left)<.05?'¡Conseguido!':'Faltan '+fmt(Math.abs(left))+' kg'}</span></div>${st.slope&&Math.sign(st.slope)===Math.sign(g-st.last.v)&&Math.abs(left)>=.05?`<p class="mute" style="margin:8px 0 0;font-size:14px">A tu ritmo actual (${sgn(st.slope,2)} kg/sem) llegarías hacia el ${(()=>{const d=parse(t);d.setDate(d.getDate()+Math.round(Math.abs(left/st.slope)*7));return d.getDate()+' '+MESC[d.getMonth()]+' '+d.getFullYear()})()}.</p>`:''}</div>`}
 return `<header class="hero"><div class="wrap">${GEAR}<div class="row withgear"><div><h1 class="vh">Peso</h1><p class="sync">${syncLine()}</p></div>
  <div style="text-align:right"><div class="big">${st?fmt(st.last.v):'–'}<small>kg</small></div><p style="margin:2px 0 0">${st?(st.week!=null?sgn(st.week)+' kg esta semana':'último registro'):'Sin registros aún'}</p></div></div></div></header>
 <main class="wrap lift">
  <div class="card"><h2>${todayV!=null?'Hoy ya has registrado':'Registrar peso de hoy'}</h2>
   <form id="wform" class="wform"><input id="wkg" type="number" inputmode="decimal" step="0.1" min="20" max="350" placeholder="kg" value="${todayV??(st?st.last.v:'')}" required>
   <input id="wdate" type="date" value="${t}" max="${t}" aria-label="Fecha">
   <button class="btn" type="submit">${todayV!=null?'Actualizar':'Guardar'}</button></form></div>
  ${arr.length?`<div class="card"><div class="hstack" style="justify-content:space-between"><h2 style="margin:0">Evolución</h2><div class="seg" id="range">${[[30,'30 d'],[90,'90 d'],[365,'1 año'],[0,'Todo']].map(([v,l])=>`<button data-r="${v}" class="${range===v?'on':''}">${l}</button>`).join('')}</div></div>
   <div class="fig" id="wfig"></div>
   <div class="hstack mute" style="font-size:13px;font-weight:600;gap:16px;margin-top:4px"><span><b style="color:var(--acc)">●</b> registro diario</span><span><b style="color:var(--ink)">—</b> media 7 días</span>${g?'<span><b style="color:var(--acc2)">- -</b> objetivo</span>':''}</div></div>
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
 const d0=range?addDays(t,-range+1):pts[0].d,d1=t,span=Math.max(1,diffDays(d0,d1));
 const g=S.weight.goal;let lo=Math.min(...pts.map(p=>p.v)),hi=Math.max(...pts.map(p=>p.v));
 if(g&&g>=lo-3&&g<=hi+3){lo=Math.min(lo,g);hi=Math.max(hi,g)}
 const padv=Math.max(.5,(hi-lo)*.15);lo-=padv;hi+=padv;
 const step=[.5,1,2,5,10,20].find(s=>(hi-lo)/s<=5)||50;
 const x=d=>m.l+diffDays(d0,d)/span*(W-m.l-m.r),y=v=>m.t+(hi-v)/(hi-lo)*(H-m.t-m.b);
 let s='';
 for(let v=Math.ceil(lo/step)*step;v<=hi;v+=step)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${m.l-8}" y="${y(v)+4}" text-anchor="end">${fmt(v,step<1?1:0)}</text>`;
 const nT=W<420?3:5;for(let i=0;i<=nT;i++){const d=addDays(d0,Math.round(span*i/nT)),dd=parse(d);s+=`<text x="${x(d)}" y="${H-6}" text-anchor="${i==0?'start':i==nT?'end':'middle'}">${dd.getDate()} ${MESC[dd.getMonth()]}</text>`}
 if(g)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${y(g)}" y2="${y(g)}" stroke="var(--acc2)" stroke-width="2" stroke-dasharray="6 5"/>`;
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
let openHabit=null,calMonth=null,newColor=COLORS[0],newIcon='agua';
const PHRASES=['La constancia gana a la intensidad.','No rompas la cadena.','Pequeños pasos, cada día.','Hoy cuenta. Márcalo.','Eres lo que haces a diario.','Un día más es un día ganado.'];
function hStreak(h){let t=today(),n=0;if(!h.done[t])t=addDays(t,-1);for(let d=t;h.done[d];d=addDays(d,-1))n++;return n}
function hBest(h){const ds=Object.keys(h.done).filter(d=>h.done[d]).sort();let best=0,cur=0,prev=null;for(const d of ds){cur=prev&&diffDays(prev,d)===1?cur+1:1;best=Math.max(best,cur);prev=d}return best}
function hRate(h,days=30){const t=today();const start=h.created>addDays(t,-days+1)?h.created:addDays(t,-days+1);const n=diffDays(start,t)+1;let c=0;for(let i=0;i<n;i++)if(h.done[addDays(start,i)])c++;return n?c/n:0}
function ringSvg(p,col){const R=36,C=2*Math.PI*R;return `<svg class="ring" viewBox="0 0 84 84"><circle cx="42" cy="42" r="${R}" fill="none" stroke="var(--card)" stroke-width="9"/><circle cx="42" cy="42" r="${R}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" class="ringfill" stroke-dasharray="${C*p} ${C}" transform="rotate(-90 42 42)"/><text x="42" y="47" text-anchor="middle" style="fill:var(--ink);font-size:17px;font-weight:800">${Math.round(p*100)}%</text></svg>`}
function habitForm(){return `<form id="hform"><input id="hname" maxlength="40" placeholder="p. ej. Beber 2 L de agua, Leer 20 min…" required>
   <p class="mute" style="font-size:13px;font-weight:700;margin:12px 0 6px">Icono</p><div class="swatches" id="hicons">${Object.keys(ICONS).filter(k=>k!=='check').map(k=>`<button type="button" data-ic="${k}" class="${newIcon===k?'on':''}" style="background:${newColor}">${ico(k)}</button>`).join('')}</div>
   <p class="mute" style="font-size:13px;font-weight:700;margin:12px 0 6px">Color</p><div class="swatches" id="hcols">${COLORS.map(c=>`<button type="button" data-col="${c}" class="${newColor===c?'on':''}" style="background:${c}" aria-label="Color"></button>`).join('')}</div>
   <p style="margin:14px 0 0"><button class="btn" type="submit">Añadir hábito</button></p></form>`}
function viewHabitos(){
 if(!viewHabitos.c){viewHabitos.c=1;const a=getComputedStyle(document.documentElement).getPropertyValue('--acc').trim();if(/^#[0-9a-f]{6}$/i.test(a)){if(!COLORS.includes(a))COLORS.unshift(a);newColor=a}}
 const H=S.habits.habits,t=today();
 const doneToday=H.filter(h=>h.done[t]).length;
 const p=H.length?doneToday/H.length:0;
 const bestStreak=Math.max(0,...H.map(hStreak));
 const phrase=H.length&&doneToday===H.length?'¡Día completo! Así se hace.':PHRASES[new Date().getDate()%PHRASES.length];
 if(openHabit){const h=H.find(x=>x.id===openHabit);if(h)return viewHabit(h);openHabit=null}
 return `<header class="hero"><div class="wrap">${GEAR}<div class="row withgear"><div><h1 class="vh">Hábitos</h1><p>${new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})}</p></div>
  <div style="text-align:right"><div class="big">${doneToday}<small>/ ${H.length}</small></div><p style="margin:2px 0 0">hechos hoy</p></div></div></div></header>
 <main class="wrap lift">
  ${H.length?`<div class="card"><div class="ring-row">${ringSvg(p,'var(--acc2)')}<div><div class="quote">${phrase}</div><div class="mute" style="font-size:14px;font-weight:600;margin-top:4px"><span class="flame">${FLAME} ${bestStreak}</span> ${bestStreak===1?"día":"días"} es tu mejor racha activa</div></div></div></div>
  ${H.map(h=>{const on=!!h.done[t],st=hStreak(h);return `<div class="card"><div class="habit"><button class="hico" style="background:${h.color};border:0" data-open="${h.id}" aria-label="Ver calendario">${ico(h.icon)}</button>
   <div data-open="${h.id}" style="cursor:pointer"><div class="hname">${esc(h.name)}</div><div class="hmeta"><span class="flame">${FLAME} ${st} ${st===1?'día':'días'}</span><span>${Math.round(hRate(h)*100)}% este mes</span></div></div>
   <button class="check ${on?'on':''}" style="${on?'background:'+h.color:''}" data-tog="${h.id}" aria-label="Marcar hoy">${ico('check',3)}</button></div>
   <div class="week">${Array.from({length:14},(_,i)=>{const d=addDays(t,i-13);return `<i title="${d}" class="${h.done[d]&&d===t?'on':''}" style="${h.done[d]?'background:'+h.color:d<h.created?'opacity:.35':''}"></i>`}).join('')}</div></div>`}).join('')}`
  :`<div class="card empty"><svg viewBox="0 0 120 80"><g fill="var(--acc2)">${Array.from({length:21},(_,i)=>`<rect x="${6+(i%7)*16}" y="${8+Math.floor(i/7)*24}" width="12" height="18" rx="4" opacity="${[1,1,1,.2,1,1,1,1,.2,1,1,1,1,1,1,1,1,1,1,.2,.2][i]}"/>`).join('')}</g></svg><b style="color:var(--ink)">Crea tu primer hábito</b><br>Pulsa el botón + de abajo y márcalo cada día para hacer crecer tu racha.</div>`}
  ${native.isNative?viewReminderNative():`<div class="card"><h2>Recordatorio diario</h2><p class="mute" style="margin:-4px 0 12px;font-size:14px">Añade un aviso diario a tu calendario del móvil para acordarte de marcar tus hábitos.</p>
   <div class="hstack"><input id="htime" type="time" value="${esc(S.habits.reminder)}" style="width:130px"><button class="btn ghost" id="ics">Añadir al calendario</button><button class="btn plain sm" id="notif">Avisos en este navegador</button></div>
   <p class="mute" id="remnote" style="font-size:13px;margin:10px 0 0">El archivo .ics crea un evento que se repite cada día a esa hora con alarma. Ábrelo en tu móvil para importarlo.</p></div>`}
 </main><button class="fab" id="fab" aria-label="Nuevo hábito"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>`;
}
function viewHabit(h){
 const t=today();if(!calMonth)calMonth=t.slice(0,7);
 const [Y,M]=calMonth.split('-').map(Number),first=new Date(Y,M-1,1),days=new Date(Y,M,0).getDate(),off=(first.getDay()+6)%7;
 let cells='';for(let i=0;i<off;i++)cells+='<span></span>';
 for(let d=1;d<=days;d++){const k=Y+'-'+pad(M)+'-'+pad(d);const fut=k>t,on=!!h.done[k],miss=!on&&!fut&&k>=h.created&&k<t;
  cells+=`<button data-day="${k}" class="${on?'done':''} ${miss?'miss':''} ${k===t?'today':''}" style="${on?'background:'+h.color:''}" ${fut?'disabled':''}>${d}</button>`}
 const monthDone=Object.keys(h.done).filter(k=>h.done[k]&&k.startsWith(calMonth)).length;
 return `<header class="hero" style="background:${h.color};color:#17120f;--mute:#17120fb3;--ink:#17120f"><div class="wrap"><button class="btn sm" style="background:#17120f22;color:#17120f" id="back">‹ Hábitos</button>
  <div class="row" style="margin-top:14px"><div><h1>${esc(h.name)}</h1><p>desde el ${parse(h.created).getDate()} de ${MES[parse(h.created).getMonth()]}</p></div><div style="text-align:right"><div class="big">${hStreak(h)}<small>${hStreak(h)===1?'día':'días'}</small></div><p style="margin:2px 0 0">racha actual</p></div></div></div></header>
 <main class="wrap lift">
  <div class="card"><div class="hstack" style="justify-content:space-between;margin-bottom:12px"><button class="btn plain sm" id="mprev">‹</button><h2 style="margin:0;text-transform:capitalize">${MES[M-1]} ${Y}</h2><button class="btn plain sm" id="mnext" ${calMonth>=t.slice(0,7)?'disabled style="opacity:.3"':''}>›</button></div>
   <div class="cal">${['L','M','X','J','V','S','D'].map(d=>`<span class="dn">${d}</span>`).join('')}${cells}</div>
   <p class="mute" style="font-size:13px;margin:12px 0 0">Toca un día para marcarlo o desmarcarlo. En rojo, los días que no lo cumpliste.</p></div>
  <div class="card"><div class="stats">
   <div class="stat"><span>Racha actual</span><b class="flame" style="font-size:22px">${FLAME} ${hStreak(h)}</b></div>
   <div class="stat"><span>Mejor racha</span><b>${hBest(h)} ${hBest(h)===1?'día':'días'}</b></div>
   <div class="stat"><span>Este mes</span><b>${monthDone} ${monthDone===1?'día':'días'}</b></div>
   <div class="stat"><span>Últimos 30 días</span><b>${Math.round(hRate(h)*100)}%</b></div>
   <div class="stat"><span>Total cumplido</span><b>${Object.values(h.done).filter(Boolean).length}</b></div>
   <div class="stat"><span>Próxima meta</span><b>${[3,7,14,21,30,60,100,365].find(n=>n>hStreak(h))||'∞'} días</b></div>
  </div></div>
  <div class="card"><h2>Editar</h2><div class="hstack"><input id="ename" value="${esc(h.name)}" maxlength="40" class="grow" style="flex:1;width:auto"><button class="btn ghost sm" id="erename">Guardar</button></div>
   <p class="mute" style="font-size:13px;font-weight:700;margin:14px 0 6px">Icono</p><div class="swatches">${Object.keys(ICONS).filter(k=>k!=='check').map(k=>`<button type="button" data-eic="${k}" class="${h.icon===k?'on':''}" style="background:${h.color}" aria-label="Icono">${ico(k)}</button>`).join('')}</div>
   <p class="mute" style="font-size:13px;font-weight:700;margin:12px 0 6px">Color</p><div class="swatches">${COLORS.map(c=>`<button type="button" data-ecol="${c}" class="${h.color===c?'on':''}" style="background:${c}" aria-label="Color"></button>`).join('')}</div>
   <p style="margin:14px 0 0"><button class="btn plain sm" id="edel" style="color:var(--bad)">${delArm===h.id?'Toca otra vez para borrar':'Borrar hábito'}</button></p></div>
 </main>`;
}
let delArm=null;
function buildICS(time){
 const [hh,mm]=time.split(':');const d=today().replace(/-/g,'');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Grizz//ES','BEGIN:VEVENT','UID:habitos-'+uid()+'@grizz','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+d+'T'+hh+mm+'00','DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:Marcar mis hábitos','DESCRIPTION:Abre Grizz Health y marca los hábitos de hoy. ¡No rompas la racha!','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Marcar mis hábitos','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
}
// Recordatorio en la app Android: notificación del sistema aunque la app esté cerrada.
let remSt=null;
function refreshRemSt(){if(!native.isNative)return;native.reminderStatus().then(r=>{const ch=JSON.stringify(r)!==JSON.stringify(remSt);remSt=r;if(ch&&tab==='habitos'&&!openHabit)render()}).catch(()=>{})}
function viewReminderNative(){
 const st=remSt?.state,on=st==='on';
 const note=!remSt?'':on?`Te avisaré cada día a las ${esc(S.habits.reminder)} si te quedan hábitos por marcar.`:st==='denied'?'Las notificaciones están bloqueadas. Actívalas en Ajustes de Android → Apps → Grizz → Notificaciones.':st==='off'?'Recordatorio desactivado.':'Activa el aviso y te recordaré marcar tus hábitos aunque la app esté cerrada.';
 return `<div class="card"><h2>Recordatorio diario</h2><p class="mute" style="margin:-4px 0 12px;font-size:14px">Una notificación a la hora que elijas para que no se te escape ningún día.</p>
   <div class="hstack"><input id="htime" type="time" value="${esc(S.habits.reminder)}" style="width:130px">${on?'<button class="btn plain sm" id="remoff">Desactivar</button>':`<button class="btn" id="remon">${st==='denied'?'Reintentar':'Activar recordatorio'}</button>`}</div>
   <p class="mute" style="font-size:13px;margin:10px 0 0">${note}</p>
   ${on&&remSt&&!remSt.exact?'<p class="mute" style="font-size:13px;margin:8px 0 0">Android puede retrasar el aviso unos minutos. <button class="btn plain sm" id="remexact">Permitir hora exacta</button></p>':''}</div>`;
}
let notifTimer=null;
function scheduleNotif(){
 if(native.isNative){native.scheduleReminders(S.habits.habits,S.habits.reminder,today());return}
 clearTimeout(notifTimer);
 try{if(!('Notification' in window)||Notification.permission!=='granted')return}catch(e){return}
 const [hh,mm]=S.habits.reminder.split(':').map(Number);const now=new Date(),at=new Date();at.setHours(hh,mm,0,0);if(at<=now)at.setDate(at.getDate()+1);
 notifTimer=setTimeout(()=>{const pend=S.habits.habits.filter(h=>!h.done[today()]).length;if(pend)try{new Notification('Grizz Health',{body:`Te quedan ${pend} hábitos por marcar hoy`})}catch(e){}scheduleNotif()},at-now);
}

// ---------- training ----------
let editing=null;
const totalSecs=p=>p.prep+p.sets*(p.rounds*p.work+(p.rounds-1)*p.rest)+(p.sets-1)*p.setRest;
const mmss=s=>Math.floor(s/60)+':'+pad(Math.round(s%60));
const trSeg=()=>`<div class="seg trseg">${[['gym','Musculación'],['tabata','TABATA']].map(([k,l])=>`<button data-tm="${k}" class="${trMode===k?'on':''}">${l}</button>`).join('')}</div>`;
function viewTraining(){
 if(trMode==='gym')return viewGymRoot();
 const P=S.training.presets;
 return `<header class="hero"><div class="wrap">${GEAR}<div class="row withgear"><div><h1 class="vh">Training</h1><p>Temporizador TABATA</p></div>
  <div style="text-align:right"><div class="big">${P.length}<small>rutinas</small></div></div></div></div></header>
 <main class="wrap lift">${trSeg()}
  ${P.map(p=>`<div class="card"><div class="preset"><div><div class="pn">${esc(p.name)}</div><div class="chips"><span class="chip">${p.work}s trabajo</span><span class="chip">${p.rest}s descanso</span><span class="chip">${p.rounds} rondas × ${p.sets} ${p.sets===1?'serie':'series'}</span><span class="chip">${mmss(totalSecs(p))} total</span></div>
   <div style="margin-top:8px" class="hstack"><button class="btn plain sm" data-edit="${p.id}">Editar</button></div></div>
   <button class="play" data-play="${p.id}" aria-label="Empezar"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></button></div></div>`).join('')}
  <div class="card"><h2>${editing&&editing!=='new'?'Editar rutina':'Nueva rutina'}</h2>${presetForm()}</div> 
 </main>`;
}
function presetForm(){
 const p=editing&&editing!=='new'?S.training.presets.find(x=>x.id===editing):{name:'',prep:10,work:20,rest:10,rounds:8,sets:1,setRest:60};
 const f=(k,l,min,max)=>`<label>${l}<input type="number" inputmode="numeric" id="p_${k}" value="${p[k]}" min="${min}" max="${max}" required></label>`;
 return `<form id="pform" class="form"><label class="full">Nombre<input id="p_name" value="${esc(p.name)}" maxlength="30" placeholder="p. ej. Cardio, Piernas…" required></label>
  ${f('work','Trabajo (s)',5,600)}${f('rest','Descanso (s)',0,600)}${f('rounds','Rondas',1,50)}${f('sets','Series',1,20)}${f('setRest','Descanso entre series (s)',0,900)}${f('prep','Preparación (s)',0,120)}
  <div class="full hstack"><button class="btn" type="submit">${editing&&editing!=='new'?'Guardar cambios':'Guardar rutina'}</button>${editing&&editing!=='new'?`<button class="btn plain" type="button" id="pcancel">Cancelar</button><button class="btn plain" type="button" id="pdel" style="color:var(--bad)">${delArm===editing?'Confirmar borrado':'Borrar'}</button>`:''}</div></form>`;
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
 if(T.run){T.left-=(now-T.last)/1000;
  const sec=Math.ceil(T.left);if(sec<=3&&sec>0&&T.lastBeep!==sec){T.lastBeep=sec;beep(880,.1)}
  if(T.left<=0){T.i++;T.lastBeep=null;if(T.i>=T.ph.length){finishTimer();return}T.left+=T.ph[T.i].s;beep(T.ph[T.i].k==='work'?1320:520,.35,.35)}}
 T.last=now;drawTimer();T.raf=requestAnimationFrame(tick);
}
function drawTimer(){
 const el=$('#timer');if(!el||!T)return;const c=T.ph[T.i],nx=T.ph[T.i+1];
 const R=46,C=2*Math.PI*R,frac=Math.max(0,T.left/c.s);
 const elapsed=T.ph.slice(0,T.i).reduce((a,b)=>a+b.s,0)+c.s-T.left,tot=T.ph.reduce((a,b)=>a+b.s,0);
 if(!el.dataset.built){
  el.dataset.built='1';
  el.innerHTML=`<div style="text-align:center"><div style="font-weight:700;opacity:.8">${esc(T.p.name)}</div><div class="ph" id="tph"></div></div>
  <div class="tring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${R}" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="6"/><circle id="tarc" cx="50" cy="50" r="${R}" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg><div class="tnum" id="tnum"></div></div>
  <div style="text-align:center"><div class="info" id="tinfo"></div><div class="next" id="tnext" style="margin-top:6px"></div></div>
  <div class="ctl"><button id="tstop" aria-label="Terminar"><svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg></button>
  <button class="main" id="tpause" aria-label="Pausa"></button>
  <button id="tskip" aria-label="${T.rest?'Añadir 15 segundos':'Saltar'}">${T.rest?'<b style="font:800 22px/1 var(--disp)">+15</b>':'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 5v14l9-7zM15 5h3v14h-3z"/></svg>'}</button></div>`;
 }
 const set=(id,v,prop='textContent')=>{const n=document.getElementById(id);if(n&&n[prop]!==v)n[prop]=v};
 el.style.setProperty('--ph',c.c);el.style.setProperty('--phInk',c.k==='work'||c.k==='rest'?'var(--accInk)':'var(--ink)');
 set('tph',c.n);{const n=document.getElementById('tnum'),v=String(Math.max(0,Math.ceil(T.left)));if(n.textContent!==v){n.textContent=v;n.classList.remove('tick');void n.offsetWidth;n.classList.add('tick')}}
 document.getElementById('tarc').setAttribute('stroke-dasharray',(C*frac).toFixed(2)+' '+C);
 if(T.rest){set('tinfo','<span>Siguiente</span>','innerHTML');set('tnext',T.label||'Última serie hecha')}
 else{set('tinfo',`<span>Ronda ${c.r||'–'}/${T.p.rounds}</span><span>Serie ${c.set||1}/${T.p.sets}</span><span>${mmss(Math.max(0,tot-elapsed))}</span>`,'innerHTML');
 set('tnext',nx?'Siguiente: '+nx.n.replace('¡','').replace('!','')+' · '+nx.s+'s':'Último intervalo')}
 const ic=T.run?'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>':'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
 const pb=document.getElementById('tpause');if(pb.dataset.run!==String(T.run)){pb.dataset.run=String(T.run);pb.innerHTML=ic}
}
function stopTimer(){if(!T)return;cancelAnimationFrame(T.raf);try{T.wl?.release()}catch(e){}T=null;$('#timer')?.remove()}
function finishTimer(){if(T.rest){beep(1320,.25);setTimeout(()=>beep(1760,.35),260);stopTimer();render();toast('¡A por la siguiente serie!');return}const n=T.p.name,dur=totalSecs(T.p);beep(1320,.2);setTimeout(()=>beep(1320,.2),250);setTimeout(()=>beep(1760,.5),500);stopTimer();toast(`¡${n} completado! ${mmss(dur)} de trabajo.`)}

// ---------- musculación ----------
// training.routines → [{id,name,ex:[{x,n,sets,reps,rest}]}]   x: 'w<id>' (wger) o 'c<id>' (propio)
// training.custom   → [{id:'c…',n,c}]
// training.sessions → [{id,r,name,date,start,end,ex:[{x,n,sets:[{kg,reps}]}]}]
// training.live     → sesión en curso (sobrevive a recargas y se sincroniza)
let trMode=(()=>{try{return localStorage.getItem('salud.trMode')||'gym'}catch(e){return 'gym'}})();
let gv=null,gymMonth=null,CAT=null,catP=null;
const BACK_ICO='‹';
const TPL={
 torso:{name:'Torso',ex:[[73,'Press de banca',4,8,120],[83,'Remo inclinado con barra',4,8,120],[418,'Press militar',3,10,90],[475,'Dominadas',3,8,120],[348,'Elevación lateral con mancuernas',3,12,60],[91,'Curl con barra',3,10,60],[1185,'Extensión de tríceps en polea con cuerda',3,12,60]]},
 pierna:{name:'Pierna',ex:[[615,'Sentadillas',4,8,150],[184,'Peso muerto convencional',3,5,150],[371,'Prensa de piernas',3,10,120],[364,'Curl femoral',3,12,60],[294,'Hip thrust con barra',3,10,90],[146,'Gemelos en prensa',4,15,45]]},
 full:{name:'Full body',ex:[[615,'Sentadillas',3,8,120],[73,'Press de banca',3,8,120],[81,'Remo con mancuernas',3,10,90],[567,'Press militar con mancuernas',3,10,90],[1307,'Plancha frontal',3,1,60]]}
};
function loadCat(){
 if(CAT)return Promise.resolve(CAT);
 return catP||(catP=fetch('data/exercises.json').then(r=>r.ok?r.json():Promise.reject()).catch(()=>null).then(j=>{
  CAT=j&&j.ex?j:{ex:[],muscles:{},cats:{},equip:{},imgBase:''};CAT.by={};for(const e of CAT.ex)CAT.by['w'+e.id]=e;
  if(tab==='training'&&!T)render();return CAT}));
}
const CATS_ES={10:'Abdomen',8:'Brazos',12:'Espalda',14:'Gemelos',15:'Cardio',11:'Pecho',9:'Piernas',13:'Hombros'};
const exInfo=x=>x?.[0]==='c'?S.training.custom.find(c=>c.id===x):CAT?.by[x];
const exName=it=>it.n||exInfo(it.x)?.n||'Ejercicio';
const exImg=x=>{const e=exInfo(x);return e?.i&&CAT?.imgBase?CAT.imgBase+e.i:null};
const thumb=(x,sz=44)=>{const u=exImg(x);return `<span class="thumb" style="width:${sz}px;height:${sz}px">${ico('pesa')}${u?`<img src="${esc(u)}" alt="" loading="lazy" onerror="this.remove()">`:''}</span>`};
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isNaN(n)?null:n};
const kgf=v=>{const n=num(v);return n==null?'–':n.toLocaleString('es-ES',{maximumFractionDigits:2})};
const kgs=v=>v==null||v===''?'':String(v).replace('.',',');
const fold=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const sessVol=ss=>ss.ex.reduce((a,e)=>a+e.sets.reduce((b,st)=>b+(num(st.kg)||0)*(num(st.reps)||0),0),0);
const sessSets=ss=>ss.ex.reduce((a,e)=>a+e.sets.length,0);
const dur=ss=>Math.max(1,Math.round((ss.end-ss.start)/6e4));
function lastSets(x){const L=S.training.sessions;for(let i=L.length-1;i>=0;i--){const e=L[i].ex.find(e=>e.x===x);if(e&&e.sets.length)return{sets:e.sets,date:L[i].date}}return null}
function setsTxt(sets){
 if(!sets.length)return '';
 const same=sets.every(s=>s.kg===sets[0].kg&&s.reps===sets[0].reps);
 if(same)return `${sets.length}×${kgf(sets[0].reps)}${num(sets[0].kg)?' · '+kgf(sets[0].kg)+' kg':''}`;
 return sets.map(s=>(num(s.kg)?kgf(s.kg)+'×':'')+kgf(s.reps)).join(', ')+(sets.some(s=>num(s.kg))?' kg':'');
}
const dmy=d=>{const x=parse(d);return x.getDate()+' '+MESC[x.getMonth()]};
function weekStart(){const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));return ymd(d)}

function viewGymRoot(){
 loadCat();
 if(gv==='session'&&S.training.live)return viewSession();
 if(gv?.k==='edit'){const r=S.training.routines.find(r=>r.id===gv.id);if(r)return viewRoutineEdit(r)}
 if(gv?.k==='hist'){const ss=S.training.sessions.find(s=>s.id===gv.id);if(ss)return viewSessionDetail(ss)}
 gv=null;
 const R=S.training.routines,L=S.training.sessions,t=today(),ws=weekStart();
 const week=L.filter(s=>s.date>=ws).length,month=L.filter(s=>s.date.startsWith(t.slice(0,7))).length;
 const lastOf=id=>{for(let i=L.length-1;i>=0;i--)if(L[i].r===id)return L[i].date;return null};
 const lv=S.training.live;
 return `<header class="hero"><div class="wrap">${GEAR}<div class="row withgear"><div><h1 class="vh">Training</h1><p>Musculación</p></div>
  <div style="text-align:right"><div class="big">${week}<small>${week===1?'entreno':'entrenos'}</small></div><p style="margin:2px 0 0">esta semana</p></div></div></div></header>
 <main class="wrap lift">${trSeg()}
  ${lv?`<div class="card live"><div class="preset"><div><div class="tlabel" style="color:var(--accInk);opacity:.8">Sesión en curso</div><div class="pn">${esc(lv.name)}</div>
   <div class="chips"><span class="chip">${lv.ex.reduce((a,e)=>a+e.sets.filter(s=>s.done).length,0)}/${lv.ex.reduce((a,e)=>a+e.sets.length,0)} series</span><span class="chip">desde las ${new Date(lv.start).toTimeString().slice(0,5)}</span></div></div>
   <button class="play" data-gresume="1" aria-label="Continuar"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></button></div></div>`:''}
  ${R.map(r=>{const sets=r.ex.reduce((a,e)=>a+(+e.sets||0),0),ld=lastOf(r.id);return `<div class="card"><div class="preset"><div><div class="pn">${esc(r.name)}</div>
   <div class="chips"><span class="chip">${r.ex.length} ${r.ex.length===1?'ejercicio':'ejercicios'}</span><span class="chip">${sets} series</span><span class="chip">${ld?'última: '+dmy(ld):'sin estrenar'}</span></div>
   <div class="rlist mute">${r.ex.slice(0,4).map(e=>esc(exName(e))).join(' · ')}${r.ex.length>4?' · …':''}</div>
   <div style="margin-top:8px" class="hstack"><button class="btn plain sm" data-redit="${r.id}">Editar</button></div></div>
   <button class="play" data-gstart="${r.id}" aria-label="Empezar ${esc(r.name)}"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></button></div></div>`}).join('')}
  ${R.length?`<div class="hstack" style="margin:0 0 12px"><button class="btn ghost" data-rnew="1">+ Nueva rutina</button></div>`
  :`<div class="card empty"><svg viewBox="0 0 120 80" fill="none" stroke="var(--acc)" stroke-width="7" stroke-linecap="round"><path d="M30 22v36M16 30v20M90 22v36M104 30v20M30 40h60"/></svg><b style="color:var(--ink)">Crea tu primera rutina</b><br>Elige ejercicios, series y repeticiones. Luego registra cada serie con su peso y Grizz te recordará lo que hiciste la última vez.
   <p style="margin:16px 0 0"><button class="btn" data-rnew="1">Crear rutina</button></p>
   <p style="margin:14px 0 6px;font-size:13px;font-weight:700">O empieza con una plantilla</p><div class="hstack" style="justify-content:center">${Object.entries(TPL).map(([k,v])=>`<button class="btn ghost sm" data-tpl="${k}">${v.name}</button>`).join('')}</div></div>`}
  ${L.length?`<div class="card"><h2>Historial</h2>${gymCal()}
   <div class="stats" style="margin-top:14px"><div class="stat"><span>Este mes</span><b>${month}</b><span>${month===1?'entreno':'entrenos'}</span></div><div class="stat"><span>Total</span><b>${L.length}</b><span>${L.length===1?'entreno':'entrenos'}</span></div><div class="stat"><span>Volumen semana</span><b>${fmt(L.filter(s=>s.date>=ws).reduce((a,s)=>a+sessVol(s),0)/1000,1)}</b><span>toneladas</span></div></div>
   <ul class="list" style="margin-top:8px">${L.slice(-6).reverse().map(s=>`<li data-hist="${s.id}" style="cursor:pointer"><span class="grow"><b>${esc(s.name)}</b><br><span class="mute" style="font-size:13px;font-weight:600">${dmy(s.date)} · ${dur(s)} min · ${sessSets(s)} series</span></span><b>${kgf(Math.round(sessVol(s)))} kg</b></li>`).join('')}</ul></div>`:''}
  ${R.length?`<p class="mute" style="font-size:13px;margin:4px 4px 0">Plantillas: ${Object.entries(TPL).map(([k,v])=>`<button class="linkbtn" data-tpl="${k}">${v.name}</button>`).join(' · ')}</p>`:''}
 </main>`;
}
function gymCal(){
 const t=today();if(!gymMonth)gymMonth=t.slice(0,7);
 const [Y,M]=gymMonth.split('-').map(Number),first=new Date(Y,M-1,1),days=new Date(Y,M,0).getDate(),off=(first.getDay()+6)%7;
 const by={};for(const s of S.training.sessions)(by[s.date]=by[s.date]||[]).push(s);
 let cells='';for(let i=0;i<off;i++)cells+='<span></span>';
 for(let d=1;d<=days;d++){const k=Y+'-'+pad(M)+'-'+pad(d),ss=by[k];cells+=`<button ${ss?`data-hist="${ss.at(-1).id}"`:'disabled'} class="${ss?'gdone':''} ${k===t?'today':''}">${d}</button>`}
 return `<div class="hstack" style="justify-content:space-between;margin-bottom:10px"><button class="btn plain sm" id="gprev">‹</button><b style="font:800 18px/1 var(--disp);text-transform:uppercase;letter-spacing:.03em">${MES[M-1]} ${Y}</b><button class="btn plain sm" id="gnext" ${gymMonth>=t.slice(0,7)?'disabled style="opacity:.3"':''}>›</button></div>
  <div class="cal gcal">${['L','M','X','J','V','S','D'].map(d=>`<span class="dn">${d}</span>`).join('')}${cells}</div>`;
}
const subHero=(title,sub,right,back='‹ Musculación')=>`<header class="hero"><div class="wrap"><button class="btn plain sm" id="gback">${back}</button>
  <div class="row" style="margin-top:14px"><div><h1 class="ttl">${esc(title)}</h1>${sub?`<p>${sub}</p>`:''}</div>${right||''}</div></div></header>`;
function viewRoutineEdit(r){
 return subHero(r.name||'Rutina',`${r.ex.length} ${r.ex.length===1?'ejercicio':'ejercicios'}`,'')+`
 <main class="wrap lift">
  <div class="card"><label class="form" style="display:block"><span class="mute" style="font-size:13px;font-weight:700">Nombre</span><input id="rname" value="${esc(r.name)}" maxlength="30" placeholder="p. ej. Torso A, Pierna…" style="margin-top:4px"></label></div>
  ${r.ex.map((e,i)=>`<div class="card"><div class="exhead">${thumb(e.x)}<button class="exname" data-info="${e.x}">${esc(exName(e))}</button>
    <div class="hstack" style="gap:2px"><button class="x" data-rmv="${i}:-1" aria-label="Subir" ${i?'':'disabled style="opacity:.25"'}>↑</button><button class="x" data-rmv="${i}:1" aria-label="Bajar" ${i<r.ex.length-1?'':'disabled style="opacity:.25"'}>↓</button><button class="x" data-rdel="${i}" aria-label="Quitar">×</button></div></div>
   <div class="form f3" style="margin-top:12px"><label>Series<input data-rf="${i}:sets" type="number" inputmode="numeric" min="1" max="20" value="${e.sets}"></label><label>Reps<input data-rf="${i}:reps" type="number" inputmode="numeric" min="1" max="100" value="${e.reps}"></label><label>Descanso (s)<input data-rf="${i}:rest" type="number" inputmode="numeric" min="0" max="900" step="15" value="${e.rest}"></label></div></div>`).join('')}
  <div class="hstack" style="margin-bottom:12px"><button class="btn" data-pick="routine">+ Añadir ejercicio</button><button class="btn plain" id="gback2">Hecho</button></div>
  <div class="card"><div class="hstack"><button class="btn plain sm" data-gstart="${r.id}" ${r.ex.length?'':'disabled style="opacity:.4"'}>Empezar ahora</button><button class="btn plain sm" id="rdelete" style="color:var(--bad)">${delArm===r.id?'Toca otra vez para borrar':'Borrar rutina'}</button></div></div>
 </main>`;
}
function viewSession(){
 const lv=S.training.live,done=lv.ex.reduce((a,e)=>a+e.sets.filter(s=>s.done).length,0),tot=lv.ex.reduce((a,e)=>a+e.sets.length,0);
 return subHero(lv.name,`${done}/${tot} series hechas`,`<div><div class="big" id="elapsed"><span>${mmss(Math.floor((Date.now()-lv.start)/1000))}</span></div></div>`,'‹ Salir (sigue en curso)')+`
 <main class="wrap lift">
  ${lv.ex.map((e,i)=>{const l=lastSets(e.x),fin=e.sets.length&&e.sets.every(s=>s.done);return `<div class="card ${fin?'exdone':''}"><div class="exhead">${thumb(e.x)}<div><button class="exname" data-info="${e.x}">${esc(exName(e))}</button>
    <div class="mute" style="font-size:13px;font-weight:600">${l?`Última vez (${dmy(l.date)}): ${setsTxt(l.sets)}`:'Primera vez: apunta tu marca'}${e.rest?` · descanso ${e.rest}s`:''}</div></div></div>
   <div class="sets">${e.sets.map((s,j)=>`<div class="setrow ${s.done?'on':''}"><span class="sn">${j+1}</span>
     <label><input data-sk="${i}:${j}" inputmode="decimal" value="${esc(s.kg)}" placeholder="–" aria-label="Kilos serie ${j+1}"><small>kg</small></label>
     <label><input data-sr="${i}:${j}" inputmode="numeric" value="${esc(s.reps)}" placeholder="–" aria-label="Repeticiones serie ${j+1}"><small>reps</small></label>
     <button class="check" data-sdone="${i}:${j}" aria-label="Serie hecha">${ico('check',3)}</button></div>`).join('')}</div>
   <div class="hstack" style="margin-top:10px"><button class="btn plain sm" data-sadd="${i}">+ Serie</button>${e.sets.length>1&&!e.sets.at(-1).done?`<button class="btn plain sm" data-srm="${i}">− Serie</button>`:''}${e.sets.some(s=>s.done)?'':`<button class="btn plain sm" data-sexrm="${i}" style="margin-left:auto">Quitar ejercicio</button>`}</div></div>`}).join('')}
  <div class="hstack" style="margin-bottom:12px"><button class="btn plain" data-pick="session">+ Añadir ejercicio</button></div>
  <div class="card"><button class="btn" id="sfinish" style="width:100%">Terminar entreno</button>
   <p style="margin:12px 0 0;text-align:center"><button class="btn plain sm" id="sdiscard" style="color:var(--bad)">${delArm==='live'?'Toca otra vez para descartarlo':'Descartar entreno'}</button></p></div>
 </main>`;
}
function viewSessionDetail(ss){
 const vol=sessVol(ss),reps=ss.ex.reduce((a,e)=>a+e.sets.reduce((b,s)=>b+(num(s.reps)||0),0),0);
 const fresh=gv.fresh;
 return subHero(ss.name,`${parse(ss.date).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})}`,`<div><div class="big">${dur(ss)}<small>min</small></div>${fresh?'<p style="margin:2px 0 0">¡Entreno completado!</p>':''}</div>`)+`
 <main class="wrap lift">
  <div class="card"><div class="stats"><div class="stat"><span>Series</span><b>${sessSets(ss)}</b></div><div class="stat"><span>Repeticiones</span><b>${reps}</b></div><div class="stat"><span>Volumen</span><b>${kgf(Math.round(vol))}</b><span>kg levantados</span></div></div></div>
  ${ss.ex.map(e=>`<div class="card"><div class="exhead">${thumb(e.x)}<button class="exname" data-info="${e.x}">${esc(exName(e))}</button></div>
   <ul class="list" style="margin-top:6px">${e.sets.map((s,j)=>`<li><span class="sn">${j+1}</span><span class="grow"><b>${num(s.kg)?kgf(s.kg)+' kg':'Sin peso'}</b></span><b>${kgf(s.reps)} reps</b></li>`).join('')}</ul></div>`).join('')}
  <div class="card"><button class="btn plain sm" id="hdel" style="color:var(--bad)">${delArm===ss.id?'Toca otra vez para borrar':'Borrar este entreno'}</button></div>
 </main>`;
}

// selector de ejercicios (hoja inferior)
let pickFor=null,pickCat=0,pickQ='';
function openPicker(target){
 pickFor=target;pickQ='';pickCat=0;
 const el=document.createElement('div');el.className='sheet';el.id='sheet';
 el.innerHTML=`<div class="picker"><div class="hstack" style="justify-content:space-between;margin-bottom:12px"><h2 style="margin:0;font:800 24px/1 var(--disp);text-transform:uppercase">Añadir ejercicio</h2><button class="x" id="sclose" aria-label="Cerrar">×</button></div>
  <input id="pq" type="search" placeholder="Buscar: press, sentadilla, remo…" autocomplete="off">
  <div class="chips pcats" id="pcats">${[[0,'Todos'],...Object.entries(CATS_ES),['c','Propios']].map(([k,l])=>`<button class="chip ${String(pickCat)===String(k)?'on':''}" data-pcat="${k}">${l}</button>`).join('')}</div>
  <ul class="list plist" id="plist"></ul>
  <details class="pcustom"><summary>Crear ejercicio propio</summary><form id="cform" class="hstack" style="margin-top:10px"><input id="cname" maxlength="40" placeholder="Nombre del ejercicio" required style="flex:1;width:auto"><select id="ccat" style="width:auto">${Object.entries(CATS_ES).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select><button class="btn" type="submit">Crear</button></form></details>
  <p class="mute" style="font-size:12px;margin:12px 0 0">Catálogo e imágenes de <a href="https://wger.de" target="_blank" rel="noopener" style="color:inherit">wger.de</a> (CC-BY-SA 4.0).</p></div>`;
 document.body.appendChild(el);loadCat().then(drawPicker);
}
function drawPicker(){
 const ul=$('#plist');if(!ul)return;
 const q=fold(pickQ.trim()),words=q.split(/\s+/).filter(Boolean);
 const pool=[...S.training.custom.map(c=>({...c,x:c.id,own:1})),...(CAT?.ex||[]).map(e=>({...e,x:'w'+e.id}))];
 const res=pool.filter(e=>(pickCat==='c'?e.own:!pickCat||String(e.c)===String(pickCat))&&words.every(w=>fold(e.n).includes(w)))
  .sort((a,b)=>(b.own||0)-(a.own||0)||(!!b.i)-(!!a.i)||(q?fold(a.n).indexOf(words[0])-fold(b.n).indexOf(words[0]):0));
 const added=new Set((pickFor==='session'?S.training.live?.ex:S.training.routines.find(r=>r.id===gv?.id)?.ex||[])?.map(e=>e.x)||[]);
 ul.innerHTML=res.slice(0,80).map(e=>`<li><button class="prow" data-padd="${e.x}">${thumb(e.x,48)}<span class="grow"><b>${esc(e.n)}</b><br><span class="mute" style="font-size:13px">${esc([CATS_ES[e.c],...(e.m||[]).map(m=>CAT?.muscles?.[m])].filter(Boolean).join(' · '))}${e.own?' · propio':''}</span></span><span class="padd ${added.has(e.x)?'on':''}">${added.has(e.x)?'✓':'+'}</span></button></li>`).join('')
  ||`<li class="mute" style="justify-content:center;padding:20px">${CAT?'Nada por aquí. Crea tu propio ejercicio abajo.':'Cargando catálogo…'}</li>`;
}
function addExercise(x){
 const info=exInfo(x),n=info?.n||'Ejercicio';
 if(pickFor==='session'){const lv=S.training.live;if(!lv)return;const l=lastSets(x);lv.ex.push({x,n,rest:90,sets:Array.from({length:3},(_,j)=>{const p=l?.sets[j]||l?.sets.at(-1);return{kg:kgs(p?.kg),reps:kgs(p?.reps??10),done:false}})})}
 else{const r=S.training.routines.find(r=>r.id===gv?.id);if(!r)return;r.ex.push({x,n,sets:3,reps:10,rest:90})}
 save('training');render();drawPicker();toast(n+' añadido');
}
function openExInfo(x){
 const e=exInfo(x)||{n:'Ejercicio'},u=exImg(x),own=x[0]==='c';
 const el=document.createElement('div');el.className='sheet';el.id='sheet2';
 el.innerHTML=`<div>${u?`<div class="exhero"><img src="${esc(u)}" alt="${esc(e.n)}" onerror="this.parentNode.remove()"></div>`:''}<div class="hstack" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0;font:800 26px/1 var(--disp);text-transform:uppercase">${esc(e.n)}</h2><button class="x" id="s2close" aria-label="Cerrar">×</button></div>
  <div class="chips">${[CATS_ES[e.c],...(e.e||[]).map(q=>CAT?.equip?.[q])].filter(Boolean).map(c=>`<span class="chip">${esc(c)}</span>`).join('')}</div>
  ${e.m?.length||e.m2?.length?`<p style="margin:12px 0 0;font-size:14px"><b>Músculos:</b> ${esc(e.m.map(m=>CAT.muscles[m]).join(', '))}${e.m2?.length?`<span class="mute"> · secundarios: ${esc(e.m2.map(m=>CAT.muscles[m]).join(', '))}</span>`:''}</p>`:''}
  ${e.d?`<p style="margin:12px 0 0;font-size:15px;line-height:1.55">${esc(e.d)}</p>`:''}
  ${(()=>{const l=lastSets(x);return l?`<p class="mute" style="margin:12px 0 0;font-size:14px;font-weight:600">Última vez (${dmy(l.date)}): ${setsTxt(l.sets)}</p>`:''})()}
  ${own?'<p class="mute" style="font-size:13px;margin:14px 0 0">Ejercicio propio.</p>':`<p class="mute" style="font-size:12px;margin:14px 0 0">Fuente: <a href="https://wger.de/es/exercise/${x.slice(1)}/view/" target="_blank" rel="noopener" style="color:inherit">wger.de</a>${e.a?' · imagen de '+esc(e.a):''} (CC-BY-SA 4.0)</p>`}</div>`;
 document.body.appendChild(el);
}
function newRoutine(tpl){
 const t=tpl&&TPL[tpl];
 const r={id:uid(),name:t?t.name:'',ex:t?t.ex.map(([id,n,sets,reps,rest])=>({x:'w'+id,n,sets,reps,rest})):[]};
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
 if(S.training.live&&S.training.live.ex.some(e=>e.sets.some(s=>s.done))){gv='session';animNext=true;render();toast('Ya tienes un entreno en curso: termínalo o descártalo');return}
 S.training.live={id:uid(),r:r.id,name:r.name,start:Date.now(),ex:r.ex.map(e=>{const l=lastSets(e.x);return{x:e.x,n:exName(e),rest:+e.rest||0,sets:Array.from({length:Math.max(1,+e.sets||1)},(_,j)=>{const p=l?.sets[j]||l?.sets.at(-1);return{kg:kgs(p?.kg),reps:kgs(p?.reps??e.reps),done:false}})}})};
 save('training');trMode='gym';gv='session';animNext=true;delArm=null;
 if(location.hash!=='#training'){location.hash='training';return}
 render();window.scrollTo(0,0);
}
function nextSetLabel(){
 const lv=S.training.live;for(const e of lv.ex){const j=e.sets.findIndex(s=>!s.done);if(j>=0){const s=e.sets[j];return `${exName(e)} · serie ${j+1}${num(s.kg)?' · '+kgf(s.kg)+' kg':''} × ${kgf(s.reps)}`}}return null;
}
function finishSession(){
 const lv=S.training.live;
 const ex=lv.ex.map(e=>({x:e.x,n:exName(e),sets:e.sets.filter(s=>s.done).map(s=>({kg:num(s.kg)??'',reps:num(s.reps)??0}))})).filter(e=>e.sets.length);
 if(!ex.length){toast('Marca al menos una serie, o descarta el entreno');return}
 const prevBest={};for(const s of S.training.sessions)for(const e of s.ex)for(const st of e.sets)prevBest[e.x]=Math.max(prevBest[e.x]||0,num(st.kg)||0);
 const ss={id:lv.id,r:lv.r,name:lv.name,date:ymd(new Date(lv.start)),start:lv.start,end:Date.now(),ex};
 S.training.sessions.push(ss);S.training.live=null;save('training');
 const prs=ex.filter(e=>prevBest[e.x]!=null&&Math.max(...e.sets.map(s=>num(s.kg)||0))>prevBest[e.x]).length;
 gv={k:'hist',id:ss.id,fresh:true};animNext=true;delArm=null;render();window.scrollTo(0,0);
 beep(1320,.2);setTimeout(()=>beep(1760,.4),220);
 toast(prs?`¡Entreno guardado! Has subido peso en ${prs} ${prs===1?'ejercicio':'ejercicios'}.`:`¡Entreno guardado! ${kgf(Math.round(sessVol(ss)))} kg levantados.`);
}
function startRest(secs,label){
 if(T)stopTimer();
 T={p:{name:'Descanso',rounds:0,sets:0},ph:[{k:'rest',n:'Descansa',s:secs,c:'var(--rest)'}],i:0,left:secs,run:true,last:performance.now(),lastBeep:null,wl:null,rest:true,label};
 try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(e){}
 try{navigator.wakeLock?.request('screen').then(l=>T&&(T.wl=l)).catch(()=>{})}catch(e){}
 const el=document.createElement('div');el.className='timer';el.id='timer';document.body.appendChild(el);tick();
}
setInterval(()=>{const el=document.querySelector('#elapsed span');if(el&&S.training.live)el.textContent=mmss(Math.floor((Date.now()-S.training.live.start)/1000))},1000);

// ---------- cuenta ----------
let loginSent=null;
function viewLogin(){
 return `<div class="login"><div class="wrap"><img class="login-logo" src="icons/logo.png" alt="Logo de Grizz Health" width="112" height="112"><h1>Grizz<br>Health</h1><p style="font-size:18px;font-weight:600;opacity:.92;margin:0">Tu peso, tus hábitos y tus entrenos, sincronizados en todos tus dispositivos.</p>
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
  <h2 style="margin:20px 0 0;font-size:18px">Tema</h2><div class="palettes">${PALETTES.map(([k,n,cs])=>`<button data-pal="${k}" class="${document.documentElement.dataset.palette===k?'on':''}">${cs.map(c=>`<i style="background:${c}"></i>`).join('')}<br>${n}</button>`).join('')}</div>
  ${!store.configured?'<p class="mute" style="font-size:13px;margin:14px 0 0">La sincronización se activa al configurar Supabase en js/config.js.</p>':''}</div>`;
 document.body.appendChild(el);
}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}

// ---------- inicio ----------
function greeting(){const h=new Date().getHours();return h<6?'Buenas noches':h<14?'Buenos días':h<21?'Buenas tardes':'Buenas noches'}
function spark(arr){
 if(arr.length<2)return '';const W=300,H=70,vs=arr.map(p=>p.v),lo=Math.min(...vs)-.3,hi=Math.max(...vs)+.3;
 const pts=arr.map((p,i)=>[i/(arr.length-1)*W,(hi-p.v)/(hi-lo)*(H-8)+4]);const l=pts.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+','+q[1].toFixed(1)).join('');
 return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:70px;display:block;margin-top:8px"><path class="fadein" d="${l}L${W},${H}L0,${H}Z" fill="var(--acc)" opacity=".14"/><path class="draw" pathLength="1" d="${l}" fill="none" stroke="var(--acc)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}
function viewInicio(){
 const t=today(),arr=wSeries(),st=wStats(arr),H=S.habits.habits,done=H.filter(h=>h.done[t]).length,p=H.length?done/H.length:0;
 const todayV=S.weight.entries[t],last30=arr.filter(x=>x.d>=addDays(t,-29));
 const best=H.length?Math.max(...H.map(hStreak)):0;
 return `<header class="hero"><div class="wrap">${GEAR}<div class="row withgear"><div><h1 class="vh">Inicio</h1><p>${new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})}</p></div>
  <div><div class="hello">${greeting()}</div><p>${H.length&&done===H.length?'Día completo':H.length?`${H.length-done} ${H.length-done===1?'hábito pendiente':'hábitos pendientes'}`:'Empieza creando un hábito'}</p></div></div></div></header>
 <main class="wrap lift">
  <div class="duo">
   <a class="card tile" href="#peso"><div class="tlabel">Peso</div><div class="tnum2">${st?fmt(st.last.v):'–'}<small>kg</small></div>
    <div class="tsub ${st&&st.week<0?'down':st&&st.week>0?'up':''}">${st&&st.week!=null?sgn(st.week)+' kg semana':st?'último registro':'sin registros'}</div>${spark(last30)}</a>
   <a class="card tile" href="#habitos"><div class="tlabel">Hábitos hoy</div><div class="ring-row" style="margin-top:6px">${ringSvg(p,'var(--acc)')}</div>
    <div class="tsub"><span class="flame">${FLAME} ${best}</span> ${best===1?'día':'días'} de racha</div></a>
  </div>
  ${todayV==null?`<div class="card"><h2>Peso de hoy</h2><form id="wform" class="hstack"><input id="wkg" type="number" inputmode="decimal" step="0.1" min="20" max="350" placeholder="kg" value="${st?st.last.v:''}" style="width:120px" required><input id="wdate" type="hidden" value="${t}"><button class="btn" type="submit">Guardar</button></form></div>`:''}
  <div class="card"><h2>Hoy <span class="sub">${done}/${H.length}</span></h2>${H.length?`<ul class="list">${H.map(h=>{const on=!!h.done[t];return `<li><span class="hico" style="background:${h.color};width:36px;height:36px;border-radius:11px">${ico(h.icon)}</span><span class="grow"><b>${esc(h.name)}</b><br><span class="hmeta"><span class="flame">${FLAME} ${hStreak(h)}</span></span></span><button class="check ${on?'on':''}" style="width:44px;height:44px;${on?'background:'+h.color:''}" data-tog="${h.id}" aria-label="Marcar hoy">${ico('check',3)}</button></li>`}).join('')}</ul>`:`<p class="mute" style="margin:0">Aún no tienes hábitos. <a href="#habitos" style="color:var(--acc);font-weight:700">Crear uno</a></p>`}</div>
  <div class="card"><h2>Entrenar</h2>${S.training.live?`<p style="margin:0 0 10px"><button class="btn" data-gresume="1" style="width:100%">Continuar: ${esc(S.training.live.name)}</button></p>`:''}${S.training.routines.length?`<div class="hstack" style="margin-bottom:10px">${S.training.routines.map(r=>`<button class="btn" data-gstart="${r.id}" style="display:inline-flex;align-items:center;gap:8px">${ico('pesa')}${esc(r.name)}</button>`).join('')}</div>`:''}<div class="hstack">${S.training.presets.map(pr=>`<button class="btn ghost" data-play="${pr.id}" style="display:inline-flex;align-items:center;gap:8px"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>${esc(pr.name)} · ${mmss(totalSecs(pr))}</button>`).join('')}</div></div>
 </main>`;
}

// ---------- render y eventos ----------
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
 const h=location.hash.slice(1);tab=['inicio','peso','habitos','training'].includes(h)?h:'inicio';
 document.body.dataset.tab=tab;
 document.querySelectorAll('nav.tabs a').forEach(a=>a.classList.toggle('on',a.dataset.t===tab));
 const y=window.scrollY,app=$('#app');
 // Mientras arranca Supabase, si hay una sesión guardada se muestra la app (sin destello del login).
 const gate=store.configured&&!store.getUser()&&!localMode&&!(booting&&hadSession);
 $('nav.tabs').hidden=gate;
 if(gate){app.innerHTML=viewLogin();return}
 app.innerHTML=tab==='inicio'?viewInicio():tab==='peso'?viewPeso():tab==='habitos'?viewHabitos():viewTraining();
 if(animNext){animNext=false;app.classList.remove('enter');void app.offsetWidth;app.classList.add('enter');app.querySelectorAll('.card').forEach((c,i)=>c.style.animationDelay=Math.min(i,6)*60+'ms');countUp();clearTimeout(render.t);render.t=setTimeout(()=>app.classList.remove('enter'),1400)}
 const f=$('#wfig');chartRO.disconnect();if(f){chartRO.observe(f);drawChart()}
 window.scrollTo(0,y);
 pushWidgets();
}
// Widgets de Android: último peso, hábitos de hoy y rutinas TABATA.
function pushWidgets(){
 if(!native.isNative)return;
 const t=today(),st=wStats(wSeries()),H=S.habits.habits;
 native.updateWidgets({date:t,
  weight:st?{value:fmt(st.last.v),sub:st.week!=null?sgn(st.week)+' kg esta semana':(st.last.d===t?'Registrado hoy':'Último: '+parse(st.last.d).getDate()+' '+MESC[parse(st.last.d).getMonth()])}:null,
  habits:{total:H.length,done:H.filter(h=>h.done[t]).length,streak:Math.max(0,...H.map(hStreak))},
  presets:S.training.presets.slice(0,4).map(p=>({id:p.id,name:p.name,info:`${p.work}s/${p.rest}s · ${mmss(totalSecs(p))}`}))});
}
window.addEventListener('hashchange',()=>{$('#sheet2')?.remove();animNext=true;openHabit=null;calMonth=null;editing=null;delArm=null;if(gv!=='session')gv=null;else if(location.hash!=='#training')gv=null;render();window.scrollTo(0,0)});

document.addEventListener('submit',e=>{
 e.preventDefault();const id=e.target.id;
 if(id==='lform'){const em=$('#lemail').value.trim();const btn=e.target.querySelector('button');btn.disabled=true;btn.textContent='Enviando…';store.signIn(em).then(()=>{loginSent=em;render()}).catch(err=>{btn.disabled=false;btn.textContent='Enviarme un enlace de acceso';toast('No se pudo enviar: '+(err.message||'error'))})}
 if(id==='wform'){const v=parseFloat($('#wkg').value.replace(',','.')),d=$('#wdate').value||today();if(!(v>20&&v<350))return toast('Introduce un peso válido');S.weight.entries[d]=Math.round(v*10)/10;save('weight');render();toast('Peso guardado: '+fmt(v)+' kg')}
 if(id==='hform'){const n=$('#hname').value.trim();if(!n)return;S.habits.habits.push({id:uid(),name:n,color:newColor,icon:newIcon,created:today(),done:{}});save('habits');$('#sheet')?.remove();render();toast('Hábito creado. ¡A por la racha!')}
 if(id==='cform'){const n=$('#cname').value.trim();if(!n)return;const c={id:'c'+uid(),n,c:+$('#ccat').value};S.training.custom.push(c);e.target.reset();addExercise(c.id);return}
 if(id==='pform'){const g=k=>Math.max(0,parseInt($('#p_'+k).value)||0);const p={name:$('#p_name').value.trim()||'Rutina',work:Math.max(5,g('work')),rest:g('rest'),rounds:Math.max(1,g('rounds')),sets:Math.max(1,g('sets')),setRest:g('setRest'),prep:g('prep')};
  if(editing&&editing!=='new'){Object.assign(S.training.presets.find(x=>x.id===editing),p)}else S.training.presets.push({id:uid(),...p});editing=null;delArm=null;save('training');render();toast('Rutina guardada')}
});
document.addEventListener('change',e=>{
 const id=e.target.id;
 if(id==='wgoal'){const v=parseFloat(e.target.value);S.weight.goal=v>20?Math.round(v*10)/10:null;save('weight');render()}
 if(id==='wh'){const v=parseInt(e.target.value);S.weight.height=v>90&&v<250?v:null;save('weight');render()}
 const ds=e.target.dataset;
 if(id==='rname'){const r=S.training.routines.find(r=>r.id===gv?.id);if(r){r.name=e.target.value.trim();save('training');const h=$('.hero .ttl');if(h)h.textContent=r.name||'Rutina'}}
 if(ds.rf){const [i,k]=ds.rf.split(':'),r=S.training.routines.find(r=>r.id===gv?.id),v=parseInt(e.target.value);if(r&&r.ex[i]){r.ex[i][k]=Math.max(k==='rest'?0:1,isNaN(v)?0:v);save('training')}}
 if(ds.sk||ds.sr){const [i,j]=(ds.sk||ds.sr).split(':'),st=S.training.live?.ex[i]?.sets[j];if(st){st[ds.sk?'kg':'reps']=e.target.value.trim().replace('.',',');save('training')}}
 if(id==='htime'&&e.target.value){S.habits.reminder=e.target.value;save('habits');scheduleNotif()}
});
document.addEventListener('input',e=>{if(e.target.id==='pq'){pickQ=e.target.value;drawPicker()}});
function gymClick(b,d){
 const live=S.training.live,R=S.training.routines;
 if(b.id==='s2close'){$('#sheet2')?.remove();return true}
 if(d.tm){trMode=d.tm;try{localStorage.setItem('salud.trMode',d.tm)}catch(e){}gv=null;editing=null;animNext=true;render();return true}
 if(d.gstart){$('#sheet')?.remove();startSession(d.gstart);return true}
 if(d.gresume){trMode='gym';gv='session';animNext=true;if(location.hash!=='#training'){location.hash='training';return true}render();window.scrollTo(0,0);return true}
 if(d.redit){gv={k:'edit',id:d.redit};delArm=null;animNext=true;render();window.scrollTo(0,0);return true}
 if(d.rnew){newRoutine();return true}
 if(d.tpl){newRoutine(d.tpl);return true}
 if(d.hist){gv={k:'hist',id:d.hist};delArm=null;animNext=true;render();window.scrollTo(0,0);return true}
 if(b.id==='gback'||b.id==='gback2'){if(gv?.k==='edit')leaveEdit();gv=null;delArm=null;animNext=true;render();window.scrollTo(0,0);return true}
 if(b.id==='gprev'||b.id==='gnext'){const[y,m]=gymMonth.split('-').map(Number);const nd=new Date(y,m-1+(b.id==='gprev'?-1:1),1);gymMonth=nd.getFullYear()+'-'+pad(nd.getMonth()+1);render();return true}
 if(d.info){openExInfo(d.info);return true}
 if(d.pick){openPicker(d.pick);return true}
 if(d.pcat!=null){pickCat=d.pcat==='0'?0:d.pcat;document.querySelectorAll('#pcats .chip').forEach(c=>c.classList.toggle('on',c===b));drawPicker();return true}
 if(d.padd){addExercise(d.padd);return true}
 const r=gv?.k==='edit'&&R.find(r=>r.id===gv.id);
 if(d.rmv&&r){const[i,dir]=d.rmv.split(':').map(Number),j=i+dir;if(r.ex[j]){[r.ex[i],r.ex[j]]=[r.ex[j],r.ex[i]];save('training');render()}return true}
 if(d.rdel&&r){r.ex.splice(+d.rdel,1);save('training');render();return true}
 if(b.id==='rdelete'&&r){if(delArm!==r.id){delArm=r.id;render();return true}S.training.routines=R.filter(x=>x!==r);gv=null;delArm=null;save('training');animNext=true;render();toast('Rutina borrada');return true}
 if(d.sdone&&live){const[i,j]=d.sdone.split(':').map(Number),e=live.ex[i],st=e?.sets[j];if(!st)return true;
  const kg=document.querySelector(`[data-sk="${i}:${j}"]`),rp=document.querySelector(`[data-sr="${i}:${j}"]`);if(kg)st.kg=kg.value.trim();if(rp)st.reps=rp.value.trim();
  if(!st.done&&!num(st.reps)){toast('Apunta las repeticiones');rp?.focus();return true}
  st.done=!st.done;
  if(st.done){const nx=e.sets[j+1];if(nx&&!nx.done){if(nx.kg===''||nx.kg==null)nx.kg=st.kg}}
  save('training');render();
  if(st.done){beep(990,.1,.15);const lbl=nextSetLabel();if(lbl&&e.rest>0)startRest(e.rest,lbl);else if(!lbl)toast('¡Todas las series hechas! Pulsa "Terminar entreno".')}
  return true}
 if(d.sadd&&live){const e=live.ex[+d.sadd],l=e.sets.at(-1);e.sets.push({kg:l?.kg??'',reps:l?.reps??10,done:false});save('training');render();return true}
 if(d.srm&&live){live.ex[+d.srm].sets.pop();save('training');render();return true}
 if(d.sexrm&&live){live.ex.splice(+d.sexrm,1);save('training');render();return true}
 if(b.id==='sfinish'&&live){finishSession();return true}
 if(b.id==='sdiscard'&&live){if(delArm!=='live'){delArm='live';render();return true}S.training.live=null;gv=null;delArm=null;save('training');animNext=true;render();toast('Entreno descartado');return true}
 if(b.id==='hdel'&&gv?.k==='hist'){if(delArm!==gv.id){delArm=gv.id;render();return true}S.training.sessions=S.training.sessions.filter(s=>s.id!==gv.id);gv=null;delArm=null;save('training');animNext=true;render();toast('Entreno borrado');return true}
 return false;
}
document.addEventListener('click',async e=>{
 if(e.target.id==='sheet'||e.target.id==='sheet2'){e.target.remove();return}
 const b=e.target.closest('button,[data-open],[data-hist]');if(!b)return;const d=b.dataset;
 if(gymClick(b,d))return;
 if(b.id==='gear'){openSheet();return}
 if(b.id==='fab'){openHabitSheet();return}
 if(d.pal){setPalette(d.pal);return}
 if(b.id==='sclose'){$('#sheet')?.remove();return}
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
 else if(d.tog){const h=S.habits.habits.find(x=>x.id===d.tog),t=today();if(h.done[t])delete h.done[t];else{h.done[t]=true;const s=hStreak(h);beep(990,.12,.15);toast([3,7,14,21,30,60,100].includes(s)?`¡${s} días seguidos! Nuevo hito.`:`¡Hecho! Racha de ${s} ${s===1?'día':'días'}.`)}save('habits');render()}
 else if(d.open){animNext=true;openHabit=d.open;calMonth=null;delArm=null;render();window.scrollTo(0,0)}
 else if(b.id==='back'){animNext=true;openHabit=null;render();window.scrollTo(0,0)}
 else if(d.day){const h=S.habits.habits.find(x=>x.id===openHabit);if(h.done[d.day])delete h.done[d.day];else{h.done[d.day]=true;if(d.day<h.created)h.created=d.day}save('habits');render()}
 else if(b.id==='mprev'||b.id==='mnext'){const[y,m]=calMonth.split('-').map(Number);const nd=new Date(y,m-1+(b.id==='mprev'?-1:1),1);calMonth=nd.getFullYear()+'-'+pad(nd.getMonth()+1);render()}
 else if(b.id==='erename'){const h=S.habits.habits.find(x=>x.id===openHabit);h.name=$('#ename').value.trim()||h.name;save('habits');render();toast('Nombre actualizado')}
 else if(b.id==='edel'){if(delArm!==openHabit){delArm=openHabit;render();return}S.habits.habits=S.habits.habits.filter(x=>x.id!==openHabit);openHabit=null;delArm=null;save('habits');render();toast('Hábito borrado')}
 else if(d.eic||d.ecol){const h=S.habits.habits.find(x=>x.id===openHabit);if(d.eic)h.icon=d.eic;else h.color=d.ecol;save('habits');render()}
 else if(d.ic){newIcon=d.ic;document.querySelectorAll('#hicons button').forEach(x=>x.classList.toggle('on',x===b))}
 else if(d.col){newColor=d.col;document.querySelectorAll('#hcols button').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('#hicons button').forEach(x=>x.style.background=newColor)}
 else if(b.id==='ics'){const t=$('#htime').value||S.habits.reminder;S.habits.reminder=t;save('habits');const note=$('#remnote');
  try{const url=URL.createObjectURL(new Blob([buildICS(t)],{type:'text/calendar'}));const a=document.createElement('a');a.href=url;a.download='recordatorio-habitos.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);note.textContent='Listo. Abre el archivo descargado para añadir el aviso diario de las '+t+' a tu calendario.'}
  catch(err){note.textContent='No se pudo crear el archivo de calendario en este navegador.'}}
 else if(b.id==='remon'){if(await native.enableReminders()){scheduleNotif();toast('Recordatorio activado a las '+S.habits.reminder)}else toast('Sin permiso para notificaciones');refreshRemSt()}
 else if(b.id==='remoff'){await native.disableReminders();refreshRemSt();toast('Recordatorio desactivado')}
 else if(b.id==='remexact'){await native.openExactAlarmSettings()}
 else if(b.id==='notif'){const note=$('#remnote');try{if(!('Notification' in window))throw 0;const r=await Notification.requestPermission();if(r!=='granted')throw 0;scheduleNotif();note.textContent='Avisos activados: te avisaré a las '+S.habits.reminder+' mientras tengas la app abierta en este navegador.'}catch(err){note.textContent='Este navegador no permite avisos desde aquí. Usa "Añadir al calendario": funciona aunque la app esté cerrada.'}}
 else if(d.play){startTimer(S.training.presets.find(x=>x.id===d.play))}
 else if(d.edit){editing=d.edit;delArm=null;render();document.getElementById('pform')?.scrollIntoView({behavior:'smooth',block:'center'})}
 else if(b.id==='pcancel'){editing=null;delArm=null;render()}
 else if(b.id==='pdel'){if(delArm!==editing){delArm=editing;render();return}S.training.presets=S.training.presets.filter(x=>x.id!==editing);editing=null;delArm=null;save('training');render();toast('Rutina borrada')}
 else if(b.id==='tpause'){T.run=!T.run;T.last=performance.now();drawTimer()}
 else if(b.id==='tskip'){if(T.rest){T.left+=15;T.ph[0].s=Math.max(T.ph[0].s,T.left)}else T.left=0.001}
 else if(b.id==='tstop'){stopTimer();render()}
});
store.onChange(()=>{renderSync();const u=store.getUser()?.id??null;if(u!==lastUser){lastUser=u;if(u){localMode=false;store.pull(S,DEF).then(()=>{render();scheduleNotif()})}else render()}});
let lastUser=null;
render();scheduleNotif();
store.init().then(u=>{booting=false;lastUser=u?.id??null;if(u)store.pull(S,DEF).then(()=>{render();scheduleNotif()});else render()}).catch(()=>{if(!hadSession)booting=false;render()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;refreshRemSt();scheduleNotif();if(store.getUser()&&!T)store.pull(S,DEF).then(()=>{render();scheduleNotif()})});
if(native.isNative){refreshRemSt();native.onReminderTap(t=>{if(location.hash!=='#'+t)location.hash=t});
 native.onWidgetLink(([where,id])=>{
  if(where==='tabata'){const p=S.training.presets.find(x=>x.id===id);stopTimer();if(location.hash!=='#training'){location.hash='training';render()}if(p)startTimer(p);return}
  if(['inicio','peso','habitos','training'].includes(where)&&location.hash!=='#'+where)location.hash=where});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pushWidgets()})}
else if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
