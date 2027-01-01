export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  
  // Return ONLY public client-safe configuration values. NEVER expose secret keys.
  return res.status(200).json({
    googleClientId: process.env.GOOGLE_CLIENT_ID || null,
    supabaseUrl: process.env.SUPABASE_URL || null,
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || null
  });
}