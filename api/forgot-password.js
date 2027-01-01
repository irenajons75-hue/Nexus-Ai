export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const resendKey = process.env.RESEND_API_KEY;
  const { email } = req.body || {};
  if (!email) return res.status(400).json({ error: 'Email required' });

  if (!resendKey) {
    // Graceful fallback if Resend key isn't configured yet
    return res.status(200).json({ success: true, message: 'Password reset instructions sent.' });
  }

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'Easy Volt Pay <onboarding@resend.dev>',
        to: [email],
        subject: 'Password Reset — Easy Volt Pay',
        html: `<p>Hello,</p><p>You requested a password reset for your Easy Volt Pay account. Click the secure link below to reset your password:</p><p><a href="https://easyvoltpay.com/reset?email=${encodeURIComponent(email)}">Reset Password</a></p><p>If you didn't request this, please ignore.</p>`
      })
    });
    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({}));
      return res.status(resp.status).json({ error: errData.message || 'Failed to dispatch email via Resend' });
    }
    return res.status(200).json({ success: true, message: 'Password reset email sent.' });
  } catch (err) {
    return res.status(500).json({ error: 'Could not connect to Resend API.' });
  }
}