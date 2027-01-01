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
  const { disco, meterNumber, amount, meterType } = req.body || {};
  const validDiscos = ['IKEDC', 'EKEDC', 'AEDC', 'PHED', 'IBEDC', 'KEDCO'];
  const numericAmount = Number(amount);
  if (!validDiscos.includes(disco) || typeof meterNumber !== 'string' || meterNumber.trim().length < 6 || !Number.isFinite(numericAmount) || numericAmount < 500) {
    return res.status(400).json({ error: 'Invalid Disco, meter number, or amount (minimum 500).' });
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
      body: JSON.stringify({ disco, meterNumber: meterNumber.trim(), amount: numericAmount, meterType: meterType || 'prepaid' })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data.message || data.error || 'VTU provider declined electricity request.'
      });
    }
    return res.status(200).json({
      status: data.status || 'submitted',
      message: data.message || 'Electricity token generated successfully.',
      token: data.token || data.pin || null,
      reference: data.reference || data.id || null
    });
  } catch (err) {
    return res.status(502).json({ error: 'Could not reach VTU provider electricity endpoint.' });
  }
}