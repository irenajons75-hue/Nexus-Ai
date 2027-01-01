export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
  
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  // If Supabase is not configured, fallback to simulated success for preview/local environments
  if (!supabaseUrl || !supabaseAnonKey) {
    return res.status(200).json({
      ok: true,
      user: {
        email: String(email).trim(),
        user_metadata: { full_name: email.split('@')[0] }
      },
      access_token: 'mock-local-token-' + Date.now(),
      message: 'Logged in successfully (Local Auth Mode).'
    });
  }

  try {
    const r = await fetch(supabaseUrl.replace(/\/$/, '') + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseAnonKey
      },
      body: JSON.stringify({ email: String(email).trim(), password: String(password) })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(r.status).json({ error: data.error_description || data.msg || data.error || 'Invalid login credentials' });
    }
    return res.status(200).json({
      ok: true,
      user: data.user || null,
      access_token: data.access_token || ''
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Auth service unreachable.' });
  }
}