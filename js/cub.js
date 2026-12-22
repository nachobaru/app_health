// Osezno: el personaje de los hábitos. Cría de grizzly con el mismo estilo que el
// logo (diseñado en Canva, icons/osezno.png con fondo transparente).
// El "mood" solo cambia la animación o el tono con CSS:
//   feliz · animo · triste · orgullo · dormido (logro bloqueado, en gris)
export function cub(mood='feliz',cls='cub'){
 return `<img class="${cls} cub-${mood}" src="icons/osezno.png" alt="" width="384" height="384" decoding="async">`;
}

// Osezno por piezas, para entrenar: la misma imagen recortada en patas, cuerpo y
// cabeza (los recortes están en css/styles.css) para que cada parte se mueva sola.
//   flexiones · trota · respira · celebra · calienta
// plates = discos que lleva en el lomo (uno por entreno de la semana, máximo 5).
const part=k=>`<img class="cp cp-${k}" src="icons/osezno.png" alt="" width="384" height="384" decoding="async">`;
const disc=i=>`<rect x="${-46+i%2*5}" y="${-17*(i+1)}" width="${92-i%2*10}" height="17" rx="7" fill="var(--${i%2?'acc2':'acc'})"/>`;
export function cubMove(move,plates=0,cls=''){
 const n=Math.min(5,Math.max(0,plates));
 return `<span class="cubm m-${move} ${cls}" aria-hidden="true">${part('lejos')}${part('tras')}${part('cerca')}<span class="cb">
  ${n?`<svg class="cdiscs" viewBox="0 0 384 384"><g transform="translate(98 170) rotate(-20)" stroke="#141414" stroke-width="6">${Array.from({length:n},(_,i)=>disc(i)).join('')}</g></svg>`:''}${part('cuerpo')}<span class="ch"><svg viewBox="0 0 384 384"><path fill="#141414" d="M176 92 172 160 200 196 296 196 300 130Z"/></svg>${part('cabeza')}<svg class="cblink" viewBox="0 0 384 384"><path fill="#141414" d="M270 104 297 122 276 125Z"/></svg></span></span><svg class="csweat" viewBox="0 0 384 384" fill="#8fd3ff" stroke="#141414" stroke-width="5"><path d="M150 60c-12 18-16 26-16 34a16 16 0 0 0 32 0c0-8-4-16-16-34z"/><path d="M128 14c-9 14-12 20-12 26a12 12 0 0 0 24 0c0-6-3-12-12-26z"/></svg></span>`;
}

// Cabecera de Training. Al tocarlo salta y dice algo (cubTap).
export const cubHero=(move,plates)=>`<button type="button" class="cubhero ${plates==null?'low':''}" data-cubtap="${plates??''}" aria-label="Osezno: tócalo para que te anime">${cubMove(move,plates||0)}</button>`;
const CHEER=['¡Grrr! Una serie más.','Hoy se entrena, mañana se presume.','Zarpas al suelo y espalda recta.','El oso que descansa bien también crece.'];
let cheer=0;
export function cubTap(b){
 const m=b.querySelector('.cubm');m.classList.remove('hop');void m.offsetWidth;m.classList.add('hop');
 const n=+b.dataset.cubtap||0;
 if(b.dataset.cubtap!==''&&cheer%2===0){cheer++;return n?`${n} ${n===1?'entreno':'entrenos'} esta semana: ${n>5?'ya no me caben más discos':n===1?'un disco al lomo':n+' discos al lomo'}.`:'Entrena esta semana y me pones un disco en el lomo.'}
 return CHEER[(cheer++>>1)%CHEER.length];
}

// Sesión en curso: el osezno camina hacia la meta con cada serie hecha.
let trackAt=null;
export function cubTrack(id,done,tot){
 const to=tot?done/tot:0,from=trackAt?.id===id?trackAt.to:to;trackAt={id,to,from,at:Date.now()};
 return `<div class="ctrack"><div class="wrap"><div class="ctk ${from!==to?'go':''} ${to<from?'back':''} ${to===1?'full':''}" style="--from:${from};--to:${to}"><i></i><b></b>${cubMove(to===1?'celebra':from!==to?'trota':'respira')}</div></div></div>`;
}

// Temporizador: trota al trabajar, respira al descansar y se queda quieto en pausa.
const TMOVE={work:'trota',rest:'respira',setrest:'respira',prep:'calienta'};
export function cubTimer(el,k,run){
 const ring=el?.querySelector('.tring');if(!ring)return;
 let c=ring.querySelector('.tcub');
 if(!c){c=document.createElement('div');c.className='tcub';ring.appendChild(c);
  // El descanso tapa la sesión nada más marcar la serie: el paseo se repite al volver.
  if(trackAt&&Date.now()-trackAt.at<1500)trackAt.to=trackAt.from}
 if(c.dataset.k!==k){c.dataset.k=k;c.innerHTML=cubMove(TMOVE[k]||'respira')}
 c.classList.toggle('still',!run);
}

const confetti=()=>`<span class="cconf" aria-hidden="true">${Array.from({length:14},(_,i)=>`<i style="--x:${(i*37%100)}%;--d:${(i*53%90)/100}s;--r:${i*71%360}deg;background:var(--${['acc','acc2','ink'][i%3]})"></i>`).join('')}</span>`;
export const cubDone=txt=>`<div class="wrap"><div class="card cdone">${confetti()}${cubMove('celebra')}<div><h2>¡Menuda zarpa!</h2><p>${txt}</p></div></div></div>`;
export function cubParty(title,txt){
 const el=document.createElement('div');el.className='cele';el.id='cubparty';
 el.innerHTML=`<div class="cele-box cparty" role="dialog" aria-label="Entreno completado">${confetti()}${cubMove('celebra')}<p class="cele-k">TABATA completado</p><h2></h2><p>${txt}</p><button class="btn">¡Grrr!</button></div>`;
 el.querySelector('h2').textContent=title;
 el.addEventListener('click',e=>{if(e.target===el||e.target.closest('.btn'))el.remove()});
 document.body.appendChild(el);el.querySelector('.btn').focus();
}

// Press banca: el osezno levanta la barra y el oso adulto le entrena. Cada pieza es un
// recorte de icons/press (dibujos de Canva con los dos osos de la app); posiciones y
// movimiento en css/styles.css. El grito cambia en cada repetición y al tocar la escena.
const SHOUT=['¡Una más!','¡Arriba!','¡Vamos, fiera!','¡No la sueltes!','¡Aprieta!','¡Esa es fácil!'];
let shout=0;
const PRESS=['oso','oso-cabeza','oso-boca','oso-brazo','osezno','osezno-cabeza','osezno-brazo','disco'];
export const pressScene=()=>`<button type="button" class="pressbox" data-press="1" aria-label="El oso entrena al osezno en press banca: tócalo para que apriete"><span class="cpress" aria-hidden="true">${PRESS.map(k=>`<img class="${k}" src="icons/press/${k}.webp" alt="" decoding="async">`).join('')}<span class="pshout">${SHOUT[shout%SHOUT.length]}</span></span></button>`;
export function pressTap(b){
 const c=b.querySelector('.cpress');clearTimeout(pressTap.t);c.classList.add('fast');
 pressTap.t=setTimeout(()=>c.classList.remove('fast'),6600);
}
document.addEventListener('animationiteration',e=>{if(e.animationName==='pshout')e.target.textContent=SHOUT[++shout%SHOUT.length]});
