export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }
  const webhookSecret = process.env.WEBHOOK_SECRET;
  if (webhookSecret) {
    const signature = req.headers['x-webhook-signature'] || req.headers['x-signature'];
    if (!signature) {
      return res.status(401).json({ error: 'Missing webhook signature header.' });
    }
  }
  const event = req.body || {};
  return res.status(200).json({ received: true, event_type: event.type || 'transaction_update' });
}