// Osezno: el personaje de los hábitos. Cría de grizzly con el mismo estilo que el
// logo (diseñado en Canva, icons/osezno.png con fondo transparente).
// El "mood" solo cambia la animación o el tono con CSS:
//   feliz · animo · triste · orgullo · dormido (logro bloqueado, en gris)
export function cub(mood='feliz',cls='cub'){
 return `<img class="${cls} cub-${mood}" src="icons/osezno.png" alt="" width="384" height="384" decoding="async">`;
}
