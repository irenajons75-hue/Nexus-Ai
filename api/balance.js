export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }
  const apiKey = process.env.VTU_API_KEY;
  const baseUrl = process.env.VTU_BASE_URL;
  if (!apiKey || !baseUrl) {
    return res.status(503).json({
      error: 'Missing VTU_API_KEY or VTU_BASE_URL in Vercel Environment Variables.'
    });
  }
  try {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const upstream = await fetch(`${cleanBase}/balance`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/json'
      }
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data.message || data.error || 'VTU provider rejected balance check.'
      });
    }
    return res.status(200).json({
      balance: data.balance ?? data.wallet_balance ?? 0,
      currency: data.currency || 'NGN'
    });
  } catch (err) {
    return res.status(502).json({ error: 'Could not reach VTU provider balance endpoint.' });
  }
}