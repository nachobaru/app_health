// Capa de datos. La app guarda tres documentos JSON por usuario:
//   weight   → { entries: { 'AAAA-MM-DD': kg }, goal, height }
//   habits   → { habits: [...], reminder: 'HH:MM' }
//   training → { presets: [...] }
// Siempre se guarda una copia en localStorage (funciona sin conexión) y,
// si hay sesión de Supabase, se sincroniza con la tabla public.user_data.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { isNative, AUTH_REDIRECT, openAuthUrl, onAuthReturn } from './native.js';

const LS = 'salud.';
const lsGet = k => { try { return JSON.parse(localStorage.getItem(LS + k)); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch {} };

export const configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
let sb = null;
let user = null;
const timers = {};
const listeners = new Set();
let status = configured ? 'Conectando…' : 'Guardado en este dispositivo';

export const getStatus = () => status;
export const getUser = () => user;
export const onChange = fn => listeners.add(fn);
const emit = () => listeners.forEach(fn => fn());
const setStatus = s => { status = s; emit(); };

export function load(key, def) {
  const v = lsGet(key);
  return v ? { ...structuredClone(def), ...v } : structuredClone(def);
}

// Guarda en local al momento y en Supabase agrupando cambios rápidos.
export function save(key, value) {
  lsSet(key, value);
  lsSet('dirty.' + key, true);
  if (!sb || !user) return;
  clearTimeout(timers[key]);
  timers[key] = setTimeout(() => push(key, value), 600);
}

async function push(key, value) {
  const { error } = await sb.from('user_data').upsert({
    user_id: user.id, key, data: value, updated_at: new Date().toISOString(),
  });
  if (error) setStatus('Sin conexión: guardado solo aquí');
  else { lsSet('dirty.' + key, false); setStatus('Sincronizado'); }
}

// Descarga los datos remotos. Los datos locales solo se suben si pertenecen a
// este usuario (salud.owner) o si se crearon sin cuenta en este dispositivo.
export async function pull(state, defs) {
  if (!sb || !user) return false;
  const { data, error } = await sb.from('user_data').select('key,data').eq('user_id', user.id);
  if (error) { setStatus('Sin conexión: guardado solo aquí'); return false; }
  const remote = Object.fromEntries(data.map(r => [r.key, r.data]));
  const owner = lsGet('owner');
  const mine = owner === user.id;
  if (owner && !mine) resetLocal(state, defs);           // datos de otra cuenta: fuera
  const adopt = !owner && !Object.keys(remote).length;  // datos sin cuenta: se suben
  lsSet('owner', user.id);
  for (const k of Object.keys(defs)) {
    if (mine && lsGet('dirty.' + k)) { await push(k, state[k]); continue; }
    if (remote[k]) { state[k] = { ...structuredClone(defs[k]), ...remote[k] }; lsSet(k, state[k]); lsSet('dirty.' + k, false); }
    else if (adopt || mine) await push(k, state[k]);
    else { state[k] = structuredClone(defs[k]); lsSet(k, state[k]); await push(k, state[k]); }
  }
  setStatus('Sincronizado');
  return true;
}

// Borra la copia local (al cerrar sesión o al entrar otra cuenta).
export function resetLocal(state, defs) {
  for (const k of Object.keys(defs)) {
    clearTimeout(timers[k]);
    state[k] = structuredClone(defs[k]);
    try { localStorage.removeItem(LS + k); localStorage.removeItem(LS + 'dirty.' + k); } catch {}
  }
  try { localStorage.removeItem(LS + 'owner'); } catch {}
}

export async function init() {
  if (!configured) return null;
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm');
  // En Android el login vuelve por com.nachobaru.grizz://auth?code=… (flujo PKCE).
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: isNative
      ? { persistSession: true, detectSessionInUrl: false, flowType: 'pkce' }
      : { persistSession: true, detectSessionInUrl: true },
  });
  onAuthReturn(handleAuthReturn);
  const { data } = await sb.auth.getSession();
  user = data.session?.user ?? null;
  // Sesiones anteriores a salud.owner: la copia local es de quien ya tenía la sesión abierta.
  if (user && !lsGet('owner')) lsSet('owner', user.id);
  sb.auth.onAuthStateChange((_e, session) => {
    const changed = (session?.user?.id ?? null) !== (user?.id ?? null);
    user = session?.user ?? null;
    if (changed) emit();
  });
  setStatus(user ? 'Sincronizando…' : 'Sin sesión');
  return user;
}

const webRedirect = () => location.origin + location.pathname;

async function handleAuthReturn(url) {
  const u = new URL(url.replace('#', '?'));
  const code = u.searchParams.get('code');
  const err = u.searchParams.get('error_description');
  if (err) { setStatus('No se pudo entrar: ' + err); return; }
  if (!code) return;
  const { error } = await sb.auth.exchangeCodeForSession(code);
  if (error) setStatus('No se pudo entrar: ' + error.message);
}

export async function signIn(email) {
  const redirect = isNative ? AUTH_REDIRECT : webRedirect();
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } });
  if (error) throw error;
}

export async function signInWithGoogle() {
  if (isNative) {
    // Google no deja iniciar sesión dentro de un WebView: se abre en el navegador
    // del sistema y vuelve a la app por el enlace com.nachobaru.grizz://auth.
    const { data, error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: AUTH_REDIRECT, skipBrowserRedirect: true } });
    if (error) throw error;
    await openAuthUrl(data.url);
    return;
  }
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: webRedirect() } });
  if (error) throw error;
}

export async function signOut() {
  await sb?.auth.signOut();
  user = null;
  emit();
}
