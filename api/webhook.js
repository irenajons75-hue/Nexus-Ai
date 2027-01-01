import crypto from 'crypto';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }
  const webhookSecret = process.env.WEBHOOK_SECRET;
  if (webhookSecret) {
    const signature = req.headers['x-vtu-signature'] || req.headers['x-hub-signature'] || '';
    const payload = JSON.stringify(req.body);
    const expectedSig = crypto.createHmac('sha256', webhookSecret).update(payload).digest('hex');
    if (signature !== expectedSig && signature !== `sha256=${expectedSig}`) {
      return res.status(401).json({ error: 'Invalid webhook signature.' });
    }
  }
  const event = req.body;
  console.log('Received verified VTU Webhook Event:', event?.event || 'transaction_update');
  return res.status(200).json({ received: true });
}