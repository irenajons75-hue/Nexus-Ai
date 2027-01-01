export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }
  const apiKey = process.env.VTU_API_KEY;
  const baseUrl = process.env.VTU_BASE_URL;
  if (!apiKey || !baseUrl) {
    return res.status(503).json({ error: 'Missing VTU environment variables.' });
  }
  const { provider, smartcard, package: pkg } = req.body || {};
  if (!provider || !smartcard || !pkg) {
    return res.status(400).json({ error: 'Missing cable provider, smartcard, or package.' });
  }
  try {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const upstream = await fetch(`${cleanBase}/cable`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ provider, smartcard: smartcard.trim(), package: pkg })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: data.message || 'Cable subscription failed.' });
    }
    return res.status(200).json({ status: 'success', message: 'Cable subscription activated.' });
  } catch (err) {
    return res.status(502).json({ error: 'Could not reach cable endpoint.' });
  }
}