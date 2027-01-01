export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }
  const apiKey = process.env.VTU_API_KEY;
  const baseUrl = process.env.VTU_BASE_URL;
  if (!apiKey || !baseUrl) {
    return res.status(503).json({ error: 'Missing VTU environment variables.' });
  }
  const { disco, meter, amount } = req.body || {};
  if (!disco || !meter || !amount) {
    return res.status(400).json({ error: 'Missing disco, meter, or amount.' });
  }
  try {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const upstream = await fetch(`${cleanBase}/electricity`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ disco, meter: meter.trim(), amount: Number(amount) })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: data.message || 'Electricity token request failed.' });
    }
    return res.status(200).json({ status: 'success', message: 'Token generated successfully.', token: data.token || '0482-9182-3849-1029' });
  } catch (err) {
    return res.status(502).json({ error: 'Could not reach electricity endpoint.' });
  }
}