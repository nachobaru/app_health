// Osezno: la mascota de los hábitos. Una cría de grizzly con cinta de deporte,
// dibujada a mano en SVG con los colores de Grizz. Varias caras según el momento:
//   feliz    → día cumplido, logros
//   animo    → hoy toca, "nunca dos seguidos"
//   triste   → ayer se escapó
//   orgullo  → medalla, semana perfecta
//   dormido  → logro aún bloqueado
const INK='#17120f',FUR='#9a5f2e',FUR2='#7a4620',MUZ='#f3ece3',HONEY='#f2a93b',BAND='#ff5a1f';

const EYES={
 feliz:`<path d="M31 51q5-6 10 0M59 51q5-6 10 0" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`,
 orgullo:`<path d="M31 51q5-6 10 0" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><circle cx="64" cy="50" r="4.6" fill="${INK}"/><circle cx="65.6" cy="48.4" r="1.5" fill="#fff"/>`,
 animo:`<path d="M30 42l11 4M70 42l-11 4" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><circle cx="36" cy="51" r="4.6" fill="${INK}"/><circle cx="64" cy="51" r="4.6" fill="${INK}"/><circle cx="37.6" cy="49.4" r="1.5" fill="#fff"/><circle cx="65.6" cy="49.4" r="1.5" fill="#fff"/>`,
 triste:`<path d="M30 46l10-3M70 46l-10-3" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/><circle cx="36" cy="52" r="4.4" fill="${INK}"/><circle cx="64" cy="52" r="4.4" fill="${INK}"/><circle cx="37.4" cy="50.6" r="1.4" fill="#fff"/><circle cx="65.4" cy="50.6" r="1.4" fill="#fff"/>`,
 dormido:`<path d="M31 51q5 4 10 0M59 51q5 4 10 0" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`
};
const MOUTH={
 feliz:`<path d="M42 70q8 9 16 0z" fill="#c2412d" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>`,
 orgullo:`<path d="M42 70q8 7 16 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`,
 animo:`<path d="M42 70q8 6 16 0z" fill="${INK}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M45 71l2 3 2-3M51 71l2 3 2-3" fill="#fff"/>`,
 triste:`<path d="M43 74q7-5 14 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`,
 dormido:`<path d="M46 71q4 3 8 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`
};

export function cub(mood='feliz',cls='cub'){
 const m=EYES[mood]?mood:'feliz',grey=m==='dormido';
 return `<svg class="${cls}${grey?' cub-off':''}" viewBox="0 0 100 100" aria-hidden="true">
<g stroke="${INK}" stroke-width="3.4" stroke-linejoin="round">
 <circle cx="24" cy="27" r="13" fill="${FUR}"/><circle cx="76" cy="27" r="13" fill="${FUR}"/>
 <circle cx="24" cy="28" r="6.5" fill="${HONEY}" stroke-width="0"/><circle cx="76" cy="28" r="6.5" fill="${HONEY}" stroke-width="0"/>
 <path d="M50 22c21 0 36 14 36 34 0 6-2 11-5 15l6 4-9 1c-7 7-17 11-28 11s-21-4-28-11l-9-1 6-4c-3-4-5-9-5-15 0-20 15-34 36-34z" fill="${FUR}"/>
</g>
<path d="M28 80c6 4 14 6 22 6s16-2 22-6c-6-3-14-4-22-4s-16 1-22 4z" fill="${FUR2}" opacity=".55"/>
<path d="M17 43Q50 26 83 43L81 34Q50 17 19 34Z" fill="${BAND}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
<path d="M82 38l9-5-1 9z" fill="${BAND}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
${EYES[m]}
<ellipse cx="50" cy="67" rx="17" ry="12.5" fill="${MUZ}" stroke="${INK}" stroke-width="3"/>
<path d="M44 60.5q6-3 12 0q0 5-6 7q-6-2-6-7z" fill="${INK}"/>
${MOUTH[m]}
${m==='feliz'||m==='orgullo'?`<circle cx="27" cy="62" r="4.5" fill="${BAND}" opacity=".35"/><circle cx="73" cy="62" r="4.5" fill="${BAND}" opacity=".35"/>`:''}
${m==='dormido'?`<text x="80" y="20" style="font:800 14px var(--disp,sans-serif);fill:var(--mute,#888)">z</text><text x="88" y="11" style="font:800 10px var(--disp,sans-serif);fill:var(--mute,#888)">z</text>`:''}
</svg>`;
}
