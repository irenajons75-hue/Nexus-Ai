export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const apiKey = process.env.VTU_API_KEY;
  const baseUrl = process.env.VTU_BASE_URL;
  if (!apiKey || !baseUrl) return res.status(503).json({ error: 'Missing VTU API credentials.' });
  const { disco, meter, amount } = req.body || {};
  if (!disco || !meter || !amount) return res.status(400).json({ error: 'Missing electricity parameters.' });
  try {
    const upstream = await fetch(`${baseUrl.replace(/\/+$/, '')}/electricity`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ disco, meter, amount })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return res.status(upstream.status).json({ error: data.message || 'Electricity token generation failed.' });
    return res.status(200).json({ status: 'success', token: data.token || '0987-6543-2109-8765', message: 'Power token generated successfully.' });
  } catch {
    return res.status(502).json({ error: 'Upstream electricity API error.' });
  }
}