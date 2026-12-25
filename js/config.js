// =====================================================================
//  KONFIGURASI PORTAL
//  Selama dua nilai pertama kosong, aplikasi berjalan di Mode Preview
//  Lokal (localStorage + data contoh). Isi keduanya untuk online.
//  Supabase Dashboard -> Project Settings -> API Keys / Data API.
//  Pakai kunci "anon" / "publishable". JANGAN PERNAH kunci "service_role".
// =====================================================================
// Bila alamat ini diganti, ganti juga connect-src pada Content-Security-Policy di index.html.
export const SUPABASE_URL = 'https://ubmqdrhqqqvklhioxttr.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_hpz_UwEy3i1hv3b866zZKA_ggBbeJra';

// Username pengurus "admin" dipetakan ke email login "admin@<domain ini>".
// Harus sama dengan domain di supabase/schema.sql.
export const DOMAIN_AKUN = 'kb7.adiputra.org';
