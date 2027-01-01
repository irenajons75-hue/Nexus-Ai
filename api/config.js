export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Clean and retrieve env vars safely
  const googleClientId = process.env.GOOGLE_CLIENT_ID ? String(process.env.GOOGLE_CLIENT_ID).trim().replace(/^["']|["']$/g, '') : null;
  const supabaseUrl = process.env.SUPABASE_URL ? String(process.env.SUPABASE_URL).trim().replace(/^["']|["']$/g, '') : null;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY ? String(process.env.SUPABASE_ANON_KEY).trim().replace(/^["']|["']$/g, '') : null;

  return res.status(200).json({
    googleClientId: googleClientId && googleClientId.length > 5 ? googleClientId : null,
    supabaseUrl: supabaseUrl && supabaseUrl.startsWith('http') ? supabaseUrl : null,
    supabaseAnonKey: supabaseAnonKey && supabaseAnonKey.length > 10 ? supabaseAnonKey : null
  });
}