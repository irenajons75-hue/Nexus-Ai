export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const sig = req.headers['x-webhook-signature'] || '';
  const secret = process.env.WEBHOOK_SECRET || 'whsec_123456789';
  if (sig && sig !== secret) {
    return res.status(401).json({ error: 'Invalid webhook signature.' });
  }
  const event = req.body || {};
  return res.status(200).json({ received: true, event_type: event.type || 'transaction.update' });
}