export default async function handler(req, res) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return res.status(503).json({
      configured: false,
      error: 'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID in Settings > Secrets and redeploy.'
    });
  }
  if (req.method === 'GET') {
    return res.status(200).json({ configured: true, clientId: clientId });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const credential = String((req.body && req.body.credential) || '').trim();
  if (!credential) {
    return res.status(400).json({ error: 'Missing Google ID token credential.' });
  }
  try {
    const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential));
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data.aud !== clientId) {
      return res.status(401).json({ error: 'Invalid or mismatched Google sign-in token.' });
    }
    return res.status(200).json({
      ok: true,
      user: {
        email: data.email || '',
        name: data.name || '',
        picture: data.picture || ''
      }
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not verify Google token.' });
  }
}