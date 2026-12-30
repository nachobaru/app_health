# Grizz Health

App personal de salud, pensada para el móvil e instalable en la pantalla de inicio (PWA).

- **Peso**: registro diario, gráfica con media de 7 días, cambio semanal, tendencia (kg/semana), mínimo y máximo, IMC y objetivo con fecha estimada.
- **Hábitos** (pestañas Hoy, Semana y Logros; los avisos, en la campana): crea hábitos, márcalos cada día, calendario mensual con días cumplidos y fallados, rachas, hitos y recordatorio diario (archivo de calendario `.ics`). Objetivo semanal por hábito (p. ej. 5 de 7 días) con barra de la semana, modo *nunca dos seguidos*, aviso extra la tarde del día que más fallas (Android), resumen del domingo y logros con el osezno de Grizz.
- **Training** se divide en *Entrenar* (la rutina que toca, el resto de rutinas y TABATA), *Progreso* (historial y récords) y *Ejercicios* (buscador, cuerpo muscular y ejercicios propios).
- **Musculación**: rutinas con ejercicios, series, repeticiones y descanso; modo sesión que registra kilos y repeticiones por serie (rellenado con lo de la última vez), temporizador de descanso entre series e historial en calendario. Catálogo de ~580 ejercicios en español de [wger](https://wger.de) (CC-BY-SA) en `data/exercises.json`, que se actualiza con el workflow *Catálogo de ejercicios (wger)*. Los ejercicios de tiempo (planchas, estiramientos, cardio…; lista en `js/timed.js`) se registran en segundos con su propio cronómetro (al acabar el descanso, el círculo pasa a ser el botón que inicia la siguiente serie), y cualquiera se puede cambiar entre repeticiones y tiempo. En *Mis ejercicios* se crean, editan y borran ejercicios propios con su músculo.
  Para añadir un ejercicio tocas el músculo en un dibujo del cuerpo (frente y espalda, `js/body.js`) y sale lo que lo trabaja, con filtro por material. En pleno entreno, lo que lo modifica va en el menú «⋯» (con *Deshacer* al quitar algo) y terminar pide mantener pulsado. *Cambiar ejercicio* propone alternativas para los mismos músculos sin tocar la rutina.
  Cada rutina puede llevar **calentamiento** al empezar y **estiramiento** al acabar, con los minutos que elijas (1-30): una cuenta atrás con movimientos según los músculos de la rutina (`js/guide.js`), que se puede saltar.
- **TABATA**: temporizador TABATA con rutinas guardadas (preparación, trabajo, descanso, rondas, series y descanso entre series), pitidos y pantalla siempre encendida.
- **Objetivo semanal de entreno**: eliges cuántos días quieres entrenar a la semana. Terminar una sesión o un TABATA marca solo tu hábito de entrenar, y puedes apuntar ejercicio hecho fuera (spinning, correr…) o una rutina hecha sin la app, también en días pasados: desde Training o tocando el día en el calendario del hábito. Los días de descanso no cuentan como fallo y la racha va por semanas cumplidas.

- **Nutrición**: contador de calorías con diario por comidas (desayuno, comida, merienda, cena y snacks), anillo de kcal restantes y barras de proteína, carbohidratos y grasa. Objetivo calculado con Mifflin-St Jeor (peso, altura, edad, sexo, actividad y objetivo) o puesto a mano. Busca productos en [Open Food Facts](https://world.openfoodfacts.org) (ODbL), escanea el código de barras (en Android con el escáner de Google ML Kit; en la web con la cámara si el navegador tiene `BarcodeDetector`, o escribiendo el código), 136 alimentos básicos en `data/foods.json` (valores medios orientativos), alimentos y recetas propios, recientes, frecuentes y "repetir lo de ayer". Pestaña *Historial* con la semana contra el objetivo, el balance frente a tu gasto estimado y un calendario con las kcal de cada día.
- **Menú inferior a tu gusto**: en Cuenta → Menú inferior eliges qué secciones se ven (se guarda en cada dispositivo).

Sin build: HTML, CSS y JavaScript plano. Los datos se guardan en el dispositivo y, con Supabase configurado, se sincronizan con tu cuenta.

## Puesta en marcha

1. **Supabase**: crea un proyecto en [supabase.com](https://supabase.com).
   - SQL Editor → pega y ejecuta [`supabase/schema.sql`](supabase/schema.sql).
   - Authentication → URL Configuration → pon la URL de GitHub Pages (`https://nachobaru.github.io/app_health/`) en *Site URL* y en *Redirect URLs*.
   - Login con Google (opcional): en Google Cloud crea un cliente OAuth de tipo *Aplicación web* con el URI de redirección `https://<ref>.supabase.co/auth/v1/callback`, y pega el Client ID y el Client Secret en Supabase → Authentication → Sign In / Providers → Google.
   - Project Settings → API → copia la *Project URL* y la clave *anon / publishable* en [`js/config.js`](js/config.js). Nunca uses la clave *service_role / secret* en la app.
2. **GitHub Pages**: Settings → Pages → Source: *GitHub Actions*. Cada push a `main` publica la app.
3. **Móvil**: abre la URL, entra con tu email y usa "Añadir a pantalla de inicio".

Sin Supabase configurado, la app funciona igual pero solo guarda en ese dispositivo.

## App Android

La misma app empaquetada con [Capacitor](https://capacitorjs.com) como app Android. Añade notificaciones del sistema para el recordatorio diario de hábitos, que llegan aunque la app esté cerrada.

- **Descargar**: <https://nachobaru.github.io/app_health/descargar/> (página con botón, QR e instrucciones). Cada cambio en `main` compila el APK y lo publica en <https://github.com/nachobaru/app_health/releases/download/android/grizz.apk>. Ábrelo en el móvil y permite instalar apps de esta fuente. Los APK nuevos se instalan encima sin perder nada.
- **Login**: Google y el enlace por email se abren en el navegador y vuelven a la app por `com.nachobaru.grizz://auth`. Esa dirección tiene que estar en Supabase → Authentication → URL Configuration → *Redirect URLs*.
- **Recordatorio**: Hábitos → campana → Recordatorio diario → *Activar recordatorio*. Programa un aviso por día durante 30 días; se recalcula cada vez que abres la app o marcas un hábito, y el de hoy no salta si ya lo has marcado todo.
- **Widgets**: mantén pulsada la pantalla de inicio → Widgets → Grizz. *Grizz · Hoy* muestra tu último peso y los hábitos que llevas hoy; *Grizz · TABATA* muestra hasta 4 rutinas y al tocar una arranca el temporizador. Se actualizan cada vez que usas la app.
- **Versión**: automática. Cada compilación en GitHub Actions es la versión `1.0.<n>` (n sube solo). Se ve en la página de descarga y en la app, en Cuenta.
- **Compilar en local** (necesita Android Studio / Android SDK y Java 21): `npm install` y `npm run apk`. El APK queda en `android/app/build/outputs/apk/debug/`.

La web publicada no cambia: `scripts/build-www.mjs` solo copia los archivos a `www/` para meterlos en la app. El APK se firma con `android/app/grizz-debug.keystore`, una llave de pruebas pública pensada para uso personal; para publicar en Google Play habría que crear una llave privada.

## Probar en local

```sh
python3 -m http.server 8000
# abre http://localhost:8000
```

## Estructura

```
index.html            estructura y barra de pestañas
css/styles.css        estilos
js/app.js             vistas: peso, hábitos, training, nutrición
js/store.js           capa de datos (localStorage + Supabase)
js/body.js            cuerpo muscular tocable y sus músculos
js/guide.js           calentamiento y estiramiento según los músculos
js/config.js          URL y clave pública de Supabase
descargar/            página de descarga de la app Android
js/native.js          funciones de la app Android (notificaciones, login)
android/              proyecto Android de Capacitor
capacitor.config.json configuración de la app Android
supabase/schema.sql   tabla user_data con seguridad por usuario (RLS)
sw.js                 funcionamiento sin conexión
```

## Próximos pasos

- Rutina de musculación con referencias de ejercicios.
