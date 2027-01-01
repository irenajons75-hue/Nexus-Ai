export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const googleClientId = process.env.GOOGLE_CLIENT_ID || '';
  const supabaseUrl = process.env.SUPABASE_URL || '';
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

  return res.status(200).json({
    googleClientId,
    hasSupabase: Boolean(supabaseUrl && supabaseAnonKey),
    supabaseUrl
  });
}