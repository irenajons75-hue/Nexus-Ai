export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return res.status(503).json({
      error: 'Auth not configured. Add SUPABASE_URL and SUPABASE_ANON_KEY in Settings > Secrets and redeploy.'
    });
  }
  const { email, password, fullName } = req.body || {};
  if (!email || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'Enter a valid email and password (6+ chars).' });
  }
  try {
    const r = await fetch(supabaseUrl.replace(/\/$/, '') + '/auth/v1/signup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseAnonKey
      },
      body: JSON.stringify({
        email: String(email).trim(),
        password: String(password),
        data: { full_name: String(fullName || '').trim() }
      })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(r.status).json({ error: data.msg || data.error_description || data.error || 'Signup failed' });
    }
    return res.status(200).json({ ok: true, user: data.user || null, message: 'Account created! Check email if confirmation is enabled.' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Auth service unreachable.' });
  }
}