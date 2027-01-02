# Easy Volt Pay

Full-stack VTU & Utility Payments app built with **Nexus AI Builder**, featuring Google Sign-Up/Sign-In.

## Files
- `index.html` — Frontend UI with Google OAuth Sign-In & API integration
- `api/balance.js` — Vercel Serverless Function (`GET /api/balance`)
- `api/airtime.js` — Vercel Serverless Function (`POST /api/airtime`)
- `api/data.js` — Vercel Serverless Function (`POST /api/data`)
- `vercel.json` — Vercel static & serverless routing config
- `.env.example` — Required environment variable names

## Environment Variables (Vercel)
Set these in your Vercel project settings after deploying:
- `VTU_API_KEY` — Your VTU provider API key
- `VTU_BASE_URL` — Your VTU provider HTTPS base URL (e.g. `https://api.your-vtu-provider.com/v1`)
- `WEBHOOK_SECRET` — Optional secret for verifying provider webhooks

> Note: `/api/*` serverless routes do not execute inside the mobile Preview iframe. They activate automatically once deployed to Vercel.