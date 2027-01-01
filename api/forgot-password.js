export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }
  const { email } = req.body || {};
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email address is required.' });
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  const resetToken = Math.random().toString(36).substring(2, 10).toUpperCase();
  const resetLink = `https://${req.headers.host || 'easyvoltpay.com'}/reset?token=${resetToken}&email=${encodeURIComponent(email)}`;

  if (!resendApiKey) {
    // Fallback simulation mode if Resend API key is not configured yet
    return res.status(200).json({
      success: true,
      message: `Password reset link generated successfully! (Simulation: ${resetLink})`
    });
  }

  try {
    const upstream = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        from: 'Easy Volt Pay <security@easyvoltpay.com>',
        to: [email],
        subject: 'Reset Your Easy Volt Pay Password',
        html: `
          <div style="font-family:sans-serif;background:#081226;color:#f8fafc;padding:24px;border-radius:12px;">
            <h2 style="color:#38bdf8;">Password Reset Request</h2>
            <p>You requested to reset your password for Easy Volt Pay. Click the secure link below to proceed:</p>
            <p style="margin:20px 0;"><a href="${resetLink}" style="background:#06b6d4;color:#042f2e;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">Reset Password</a></p>
            <p style="font-size:12px;color:#94a3b8;">If you did not request this, please ignore this email.</p>
          </div>
        `
      })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data.message || 'Resend API rejected email delivery.'
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Password reset link sent successfully to your email via Resend API.'
    });
  } catch (err) {
    return res.status(502).json({ error: 'Could not reach Resend API endpoint.' });
  }
}