export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const googleClientId = process.env.GOOGLE_CLIENT_ID || null;
  const supabaseUrl = process.env.SUPABASE_URL || null;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || null;

  return res.status(200).json({
    googleClientId,
    supabaseUrl,
    supabaseAnonKey,
    hasGoogle: Boolean(googleClientId),
    hasSupabase: Boolean(supabaseUrl && supabaseAnonKey)
  });
}