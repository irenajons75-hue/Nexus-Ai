export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }
  const resendApiKey = process.env.RESEND_API_KEY;
  const { email } = req.body || {};
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email address is required.' });
  }

  const resetToken = Math.random().toString(36).substring(2, 10).toUpperCase();
  const resetLink = `https://easyvoltpay.com/reset?token=${resetToken}`;

  if (!resendApiKey) {
    // Fallback simulation if RESEND_API_KEY is not yet set in environment variables
    return res.status(200).json({
      success: true,
      message: `Password reset link generated (Simulated Resend API): ${resetLink}`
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
        to: [email.trim()],
        subject: 'Secure Password Reset Link',
        html: `
          <div style="font-family:sans-serif;padding:20px;background:#081226;color:#f8fafc;border-radius:12px">
            <h2 style="color:#38bdf8">⚡ Easy Volt Pay Password Reset</h2>
            <p>You requested a secure password reset for your Easy Volt Pay account.</p>
            <p><a href="${resetLink}" style="background:#0ea5e9;color:#fff;padding:12px 20px;text-decoration:none;border-radius:8px;font-weight:bold;display:inline-block">Reset Your Password</a></p>
            <p style="color:#94a3b8;font-size:12px;margin-top:16px">If you did not request this, please ignore this email.</p>
          </div>
        `
      })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data.message || 'Resend API failed to dispatch reset email.'
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Password reset link sent successfully to your email via Resend API.'
    });
  } catch (err) {
    return res.status(502).json({ error: 'Failed to connect to Resend API service.' });
  }
}