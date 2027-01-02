export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const firebase = process.env.FIREBASE_API_KEY && process.env.FIREBASE_PROJECT_ID ? {
    apiKey: process.env.FIREBASE_API_KEY,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || '',
    projectId: process.env.FIREBASE_PROJECT_ID,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.FIREBASE_APP_ID || '',
    measurementId: process.env.FIREBASE_MEASUREMENT_ID || ''
  } : null;

  const supabase = process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY ? {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY
  } : null;

  return res.status(200).json({
    defaultBackend: process.env.NEXUS_DEFAULT_BACKEND || 'firebase',
    firebase,
    supabase,
    googleAuthEnabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    googleClientId: process.env.GOOGLE_CLIENT_ID || '',
    authCallbackUrl: process.env.NEXUS_AUTH_CALLBACK_URL || '',
    paystackPublicKey: process.env.PAYSTACK_PUBLIC_KEY || '',
    flutterwavePublicKey: process.env.FLUTTERWAVE_PUBLIC_KEY || '',
    paymentsConfigured: {
      paystack: Boolean(process.env.PAYSTACK_SECRET_KEY && process.env.PAYSTACK_PUBLIC_KEY),
      flutterwave: Boolean(process.env.FLUTTERWAVE_SECRET_KEY && process.env.FLUTTERWAVE_PUBLIC_KEY)
    }
  });
}