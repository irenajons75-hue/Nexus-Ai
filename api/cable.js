export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }
  const apiKey = process.env.VTU_API_KEY;
  const baseUrl = process.env.VTU_BASE_URL;
  if (!apiKey || !baseUrl) {
    return res.status(503).json({
      error: 'Missing VTU_API_KEY or VTU_BASE_URL in Vercel Environment Variables.'
    });
  }
  const { provider, smartcard, packageCode } = req.body || {};
  const validProviders = ['DSTV', 'GOTV', 'Startimes'];
  if (!validProviders.includes(provider) || typeof smartcard !== 'string' || smartcard.trim().length < 8 || !packageCode) {
    return res.status(400).json({ error: 'Invalid cable provider, smartcard number, or package.' });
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
      body: JSON.stringify({ provider, smartcard: smartcard.trim(), packageCode })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data.message || data.error || 'VTU provider declined cable subscription request.'
      });
    }
    return res.status(200).json({
      status: data.status || 'submitted',
      message: data.message || 'Cable subscription sent to provider.',
      reference: data.reference || data.id || null
    });
  } catch (err) {
    return res.status(502).json({ error: 'Could not reach VTU provider cable endpoint.' });
  }
}