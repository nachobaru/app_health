# Grizz Health

App personal de salud, pensada para el móvil e instalable en la pantalla de inicio (PWA).

- **Peso**: registro diario, gráfica con media de 7 días, cambio semanal, tendencia (kg/semana), mínimo y máximo, IMC y objetivo con fecha estimada.
- **Hábitos**: crea hábitos, márcalos cada día, calendario mensual con días cumplidos y fallados, rachas, hitos y recordatorio diario (archivo de calendario `.ics`).
- **Training**: temporizador TABATA con rutinas guardadas (preparación, trabajo, descanso, rondas, series y descanso entre series), pitidos y pantalla siempre encendida.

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

## Probar en local

```sh
python3 -m http.server 8000
# abre http://localhost:8000
```

## Estructura

```
index.html            estructura y barra de pestañas
css/styles.css        estilos
js/app.js             vistas: peso, hábitos, training
js/store.js           capa de datos (localStorage + Supabase)
js/config.js          URL y clave pública de Supabase
supabase/schema.sql   tabla user_data con seguridad por usuario (RLS)
sw.js                 funcionamiento sin conexión
```

## Próximos pasos

- Notificaciones push diarias (Web Push + función programada en Supabase).
- Rutina de musculación con referencias de ejercicios.
