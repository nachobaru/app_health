// Funciones de la app Android (Capacitor). En la web no hacen nada.
// Los plugins nativos se exponen en window.Capacitor.Plugins cuando la app
// corre dentro de Android; así no hace falta bundler.
const Cap = window.Capacitor;
export const isNative = Boolean(Cap?.isNativePlatform?.());
const P = name => (isNative ? Cap.Plugins?.[name] : null);

// Vuelta del login (Google y enlace por email). Debe estar en Supabase →
// Authentication → URL Configuration → Redirect URLs.
export const AUTH_REDIRECT = 'com.nachobaru.grizz://auth';

// ---------- login: abrir el navegador del sistema y recoger la vuelta ----------
export async function openAuthUrl(url) {
  await P('Browser').open({ url, presentationStyle: 'popover' });
}

// Enlaces com.nachobaru.grizz://… con los que Android abre la app (login y widgets).
// La URL de arranque se lee una sola vez y se entrega a cada manejador que se registre.
const urlHandlers = [];
let launchUrl = null;
if (isNative) {
  P('App').addListener('appUrlOpen', e => urlHandlers.forEach(h => h(e.url)));
  launchUrl = P('App').getLaunchUrl().then(r => r?.url || null).catch(() => null);
}
function onUrl(fn) {
  if (!isNative) return;
  urlHandlers.push(fn);
  launchUrl.then(u => { if (u) fn(u); });
}

// Llama a fn(url) cada vez que Android abre la app con com.nachobaru.grizz://auth…
export function onAuthReturn(fn) {
  onUrl(url => {
    if (!url || !url.startsWith(AUTH_REDIRECT)) return;
    try { P('Browser').close(); } catch {}
    fn(url);
  });
}

// ---------- widgets de la pantalla de inicio ----------
const APP_LINK = 'com.nachobaru.grizz://app/';

