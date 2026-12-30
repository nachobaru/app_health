// Calentamiento y estiramiento guiados: qué movimientos tocan según los músculos de la rutina.
// Al calentar, movilidad sin peso; al acabar, estiramientos mantenidos.
// [nombre, cómo se hace, músculos de js/body.js, opciones]
//   s: segundos de referencia (se ajustan al tiempo elegido) · side: mitad por lado · f: en el suelo · g: abre siempre
const WARM=[
 ['Rodillas arriba','Marcha en el sitio subiendo las rodillas y moviendo los brazos.',['cuadriceps','gluteos'],{g:1}],
 ['Saltos de tijera','Abre y cierra brazos y piernas a ritmo suave.',['gemelos','hombros'],{g:1}],
 ['Círculos de brazos','De pequeños a grandes. A mitad, cambia el sentido.',['hombros','pecho','trapecio','dorsales']],
 ['Abre y abraza','Abre los brazos en cruz y crúzalos por delante del pecho.',['pecho','hombros','trapecio']],
 ['Flexiones en la pared','Manos a la altura del pecho y cuerpo recto. Sin prisa.',['pecho','triceps','hombros','serrato']],
 ['Ángeles en la pared','Espalda en la pared. Sube y baja los brazos sin despegarlos.',['hombros','trapecio','dorsales','serrato']],
 ['Junta las escápulas','Brazos al frente. Lleva los codos atrás como si remaras.',['dorsales','trapecio','biceps']],
 ['Curl sin peso','Flexiona y estira los codos del todo, con control.',['biceps','triceps']],
 ['Círculos de muñecas','Entrelaza los dedos y gira las muñecas en los dos sentidos.',['antebrazo','biceps','triceps']],
 ['Giros de tronco','Pies quietos. Gira de lado a lado con los brazos sueltos.',['oblicuos','abdomen','lumbar']],
 ['Sentadillas sin peso','Baja hasta donde estés cómodo, con los talones apoyados.',['cuadriceps','gluteos','aductores']],
 ['Balanceo de pierna','Apóyate en la pared y balancea la pierna adelante y atrás.',['isquios','gluteos'],{side:1}],
 ['Zancadas atrás','Alterna piernas, con pasos largos y el tronco recto.',['cuadriceps','gluteos','isquios']],
 ['Zancadas laterales','Pasa el peso de una pierna a otra con los pies abiertos.',['aductores','gluteos','cuadriceps']],
 ['Bisagra de cadera','Manos en la cadera. Lleva la cadera atrás con la espalda recta.',['isquios','lumbar','gluteos']],
 ['Sube los talones','De puntillas arriba y abajo, sin rebotar.',['gemelos']],
 ['Círculos de tobillo','Punta del pie apoyada. Gira el tobillo en los dos sentidos.',['gemelos'],{side:1}],
 ['Gato y vaca','A cuatro patas. Arquea y redondea la espalda, respirando.',['lumbar','abdomen','dorsales'],{f:1}],
 ['Bicho muerto','Boca arriba. Estira brazo y pierna contrarios sin arquear la espalda.',['abdomen','oblicuos','lumbar'],{f:1}],
 ['Puente de glúteo','Boca arriba. Sube la cadera, aprieta un segundo y baja.',['gluteos','isquios','lumbar'],{f:1}],
];
const COOL=[
 ['Pecho en la puerta','Antebrazos en el marco. Da un paso adelante hasta notar el pecho.',['pecho','hombros','serrato']],
 ['Brazo cruzado','Lleva el brazo estirado al pecho y sujétalo con el otro.',['hombros','trapecio'],{side:1}],
 ['Codo tras la cabeza','Mano a la espalda por arriba. Empuja el codo con suavidad.',['triceps','dorsales'],{side:1}],
 ['Bíceps en la pared','Palma en la pared con el brazo atrás. Gira el cuerpo al otro lado.',['biceps','pecho'],{side:1}],
 ['Muñeca atrás','Brazo al frente, palma arriba. Tira de los dedos hacia ti.',['antebrazo'],{side:1}],
 ['Oreja al hombro','Inclina la cabeza y deja caer el hombro contrario.',['trapecio'],{side:1}],
 ['Inclinación lateral','Brazo por encima de la cabeza. Inclínate hacia el otro lado.',['dorsales','oblicuos','serrato'],{side:1}],
 ['Talón al glúteo','De pie, sujeta el tobillo y junta las rodillas.',['cuadriceps'],{side:1}],
 ['Gemelo en la pared','Pierna de atrás estirada y talón pegado al suelo.',['gemelos'],{side:1}],
 ['Flexor de cadera','Rodilla de atrás en el suelo. Aprieta el glúteo y avanza la cadera.',['cuadriceps','abdomen'],{side:1,f:1}],
 ['Pierna estirada','Sentado, una pierna estirada. Inclínate con la espalda recta.',['isquios'],{side:1,f:1}],
 ['Mariposa','Sentado, junta las plantas de los pies y deja caer las rodillas.',['aductores'],{f:1}],
 ['Figura del cuatro','Boca arriba, tobillo sobre la otra rodilla. Acerca la pierna.',['gluteos'],{side:1,f:1}],
 ['Postura del niño','De rodillas, siéntate en los talones y estira los brazos al frente.',['dorsales','lumbar','hombros'],{f:1}],
 ['Cobra','Boca abajo, sube el pecho con las manos. Cadera en el suelo.',['abdomen'],{f:1}],
 ['Giro tumbado','Boca arriba, lleva las rodillas a un lado y mira al otro.',['oblicuos','lumbar'],{side:1,f:1}],
 ['Rodillas al pecho','Boca arriba, abraza las rodillas y respira hondo.',['lumbar','gluteos'],{f:1}],
];
const obj=([n,d,m,o={}])=>({n,d,m,...o});
const MOVES={warm:WARM.map(obj),cool:COOL.map(obj)};
const ref=(k,x)=>k==='warm'?40:x.side?60:35;

