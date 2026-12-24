// =====================================================================
//  KONFIGURASI PORTAL
//  Selama dua nilai pertama kosong, aplikasi berjalan di Mode Preview
//  Lokal (localStorage + data contoh). Isi keduanya untuk online.
//  Supabase Dashboard -> Project Settings -> API Keys / Data API.
//  Pakai kunci "anon" / "publishable". JANGAN PERNAH kunci "service_role".
// =====================================================================
export const SUPABASE_URL = '';
export const SUPABASE_ANON_KEY = '';

// Username pengurus "admin" dipetakan ke email login "admin@<domain ini>".
// Harus sama dengan domain di supabase/schema.sql.
export const DOMAIN_AKUN = 'kb7.adiputra.org';
