// Tutorial rápido con tarjetas: se muestra una vez al empezar y desde Cuenta → Ver tutorial.
// Habla de ideas, no de pantallas, para no tener que tocarlo con cada cambio.
// Si añades una sección nueva, basta con añadir una tarjeta a CARDS.
const KEY='salud.tour';
const VERSION='1'; // súbelo solo si quieres que todos lo vuelvan a ver

const svg=(p,sw=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I={
 peso:'<path d="M3 17l5-5 4 3 8-8"/><path d="M15 7h5v5"/>',
 habitos:'<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4M8.5 15l2.5 2.5 4.5-5"/>',
 training:'<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
 nutricion:'<path d="M7 2v20M4 2v6a3 3 0 006 0V2M17 22V2c-2.2 1.3-3.5 4-3.5 7.5V14H17"/>',
 tema:'<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 000 20c1 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7H17a5 5 0 005-5c0-5-4.5-9.4-10-9.4z"/>',
 menu:'<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="18" cy="16" r="3"/>'
};

// Mini ilustraciones con los colores del tema activo (sin capturas reales).
const ART={
 bienvenida:()=>`<div class="tart bear"><img src="icons/logo.png" alt="" width="132" height="132"></div>`,
 peso:()=>`<div class="tart"><svg class="tline" viewBox="0 0 200 90"><path d="M8 30 C40 22 55 48 85 44 S130 62 150 60 S180 74 192 72" fill="none" stroke="var(--acc)" stroke-width="5" stroke-linecap="round"/><circle cx="192" cy="72" r="7" fill="var(--acc)"/></svg><span class="tbadge">${svg(I.peso,2.4)}</span></div>`,
 habitos:()=>`<div class="tart"><div class="tweek">${['L','M','X','J','V','S','D'].map((d,i)=>`<i class="${i===3?'no':i<6?'on':''}"><b>${d}</b>${i===3?'✕':i<6?'✓':''}</i>`).join('')}</div><span class="tbadge">${svg(I.habitos,2.4)}</span></div>`,
 training:()=>`<div class="tart"><div class="tchips"><span>TABATA</span><span>Musculación</span><span>Reloj</span></div><span class="tbadge">${svg(I.training,2.4)}</span></div>`,
 nutricion:()=>`<div class="tart"><svg class="tring" viewBox="0 0 84 84"><circle cx="42" cy="42" r="34" fill="none" stroke="var(--card2)" stroke-width="10"/><circle cx="42" cy="42" r="34" fill="none" stroke="var(--acc)" stroke-width="10" stroke-linecap="round" stroke-dasharray="150 214" transform="rotate(-90 42 42)"/><text x="42" y="47" text-anchor="middle">kcal</text></svg><span class="tbadge">${svg(I.nutricion,2.4)}</span></div>`,
 tema:o=>`<div class="tart"><div class="tpals">${o.palettes.map(([k,n,cs])=>`<button data-tpal="${k}" aria-label="Tema ${n}" class="${document.documentElement.dataset.palette===k?'on':''}">${cs.map(c=>`<i style="background:${c}"></i>`).join('')}</button>`).join('')}</div></div>`,
 menu:()=>`<div class="tart"><div class="ttogs">${['Peso','Hábitos','Training','Nutrición'].map((n,i)=>`<span class="${i===2?'':'on'}">${n}<i></i></span>`).join('')}</div><span class="tbadge">${svg(I.menu,2.4)}</span></div>`
};

const CARDS=[
 {art:'bienvenida',kick:'Bienvenido a',title:'Grizz',text:'Tu fuerza, cada día. Te lo enseñamos en un minuto.'},
 {art:'peso',kick:'Peso',title:'Mira la tendencia',text:'Apunta tu peso cada mañana y verás hacia dónde vas, sin obsesionarte con un día suelto.'},
 {art:'habitos',kick:'Hábitos',title:'No rompas la racha',text:'Marca cada día ✓ o ✕ y cuida tu racha. Un aviso diario te lo recuerda.'},
 {art:'training',kick:'Training',title:'A entrenar',text:'Temporizador TABATA, rutinas de musculación y, si tienes reloj Wear OS, también desde la muñeca.'},
 {art:'nutricion',kick:'Nutrición',title:'Lo que comes',text:'Fija tu objetivo de calorías y apunta comidas buscando o escaneando el código de barras.'},
 {art:'tema',kick:'Hazla tuya',title:'Elige tu tema',text:'Hay temas oscuros y claros. Prueba uno aquí y cámbialo cuando quieras en Cuenta → Tema.'},
 {art:'menu',kick:'Solo lo que uses',title:'Oculta secciones',text:'¿Alguna sección no te interesa? Quítala del menú inferior en Cuenta → Menú inferior.'}
];

export const tourSeen=()=>{try{return localStorage.getItem(KEY)===VERSION}catch(e){return true}};
const markSeen=()=>{try{localStorage.setItem(KEY,VERSION)}catch(e){}};

let open=false;
export const tourOpen=()=>open;

// opts.palettes: lista de temas [clave, nombre, colores]; opts.onPalette(clave): aplica un tema.
export function showTour(opts={}){
 if(open)return;open=true;
 const el=document.createElement('div');el.className='tour';el.id='tour';
 el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Tutorial de Grizz');
 el.innerHTML=`<button class="tskip" data-tgo="end">Saltar</button>
  <div class="ttrack">${CARDS.map((c,i)=>`<section class="tcard" aria-roledescription="tarjeta" aria-label="${i+1} de ${CARDS.length}">
   ${ART[c.art](opts)}<p class="tkick">${c.kick}</p><h2>${c.title}</h2><p class="ttext">${c.text}</p></section>`).join('')}</div>
  <div class="tfoot"><div class="tdots">${CARDS.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</div><button class="btn tnext" data-tgo="next">Siguiente</button></div>`;
 document.body.appendChild(el);
 const track=el.querySelector('.ttrack'),dots=[...el.querySelectorAll('.tdots i')],next=el.querySelector('.tnext');
 const idx=()=>Math.round(track.scrollLeft/track.clientWidth);
 const update=()=>{const i=idx(),last=i===CARDS.length-1;dots.forEach((d,j)=>d.classList.toggle('on',j===i));next.textContent=last?'¡Vamos!':'Siguiente';el.querySelector('.tskip').style.visibility=last?'hidden':''};
 const go=i=>track.scrollTo({left:i*track.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 const close=()=>{markSeen();open=false;document.removeEventListener('keydown',key);el.classList.add('out');setTimeout(()=>el.remove(),200);opts.onClose?.()};
 const key=e=>{if(e.key==='Escape')close();else if(e.key==='ArrowRight')go(idx()+1);else if(e.key==='ArrowLeft')go(idx()-1)};
 track.addEventListener('scroll',()=>{cancelAnimationFrame(update.r);update.r=requestAnimationFrame(update)},{passive:true});
 document.addEventListener('keydown',key);
 el.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;e.stopPropagation();
  if(b.dataset.tpal){opts.onPalette?.(b.dataset.tpal);el.querySelectorAll('[data-tpal]').forEach(x=>x.classList.toggle('on',x===b));return}
  if(b.dataset.tgo==='end')return close();
  if(b.dataset.tgo==='next'){const i=idx();if(i>=CARDS.length-1)close();else go(i+1)}
 });
}
