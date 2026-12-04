// Configuración de Supabase.
// La URL y la clave "anon/publishable" son públicas por diseño: los datos
// están protegidos por las políticas RLS de supabase/schema.sql.
// NUNCA pongas aquí la clave "service_role" / "secret".
// Si se dejan vacías, la app funciona solo en este dispositivo (localStorage).
export const SUPABASE_URL = '';
export const SUPABASE_ANON_KEY = '';
