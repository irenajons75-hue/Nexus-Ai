export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }
  const apiKey = process.env.VTU_API_KEY;
  const baseUrl = process.env.VTU_BASE_URL;
  if (!apiKey || !baseUrl) {
    return res.status(503).json({ error: 'Missing VTU environment variables.' });
  }
  const { network, phone, plan } = req.body || {};
  if (!network || !phone || !plan) {
    return res.status(400).json({ error: 'Missing network, phone, or data plan.' });
  }
  try {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const upstream = await fetch(`${cleanBase}/data`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ network, phone: phone.trim(), plan })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: data.message || 'Data purchase failed.' });
    }
    return res.status(200).json({ status: 'success', message: 'Data bundle delivered.' });
  } catch (err) {
    return res.status(502).json({ error: 'Could not reach data endpoint.' });
  }
}