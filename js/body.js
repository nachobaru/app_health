// Cuerpo muscular tocable (frente y espalda) para elegir ejercicios.
// Dibujo propio: solo se define media figura con puntos y la otra media es su espejo.
// x=0 es el centro del cuerpo; cada forma se suaviza al convertirla en trazado SVG.

// Músculos que se pueden elegir. m: ids de músculo de wger (1-15). wger no tiene
// antebrazo, lumbar ni aductores: llevan id propio (101-103, para los ejercicios
// propios) y en el catálogo se reconocen por el nombre (re, sin acentos).
export const MUSCLES={
 pecho:{n:'Pecho',m:[4]},
 hombros:{n:'Hombros',m:[2]},
 trapecio:{n:'Trapecio',m:[9]},
 dorsales:{n:'Dorsales',m:[12]},
 biceps:{n:'Bíceps',m:[1,13]},
 triceps:{n:'Tríceps',m:[5]},
 antebrazo:{n:'Antebrazo',m:[101],re:/muneca|fortalecedor|pellizco|martillo|zottman|curl.*inver|suspension en romos/},
 abdomen:{n:'Abdomen',m:[6]},
 oblicuos:{n:'Oblicuos',m:[14]},
 serrato:{n:'Serrato',m:[3]},
 lumbar:{n:'Lumbar',m:[102],re:/lumbar|espalda baja|peso muerto|superman|buenos dias|hiperextension|gato-vaca/},
 gluteos:{n:'Glúteos',m:[8]},
 cuadriceps:{n:'Cuádriceps',m:[10]},
 isquios:{n:'Isquios',m:[11]},
 aductores:{n:'Aductores',m:[103],re:/aduc|sumo|copenh/},
 gemelos:{n:'Gemelos',m:[7,15]},
};

export const EXTRA_MUSCLES={101:'Antebrazo',102:'Lumbar',103:'Aductores'};

const fold=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
// 2 = lo trabaja como principal, 1 = como secundario, 0 = no lo trabaja.
export function works(e,k){
 const M=MUSCLES[k];if(!M)return 0;
 if(M.re?.test(fold(e.n)))return 2;
 return M.m.some(m=>e.m?.includes(m))?2:M.m.some(m=>e.m2?.includes(m))?1:0;
}

const SIL=[[0,3],[13,7],[18,20],[17,35],[11,47],[11,59],[25,69],[44,74],[58,81],[66,95],[67,112],[70,130],[72,148],[77,163],[83,180],[84,198],[85,214],[91,227],[91,243],[85,255],[78,248],[75,232],[74,215],[69,198],[63,180],[59,163],[55,148],[51,130],[48,117],[46,130],[42,150],[37,170],[38,186],[44,204],[49,224],[51,248],[49,274],[43,300],[39,316],[40,332],[43,350],[40,372],[33,396],[30,412],[35,425],[31,432],[15,432],[13,424],[17,408],[16,388],[12,364],[11,344],[14,328],[13,314],[9,296],[5,266],[2,234],[0,230]];
const FRONT=[
 ['trapecio',[[12,61],[25,70],[41,75],[26,78],[11,75]]],
 ['hombros',[[45,77],[57,82],[65,95],[66,112],[60,117],[54,106],[48,94],[39,82]]],
 ['pecho',[[2,84],[14,79],[35,82],[46,95],[49,108],[40,119],[21,124],[4,119],[1.5,102]]],
 ['biceps',[[54,111],[61,121],[67,133],[69,149],[64,157],[58,149],[53,131]]],
 ['antebrazo',[[73,161],[81,178],[83,196],[83,212],[78,212],[75,194],[70,174],[69,163]],[[61,162],[67,172],[72,190],[75,211],[69,196],[64,180]]],
 ['serrato',[[47,117],[45,127],[38,130],[39,122]],[[44,130],[42,139],[35,141],[36,133]],[[41,142],[39,151],[33,152],[34,144]]],
 ['abdomen',[[1.5,125],[16,127],[18,136],[14,142],[1.5,141]],[[1.5,144],[16,144],[18,154],[15,160],[1.5,159]],[[1.5,162],[16,162],[17,173],[14,179],[1.5,178]],[[1.5,181],[15,181],[15,198],[9,215],[1.5,224]]],
 ['oblicuos',[[21,128],[34,123],[32,142],[31,156],[36,158],[35,172],[36,186],[41,202],[30,205],[19,200],[20,180],[21,160],[20,142]]],
 ['aductores',[[4,230],[12,226],[17,240],[17,262],[11,284],[7,262]]],
 ['cuadriceps',[[41,206],[47,224],[49,248],[47,274],[41,298],[37,288],[39,262],[38,232]],[[18,214],[30,209],[36,226],[36,258],[32,290],[26,296],[21,268],[21,240]],[[18,266],[22,284],[25,302],[20,313],[14,304],[13,286]]],
 ['gemelos',[[39,326],[42,350],[38,374],[33,390],[33,366],[35,344]],[[14,332],[18,346],[20,368],[19,392],[14,366],[12.5,348]]],
];
const BACK=[
 ['trapecio',[[1.5,52],[10,54],[12,64],[26,71],[42,76],[34,86],[22,98],[15,118],[8,140],[1.5,154]]],
 ['hombros',[[46,77],[58,82],[65,95],[66,112],[60,116],[52,104],[38,90],[38,83]]],
 ['dorsales',[[20,106],[34,93],[48,107],[49,118],[45,134],[40,152],[34,168],[22,176],[9,162],[13,136]]],
 ['triceps',[[53,109],[59,119],[61,134],[61,150],[57,144],[52,128]],[[62,119],[68,122],[71,138],[72,152],[67,158],[64,146],[64,132]]],
 ['antebrazo',[[73,161],[81,178],[83,196],[83,212],[78,212],[75,194],[70,174],[69,163]],[[61,162],[67,172],[72,190],[75,211],[69,196],[64,180]]],
 ['lumbar',[[1.5,158],[8,165],[20,179],[19,192],[10,199],[1.5,204]]],
 ['oblicuos',[[37,163],[36,174],[37,186],[42,200],[31,197],[22,192],[24,179]]],
 ['gluteos',[[1.5,208],[12,201],[28,200],[42,206],[48,224],[44,241],[27,248],[8,244],[1.5,234]]],
 ['aductores',[[4,250],[12,250],[14,266],[12,286],[8,274]]],
 ['isquios',[[30,251],[46,246],[49,262],[46,284],[39,308],[34,298],[30,276]],[[15,251],[27,251],[27,276],[25,298],[17,312],[13,300],[16,276]]],
 ['gemelos',[[27,322],[36,319],[42,344],[39,366],[32,372],[27,352]],[[16,320],[25,322],[25,354],[21,370],[14,358],[12.5,340]],[[36,374],[33,394],[29,406],[21,406],[18,390],[18,372],[25,366]]],
];

