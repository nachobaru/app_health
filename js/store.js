// Capa de datos. La app guarda tres documentos JSON por usuario:
//   weight   → { entries: { 'AAAA-MM-DD': kg }, goal, height }
//   habits   → { habits: [...], reminder: 'HH:MM' }
//   training → { presets: [...] }
// Siempre se guarda una copia en localStorage (funciona sin conexión) y,
// si hay sesión de Supabase, se sincroniza con la tabla public.user_data.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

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

// Descarga los datos remotos. Si un documento no existe en remoto, sube el local.
export async function pull(state, defs) {
  if (!sb || !user) return false;
  const { data, error } = await sb.from('user_data').select('key,data').eq('user_id', user.id);
  if (error) { setStatus('Sin conexión: guardado solo aquí'); return false; }
  const remote = Object.fromEntries(data.map(r => [r.key, r.data]));
  for (const k of Object.keys(defs)) {
    if (lsGet('dirty.' + k)) { await push(k, state[k]); continue; }
    if (remote[k]) { state[k] = { ...structuredClone(defs[k]), ...remote[k] }; lsSet(k, state[k]); }
    else await push(k, state[k]);
  }
  setStatus('Sincronizado');
  return true;
}

export async function init() {
  if (!configured) return null;
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm');
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, detectSessionInUrl: true } });
  const { data } = await sb.auth.getSession();
  user = data.session?.user ?? null;
  sb.auth.onAuthStateChange((_e, session) => {
    const changed = (session?.user?.id ?? null) !== (user?.id ?? null);
    user = session?.user ?? null;
    if (changed) emit();
  });
  setStatus(user ? 'Sincronizando…' : 'Sin sesión');
  return user;
}

export async function signIn(email) {
  const redirect = location.origin + location.pathname;
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } });
  if (error) throw error;
}

export async function signInWithGoogle() {
  const redirect = location.origin + location.pathname;
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirect } });
  if (error) throw error;
}

export async function signOut() {
  await sb?.auth.signOut();
  user = null;
  emit();
}
