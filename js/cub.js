import {SCENES} from './scenes.js';
// Osezno: el personaje de los hábitos. Cría de grizzly con el mismo estilo que el
// logo (diseñado en Canva, icons/osezno.png con fondo transparente).
// El "mood" solo cambia la animación o el tono con CSS:
//   feliz · animo · triste · orgullo · dormido (logro bloqueado, en gris)
export function cub(mood='feliz',cls='cub'){
 return `<img class="${cls} cub-${mood}" src="icons/osezno.png" alt="" width="384" height="384" decoding="async">`;
}

// Escenas de los dos osos: el osezno y el oso adulto que le entrena. Cada una es una
// tira de fotogramas (icons/osos/<nombre>.webp, 4 por fila; tamaños en scenes.js).
// secs cambia lo que dura una vuelta. Con "reducir movimiento" se ve quieta.
export function scene(k,secs){
 const [w,h,rows,d]=SCENES[k];
 return `<span class="osc o-${k}" style="--ar:${w}/${h};--r:${rows};--d:${secs||d}s;background-image:url(icons/osos/${k}.webp)" aria-hidden="true"></span>`;
}
// Escena de cabecera: al tocarla van más rápido un rato.
export const sceneBtn=(k,label,cls='schero',secs)=>`<button type="button" class="${cls}" data-osc="1" style="--ar:${SCENES[k][0]}/${SCENES[k][1]}" aria-label="${label}. Tócala para que aprieten">${scene(k,secs)}</button>`;
export function sceneTap(b){
 const A=b.querySelector('.osc').getAnimations(),sp=r=>A.forEach(a=>{a.playbackRate=r});
 clearTimeout(b.osc);sp(1.7);b.osc=setTimeout(()=>sp(1),5000);
}

// Sesión en curso: el osezno sube con la mochila y avanza con cada serie hecha.
// El oso le espera en la cima con la bandera.
let trackAt=null;
export function cubTrack(id,done,tot){
 const to=tot?done/tot:0,from=trackAt?.id===id?trackAt.to:to;trackAt={id,to,from,at:Date.now()};
 return `<div class="ctrack"><div class="wrap"><div class="ctk ${from!==to?'go':''} ${to<from?'back':''}" style="--from:${from};--to:${to}"><i></i><b></b>${scene('monte-osezno')}${scene('monte-oso')}</div></div></div>`;
}

// Temporizador: chocan las zarpas al prepararse, saco al trabajar y agua al descansar.
// Si es un ejercicio de aguantar, el osezno hace la plancha.
const TSCENE={work:'saco',rest:'descanso',setrest:'descanso',prep:'choca'};
export function cubTimer(el,k,run,hold){
 const ring=el?.querySelector('.tring');if(!ring)return;
 let c=ring.querySelector('.tcub');
 if(!c){c=document.createElement('div');c.className='tcub';ring.appendChild(c);
  // El descanso tapa la sesión nada más marcar la serie: el paseo se repite al volver.
  if(trackAt&&Date.now()-trackAt.at<1500)trackAt.to=trackAt.from}
 if(c.dataset.k!==k){const n=k==='work'&&hold?'plancha':TSCENE[k]||'descanso';c.dataset.k=k;c.style.setProperty('--ar',SCENES[n][0]/SCENES[n][1]);c.innerHTML=scene(n)}
 c.classList.toggle('still',!run);
}

const confetti=()=>`<span class="cconf" aria-hidden="true">${Array.from({length:14},(_,i)=>`<i style="--x:${(i*37%100)}%;--d:${(i*53%90)/100}s;--r:${i*71%360}deg;background:var(--${['acc','acc2','ink'][i%3]})"></i>`).join('')}</span>`;
// Entreno terminado: a hombros del oso; con récord, peso muerto y el oso boquiabierto.
export const cubDone=(txt,rec)=>`<div class="wrap"><div class="card cdone ${rec?'rec':''}">${confetti()}${scene(rec?'record':'hombros')}<div><h2>${rec?'¡Récord!':'¡Menuda zarpa!'}</h2><p>${txt}</p></div></div></div>`;
export function cubParty(title,txt){
 const el=document.createElement('div');el.className='cele';el.id='cubparty';
 el.innerHTML=`<div class="cele-box cparty" role="dialog" aria-label="Entreno completado">${confetti()}${scene('hombros')}<p class="cele-k">TABATA completado</p><h2></h2><p>${txt}</p><button class="btn">¡Grrr!</button></div>`;
 el.querySelector('h2').textContent=title;
 el.addEventListener('click',e=>{if(e.target===el||e.target.closest('.btn'))el.remove()});
 document.body.appendChild(el);el.querySelector('.btn').focus();
}

// Press banca: el osezno levanta la barra y el oso adulto le entrena y le anima con el puño.
// Cada pieza es un recorte de icons/press (dibujos de Canva con los dos osos de la app);
// posiciones y movimiento en css/styles.css. Al tocar la escena van más rápido un rato.
const piece=k=>`<img class="${k}" src="icons/press/${k}.webp" alt="" decoding="async">`;
export const pressScene=()=>`<button type="button" class="pressbox" data-press="1" aria-label="El oso entrena al osezno en press banca: tócalo para que apriete"><span class="cpress" aria-hidden="true">${['osezno','osezno-cabeza','osezno-brazo','osezno-manga','disco'].map(piece).join('')}<span class="poso">${piece('oso-puno')}${piece('oso')}<span class="pcab">${piece('oso-cabeza')}${piece('oso-boca')}</span>${piece('oso-brazo')}</span></span></button>`;
export function pressTap(b){
 const c=b.querySelector('.cpress');clearTimeout(pressTap.t);c.classList.add('fast');
 pressTap.t=setTimeout(()=>c.classList.remove('fast'),6600);
}
