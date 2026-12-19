// Función serverless de Vercel — mantiene despierta la base de datos.
//
// Supabase (plan gratuito) PAUSA el proyecto si pasa unos días sin actividad,
// y entonces nadie puede iniciar sesión: pasó el 2026-12-16. Vercel llama a
// esta función una vez al día (ver "crons" en vercel.json) y hace una consulta
// mínima — leer un id de `profiles` — que cuenta como actividad.
//
// Solo lee con la clave pública (la misma que usa el navegador): no toca ni
// expone ningún dato.

export default async function handler(req, res) {
  const url = process.env.SUPABASE_URL || process.env.VITE_PUBLIC_SUPABASE_URL;
  const key = process.env.VITE_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    res.status(500).json({ ok: false, error: 'missing_env' });
    return;
  }

  try {
    const r = await fetch(`${url}/rest/v1/profiles?select=id&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    // 200 = despierta. Cualquier otro código (526, 540…) suele ser que ya está
    // pausada: queda en el registro de Vercel para verlo.
    res.status(r.ok ? 200 : 502).json({ ok: r.ok, status: r.status, at: new Date().toISOString() });
  } catch (e) {
    res.status(502).json({ ok: false, error: String(e && e.message || e) });
  }
}
