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
  const { network, phone, amount } = req.body || {};
  const validNetworks = ['MTN', 'Airtel', 'Glo', '9mobile'];
  const numericAmount = Number(amount);
  if (!validNetworks.includes(network) || typeof phone !== 'string' || phone.trim().length < 10 || !Number.isFinite(numericAmount) || numericAmount < 50) {
    return res.status(400).json({ error: 'Invalid network, phone number, or amount (minimum 50).' });
  }
  try {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const upstream = await fetch(`${cleanBase}/airtime`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ network, phone: phone.trim(), amount: numericAmount })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data.message || data.error || 'VTU provider declined airtime request.'
      });
    }
    return res.status(200).json({
      status: data.status || 'submitted',
      message: data.message || 'Airtime purchase sent to provider.',
      reference: data.reference || data.id || null
    });
  } catch (err) {
    return res.status(502).json({ error: 'Could not reach VTU provider airtime endpoint.' });
  }
}