// mus = {músculo: cuánto lo trabaja la rutina}; secs = tiempo elegido. Devuelve los movimientos con sus segundos, que suman secs.
export function guidePlan(k,mus,secs){
 const M=MOVES[k],known=Object.keys(mus).length>0,left={...mus},pool=M.filter(x=>!x.g),pick=[];let tot=0;
 const add=x=>{pick.push(x);tot+=ref(k,x)},room=x=>!pick.length||tot+ref(k,x)/2<=secs;
 const w=m=>known?left[m]||0:left[m]??1;
 // Para entrar en calor, primero todo el cuerpo: el que más se parezca a la rutina.
 if(k==='warm'){const f=x=>x.m.reduce((a,m)=>a+(mus[m]||0),0);add(M.filter(x=>x.g).reduce((a,b)=>f(b)>f(a)?b:a))}
 // Después, siempre el que más músculos pendientes cubra; lo ya cubierto pesa la mitad.
 while(pool.length){
  const val=x=>x.m.reduce((a,m,i)=>a+w(m)/(i+1),0),x=pool.filter(room).reduce((a,b)=>!a||val(b)>val(a)?b:a,null);
  if(!x||!(val(x)>0))break;
  add(x);pool.splice(pool.indexOf(x),1);for(const m of x.m)left[m]=w(m)/2;
 }
 // De pie primero y el suelo al final, para no andar subiendo y bajando.
 const L=pick.sort((a,b)=>(b.g||0)-(a.g||0)||(a.f||0)-(b.f||0)),out=[...L],again=L.filter(x=>!x.g);
 // Si sobra tiempo, otra vuelta.
 for(let i=0;again.length&&room(again[i%again.length]);i++){out.push(again[i%again.length]);tot+=ref(k,again[i%again.length])}
 let acc=0,prev=0;return out.map(x=>{acc+=ref(k,x);const end=Math.round(acc/tot*secs),s=end-prev;prev=end;return{n:x.n,d:x.d,side:!!x.side,s}});
}
