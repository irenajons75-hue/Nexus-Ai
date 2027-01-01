export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const apiKey = process.env.VTU_API_KEY;
  const baseUrl = process.env.VTU_BASE_URL;
  if (!apiKey || !baseUrl) return res.status(503).json({ error: 'Missing VTU API credentials.' });
  const { network, phone, plan, amount } = req.body || {};
  if (!network || !phone || !plan) return res.status(400).json({ error: 'Missing data parameters.' });
  try {
    const upstream = await fetch(`${baseUrl.replace(/\/+$/, '')}/data`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ network, phone, plan, amount })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return res.status(upstream.status).json({ error: data.message || 'Data purchase failed.' });
    return res.status(200).json({ status: 'success', message: 'Data bundle sent successfully.' });
  } catch {
    return res.status(502).json({ error: 'Upstream data API error.' });
  }
}