const f=v=>+v.toFixed(1);
// Curva cerrada que pasa por todos los puntos (Catmull-Rom → Bézier).
function smooth(p,s=1,t=.15){
 const n=p.length,at=i=>p[(i+n)%n],xy=(x,y)=>f(x*s)+' '+f(y);
 let d='M'+xy(...p[0]);
 for(let i=0;i<n;i++){const a=at(i-1),b=at(i),c=at(i+1),e=at(i+2);
  d+=`C${xy(b[0]+(c[0]-a[0])*t,b[1]+(c[1]-a[1])*t)} ${xy(c[0]-(e[0]-b[0])*t,c[1]-(e[1]-b[1])*t)} ${xy(...c)}`}
 return d+'Z';
}
const both=P=>smooth(P)+smooth(P,-1);
const BASE=smooth([...SIL,...SIL.slice(1,-1).reverse().map(([x,y])=>[-x,y])]);
const SHAPES={front:FRONT,back:BACK}, PATHS={};
for(const s in SHAPES)PATHS[s]=SHAPES[s].map(([k,...ps])=>[k,ps.map(both).join('')]);

// Niveles de un ejercicio en el dibujo: principales a tope, secundarios suaves.
export const levels=e=>Object.fromEntries(Object.keys(MUSCLES).map(k=>[k,works(e,k)]).filter(([,v])=>v));

// level: {musculo: 2|1}. tap: los músculos se pueden tocar (y enfocar con teclado).
function figure(side,level,tap){
 return `<svg class="bfig" viewBox="-96 0 192 436" ${tap?`role="group" aria-label="${side==='front'?'Cuerpo de frente':'Cuerpo de espaldas'}"`:'aria-hidden="true"'}><path class="bsil" d="${BASE}"/>${
  PATHS[side].map(([k,d])=>`<path class="bm${level[k]?' l'+level[k]:''}" d="${d}" ${tap?`data-bm="${k}" role="button" tabindex="0" aria-label="${MUSCLES[k].n}"`:''}/>`).join('')}</svg>`;
}
export const bodyMap=(level={},tap=false)=>`<div class="bmap${tap?' tap':''}">${figure('front',level,tap)}${figure('back',level,tap)}</div>`;

// Músculo bajo el dedo; si se toca entre dos o justo al lado, el más cercano.
export function muscleAt(x,y,reach=16){
 for(let r=0;r<=reach;r+=4)for(let i=0,n=r?12:1;i<n;i++){
  const a=i/n*2*Math.PI,k=document.elementFromPoint(x+r*Math.cos(a),y+r*Math.sin(a))?.dataset?.bm;
  if(k)return k;
 }
 return null;
}
