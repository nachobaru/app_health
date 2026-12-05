# Grizz para el reloj (Wear OS)

App nativa (Kotlin + Compose for Wear OS) con dos cosas: **TABATA** y **sesión de musculación**.

- **TABATA**: lista tus presets. Pantalla a todo color según la fase (naranja = trabajo, miel = descanso, oscuro = prepárate o pausa larga), segundos en grande, ronda y serie. Vibra al empezar cada trabajo (larga), cada descanso (doble) y en los 3 últimos segundos. Toca la pantalla para pausar; en pausa, ■ termina y ▶ sigue.
- **Musculación**: ejercicio actual, serie N de M, peso y repeticiones ya puestos con lo de la última vez. Toca kg o reps y ajusta con − / + o girando la corona. ✓ marca la serie y empieza el descanso del ejercicio (vibra al terminar; +15 s o "Ya"). Abajo, la lista de ejercicios para saltar, añadir una serie extra, terminar o descartar.

## Sincronización con el móvil

Wearable Data Layer (Google Play Services). Exige que el reloj y el móvil tengan el **mismo applicationId** (`com.nachobaru.grizz`) y la **misma firma** (`app/grizz-debug.keystore`).

- `/grizz/sync`: lo publica la app del móvil (`GrizzWearPlugin.sync`, desde `pushWidgets()` en `js/app.js`) con los presets TABATA y las rutinas, cada serie con el peso y las reps de la última vez.
- `/grizz/done/<id>`: lo publica el reloj al guardar un entreno. En el móvil lo recibe `WearSyncService` (aunque la app esté cerrada), lo deja en cola y la web lo añade a `training.sessions` al abrirse.

El reloj guarda las rutinas y el entreno en curso, así que funciona sin el móvil cerca; el entreno se envía al reconectar.

## Compilar

GitHub Actions (`.github/workflows/android.yml`) compila `:wear:assembleDebug` junto al móvil y, en `main`, publica `grizz-wear.apk` en la release "android".

## Instalar en el reloj desde el móvil (sin PC)

1. En el reloj, activa Depuración ADB y Depuración inalámbrica (ver abajo, paso 1).
2. En el móvil, instala **Wear Installer 2** (Play Store) y descarga `grizz-wear.apk` desde nachobaru.github.io/app_health/descargar.
3. Empareja una vez: en el reloj, Depuración inalámbrica → Vincular nuevo dispositivo, y escribe IP, puerto y código en Wear Installer 2.
4. Elige `grizz-wear.apk` y pulsa instalar. Para actualizar, repite este paso con el APK nuevo.

## Instalar en el reloj desde el ordenador (ADB por Wi-Fi)

1. En el reloj: Ajustes → Sistema → Información → toca 7 veces "Número de compilación". Luego Ajustes → Opciones de desarrollador → activa **Depuración ADB** y **Depuración inalámbrica**.
2. En Depuración inalámbrica → **Vincular nuevo dispositivo**: aparecen una IP:puerto y un código.
3. En el ordenador (con [platform-tools](https://developer.android.com/tools/releases/platform-tools)):
   ```
   adb pair IP:PUERTO_DE_VINCULACION     (pide el código)
   adb connect IP:PUERTO                 (el que sale en la pantalla principal de Depuración inalámbrica)
   adb install -r grizz-wear.apk
   ```
4. Actualiza también la app del móvil (grizz.apk) a la misma versión o posterior.