// Al tocar un widget: fn(['habitos']) o fn(['tabata', 'abs']).
export function onWidgetLink(fn) {
  onUrl(url => {
    if (!url || !url.startsWith(APP_LINK)) return;
    fn(url.slice(APP_LINK.length).split(/[?#]/)[0].split('/').filter(Boolean).map(decodeURIComponent));
  });
}

// Pasa a los widgets lo que tienen que mostrar (solo si ha cambiado).
let lastWidgets = '';
export function updateWidgets(data) {
  const W = P('GrizzWidgets');
  if (!W) return;
  const j = JSON.stringify(data);
  if (j === lastWidgets) return;
  lastWidgets = j;
  W.update(data).catch(() => { lastWidgets = ''; });
}

// ---------- recordatorio diario de hábitos (notificaciones locales) ----------
const LN = () => P('LocalNotifications');
const CHANNEL = 'habitos';
const BASE_ID = 1000;   // ids 1000–1029: un aviso por día durante 30 días
const DAYS = 30;
const AFT_ID = 1030;    // ids 1030–1059: avisos de la tarde (día débil, nunca dos seguidos)
const OFF = 'salud.reminderOff';

export const remindersOff = () => { try { return localStorage.getItem(OFF) === '1'; } catch { return false; } };
const setOff = v => { try { v ? localStorage.setItem(OFF, '1') : localStorage.removeItem(OFF); } catch {} };

let channelReady = false;
async function ensureChannel() {
  if (channelReady) return;
  await LN().createChannel({ id: CHANNEL, name: 'Recordatorio de hábitos', description: 'Aviso diario para marcar tus hábitos', importance: 4, visibility: 1, vibration: true });
  channelReady = true;
}

// Estado para la pantalla: 'on' | 'off' | 'denied' | 'ask', y si el aviso es a la hora exacta.
export async function reminderStatus() {
  if (!isNative) return null;
  const p = await LN().checkPermissions();
  let exact = true;
  try { exact = (await LN().checkExactNotificationSetting()).exact_alarm === 'granted'; } catch {}
  const state = p.display === 'granted' ? (remindersOff() ? 'off' : 'on') : p.display === 'denied' ? 'denied' : 'ask';
  return { state, exact };
}

export async function enableReminders() {
  let p = await LN().checkPermissions();
  if (p.display !== 'granted') p = await LN().requestPermissions();
  if (p.display !== 'granted') return false;
  setOff(false);
  return true;
}

export async function disableReminders() {
  setOff(true);
  await cancelReminders();
}

export async function openExactAlarmSettings() {
  try { await LN().changeExactNotificationSetting(); } catch {}
}

async function cancelReminders() {
  const { notifications } = await LN().getPending();
  const mine = notifications.filter(n => n.id >= BASE_ID && n.id < AFT_ID + DAYS);
  if (mine.length) await LN().cancel({ notifications: mine.map(n => ({ id: n.id })) });
}

// Programa un aviso por día a la hora elegida para los próximos 30 días.
// El de hoy dice cuántos hábitos quedan y no se programa si ya están todos.
// Los domingos invita a ver el resumen de la semana.
// aft = { time: 'HH:MM', days: [{ i, title, body }] }: avisos extra de la tarde (i = días desde hoy).
// Se vuelve a calcular cada vez que se abre la app o cambian los hábitos.
let busy = Promise.resolve();
// n = { pending: por marcar hoy, daily: hábitos de cada día, total }. El de entrenar no es de cada día.
export function scheduleReminders(n, time, aft) {
  if (!isNative) return Promise.resolve();
  busy = busy.then(() => doSchedule(n, time, aft)).catch(() => {});
  return busy;
}

async function doSchedule(n, time, aft) {
  const perm = await LN().checkPermissions();
  await cancelReminders();
  if (perm.display !== 'granted' || remindersOff() || !n.total) return;
  await ensureChannel();
  const [hh, mm] = (time || '21:00').split(':').map(Number);
  const now = new Date();
  const total = n.daily;
  const pendingToday = n.pending;
  const list = [];
  for (let i = 0; i < DAYS; i++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hh, mm, 0, 0);
    if (at <= now) continue;
    let body;
    const sunday = at.getDay() === 0;
    if (i === 0) {
      if (!pendingToday && !sunday) continue;
      body = !pendingToday ? 'Semana cerrada. Abre Grizz y mira tu resumen de la semana.'
        : (pendingToday === 1 ? 'Te queda 1 hábito por marcar hoy.' : `Te quedan ${pendingToday} hábitos por marcar hoy.`) + (sunday ? ' Ciérralo y mira tu resumen de la semana.' : ' ¡No rompas la racha!');
    } else if (sunday) {
      body = 'Domingo: marca tus hábitos y mira tu resumen de la semana.';
    } else {
      body = !total ? 'Si hoy has entrenado fuera, apúntalo para tu meta de la semana.' : total === 1 ? 'Marca tu hábito de hoy y sigue sumando racha.' : `Tienes ${total} hábitos para hoy. Márcalos y sigue sumando racha.`;
    }
    list.push({ id: BASE_ID + i, title: 'Grizz · Hábitos', body, channelId: CHANNEL, schedule: { at, allowWhileIdle: true }, extra: { tab: 'habitos' } });
  }
  const [ah, am] = (aft?.time || '18:00').split(':').map(Number);
  for (const d of aft?.days || []) {
    if (d.i < 0 || d.i >= DAYS) continue;
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d.i, ah, am, 0, 0);
    if (at <= now) continue;
    list.push({ id: AFT_ID + d.i, title: d.title || 'Grizz · Hábitos', body: d.body, channelId: CHANNEL, schedule: { at, allowWhileIdle: true }, extra: { tab: 'habitos' } });
  }
  if (list.length) await LN().schedule({ notifications: list });
}

// Al tocar el aviso, abrir la pestaña de hábitos.
export function onReminderTap(fn) {
  if (!isNative) return;
  LN().addListener('localNotificationActionPerformed', a => fn(a?.notification?.extra?.tab || 'habitos'));
}

// ---------- escáner de códigos de barras (Nutrición) ----------
// Usa la pantalla de escaneo de Google (ML Kit): no necesita permiso de cámara.
// Devuelve el código (EAN/UPC) o null si se cancela. Lanza un error con
// code 'installing' mientras Google descarga el módulo la primera vez.
export const canScanNative = () => Boolean(P('BarcodeScanner'));
export async function scanBarcode() {
  const B = P('BarcodeScanner');
  if (!B) return null;
  const { available } = await B.isGoogleBarcodeScannerModuleAvailable();
  if (!available) {
    try { await B.installGoogleBarcodeScannerModule(); } catch {}
    const e = new Error('installing'); e.code = 'installing'; throw e;
  }
  try {
    const { barcodes } = await B.scan({ formats: ['EAN_13', 'EAN_8', 'UPC_A', 'UPC_E'] });
    return barcodes?.[0]?.rawValue || null;
  } catch (e) {
    if (/cancel/i.test(e?.message || '')) return null;
    throw e;
  }
}

// Versión instalada de la app Android (versionName, p. ej. "1.0.23").
export async function appVersion() {
  if (!isNative) return null;
  try { return (await P('App').getInfo()).version || null; } catch { return null; }
}

// ---------- reloj Wear OS ----------
// Rutinas y presets al reloj (solo si han cambiado) y entrenos de vuelta desde el reloj.
let lastWear = '';
export function wearSync(data) {
  const W = P('GrizzWear');
  if (!W) return;
  const j = JSON.stringify(data);
  if (j === lastWear) return;
  lastWear = j;
  W.sync({ json: j }).catch(() => { /* sin reloj emparejado: no pasa nada */ });
}

// fn(sesiones) con los entrenos terminados en el reloj: al abrir, al volver a la app y al llegar.
export function onWearSessions(fn) {
  const W = P('GrizzWear');
  if (!W) return;
  const take = () => W.takePending().then(r => {
    const L = (r?.items || []).map(s => { try { return JSON.parse(s); } catch { return null; } }).filter(Boolean);
    if (L.length) fn(L);
  }).catch(() => {});
  W.addListener('wearSession', take);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') take(); });
  take();
}
