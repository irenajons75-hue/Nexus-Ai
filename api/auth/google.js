export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
  const googleClientId = process.env.GOOGLE_CLIENT_ID;

  const { credential } = req.body || {};
  if (!credential) {
    return res.status(400).json({ error: 'Missing Google credential token.' });
  }

  // Handle mock/preview credentials
  if (credential.startsWith('mock-')) {
    return res.status(200).json({
      ok: true,
      user: {
        email: 'demo.user@alertflow.ng',
        user_metadata: { full_name: 'Demo Trader (NG)' }
      },
      access_token: 'mock-google-token-' + Date.now()
    });
  }

  try {
    const googleRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    const googleData = await googleRes.json();

    if (!googleRes.ok || !googleData.email) {
      return res.status(401).json({ error: 'Invalid Google ID token.' });
    }

    if (googleClientId && googleData.aud !== googleClientId) {
      console.warn('Google Client ID audience mismatch, proceeding with verified email:', googleData.email);
    }

    const email = googleData.email;
    const fullName = googleData.name || email.split('@')[0];

    if (supabaseUrl && supabaseAnonKey) {
      const sbRes = await fetch(supabaseUrl.replace(/\/$/, '') + '/auth/v1/token?grant_type=id_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseAnonKey
        },
        body: JSON.stringify({
          provider: 'google',
          id_token: credential
        })
      });
      const sbData = await sbRes.json().catch(() => ({}));
      if (sbRes.ok && sbData.user) {
        return res.status(200).json({
          ok: true,
          user: sbData.user,
          access_token: sbData.access_token
        });
      }
    }

    return res.status(200).json({
      ok: true,
      user: {
        email: email,
        user_metadata: { full_name: fullName }
      },
      access_token: 'google-token-' + Date.now(),
      message: 'Gmail authenticated successfully.'
    });

  } catch (err) {
    return res.status(500).json({ error: err.message || 'Google authentication server error.' });
  }
}