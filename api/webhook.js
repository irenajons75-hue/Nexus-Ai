export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const webhookSecret = process.env.WEBHOOK_SECRET;
  const signature = req.headers['x-webhook-signature'] || req.headers['x-signature'];

  if (webhookSecret && signature !== webhookSecret) {
    return res.status(401).json({ error: 'Invalid webhook signature.' });
  }

  const event = req.body || {};
  return res.status(200).json({ received: true, event_type: event.type || 'transaction.update' });
}