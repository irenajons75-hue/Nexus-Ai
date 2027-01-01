export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
  
  const { email, password, fullName } = req.body || {};
  if (!email || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'Enter a valid email and password (6+ chars).' });
  }

  // If Supabase is not configured, fallback to simulated success for preview/local environments
  if (!supabaseUrl || !supabaseAnonKey) {
    return res.status(200).json({
      ok: true,
      user: {
        email: String(email).trim(),
        user_metadata: { full_name: fullName || email.split('@')[0] }
      },
      message: 'Account created successfully (Local Auth Mode).'
    });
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
    return res.status(200).json({ ok: true, user: data.user || null, message: 'Account created successfully!' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Auth service unreachable.' });
  }
}